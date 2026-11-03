import { z } from "zod";
import { IEscrowRepository } from "../../escrow/repositories/IEscrowRepository.js";
import { TrokilinesLedgerService } from "../../wallet/usecases/WalletOperationsUseCase.js";
import { Ed25519QRSigner } from "../../../shared/crypto/ed25519-utils.js";
import { GenerateDynamicQRUseCase } from "./GenerateDynamicQRUseCase.js";
import { ImpactGamificationService } from "../../gamification/usecases/ImpactGamificationService.js";
import { EscrowStatus } from "../../../shared/contracts/exchange-contracts.js";
import {
  EntityNotFoundException,
  InvalidOperationException,
} from "../../../shared/contracts/error-contracts.js";

export const RedeemQRCodeSchema = z.object({
  escrowId: z.string().uuid(),
  scannerUserId: z.string().uuid(),
  qrToken: z.string().optional(),
  fallbackCode: z.string().optional(),
});
export type RedeemQRCodeDTO = z.infer<typeof RedeemQRCodeSchema>;

export class RedeemQRCodeUseCase {
  constructor(
    private escrowRepo: IEscrowRepository,
    private walletService: TrokilinesLedgerService,
    private qrSigner: Ed25519QRSigner,
    private generateQRUseCase: GenerateDynamicQRUseCase,
    private gamificationService?: ImpactGamificationService
  ) {}

  public async execute(dto: RedeemQRCodeDTO): Promise<{
    success: boolean;
    escrowId: string;
    status: EscrowStatus;
    safePointBonusEarnedTL: number;
    message: string;
  }> {
    if (!dto.qrToken && !dto.fallbackCode) {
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
      throw new InvalidOperationException(
        "ERR_UNAUTHORIZED_REDEMPTION",
        "Solo los participantes del intercambio pueden escanear el código QR."
      );
    }

    // Verify token or fallback
    let verifiedEscrowId = "";
    let issuerUserId = "";

    if (dto.qrToken) {
      const payload = this.qrSigner.verifyToken(dto.qrToken);
      verifiedEscrowId = payload.escrowId;
      issuerUserId = payload.userId;
    } else if (dto.fallbackCode) {
      const session = this.generateQRUseCase.getSessionByFallbackCode(dto.fallbackCode);
      if (!session) {
        throw new InvalidOperationException(
          "ERR_INVALID_FALLBACK_CODE",
          "El código alternativo no existe o ha expirado. Solicita al usuario generar un código nuevo."
        );
      }
      verifiedEscrowId = session.escrowId;
      issuerUserId = session.userId;
      this.generateQRUseCase.invalidateFallback(dto.fallbackCode);
    }

    if (verifiedEscrowId !== escrow.id) {
      throw new InvalidOperationException(
        "ERR_ESCROW_MISMATCH",
        "El código QR escaneado corresponde a una transacción distinta a la actual."
      );
    }

    if (issuerUserId === dto.scannerUserId) {
      throw new InvalidOperationException(
        "ERR_SELF_SCAN",
        "No puedes escanear tu propio código QR. La contraparte debe escanearlo."
      );
    }

    // Settle funds atomically with safe point bonus (+5 TL for both)
    const isSafePoint = !!escrow.meetingId;
    await this.walletService.settleEscrow(
      escrow.buyerId,
      escrow.sellerId,
      escrow.id,
      escrow.totalAmountTL,
      isSafePoint
    );

    // If both parties were not already marked checked-in, allow completion
    if (escrow.getStatus() !== EscrowStatus.CHECKED_IN_BOTH) {
      try {
        escrow.updateStatus(EscrowStatus.CHECKED_IN_BOTH);
      } catch {
        // Continue
      }
    }

    escrow.updateStatus(EscrowStatus.COMPLETED);
    await this.escrowRepo.save(escrow);

    // Gamification impact
    if (this.gamificationService) {
      await this.gamificationService.recordExchangeImpact(escrow);
    }

    return {
      success: true,
      escrowId: escrow.id,
      status: EscrowStatus.COMPLETED,
      safePointBonusEarnedTL: isSafePoint ? 5 : 0,
      message: "¡Intercambio verificado y completado exitosamente! Fondos liberados y bono de 5 TL asignado.",
    };
  }
}
