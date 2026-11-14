/**
 * Centralized formatting and sanitization utilities for user-facing displays.
 * Ensures zero technical enums (COMPLETED, CANCELLED_FREE, ESCROW_UNLOCK, etc.)
 * leak into student screens.
 */

export interface TransactionFormat {
  description: string;
  isPositive: boolean;
  sign: string;
  formattedAmount: string;
  colorClass: string;
}

export function formatTransaction(
  type?: string,
  amountTL?: number,
  fallbackDesc?: string,
): TransactionFormat {
  const rawType = String(type || '').toUpperCase().trim();
  const num = Number(amountTL ?? 0);

  // Determine friendly description
  let description = '';
  if (rawType === 'ESCROW_SETTLEMENT') {
    description = num > 0 ? 'Cobro por Artículo Entregado' : 'Pago por Artículo Recibido';
  } else {
    const labels: Record<string, string> = {
      SEED_BONUS: 'Bono Semilla de Bienvenida PUCP',
      ESCROW_LOCK: 'Retención en Custodia para Intercambio',
      ESCROW_UNLOCK: 'Devolución de Trokilines (Custodia Liberada)',
      ESCROW_RELEASE: 'Cobro por Artículo Entregado',
      ESCROW_REFUND: 'Reembolso de Custodia (Compromiso Cancelado)',
      SAFE_POINT_BONUS: 'Bono por Encuentro en Punto Seguro (+5 TL)',
      GHOSTING_FINE: 'Penalidad por Inasistencia al Punto Seguro',
      GHOSTING_PENALTY: 'Penalidad por Inasistencia al Punto Seguro',
      GHOSTING_COMPENSATION: 'Compensación por Inasistencia de la Otra Parte',
      LATE_CANCEL_FINE: 'Penalidad por Cancelación Tardía (<6h)',
      DISPUTE_REFUND: 'Reembolso por Disputa Resuelta',
      TRANSFER_CREDIT: 'Ingreso por Artículo Entregado',
      SOLIDARITY_REWARD: 'Recompensa por Donación Solidaria',
      SOLIDARITY_DONATION_BONUS: 'Recompensa por Donación Solidaria',
      RECYCLING_BONUS: 'Bono por Reutilización en Campus',
    };

    if (labels[rawType]) {
      description = labels[rawType];
    } else if (fallbackDesc && !/^[A-Z0-9_]+$/.test(fallbackDesc.trim())) {
      description = fallbackDesc;
    } else if (rawType.includes('LOCK')) {
      description = 'Retención en Custodia';
    } else if (rawType.includes('UNLOCK') || rawType.includes('REFUND')) {
      description = 'Devolución de Trokilines';
    } else if (rawType.includes('BONUS') || rawType.includes('REWARD')) {
      description = 'Bono de Trokilines';
    } else if (rawType.includes('FINE') || rawType.includes('PENALTY')) {
      description = 'Penalidad de Convivencia';
    } else {
      description = 'Movimiento de Trokilines';
    }
  }

  // Determine positive vs negative
  const creditTypes = [
    'SEED_BONUS',
    'ESCROW_UNLOCK',
    'ESCROW_REFUND',
    'SAFE_POINT_BONUS',
    'GHOSTING_COMPENSATION',
    'DISPUTE_REFUND',
    'TRANSFER_CREDIT',
    'SOLIDARITY_REWARD',
    'SOLIDARITY_DONATION_BONUS',
    'RECYCLING_BONUS',
  ];
  const isCreditType = creditTypes.includes(rawType);

  let isPositive = false;
  if (num > 0) {
    isPositive = true;
  } else if (num < 0) {
    isPositive = false;
  } else {
    isPositive = isCreditType;
  }

  const sign = isPositive ? '+' : '-';
  const formattedAmount = `${sign}${Math.abs(num).toFixed(2)} TL`;
  const colorClass = isPositive ? 'text-emerald-700' : 'text-[#006699]';

  return {
    description,
    isPositive,
    sign,
    formattedAmount,
    colorClass,
  };
}

export interface EscrowStatusFormat {
  label: string;
  badgeClass: string;
}

