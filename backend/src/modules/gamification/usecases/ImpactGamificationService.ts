import { IImpactRepository } from "../repositories/IImpactRepository.js";
import { UserImpactProfile } from "../domain/ImpactRecord.js";
import { ACVCalculator } from "../services/ACVCalculator.js";
import { EscrowContract } from "../../escrow/domain/EscrowContract.js";
import { CategoryEnum, IItemStockReaderContract } from "../../../shared/contracts/exchange-contracts.js";

export class ImpactGamificationService {
  constructor(
    private impactRepo: IImpactRepository,
    private itemReader?: IItemStockReaderContract
  ) {}

  public async recordExchangeImpact(
    escrow: EscrowContract,
    category = CategoryEnum.LIBROS,
    isCachimboRecipient = false
  ): Promise<void> {
    const savings = ACVCalculator.calculate(category, escrow.quantityCommitted);

    // Update Buyer
    let buyerProfile = await this.impactRepo.getUserProfile(escrow.buyerId);
    if (!buyerProfile) {
      buyerProfile = UserImpactProfile.createDefault(escrow.buyerId);
    }
    buyerProfile.recordExchange(
      savings.co2eKg,
      savings.waterLiters,
      savings.wasteDivertedKg,
      false
    );
    await this.impactRepo.saveUserProfile(buyerProfile);

    // Update Seller
    let sellerProfile = await this.impactRepo.getUserProfile(escrow.sellerId);
    if (!sellerProfile) {
      sellerProfile = UserImpactProfile.createDefault(escrow.sellerId);
    }
    sellerProfile.recordExchange(
      savings.co2eKg,
      savings.waterLiters,
      savings.wasteDivertedKg,
      isCachimboRecipient
    );
    await this.impactRepo.saveUserProfile(sellerProfile);
  }
}
