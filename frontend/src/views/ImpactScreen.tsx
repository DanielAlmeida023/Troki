import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { ScreenHeader } from '../components/common/ScreenHeader';
import { Award, Leaf, Droplets, Package, Sparkles, TrendingUp, RotateCcw, Heart, ArrowUpRight, ArrowDownLeft, CheckCircle2, Users } from 'lucide-react';
import type { ExchangeActivity, ImpactMetrics } from '../types';

export const ImpactScreen: React.FC = () => {
  const { user } = useAuth();
  const { goBack } = useApp();
  const [activity, setActivity] = useState<{personal: ExchangeActivity; campus: ExchangeActivity} | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reload, setReload] = useState(0);
  const [impact, setImpact] = useState<ImpactMetrics | null>(null);
  const [impactError, setImpactError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setActivity(null);
    setLoading(true);
    setError(false);
    setImpact(null);
    setImpactError(false);
    if (!user) { setLoading(false); setError(true); return; }
    Promise.all([
      api.fetchExchangeActivity().then(result => {
        if (!cancelled) setActivity(result);
      }).catch(() => { if (!cancelled) setError(true); }),
      api.fetchMyImpact().then(result => {
        if (!cancelled) setImpact(result);
      }).catch(() => { if (!cancelled) setImpactError(true); }),
    ]).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [user?.id, reload]);

  const personal = [
    {label: 'Intercambios completados', value: activity?.personal.completedExchanges, Icon: CheckCircle2},
    {label: 'Entregas realizadas', value: activity?.personal.deliveries, Icon: ArrowUpRight},
    {label: 'Artículos recibidos', value: activity?.personal.receipts, Icon: ArrowDownLeft},
    {label: 'Donaciones realizadas', value: activity?.personal.donations, Icon: Heart},
  ];
  const environmental = [
    {label: 'CO₂', value: impact?.totalCo2SavedKg, unit: 'kg', Icon: Leaf, color: 'text-emerald-700', background: 'bg-emerald-50'},
    {label: 'Agua', value: impact?.totalWaterSavedLiters, unit: 'L', Icon: Droplets, color: 'text-blue-700', background: 'bg-blue-50'},
    {label: 'Material', value: impact ? impact.totalWasteDivertedKg * 1000 : undefined, unit: 'g', Icon: Package, color: 'text-amber-700', background: 'bg-amber-50'},
  ];

  return (
    <div className="flex-1 bg-white px-4 sm:px-6 pt-3 pb-3 flex flex-col select-none">
      <ScreenHeader title="Impacto Ambiental" subtitle="Tu actividad de reutilización en Troki" onBack={goBack}
        rightAction={<button type="button" disabled={loading} onClick={() => setReload(value => value + 1)} className="min-h-[44px] px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0047FF] transition flex items-center gap-1.5 disabled:opacity-50"><RotateCcw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />Actualizar</button>}
        className="mb-4" />

      {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">No se pudo cargar tu actividad. Pulsa Actualizar para volver a intentarlo.</p>}

      <div className="rounded-[24px] bg-[#0047FF] p-5 sm:p-6 text-white shadow-md" aria-busy={loading}>
        <p className="text-[11px] uppercase tracking-wider text-white/80 font-semibold flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5 text-[#FCC015]" />Actividad registrada</p>
        <h2 className="text-xl font-extrabold text-[#FCC015] mt-1">Tu aporte a la reutilización</h2>
        <p className="text-xs text-white/80 mt-2">Solo se cuentan compromisos completados mediante QR o código de entrega.</p>
        <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-white/20">
          {personal.map(({label, value, Icon}) => <div key={label} className="rounded-xl bg-white/10 p-3">
            <p className="text-[11px] text-white/80 flex items-start gap-1.5"><Icon className="w-3.5 h-3.5 text-[#FCC015] shrink-0 mt-0.5" />{label}</p>
            <p className="text-2xl font-extrabold text-white mt-2">{loading ? '…' : value ?? '—'}</p>
          </div>)}
        </div>
        <p className="text-[11px] text-white/80 mt-4">Las donaciones son entregas a 0 TL y están incluidas en tus entregas realizadas.</p>
      </div>

      <section className="mt-6" aria-busy={loading}>
        <h2 className="text-[16px] font-bold text-slate-900 mb-3 flex items-center gap-2"><Users className="w-4 h-4 text-[#0047FF]" />Reutilización en el campus</h2>
        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 grid grid-cols-2 gap-3">
          <div className="p-3 bg-white rounded-xl border border-slate-100"><p className="text-[11px] text-slate-500">Intercambios completados</p><p className="text-xl font-bold text-[#0047FF] mt-1">{loading ? '…' : activity?.campus.completedExchanges ?? '—'}</p></div>
          <div className="p-3 bg-white rounded-xl border border-slate-100"><p className="text-[11px] text-slate-500">Donaciones completadas</p><p className="text-xl font-bold text-[#0047FF] mt-1">{loading ? '…' : activity?.campus.donations ?? '—'}</p></div>
          <div className="col-span-2 p-3 bg-white rounded-xl border border-slate-100 flex items-center justify-between gap-3"><p className="text-xs text-slate-500">Participantes en intercambios completados</p><p className="text-xl font-bold text-[#006699]">{loading ? '…' : activity?.campus.participants ?? '—'}</p></div>
        </div>
        <p className="text-[11px] text-slate-500 mt-2">Cada compromiso se cuenta una sola vez. Las donaciones forman parte del total.</p>
      </section>

      <section className="mt-6 rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-4">
        <h2 className="text-[16px] font-bold text-slate-900">Impacto Ecológico Estimado al Reusar (ACV PUCP)</h2>
        <p className="text-xs text-slate-500">Acumulado de tus intercambios completados, según los factores por categoría de las publicaciones.</p>
        {impactError && <p role="alert" className="text-xs text-red-700">No se pudieron cargar las estimaciones. Pulsa Actualizar para volver a intentarlo.</p>}
        <div className="grid grid-cols-2 gap-3">
          {environmental.map(({label, value, unit, Icon, color, background}) => <div key={label} className={`rounded-xl border border-slate-100 p-3 space-y-2 ${background}`}>
            <p className="text-[11px] text-slate-600 flex items-center gap-1.5"><Icon className={`w-3.5 h-3.5 shrink-0 ${color}`} />{label}</p>
            <p className={`text-lg font-extrabold ${color}`}>{loading ? '…' : value == null ? '—' : `${value.toLocaleString('es-PE', { maximumFractionDigits: 2 })} ${unit}`}</p>
          </div>)}
          <div className="rounded-xl bg-white border border-slate-100 p-3 space-y-2">
            <p className="text-[11px] text-slate-600 flex items-center gap-1.5"><TrendingUp className="w-3.5 h-3.5 text-slate-400 shrink-0" />Ahorro en soles</p>
            <span className="inline-block rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-500">Próximamente</span>
          </div>
        </div>
        <button type="button" disabled className="w-full min-h-[46px] rounded-xl bg-slate-200 text-slate-500 font-bold text-xs flex items-center justify-center gap-2 px-3 py-2 cursor-not-allowed"><Award className="w-4 h-4 shrink-0" />Certificado ambiental · Próximamente</button>
      </section>
    </div>
  );
};
