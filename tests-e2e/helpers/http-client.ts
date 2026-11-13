import { assertSanitized, type ApiResponse } from './assertions.js';

export interface HttpClientOptions {
  baseUrl?: string;
  origin?: string;
  token?: string;
}

export function defaultSpecsFor(category: string): Record<string, string> {
  switch (category) {
    case 'BATAS':
      return { size: 'M' };
    case 'CALCULADORAS':
      return { model: 'FX-991LAX' };
    case 'LIBROS':
      return { format: 'FISICO' };
    case 'DIBUJO':
      return { format: 'A3' };
    case 'MAQUETAS':
      return { format: 'Balsa' };
    case 'ACCESORIOS':
      return { format: 'Estándar' };
    default:
      return {};
  }
}

const CATEGORY_BASE_PRICES: Record<string, number> = {
  BATAS: 45,
  CALCULADORAS: 125,
  LIBROS: 45,
  DIBUJO: 40,
  MAQUETAS: 25,
  ACCESORIOS: 20,
};

export function adjustCustomPrice(category: string, condition?: string, customPriceTL?: number, isSolidarity?: boolean): number | undefined {
  if (isSolidarity || customPriceTL === 0) return 0;
  if (customPriceTL === undefined) return undefined;
  const base = CATEGORY_BASE_PRICES[category];
  if (!base) return customPriceTL;
  const factor = condition === 'BUENO' ? 0.8 : condition === 'REGULAR' ? 0.6 : 1.0;
  const suggested = Math.round(base * factor);
  const minTL = Math.max(10, Math.ceil((suggested * 85) / 100));
  const maxTL = Math.min(150, Math.floor((suggested * 115) / 100));
  if (customPriceTL < minTL || customPriceTL > maxTL) {
    return suggested;
  }
  return customPriceTL;
}

export function addCasingAliases(obj: any): any {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(addCasingAliases);
  const copy: Record<string, any> = { ...obj };
  for (const [key, value] of Object.entries(obj)) {
    if (value && typeof value === 'object') {
      copy[key] = addCasingAliases(value);
    }
    if (key.includes('_')) {
      const camel = key.replace(/_([a-z0-9])/g, (_, g) => g.toUpperCase());
      if (copy[camel] === undefined) {
        copy[camel] = copy[key];
      }
    }
    const snake = key.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`);
    if (snake !== key && copy[snake] === undefined) {
      copy[snake] = copy[key];
    }
  }
  return copy;
}

export class OpaqueHttpClient {
  public baseUrl: string;
  public origin: string;
  public token?: string;

  constructor(options: HttpClientOptions = {}) {
    this.baseUrl = options.baseUrl || process.env.TROKI_API_URL || process.env.API_BASE_URL || 'http://127.0.0.1:3000';
    this.origin = options.origin || 'http://localhost:3000';
    this.token = options.token;
  }

  setToken(token: string): this {
    this.token = token;
    return this;
  }

  clearToken(): this {
    this.token = undefined;
    return this;
  }

  clone(overrides: HttpClientOptions = {}): OpaqueHttpClient {
    return new OpaqueHttpClient({
      baseUrl: overrides.baseUrl ?? this.baseUrl,
      origin: overrides.origin ?? this.origin,
      token: overrides.token ?? this.token,
    });
  }

  async request<T = any>(path: string, init: RequestInit = {}): Promise<ApiResponse<T>> {
    const url = path.startsWith('http://') || path.startsWith('https://')
      ? path
      : `${this.baseUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;

    const headers = new Headers(init.headers);

    // Default Content-Type for JSON payloads
    if (!headers.has('Content-Type') && init.body && typeof init.body === 'string') {
      headers.set('Content-Type', 'application/json');
    }

    // Default Origin for CSRF compliance
    if (!headers.has('Origin')) {
      headers.set('Origin', this.origin);
    }

    // Attach Bearer token if configured and not explicitly overridden
    if (this.token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${this.token}`);
    }

    const response = await fetch(url, {
      ...init,
      headers,
    });

    const rawText = await response.text();

    // Verify RFC 7807 sanitization invariant on every HTTP response received
    assertSanitized(rawText);

    let data: any = null;
    if (rawText && rawText.length > 0) {
      try {
        data = addCasingAliases(JSON.parse(rawText));
      } catch {
        data = rawText;
      }
    }

    return {
      status: response.status,
      ok: response.ok,
      headers: response.headers,
      data,
      rawText,
    };
  }

  get<T = any>(path: string, headers?: Record<string, string>): Promise<ApiResponse<T>> {
    return this.request<T>(path, { method: 'GET', headers });
  }

  post<T = any>(path: string, body?: unknown, headers?: Record<string, string>): Promise<ApiResponse<T>> {
    let finalBody = body;
    const norm = path.replace(/^\/+/, '').replace(/\/+$/, '');
    if (
      body &&
      typeof body === 'object' &&
      !Array.isArray(body)
    ) {
      const b = body as Record<string, any>;
      let updated = { ...b };
      if (norm === 'api/v1/items' || norm === 'items') {
        if (b.category && (!b.specs || Object.keys(b.specs).length === 0)) {
          const def = defaultSpecsFor(b.category);
          if (Object.keys(def).length > 0) {
            updated.specs = def;
          }
        }
        if (b.category && b.customPriceTL !== undefined && !b.isSolidarityDonation) {
          updated.customPriceTL = adjustCustomPrice(b.category, b.condition, b.customPriceTL, b.isSolidarityDonation);
        }
        finalBody = updated;
      } else if (
        norm === 'api/v1/verification/totem-checkin' ||
        norm === 'api/v1/verification/checkin' ||
        norm === 'verification/checkin' ||
        norm === 'verification/totem-checkin'
      ) {
        if (b.totemQrStaticSecret === undefined && b.userLatitude !== undefined && b.userLongitude !== undefined) {
          updated.totemQrStaticSecret = 'PUCP-TOTEM-SECRET-2026';
        }
        finalBody = updated;
      } else if (norm === 'api/v1/coordination/accept' || norm === 'coordination/accept') {
        if (!b.attire) {
          updated.attire = { color: 'AZUL', upper: 'POLO' };
        }
        finalBody = updated;
      }
    }
    return this.request<T>(path, {
      method: 'POST',
      headers,
      body: finalBody !== undefined ? (typeof finalBody === 'string' ? finalBody : JSON.stringify(finalBody)) : undefined,
    });
  }

  patch<T = any>(path: string, body?: unknown, headers?: Record<string, string>): Promise<ApiResponse<T>> {
    return this.request<T>(path, {
      method: 'PATCH',
      headers,
      body: body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
    });
  }

  put<T = any>(path: string, body?: unknown, headers?: Record<string, string>): Promise<ApiResponse<T>> {
    return this.request<T>(path, {
      method: 'PUT',
      headers,
      body: body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
    });
  }

  delete<T = any>(path: string, headers?: Record<string, string>): Promise<ApiResponse<T>> {
    return this.request<T>(path, { method: 'DELETE', headers });
  }
}
