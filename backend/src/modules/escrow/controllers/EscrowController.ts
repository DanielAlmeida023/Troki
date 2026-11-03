import { RequestItemEscrowUseCase } from "../usecases/RequestItemEscrowUseCase.js";
import { AcceptNeedOfferEscrowUseCase } from "../usecases/AcceptNeedOfferEscrowUseCase.js";
import { CancelEscrowUseCase } from "../usecases/CancelEscrowUseCase.js";
import { IEscrowRepository } from "../repositories/IEscrowRepository.js";
import {
  RequestItemEscrowSchema,
  AcceptNeedOfferEscrowSchema,
} from "../../../shared/contracts/exchange-contracts.js";
import { EntityNotFoundException } from "../../../shared/contracts/error-contracts.js";

export class EscrowController {
  constructor(
    private requestItemUseCase: RequestItemEscrowUseCase,
    private acceptNeedOfferUseCase: AcceptNeedOfferEscrowUseCase,
    private cancelEscrowUseCase: CancelEscrowUseCase,
    private escrowRepo: IEscrowRepository
  ) {}

  public async requestItem(body: unknown) {
    const dto = RequestItemEscrowSchema.parse(body);
    return await this.requestItemUseCase.execute(dto);
  }

  public async acceptNeedOffer(body: unknown) {
    const dto = AcceptNeedOfferEscrowSchema.parse(body);
    return await this.acceptNeedOfferUseCase.execute(dto);
  }

  public async getEscrowDetails(escrowId: string) {
    const escrow = await this.escrowRepo.findById(escrowId);
    if (!escrow) {
      throw new EntityNotFoundException("Contrato de custodia", escrowId);
    }
    return escrow.toJSON();
  }

  public async cancel(escrowId: string, userId: string, reason?: string) {
    return await this.cancelEscrowUseCase.execute({ escrowId, userId, reason });
  }
}
