import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { TrokiCoin } from '../components/BrandAssets';
import { ScreenHeader } from '../components/common/ScreenHeader';
import { Leaf, UploadCloud, CheckCircle2 } from 'lucide-react';
import type { CategoryCode, ItemCondition } from '../types';

// Factores oficiales ACV PUCP (RF-VAL-008 & RF-VAL-011)
const LCA_FACTORS: Record<CategoryCode, { weightGrams: number; co2eKg: number; waterLiters: number }> = {
  BATAS: { weightGrams: 500, co2eKg: 15.5, waterLiters: 2700 },
  CALCULADORAS: { weightGrams: 250, co2eKg: 8.2, waterLiters: 450 },
  LIBROS: { weightGrams: 800, co2eKg: 2.7, waterLiters: 1200 },
  DIBUJO: { weightGrams: 600, co2eKg: 4.1, waterLiters: 800 },
  MAQUETAS: { weightGrams: 1200, co2eKg: 9.8, waterLiters: 1500 },
  ACCESORIOS: { weightGrams: 300, co2eKg: 3.2, waterLiters: 500 },
};

export const DonateScreen: React.FC = () => {
  const { safePoints, refreshCatalog, setSelectedItem, navigate, goBack, showToast } = useApp();
  const { user } = useAuth();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<CategoryCode>('CALCULADORAS');
  const [condition, setCondition] = useState<ItemCondition>('EXCELENTE');
  const [preferredSafePoint, setPreferredSafePoint] = useState('CIA');
  const [isSolidarityDonation, setIsSolidarityDonation] = useState(false);

  // Price adjustment state within ±15% anti-inflation band (RF-VAL-003)
  const [customPriceTL, setCustomPriceTL] = useState<number | null>(null);

  // Category-specific specs required by backend marketplace-specifications.ts
  const [coatSize, setCoatSize] = useState<'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL'>('M');
  const [calcModel, setCalcModel] = useState('Casio fx-991LA X');
  const [bookFormat, setBookFormat] = useState<'FISICO' | 'ANILLADO'>('FISICO');
  const [bookIsbn, setBookIsbn] = useState('');
  const [genericFormat, setGenericFormat] = useState('Estándar universitario PUCP');

  // Operational Checklist
  const [checkFunctional, setCheckFunctional] = useState(true);
  const [checkSafe, setCheckSafe] = useState(true);
  const [checkClean, setCheckClean] = useState(true);

  // Real Image Upload state
  const [uploadedImageId, setUploadedImageId] = useState<string | null>(null);
  const [uploadedImagePreview, setUploadedImagePreview] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  // Real Valuation state
  const [valuation, setValuation] = useState<{
    suggestedPriceTL: number;
    minTL: number;
    maxTL: number;
    unitPriceTL: number;
  } | null>(null);

  const [isPublishing, setIsPublishing] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .calculateValuation({
        category,
        condition,
        isSolidarityDonation,
      })
      .then((res) => {
        if (active) {
          setValuation(res);
          if (isSolidarityDonation) {
            setCustomPriceTL(0);
          } else {
            setCustomPriceTL((prev) => {
              if (prev === null) return res.suggestedPriceTL;
              return Math.max(res.minTL, Math.min(res.maxTL, prev));
            });
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [category, condition, isSolidarityDonation]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!user) {
      showToast('Inicia sesión con tu correo @pucp.edu.pe para publicar fotos', 'warning');
      navigate('login');
      return;
    }

    setIsUploadingImage(true);
    try {
      const localUrl = URL.createObjectURL(file);
      setUploadedImagePreview(localUrl);
      const uploaded = await api.uploadItemImage(file);
      setUploadedImageId(uploaded.id);
      showToast('Foto cargada exitosamente', 'success');
    } catch (err: any) {
      showToast(err?.message || 'No se pudo subir la foto. Inténtalo de nuevo.', 'error');
    } finally {
      setIsUploadingImage(false);
    }
  };

  const buildSpecs = (): Record<string, any> => {
    if (category === 'BATAS') return { size: coatSize };
    if (category === 'CALCULADORAS') return { model: calcModel.trim() || 'Científica' };
    if (category === 'LIBROS') {
      return bookIsbn.trim()
        ? { format: bookFormat, isbn: bookIsbn.trim() }
        : { format: bookFormat };
    }
    return { format: genericFormat.trim() || 'Completo' };
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Inicia sesión con tu correo @pucp.edu.pe para publicar', 'warning');
      navigate('login');
      return;
    }
    if (!checkFunctional || !checkSafe || !checkClean) {
      showToast('Debes confirmar los 3 criterios del checklist operativo', 'error');
      return;
    }
    if (!uploadedImageId) {
      showToast('Por favor sube una foto de tu artículo', 'warning');
      return;
    }

    setIsPublishing(true);
    const finalPrice = isSolidarityDonation
      ? 0
      : (customPriceTL ?? valuation?.suggestedPriceTL ?? 45);

    try {
      const created = await api.publishItem({
        title: title.trim(),
        description: description.trim(),
        category,
        condition,
        specs: buildSpecs(),
        preferredSafePoint,
        isSolidarityDonation,
        customPriceTL: finalPrice,
        imageIds: [uploadedImageId],
      });
      await refreshCatalog();
      setSelectedItem(created);
      showToast('¡Artículo publicado con éxito en el catálogo!', 'success');
      navigate('product_detail');
    } catch (err: any) {
      showToast(err?.message || 'Error al publicar artículo', 'error');
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div className="flex-1 bg-white px-4 sm:px-6 pt-3 pb-3 flex flex-col select-none">
      <ScreenHeader
        title="Donar / Publicar Objeto"
        subtitle="Publica materiales que ya no uses y gana Trokilines"
        onBack={goBack}
        className="mb-3"
      />

      <form onSubmit={handlePublish} className="space-y-4">
        {/* Photo Upload Box */}
        <div>
          <label className="block text-xs font-bold text-[#111111] mb-1.5">
            Fotografía del artículo
          </label>
          <label className="w-full h-[160px] rounded-[20px] border-2 border-dashed border-[#4D8AF0] bg-[#F5F8FF] flex flex-col items-center justify-center cursor-pointer overflow-hidden relative">
            {uploadedImagePreview ? (
              <img
                src={uploadedImagePreview}
                alt="Vista previa"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="text-center px-4 flex flex-col items-center">
                <UploadCloud className="w-8 h-8 text-[#4D8AF0] mb-1.5" />
                <p className="text-xs font-bold text-[#0047FF]">
                  {isUploadingImage
                    ? 'Subiendo fotografía...'
                    : 'Toca para subir o tomar fotografía'}
                </p>
                <p className="text-[11px] text-gray-500 mt-1">
                  Sube una foto clara de tu material universitario
                </p>
              </div>
            )}
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
          {uploadedImageId && (
            <p className="text-[11px] text-emerald-700 font-semibold mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Fotografía lista para publicar</span>
            </p>
          )}
        </div>

        {/* Title */}
        <div>
          <label className="block text-xs font-bold text-[#111111] mb-1">
            Título del artículo (3 a 120 caracteres)
          </label>
          <input
            type="text"
            required
            minLength={3}
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ej: Calculadora Casio fx-991LA X ClassWiz"
            className="w-full h-11 px-3.5 rounded-xl bg-[#EFEFEE] text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#0047FF]"
          />
        </div>

        {/* Category & Condition */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-[#111111] mb-1">Categoría</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CategoryCode)}
              className="w-full h-11 px-3 rounded-xl bg-[#EFEFEE] text-xs font-semibold text-gray-900"
            >
              <option value="CALCULADORAS">Calculadoras</option>
              <option value="BATAS">Batas</option>
              <option value="LIBROS">Libros</option>
              <option value="DIBUJO">Dibujo técnico</option>
              <option value="MAQUETAS">Electrónica / Maquetas</option>
              <option value="ACCESORIOS">Accesorios</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-[#111111] mb-1">Estado físico</label>
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value as ItemCondition)}
              className="w-full h-11 px-3 rounded-xl bg-[#EFEFEE] text-xs font-semibold text-gray-900"
            >
              <option value="EXCELENTE">Excelente (100%)</option>
              <option value="BUENO">Bueno (80%)</option>
              <option value="FUNCIONAL">Funcional (60%)</option>
            </select>
          </div>
        </div>

        {/* Dynamic Specs per Category */}
        {category === 'BATAS' && (
          <div>
            <label className="block text-xs font-bold text-[#111111] mb-1">Talla de Bata</label>
            <select
              value={coatSize}
              onChange={(e) => setCoatSize(e.target.value as any)}
              className="w-full h-11 px-3 rounded-xl bg-[#EFEFEE] text-xs font-semibold"
            >
              {(['XS', 'S', 'M', 'L', 'XL', 'XXL'] as const).map((sz) => (
                <option key={sz} value={sz}>
                  Talla {sz}
                </option>
              ))}
            </select>
          </div>
        )}

        {category === 'CALCULADORAS' && (
          <div>
            <label className="block text-xs font-bold text-[#111111] mb-1">
              Modelo de Calculadora
            </label>
            <input
              type="text"
              required
              value={calcModel}
              onChange={(e) => setCalcModel(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#EFEFEE] text-xs"
            />
          </div>
        )}

        {category === 'LIBROS' && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#111111] mb-1">Formato</label>
              <select
                value={bookFormat}
                onChange={(e) => setBookFormat(e.target.value as any)}
                className="w-full h-11 px-3 rounded-xl bg-[#EFEFEE] text-xs font-semibold"
              >
                <option value="FISICO">Físico Original</option>
                <option value="ANILLADO">Separata / Anillado</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#111111] mb-1">ISBN (Opcional)</label>
              <input
                type="text"
                value={bookIsbn}
                onChange={(e) => setBookIsbn(e.target.value)}
                placeholder="978-..."
                className="w-full h-11 px-3 rounded-xl bg-[#EFEFEE] text-xs"
              />
            </div>
          </div>
        )}

        {(category === 'DIBUJO' || category === 'MAQUETAS' || category === 'ACCESORIOS') && (
          <div>
            <label className="block text-xs font-bold text-[#111111] mb-1">
              Especificación Técnica / Formato
            </label>
            <input
              type="text"
              required
              value={genericFormat}
              onChange={(e) => setGenericFormat(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#EFEFEE] text-xs"
            />
          </div>
        )}

        {/* Safe Point Selector */}
        <div>
          <label className="block text-xs font-bold text-[#111111] mb-1">
            Punto Seguro PUCP Preferido
          </label>
          <select
            value={preferredSafePoint}
            onChange={(e) => setPreferredSafePoint(e.target.value)}
            className="w-full h-11 px-3 rounded-xl bg-[#EFEFEE] text-xs font-semibold text-gray-900"
          >
            {(safePoints.length > 0
              ? safePoints
              : [
                  { code: 'CIA', name: 'Complejo de Innovación Académica (CIA)' },
                  { code: 'TINKUY', name: 'Tinkuy' },
                  { code: 'BIBLIOTECA_CENTRAL', name: 'Biblioteca Central' },
                  { code: 'MAC_GREGOR', name: 'Complejo Mac Gregor' },
                  { code: 'PABELLON_Z', name: 'Pabellón Z (EEGGCC)' },
                  { code: 'COMEDOR_CENTRAL', name: 'Comedor Central' },
                ]
            ).map((sp) => (
              <option key={sp.code} value={sp.code}>
                {sp.code} — {sp.name}
              </option>
            ))}
          </select>
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-bold text-[#111111] mb-1">Descripción</label>
          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe el estado real y para qué cursos de la PUCP sirve..."
            className="w-full p-3.5 rounded-xl bg-[#EFEFEE] text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#0047FF]"
          />
        </div>

        {/* Solidarity Donation & Live Valuation Card with Minimalist UX */}
        {(() => {
          const currentPrice = isSolidarityDonation
            ? 0
            : (customPriceTL ?? valuation?.suggestedPriceTL ?? 45);
          const lca = LCA_FACTORS[category] ?? { weightGrams: 300, co2eKg: 3.2, waterLiters: 500 };
          const isSuggested = valuation && currentPrice === valuation.suggestedPriceTL;

          return (
            <div className="rounded-[20px] bg-[#EEF4FF] border border-[#CCE0FF] p-4 space-y-3">
              {/* Header: Valuation and Current Price */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-[#001E5A]">Tasación Estimada</p>
                  <p className="text-[11px] text-gray-500">Según categoría y estado</p>
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1 bg-white rounded-full border border-blue-200 shadow-xs">
                  <TrokiCoin size={22} />
                  <span className="text-[19px] font-black text-[#0047FF]">
                    {currentPrice} TL
                  </span>
                </div>
              </div>

              {/* Solidarity Mode Toggle - Clean & Compact */}
              <label className="flex items-center justify-between p-3 rounded-xl bg-white border border-[#D5E4FF] cursor-pointer hover:border-[#0047FF]/40 transition">
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={isSolidarityDonation}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setIsSolidarityDonation(checked);
                      if (checked) {
                        setCustomPriceTL(0);
                      } else if (valuation) {
                        setCustomPriceTL(valuation.suggestedPriceTL);
                      }
                    }}
                    className="w-4 h-4 rounded text-[#0047FF] focus:ring-[#0047FF]"
                  />
                  <div>
                    <p className="text-xs font-bold text-gray-900">Donación Solidaria (0 TL)</p>
                    <p className="text-[10.5px] text-gray-500">Disponible para todos los estudiantes</p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                  Mentor
                </span>
              </label>

              {/* Clean Price Adjustment within ±15% Band (RF-VAL-003) */}
              {!isSolidarityDonation && valuation && (
                <div className="p-3 bg-white rounded-xl border border-[#D5E4FF] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-800">Ajustar Precio</span>
                    {!isSuggested && (
                      <button
                        type="button"
                        onClick={() => setCustomPriceTL(valuation.suggestedPriceTL)}
                        className="text-[10.5px] font-semibold text-[#0047FF] hover:underline"
                      >
                        Restablecer ({valuation.suggestedPriceTL} TL)
                      </button>
                    )}
                  </div>

                  {/* Ergonomic Stepper */}
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      disabled={currentPrice <= valuation.minTL}
                      onClick={() => setCustomPriceTL((p) => Math.max(valuation.minTL, (p ?? valuation.suggestedPriceTL) - 1))}
                      className="min-h-[40px] min-w-[40px] px-3 rounded-lg bg-gray-50 hover:bg-gray-100 border border-gray-200 font-bold text-xs text-gray-700 active:scale-95 disabled:opacity-30 transition"
                      aria-label="Disminuir precio en 1 TL"
                    >
                      − 1
                    </button>
                    <div className="flex items-center gap-1.5 px-3 py-1 bg-blue-50/60 rounded-lg">
                      <span className="text-sm font-extrabold text-[#0047FF]">{currentPrice} TL</span>
                      {isSuggested && (
                        <span className="text-[9.5px] font-semibold text-blue-600 bg-white px-1.5 py-0.2 rounded border border-blue-200">
                          Sugerido
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={currentPrice >= valuation.maxTL}
                      onClick={() => setCustomPriceTL((p) => Math.min(valuation.maxTL, (p ?? valuation.suggestedPriceTL) + 1))}
                      className="min-h-[40px] min-w-[40px] px-3 rounded-lg bg-gray-50 hover:bg-gray-100 border border-gray-200 font-bold text-xs text-gray-700 active:scale-95 disabled:opacity-30 transition"
                      aria-label="Aumentar precio en 1 TL"
                    >
                      + 1
                    </button>
                  </div>

                  {/* Clean Slider with min / max */}
                  <div className="space-y-1">
                    <input
                      type="range"
                      min={valuation.minTL}
                      max={valuation.maxTL}
                      step={1}
                      value={currentPrice}
                      onChange={(e) => setCustomPriceTL(Number(e.target.value))}
                      className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#0047FF]"
                    />
                    <div className="flex items-center justify-between text-[10px] text-gray-400 font-medium px-0.5">
                      <span>Mín {valuation.minTL} TL</span>
                      <span>Máx {valuation.maxTL} TL</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Environmental Impact - Clean & Compact */}
              <div className="rounded-xl bg-white/90 p-2.5 border border-[#E0EBF8]">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-bold text-emerald-800 flex items-center gap-1">
                    <Leaf className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    Impacto ecológico evitado
                  </span>
                  <span className="text-[9.5px] text-gray-400 font-medium">ACV PUCP</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-emerald-50/70 rounded-lg py-1 px-1.5">
                    <p className="text-[9.5px] text-gray-500 font-medium">CO₂</p>
                    <p className="text-[11px] font-black text-emerald-700">{lca.co2eKg} kg</p>
                  </div>
                  <div className="bg-blue-50/70 rounded-lg py-1 px-1.5">
                    <p className="text-[9.5px] text-gray-500 font-medium">Agua</p>
                    <p className="text-[11px] font-black text-blue-700">{lca.waterLiters.toLocaleString()} L</p>
                  </div>
                  <div className="bg-amber-50/70 rounded-lg py-1 px-1.5">
                    <p className="text-[9.5px] text-gray-500 font-medium">Residuos</p>
                    <p className="text-[11px] font-black text-amber-700">{lca.weightGrams} g</p>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Operational Checklist */}
        <div className="rounded-[18px] bg-[#EFEFEF] p-3.5 space-y-1.5">
          <p className="text-[11px] font-bold text-gray-700">Checklist Operativo Obligatorio</p>
          <label className="flex items-center gap-2 text-xs text-gray-700">
            <input
              type="checkbox"
              checked={checkFunctional}
              onChange={(e) => setCheckFunctional(e.target.checked)}
            />
            <span>El artículo es 100% funcional para uso académico</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-gray-700">
            <input
              type="checkbox"
              checked={checkSafe}
              onChange={(e) => setCheckSafe(e.target.checked)}
            />
            <span>Es seguro y no presenta riesgos en laboratorio/clase</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-gray-700">
            <input
              type="checkbox"
              checked={checkClean}
              onChange={(e) => setCheckClean(e.target.checked)}
            />
            <span>Se entrega limpio y en condiciones higiénicas</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={isPublishing || isUploadingImage}
          className="w-full h-[52px] rounded-[18px] bg-[#0047FF] hover:bg-[#0039CC] text-white font-bold text-base shadow-md transition disabled:opacity-50 mb-2"
        >
          {isPublishing ? 'Publicando artículo...' : 'Publicar en Troki PUCP'}
        </button>
      </form>
    </div>
  );
};
