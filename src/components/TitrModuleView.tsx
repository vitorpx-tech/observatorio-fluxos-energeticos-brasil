import React, { Suspense, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Compass,
  ExternalLink,
  Flame,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ECOSYSTEM_DEEP_LINKS,
  PROVENANCE_STAMP_META,
  STUDY_02_METADATA,
  STUDY_03_METADATA,
  STUDY_04_METADATA,
} from '../data/ncmCatalog';
import {
  ASSAY_TABLE,
  BOTTLENECKS_LIST,
  BRAZIL_REFINERIES,
  NON_KEBCO_ALTERNATIVES,
  SCENARIOS_2035,
  TITR_REFERENCE_META,
  TITR_ROUTES,
} from '../data/titrData';
import type { StudySlotId } from '../lib/urlState';
import type { CameraPresetId, TitrScenarioId } from '../types/observatory';

const CorridorMap = React.lazy(() =>
  import('./CorridorMap').then((m) => ({ default: m.CorridorMap })),
);

const SCENARIO_OPTIONS: { id: TitrScenarioId; label: string }[] = [
  { id: 'all', label: 'Mapa Completo' },
  { id: 'kebco_preferred', label: 'Preferencial KEBCO' },
  { id: 'non_kebco_cpc', label: 'Não-KEBCO CPC' },
  { id: 'non_kebco_kirkuk', label: 'Não-KEBCO Kirkuk/Ceyhan' },
  { id: 'non_kebco_urals', label: 'Não-KEBCO Urals/Báltico' },
];

interface TitrModuleViewProps {
  onInspectLiveCrudeInObservatory?: () => void;
  onOpenRelatedStudy?: (studyId: StudySlotId) => void;
}

