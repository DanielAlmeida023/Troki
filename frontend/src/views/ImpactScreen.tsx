import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { OfficialLogo } from '../components/BrandAssets';
import type { ImpactMetrics, KioskMetrics } from '../types';

export const ImpactScreen: React.FC = () => {
  const { user } = useAuth();
  const { showToast, goBack } = useApp();

  const [myImpact, setMyImpact] = useState<ImpactMetrics | null>(null);
  const [kiosk, setKiosk] = useState<KioskMetrics | null>(null);
  const [certificate, setCertificate] = useState<any | null>(null);
  const [isGeneratingCert, setIsGeneratingCert] = useState(false);

  useEffect(() => {
    api
      .fetchKioskImpact()
      .then((res) => setKiosk(res))
      .catch(() => {});
    if (user) {
      api
        .fetchMyImpact()
        .then((res) => setMyImpact(res))
        .catch(() => {});
    }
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
      showToast('Certificado de Impacto Ambiental ACV emitido', 'success');
    } catch (err: any) {
      showToast(
        err?.message || 'Completa intercambios o donaciones para emitir tu certificado',
        'info',
      );
    } finally {
      setIsGeneratingCert(false);
    }
  };

  return (
    <div className="flex-1 bg-white px-6 pt-7 pb-8 flex flex-col select-none">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={goBack}
            className="w-8 h-8 flex items-center justify-center text-[#111111]"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-6 h-6 stroke-current fill-none"
              strokeWidth="2.4"
            >
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <div>
            <h1 className="text-[20px] font-bold text-[#111111] tracking-tight">
              Impacto Ambiental ACV
            </h1>
            <p className="text-xs text-[#666666]">Métricas reales de economía circular PUCP</p>
          </div>
        </div>
      </div>

      {/* Personal ACV Impact Card */}
      <div className="rounded-[22px] bg-[#0047FF] p-5 text-white shadow-md">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-white/80 font-semibold">
              Nivel de Sostenibilidad
            </p>
            <h2 className="text-xl font-extrabold text-[#FCC015] mt-0.5">
              {myImpact?.currentLevel || 'EMBAJADOR CIRCULAR PUCP'}
            </h2>
          </div>
          <span className="px-3 py-1 rounded-full bg-white/15 text-xs font-bold">
            {myImpact?.totalCompletedExchanges ?? 0} Trueques
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-white/20">
          <div className="rounded-xl bg-white/10 p-3">
            <p className="text-[11px] text-white/80">CO₂ Evitado</p>
            <p className="text-lg font-extrabold text-white">
              {(myImpact?.totalCo2SavedKg ?? 0).toFixed(2)} kg
            </p>
          </div>
          <div className="rounded-xl bg-white/10 p-3">
            <p className="text-[11px] text-white/80">Agua Ahorrada</p>
            <p className="text-lg font-extrabold text-white">
              {(myImpact?.totalWaterSavedLiters ?? 0).toFixed(1)} L
            </p>
          </div>
          <div className="rounded-xl bg-white/10 p-3">
            <p className="text-[11px] text-white/80">Residuos Evitados</p>
            <p className="text-lg font-extrabold text-white">
              {(myImpact?.totalWasteDivertedKg ?? 0).toFixed(2)} kg
            </p>
          </div>
          <div className="rounded-xl bg-white/10 p-3">
            <p className="text-[11px] text-white/80">Ahorro Estudiantil</p>
            <p className="text-lg font-extrabold text-[#FCC015]">
              S/ {(myImpact?.totalEconomicSavingsPen ?? 0).toFixed(2)}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={isGeneratingCert}
          onClick={handleGenerateCertificate}
          className="mt-4 w-full h-11 rounded-xl bg-[#FCC015] text-[#001E5A] font-bold text-xs shadow-xs"
        >
          {isGeneratingCert
            ? 'Verificando métricas en PostgreSQL...'
            : 'Generar Certificado Oficial de Voluntariado Ambiental'}
        </button>
      </div>

      {/* Certificate Display if Generated */}
      {certificate && (
        <div className="mt-5 rounded-[22px] border-2 border-[#0047FF] bg-[#F5F8FF] p-5 text-center space-y-2">
          <OfficialLogo className="w-24 mx-auto" />
          <h3 className="text-sm font-extrabold text-[#001E5A] uppercase">
            Certificado de Impacto Ambiental PUCP
          </h3>
          <p className="text-xs font-bold text-[#0047FF]">{certificate.studentFullName}</p>
          <p className="text-[11px] text-gray-600">
            Código de verificación: {certificate.verificationHash?.slice(0, 18)}...
          </p>
        </div>
      )}

      {/* Kiosk Campus-Wide Metrics */}
      <div className="mt-6">
        <h2 className="text-[16px] font-bold text-[#111111] mb-3">
          Kiosko de Impacto Global del Campus PUCP
        </h2>
        <div className="rounded-[20px] bg-[#EFEFEF] p-4 grid grid-cols-2 gap-3">
          <div>
            <p className="text-[11px] text-gray-600">Total Intercambios PUCP</p>
            <p className="text-base font-bold text-[#0047FF]">
              {kiosk?.campusTotalExchanges ?? 0}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-gray-600">CO₂ Evitado Campus</p>
            <p className="text-base font-bold text-[#006699]">
              {(kiosk?.campusCo2SavedKg ?? 0).toFixed(2)} kg
            </p>
          </div>
          <div>
            <p className="text-[11px] text-gray-600">Agua Preservada</p>
            <p className="text-base font-bold text-[#006699]">
              {(kiosk?.campusWaterSavedLiters ?? 0).toFixed(1)} L
            </p>
          </div>
          <div>
            <p className="text-[11px] text-gray-600">Ahorro Colectivo</p>
            <p className="text-base font-bold text-[#4E6E3A]">
              S/ {(kiosk?.campusEconomicSavingsPen ?? 0).toFixed(2)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
