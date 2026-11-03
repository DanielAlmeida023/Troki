import {
  IEscrowServiceContract,
  RequestItemEscrowDTO,
  AcceptNeedOfferEscrowDTO,
  EscrowCreationResult,
  EscrowStatus,
} from "../../../shared/contracts/exchange-contracts.js";
import { EntityNotFoundException } from "../../../shared/contracts/error-contracts.js";
import { RequestItemEscrowUseCase } from "./RequestItemEscrowUseCase.js";
import { AcceptNeedOfferEscrowUseCase } from "./AcceptNeedOfferEscrowUseCase.js";
import { IEscrowRepository } from "../repositories/IEscrowRepository.js";

export class EscrowServiceFacade implements IEscrowServiceContract {
  constructor(
    private requestItemUseCase: RequestItemEscrowUseCase,
    private acceptNeedOfferUseCase: AcceptNeedOfferEscrowUseCase,
    private escrowRepo: IEscrowRepository
  ) {}

  public async createFromItemRequest(dto: RequestItemEscrowDTO): Promise<EscrowCreationResult> {
    return await this.requestItemUseCase.execute(dto);
  }

  public async createFromNeedOffer(dto: AcceptNeedOfferEscrowDTO): Promise<EscrowCreationResult> {
    return await this.acceptNeedOfferUseCase.execute(dto);
  }

  public async getEscrowState(escrowId: string): Promise<{ status: EscrowStatus; meetingScheduled: boolean }> {
    const escrow = await this.escrowRepo.findById(escrowId);
    if (!escrow) {
      throw new EntityNotFoundException("Contrato de custodia", escrowId);
    }
    return {
      status: escrow.getStatus(),
      meetingScheduled: !!escrow.meetingId,
    };
  }
}
