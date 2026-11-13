import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { DAYS_60, type Clock } from '../../shared/clock.js';
import { invariant } from '../../shared/contracts/error-contracts.js';
import { EscrowStatus } from '../../shared/contracts/exchange-contracts.js';
import type {
  INeedFulfillmentContract,
  ITransactionalEscrowPort,
  IUserEligibilityContract,
} from '../../shared/contracts/integration-contracts.js';
import {
  EscrowCreationResultSchema,
  EscrowStateSchema,
} from '../../shared/contracts/integration-contracts.js';
import type {
  AcceptOfferInput,
  PublishNeedInput,
  SubmitOfferInput,
} from '../../shared/contracts/marketplace-contracts.js';
import {
  acceptOfferSchema,
  publishNeedSchema,
  submitOfferSchema,
} from '../../shared/contracts/marketplace-contracts.js';
import type { IUnitOfWork, SqlClient } from '../../shared/db/unit-of-work.js';
import { validateSpecs } from '../../shared/contracts/marketplace-specifications.js';
import type { IValuationEngine } from '../../shared/contracts/valuation-contracts.js';
import type { Need } from './domain/entities/Need.js';
import type { NeedOffer } from './domain/entities/NeedOffer.js';
import type { INeedRepository } from './domain/INeedRepository.js';
type RepoFactory = (tx: SqlClient) => INeedRepository;
export class NeedsManagementService implements INeedFulfillmentContract {
  constructor(
    private readonly db: IUnitOfWork,
    private readonly repos: RepoFactory,
    private readonly valuation: IValuationEngine,
    private readonly escrow: ITransactionalEscrowPort,
    private readonly clock: Clock,
    private readonly eligibility: IUserEligibilityContract,
  ) {}
  publish(owner: string, input: PublishNeedInput) {
    input = publishNeedSchema.parse(input);
    const specs = validateSpecs(input.category, input.specs);
    const now = this.clock.now();
    const need: Need = {
      id: randomUUID(),
      owner_id: owner,
      title: input.title,
      description: input.description,
      category: input.category,
      specs,
      preferred_safe_point: input.preferredSafePoint,
      quantity_needed: input.quantityNeeded,
      quantity_pending: input.quantityNeeded,
      quantity_committed: 0,
      quantity_received: 0,
      status: 'OPEN',
      created_at: now,
      expires_at: new Date(now.getTime() + DAYS_60),
    };
    return this.db.run({ userId: owner }, async (tx) => {
      await this.repos(tx).insertNeed(need);
      return need;
    });
  }
  get(id: string, userId?: string) {
    return this.db.run({ userId }, async (tx) => {
      const n = await this.repos(tx).findNeed(id);
      invariant(
        n && (n.owner_id === userId || (n.status === 'OPEN' && n.expires_at > this.clock.now())),
        404,
        'NEED_NOT_FOUND',
        'Necesidad no disponible.',
      );
      return n;
    });
  }
  submitOffer(seller: string, needId: string, input: SubmitOfferInput) {
    input = submitOfferSchema.parse(input);
    return this.db.run({ userId: seller }, async (tx) => {
      const repo = this.repos(tx);
      const need = await repo.findNeed(needId);
      invariant(need, 404, 'NEED_NOT_FOUND', 'Necesidad no encontrada.');
      invariant(
        need.status === 'OPEN' && need.expires_at > this.clock.now() && need.quantity_pending > 0,
        409,
        'NEED_CLOSED',
        'La necesidad no admite ofertas.',
      );
      invariant(
        need.owner_id !== seller,
        422,
        'SELF_OFFER',
        'No puedes ofertar a tu propia necesidad.',
      );
      invariant(
        input.quantityOffered <= need.quantity_pending,
        422,
        'EXCESS_QUANTITY',
        'La oferta supera las unidades pendientes.',
      );
      const specs = validateSpecs(need.category, input.specs);
      invariant(
        Object.entries(need.specs).every(([key, value]) => specs[key] === value),
        422,
        'SPEC_MISMATCH',
        'La oferta no cumple las especificaciones solicitadas.',
      );
      const price = await this.valuation.execute(
        {
          category: need.category,
          condition: input.condition,
          isSolidarityDonation: input.isSolidarityDonation,
          customPriceTL: input.customPriceTL,
        },
        tx,
      );
      const offer: NeedOffer = {
        id: randomUUID(),
        need_id: needId,
        seller_id: seller,
        quantity_offered: input.quantityOffered,
        condition: input.condition,
        specs,
        operational_checklist: input.operationalChecklist,
        unit_price_tl: price.unitPriceTL,
        is_solidarity_donation: input.isSolidarityDonation,
        status: 'PENDING',
        created_at: this.clock.now(),
      };
      await repo.insertOffer(offer);
      return offer;
    });
  }
  // The legacy boolean is intentionally ignored: only persisted identity determines eligibility.
  acceptOffer(buyer: string, _isFreshman: boolean, input: AcceptOfferInput) {
    input = acceptOfferSchema.parse(input);
    return this.db.run({ userId: buyer }, async (tx) => {
      const repo = this.repos(tx);
      const visible = await repo.findNeed(input.needId, false);
      invariant(visible, 404, 'NEED_NOT_FOUND', 'Necesidad no encontrada.');
      invariant(visible.owner_id === buyer, 403, 'NOT_OWNER', 'Solo el autor puede aceptar ofertas.');
      const need = await repo.findNeed(input.needId, true);
      invariant(need, 404, 'NEED_NOT_FOUND', 'Necesidad no encontrada.');
      const offer = await repo.findOffer(need.id, input.offerId, true);
      invariant(offer, 404, 'OFFER_NOT_FOUND', 'Oferta no encontrada.');
      const existing = await repo.findCommitment(offer.id);
      if (existing) {
        invariant(
          existing.status === 'COMMITTED' && existing.quantity === input.acceptedQuantity,
          409,
          'OFFER_ALREADY_RESOLVED',
          'La oferta ya fue aceptada con otros términos o resuelta.',
        );
        const parsedState = EscrowStateSchema.safeParse(
          await this.escrow.forTransaction(tx).getEscrowState(existing.escrow_id),
        );
        invariant(
          parsedState.success,
          503,
          'INVALID_ESCROW_RESPONSE',
          'El servicio Escrow devolvió un estado inválido.',
        );
        const state = parsedState.data;
        return {
          success: true,
          escrowId: existing.escrow_id,
          status: state.status,
          need,
        };
      }
      invariant(
        need.status === 'OPEN' && need.expires_at > this.clock.now(),
        409,
        'NEED_CLOSED',
        'La necesidad está cerrada o caducada.',
      );
      invariant(
        offer.status === 'PENDING',
        409,
        'OFFER_ALREADY_RESOLVED',
        'La oferta ya fue resuelta.',
      );
      invariant(
        input.acceptedQuantity <= offer.quantity_offered &&
          input.acceptedQuantity <= need.quantity_pending,
        422,
        'EXCESS_QUANTITY',
        'La cantidad supera la oferta o el saldo pendiente.',
      );
      invariant(
        !offer.is_solidarity_donation ||
          (await this.eligibility.isFreshmanInTransaction(tx, buyer)),
        403,
        'FRESHMAN_REQUIRED',
        'La donación solidaria está reservada para cachimbos.',
      );
      const parsedResult = EscrowCreationResultSchema.safeParse(
        await this.escrow.forTransaction(tx).createFromNeedOffer({
          needId: need.id,
          offerId: offer.id,
          buyerId: buyer,
          sellerId: offer.seller_id,
          acceptedQuantity: input.acceptedQuantity,
          unitPriceTL: offer.unit_price_tl,
          isSolidarityDonation: offer.is_solidarity_donation,
        }),
      );
      invariant(
        parsedResult.success,
        503,
        'INVALID_ESCROW_RESPONSE',
        'El servicio Escrow devolvió un resultado inválido.',
      );
      const result = parsedResult.data;
      invariant(
        result.success,
        422,
        'ESCROW_REJECTED',
        result.errorMessage ?? 'No se pudo constituir el Escrow.',
      );
      invariant(
        result.status === EscrowStatus.LOCKED_72H && result.escrowId,
        503,
        'INVALID_ESCROW_RESPONSE',
        'La aceptación requiere un Escrow vigente con identificador.',
      );
      need.quantity_pending -= input.acceptedQuantity;
      need.quantity_committed += input.acceptedQuantity;
      await repo.commit(need, offer, {
        escrow_id: result.escrowId!,
        need_id: need.id,
        offer_id: offer.id,
        quantity: input.acceptedQuantity,
        status: 'COMMITTED',
        created_at: this.clock.now(),
      });
      return { ...result, need };
    });
  }
  listOffers(user: string, needId: string) {
    return this.db.run({ userId: user }, (tx) => this.repos(tx).listOffers(needId));
  }
  async settleInTransaction(
    tx: SqlClient,
    escrowId: string,
    outcome: 'COMPLETED' | 'CANCELLED',
  ): Promise<void> {
    z.uuid().parse(escrowId);
    z.enum(['COMPLETED', 'CANCELLED']).parse(outcome);
    const repo = this.repos(tx);
    const initial = await repo.findCommitmentByEscrow(escrowId);
    invariant(initial, 404, 'COMMITMENT_NOT_FOUND', 'Compromiso no encontrado.');
    const need = (await repo.findNeed(initial.need_id, true))!;
    const offer = (await repo.findOffer(need.id, initial.offer_id, true))!;
    const commitment = (await repo.findCommitmentByEscrow(escrowId))!;
    if (commitment.status === outcome) return;
    invariant(
      commitment.status === 'COMMITTED',
      409,
      'CONFLICTING_SETTLEMENT',
      'El compromiso ya se resolvió con un resultado diferente.',
    );
    need.quantity_committed -= commitment.quantity;
    if (outcome === 'COMPLETED') need.quantity_received += commitment.quantity;
    else need.quantity_pending += commitment.quantity;
    need.status =
      need.quantity_received === need.quantity_needed
        ? 'FULFILLED'
        : need.expires_at <= this.clock.now()
          ? 'EXPIRED'
          : 'OPEN';
    offer.status = outcome;
    commitment.status = outcome;
    await repo.settle(need, offer, commitment);
  }
}
