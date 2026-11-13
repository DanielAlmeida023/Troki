import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { OfficialLogo } from '../components/BrandAssets';
import { ScreenHeader } from '../components/common/ScreenHeader';
import {
  Award,
  Leaf,
  Droplets,
  Trash2,
  Sparkles,
  TrendingUp,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import type { ImpactMetrics, KioskMetrics } from '../types';

export const ImpactScreen: React.FC = () => {
  const { user } = useAuth();
  const { showToast, goBack } = useApp();

  const [myImpact, setMyImpact] = useState<ImpactMetrics | null>(null);
  const [kiosk, setKiosk] = useState<KioskMetrics | null>(null);
  const [certificate, setCertificate] = useState<any | null>(null);
  const [isGeneratingCert, setIsGeneratingCert] = useState(false);
  const [isLoadingMetrics, setIsLoadingMetrics] = useState(true);

  useEffect(() => {
    setIsLoadingMetrics(true);
    Promise.all([
      api.fetchKioskImpact().then((res) => setKiosk(res)).catch(() => {}),
      user ? api.fetchMyImpact().then((res) => setMyImpact(res)).catch(() => {}) : Promise.resolve(),
    ]).finally(() => {
      setIsLoadingMetrics(false);
    });
  }, [user]);

  const handleGenerateCertificate = async () => {
    if (!user) {
      showToast('Inicia sesión con tu correo @pucp.edu.pe', 'warning');
      return;
    }
    setIsGeneratingCert(true);
    try {
      const cert = await api.generateImpactCertificate(user.fullName);
      setCertificate(cert);
      showToast('Certificado de Impacto Ambiental ACV emitido con éxito', 'success');
    } catch (err: any) {
      showToast(
        err?.message || 'Completa intercambios o donaciones en campus para emitir tu certificado',
        'info',
      );
    } finally {
      setIsGeneratingCert(false);
    }
  };

  return (
    <div className="flex-1 bg-white px-4 sm:px-6 pt-3 pb-8 flex flex-col select-none">
      <ScreenHeader
        title="Impacto Ambiental ACV"
        subtitle="Métricas científicas de economía circular PUCP"
        onBack={goBack}
        className="mb-4"
      />

      {/* Personal ACV Impact Card */}
      <div className="rounded-[24px] bg-[#0047FF] p-5 sm:p-6 text-white shadow-md relative overflow-hidden">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-white/80 font-semibold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#FCC015]" />
              <span>Nivel de Sostenibilidad</span>
            </p>
            <h2 className="text-xl font-extrabold text-[#FCC015] mt-0.5">
              {myImpact?.currentLevel || 'EMBAJADOR CIRCULAR PUCP'}
            </h2>
          </div>
          <span className="px-3 py-1.5 rounded-full bg-white/15 text-xs font-bold border border-white/20">
            {myImpact?.totalCompletedExchanges ?? 0} Trueques
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-white/20">
          <div className="rounded-xl bg-white/10 p-3">
            <p className="text-[11px] text-white/80 flex items-center gap-1">
              <Leaf className="w-3.5 h-3.5 text-emerald-300" />
              <span>CO₂ Evitado</span>
            </p>
            <p className="text-lg font-extrabold text-white mt-0.5">
              {(myImpact?.totalCo2SavedKg ?? 0).toFixed(2)} kg
            </p>
          </div>
          <div className="rounded-xl bg-white/10 p-3">
            <p className="text-[11px] text-white/80 flex items-center gap-1">
              <Droplets className="w-3.5 h-3.5 text-blue-300" />
              <span>Agua Ahorrada</span>
            </p>
            <p className="text-lg font-extrabold text-white mt-0.5">
              {(myImpact?.totalWaterSavedLiters ?? 0).toFixed(1)} L
            </p>
          </div>
          <div className="rounded-xl bg-white/10 p-3">
            <p className="text-[11px] text-white/80 flex items-center gap-1">
              <Trash2 className="w-3.5 h-3.5 text-amber-300" />
              <span>Residuos Evitados</span>
            </p>
            <p className="text-lg font-extrabold text-white mt-0.5">
              {(myImpact?.totalWasteDivertedKg ?? 0).toFixed(2)} kg
            </p>
          </div>
          <div className="rounded-xl bg-white/10 p-3">
            <p className="text-[11px] text-white/80 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-300" />
              <span>Ahorro Estudiantil</span>
            </p>
            <p className="text-lg font-extrabold text-[#FCC015] mt-0.5">
              S/ {(myImpact?.totalEconomicSavingsPen ?? 0).toFixed(2)}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={isGeneratingCert}
          onClick={handleGenerateCertificate}
          className="mt-4 w-full min-h-[46px] rounded-xl bg-[#FCC015] hover:bg-[#E5AC10] text-[#001E5A] font-bold text-xs shadow-sm active:scale-95 transition flex items-center justify-center gap-2"
        >
          <Award className="w-4 h-4 text-[#001E5A]" />
          <span>
            {isGeneratingCert
              ? 'Calculando tu impacto ambiental...'
              : 'Generar Certificado Oficial de Voluntariado Ambiental'}
          </span>
        </button>
      </div>

      {/* Certificate Display if Generated */}
      {certificate && (
        <div className="mt-5 rounded-2xl border-2 border-[#0047FF] bg-blue-50/70 p-5 text-center space-y-2.5 shadow-sm">
          <OfficialLogo className="w-24 mx-auto" />
          <h3 className="text-sm font-extrabold text-[#001E5A] uppercase tracking-wide">
            Certificado de Impacto Ambiental PUCP
          </h3>
          <p className="text-xs font-bold text-[#0047FF]">{certificate.studentFullName}</p>
          <p className="text-[11px] text-slate-600">
            Acreditación oficial conforme a la metodología de Análisis de Ciclo de Vida (ACV) PUCP.
          </p>
          <div className="pt-1">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
              <CheckCircle2 className="w-3 h-3" /> Verificado por Dirección Académica de Responsabilidad Social (DARS)
            </span>
          </div>
        </div>
      )}

      {/* Kiosk Campus-Wide Metrics */}
      <div className="mt-6">
        <h2 className="text-[16px] font-bold text-slate-900 mb-3 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-[#0047FF]" />
          <span>Kiosko de Impacto Global del Campus PUCP</span>
        </h2>
        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 grid grid-cols-2 gap-3 shadow-xs">
          <div className="p-2.5 bg-white rounded-xl border border-slate-100">
            <p className="text-[11px] text-slate-500 font-medium">Total Intercambios PUCP</p>
            <p className="text-base font-bold text-[#0047FF] mt-0.5">
              {kiosk?.campusTotalExchanges ?? 0}
            </p>
          </div>
          <div className="p-2.5 bg-white rounded-xl border border-slate-100">
            <p className="text-[11px] text-slate-500 font-medium">CO₂ Evitado Campus</p>
            <p className="text-base font-bold text-[#006699] mt-0.5">
              {(kiosk?.campusCo2SavedKg ?? 0).toFixed(2)} kg
            </p>
          </div>
          <div className="p-2.5 bg-white rounded-xl border border-slate-100">
            <p className="text-[11px] text-slate-500 font-medium">Agua Preservada</p>
            <p className="text-base font-bold text-[#006699] mt-0.5">
              {(kiosk?.campusWaterSavedLiters ?? 0).toFixed(1)} L
            </p>
          </div>
          <div className="p-2.5 bg-white rounded-xl border border-slate-100">
            <p className="text-[11px] text-slate-500 font-medium">Ahorro Colectivo</p>
            <p className="text-base font-bold text-[#4E6E3A] mt-0.5">
              S/ {(kiosk?.campusEconomicSavingsPen ?? 0).toFixed(2)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
