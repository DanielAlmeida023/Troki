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
  const [campusImpact, setCampusImpact] = useState<Awaited<ReturnType<typeof api.fetchKioskImpact>> | null>(null);
  const [campusImpactError, setCampusImpactError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setActivity(null);
    setLoading(true);
    setError(false);
    setImpact(null);
    setCampusImpact(null);
    setCampusImpactError(false);
    setImpactError(false);
    if (!user) { setLoading(false); setError(true); return; }
    Promise.all([
      api.fetchExchangeActivity().then(result => {
        if (!cancelled) setActivity(result);
      }).catch(() => { if (!cancelled) setError(true); }),
      api.fetchMyImpact().then(result => {
        if (!cancelled) setImpact(result);
      }).catch(() => { if (!cancelled) setImpactError(true); }),
      api.fetchKioskImpact().then(result => {
        if (!cancelled) setCampusImpact(result);
      }).catch(() => { if (!cancelled) setCampusImpactError(true); }),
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
  const impactCards = (co2: number | undefined, water: number | undefined, material: number | undefined, blue = false) => {
    const metrics = [
      {label: 'CO₂', value: co2, unit: 'kg', Icon: Leaf},
      {label: 'Agua', value: water, unit: 'L', Icon: Droplets},
      {label: 'Material', value: material == null ? undefined : material * 1000, unit: 'g', Icon: Package},
    ];
    const cardStyle = blue ? 'rounded-xl bg-white/10 p-3 space-y-2' : 'rounded-xl bg-white border border-slate-100 p-3 space-y-2';
    return <div className="grid grid-cols-2 gap-3">
      {metrics.map(({label, value, unit, Icon}) => <div key={label} className={cardStyle}>
        <p className={`text-[11px] flex items-center gap-1.5 ${blue ? 'text-white/80' : 'text-slate-500'}`}><Icon className={`w-3.5 h-3.5 shrink-0 ${blue ? 'text-[#FCC015]' : 'text-[#0047FF]'}`} />{label}</p>
        <p className={`text-xl font-extrabold ${blue ? 'text-white' : 'text-[#006699]'}`}>{loading ? '…' : value == null ? '—' : `${value.toLocaleString('es-PE', { maximumFractionDigits: 2 })} ${unit}`}</p>
      </div>)}
      <div className={cardStyle}>
        <p className={`text-[11px] flex items-center gap-1.5 ${blue ? 'text-white/80' : 'text-slate-500'}`}><TrendingUp className={`w-3.5 h-3.5 shrink-0 ${blue ? 'text-[#FCC015]' : 'text-[#0047FF]'}`} />Ahorro en soles</p>
        <span className={`inline-block rounded-full px-2.5 py-1 text-[10px] font-semibold ${blue ? 'bg-white/10 text-white/80' : 'bg-slate-100 text-slate-500'}`}>Próximamente</span>
      </div>
    </div>;
  };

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

      <section className="mt-6 rounded-[24px] bg-[#0047FF] p-5 sm:p-6 text-white shadow-md" aria-busy={loading}>
        <p className="text-[11px] uppercase tracking-wider text-white/80 font-semibold flex items-center gap-1.5"><Leaf className="w-3.5 h-3.5 text-[#FCC015]" />Impacto personal</p>
        <h2 className="text-xl font-extrabold text-[#FCC015] mt-1">Impacto Ecológico Estimado al Reusar (ACV PUCP)</h2>
        <p className="text-xs text-white/80 mt-2">Acumulado de tus intercambios completados, según los factores por categoría de las publicaciones.</p>
        {impactError && <p role="alert" className="text-xs text-white mt-3">No se pudieron cargar tus estimaciones. Pulsa Actualizar para volver a intentarlo.</p>}
        <div className="mt-4 pt-4 border-t border-white/20">{impactCards(impact?.totalCo2SavedKg, impact?.totalWaterSavedLiters, impact?.totalWasteDivertedKg, true)}</div>
        <button type="button" disabled className="mt-4 w-full min-h-[46px] rounded-xl bg-white/15 text-white/70 font-bold text-xs flex items-center justify-center gap-2 px-3 py-2 cursor-not-allowed"><Award className="w-4 h-4 shrink-0" />Certificado ambiental · Próximamente</button>
      </section>

      <section className="mt-6 rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-4" aria-busy={loading}>
        <p className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">Actividad global del campus</p>
        <h2 className="text-[16px] font-bold text-slate-900">Reutilización en el campus</h2>
        <p className="text-xs text-slate-500">Entregas completadas por la comunidad de Troki.</p>
        <div className="grid grid-cols-2 gap-3">
          {[
            {label: 'Intercambios completados', value: activity?.campus.completedExchanges, Icon: CheckCircle2},
            {label: 'Donaciones completadas', value: activity?.campus.donations, Icon: Heart},
            {label: 'Participantes', value: activity?.campus.participants, Icon: Users},
          ].map(({label, value, Icon}) => <div key={label} className="rounded-xl bg-white border border-slate-100 p-3 space-y-2 last:col-span-2">
            <p className="text-[11px] text-slate-500 flex items-center gap-1.5"><Icon className="w-3.5 h-3.5 shrink-0 text-[#0047FF]" />{label}</p>
            <p className="text-xl font-extrabold text-[#006699]">{loading ? '…' : value ?? '—'}</p>
          </div>)}
        </div>
        <p className="text-[11px] text-slate-500">Cada compromiso y cada participante se cuentan una sola vez. Las donaciones forman parte del total.</p>
      </section>

      <section className="mt-4 rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-4" aria-busy={loading}>
        <p className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">Impacto global del campus</p>
        <h2 className="text-[16px] font-bold text-slate-900">Impacto Ecológico Estimado al Reusar (ACV PUCP)</h2>
        <p className="text-xs text-slate-500">Acumulado del campus, según los factores por categoría de las publicaciones. Cada entrega completada se cuenta una sola vez.</p>
        {campusImpactError && <p role="alert" className="text-xs text-red-700">No se pudieron cargar las estimaciones del campus. Pulsa Actualizar para volver a intentarlo.</p>}
        {impactCards(campusImpact?.campusCo2SavedKg, campusImpact?.campusWaterSavedLiters, campusImpact?.campusWasteDivertedKg)}
      </section>
    </div>
  );
};
