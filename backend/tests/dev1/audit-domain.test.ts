import { describe, expect, it, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import {
  CategoryEnum,
  EscrowStatus,
  ItemCondition,
  type IEscrowServiceContract,
} from '../../src/shared/contracts/exchange-contracts.js';
import {
  acceptOfferSchema,
  createItemSchema,
  publishNeedSchema,
  safePointSchema,
  patchItemSchema,
  submitOfferSchema,
} from '../../src/shared/contracts/marketplace-contracts.js';
import type { Actor, IUnitOfWork, SqlClient } from '../../src/shared/db/unit-of-work.js';
import type { Need } from '../../src/modules/needs/domain/entities/Need.js';
import type {
  NeedOffer,
  NeedCommitment,
} from '../../src/modules/needs/domain/entities/NeedOffer.js';
import type { INeedRepository } from '../../src/modules/needs/domain/INeedRepository.js';
import { NeedsManagementService } from '../../src/modules/needs/NeedsManagementService.js';
import { CalculatePriceUseCase } from '../../src/modules/valuation/use-cases/CalculatePriceUseCase.js';
import { CreateItemUseCase } from '../../src/modules/catalog/use-cases/CreateItemUseCase.js';
import type { IItemRepository } from '../../src/modules/catalog/domain/repositories/IItemRepository.js';

const now = new Date('2026-11-03T12:00:00Z');
const clock = { now: () => now };
function fixture(
  options: {
    donation?: boolean;
    eligible?: boolean;
    resultStatus?: EscrowStatus;
    existing?: boolean;
  } = {},
) {
  const buyer = randomUUID(),
    seller = randomUUID(),
    escrowId = randomUUID();
  const need: Need = {
    id: randomUUID(),
    owner_id: buyer,
    title: 'Batas para laboratorio',
    description: '',
    category: CategoryEnum.BATAS,
    specs: { size: 'M' },
    preferred_safe_point: 'TINKUY',
    quantity_needed: 3,
    quantity_pending: 3,
    quantity_committed: 0,
    quantity_received: 0,
    status: 'OPEN',
    created_at: now,
    expires_at: new Date(now.getTime() + 86400000),
  };
  const offer: NeedOffer = {
    id: randomUUID(),
    need_id: need.id,
    seller_id: seller,
    quantity_offered: 2,
    condition: ItemCondition.BUENO,
    specs: { size: 'M' },
    operational_checklist: { functional: true, safe: true, clean: true },
    unit_price_tl: options.donation ? 0 : 36,
    is_solidarity_donation: options.donation ?? false,
    status: 'PENDING',
    created_at: now,
  };
  const commitment: NeedCommitment = {
    escrow_id: escrowId,
    need_id: need.id,
    offer_id: offer.id,
    quantity: 1,
    status: 'COMMITTED',
    created_at: now,
  };
  const repo: INeedRepository = {
    findNeed: vi.fn(async () => structuredClone(need)),
    insertNeed: vi.fn(async () => {}),
    insertOffer: vi.fn(async () => {}),
    findOffer: vi.fn(async () => structuredClone(offer)),
    findCommitment: vi.fn(async () => (options.existing ? commitment : undefined)),
    findCommitmentByEscrow: vi.fn(async () => commitment),
    commit: vi.fn(async () => {}),
    settle: vi.fn(async () => {}),
    listOffers: vi.fn(async () => [offer]),
  };
  const tx: SqlClient = { query: async () => ({ rows: [], rowCount: 0 }) };
  const db: IUnitOfWork = {
    run: async <T>(_actor: Actor, work: (tx: SqlClient) => Promise<T>) => work(tx),
  };
  const adapter: IEscrowServiceContract = {
    createFromItemRequest: vi.fn(async () => ({
      success: true,
      escrowId,
      status: EscrowStatus.LOCKED_72H,
    })),
    createFromNeedOffer: vi.fn(async () => ({
      success: true,
      escrowId,
      status: options.resultStatus ?? EscrowStatus.LOCKED_72H,
    })),
    getEscrowState: vi.fn(async () => ({
      status: options.resultStatus ?? EscrowStatus.LOCKED_72H,
      meetingScheduled: true,
    })),
  };
  const eligibility = { isFreshmanInTransaction: vi.fn(async () => options.eligible ?? false) };
  const service = new NeedsManagementService(
    db,
    () => repo,
    new CalculatePriceUseCase(),
    { forTransaction: () => adapter },
    clock,
    eligibility,
  );
  return { service, repo, need, offer, buyer, adapter, eligibility, tx, escrowId };
}

describe('Auditoría de fronteras de dominio y contratos Dev 2', () => {
  it('omitir fotos en creación es válido y PATCH no hereda ese default', () => {
    const input = createItemSchema.parse({
      title: 'Bata sin foto',
      category: 'BATAS',
      condition: 'BUENO',
      specs: { size: 'M' },
      operationalChecklist: { functional: true, safe: true, clean: true },
      quantityTotal: 1,
      preferredSafePoint: 'TINKUY',
    });
    expect(input.imageIds).toEqual([]);
    expect(patchItemSchema.parse({ title: 'Solo título' })).toEqual({ title: 'Solo título' });
    expect(patchItemSchema.parse({ imageIds: [] })).toEqual({ imageIds: [] });
  });
  it('no permite falsear la elegibilidad de donación mediante el booleano heredado', async () => {
    const f = fixture({ donation: true, eligible: false });
    await expect(
      f.service.acceptOffer(f.buyer, true, {
        needId: f.need.id,
        offerId: f.offer.id,
        acceptedQuantity: 1,
      }),
    ).rejects.toMatchObject({ status: 403, code: 'FRESHMAN_REQUIRED' });
    expect(f.eligibility.isFreshmanInTransaction).toHaveBeenCalledWith(f.tx, f.buyer);
    expect(f.adapter.createFromNeedOffer).not.toHaveBeenCalled();
    expect(f.repo.commit).not.toHaveBeenCalled();
  });
  it('usa la identidad actual para aceptar una donación aunque el argumento heredado esté obsoleto', async () => {
    const f = fixture({ donation: true, eligible: true });
    expect(
      (
        await f.service.acceptOffer(f.buyer, false, {
          needId: f.need.id,
          offerId: f.offer.id,
          acceptedQuantity: 1,
        })
      ).escrowId,
    ).toBe(f.escrowId);
    expect(f.repo.commit).toHaveBeenCalledOnce();
  });
  it('rechaza respuestas de creación incoherentes antes de comprometer unidades', async () => {
    const f = fixture({ resultStatus: EscrowStatus.COMPLETED });
    await expect(
      f.service.acceptOffer(f.buyer, false, {
        needId: f.need.id,
        offerId: f.offer.id,
        acceptedQuantity: 1,
      }),
    ).rejects.toMatchObject({ status: 503, code: 'INVALID_ESCROW_RESPONSE' });
    expect(f.repo.commit).not.toHaveBeenCalled();
  });
  it('la repetición idempotente devuelve el estado real y no vuelve a crear Escrow', async () => {
    const f = fixture({ existing: true, resultStatus: EscrowStatus.MEETING_SCHEDULED });
    expect(
      (
        await f.service.acceptOffer(f.buyer, false, {
          needId: f.need.id,
          offerId: f.offer.id,
          acceptedQuantity: 1,
        })
      ).status,
    ).toBe(EscrowStatus.MEETING_SCHEDULED);
    expect(f.adapter.createFromNeedOffer).not.toHaveBeenCalled();
    expect(f.repo.commit).not.toHaveBeenCalled();
  });
  it.each([0, -1, 1.5])(
    'rechaza cantidad interna %s antes de tocar repositorios',
    async (quantity) => {
      const f = fixture();
      expect(() =>
        f.service.acceptOffer(f.buyer, false, {
          needId: f.need.id,
          offerId: f.offer.id,
          acceptedQuantity: quantity,
        }),
      ).toThrow();
      expect(f.repo.findNeed).not.toHaveBeenCalled();
    },
  );
  it('valida publicación y oferta también cuando se invocan fuera de HTTP', () => {
    const f = fixture();
    const publication = publishNeedSchema.parse({
      title: 'Necesito batas',
      category: 'BATAS',
      specs: { size: 'M' },
      quantityNeeded: 1,
      preferredSafePoint: 'TINKUY',
    });
    expect(() => f.service.publish(f.buyer, { ...publication, quantityNeeded: -1 })).toThrow();
    const input = submitOfferSchema.parse({
      quantityOffered: 1,
      condition: 'BUENO',
      specs: { size: 'M' },
      operationalChecklist: { functional: true, safe: true, clean: true },
    });
    expect(() =>
      f.service.submitOffer(f.buyer, f.need.id, { ...input, quantityOffered: 0 }),
    ).toThrow();
    expect(f.repo.findNeed).not.toHaveBeenCalled();
  });
  it('el caso de uso de creación valida antes de insertar, aunque no pase por un controlador', async () => {
    const input = createItemSchema.parse({
      title: 'Bata de laboratorio',
      category: 'BATAS',
      condition: 'BUENO',
      specs: { size: 'M' },
      operationalChecklist: { functional: true, safe: true, clean: true },
      quantityTotal: 1,
      preferredSafePoint: 'TINKUY',
      imageIds: [randomUUID()],
    });
    const repo: IItemRepository = {
      findById: vi.fn(async () => undefined),
      insert: vi.fn(async () => {}),
      update: vi.fn(async () => {}),
      replaceImages: vi.fn(async () => {}),
    };
    await expect(
      new CreateItemUseCase(new CalculatePriceUseCase(), clock).execute(
        randomUUID(),
        { ...input, quantityTotal: 0 },
        repo,
      ),
    ).rejects.toThrow();
    expect(repo.insert).not.toHaveBeenCalled();
  });
  it('el motor no confunde flags no booleanos con una donación gratuita', () => {
    const malicious = {
      category: CategoryEnum.BATAS,
      condition: ItemCondition.EXCELENTE,
      isSolidarityDonation: 'false',
    };
    // A parsed remote module payload can violate TypeScript types at runtime.
    expect(() =>
      new CalculatePriceUseCase().execute(
        malicious as unknown as Parameters<CalculatePriceUseCase['execute']>[0],
      ),
    ).toThrow();
  });
  it('admite el identificador estructurado de un nuevo Punto Seguro, sin congelar su catálogo', () => {
    expect(safePointSchema.parse('BIBLIOTECA_CENTRAL')).toBe('BIBLIOTECA_CENTRAL');
    expect(() => safePointSchema.parse('Te espero en otro lugar')).toThrow();
    expect(() =>
      acceptOfferSchema.parse({
        needId: randomUUID(),
        offerId: randomUUID(),
        acceptedQuantity: 1,
        buyerId: randomUUID(),
      }),
    ).toThrow();
  });
});
