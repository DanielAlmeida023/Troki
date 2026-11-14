import { z } from "zod";
import { IEscrowRepository } from "../../escrow/repositories/IEscrowRepository.js";
import { TrokilinesLedgerService } from "../../wallet/usecases/WalletOperationsUseCase.js";
import { Ed25519QRSigner } from "../../../shared/crypto/ed25519-utils.js";
import { GenerateDynamicQRUseCase } from "./GenerateDynamicQRUseCase.js";
import { ImpactGamificationService } from "../../gamification/usecases/ImpactGamificationService.js";
import { CategoryEnum, EscrowStatus } from "../../../shared/contracts/exchange-contracts.js";
import {
  DomainHttpException,
  EntityNotFoundException,
  InvalidOperationException,
} from "../../../shared/contracts/error-contracts.js";
import type { IItemStockReader, INeedSettlementPort } from "../../../core/integration-adapters.js";

export const RedeemQRCodeSchema = z.object({
  escrowId: z.string().uuid(),
  scannerUserId: z.string().uuid(),
  qrToken: z.string().optional(),
  token: z.string().optional(),
  fallbackCode: z.string().optional(),
  alphanumericFallback: z.string().optional(),
});
export type RedeemQRCodeDTO = z.infer<typeof RedeemQRCodeSchema>;

export class RedeemQRCodeUseCase {
  constructor(
    private escrowRepo: IEscrowRepository,
    private walletService: TrokilinesLedgerService,
    private qrSigner: Ed25519QRSigner,
    private generateQRUseCase: GenerateDynamicQRUseCase,
    private gamificationService?: ImpactGamificationService,
    private itemStockReader?: IItemStockReader,
    private needSettlement?: INeedSettlementPort
  ) {}

  public async execute(dto: RedeemQRCodeDTO): Promise<{
    success: boolean;
    escrowId: string;
    status: EscrowStatus;
    safePointBonusEarnedTL: number;
    message: string;
  }> {
    const qrToken = dto.qrToken || dto.token;
    const fallbackCode = dto.fallbackCode || dto.alphanumericFallback;
    if (!qrToken && !fallbackCode) {
      throw new InvalidOperationException(
        "ERR_MISSING_VERIFICATION_PAYLOAD",
        "Debes proporcionar el token QR dinámico o el código alfanumérico alternativo de 6 caracteres."
      );
    }

    const escrow = await this.escrowRepo.findById(dto.escrowId);
    if (!escrow) {
      throw new EntityNotFoundException("Contrato de custodia", dto.escrowId);
    }

    if (escrow.buyerId !== dto.scannerUserId && escrow.sellerId !== dto.scannerUserId) {
      throw new DomainHttpException({
        status: 403,
        code: "ERR_UNAUTHORIZED_REDEMPTION",
        title: "No autorizado",
        detail: "Solo los participantes del intercambio pueden escanear el código QR.",
      });
    }

    if (escrow.getStatus() !== EscrowStatus.CHECKED_IN_BOTH || !escrow.checkedInBuyerAt || !escrow.checkedInSellerAt) {
      throw new InvalidOperationException(
        "ERR_LOCATION_VALIDATION_REQUIRED",
        "Ambas personas deben validar su ubicación en el punto de encuentro antes de generar o validar el QR."
      );
    }

    // Verify token or fallback
    let verifiedEscrowId = "";
    let issuerUserId = "";

    if (qrToken) {
      const payload = this.qrSigner.verifyToken(qrToken);
      verifiedEscrowId = payload.escrowId;
      issuerUserId = payload.userId;
    } else if (fallbackCode) {
      const session = this.generateQRUseCase.getSessionByFallbackCode(fallbackCode);
      if (session) {
        verifiedEscrowId = session.escrowId;
        issuerUserId = session.userId;
        this.generateQRUseCase.invalidateFallback(fallbackCode);
      } else if (escrow.fallbackCode && escrow.fallbackCode === fallbackCode) {
        verifiedEscrowId = escrow.id;
        issuerUserId = dto.scannerUserId === escrow.buyerId ? escrow.sellerId : escrow.buyerId;
        escrow.fallbackCode = undefined;
      } else {
        throw new InvalidOperationException(
          "ERR_INVALID_FALLBACK_CODE",
          "El código alternativo no existe o ha expirado. Solicita al usuario generar un código nuevo."
        );
      }
    }

    if (verifiedEscrowId !== escrow.id) {
      throw new InvalidOperationException(
        "ERR_ESCROW_MISMATCH",
        "El código QR escaneado corresponde a una transacción distinta a la actual."
      );
    }

    if (issuerUserId === dto.scannerUserId) {
      throw new DomainHttpException({
        status: 403,
        code: "ERR_SELF_SCAN",
        title: "No permitido",
        detail: "No puedes escanear tu propio código QR. La contraparte debe escanearlo.",
      });
    }

    // RN-05 / RF-WAL-006: Safe point bonus (+5 TL) is prohibited on 0 TL solidarity donations
    const isSafePoint =
      Boolean(escrow.meetingId) &&
      !escrow.isSolidarityDonation &&
      escrow.totalAmountTL > 0;

    await this.walletService.settleEscrow(
      escrow.buyerId,
      escrow.sellerId,
      escrow.id,
      escrow.totalAmountTL,
      isSafePoint
    );

    // Complete reserved item stock (quantity_reserved -> quantity_delivered)
    let resolvedCategory: CategoryEnum = CategoryEnum.LIBROS;
    let isCachimboRecipient = escrow.isSolidarityDonation;

    if (escrow.itemId && this.itemStockReader) {
      const itemDetails = await this.itemStockReader.getItemDetails(escrow.itemId);
      if (itemDetails) {
        resolvedCategory = itemDetails.category;
      }
      if (typeof this.itemStockReader.completeReservedStock === "function") {
        await this.itemStockReader.completeReservedStock(
          escrow.itemId,
          escrow.quantityCommitted
        );
      }
      if (!isCachimboRecipient && typeof this.itemStockReader.isUserFreshman === "function") {
        const freshman = await this.itemStockReader.isUserFreshman(escrow.buyerId);
        if (freshman) isCachimboRecipient = true;
      }
    }

    // Settle need commitment (quantity_committed -> quantity_received)
    if (escrow.needId && this.needSettlement) {
      if (typeof this.needSettlement.getNeedMetadata === "function") {
        const meta = await this.needSettlement.getNeedMetadata(escrow.needId);
        if (meta) {
          resolvedCategory = meta.category;
          if (meta.buyerIsFreshman) isCachimboRecipient = true;
        }
      }
      await this.needSettlement.settleNeedEscrow(escrow.id, "COMPLETED");
    }

    escrow.updateStatus(EscrowStatus.COMPLETED);
    await this.escrowRepo.save(escrow);

    // Gamification impact with actual item/need category and cachimbo recipient flag
    if (this.gamificationService) {
      await this.gamificationService.recordExchangeImpact(
        escrow,
        resolvedCategory,
        isCachimboRecipient
      );
    }

    return {
      success: true,
      escrowId: escrow.id,
      status: EscrowStatus.COMPLETED,
      safePointBonusEarnedTL: isSafePoint ? 5 : 0,
      message: isSafePoint
        ? "¡Intercambio verificado y completado exitosamente! Fondos liberados y bono de 5 TL asignado."
        : "¡Donación solidaria / intercambio verificado y completado exitosamente! Impacto ambiental y mentoría registrados.",
    };
  }
}
