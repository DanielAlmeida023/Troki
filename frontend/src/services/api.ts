import { Item, SafePoint, CategoryCode, ItemCondition } from '../types';
import { INITIAL_ITEMS, INITIAL_SAFE_POINTS } from './mockData';

const BASE_URL = 'https://troki-production.up.railway.app/api/v1';

export async function checkServerHealth(): Promise<boolean> {
  try {
    const res = await fetch('https://troki-production.up.railway.app/health', {
      headers: { Accept: 'application/json' },
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchCategories(): Promise<Array<{ code: CategoryCode; label: string; base_price_tl: number }>> {
  try {
    const res = await fetch(`${BASE_URL}/search/categories`);
    if (res.ok) {
      const json = await res.json();
      if (json.data && Array.isArray(json.data)) return json.data;
    }
  } catch (e) {
    console.warn('Fallback a categorías locales:', e);
  }

  return [
    { code: 'ACCESORIOS', label: 'Accesorios académicos', base_price_tl: 20 },
    { code: 'BATAS', label: 'Batas', base_price_tl: 45 },
    { code: 'CALCULADORAS', label: 'Calculadoras', base_price_tl: 125 },
    { code: 'DIBUJO', label: 'Instrumentos de dibujo', base_price_tl: 40 },
    { code: 'LIBROS', label: 'Libros', base_price_tl: 45 },
    { code: 'MAQUETAS', label: 'Materiales de maquetas', base_price_tl: 25 },
  ];
}

export async function fetchSafePoints(): Promise<SafePoint[]> {
  try {
    const res = await fetch(`${BASE_URL}/coordination/safe-points`);
    if (res.ok) {
      const json = await res.json();
      if (json.data && Array.isArray(json.data) && json.data.length > 0) {
        return json.data;
      }
    }
  } catch (e) {
    console.warn('Fallback a safe points locales:', e);
  }
  return INITIAL_SAFE_POINTS;
}

export async function calculateValuation(category: CategoryCode, condition: ItemCondition): Promise<{
  suggestedPriceTL: number;
  unitPriceTL: number;
  minTL: number;
  maxTL: number;
}> {
  try {
    const res = await fetch(`${BASE_URL}/valuation/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category, condition }),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    console.warn('Cálculo local de valoración:', e);
  }

  // Base fallback calculation if backend is unreachable
  const baseMap: Record<CategoryCode, number> = {
    BATAS: 45,
    LIBROS: 45,
    CALCULADORAS: 125,
    DIBUJO: 40,
    MAQUETAS: 25,
    ACCESORIOS: 20,
  };
  const multMap: Record<ItemCondition, number> = {
    EXCELENTE: 1.0,
    BUENO: 0.8,
    FUNCIONAL: 0.6,
  };
  const base = baseMap[category] || 30;
  const suggested = Math.round(base * (multMap[condition] || 0.8));
  return {
    suggestedPriceTL: suggested,
    unitPriceTL: suggested,
    minTL: Math.max(1, suggested - 5),
    maxTL: suggested + 5,
  };
}

export async function uploadImageToStorage(file: File): Promise<string> {
  try {
    const formData = new FormData();
    formData.append('image', file);
    const res = await fetch(`${BASE_URL}/items/images`, {
      method: 'POST',
      body: formData,
    });
    if (res.ok) {
      const json = await res.json();
      if (json.url) return json.url;
      if (json.imageId) return `${BASE_URL}/items/images/${json.imageId}`;
    }
  } catch (e) {
    console.warn('Error subiendo imagen real a R2, usando objectURL:', e);
  }
  return URL.createObjectURL(file);
}
