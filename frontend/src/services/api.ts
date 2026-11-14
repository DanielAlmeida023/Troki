import type {
  CategoryCode,
  ExchangeActivity,
  EscrowRecord,
  ImpactMetrics,
  Item,
  ItemCondition,
  KioskMetrics,
  NeedOfferRecord,
  NeedPost,
  SafePoint,
  UserProfile,
  WalletState,
  WalletTransaction,
} from '../types';

export const GOOGLE_CLIENT_ID =
  '901542524965-fs6uj49h3qej6oeg3qq20callijrko0d.apps.googleusercontent.com';

const CSRF_STORAGE_KEY = 'troki_csrf_token';

export function getCsrfToken(): string | null {
  return sessionStorage.getItem(CSRF_STORAGE_KEY);
}

export function setCsrfToken(token: string | null) {
  if (token) {
    sessionStorage.setItem(CSRF_STORAGE_KEY, token);
  } else {
    sessionStorage.removeItem(CSRF_STORAGE_KEY);
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const headers = new Headers(options.headers || {});

  const isFormData =
    options.body instanceof FormData ||
    (options.body &&
      typeof options.body === 'object' &&
      typeof (options.body as any).append === 'function');

  if (isFormData) {
    // Crucial: Delete any Content-Type header so the browser sets multipart/form-data with boundary
    headers.delete('content-type');
    headers.delete('Content-Type');
  } else if (options.body && typeof options.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (method !== 'GET' && method !== 'HEAD') {
    const csrf = getCsrfToken();
    if (csrf && !headers.has('x-csrf-token')) {
      headers.set('x-csrf-token', csrf);
    }
  }

  const res = await fetch(path, {
    ...options,
    method,
    headers,
    credentials: 'include',
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  if (!res.ok) {
    const detail =
      json?.detail ||
      json?.message ||
      json?.title ||
      `Error HTTP ${res.status}`;
    const err = new Error(detail) as Error & { status?: number; code?: string };
    err.status = res.status;
    err.code = json?.code || json?.title;
    throw err;
  }

  return json as T;
}

const userCache: Record<string, { fullName: string; email: string }> = {};

async function resolveOwnerNames(ids: string[]): Promise<Record<string, string>> {
  const unique = Array.from(new Set(ids.filter(Boolean)));
  const missing = unique.filter((id) => !userCache[id]);
  if (missing.length > 0) {
    try {
      const res = await apiFetch<{ users: Record<string, { fullName: string; email: string }> }>(
        `/api/v1/users/names?ids=${encodeURIComponent(missing.join(','))}`,
      );
      if (res?.users) {
        Object.assign(userCache, res.users);
      }
    } catch {
      // Ignore lookup failure
    }
  }
  const map: Record<string, string> = {};
  for (const id of unique) {
    map[id] = userCache[id]?.fullName || 'ESTUDIANTE PUCP';
  }
  return map;
}

function mapBackendUser(raw: any): UserProfile {
  return {
    id: raw.id,
    email: raw.email,
    fullName: raw.full_name || raw.fullName || raw.email.split('@')[0].toUpperCase(),
    isFreshman: Boolean(raw.is_freshman ?? raw.isFreshman),
    role: raw.role || 'ROLE_STUDENT',
  };
}

function mapBackendItem(raw: any, ownerMap: Record<string, string>): Item {
  const imageIds: string[] = Array.isArray(raw.image_ids)
    ? raw.image_ids
    : Array.isArray(raw.imageIds)
      ? raw.imageIds
      : [];
  const firstImageId = imageIds[0];
  const ownerId = raw.owner_id || raw.ownerId || '';
  return {
    id: raw.id,
    title: raw.title,
    description: raw.description,
    category: raw.category as CategoryCode,
    condition: raw.condition as ItemCondition,
    priceTL: Number(raw.unit_price_tl ?? raw.priceTL ?? 0),
    imageUrl: firstImageId ? `/api/v1/items/images/${firstImageId}` : '',
    imageIds,
    sellerName: ownerMap[ownerId] || raw.owner_name || 'ESTUDIANTE PUCP',
    sellerId: ownerId,
    preferredSafePoint: raw.preferred_safe_point || raw.preferredSafePoint || 'CIA',
    quantityAvailable: Number(raw.quantity_available ?? raw.quantityAvailable ?? 1),
    quantityReserved: Number(raw.quantity_reserved ?? raw.quantityReserved ?? 0),
    quantityDelivered: Number(raw.quantity_delivered ?? raw.quantityDelivered ?? 0),
    hasOrders: Boolean(
      raw.has_orders ??
      raw.hasOrders ??
      (Number(raw.quantity_reserved ?? raw.quantityReserved ?? 0) > 0 ||
        Number(raw.quantity_delivered ?? raw.quantityDelivered ?? 0) > 0)
    ),
    status: (raw.status || 'ACTIVE') as 'ACTIVE' | 'PAUSED' | 'EXPIRED',
    specs: raw.specs || {},
    isSolidarityDonation: Boolean(raw.is_solidarity_donation ?? raw.isSolidarityDonation),
    expiresAt: raw.expires_at || raw.expiresAt,
  };
}

const TX_LABELS: Record<string, string> = {
  SEED_BONUS: 'Bono Semilla de Bienvenida PUCP',
  ESCROW_LOCK: 'Trokilines retenidos',
  ESCROW_UNLOCK: 'Devolución de Trokilines',
  SAFE_POINT_BONUS: 'Bono por punto seguro',
  DISPUTE_REFUND: 'Devolución por resolución de reclamo',
  GHOSTING_FINE: 'Penalidad por inasistencia',
  GHOSTING_COMPENSATION: 'Compensación por inasistencia',
  LATE_CANCEL_FINE: 'Penalidad por cancelación tardía',
  ESCROW_RELEASE: 'Liquidación de Custodia por Intercambio',
  ESCROW_REFUND: 'Reembolso de Custodia Cancelada',
  TRANSFER_CREDIT: 'Ingreso por Artículo Entregado',
  SOLIDARITY_REWARD: 'Recompensa por Donación Solidaria',
  GHOSTING_PENALTY: 'Penalidad por Inasistencia (Ghosting)',
};

export const api = {
  // 1. Authentication (Real Google OIDC + Institutional PostgreSQL Session)
  async createAuthChallenge(): Promise<{ nonce: string; csrfToken: string; expiresAt: string }> {
    return apiFetch('/api/v1/auth/challenge', { method: 'POST' });
  },

  async completeGoogleCallback(idToken: string, challengeCsrfToken: string): Promise<UserProfile> {
    const res = await apiFetch<{ user: any; csrfToken: string; expiresAt: string }>(
      '/api/v1/auth/callback',
      {
        method: 'POST',
        body: JSON.stringify({ idToken, csrfToken: challengeCsrfToken }),
      },
    );
    setCsrfToken(res.csrfToken);
    const user = mapBackendUser(res.user);
    userCache[user.id] = { fullName: user.fullName, email: user.email };
    return user;
  },

  async loginInstitutionalPucp(params: {
    email: string;
    fullName: string;
    isFreshman?: boolean;
  }): Promise<UserProfile> {
    const res = await apiFetch<{ user: any; csrfToken: string; expiresAt: string }>(
      '/api/v1/auth/institutional',
      {
        method: 'POST',
        body: JSON.stringify(params),
      },
    );
    setCsrfToken(res.csrfToken);
    const user = mapBackendUser(res.user);
    userCache[user.id] = { fullName: user.fullName, email: user.email };
    return user;
  },

  async getSessionUser(): Promise<UserProfile | null> {
    try {
      const res = await apiFetch<{ user: any; csrfToken: string }>('/api/v1/auth/me');
      if (res?.csrfToken) setCsrfToken(res.csrfToken);
      const user = mapBackendUser(res.user);
      userCache[user.id] = { fullName: user.fullName, email: user.email };
      return user;
    } catch {
      return null;
    }
  },

  async logout(): Promise<void> {
    try {
      await apiFetch('/api/v1/auth/logout', { method: 'POST' });
    } finally {
      setCsrfToken(null);
    }
  },

  // 2. Catalog, Search & Cloudflare R2 Image Upload
  async fetchCatalogItems(params?: {
    q?: string;
    category?: string;
    condition?: string;
    affordableForMe?: boolean;
  }): Promise<Item[]> {
    return (await api.fetchCatalogPage({ ...params, pageSize: 50 })).data;
  },

  async fetchCatalogPage(params?: {
    q?: string; category?: string; condition?: string; affordableForMe?: boolean;
    page?: number; pageSize?: number; onlySolidarity?: boolean;
  }): Promise<{ data: Item[]; total: number }> {
    const qs = new URLSearchParams();
    if (params?.q) qs.set('q', params.q);
    if (params?.category && params.category !== 'ALL') qs.set('category', params.category);
    if (params?.condition) qs.set('condition', params.condition);
    if (params?.affordableForMe) qs.set('affordableForMe', 'true');
    qs.set('pageSize', String(params?.pageSize ?? 10));
    qs.set('page', String(params?.page ?? 1));
    if (params?.onlySolidarity) qs.set('maxTL', '0');

    const res = await apiFetch<{ data: any[]; total: number }>(
      `/api/v1/search/items?${qs.toString()}`,
    );
    const rows = res?.data || [];
    const ownerMap = await resolveOwnerNames(rows.map((r) => r.owner_id));
    return { data: rows.map((r) => mapBackendItem(r, ownerMap)), total: res.total };
  },

  async getItemById(id: string): Promise<Item> {
    const raw = await apiFetch<any>(`/api/v1/items/${id}`);
    const ownerMap = await resolveOwnerNames([raw.owner_id]);
    return mapBackendItem(raw, ownerMap);
  },

  async uploadItemImage(file: File | Blob): Promise<{ id: string; url: string }> {
    const formData = new FormData();
    const fileName = file instanceof File ? file.name : 'foto.jpg';
    formData.append('photo', file, fileName);

    return apiFetch<{ id: string; url: string }>('/api/v1/items/images', {
      method: 'POST',
      body: formData,
    });
  },

  async calculateValuation(params: {
    category: CategoryCode;
    condition: ItemCondition;
    isSolidarityDonation: boolean;
    customPriceTL?: number;
  }): Promise<{
    suggestedPriceTL: number;
    unitPriceTL: number;
    minTL: number;
    maxTL: number;
    minAllowedTL: number;
    maxAllowedTL: number;
    isSolidarityDonation: boolean;
  }> {
    const res = await apiFetch<any>('/api/v1/valuation/calculate', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    return {
      suggestedPriceTL: res.suggestedPriceTL,
      unitPriceTL: res.unitPriceTL,
      minTL: res.minTL ?? (res.suggestedPriceTL === 0 ? 0 : 10),
      maxTL: res.maxTL ?? (res.suggestedPriceTL === 0 ? 0 : 150),
      minAllowedTL: res.minTL ?? (res.suggestedPriceTL === 0 ? 0 : 10),
      maxAllowedTL: res.maxTL ?? (res.suggestedPriceTL === 0 ? 0 : 150),
      isSolidarityDonation: !!res.isSolidarityDonation,
    };
  },

  async publishItem(input: {
    title: string;
    description: string;
    category: CategoryCode;
    condition: ItemCondition;
    specs: Record<string, any>;
    preferredSafePoint: string;
    quantityTotal?: number;
    isSolidarityDonation: boolean;
    customPriceTL?: number;
    imageIds: string[];
  }): Promise<Item> {
    const raw = await apiFetch<any>('/api/v1/items', {
      method: 'POST',
      body: JSON.stringify({
        title: input.title,
        description: input.description,
        category: input.category,
        condition: input.condition,
        specs: input.specs,
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: input.quantityTotal ?? 1,
        preferredSafePoint: input.preferredSafePoint,
        isSolidarityDonation: input.isSolidarityDonation,
        ...(input.customPriceTL !== undefined ? { customPriceTL: input.customPriceTL } : {}),
        imageIds: input.imageIds,
      }),
    });
    const ownerMap = await resolveOwnerNames([raw.owner_id]);
    return mapBackendItem(raw, ownerMap);
  },

  async pauseItem(itemId: string): Promise<void> {
    await apiFetch(`/api/v1/items/${itemId}/pause`, { method: 'DELETE' });
  },

  async deleteItem(itemId: string): Promise<void> {
    await apiFetch(`/api/v1/items/${itemId}`, { method: 'DELETE' });
  },

  async resumeItem(itemId: string): Promise<void> {
    await apiFetch(`/api/v1/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'ACTIVE' }),
    });
  },

  async getMyItems(): Promise<Item[]> {
    const res = await apiFetch<{ data?: any[]; items?: any[] }>('/api/v1/items/my');
    const rows = res?.data || res?.items || [];
    const ownerMap = await resolveOwnerNames(rows.map((r) => r.owner_id));
    return rows.map((r) => mapBackendItem(r, ownerMap));
  },

  async getFavorites(): Promise<string[]> {
    const res = await apiFetch<{ itemIds: string[] }>('/api/v1/items/favorites');
    return res?.itemIds || [];
  },

  async toggleFavorite(itemId: string): Promise<{ saved: boolean; itemId: string }> {
    return apiFetch<{ saved: boolean; itemId: string }>('/api/v1/items/favorites', {
      method: 'POST',
      body: JSON.stringify({ itemId }),
    });
  },

  // 3. Needs Board (Pizarrón de Necesidades)
  async fetchNeeds(q?: string, category?: string): Promise<NeedPost[]> {
    const qs = new URLSearchParams();
    if (q) qs.set('q', q);
    if (category && category !== 'ALL') qs.set('category', category);
    qs.set('pageSize', '50');
    const res = await apiFetch<{ data: any[] }>(`/api/v1/search/needs?${qs.toString()}`);
    const rows = res?.data || [];
    const ownerMap = await resolveOwnerNames(rows.map((r) => r.owner_id));
    return rows.map((r) => ({
      id: r.id,
      ownerId: r.owner_id,
      creatorName: ownerMap[r.owner_id] || 'ESTUDIANTE PUCP',
      title: r.title,
      description: r.description,
      category: r.category as CategoryCode,
      specs: r.specs || {},
      preferredSafePoint: r.preferred_safe_point || 'CIA',
      quantityNeeded: Number(r.quantity_needed ?? 1),
      quantityPending: Number(r.quantity_pending ?? 1),
      status: r.status || 'OPEN',
      expiresAt: r.expires_at,
    }));
  },

  async createNeed(input: {
    title: string;
    description: string;
    category: CategoryCode;
    specs: Record<string, any>;
    preferredSafePoint: string;
    quantityNeeded?: number;
  }): Promise<NeedPost> {
    const raw = await apiFetch<any>('/api/v1/needs', {
      method: 'POST',
      body: JSON.stringify({
        title: input.title,
        description: input.description,
        category: input.category,
        specs: input.specs,
        preferredSafePoint: input.preferredSafePoint,
        quantityNeeded: input.quantityNeeded ?? 1,
      }),
    });
    const ownerMap = await resolveOwnerNames([raw.owner_id]);
    return {
      id: raw.id,
      ownerId: raw.owner_id,
      creatorName: ownerMap[raw.owner_id] || 'ESTUDIANTE PUCP',
      title: raw.title,
      description: raw.description,
      category: raw.category,
      specs: raw.specs || {},
      preferredSafePoint: raw.preferred_safe_point,
      quantityNeeded: raw.quantity_needed,
      quantityPending: raw.quantity_pending,
      status: raw.status,
      expiresAt: raw.expires_at,
    };
  },

  async submitNeedOffer(
    needId: string,
    input: {
      condition: ItemCondition;
      specs: Record<string, any>;
      isSolidarityDonation: boolean;
      quantityOffered?: number;
    },
  ): Promise<NeedOfferRecord> {
    return apiFetch(`/api/v1/needs/${needId}/offers`, {
      method: 'POST',
      body: JSON.stringify({
        quantityOffered: input.quantityOffered ?? 1,
        condition: input.condition,
        specs: input.specs,
        operationalChecklist: { functional: true, safe: true, clean: true },
        isSolidarityDonation: input.isSolidarityDonation,
      }),
    });
  },

  async listNeedOffers(needId: string): Promise<NeedOfferRecord[]> {
    const res = await apiFetch<{ data: NeedOfferRecord[] }>(`/api/v1/needs/${needId}/offers`);
    const rows = res?.data || [];
    const ownerMap = await resolveOwnerNames(rows.map((r) => r.seller_id));
    return rows.map((r) => ({
      ...r,
      sellerName: ownerMap[r.seller_id] || 'ESTUDIANTE PUCP',
    }));
  },

  async acceptNeedOffer(needId: string, offerId: string, acceptedQuantity = 1): Promise<any> {
    return apiFetch('/api/v1/needs/accept-offer', {
      method: 'POST',
      body: JSON.stringify({ needId, offerId, acceptedQuantity }),
    });
  },

  // 4. Wallet & Cryptographic SHA-256 Ledger
  async fetchWallet(): Promise<WalletState> {
    const res = await apiFetch<any>('/api/v1/wallets/me');
    const history: WalletTransaction[] = (res.recentTransactions || []).map((tx: any) => {
      const txType = tx.type || tx.transactionType || 'MOVIMIENTO';
      const amount = Number(tx.amount ?? 0);
      return {
        id: tx.id,
        type: txType,
        amountTL: amount,
        balanceAfter: Number(tx.balanceAfter ?? 0),
        description: txType === 'ESCROW_SETTLEMENT'
          ? (Number(tx.amount) > 0 ? 'Cobro por entrega' : 'Pago de entrega desde custodia')
          : TX_LABELS[txType] || 'Movimiento de Trokilines',
        timestamp: tx.timestamp,
        referenceId: tx.referenceId,
        currentHash: tx.hash || tx.currentHash,
        previousHash: tx.previousHash,
      };
    });
    return {
      availableTL: Number(res.balanceAvailable ?? 0),
      lockedTL: Number(res.balanceLocked ?? 0),
      totalTL: Number(res.totalBalance ?? 0),
      seedClaimed: Boolean(res.seedClaimed ?? history.some((h) => h.type === 'SEED_BONUS')),
      transactions: history,
    };
  },

  async claimSeedBonus(): Promise<any> {
    return apiFetch('/api/v1/wallets/seed', { method: 'POST', body: JSON.stringify({}) });
  },

  // 5. Escrows, Safe-Points, Coordination & Verification
  async fetchSafePoints(): Promise<SafePoint[]> {
    const res = await apiFetch<{ safePoints: any[] }>('/api/v1/coordination/safe-points');
    return (res?.safePoints || []).map((sp) => ({
      id: sp.id || sp.code,
      code: sp.id || sp.code,
      name: sp.name || sp.label,
      zone: 'Campus PUCP - Fundo Pando',
      latitude: Number(sp.latitude ?? -12.0694),
      longitude: Number(sp.longitude ?? -77.0801),
      totemQrStaticSecret: sp.totemQrStaticSecret || 'TOTEM_SECRET_CIA_2026',
    }));
  },

  async requestItemEscrow(item: Item): Promise<{
    resultType: 'ESCROW_CREATED' | 'QUEUED_FIFO';
    escrow?: EscrowRecord;
    fifoEntry?: { id: string; position: number };
    message: string;
  }> {
    const res = await apiFetch<any>('/api/v1/escrows/request', {
      method: 'POST',
      body: JSON.stringify({
        itemId: item.id,
        sellerId: item.sellerId,
        requestedQuantity: 1,
        unitPriceTL: Math.round(item.priceTL),
        isSolidarityDonation: item.isSolidarityDonation,
      }),
    });

    if (res.status === 'WAITLIST_QUEUED') {
      return {
        resultType: 'QUEUED_FIFO',
        fifoEntry: { id: String(res.queuePosition ?? 1), position: res.queuePosition ?? 1 },
        message: res.message || 'Artículo en cola de espera FIFO',
      };
    }

    const escrowId = res.escrowId || res.id;
    return {
      resultType: 'ESCROW_CREATED',
      escrow: {
        id: escrowId,
        buyerId: res.buyerId || '',
        sellerId: res.sellerId || item.sellerId,
        itemId: item.id,
        amountTL: res.totalTL ?? item.priceTL,
        status: res.status || 'LOCKED_72H',
        expiresAt: res.expiresAt || new Date(Date.now() + 72 * 3600000).toISOString(),
        createdAt: new Date().toISOString(),
      },
      message: res.message || 'Custodia de 72h creada exitosamente.',
    };
  },

  async getMyEscrows(): Promise<{ asBuyer: EscrowRecord[]; asSeller: EscrowRecord[] }> {
    try {
      const res = await apiFetch<any>('/api/v1/escrows/my');
      const user = await this.getSessionUser().catch(() => null);
      const userId = user?.id || '';

      let rawBuyer: any[] = [];
      let rawSeller: any[] = [];

      if (Array.isArray(res)) {
        rawBuyer = res.filter((e: any) => (e.buyerId || e.buyer_id) === userId);
        rawSeller = res.filter((e: any) => (e.sellerId || e.seller_id) === userId);
      } else if (res && typeof res === 'object') {
        rawBuyer = Array.isArray(res.asBuyer) ? res.asBuyer : [];
        rawSeller = Array.isArray(res.asSeller) ? res.asSeller : [];
      }

      const mapEscrow = (e: any): EscrowRecord => ({
        id: e.id,
        itemId: e.itemId || e.item_id,
        needId: e.needId || e.need_id,
        offerId: e.offerId || e.offer_id,
        buyerId: e.buyerId || e.buyer_id || '',
        sellerId: e.sellerId || e.seller_id || '',
        amountTL: Number(e.amountTL ?? e.totalAmountTL ?? e.total_amount_tl ?? e.unitPriceTL ?? 0),
        status: e.status || 'LOCKED_72H',
        expiresAt: e.expiresAt || e.expires_at || new Date().toISOString(),
        buyerCheckinAt: e.buyerCheckinAt || e.checkedInBuyerAt || e.checked_in_buyer_at || null,
        sellerCheckinAt: e.sellerCheckinAt || e.checkedInSellerAt || e.checked_in_seller_at || null,
        createdAt: e.createdAt || e.created_at || new Date().toISOString(),
      });

      return {
        asBuyer: rawBuyer.map(mapEscrow),
        asSeller: rawSeller.map(mapEscrow),
      };
    } catch {
      return { asBuyer: [], asSeller: [] };
    }
  },

  async cancelEscrow(escrowId: string, reason = 'Cancelado por el estudiante'): Promise<any> {
    return apiFetch(`/api/v1/escrows/${escrowId}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  async proposeMeeting(params: {
    escrowId: string;
    safePointId: string;
    proposedDatetime?: string;
    scheduledAt?: string;
    attireUpper?: string;
    attireColor?: string;
    attireAccessory?: string;
  }): Promise<any> {
    const scheduledAt = params.scheduledAt || params.proposedDatetime || new Date(Date.now() + 2 * 3600000).toISOString();
    return apiFetch('/api/v1/coordination/propose', {
      method: 'POST',
      body: JSON.stringify({
        escrowId: params.escrowId,
        safePointId: params.safePointId,
        scheduledAt,
        attire: {
          color: (params.attireColor || 'AZUL').toUpperCase(),
          upper: (params.attireUpper || 'POLO').toUpperCase(),
        },
      }),
    });
  },

  async acceptMeeting(params: {
    escrowId: string;
    attireUpper: string;
    attireColor: string;
    attireAccessory: string;
  }): Promise<any> {
    return apiFetch('/api/v1/coordination/accept', {
      method: 'POST',
      body: JSON.stringify({ escrowId: params.escrowId, attire: { upper: params.attireUpper, color: params.attireColor } }),
    });
  },

  async updateMeetingStatus(
    meetingId: string,
    newStatus: 'ON_MY_WAY' | 'ARRIVED' | 'DELAYED_5M',
  ): Promise<any> {
    return apiFetch('/api/v1/coordination/status', {
      method: 'PATCH',
      body: JSON.stringify({ meetingId, status: { ON_MY_WAY: 'STATUS_ON_WAY', ARRIVED: 'STATUS_AT_TOTEM', DELAYED_5M: 'STATUS_DELAY_5M' }[newStatus] }),
    });
  },

  resolveOwnerNames,

  async getMeetingDetails(escrowId: string): Promise<any> {
    return apiFetch(`/api/v1/coordination/${escrowId}`);
  },

  async totemCheckin(params: {
    escrowId: string;
    safePointId: string;
    totemQrPayload: string;
    userLatitude: number;
    userLongitude: number;
  }): Promise<any> {
    return apiFetch('/api/v1/verification/checkin', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  async generateDynamicQr(escrowId: string): Promise<{
    qrToken: string;
    alphanumericFallback: string;
    expiresAt: string;
    ttlSeconds: number;
  }> {
    return apiFetch('/api/v1/verification/generate-qr', {
      method: 'POST',
      body: JSON.stringify({ escrowId }),
    });
  },

  async redeemQrCode(params: {
    escrowId: string;
    qrToken?: string;
    alphanumericFallback?: string;
  }): Promise<any> {
    return apiFetch('/api/v1/verification/redeem-qr', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  async rejectPresencialDelivery(escrowId: string, reason: string): Promise<any> {
    return apiFetch('/api/v1/verification/reject-delivery', {
      method: 'POST',
      body: JSON.stringify({ escrowId, reason }),
    });
  },

  // 6. Gamification & Environmental Impact ACV
  async fetchExchangeActivity(): Promise<{ personal: ExchangeActivity; campus: ExchangeActivity }> {
    return apiFetch('/api/v1/gamification/activity');
  },

  async fetchMyImpact(): Promise<ImpactMetrics> {
    const result = await apiFetch<ImpactMetrics & { totalExchanges: number; totalCo2eSavedKg: number }>('/api/v1/gamification/me');
    return {
      ...result,
      totalCompletedExchanges: result.totalExchanges,
      totalCo2SavedKg: result.totalCo2eSavedKg,
    };
  },

  async fetchKioskImpact(): Promise<Pick<KioskMetrics, 'campusTotalExchanges' | 'campusCo2SavedKg' | 'campusWaterSavedLiters' | 'campusWasteDivertedKg'>> {
    const result = await apiFetch<{ totalExchangesCompleted: number; totalCo2eSavedKg: number; totalWaterSavedLiters: number; totalWasteDivertedKg: number }>('/api/v1/gamification/kiosk');
    return {
      campusTotalExchanges: result.totalExchangesCompleted,
      campusCo2SavedKg: result.totalCo2eSavedKg,
      campusWaterSavedLiters: result.totalWaterSavedLiters,
      campusWasteDivertedKg: result.totalWasteDivertedKg,
    };
  },

  async generateImpactCertificate(studentFullName: string): Promise<any> {
    return apiFetch('/api/v1/gamification/certificate', {
      method: 'POST',
      body: JSON.stringify({ studentFullName }),
    });
  },

  // 7. Governance & Disputes
  async submitReport(params: {
    reportedUserId: string;
    escrowId?: string;
    itemId?: string;
    reason: string;
    description: string;
  }): Promise<any> {
    return apiFetch('/api/v1/governance/reports', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  async submitClaim(params: {
    claimantName: string;
    studentCode: string;
    email: string;
    claimType: 'RECLAMO' | 'QUEJA';
    details: string;
    request?: string;
  }): Promise<{
    claimCode: string;
    registeredAt: string;
    id: string;
    status: string;
    message: string;
  }> {
    return apiFetch<{
      claimCode: string;
      registeredAt: string;
      id: string;
      status: string;
      message: string;
    }>('/api/v1/governance/claims', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },
};
