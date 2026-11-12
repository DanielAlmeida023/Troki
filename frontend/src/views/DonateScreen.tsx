import React, { useState, useEffect } from 'react';
import { ArrowLeft, Camera, UploadCloud, Sparkles, Check, Heart, ShieldCheck, Calculator } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useWallet } from '../context/WalletContext';
import { TrokiCoinIcon } from '../components/common/TrokiIcons';
import { CategoryCode, ItemCondition, Item } from '../types';
import { calculateValuation, uploadImageToStorage } from '../services/api';
import confetti from 'canvas-confetti';

export const DonateScreen: React.FC = () => {
  const { goBack, navigate, addItem, showToast } = useApp();
  const { earnReward } = useWallet();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<CategoryCode>('BATAS');
  const [condition, setCondition] = useState<ItemCondition>('BUENO');
  const [isDonation, setIsDonation] = useState(false);
  const [suggestedPrice, setSuggestedPrice] = useState(36);
  const [priceRange, setPriceRange] = useState({ min: 31, max: 41 });
  const [chosenPrice, setChosenPrice] = useState(36);

  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [uploading, setUploading] = useState(false);

  // Live algorithmic valuation calculation
  useEffect(() => {
    calculateValuation(category, condition).then((val) => {
      setSuggestedPrice(val.suggestedPriceTL);
      setPriceRange({ min: val.minTL, max: val.maxTL });
      if (!isDonation) {
        setChosenPrice(val.suggestedPriceTL);
      }
    });
  }, [category, condition, isDonation]);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setUploading(true);
      const url = await uploadImageToStorage(file);
      setPhotoPreview(url);
      setUploading(false);
      showToast('Foto cargada exitosamente', 'success');
    }
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('Por favor ingresa un título para el artículo', 'warning');
      return;
    }

    const defaultImg =
      photoPreview ||
      (category === 'BATAS'
        ? 'https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?auto=format&fit=crop&w=800&q=80'
        : category === 'CALCULADORAS'
        ? 'https://images.unsplash.com/photo-1594980596870-8aa52a78d8cd?auto=format&fit=crop&w=800&q=80'
        : 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80');

    const newItem: Item = {
      id: `item-${Date.now()}`,
      title,
      description: description || `Artículo académico de categoría ${category} en estado ${condition}.`,
      category,
      condition,
      priceTL: isDonation ? 0 : chosenPrice,
      imageUrl: defaultImg,
      sellerName: 'ALMEIDA DANIEL',
      sellerId: 'user-pucp-01',
      status: 'DISPONIBLE',
      tags: [category, condition, isDonation ? 'Donación' : 'Trueque'],
      isSolidarityDonation: isDonation,
    };

    addItem(newItem);

    // Reward the user for contributing to the circular economy
    earnReward(15, `Bono por publicación de ${category}: ${title}`);

    try {
      confetti({
        particleCount: 90,
        spread: 65,
        origin: { y: 0.5 },
      });
    } catch {}

    showToast('¡Artículo publicado! Ganaste +15 TL de recompensa ecológica.', 'success');
    navigate('home');
  };

  return (
    <div className="flex-1 bg-white px-5 pt-3 pb-28 select-none flex flex-col justify-between">
      
      {/* Top Header */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={goBack}
            className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 active:scale-90"
            aria-label="Volver"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-black text-slate-900 tracking-tight">
            Donar o Publicar Artículo
          </h1>
          <div className="w-10"></div>
        </div>

        <form onSubmit={handlePublish} className="space-y-4">
          
          {/* Photo Upload Zone */}
          <div className="relative">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Fotografía del Objeto
            </label>
            <div className="w-full h-44 rounded-3xl border-2 border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center overflow-hidden cursor-pointer hover:bg-slate-100 transition-colors relative">
              {photoPreview ? (
                <img src={photoPreview} alt="Vista previa" className="w-full h-full object-cover" />
              ) : (
                <div className="flex flex-col items-center text-slate-400 p-4 text-center">
                  <Camera className="w-9 h-9 mb-2 text-[#1565C0]" />
                  <span className="text-xs font-bold text-slate-700">Toma una foto o súbela de tu galería</span>
                  <span className="text-[10px] text-slate-400 mt-0.5">Se sube de forma segura a Cloudflare R2</span>
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoSelect}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
              {uploading && (
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-white text-xs font-bold">
                  Subiendo a R2...
                </div>
              )}
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Nombre del Objeto
            </label>
            <input
              type="text"
              placeholder="Ej: Bata de Laboratorio Química (Talla M)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm font-semibold text-slate-800 focus:border-[#1565C0] focus:outline-none bg-slate-50"
              required
            />
          </div>

          {/* Category & Condition */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Categoría PUCP
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CategoryCode)}
                className="w-full px-3 py-3 rounded-2xl border border-slate-200 text-xs font-bold text-slate-800 bg-slate-50 focus:border-[#1565C0] focus:outline-none"
              >
                <option value="BATAS">Batas</option>
                <option value="CALCULADORAS">Calculadoras</option>
                <option value="LIBROS">Libros</option>
                <option value="DIBUJO">Dibujo</option>
                <option value="MAQUETAS">Maquetas</option>
                <option value="ACCESORIOS">Accesorios</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Estado Físico
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as ItemCondition)}
                className="w-full px-3 py-3 rounded-2xl border border-slate-200 text-xs font-bold text-slate-800 bg-slate-50 focus:border-[#1565C0] focus:outline-none"
              >
                <option value="EXCELENTE">Excelente</option>
                <option value="BUENO">Bueno</option>
                <option value="FUNCIONAL">Funcional</option>
              </select>
            </div>
          </div>

          {/* Live Algorithmic Valuation Display */}
          <div className="bg-blue-50/70 border border-blue-200 rounded-3xl p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-extrabold text-[#1565C0] flex items-center gap-1.5">
                <Calculator className="w-4 h-4" /> Tasador Algorítmico PUCP:
              </span>
              <span className="text-xs font-bold text-slate-500">
                Rango: {priceRange.min} - {priceRange.max} TL
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrokiCoinIcon size={24} />
                <span className="text-2xl font-black text-slate-900">
                  {isDonation ? '0.00' : chosenPrice.toFixed(2)}
                </span>
                <span className="text-xs font-extrabold text-[#1565C0]">TL</span>
              </div>

              {!isDonation && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setChosenPrice((p) => Math.max(priceRange.min, p - 1))}
                    className="w-8 h-8 rounded-full bg-white border border-slate-300 font-bold text-slate-700 active:scale-90"
                  >
                    -
                  </button>
                  <span className="text-xs font-bold text-slate-700">{chosenPrice}</span>
                  <button
                    type="button"
                    onClick={() => setChosenPrice((p) => Math.min(priceRange.max, p + 1))}
                    className="w-8 h-8 rounded-full bg-white border border-slate-300 font-bold text-slate-700 active:scale-90"
                  >
                    +
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Solidarity Donation Toggle */}
          <div
            onClick={() => setIsDonation(!isDonation)}
            className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
              isDonation ? 'bg-amber-50 border-[#FFB800]' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Heart className={`w-5 h-5 ${isDonation ? 'fill-[#FFB800] text-[#FFB800]' : 'text-slate-400'}`} />
              <div>
                <p className="text-xs font-black text-slate-900">Donación Solidaria (0 TL)</p>
                <p className="text-[10px] text-slate-500 font-medium">
                  Cede el material gratis a un compañero que lo necesite
                </p>
              </div>
            </div>
            <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${
              isDonation ? 'bg-[#FFB800] border-[#FFB800] text-slate-900' : 'border-slate-300'
            }`}>
              {isDonation && <Check className="w-3.5 h-3.5 stroke-[3px]" />}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Descripción y Detalles
            </label>
            <textarea
              rows={2}
              placeholder="Indica facultad, curso, si incluye accesorios o detalles relevantes..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-xs font-medium text-slate-800 focus:border-[#1565C0] focus:outline-none bg-slate-50"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full bg-[#FFB800] hover:bg-[#FFA000] text-slate-900 font-black text-sm py-4 rounded-[22px] shadow-lg active:scale-95 transition-transform flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>Publicar y Ganar Recompensa</span>
          </button>
        </form>
      </div>

    </div>
  );
};
