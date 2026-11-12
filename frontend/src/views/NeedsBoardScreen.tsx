import React, { useState } from 'react';
import { ArrowLeft, Plus, MessageSquare, AlertCircle, Sparkles, Send } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TrokiCoinIcon } from '../components/common/TrokiIcons';
import { CategoryCode, NeedPost } from '../types';

export const NeedsBoardScreen: React.FC = () => {
  const { needs, addNeed, goBack, navigate, showToast } = useApp();
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<CategoryCode>('BATAS');
  const [maxBudget, setMaxBudget] = useState(35);
  const [urgency, setUrgency] = useState<'ALTA' | 'MEDIA' | 'BAJA'>('ALTA');

  const handleCreateNeed = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const newNeed: NeedPost = {
      id: `need-${Date.now()}`,
      title,
      description,
      category,
      maxBudgetTL: maxBudget,
      creatorName: 'ALMEIDA DANIEL',
      urgency,
      createdAt: 'Hace un momento',
      offersCount: 0,
    };

    addNeed(newNeed);
    setShowModal(false);
    setTitle('');
    setDescription('');
    showToast('¡Necesidad publicada en el pizarrón!', 'success');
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
            Pizarrón de Necesidades
          </h1>
          <button
            onClick={() => setShowModal(true)}
            className="w-9 h-9 rounded-full bg-[#1565C0] text-white flex items-center justify-center shadow-xs active:scale-90"
            aria-label="Publicar necesidad"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>

        {/* Intro Banner */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/80 rounded-2xl p-4 mb-4">
          <p className="text-xs text-slate-700 font-semibold leading-relaxed">
            ¿No encuentras lo que buscas en el catálogo? Publica tu necesidad académica para que otros estudiantes que tengan el objeto te ofrezcan un intercambio directo.
          </p>
        </div>

        {/* Needs List */}
        <div className="space-y-3 overflow-y-auto max-h-[520px] no-scrollbar">
          {needs.map((n) => (
            <div
              key={n.id}
              className="bg-slate-50 border border-slate-200 rounded-2xl p-4 shadow-xs hover:border-[#1565C0] transition-colors"
            >
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase ${
                  n.urgency === 'ALTA'
                    ? 'bg-red-100 text-red-700'
                    : n.urgency === 'MEDIA'
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-blue-100 text-blue-700'
                }`}>
                  {n.urgency === 'ALTA' ? '🔥 Urgente' : 'Prioridad normal'}
                </span>
                <span className="text-[10px] text-slate-400 font-medium">{n.createdAt}</span>
              </div>

              <h3 className="text-sm font-extrabold text-slate-900 leading-snug mb-1">
                {n.title}
              </h3>

              <p className="text-xs text-slate-600 font-medium leading-relaxed mb-3">
                {n.description}
              </p>

              <div className="flex items-center justify-between pt-2 border-t border-slate-200/60">
                <div className="flex items-center gap-1.5 text-xs font-black text-slate-900">
                  <span className="text-[11px] text-slate-500 font-normal">Presupuesto máx:</span>
                  <TrokiCoinIcon size={16} />
                  <span>{n.maxBudgetTL} TL</span>
                </div>

                <button
                  onClick={() => {
                    showToast('¡Has ofrecido tu artículo a este compañero!', 'success');
                    navigate('home');
                  }}
                  className="bg-[#1565C0] text-white text-[11px] font-bold px-3 py-1.5 rounded-xl active:scale-95 flex items-center gap-1"
                >
                  <Send className="w-3 h-3" />
                  <span>Ofrecer objeto</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal for Creating a Need */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end justify-center">
          <div className="w-full max-w-md bg-white rounded-t-[32px] p-6 max-h-[80vh] flex flex-col animate-slide-up shadow-2xl">
            <div className="w-12 h-1.5 bg-slate-300 rounded-full mx-auto mb-4"></div>
            <h3 className="text-base font-black text-slate-900 mb-2">Publicar Necesidad Académica</h3>
            <form onSubmit={handleCreateNeed} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Título</label>
                <input
                  type="text"
                  placeholder="Ej: Busco calculadora Casio fx-991 para este ciclo"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:border-[#1565C0]"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Categoría</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CategoryCode)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold focus:outline-none"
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
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Presupuesto en TL ({maxBudget} TL)</label>
                <input
                  type="range"
                  min="5"
                  max="150"
                  value={maxBudget}
                  onChange={(e) => setMaxBudget(Number(e.target.value))}
                  className="w-full accent-[#1565C0]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Detalles</label>
                <textarea
                  rows={2}
                  placeholder="Describe qué características requieres..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#1565C0]"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-3 bg-slate-100 rounded-2xl text-xs font-bold text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-[#1565C0] text-white rounded-2xl text-xs font-bold shadow-md"
                >
                  Publicar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
