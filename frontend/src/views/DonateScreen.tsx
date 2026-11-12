import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { TrokiCoin } from '../components/BrandAssets';
import type { CategoryCode, ItemCondition } from '../types';

export const DonateScreen: React.FC = () => {
  const { safePoints, refreshCatalog, setSelectedItem, navigate, goBack, showToast } = useApp();
  const { user } = useAuth();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<CategoryCode>('CALCULADORAS');
  const [condition, setCondition] = useState<ItemCondition>('EXCELENTE');
  const [preferredSafePoint, setPreferredSafePoint] = useState('CIA');
  const [isSolidarityDonation, setIsSolidarityDonation] = useState(false);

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

  // Real Cloudflare R2 Image Upload state
  const [uploadedImageId, setUploadedImageId] = useState<string | null>(null);
  const [uploadedImagePreview, setUploadedImagePreview] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  // Real Valuation state
  const [valuation, setValuation] = useState<{
    suggestedPriceTL: number;
    minAllowedTL: number;
    maxAllowedTL: number;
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
        if (active) setValuation(res);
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
      showToast('Inicia sesión con tu cuenta @pucp.edu.pe para subir fotos a Cloudflare R2', 'warning');
      navigate('login');
      return;
    }

    setIsUploadingImage(true);
    try {
      const localUrl = URL.createObjectURL(file);
      setUploadedImagePreview(localUrl);
      const uploaded = await api.uploadItemImage(file);
      setUploadedImageId(uploaded.id);
      showToast('Foto sanitizada en WebP y almacenada en Cloudflare R2', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Error al subir foto a Cloudflare R2', 'error');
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
      showToast('Sube una fotografía real del artículo (se almacena en Cloudflare R2)', 'warning');
      return;
    }

    setIsPublishing(true);
    try {
      const created = await api.publishItem({
        title: title.trim(),
        description: description.trim(),
        category,
        condition,
        specs: buildSpecs(),
        preferredSafePoint,
        isSolidarityDonation,
        imageIds: [uploadedImageId],
      });
      await refreshCatalog();
      setSelectedItem(created);
      showToast('Artículo publicado en PostgreSQL y Cloudflare R2', 'success');
      navigate('product_detail');
    } catch (err: any) {
      showToast(err?.message || 'Error al publicar artículo', 'error');
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div className="flex-1 bg-white px-6 pt-6 pb-8 flex flex-col select-none">
      <div className="flex items-center gap-3 mb-1">
        <button
          type="button"
          onClick={goBack}
          className="w-8 h-8 flex items-center justify-center text-[#111111] active:scale-95 -ml-1"
          aria-label="Volver"
        >
          <svg
            viewBox="0 0 24 24"
            className="w-6 h-6 stroke-current fill-none"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        <h1 className="text-[22px] font-bold text-[#111111] tracking-tight">
          Donar / Publicar Objeto
        </h1>
      </div>
      <p className="text-xs text-[#666666] mb-5 pl-11">
        Almacenamiento real en Cloudflare R2 y tasación algorítmica Trokilines
      </p>

      <form onSubmit={handlePublish} className="space-y-4">
        {/* Real Cloudflare R2 Photo Upload Box */}
        <div>
          <label className="block text-xs font-bold text-[#111111] mb-1.5">
            Fotografía del Objeto (Cloudflare R2 WebP)
          </label>
          <label className="w-full h-[160px] rounded-[20px] border-2 border-dashed border-[#4D8AF0] bg-[#F5F8FF] flex flex-col items-center justify-center cursor-pointer overflow-hidden relative">
            {uploadedImagePreview ? (
              <img
                src={uploadedImagePreview}
                alt="Vista previa"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="text-center px-4">
                <p className="text-xs font-bold text-[#0047FF]">
                  {isUploadingImage
                    ? 'Sanitizando EXIF y subiendo a Cloudflare R2...'
                    : 'Toca para subir o tomar fotografía'}
                </p>
                <p className="text-[11px] text-gray-500 mt-1">
                  Conversión automática a WebP seguro (&lt; 300 KB)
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
            <p className="text-[10px] text-emerald-700 font-semibold mt-1">
              R2 Image ID: {uploadedImageId}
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

        {/* Solidarity Donation & Live Valuation Card */}
        <div className="rounded-[18px] bg-[#D5E8FF] p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-[#001E5A]">Tasación Oficial Trokilines</p>
            <label className="flex items-center gap-2 mt-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={isSolidarityDonation}
                onChange={(e) => setIsSolidarityDonation(e.target.checked)}
                className="w-4 h-4 rounded text-[#0047FF]"
              />
              <span className="text-[11px] font-semibold text-[#001E5A]">
                Donación Solidaria para Cachimbos (0 TL)
              </span>
            </label>
          </div>
          <div className="flex items-center gap-2">
            <TrokiCoin size={30} />
            <span className="text-[24px] font-bold text-[#006699]">
              {valuation ? valuation.unitPriceTL : isSolidarityDonation ? 0 : 45}
            </span>
          </div>
        </div>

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
          className="w-full h-[52px] rounded-[18px] bg-[#0047FF] hover:bg-[#0039CC] text-white font-bold text-base shadow-md transition disabled:opacity-50"
        >
          {isPublishing ? 'Publicando en PostgreSQL...' : 'Publicar en Troki PUCP'}
        </button>
      </form>
    </div>
  );
};
