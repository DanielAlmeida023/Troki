import crypto from "node:crypto";
import {
  AcceptNeedOfferEscrowDTO,
  EscrowCreationResult,
  EscrowStatus,
} from "../../../shared/contracts/exchange-contracts.js";
import { InvalidOperationException } from "../../../shared/contracts/error-contracts.js";
import { IEscrowRepository } from "../repositories/IEscrowRepository.js";
import { EscrowContract } from "../domain/EscrowContract.js";
import { TrokilinesLedgerService } from "../../wallet/usecases/WalletOperationsUseCase.js";

export class AcceptNeedOfferEscrowUseCase {
  constructor(
    private escrowRepo: IEscrowRepository,
    private walletService: TrokilinesLedgerService
  ) {}

  public async execute(dto: AcceptNeedOfferEscrowDTO): Promise<EscrowCreationResult> {
    if (dto.buyerId === dto.sellerId) {
      throw new InvalidOperationException(
        "ERR_SELF_EXCHANGE",
        "No puedes aceptar una oferta dirigida a tu propia necesidad."
      );
    }

    const totalTL = dto.isSolidarityDonation ? 0 : dto.unitPriceTL * dto.acceptedQuantity;

    // Check balance
    const balance = await this.walletService.getAvailableBalance(dto.buyerId);
    if (balance.availableTL < totalTL) {
      throw new InvalidOperationException(
        "ERR_INSUFFICIENT_FUNDS",
        `Saldo insuficiente para aceptar la oferta. Requieres ${totalTL} TL y dispones de ${balance.availableTL} TL.`
      );
    }

    const escrowId = crypto.randomUUID();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 72 * 60 * 60 * 1000).toISOString();

    const escrow = new EscrowContract({
      id: escrowId,
      buyerId: dto.buyerId,
      sellerId: dto.sellerId,
      needId: dto.needId,
      offerId: dto.offerId,
      quantityCommitted: dto.acceptedQuantity,
      unitPriceTL: dto.unitPriceTL,
      totalAmountTL: totalTL,
      isSolidarityDonation: dto.isSolidarityDonation,
      status: EscrowStatus.LOCKED_72H,
      expiresAt,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    });

    if (totalTL > 0) {
      await this.walletService.lockEscrowFunds(dto.buyerId, escrowId, totalTL);
    }

    await this.escrowRepo.create(escrow);

    return {
      success: true,
      escrowId: escrow.id,
      status: EscrowStatus.LOCKED_72H,
      quantityCommitted: dto.acceptedQuantity,
      totalTL,
      expiresAt,
      message: "Oferta de necesidad aceptada. Custodia de 72 horas iniciada.",
    };
  }
}