export const TitrModuleView: React.FC<TitrModuleViewProps> = ({
  onInspectLiveCrudeInObservatory,
  onOpenRelatedStudy,
}) => {
  const [scenario, setScenario] = useState<TitrScenarioId>('kebco_preferred');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('transcontinental');
  const [focusNodeId, setFocusNodeId] = useState<string | null>(null);
  const [cpcShare, setCpcShare] = useState<number>(15);
  const mapAnchorRef = useRef<HTMLDivElement>(null);

  // Modelo técnico do Simulador de Carga Térmica (limiar crítico: ≥ 25% CPC -> 130% carga térmica nos fornos)
  const thermalSim = useMemo(() => {
    const kebcoShare = 100 - cpcShare;
    const blendedApi = (kebcoShare * 30.5 + cpcShare * 44.0) / 100;
    const blendedSulfur = (kebcoShare * 1.65 + cpcShare * 0.55) / 100;
    const vacuumResidue = (kebcoShare * 22.0 + cpcShare * 7.5) / 100;
    // Curva calibrada para atingir exatamente 100% em 0% CPC e 130% em 25% CPC
    const furnaceLoadPct = Math.round(100 + cpcShare * 1.2);
    const status: 'nominal' | 'warning' | 'critical' =
      cpcShare >= 25 ? 'critical' : cpcShare >= 15 ? 'warning' : 'nominal';

    const curve = Array.from({ length: 8 }, (_, idx) => {
      const pct = idx * 5;
      return {
        cpcPct: pct,
        cargaTermica: Math.round(100 + pct * 1.2),
        limiteProjeto: 130,
      };
    });

    return {
      blendedApi: Number(blendedApi.toFixed(1)),
      blendedSulfur: Number(blendedSulfur.toFixed(2)),
      vacuumResidue: Number(vacuumResidue.toFixed(1)),
      furnaceLoadPct,
      status,
      curve,
    };
  }, [cpcShare]);

  const jumpToMap = (targetScenario: TitrScenarioId, targetCamera: CameraPresetId, nodeId?: string) => {
    setScenario(targetScenario);
    setCameraPreset(targetCamera);
    setFocusNodeId(nodeId || null);
    mapAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-8">
      {/* Cabeçalho do Estudo + Seletor de Cenários */}
      <section ref={mapAnchorRef} className="space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs text-slate-500">
                Estudo Estratégico · {TITR_REFERENCE_META.author} ({TITR_REFERENCE_META.date}) · DOI{' '}
                <a
                  href={TITR_REFERENCE_META.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-sky-800 hover:underline inline-flex items-center gap-0.5"
                >
                  {TITR_REFERENCE_META.doi}
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Corredor Médio (TITR) e Brasil: Convergência Energética (2026–2035)
              </h1>
              {(onInspectLiveCrudeInObservatory || onOpenRelatedStudy) && (
                <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
                  {onInspectLiveCrudeInObservatory && (
                    <button
                      type="button"
                      onClick={onInspectLiveCrudeInObservatory}
                      className="inline-flex items-center gap-1 text-xs font-medium text-sky-800 hover:underline"
                    >
                      Consultar importações reais de petróleo bruto (2709.00.10) no Observatório
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {onOpenRelatedStudy && (
                    <button
                      type="button"
                      onClick={() => onOpenRelatedStudy('fuels_refining_roadmap')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-sky-900 hover:underline"
                    >
                      Estudo complementar publicado: Combustíveis &amp; Refino (2026–2035)
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-md">
              {SCENARIO_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setScenario(opt.id);
                    setFocusNodeId(null);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    scenario === opt.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Mapa Geoespacial Responsivo (Leaflet local carregado sob demanda) */}
        <Suspense
          fallback={
            <div className="h-[clamp(460px,calc(100vh-225px),650px)] w-full rounded-lg border border-slate-200 bg-slate-100 flex items-center justify-center text-xs text-slate-500">
              Carregando mapa geoespacial local (IBGE/Natural Earth · Leaflet)...
            </div>
          }
        >
          <CorridorMap
            mode="titr"
            scenario={scenario}
            cameraPreset={cameraPreset}
            focusNodeId={focusNodeId}
            onCameraPresetChange={(preset) => {
              setCameraPreset(preset);
              setFocusNodeId(null);
            }}
          />
        </Suspense>
      </section>

      {/* KPIs Fundamentais do Estudo */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-500">Crescimento TITR (2024)</span>
            <span
              className={`px-1.5 py-0.5 text-[9px] font-mono font-semibold border rounded ${PROVENANCE_STAMP_META['ESTIMATIVA DOCUMENTADA'].toneClass}`}
            >
              ESTIMATIVA DOCUMENTADA
            </span>
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">+62%</div>
          <div className="text-xs text-slate-500">4,5 Mt/ano · Meta 14 dias até 2035</div>
          <a
            href={TITR_REFERENCE_META.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 text-[10px] text-sky-800 hover:underline"
          >
            Caderno TITR/KEBCO · Zenodo ({TITR_REFERENCE_META.date})
            <ExternalLink className="w-2.5 h-2.5" />
          </a>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-500">Diferencial KEBCO</span>
            <span
              className={`px-1.5 py-0.5 text-[9px] font-mono font-semibold border rounded ${PROVENANCE_STAMP_META['ESTIMATIVA DOCUMENTADA'].toneClass}`}
            >
              ESTIMATIVA DOCUMENTADA
            </span>
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-sky-900">
            -US$ 3,00/bbl
          </div>
          <div className="text-xs text-slate-500">Unid.: US$/bbl vs. Brent · Corte: 2025</div>
          <a
            href={TITR_REFERENCE_META.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 text-[10px] text-sky-800 hover:underline"
          >
            Caderno TITR/KEBCO · Zenodo ({TITR_REFERENCE_META.date})
            <ExternalLink className="w-2.5 h-2.5" />
          </a>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-500">Capacidade BTC vs. CPC</span>
            <span
              className={`px-1.5 py-0.5 text-[9px] font-mono font-semibold border rounded ${PROVENANCE_STAMP_META['ESTIMATIVA DOCUMENTADA'].toneClass}`}
            >
              ESTIMATIVA DOCUMENTADA
            </span>
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            1,0 vs. 1,2 Mbpd
          </div>
          <div className="text-xs text-slate-500">Unid.: Mbpd · Corte: 2025</div>
          <a
            href={TITR_REFERENCE_META.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 text-[10px] text-sky-800 hover:underline"
          >
            Caderno TITR/KEBCO · Zenodo ({TITR_REFERENCE_META.date})
            <ExternalLink className="w-2.5 h-2.5" />
          </a>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-500">Fertilizantes Arco Norte</span>
            <span
              className={`px-1.5 py-0.5 text-[9px] font-mono font-semibold border rounded ${PROVENANCE_STAMP_META['ESTIMATIVA DOCUMENTADA'].toneClass}`}
            >
              ESTIMATIVA DOCUMENTADA
            </span>
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-800">
            8,27 Mt
          </div>
          <div className="text-xs text-slate-500">Unid.: Mt (de 45,5 Mt no BR) · Corte: 2025</div>
          <a
            href={TITR_REFERENCE_META.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 text-[10px] text-sky-800 hover:underline"
          >
            Caderno TITR/KEBCO · Zenodo ({TITR_REFERENCE_META.date})
            <ExternalLink className="w-2.5 h-2.5" />
          </a>
        </div>
      </section>

      {/* Tabela 1 (Assays) + Simulador Interativo de Carga Térmica */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-200 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Tabela 1 — Assays Físico-Químicos e Impacto no Refino
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Comparativo direto entre Urals (referência URAL20190719), KEBCO (2025) e alternativas não-KEBCO · Corte: 2019–2025.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span
                className={`px-1.5 py-0.5 text-[10px] font-mono font-semibold border rounded ${PROVENANCE_STAMP_META['ESTIMATIVA DOCUMENTADA'].toneClass}`}
              >
                ESTIMATIVA DOCUMENTADA
              </span>
              <a
                href={TITR_REFERENCE_META.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 text-[11px] text-sky-800 hover:underline"
              >
                Fonte (Zenodo)
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-medium">
                  <th className="py-2.5 px-3">Propriedade</th>
                  <th className="py-2.5 px-3 text-right">Urals (2019)</th>
                  <th className="py-2.5 px-3 text-right text-sky-900">KEBCO (2025)</th>
                  <th className="py-2.5 px-3 text-right">CPC Blend</th>
                  <th className="py-2.5 px-3 text-right">Kirkuk Médio</th>
                  <th className="py-2.5 px-3">Impacto no Refino</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ASSAY_TABLE.map((row) => (
                  <tr key={row.property} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-medium text-slate-900 whitespace-nowrap">
                      {row.property}{' '}
                      <span className="text-slate-400 font-mono text-[11px]">({row.unit})</span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {row.urals2019}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-sky-900 bg-sky-50/40">
                      {row.kebco2025}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-red-700">
                      {row.cpcBlend}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-amber-800">
                      {row.kirkukMedium}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 leading-snug">{row.refiningImpact}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Simulador Interativo de Carga Térmica CPC Blend */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold text-slate-900 flex items-center gap-1.5">
                    <SlidersHorizontal className="w-4 h-4 text-slate-700" />
                    Simulador Ilustrativo de Carga Térmica (Mistura CPC Blend)
                  </h2>
                  <span
                    className={`px-1.5 py-0.5 text-[9px] font-mono font-semibold border rounded ${PROVENANCE_STAMP_META['ESTIMATIVA DOCUMENTADA'].toneClass}`}
                  >
                    ESTIMATIVA DOCUMENTADA
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Modelo didático-ilustrativo do{' '}
                  <a
                    href={TITR_REFERENCE_META.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sky-800 hover:underline"
                  >
                    Caderno TITR/KEBCO (Fev/2026)
                  </a>{' '}
                  sobre o efeito de frações ultraleves (CPC 44 °API) frente à dieta de referência KEBCO (30,5 °API). Não substitui simulação de processo nem define limites operacionais universais entre refinarias.
                </p>
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="cpc-slider" className="font-medium text-slate-800">
                  Proporção ilustrativa de CPC Blend na dieta
                </label>
                <span className="font-mono tabular-nums font-bold text-sm text-slate-900">
                  {cpcShare}% CPC / {100 - cpcShare}% KEBCO
                </span>
              </div>
              <input
                id="cpc-slider"
                type="range"
                min={0}
                max={35}
                step={1}
                value={cpcShare}
                onChange={(e) => setCpcShare(Number(e.target.value))}
                className="w-full accent-sky-800 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-500">
                <span>0% (Base)</span>
                <span>15% (Atenção)</span>
                <span className="text-red-700 font-semibold">25% (Ref. TITR/KEBCO)</span>
                <span>35%</span>
              </div>
            </div>

            {/* Estado Ilustrativo Calculado */}
            <div
              className={`p-3.5 rounded-md border text-xs flex items-start gap-2.5 ${
                thermalSim.status === 'critical'
                  ? 'bg-red-50 border-red-200 text-red-900'
                  : thermalSim.status === 'warning'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              {thermalSim.status === 'critical' ? (
                <Flame className="w-4 h-4 shrink-0 mt-0.5 text-red-700" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5">
                <div className="font-semibold">
                  {thermalSim.status === 'critical'
                    ? `Faixa Crítica Ilustrativa — Índice térmico estimado em ${thermalSim.furnaceLoadPct}%`
                    : thermalSim.status === 'warning'
                      ? `Zona de Atenção Ilustrativa — Índice térmico elevado (${thermalSim.furnaceLoadPct}%)`
                      : `Faixa Nominal Ilustrativa — Índice térmico estável (${thermalSim.furnaceLoadPct}%)`}
                </div>
                <p className="leading-relaxed">
                  {thermalSim.status === 'critical'
                    ? 'No cenário de referência do caderno TITR/KEBCO, misturas ≥ 25% de CPC Blend (44 °API) elevam substancialmente a carga de leves nos fornos atmosféricos. Limites reais dependem do projeto específico de cada unidade.'
                    : thermalSim.status === 'warning'
                      ? 'Aumento de frações leves tende a pressionar o topo da torre atmosférica e reduzir carga para unidades de conversão profunda (valores ilustrativos).'
                      : 'Perfil térmico equilibrado no cenário-base do caderno TITR/KEBCO. Consulte engenharia de processo para limites específicos de cada refinaria.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 font-mono tabular-nums text-xs">
              <div className="p-2.5 border border-slate-200 rounded bg-white">
                <div className="text-[11px] font-sans text-slate-500">API Resultante</div>
                <div className="text-sm font-bold text-slate-900 mt-0.5">{thermalSim.blendedApi}°</div>
              </div>
              <div className="p-2.5 border border-slate-200 rounded bg-white">
                <div className="text-[11px] font-sans text-slate-500">Enxofre Total</div>
                <div className="text-sm font-bold text-slate-900 mt-0.5">
                  {thermalSim.blendedSulfur}%
                </div>
              </div>
              <div className="p-2.5 border border-slate-200 rounded bg-white">
                <div className="text-[11px] font-sans text-slate-500">Res. Vácuo</div>
                <div className="text-sm font-bold text-slate-900 mt-0.5">
                  {thermalSim.vacuumResidue}%
                </div>
              </div>
            </div>
          </div>

          <div className="h-44 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={thermalSim.curve} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="cpcPct" unit="%" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis domain={[95, 145]} unit="%" tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip
                  formatter={(v: unknown) => [`${v}% da capacidade`, 'Carga nos Fornos']}
                  labelFormatter={(l) => `Mistura CPC: ${l}%`}
                />
                <ReferenceLine
                  y={130}
                  stroke="#b91c1c"
                  strokeDasharray="4 4"
                  label={{ value: 'Limiar 130%', position: 'insideTopLeft', fontSize: 10, fill: '#b91c1c' }}
                />
                <ReferenceLine x={cpcShare} stroke="#0369a1" strokeWidth={2} />
                <Line
                  type="monotone"
                  dataKey="cargaTermica"
                  stroke="#0f172a"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* 4 Alternativas Não-KEBCO com botão Ver rota no mapa */}
      <section className="space-y-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Síntese das 4 Alternativas Não-KEBCO
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Avaliação técnica, logística e geopolítica caso o Brasil recorra a graus alternativos fora do eixo KEBCO/BTC.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {NON_KEBCO_ALTERNATIVES.map((alt) => {
            const altStamp = PROVENANCE_STAMP_META[alt.provenanceStamp || 'ESTIMATIVA DOCUMENTADA'];
            return (
              <article
                key={alt.id}
                className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className={`px-1.5 py-0.5 text-[9px] font-mono font-semibold border rounded ${altStamp.toneClass}`}
                    >
                      {altStamp.label}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      Corte: {alt.cutoffDate || '2025'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 flex items-center justify-between gap-2">
                    <span>Risco: {alt.riskLevel}</span>
                    <span
                      className={`font-mono font-medium ${
                        alt.riskLevel === 'Crítico'
                          ? 'text-red-700'
                          : alt.riskLevel === 'Alto'
                            ? 'text-amber-800'
                            : alt.riskLevel === 'Médio'
                              ? 'text-sky-800'
                              : 'text-emerald-800'
                      }`}
                    >
                      {alt.keyMetric}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 leading-snug">{alt.title}</h3>
                  <div className="text-[11px] font-mono text-slate-500">{alt.routeLabel}</div>
                  <p className="text-xs text-slate-600 leading-relaxed">{alt.summary}</p>
                  <a
                    href={alt.sourceUrl || TITR_REFERENCE_META.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-[10px] text-sky-800 hover:underline"
                  >
                    Fonte: {alt.sourceName || 'Caderno TITR/KEBCO (Zenodo)'}
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-800">{alt.verdict}</span>
                  <button
                    type="button"
                    onClick={() => jumpToMap(alt.targetScenario, alt.targetCamera)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-sky-900 bg-sky-50 border border-sky-200 rounded hover:bg-sky-100 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    Ver rota no mapa
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Tabela 2 — Matriz Logística (Rotas e Dutos) */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Tabela 2 — Matriz Logística de Dutos, Travessias e Corredores Multimodais
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Clique em qualquer corredor para destacá-lo no mapa geoespacial.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-medium">
                <th className="py-2.5 px-4">Corredor / Infraestrutura</th>
                <th className="py-2.5 px-4">Tipo / Traço</th>
                <th className="py-2.5 px-4">Capacidade / Extensão</th>
                <th className="py-2.5 px-4">Risco</th>
                <th className="py-2.5 px-4">Papel Estratégico</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {TITR_ROUTES.map((route) => {
                const routeStamp =
                  PROVENANCE_STAMP_META[route.provenanceStamp || 'ESTIMATIVA DOCUMENTADA'];
                return (
                  <tr
                    key={route.id}
                    onClick={() =>
                      jumpToMap(
                        route.scenarios.find((s) => s !== 'all') || 'all',
                        route.id.includes('atlantic') || route.id.includes('fertilizers')
                          ? 'transcontinental'
                          : 'middle_corridor',
                      )
                    }
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-4 font-medium text-slate-900">
                      <div>{route.name}</div>
                      <span
                        className={`inline-block mt-1 px-1.5 py-0.5 text-[9px] font-mono font-semibold border rounded ${routeStamp.toneClass}`}
                      >
                        {routeStamp.label}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                      {route.layer === 'pipelines'
                        ? 'Oleoduto'
                        : route.layer === 'multimodal'
                          ? 'Ferroviário / Terrestre'
                          : 'Marítimo (rota esquemática)'}{' '}
                      · {route.style === 'solid' ? 'Sólida' : 'Tracejada'}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-800">
                      <div>{route.capacityOrLength}</div>
                      <div className="text-[10px] text-slate-400">
                        Corte: {route.cutoffDate || '2025'}
                      </div>
                    </td>
                    <td className="py-2.5 px-4 font-medium">
                      <span
                        className={
                          route.risk === 'Crítico'
                            ? 'text-red-700'
                            : route.risk === 'Alto'
                              ? 'text-amber-800'
                              : route.risk === 'Médio'
                                ? 'text-sky-800'
                                : 'text-emerald-800'
                        }
                      >
                        {route.risk}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 space-y-1">
                      <div>{route.summary}</div>
                      <a
                        href={route.sourceUrl || TITR_REFERENCE_META.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-0.5 text-[10px] text-sky-800 hover:underline"
                      >
                        {route.sourceName || 'Caderno TITR/KEBCO · Zenodo'}
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Tabela 3 — Refinarias Brasileiras + Painel de Fertilizantes / Arco Norte */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Tabela 3 — Recorte Selecionado de 4 Refinarias Brasileiras &amp; Compatibilidade
                KEBCO
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Recorte selecionado (RNEST, REPLAN, REDUC e RPBC — não representa o parque nacional
                completo). Proximidade portuário-dutoviária não comprova alocação física por URF.
              </p>
            </div>
            <a
              href={ECOSYSTEM_DEEP_LINKS.malhaMaterials}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-800 hover:underline whitespace-nowrap shrink-0"
            >
              Ver dutos na Malha Energética
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-medium">
                  <th className="py-2.5 px-3">Refinaria (Recorte)</th>
                  <th className="py-2.5 px-3">Porto / Corredor</th>
                  <th className="py-2.5 px-3 text-right">Instalada vs. Projetada 2030</th>
                  <th className="py-2.5 px-3">Compatibilidade</th>
                  <th className="py-2.5 px-3">Papel Técnico &amp; Fonte</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {BRAZIL_REFINERIES.map((ref) => {
                  const refStamp =
                    PROVENANCE_STAMP_META[ref.provenanceStamp || 'ESTIMATIVA DOCUMENTADA'];
                  return (
                    <tr
                      key={ref.id}
                      onClick={() => jumpToMap('kebco_preferred', 'brazil_refining', ref.nodeId)}
                      className="hover:bg-slate-50 cursor-pointer"
                    >
                      <td className="py-2.5 px-3 font-medium text-slate-900">
                        {ref.name}
                        <div className="text-[11px] text-slate-500">{ref.region}</div>
                        <span
                          className={`inline-block mt-1 px-1.5 py-0.5 text-[9px] font-mono font-semibold border rounded ${refStamp.toneClass}`}
                        >
                          {refStamp.label}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">{ref.portLink}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-slate-900 space-y-0.5">
                        <div className="text-[10px] text-amber-900">
                          Instalada: {ref.installedCapacityBpd ? `${ref.installedCapacityBpd.toLocaleString('pt-BR')} bpd` : 'Não confirmado'}
                        </div>
                        <div className="font-mono font-semibold">
                          Proj. 2030: {ref.capacity2030}
                        </div>
                        <div className="text-[10px] font-normal text-slate-400">
                          Corte: {ref.cutoffDate || 'Não confirmado'}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-semibold">
                        <span
                          className={
                            ref.compatibility === 'Ideal'
                              ? 'text-emerald-800'
                              : ref.compatibility === 'Alta'
                                ? 'text-sky-800'
                                : ref.compatibility === 'Média'
                                  ? 'text-amber-800'
                                  : 'text-slate-600'
                          }
                        >
                          {ref.compatibility}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 space-y-1">
                        <div>{ref.technicalRole}</div>
                        <a
                          href={ref.sourceUrl || 'https://www.gov.br/anp/pt-br/centrais-de-conteudo/dados-abertos'}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-0.5 text-[10px] text-sky-800 hover:underline"
                        >
                          {ref.sourceName || 'ANP / Caderno TITR/KEBCO'}
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Painel de Fertilizantes e Arco Norte */}
        <div className="xl:col-span-4 bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-emerald-800 font-medium">
                Fluxo Espelhado · Segurança Alimentar
              </div>
              <span
                className={`px-1.5 py-0.5 text-[9px] font-mono font-semibold border rounded ${PROVENANCE_STAMP_META['ESTIMATIVA DOCUMENTADA'].toneClass}`}
              >
                ESTIMATIVA DOCUMENTADA
              </span>
            </div>
            <h3 className="text-base font-semibold text-slate-900">
              Fertilizantes da Ásia Central → Arco Norte (Itaqui / Vila do Conde)
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Potássio e ureia originados no Cazaquistão e Uzbequistão seguem pelo eixo multimodal ferroviário TITR até Poti e Batumi (Geórgia), cruzando o Atlântico para o Arco Norte brasileiro.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-1 font-mono tabular-nums">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                <div className="text-[11px] font-sans text-slate-500">Arco Norte (2025)</div>
                <div className="text-lg font-bold text-emerald-800">8,27 Mt</div>
                <div className="text-[11px] font-sans text-slate-500">Unid.: Mt (45,5 Mt BR)</div>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                <div className="text-[11px] font-sans text-slate-500">Exposição Báltico</div>
                <div className="text-lg font-bold text-amber-800">32,2%</div>
                <div className="text-[11px] font-sans text-slate-500">Unid.: % · Corte 2025</div>
              </div>
            </div>
            <a
              href={TITR_REFERENCE_META.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] text-sky-800 hover:underline"
            >
              Fonte: Caderno TITR/KEBCO · Zenodo ({TITR_REFERENCE_META.date})
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <button
            type="button"
            onClick={() => jumpToMap('kebco_preferred', 'brazil_refining', 'arconorte_itaqui')}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100 transition-colors"
          >
            Localizar Arco Norte no mapa
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Cenários Prospectivos 2026–2035 & Gargalos Estruturais */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">
            Cenários Prospectivos (2026–2035)
          </h2>
          <div className="space-y-3">
            {SCENARIOS_2035.map((sc) => {
              const scStamp = PROVENANCE_STAMP_META[sc.provenanceStamp || 'HIPÓTESE A VERIFICAR'];
              return (
                <div key={sc.id} className="bg-white border border-slate-200 rounded-lg p-4 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-1.5 py-0.5 text-[9px] font-mono font-semibold border rounded ${scStamp.toneClass}`}
                      >
                        {scStamp.label}
                      </span>
                      <span className="font-medium text-sky-900">{sc.probability}</span>
                    </div>
                    <span className="font-mono">{sc.horizon}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900">{sc.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{sc.summary}</p>
                  <div className="text-[11px] text-slate-500 pt-1 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      Gatilho-chave:{' '}
                      <span className="text-slate-800 font-medium">{sc.keyTrigger}</span>
                    </span>
                    <a
                      href={sc.sourceUrl || TITR_REFERENCE_META.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-sky-800 hover:underline shrink-0"
                    >
                      {sc.sourceName || 'Caderno TITR/KEBCO · Zenodo'} ({sc.cutoffDate || '2026-02'})
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-3">
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-red-700" />
            Gargalos Estruturais &amp; Riscos Geopolíticos
          </h2>
          <div className="space-y-3">
            {BOTTLENECKS_LIST.map((item) => {
              const itemStamp =
                PROVENANCE_STAMP_META[item.provenanceStamp || 'ESTIMATIVA DOCUMENTADA'];
              return (
                <div
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-lg p-4 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-1.5 py-0.5 text-[9px] font-mono font-semibold border rounded ${itemStamp.toneClass}`}
                      >
                        {itemStamp.label}
                      </span>
                      <span
                        className={`font-semibold ${
                          item.severity === 'Crítico'
                            ? 'text-red-700'
                            : item.severity === 'Alto'
                              ? 'text-amber-800'
                              : 'text-sky-800'
                        }`}
                      >
                        Severidade: {item.severity}
                      </span>
                    </div>
                    <span className="font-mono text-slate-600">{item.metric}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
                  <a
                    href={item.sourceUrl || TITR_REFERENCE_META.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-[10px] text-sky-800 hover:underline"
                  >
                    {item.sourceName || 'Caderno TITR/KEBCO · Zenodo'} · Corte: {item.cutoffDate || '2025'}
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Articulação entre os Estudos do Observatório */}
      {onOpenRelatedStudy && (
        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-mono text-slate-500">
                Articulação entre os Cadernos de Inteligência Estratégica
              </div>
              <h2 className="text-sm font-semibold text-slate-900">
                Continuar a leitura nos demais estudos do Observatório
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <a
                href={STUDY_03_METADATA.doiUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[11px] text-sky-900 hover:underline"
              >
                Corredor Asiático · DOI {STUDY_03_METADATA.doi}
                <ExternalLink className="w-3 h-3" />
              </a>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <a
                href={STUDY_02_METADATA.doiUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[11px] text-sky-900 hover:underline"
              >
                Atlântico Sul · DOI {STUDY_02_METADATA.doi}
                <ExternalLink className="w-3 h-3" />
              </a>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <a
                href={STUDY_04_METADATA.doiUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[11px] text-sky-900 hover:underline"
              >
                Combustíveis &amp; Refino · DOI {STUDY_04_METADATA.doi}
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <button
              type="button"
              onClick={() => onOpenRelatedStudy('asia_lng_roadmap')}
              className="text-left p-3.5 rounded-md border border-sky-200 bg-sky-50/50 hover:bg-sky-50 transition-colors space-y-1"
            >
              <div className="font-mono text-[11px] text-sky-800 font-semibold">
                Publicado · {STUDY_03_METADATA.publicationLabel} · {STUDY_03_METADATA.version}
              </div>
              <div className="font-semibold text-slate-900">
                Corredor Asiático &amp; Dinâmica Internacional de GNL (2026–2035)
              </div>
              <p className="text-slate-600 leading-snug">
                63,12% do bruto exportado pelo Brasil para a Ásia em Jan–Nov/2026, 27 parceiros
                asiáticos e dinâmica global de GNL.
              </p>
            </button>
            <button
              type="button"
              onClick={() => onOpenRelatedStudy('atlantic_waf_roadmap')}
              className="text-left p-3.5 rounded-md border border-sky-200 bg-sky-50/50 hover:bg-sky-50 transition-colors space-y-1"
            >
              <div className="font-mono text-[11px] text-sky-800 font-semibold">
                Publicado · {STUDY_02_METADATA.publicationLabel} · {STUDY_02_METADATA.version}
              </div>
              <div className="font-semibold text-slate-900">
                Atlântico Sul &amp; África Ocidental — Petróleo Bruto, GNL e Fronteira Namíbia
              </div>
              <p className="text-slate-600 leading-snug">
                34,229 Mt de bruto (9 origens) e 4,834 Mt de GNL (4 origens) entre 2015 e 2026,
                matriz de evidências e fronteira exploratória da Namíbia.
              </p>
            </button>
            <button
              type="button"
              onClick={() => onOpenRelatedStudy('fuels_refining_roadmap')}
              className="text-left p-3.5 rounded-md border border-sky-200 bg-sky-50/50 hover:bg-sky-50 transition-colors space-y-1"
            >
              <div className="font-mono text-[11px] text-sky-800 font-semibold">
                Publicado · {STUDY_04_METADATA.publicationLabel} · v1
              </div>
              <div className="font-semibold text-slate-900">
                Brasil e os Fluxos Internacionais de Combustíveis (2026–2035)
              </div>
              <p className="text-slate-600 leading-snug">
                Refino nacional, diesel, QAV, concentração de origens e segurança de suprimentos —
                dialoga diretamente com o caderno Corredor Médio (TITR/KEBCO).
              </p>
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
