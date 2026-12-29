import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Compass,
  Database,
  ExternalLink,
  Filter,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import { GLOBAL_REGIONS } from '../data/globalCorridors';
import {
  ENERGY_FAMILIES,
  ENERGY_PRODUCTS,
  NOT_CONFIRMED_LABEL,
  PROVENANCE_STAMP_META,
  resolveQueryableProducts,
} from '../data/ncmCatalog';
import { STUDIES_REGISTRY } from '../data/studiesRegistry';
import {
  ANALYTICS_DATA_STATE_META,
  buildCorridorLiveSnapshots,
  buildProductFamilySubtotals,
  buildTriAxisCrossAnalysis,
  countCatalogCorridorsForStudy,
  type AnalyticsDataState,
  type LiveQueryContextMeta,
} from '../lib/crossStudyAnalytics';
import type { MarketQuestionPreset } from '../lib/marketInsights';
import type { StudySlotId } from '../lib/urlState';
import type {
  CorridorRegionId,
  EnergyProductId,
  TradeFlowRecord,
} from '../types/observatory';

interface IntegratedIntelligencePanelProps {
  activeFlows: TradeFlowRecord[];
  liveQueryContext: LiveQueryContextMeta;
  queriedPeriodLabel: string;
  activeRegionFilter: CorridorRegionId | 'all';
  onOpenObservatoryPreset: (preset: MarketQuestionPreset) => void;
  onExploreRegionInCorridors: (regionId: CorridorRegionId) => void;
  onOpenStudy: (studyId: StudySlotId) => void;
}

const QUERYABLE_PRODUCT_OPTIONS: EnergyProductId[] = [
  'crude_oil',
  'lng',
  'natural_gas',
  'diesel',
  'jet_fuel',
  'gasoline',
  'lpg',
  'fuel_oil',
];

function formatTonsOrUnconfirmed(val: number | null): string {
  if (val === null) return NOT_CONFIRMED_LABEL;
  return `${val.toLocaleString('pt-BR')} t`;
}

function formatFobOrUnconfirmed(val: number | null): string {
  if (val === null) return NOT_CONFIRMED_LABEL;
  if (val >= 1_000_000_000) return `US$ ${(val / 1_000_000_000).toFixed(2)} bi`;
  if (val >= 1_000_000) return `US$ ${(val / 1_000_000).toFixed(1)} mi`;
  return `US$ ${val.toLocaleString('pt-BR')}`;
}

