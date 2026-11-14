import { describe, it, expect, beforeEach } from 'vitest';
import crypto from 'node:crypto';
import { createContainer, AppContainer, PostgresContainer } from '../../src/core/container.js';
import { createHandler } from '../../src/http/handler.js';
import { testClient } from '../helpers/http.js';
import { EscrowContract } from '../../src/modules/escrow/domain/EscrowContract.js';
import {
  CategoryEnum,
  EscrowStatus,
  AttireColorEnum,
  AttireUpperEnum,
} from '../../src/shared/contracts/exchange-contracts.js';

describe('Dev 2: HTTP Routes & End-to-End API Dispatcher', () => {
  let inMemory: AppContainer;
  let container: PostgresContainer;
  let app: ReturnType<typeof testClient>;

  const studentUser = {
    id: crypto.randomUUID(),
    email: '20260001@pucp.edu.pe',
    fullName: 'Estudiante PUCP',
    isFreshman: true,
    role: 'USER' as const,
  };

  const sellerUser = {
    id: crypto.randomUUID(),
    email: '20240002@pucp.edu.pe',
    fullName: 'Vendedor PUCP',
    isFreshman: false,
    role: 'USER' as const,
  };

  const adminUser = {
    id: crypto.randomUUID(),
    email: 'admin@pucp.edu.pe',
    fullName: 'Admin Moderador',
    isFreshman: false,
    role: 'ADMIN' as const,
  };

  const fakeSessionToken = 'test-session-token-student';
  const fakeSellerToken = 'test-session-token-seller';
  const fakeAdminToken = 'test-session-token-admin';

  beforeEach(() => {
    inMemory = createContainer();

    container = {
      ...inMemory,
      db: {} as unknown as PostgresContainer['db'],
      valuation: {} as unknown as PostgresContainer['valuation'],
      simulation: false,
      integrationMode: 'configured',
      auth: {
        authenticate: async (token: string) => {
          if (token === fakeSessionToken) return studentUser;
          if (token === fakeSellerToken) return sellerUser;
          if (token === fakeAdminToken) return adminUser;
          return undefined;
        },
      } as unknown as PostgresContainer['auth'],
      catalog: {} as unknown as PostgresContainer['catalog'],
      images: {} as unknown as PostgresContainer['images'],
      needs: {} as unknown as PostgresContainer['needs'],
      search: {} as unknown as PostgresContainer['search'],
      expiry: {} as unknown as PostgresContainer['expiry'],
      escrowPort: inMemory.escrowFacade as unknown as PostgresContainer['escrowPort'],
      walletService: inMemory.walletService,
    };

    const handler = createHandler({
      container,
      origin: 'http://localhost:3000',
      secureCookies: false,
    });

    app = testClient(handler);
  });

  const authHeader = (token: string) => ({
    authorization: `Bearer ${token}`,
  });

  it('serves pilot activity through the full HTTP dispatcher and requires authentication', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/gamification/activity',
      headers: authHeader(fakeSessionToken),
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({
      personal: { completedExchanges: 0, deliveries: 0, receipts: 0, donations: 0, participants: 0 },
      campus: { completedExchanges: 0, deliveries: 0, receipts: 0, donations: 0, participants: 0 },
    });
    const unauthenticated = await app.inject({method: 'GET', url: '/api/v1/gamification/activity'});
    expect(unauthenticated.statusCode).toBe(401);
  });

  it('claims seed bonus and checks wallet balance through HTTP', async () => {
    // 1. Claim seed bonus (+50 TL)
    const seedRes = await app.inject({
      method: 'POST',
      url: '/api/v1/wallets/seed',
      headers: authHeader(fakeSessionToken),
    });
    expect(seedRes.statusCode).toBe(201);
    expect(seedRes.json().balance).toBe(50);

    // 2. Query wallet balance
    const walletRes = await app.inject({
      method: 'GET',
      url: '/api/v1/wallets/me',
      headers: authHeader(fakeSessionToken),
    });
    expect(walletRes.statusCode).toBe(200);
    const walletData = walletRes.json();
    expect(walletData.balanceAvailable).toBe(50);
    expect(walletData.balanceLocked).toBe(0);
    expect(walletData.totalBalance).toBe(50);
  });

  it('lists PUCP safe points through HTTP', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/coordination/safe-points',
      headers: authHeader(fakeSessionToken),
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().data.length).toBeGreaterThan(0);
  });

  it('executes full exchange lifecycle via HTTP endpoints: request -> propose -> accept -> checkin -> qr -> impact', async () => {
    // 1. Seed wallets for buyer and seller
    await app.inject({
      method: 'POST',
      url: '/api/v1/wallets/seed',
      headers: authHeader(fakeSessionToken),
    });
    await app.inject({
      method: 'POST',
      url: '/api/v1/wallets/seed',
      headers: authHeader(fakeSellerToken),
    });

    // 2. Setup item in stock
    const itemId = crypto.randomUUID();
    inMemory.itemStockReader.addItem({
      id: itemId,
      sellerId: sellerUser.id,
      title: 'Bata de Laboratorio',
      category: CategoryEnum.BATAS,
      unitPriceTL: 20,
      isSolidarityDonation: false,
      quantityAvailable: 1,
    });

    // 3. Request item escrow via HTTP
    const reqRes = await app.inject({
      method: 'POST',
      url: '/api/v1/escrow/request',
      headers: authHeader(fakeSessionToken),
      payload: {
        itemId,
        requestedQuantity: 1,
      },
    });
    expect(reqRes.statusCode).toBe(201);
    const escrowResult = reqRes.json();
    expect(escrowResult.success).toBe(true);
    expect(escrowResult.status).toBe(EscrowStatus.LOCKED_72H);
    const escrowId = escrowResult.escrowId as string;

    // 4. Inspect escrow details via HTTP
    const detailRes = await app.inject({
      method: 'GET',
      url: `/api/v1/escrow/${escrowId}`,
      headers: authHeader(fakeSessionToken),
    });
    expect(detailRes.statusCode).toBe(200);
    expect(detailRes.json().status).toBe(EscrowStatus.LOCKED_72H);

    // 5. Propose meeting via HTTP
    const scheduledTime = new Date(Date.now() + 5 * 3600 * 1000).toISOString();
    const proposeRes = await app.inject({
      method: 'POST',
      url: '/api/v1/coordination/propose',
      headers: authHeader(fakeSessionToken),
      payload: {
        escrowId,
        safePointId: 'SP-BIB-CENTRAL',
        scheduledAt: scheduledTime,
        attire: {
          color: AttireColorEnum.AZUL,
          upper: AttireUpperEnum.POLO,
        },
      },
    });
    expect(proposeRes.statusCode).toBe(201);
    const meetingId = proposeRes.json().meetingId as string;

    // 6. Accept meeting via HTTP (by seller)
    const acceptRes = await app.inject({
      method: 'POST',
      url: '/api/v1/coordination/accept',
      headers: authHeader(fakeSellerToken),
      payload: {
        meetingId,
        attire: {
          color: AttireColorEnum.NEGRO,
          upper: AttireUpperEnum.CASACA,
        },
      },
    });
    expect(acceptRes.statusCode).toBe(200);

    const beforeArrival = await app.inject({method: 'GET', url: `/api/v1/coordination/${escrowId}`, headers: authHeader(fakeSessionToken)});
    expect(beforeArrival.statusCode).toBe(200);
    expect(beforeArrival.json().buyerCheckinAt).toBeNull();
    expect(beforeArrival.json().sellerCheckinAt).toBeNull();

    // 7. Check-in at safe point totem (Buyer and Seller)
    const checkinBuyerRes = await app.inject({
      method: 'POST',
      url: '/api/v1/verification/totem-checkin',
      headers: authHeader(fakeSessionToken),
      payload: {
        escrowId,
        userLatitude: -12.0694,
        userLongitude: -77.0801,
        totemQrStaticSecret: 'TOTEM_SECRET_BIB_CENTRAL_2026',
      },
    });
    expect(checkinBuyerRes.statusCode, checkinBuyerRes.body).toBe(200);

    for (const token of [fakeSessionToken, fakeSellerToken]) {
      const arrival = await app.inject({method: 'GET', url: `/api/v1/coordination/${escrowId}`, headers: authHeader(token)});
      expect(arrival.statusCode).toBe(200);
      expect(arrival.json().buyerCheckinAt).toEqual(expect.any(String));
      expect(arrival.json().sellerCheckinAt).toBeNull();
    }

    const checkinSellerRes = await app.inject({
      method: 'POST',
      url: '/api/v1/verification/totem-checkin',
      headers: authHeader(fakeSellerToken),
      payload: {
        escrowId,
        userLatitude: -12.0694,
        userLongitude: -77.0801,
        totemQrStaticSecret: 'TOTEM_SECRET_BIB_CENTRAL_2026',
      },
    });
    expect(checkinSellerRes.statusCode, checkinSellerRes.body).toBe(200);
    expect(checkinSellerRes.json().newStatus).toBe(EscrowStatus.CHECKED_IN_BOTH);
    const bothArrived = await app.inject({method: 'GET', url: `/api/v1/coordination/${escrowId}`, headers: authHeader(fakeSessionToken)});
    expect(bothArrived.json().buyerCheckinAt).toEqual(expect.any(String));
    expect(bothArrived.json().sellerCheckinAt).toEqual(expect.any(String));

    // 8. Generate dynamic QR (Seller)
    const qrGenRes = await app.inject({
      method: 'POST',
      url: '/api/v1/verification/generate-qr',
      headers: authHeader(fakeSellerToken),
      payload: { escrowId },
    });
    expect(qrGenRes.statusCode).toBe(200);
    const { token: qrToken } = qrGenRes.json() as unknown as { token: string };

    // 9. Redeem dynamic QR (Buyer scans)
    const redeemRes = await app.inject({
      method: 'POST',
      url: '/api/v1/verification/redeem-qr',
      headers: authHeader(fakeSessionToken),
      payload: {
        escrowId,
        qrToken,
      },
    });
    expect(redeemRes.statusCode).toBe(200);
    expect(redeemRes.json().success).toBe(true);
    expect(redeemRes.json().status).toBe(EscrowStatus.COMPLETED);

    // 10. Query user impact profile via HTTP
    const impactRes = await app.inject({
      method: 'GET',
      url: '/api/v1/gamification/impact/me',
      headers: authHeader(fakeSessionToken),
    });
    expect(impactRes.statusCode).toBe(200);
    expect(impactRes.json().totalExchanges).toBe(1);

    // 11. Query kiosk metrics via HTTP
    const kioskRes = await app.inject({
      method: 'GET',
      url: '/api/v1/gamification/kiosk',
      headers: authHeader(fakeSessionToken),
    });
    expect(kioskRes.statusCode).toBe(200);
    expect(kioskRes.json().totalExchangesCompleted).toBeGreaterThanOrEqual(1);

    // 12. Query certificate via HTTP
    const certRes = await app.inject({
      method: 'GET',
      url: '/api/v1/gamification/certificate?studentName=Estudiante%20PUCP',
      headers: authHeader(fakeSessionToken),
    });
    expect(certRes.statusCode).toBe(200);
    expect(certRes.json().studentName).toBe('Estudiante PUCP');
    expect(certRes.json().certificateId).toBeDefined();
    expect(certRes.json().verificationHash).toBeDefined();
  });

  it('submits a dispute report and lists pending reports for admin', async () => {
    const escrowId = crypto.randomUUID();
    const mockEscrow = new EscrowContract({
      id: escrowId,
      buyerId: studentUser.id,
      sellerId: sellerUser.id,
      unitPriceTL: 20,
      totalAmountTL: 20,
      quantityCommitted: 1,
      isSolidarityDonation: false,
      status: EscrowStatus.LOCKED_72H,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 72 * 3600 * 1000).toISOString(),
    });
    await inMemory.escrowRepo.save(mockEscrow);

    // 1. Submit report by student
    const reportRes = await app.inject({
      method: 'POST',
      url: '/api/v1/governance/reports',
      headers: authHeader(fakeSessionToken),
      payload: {
        escrowId,
        category: 'GHOSTING',
        description: 'La contraparte no se presentó en la biblioteca central tras 20 minutos de espera.',
      },
    });
    expect(reportRes.statusCode).toBe(201);
    expect(reportRes.json().reportId).toBeDefined();

    // 2. Non-admin cannot list pending reports (403)
    const forbiddenRes = await app.inject({
      method: 'GET',
      url: '/api/v1/governance/reports/pending',
      headers: authHeader(fakeSessionToken),
    });
    expect(forbiddenRes.statusCode).toBe(403);

    // 3. Admin can list pending reports (200)
    const adminRes = await app.inject({
      method: 'GET',
      url: '/api/v1/governance/reports/pending',
      headers: authHeader(fakeAdminToken),
    });
    expect(adminRes.statusCode).toBe(200);
    expect(adminRes.json().data.length).toBeGreaterThanOrEqual(1);
  });
});
