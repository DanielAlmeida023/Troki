import React from 'react';
import { CheckCircle2, Navigation, RotateCcw, UserRound, MapPin } from 'lucide-react';

const options = [
  { value: 'ON_MY_WAY', status: 'STATUS_ON_WAY', label: 'En camino' },
  { value: 'DELAYED_5M', status: 'STATUS_DELAY_5M', label: 'Tardo 5 min' },
  { value: 'ARRIVED', status: 'STATUS_AT_TOTEM', label: 'Ya llegué' },
] as const;

export function ArrivalStatusPanel({ ownStatus, counterpartStatus, counterpartName, counterpartCheckinDone, loading, error, onRefresh, onSelect }: {
  ownStatus?: string;
  counterpartStatus?: string;
  counterpartName: string;
  counterpartCheckinDone?: boolean;
  loading: boolean;
  error?: string;
  onRefresh: () => void;
  onSelect: (value: typeof options[number]['value']) => void;
}) {
  const counterpartLabel = options.find(option => option.status === counterpartStatus || option.value === counterpartStatus)?.label
    || (counterpartStatus === 'STATUS_WAITING_INSPECTION' ? 'Esperando revisión del artículo' : 'Aún no indicó su llegada');

  return (
    <div className="rounded-2xl bg-blue-50/70 border border-blue-200/80 p-4 space-y-4">
      <h3 className="text-xs font-bold text-[#001E5A] flex items-center gap-1.5">
        <Navigation className="w-4 h-4 text-[#0047FF] shrink-0" />
        1. Estado de Llegada al Campus
      </h3>
      <div className="space-y-2">
        <p className="text-[11px] font-semibold text-slate-600">Tu estado</p>
        <div className="grid grid-cols-3 gap-2">
          {options.map(option => {
            const selected = ownStatus === option.status || ownStatus === option.value;
            return (
              <button key={option.value} type="button" disabled={loading} aria-pressed={selected}
                onClick={() => onSelect(option.value)}
                className={`min-h-[44px] px-1 py-2 rounded-xl border text-xs font-bold transition disabled:opacity-50 flex flex-col items-center justify-center gap-1 ${selected ? 'bg-[#0047FF] border-[#0047FF] text-white' : 'bg-white border-slate-200 text-slate-700 hover:border-[#0047FF]'}`}>
                {selected && <CheckCircle2 className="w-4 h-4" aria-hidden="true" />}
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="border-t border-blue-200/80 pt-3 space-y-2">
        <p className="text-[11px] font-semibold text-slate-500 break-words">{counterpartName}</p>
        <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 text-xs font-bold text-[#001E5A] flex items-center gap-2" role="status"><UserRound className="w-3.5 h-3.5 text-[#0047FF] shrink-0" aria-hidden="true" />{counterpartLabel}</p>
      <button type="button" onClick={onRefresh} disabled={loading} className="min-h-[44px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0047FF] transition flex items-center gap-1.5 shrink-0 disabled:opacity-50">
        <RotateCcw className="w-3.5 h-3.5" />Actualizar
      </button>
        </div>
        <p className={`text-[11px] font-semibold flex items-center gap-1.5 ${counterpartCheckinDone ? 'text-emerald-700' : 'text-slate-500'}`}>
          {counterpartCheckinDone ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <MapPin className="w-3.5 h-3.5 shrink-0" />}
          {counterpartCheckinDone ? 'Ubicación validada' : 'Ubicación pendiente'}
        </p>
        {error && <p role="alert" className="text-xs text-red-600">No se pudo actualizar. El estado mostrado puede estar desactualizado.</p>}
      </div>
    </div>
  );
}
