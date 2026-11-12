import { RequestItemEscrowUseCase } from "../usecases/RequestItemEscrowUseCase.js";
import { AcceptNeedOfferEscrowUseCase } from "../usecases/AcceptNeedOfferEscrowUseCase.js";
import { CancelEscrowUseCase, type CancelEscrowDTO } from "../usecases/CancelEscrowUseCase.js";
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

  public async getById(escrowId: string) {
    return await this.getEscrowDetails(escrowId);
  }

  public async listByUser(userId: string) {
    const list = await this.escrowRepo.findByUserId(userId);
    return list.map((e) => e.toJSON());
  }

  public async cancel(
    escrowIdOrDto: string | CancelEscrowDTO,
    userId?: string,
    reason?: string,
    referenceTime?: Date
  ) {
    if (typeof escrowIdOrDto === "string") {
      return await this.cancelEscrowUseCase.execute({
        escrowId: escrowIdOrDto,
        userId: userId!,
        reason,
        referenceTime,
      });
    }
    return await this.cancelEscrowUseCase.execute(escrowIdOrDto);
  }
}