function formatDateTimePt(iso: string | null): string {
  if (!iso) return NOT_CONFIRMED_LABEL;
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return iso;
  return new Date(parsed).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

function describeExecutedQuery(ctx: LiveQueryContextMeta): string {
  const q = ctx.executedQuery;
  if (!q) return 'Nenhuma consulta Comex Stat concluída nesta sessão';
  const dirLabel =
    q.mode === 'comparative' ? 'Comparativo (IMP × EXP)' : q.mode === 'export' ? 'Exportação' : 'Importação';
  const famLabel =
    q.family === 'all' ? 'Todas as famílias (sem bunker)' : ENERGY_FAMILIES[q.family].shortName;
  const covered = resolveQueryableProducts(q.family, q.selectedProducts);
  const productsText =
    covered.length <= 3
      ? covered.map((id) => ENERGY_PRODUCTS[id].shortName).join(', ')
      : `${covered.length} produtos (${ENERGY_PRODUCTS[covered[0]].shortName}, ${ENERGY_PRODUCTS[covered[1]].shortName}...)`;
  return `${dirLabel} · ${famLabel} · ${productsText} · ${q.from} a ${q.to}${q.monthDetail ? ' (mensal)' : ' (acumulado)'}`;
}

const StateBadge: React.FC<{ state: AnalyticsDataState; compact?: boolean }> = ({
  state,
  compact = false,
}) => {
  const meta = ANALYTICS_DATA_STATE_META[state];
  return (
    <span
      className={`inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono rounded border ${meta.toneClass}`}
      title={meta.label}
    >
      {compact ? meta.shortLabel : meta.label}
    </span>
  );
};

export const IntegratedIntelligencePanel: React.FC<IntegratedIntelligencePanelProps> = ({
  activeFlows,
  liveQueryContext,
  queriedPeriodLabel,
  activeRegionFilter,
  onOpenObservatoryPreset,
  onExploreRegionInCorridors,
  onOpenStudy,
}) => {
  const [productFilter, setProductFilter] = useState<EnergyProductId | 'all'>('all');
  const [regionFilter, setRegionFilter] = useState<CorridorRegionId | 'all'>(activeRegionFilter);
  const [countryQuery, setCountryQuery] = useState('');

  const sharedFilter = useMemo(
    () => ({
      productId: productFilter,
      regionId: regionFilter,
      countryQuery,
    }),
    [productFilter, regionFilter, countryQuery],
  );

  const productFamilySubtotals = useMemo(
    () => buildProductFamilySubtotals(activeFlows, sharedFilter, liveQueryContext),
    [activeFlows, sharedFilter, liveQueryContext],
  );

  const corridorSnapshots = useMemo(
    () => buildCorridorLiveSnapshots(activeFlows, sharedFilter, liveQueryContext),
    [activeFlows, sharedFilter, liveQueryContext],
  );

  const triAxis = useMemo(
    () => buildTriAxisCrossAnalysis(activeFlows, queriedPeriodLabel, liveQueryContext),
    [activeFlows, queriedPeriodLabel, liveQueryContext],
  );

  const comparativeCrudePreset: MarketQuestionPreset = {
    id: 'tri_axis_crude_comparative',
    label: 'Petróleo Bruto Comparativo (IMP × EXP)',
    question:
      'Como se comparam as importações brasileiras da África Atlântica e as exportações brasileiras de petróleo bruto para mercados asiáticos?',
    mode: 'comparative',
    family: 'crude',
    products: ['crude_oil'],
    from: '2025-01',
    to: '2025-12',
    monthDetail: false,
    includePreviousPeriod: false,
  };

  const applySharedFilterToObservatory = () => {
    const product = productFilter === 'all' ? undefined : productFilter;
    const spec = product ? ENERGY_PRODUCTS[product] : undefined;
    const trimmedCountry = countryQuery.trim();
    onOpenObservatoryPreset({
      id: 'shared_cross_study_query',
      label: 'Recorte da Base Analítica Compartilhada',
      question: 'Consulta sincronizada a partir da base analítica entre estudos.',
      mode: 'comparative',
      family: spec ? spec.familyId : 'all',
      products: product ? [product] : [],
      from: '2025-01',
      to: '2025-12',
      monthDetail: false,
      includePreviousPeriod: false,
      region: regionFilter === 'all' ? undefined : regionFilter,
      country: trimmedCountry || undefined,
    });
  };

  const { brazilAtlanticAfricaImports, selectedBrazilianRefineries, brazilExportsToAsia } = triAxis;

  return (
    <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="space-y-1 max-w-3xl">
          <div className="text-xs font-mono text-sky-900 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" />
            <span>Base Analítica Compartilhada · Interoperabilidade entre Cadernos</span>
          </div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Cruzamento Bilateral: Importações da África Atlântica, Refino Brasileiro (Recorte) e
            Exportações para Mercados Asiáticos
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Cruza as séries verificáveis dos estudos publicados com a consulta oficial do Comex
            Stat sem misturar produtos distintos, sem substituir Comex por planilhas enviadas e sem
            converter ausência de dados em zero confirmado.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenObservatoryPreset(comparativeCrudePreset)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-sky-800 text-white rounded-md hover:bg-sky-900 transition-colors shrink-0 self-start"
        >
          <BarChart3 className="w-3.5 h-3.5" />
          Carregar Bruto Comparativo (IMP × EXP)
        </button>
      </div>

      {/* Faixa explícita de Proveniência, Cobertura e Estado da Consulta Efetivamente Realizada */}
      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md space-y-2 text-[11px]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-semibold text-slate-900">
            <Database className="w-3.5 h-3.5 text-sky-800" />
            <span>Origem &amp; Estado da Consulta Ativa:</span>
            <span className="font-normal text-slate-700">{liveQueryContext.sourceName}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
            {liveQueryContext.fetchedAt && (
              <span className="text-slate-600">
                Extração: {formatDateTimePt(liveQueryContext.fetchedAt)}
              </span>
            )}
            {liveQueryContext.snapshotHash && (
              <span className="text-slate-500">
                SHA-256: {liveQueryContext.snapshotHash.slice(0, 10)}
              </span>
            )}
            {liveQueryContext.sourceUrl && (
              <a
                href={liveQueryContext.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 text-sky-900 hover:underline"
              >
                Comex Stat
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            )}
          </div>
        </div>

        <div className="text-slate-700 leading-relaxed">
          <strong className="text-slate-800">Consulta efetivamente realizada:</strong>{' '}
          <span className="font-mono text-[10.5px] text-slate-800">
            {describeExecutedQuery(liveQueryContext)}
          </span>
        </div>

        {liveQueryContext.isSnapshotFallback && (
          <div className="p-2.5 bg-amber-50 border border-amber-300 rounded text-amber-950 flex items-start gap-2">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <strong>
                {liveQueryContext.isStaleSnapshot
                  ? 'Snapshot local antigo (>24h) — NÃO representa consulta atual:'
                  : 'Snapshot local de consulta anterior — NÃO representa consulta ao vivo:'}
              </strong>{' '}
              salvo em {formatDateTimePt(liveQueryContext.snapshotSavedAt)}. A API do Comex Stat
              esteve indisponível na tentativa mais recente; os números abaixo refletem exclusivamente
              o snapshot datado.
            </div>
          </div>
        )}

        {liveQueryContext.requestState === 'source_error' && (
          <div className="p-2.5 bg-red-50 border border-red-200 rounded text-red-900 flex items-start gap-2">
            <AlertTriangle className="w-3.5 h-3.5 text-red-700 shrink-0 mt-0.5" />
            <div>
              <strong>Erro ou indisponibilidade da fonte primária:</strong>{' '}
              {liveQueryContext.errorMessage ||
                'Não foi possível consultar o Comex Stat. Nenhum dado de outro período ou planilha enviada foi exibido em substituição.'}
            </div>
          </div>
        )}

        {liveQueryContext.uploadedDatasetLabel && (liveQueryContext.uploadedRowCount || 0) > 0 && (
          <div className="p-2 bg-white border border-slate-200 rounded text-slate-600">
            <strong className="text-slate-800">Planilha enviada carregada separadamente:</strong>{' '}
            {liveQueryContext.uploadedDatasetLabel} ({liveQueryContext.uploadedRowCount} registros
            não aditivos excluídos). Mantida isolada na aba Observatório — nunca substitui
            silenciosamente o Comex Stat nos cruzamentos abaixo.
          </div>
        )}
      </div>

      {/* Eixo Triplo com Escopo Bilateral Explícito e Recorte Selecionado de Refinarias */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
        {/* Eixo 1: Importações brasileiras de petróleo e GNL da África Atlântica */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-2.5 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <span className="font-semibold text-slate-900 leading-snug">
                {brazilAtlanticAfricaImports.axisTitle}
              </span>
              <span
                className={`px-1.5 py-0.5 text-[10px] font-mono rounded border shrink-0 ${PROVENANCE_STAMP_META[brazilAtlanticAfricaImports.stamp].toneClass}`}
              >
                {brazilAtlanticAfricaImports.stamp}
              </span>
            </div>

            <p className="text-[11px] text-slate-500 leading-snug">
              {brazilAtlanticAfricaImports.bilateralScopeNote}
            </p>

            <div className="grid grid-cols-2 gap-2 font-mono">
              <div className="p-2 bg-white border border-slate-200 rounded">
                <div className="font-sans text-[10px] text-slate-500">
                  Série verificada · Bruto (2709.00.10)
                </div>
                <div className="text-sm font-bold text-slate-900">
                  {(brazilAtlanticAfricaImports.historicalCrudeImportTons / 1_000_000).toFixed(3)} Mt
                </div>
                <div className="font-sans text-[10px] text-slate-500">
                  {brazilAtlanticAfricaImports.historicalCrudeOrigins} origens ·{' '}
                  {brazilAtlanticAfricaImports.historicalPeriodLabel}
                </div>
              </div>
              <div className="p-2 bg-white border border-slate-200 rounded">
                <div className="font-sans text-[10px] text-slate-500">
                  Série verificada · GNL (2711.11.00)
                </div>
                <div className="text-sm font-bold text-slate-900">
                  {(brazilAtlanticAfricaImports.historicalLngImportTons / 1_000_000).toFixed(3)} Mt
                </div>
                <div className="font-sans text-[10px] text-slate-500">
                  {brazilAtlanticAfricaImports.historicalLngOrigins} origens ·{' '}
                  {brazilAtlanticAfricaImports.historicalPeriodLabel}
                </div>
              </div>
            </div>

            {brazilAtlanticAfricaImports.topHistoricalCrudeOrigin && (
              <p className="text-slate-600 leading-relaxed">
                Principal origem histórica (bruto):{' '}
                <strong className="text-slate-900">
                  {brazilAtlanticAfricaImports.topHistoricalCrudeOrigin.country}
                </strong>{' '}
                ({brazilAtlanticAfricaImports.topHistoricalCrudeOrigin.sharePct}% do recorte).
                Namíbia:{' '}
                <span className="text-slate-800">{brazilAtlanticAfricaImports.namibiaStatus}</span>.
              </p>
            )}

            <div className="p-2.5 bg-white border border-slate-200 rounded space-y-1.5 text-[11px] text-slate-700">
              <div className="font-medium text-slate-900">
                Consulta ativa ({queriedPeriodLabel}) — produtos separados:
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span>
                  <strong>Bruto (IMP):</strong>{' '}
                  {brazilAtlanticAfricaImports.liveCrudeState === 'complete_empty'
                    ? '0 t (consulta completa sem registros)'
                    : `${formatTonsOrUnconfirmed(brazilAtlanticAfricaImports.liveCrudeImportTons)} · ${formatFobOrUnconfirmed(brazilAtlanticAfricaImports.liveCrudeFobUsd)}`}
                </span>
                <StateBadge state={brazilAtlanticAfricaImports.liveCrudeState} compact />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span>
                  <strong>GNL (IMP):</strong>{' '}
                  {brazilAtlanticAfricaImports.liveLngState === 'complete_empty'
                    ? '0 t (consulta completa sem registros)'
                    : `${formatTonsOrUnconfirmed(brazilAtlanticAfricaImports.liveLngImportTons)} · ${formatFobOrUnconfirmed(brazilAtlanticAfricaImports.liveLngFobUsd)}`}
                </span>
                <StateBadge state={brazilAtlanticAfricaImports.liveLngState} compact />
              </div>
              {(brazilAtlanticAfricaImports.liveCrudeMissingMassRows > 0 ||
                brazilAtlanticAfricaImports.liveCrudeMissingFobRows > 0 ||
                brazilAtlanticAfricaImports.liveLngMissingMassRows > 0 ||
                brazilAtlanticAfricaImports.liveLngMissingFobRows > 0) && (
                <div className="text-[10px] text-amber-800">
                  Campos ausentes preservados como Não confirmado (nunca convertidos em zero).
                </div>
              )}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2 text-[11px]">
            <a
              href={brazilAtlanticAfricaImports.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sky-900 hover:underline"
            >
              Comex Stat · CSV Zenodo
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={() => onOpenStudy('atlantic_waf_roadmap')}
              className="font-medium text-slate-700 hover:text-sky-900 hover:underline"
            >
              Abrir módulo →
            </button>
          </div>
        </div>

        {/* Eixo 2: Recorte selecionado de 4 refinarias brasileiras */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-2.5 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <span className="font-semibold text-slate-900 leading-snug">
                {selectedBrazilianRefineries.axisTitle}
              </span>
              <span
                className={`px-1.5 py-0.5 text-[10px] font-mono rounded border shrink-0 ${PROVENANCE_STAMP_META[selectedBrazilianRefineries.stamp].toneClass}`}
              >
                {selectedBrazilianRefineries.stamp}
              </span>
            </div>

            <p className="text-[11px] text-slate-500 leading-snug">
              {selectedBrazilianRefineries.selectionScopeNote}
            </p>

            <div className="grid grid-cols-1 gap-1.5">
              <div className="p-2 bg-white border border-slate-200 rounded">
                <div className="text-[10px] text-slate-500">
                  Capacidade instalada atual do recorte (4 refinarias)
                </div>
                <div className="text-[11px] font-semibold text-amber-900">
                  {selectedBrazilianRefineries.installedCapacitySummaryLabel}
                </div>
              </div>
              <div className="p-2 bg-white border border-slate-200 rounded font-mono">
                <div className="font-sans text-[10px] text-slate-500">
                  Meta projetada 2030 do recorte (unidade distinta — não somar a t)
                </div>
                <div className="text-sm font-bold text-slate-900">
                  {selectedBrazilianRefineries.projectedCapacityTotalBpd.toLocaleString('pt-BR')} bpd
                </div>
                <div className="font-sans text-[10px] text-slate-500">
                  {selectedBrazilianRefineries.projectedUnitLabel}
                </div>
              </div>
            </div>

            <ul className="space-y-1.5 text-[11px] text-slate-700">
              {selectedBrazilianRefineries.refineries.map((ref) => (
                <li
                  key={ref.id}
                  className="p-1.5 bg-white border border-slate-200/80 rounded space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium text-slate-900">{ref.name}</span>
                    <span
                      className={`px-1 py-0.5 text-[9px] font-mono rounded border shrink-0 ${PROVENANCE_STAMP_META[ref.provenanceStamp].toneClass}`}
                    >
                      {PROVENANCE_STAMP_META[ref.provenanceStamp].shortLabel}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-slate-600">
                    <span>
                      Inst.: <strong className="text-amber-900">{ref.installedCapacityBpd ? `${ref.installedCapacityBpd.toLocaleString('pt-BR')} bpd` : NOT_CONFIRMED_LABEL}</strong>
                    </span>
                    <span className="font-mono text-slate-800">
                      Proj. 2030: {ref.capacity2030}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500">
                    <span>Corte: {ref.projectedCapacityDate}</span>
                    <a
                      href={ref.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-sky-900 hover:underline truncate"
                    >
                      {ref.sourceName}
                      <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                    </a>
                  </div>
                </li>
              ))}
            </ul>

            <div className="p-2 bg-amber-50/70 border border-amber-200 rounded text-[11px] text-amber-950">
              <strong>Alocação física por URF / carga africana:</strong>{' '}
              {selectedBrazilianRefineries.refineryCargoAllocationStatus}.
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2 text-[11px]">
            <a
              href={selectedBrazilianRefineries.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sky-900 hover:underline"
            >
              ANP · Dados Abertos
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={() => onOpenStudy('fuels_refining_roadmap')}
              className="font-medium text-slate-700 hover:text-sky-900 hover:underline"
            >
              Combustíveis &amp; Refino →
            </button>
          </div>
        </div>

        {/* Eixo 3: Exportações brasileiras para mercados asiáticos */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-2.5 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <span className="font-semibold text-slate-900 leading-snug">
                {brazilExportsToAsia.axisTitle}
              </span>
              <span
                className={`px-1.5 py-0.5 text-[10px] font-mono rounded border shrink-0 ${PROVENANCE_STAMP_META[brazilExportsToAsia.stamp].toneClass}`}
              >
                {brazilExportsToAsia.stamp}
              </span>
            </div>

            <p className="text-[11px] text-slate-500 leading-snug">
              {brazilExportsToAsia.bilateralScopeNote}
            </p>

            {/* Séries verificadas do dataset publicado Brasil–Ásia v1.0 */}
            <div className="grid grid-cols-2 gap-2 font-mono">
              <div className="p-2 bg-white border border-slate-200 rounded">
                <div className="font-sans text-[10px] text-slate-500">
                  Série verificada · Bruto (Jan–Nov/2026)
                </div>
                <div className="text-sm font-bold text-slate-900">
                  {(brazilExportsToAsia.recent2026M11CrudeExportTons / 1_000_000).toFixed(3)} Mt
                </div>
                <div className="font-sans text-[10px] text-sky-900 font-medium">
                  {brazilExportsToAsia.recent2026M11WorldSharePct}% do mundo · CR3{' '}
                  {brazilExportsToAsia.recent2026M11Cr3Pct}%
                </div>
              </div>
              <div className="p-2 bg-white border border-slate-200 rounded">
                <div className="font-sans text-[10px] text-slate-500">
                  Acumulado · Bruto ({brazilExportsToAsia.historicalPeriodLabel})
                </div>
                <div className="text-sm font-bold text-slate-900">
                  {(brazilExportsToAsia.historicalCrudeExportTons / 1_000_000).toFixed(3)} Mt
                </div>
                <div className="font-sans text-[10px] text-slate-500">
                  {brazilExportsToAsia.historicalCrudeWorldSharePct}% do mundo ·{' '}
                  {brazilExportsToAsia.historicalActiveDestinations} de{' '}
                  {brazilExportsToAsia.historicalMonitoredDestinations} ativos
                </div>
              </div>
            </div>

            {brazilExportsToAsia.topHistoricalDestination && (
              <p className="text-slate-600 leading-relaxed">
                Principal destino histórico:{' '}
                <strong className="text-slate-900">
                  {brazilExportsToAsia.topHistoricalDestination.country}
                </strong>{' '}
                ({brazilExportsToAsia.topHistoricalDestination.sharePct}% da Ásia). GNL mundial
                importado (2015–Nov/2026):{' '}
                <span className="font-mono font-medium text-slate-800">
                  {(brazilExportsToAsia.lngWorldImportTotalTons / 1_000_000).toFixed(3)} Mt
                </span>{' '}
                (separado de bruto).
              </p>
            )}

            <div className="p-2.5 bg-white border border-slate-200 rounded space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="text-[10px] text-slate-500">
                  Consulta ativa · Bruto 2709.00.10 ({queriedPeriodLabel})
                </span>
                <StateBadge state={brazilExportsToAsia.liveState} compact />
              </div>

              {brazilExportsToAsia.liveState === 'complete_empty' ? (
                <div className="text-xs font-medium text-slate-700">
                  0 t · Consulta completa sem registros no período
                </div>
              ) : brazilExportsToAsia.liveCrudeExportTons !== null ||
                brazilExportsToAsia.liveCrudeExportFobUsd !== null ? (
                <div className="font-mono">
                  <div className="text-sm font-bold text-slate-900">
                    {formatTonsOrUnconfirmed(brazilExportsToAsia.liveCrudeExportTons)}
                  </div>
                  <div className="font-sans text-[10px] text-slate-500">
                    FOB: {formatFobOrUnconfirmed(brazilExportsToAsia.liveCrudeExportFobUsd)} · Comex
                    Stat
                  </div>
                </div>
              ) : (
                <div className="text-xs font-medium text-slate-700">{NOT_CONFIRMED_LABEL}</div>
              )}

              {(brazilExportsToAsia.missingMassRows > 0 ||
                brazilExportsToAsia.missingFobRows > 0) && (
                <div className="text-[10px] text-amber-800">
                  Há registros com massa ({brazilExportsToAsia.missingMassRows}) ou FOB (
                  {brazilExportsToAsia.missingFobRows}) ausentes — preservados sem conversão em zero.
                </div>
              )}
            </div>

            {brazilExportsToAsia.liveDestinations.length > 0 ? (
              <ul className="space-y-1 text-[11px] text-slate-700">
                {brazilExportsToAsia.liveDestinations.slice(0, 4).map((d) => (
                  <li key={d.country} className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-800">{d.country}</span>
                    <span className="font-mono text-slate-600">
                      {formatTonsOrUnconfirmed(d.tons)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[11px] text-slate-600 leading-relaxed">
                {brazilExportsToAsia.liveDataNote}
              </p>
            )}
          </div>

          <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2 text-[11px]">
            <a
              href={brazilExportsToAsia.dedicatedDatasetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sky-900 hover:underline"
            >
              Comex Stat · Dataset Zenodo
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={() => onOpenStudy('asia_lng_roadmap')}
              className="font-medium text-slate-700 hover:text-sky-900 hover:underline"
            >
              Abrir módulo →
            </button>
          </div>
        </div>
      </div>

      {/* Filtros comuns entre módulos + Subtotais por Família/NCM + Tabela por Corredor × Produto × Sentido */}
      <div className="space-y-4 pt-2 border-t border-slate-200">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
            <Filter className="w-3.5 h-3.5 text-sky-800" />
            <span>Filtros Compartilhados sobre Consulta Comex Ativa ({queriedPeriodLabel})</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label="Filtrar produto na base compartilhada"
              value={productFilter}
              onChange={(e) => setProductFilter(e.target.value as EnergyProductId | 'all')}
              className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-800"
            >
              <option value="all">Todos os produtos (subtotais separados · sem bunker)</option>
              {QUERYABLE_PRODUCT_OPTIONS.map((pid) => (
                <option key={pid} value={pid}>
                  {ENERGY_PRODUCTS[pid].shortName} ({ENERGY_PRODUCTS[pid].formattedNcm})
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar região na base compartilhada"
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value as CorridorRegionId | 'all')}
              className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-800"
            >
              <option value="all">Todos os corredores ({GLOBAL_REGIONS.length})</option>
              {GLOBAL_REGIONS.map((reg) => (
                <option key={reg.id} value={reg.id}>
                  {reg.name}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={countryQuery}
              onChange={(e) => setCountryQuery(e.target.value)}
              placeholder="Filtrar país..."
              className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-800 w-36"
            />

            <button
              type="button"
              onClick={applySharedFilterToObservatory}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-sky-50 text-sky-900 border border-sky-200 rounded hover:bg-sky-100 transition-colors"
            >
              Abrir no Observatório
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Subtotais estritamente separados por família/produto/NCM e sentido quando "Todos os produtos" está ativo */}
        {productFilter === 'all' && productFamilySubtotals.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-slate-800">
                Subtotais Separados por Família / Produto / NCM e Sentido (sem total geral cruzado)
              </span>
              <span className="text-slate-500">
                Bunker excluído (não aditivo) · País líder e CR3 calculados por produto e sentido
              </span>
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-md">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-600">
                    <th className="py-2 px-3 font-semibold">Família</th>
                    <th className="py-2 px-3 font-semibold">Produto / NCM</th>
                    <th className="py-2 px-3 font-semibold">Sentido</th>
                    <th className="py-2 px-3 font-semibold text-right">Massa Líquida (t)</th>
                    <th className="py-2 px-3 font-semibold text-right">Valor FOB (US$)</th>
                    <th className="py-2 px-3 font-semibold">País Líder &amp; CR3 (no produto)</th>
                    <th className="py-2 px-3 font-semibold">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {productFamilySubtotals.map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50/70">
                      <td className="py-2 px-3 text-slate-600">{sub.familyName}</td>
                      <td className="py-2 px-3">
                        <span className="font-medium text-slate-900">{sub.productName}</span>{' '}
                        <span className="font-mono text-[10px] text-slate-500">{sub.ncm}</span>
                      </td>
                      <td className="py-2 px-3 text-slate-700">
                        {sub.flow === 'import' ? 'Importação' : 'Exportação'}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-800">
                        {formatTonsOrUnconfirmed(sub.tons)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-800">
                        {formatFobOrUnconfirmed(sub.fobUsd)}
                      </td>
                      <td className="py-2 px-3 text-slate-700">
                        {sub.topCountry}
                        {sub.topCountrySharePct !== null ? ` (${sub.topCountrySharePct}%)` : ''}
                        {sub.cr3SharePct !== null ? ` · CR3 ${sub.cr3SharePct}%` : ''}
                      </td>
                      <td className="py-2 px-3">
                        <StateBadge state={sub.dataState} compact />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tabela por Corredor Geográfico × Produto/NCM × Sentido (jamais soma produtos distintos) */}
        {corridorSnapshots.length > 0 ? (
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-slate-800">
              Desdobramento por Corredor Geográfico × Produto / NCM × Sentido
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-md">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-600">
                    <th className="py-2 px-3 font-semibold">Corredor Geográfico</th>
                    <th className="py-2 px-3 font-semibold">Produto / NCM</th>
                    <th className="py-2 px-3 font-semibold">Sentido</th>
                    <th className="py-2 px-3 font-semibold text-right">Massa (t)</th>
                    <th className="py-2 px-3 font-semibold text-right">FOB (US$)</th>
                    <th className="py-2 px-3 font-semibold">País Líder &amp; CR3</th>
                    <th className="py-2 px-3 font-semibold">Estado</th>
                    <th className="py-2 px-3 font-semibold text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {corridorSnapshots.map((snap) => (
                    <tr key={snap.id} className="hover:bg-slate-50/70">
                      <td className="py-2 px-3">
                        <div className="font-medium text-slate-900">{snap.regionName}</div>
                        <div
                          className={`text-[10px] ${
                            snap.linkedStudyStatus === 'published'
                              ? 'text-sky-900'
                              : 'text-slate-500'
                          }`}
                        >
                          {snap.linkedStudyTitle}
                        </div>
                      </td>
                      <td className="py-2 px-3">
                        <span className="font-medium text-slate-800">{snap.productName}</span>{' '}
                        <span className="font-mono text-[10px] text-slate-500">{snap.ncm}</span>
                      </td>
                      <td className="py-2 px-3 text-slate-700">
                        {snap.flow === 'import' ? 'Importação' : 'Exportação'}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-800">
                        {formatTonsOrUnconfirmed(snap.tons)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-800">
                        {formatFobOrUnconfirmed(snap.fobUsd)}
                      </td>
                      <td className="py-2 px-3 text-slate-700">
                        {snap.topCountry}
                        {snap.topCountrySharePct !== null ? ` (${snap.topCountrySharePct}%)` : ''}
                        {snap.cr3SharePct !== null ? ` · CR3 ${snap.cr3SharePct}%` : ''}
                      </td>
                      <td className="py-2 px-3">
                        <StateBadge state={snap.dataState} compact />
                      </td>
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => onExploreRegionInCorridors(snap.regionId)}
                          className="inline-flex items-center gap-0.5 text-[11px] text-sky-900 hover:underline"
                        >
                          <Compass className="w-3 h-3" />
                          Corredores
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-600">
            {liveQueryContext.requestState === 'source_error' ? (
              <>
                <strong>Erro ou indisponibilidade da fonte primária:</strong> não há registros do
                Comex Stat carregados para este recorte. Nenhum dado de upload substituiu a consulta
                oficial.
              </>
            ) : liveQueryContext.requestState === 'idle' ||
              liveQueryContext.requestState === 'loading' ? (
              <>
                <strong>Consulta não realizada / em andamento:</strong> aguarde a resposta do Comex
                Stat ou clique em <strong>Abrir no Observatório</strong>.
              </>
            ) : (
              <>
                Nenhum registro observado na consulta Comex Stat ativa ({queriedPeriodLabel}) para o
                filtro selecionado. Clique em <strong>Abrir no Observatório</strong> (preservando
                produto, corredor e país) para consultar a base oficial diretamente.
              </>
            )}
          </div>
        )}
      </div>

      {/* Arquitetura extensível: cobertura dos módulos registrados */}
      <div className="pt-3 border-t border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-3 text-[11px]">
        {STUDIES_REGISTRY.map((st) => (
          <div
            key={st.id}
            className="p-3 rounded border border-slate-200 bg-slate-50/70 space-y-1"
          >
            <div className="flex items-center justify-between gap-1 font-mono text-[10px]">
              <span
                className={st.status === 'published' ? 'text-sky-800 font-semibold' : 'text-slate-500'}
              >
                {st.status === 'published' ? `Publicado · ${st.publicationLabel}` : 'Em desenvolvimento'}
              </span>
              <span className="text-slate-500">{countCatalogCorridorsForStudy(st)} eixos</span>
            </div>
            <div className="font-semibold text-slate-900">{st.shortTitle}</div>
            <div className="text-slate-600">
              {st.dimensions.ncmCodes.length} NCM(s) · {st.dimensions.regions.length} região(ões)
            </div>
          </div>
        ))}
      </div>

      {/* Guardrails metodológicos explícitos */}
      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md space-y-1.5 text-[11px] text-slate-600">
        <div className="font-semibold text-slate-800 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-sky-800" />
          <span>Regras de Rigor Metodológico nos Cruzamentos</span>
        </div>
        <ul className="list-disc pl-4 space-y-0.5 leading-relaxed">
          {triAxis.methodologicalGuardrails.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      </div>
    </section>
  );
};