export function formatEscrowStatus(status?: string): EscrowStatusFormat {
  const s = String(status || '').toUpperCase().trim();
  switch (s) {
    case 'COMPLETED':
      return {
        label: 'Entrega completada',
        badgeClass: 'bg-emerald-100 text-emerald-800 border border-emerald-300',
      };
    case 'CANCELLED_FREE':
      return {
        label: 'Cancelado (sin penalidad)',
        badgeClass: 'bg-slate-100 text-slate-700 border border-slate-300',
      };
    case 'CANCELLED':
      return {
        label: 'Cancelado',
        badgeClass: 'bg-slate-100 text-slate-700 border border-slate-300',
      };
    case 'CANCELLED_WITH_PENALTY':
    case 'CANCELLED_PENALIZED':
      return {
        label: 'Cancelado con penalidad',
        badgeClass: 'bg-rose-100 text-rose-800 border border-rose-300',
      };
    case 'LOCKED_72H':
      return {
        label: 'En custodia (72h)',
        badgeClass: 'bg-blue-100 text-[#0047FF] border border-blue-200',
      };
    case 'MEETING_SCHEDULED':
      return {
        label: 'Cita en Punto Seguro',
        badgeClass: 'bg-indigo-100 text-indigo-800 border border-indigo-200',
      };
    case 'CHECKED_IN_ONE':
      return {
        label: '1 de 2 en Punto Seguro',
        badgeClass: 'bg-amber-100 text-amber-800 border border-amber-200',
      };
    case 'CHECKED_IN_BOTH':
      return {
        label: 'Ambos en Punto Seguro (Listo para QR)',
        badgeClass: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
      };
    case 'CHECKED_IN':
      return {
        label: 'Validado en Punto Seguro',
        badgeClass: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
      };
    case 'IN_DELIVERY':
      return {
        label: 'En proceso de entrega',
        badgeClass: 'bg-blue-100 text-[#0047FF] border border-blue-200',
      };
    case 'DISPUTED':
      return {
        label: 'En mediación estudiantil',
        badgeClass: 'bg-amber-100 text-amber-800 border border-amber-200',
      };
    case 'EXPIRED':
      return {
        label: 'Plazo expirado',
        badgeClass: 'bg-slate-100 text-slate-600 border border-slate-300',
      };
    default:
      return {
        label: 'En curso',
        badgeClass: 'bg-blue-50 text-[#0047FF] border border-blue-200',
      };
  }
}

export function formatCondition(condition?: string): string {
  const c = String(condition || '').toUpperCase().trim();
  switch (c) {
    case 'NEW':
      return 'Nuevo';
    case 'LIKE_NEW':
      return 'Como nuevo';
    case 'GOOD':
      return 'Buen estado';
    case 'FAIR':
    case 'ACCEPTABLE':
      return 'Aceptable';
    default:
      return condition ? condition.charAt(0).toUpperCase() + condition.slice(1).toLowerCase() : 'Buen estado';
  }
}

export function formatCategory(category?: string): string {
  const cat = String(category || '').toUpperCase().trim();
  switch (cat) {
    case 'CALCULADORAS':
      return 'Calculadoras';
    case 'BATAS':
      return 'Batas';
    case 'LIBROS':
      return 'Libros';
    case 'DIBUJO':
      return 'Dibujo y Arquitectura';
    case 'MAQUETAS':
      return 'Electrónica y Maquetas';
    case 'ACCESORIOS':
      return 'Accesorios';
    default:
      if (!category) return 'Material Académico';
      return category
        .replace(/_/g, ' ')
        .toLowerCase()
        .replace(/\b\w/g, (l) => l.toUpperCase());
  }
}

export function formatSafePoint(point?: string): string {
  const p = String(point || '').toUpperCase().trim();
  switch (p) {
    case 'CIA':
      return 'Complejo de Innovación Académica (CIA)';
    case 'TINKUY':
      return 'Tinkuy';
    case 'BIBLIOTECA_CENTRAL':
      return 'Biblioteca Central';
    case 'MAC_GREGOR':
      return 'Pabellón Mac Gregor';
    case 'PABELLON_Z':
      return 'Pabellón Z';
    case 'COMEDOR_CENTRAL':
      return 'Comedor Central';
    default:
      return point || 'Punto Seguro PUCP';
  }
}
