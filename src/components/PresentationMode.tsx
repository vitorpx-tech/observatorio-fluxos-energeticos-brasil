import React, { Suspense, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { EDITORIAL_DISCLAIMER } from '../data/ncmCatalog';
import { PRESENTATION_SLIDES } from '../data/titrData';
import type { CameraPresetId } from '../types/observatory';

const CorridorMap = React.lazy(() =>
  import('./CorridorMap').then((m) => ({ default: m.CorridorMap })),
);

interface PresentationModeProps {
  onExit: () => void;
}

export const PresentationMode: React.FC<PresentationModeProps> = ({ onExit }) => {
  const [slideIdx, setSlideIdx] = useState(0);
  const current = PRESENTATION_SLIDES[slideIdx];
  const [cameraOverride, setCameraOverride] = useState<CameraPresetId>(current.camera);

  useEffect(() => {
    setCameraOverride(current.camera);
  }, [current.camera, slideIdx]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onExit();
      } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        setSlideIdx((prev) => Math.min(PRESENTATION_SLIDES.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        setSlideIdx((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onExit]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[1200] h-dvh w-screen bg-slate-50 flex flex-col overflow-hidden">
      {/* Barra superior compacta de 48px */}
      <header className="h-12 shrink-0 bg-white border-b border-slate-200 px-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-xs font-mono font-semibold text-sky-900 whitespace-nowrap shrink-0">
            {current.code} / {String(PRESENTATION_SLIDES.length).padStart(2, '0')}
          </span>
          <span className="text-slate-300" aria-hidden="true">
            |
          </span>
          <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">{current.module}</span>
          <span className="hidden md:inline text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="hidden md:inline text-xs font-medium text-slate-800 truncate">
            {current.title}
          </span>
        </div>

        {/* Navegação direta por índice numérico */}
        <div className="hidden sm:flex items-center gap-1">
          {PRESENTATION_SLIDES.map((s, idx) => (
            <button
              key={s.code}
              type="button"
              onClick={() => setSlideIdx(idx)}
              className={`w-6 h-6 text-[11px] font-mono tabular-nums rounded transition-colors ${
                idx === slideIdx
                  ? 'bg-slate-900 text-white font-semibold'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
              }`}
              title={`${s.code}: ${s.title}`}
            >
              {idx + 1}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
        >
          <X className="w-3.5 h-3.5" />
          Sair (Esc)
        </button>
      </header>

      {/* Console dividido lado a lado em 100dvh sem corte vertical */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
        {/* Coluna Esquerda (4-5 cols): Narrativa, KPIs, Fonte/Evidência e Controles */}
        <aside className="lg:col-span-5 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto thin-scrollbar p-6 space-y-4">
            <div className="space-y-1.5">
              <div className="text-xs font-mono text-sky-800">
                {current.code} · {current.module}
              </div>
              <h1 className="text-xl lg:text-2xl font-bold tracking-tight text-slate-900 leading-snug">
                {current.title}
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">{current.subtitle}</p>
            </div>

            {/* Período, Fonte e Nível de Evidência obrigatórios */}
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-md space-y-1 text-[11px]">
              <div className="font-mono text-slate-700">{current.periodAndSource}</div>
              <div className="text-slate-500">
                <strong className="text-slate-700">Evidência:</strong> {current.evidenceNote}
              </div>
            </div>

            {/* KPIs do Slide */}
            <div className="grid grid-cols-3 gap-2.5">
              {current.kpis.map((kpi) => (
                <div
                  key={kpi.label}
                  className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-0.5"
                >
                  <div className="text-[11px] text-slate-500 leading-tight">{kpi.label}</div>
                  <div className="text-base font-bold font-mono tabular-nums text-slate-900">
                    {kpi.value}
                  </div>
                  {kpi.note && (
                    <div className="text-[10px] text-slate-500 leading-tight">{kpi.note}</div>
                  )}
                </div>
              ))}
            </div>

            {/* Pontos-chave técnicos */}
            <ul className="space-y-2 text-sm text-slate-700">
              {current.bullets.map((bullet, idx) => (
                <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                  <span className="font-mono text-xs text-sky-800 font-semibold mt-0.5 shrink-0">
                    0{idx + 1}.
                  </span>
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>

            {current.callout && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-600 font-mono">
                {current.callout}
              </div>
            )}

            <p className="text-[10px] text-slate-400 leading-relaxed pt-2 border-t border-slate-100">
              {EDITORIAL_DISCLAIMER}
            </p>
          </div>

          {/* Rodapé fixo de navegação entre slides */}
          <div className="shrink-0 px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={slideIdx === 0}
              onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white text-slate-800 border border-slate-300 rounded-md hover:bg-slate-100 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
              Anterior
            </button>

            <span className="text-[11px] text-slate-500 font-mono">
              Teclas ← → ou PageUp/PageDown
            </span>

            <button
              type="button"
              disabled={slideIdx === PRESENTATION_SLIDES.length - 1}
              onClick={() => setSlideIdx((i) => Math.min(PRESENTATION_SLIDES.length - 1, i + 1))}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-slate-900 text-white rounded-md hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
            >
              Próximo
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </aside>

        {/* Coluna Direita (7-8 cols): Mapa em altura total h-full */}
        <main className="lg:col-span-7 h-full min-h-[340px] p-3 bg-slate-100">
          <Suspense
            fallback={
              <div className="h-full w-full rounded-lg border border-slate-200 bg-slate-100 flex items-center justify-center text-xs text-slate-500">
                Carregando mapa local (Leaflet)...
              </div>
            }
          >
            <CorridorMap
              mode="presentation"
              scenario={current.scenario}
              cameraPreset={cameraOverride}
              focusNodeId={current.focusNodeId || null}
              onCameraPresetChange={setCameraOverride}
              heightClassName="h-full"
            />
          </Suspense>
        </main>
      </div>
    </div>
  );
};
