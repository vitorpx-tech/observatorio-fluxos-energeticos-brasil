import {
  GLOBAL_COUNTRY_CORRIDORS,
  GLOBAL_REGIONS,
  findCountryCorridor,
  normalizeTextKey,
} from '../data/globalCorridors';
import {
  ASIA_CRUDE_EXPORT_PARTNERS,
  ASIA_DOCUMENTED_ABSENCE_PARTNERS,
  ASIA_WINDOW_BENCHMARKS,
} from '../data/asiaCorridorData';
import {
  ENERGY_FAMILIES,
  ENERGY_PRODUCTS,
  NOT_CONFIRMED_LABEL,
  STUDY_03_METADATA,
  resolveQueryableProducts,
} from '../data/ncmCatalog';
import {
  STUDIES_REGISTRY,
  WEST_AFRICA_DOCUMENTED_ABSENCE,
  WEST_AFRICA_VERIFIED_SERIES,
  type StudyCatalogEntry,
  type VerifiedSeriesSummaryRow,
} from '../data/studiesRegistry';
import { BRAZIL_REFINERIES, TITR_REFERENCE_META } from '../data/titrData';
import type {
  ComexQueryMode,
  CorridorRegionId,
  EnergyFamilyId,
  EnergyProductId,
  FamilyFilterId,
  ProvenanceStamp,
  TradeFlowRecord,
} from '../types/observatory';

/**
 * Estado analítico explícito de qualquer recorte ou indicador derivado.
 * Diferencia rigorosamente ausência real de registros (consulta completa vazia),
 * cobertura parcial, erro/indisponibilidade da fonte e consulta ainda não realizada.
 */
export type AnalyticsDataState =
  | 'observed'
  | 'complete_empty'
  | 'partial_coverage'
  | 'source_error'
  | 'not_queried';

export const ANALYTICS_DATA_STATE_META: Record<
  AnalyticsDataState,
  { label: string; shortLabel: string; toneClass: string }
> = {
  observed: {
    label: 'Observado (consulta completa)',
    shortLabel: 'Observado',
    toneClass: 'bg-emerald-50 text-emerald-900 border-emerald-200',
  },
  complete_empty: {
    label: 'Consulta completa sem registros',
    shortLabel: 'Sem registros',
    toneClass: 'bg-slate-100 text-slate-700 border-slate-300',
  },
  partial_coverage: {
    label: 'Cobertura parcial',
    shortLabel: 'Cobertura parcial',
    toneClass: 'bg-amber-50 text-amber-900 border-amber-200',
  },
  source_error: {
    label: 'Erro ou indisponibilidade da fonte',
    shortLabel: 'Erro de fonte',
    toneClass: 'bg-red-50 text-red-900 border-red-200',
  },
  not_queried: {
    label: 'Consulta não realizada para este recorte',
    shortLabel: 'Não consultado',
    toneClass: 'bg-slate-50 text-slate-600 border-slate-200',
  },
};

export interface ExecutedQuerySummary {
  mode: ComexQueryMode;
  family: FamilyFilterId;
  selectedProducts: EnergyProductId[];
  from: string;
  to: string;
  monthDetail: boolean;
}

/**
 * Metadados de proveniência e cobertura da consulta atualmente carregada na sessão.
 * Impede que um upload substitua silenciosamente o Comex Stat ou que um snapshot
 * antigo seja exibido como se fosse uma consulta atual.
 */
export interface LiveQueryContextMeta {
  sourceKind: 'comex_api' | 'comex_snapshot' | 'user_upload' | 'none';
  sourceName: string;
  sourceUrl?: string;
  requestState:
    | 'idle'
    | 'loading'
    | 'ok'
    | 'zero_observed'
    | 'partial_coverage'
    | 'source_error';
  executedQuery: ExecutedQuerySummary | null;
  fetchedAt: string | null;
  isSnapshotFallback: boolean;
  snapshotSavedAt: string | null;
  isStaleSnapshot: boolean;
  snapshotHash?: string | null;
  errorMessage?: string | null;
  uploadedDatasetLabel?: string | null;
  uploadedRowCount?: number;
}

export interface CrossStudyFilter {
  productId: EnergyProductId | 'all';
  regionId: CorridorRegionId | 'all';
  countryQuery: string;
}

/**
 * Snapshot por corredor ESTRITAMENTE segregado por produto/NCM e sentido do fluxo.
 * Jamais soma produtos distintos (ex.: petróleo bruto + GNL + diesel) nem mistura
 * importação e exportação no cálculo de país líder e CR3.
 */
export interface CorridorLiveSnapshot {
  id: string;
  regionId: CorridorRegionId;
  regionName: string;
  familyId: EnergyFamilyId;
  familyName: string;
  productId: EnergyProductId;
  productName: string;
  ncm: string;
  flow: 'import' | 'export';
  linkedStudyTitle: string;
  linkedStudyStatus: 'published' | 'in_development' | 'none';
  /** null quando todas as linhas do grupo têm massa ausente (jamais 0 fabricado) */
  tons: number | null;
  /** null quando todas as linhas do grupo têm FOB ausente (jamais 0 fabricado) */
  fobUsd: number | null;
  missingMassRows: number;
  missingFobRows: number;
  dataState: AnalyticsDataState;
  activeCountries: number;
  topCountry: string;
  /** Participação do país líder calculada estritamente neste produto e sentido */
  topCountrySharePct: number | null;
  /** CR3 calculado estritamente neste produto e sentido */
  cr3SharePct: number | null;
  concentrationMetric: 'fob_usd' | 'tons' | 'none';
  records: number;
}

/**
 * Subtotais estritamente separados por família, produto/NCM e sentido do fluxo.
 * Utilizado quando o filtro "Todos os produtos" está ativo — sem soma entre produtos distintos.
 */
export interface ProductFamilyDirectionSubtotal {
  id: string;
  familyId: EnergyFamilyId;
  familyName: string;
  productId: EnergyProductId;
  productName: string;
  ncm: string;
  flow: 'import' | 'export';
  tons: number | null;
  fobUsd: number | null;
  missingMassRows: number;
  missingFobRows: number;
  dataState: AnalyticsDataState;
  corridorCount: number;
  topCountry: string;
  topCountrySharePct: number | null;
  cr3SharePct: number | null;
  concentrationMetric: 'fob_usd' | 'tons' | 'none';
  records: number;
}

export interface BilateralDestinationSummary {
  country: string;
  /** null se todas as linhas desse país estiverem sem massa líquida */
  tons: number | null;
  /** null se todas as linhas desse país estiverem sem FOB */
  fobUsd: number | null;
  missingMassRows: number;
  missingFobRows: number;
}

export interface TriAxisCrossAnalysis {
  /** Metadados da consulta efetivamente avaliada neste cruzamento */
  queryContext: LiveQueryContextMeta;
  /**
   * Eixo 1: Importações brasileiras de petróleo e GNL da África Atlântica.
   * Indicador estritamente bilateral do Brasil — não mede a oferta africana total.
   */
  brazilAtlanticAfricaImports: {
    axisTitle: string;
    bilateralScopeNote: string;
    historicalCrudeImportTons: number;
    historicalCrudeOrigins: number;
    historicalLngImportTons: number;
    historicalLngOrigins: number;
    historicalPeriodLabel: string;
    liveCrudeState: AnalyticsDataState;
    liveCrudeImportTons: number | null;
    liveCrudeFobUsd: number | null;
    liveCrudeMissingMassRows: number;
    liveCrudeMissingFobRows: number;
    liveLngState: AnalyticsDataState;
    liveLngImportTons: number | null;
    liveLngFobUsd: number | null;
    liveLngMissingMassRows: number;
    liveLngMissingFobRows: number;
    liveActiveCountries: string[];
    topHistoricalCrudeOrigin: { country: string; tons: number; sharePct: number } | null;
    namibiaStatus: string;
    sourceUrl: string;
    stamp: ProvenanceStamp;
  };
  /**
   * Eixo 2: Recorte selecionado de 4 refinarias brasileiras (RNEST, REPLAN, REDUC e RPBC).
   * Não representa o parque de refino nacional completo; separa capacidade instalada vs. projetada.
   */
  selectedBrazilianRefineries: {
    axisTitle: string;
    selectionScopeNote: string;
    refineryCount: number;
    installedCapacitySummaryLabel: string;
    installedCapacityTotalBpd: number | null;
    projectedCapacityTotalBpd: number;
    projectedUnitLabel: 'bpd (meta projetada 2030 do recorte — não somar a toneladas)';
    refineries: Array<{
      id: string;
      name: string;
      region: string;
      portLink: string;
      installedCapacityLabel: string;
      installedCapacityBpd: number | null;
      installedCapacityDate: string;
      installedCapacitySource: string;
      installedCapacitySourceUrl: string;
      capacity2030: string;
      projectedCapacityLabel: string;
      projectedCapacityDate: string;
      compatibility: string;
      sourceName: string;
      sourceUrl: string;
      provenanceStamp: ProvenanceStamp;
    }>;
    refineryCargoAllocationStatus: string;
    stamp: ProvenanceStamp;
    sourceUrl: string;
  };
  /**
   * Eixo 3: Exportações brasileiras para mercados asiáticos.
   * Indicador estritamente bilateral do Brasil — não mede a demanda asiática total.
   */
  brazilExportsToAsia: {
    axisTitle: string;
    bilateralScopeNote: string;
    historicalCrudeExportTons: number;
    historicalCrudeWorldSharePct: number;
    historicalPeriodLabel: string;
    historicalActiveDestinations: number;
    historicalMonitoredDestinations: number;
    historicalDocumentedAbsenceCount: number;
    recent2026M11CrudeExportTons: number;
    recent2026M11WorldSharePct: number;
    recent2026M11Cr3Pct: number;
    topHistoricalDestination: { country: string; tons: number; sharePct: number } | null;
    lngWorldImportTotalTons: number;
    lngWorldImport2026M11Tons: number;
    liveState: AnalyticsDataState;
    liveCrudeExportTons: number | null;
    liveCrudeExportFobUsd: number | null;
    missingMassRows: number;
    missingFobRows: number;
    liveDestinations: BilateralDestinationSummary[];
    liveDataNote: string;
    dedicatedStudyStatus: 'published' | 'in_development';
    dedicatedStudyDoi: string;
    dedicatedDatasetDoi: string;
    dedicatedDatasetUrl: string;
    dedicatedStudyMetricStatus: string;
    stamp: ProvenanceStamp;
  };
  /** Regras metodológicas explícitas que impedem agregação indevida entre os três eixos. */
  methodologicalGuardrails: string[];
}

export function filterStudiesCatalog(
  studies: StudyCatalogEntry[],
  opts: {
    scope?: string;
    tag?: string;
    productId?: EnergyProductId | 'all';
    regionId?: CorridorRegionId | 'all';
    query?: string;
  },
): StudyCatalogEntry[] {
  const q = normalizeTextKey(opts.query || '');
  return studies.filter((study) => {
    if (opts.scope && opts.scope !== 'all' && study.thematicScope !== opts.scope) return false;
    if (opts.tag && opts.tag !== 'all' && !study.tags.includes(opts.tag)) return false;
    if (
      opts.productId &&
      opts.productId !== 'all' &&
      !study.dimensions.products.includes(opts.productId)
    ) {
      return false;
    }
    if (
      opts.regionId &&
      opts.regionId !== 'all' &&
      !study.dimensions.regions.includes(opts.regionId)
    ) {
      return false;
    }
    if (!q) return true;
    const haystack = normalizeTextKey(
      [
        study.title,
        study.shortTitle,
        study.summary,
        study.thematicScope,
        ...study.tags,
        ...study.dimensions.focusCountries,
        ...study.dimensions.ncmCodes,
      ].join(' '),
    );
    return haystack.includes(q);
  });
}

export function filterWestAfricaVerifiedSeries(opts: {
  productId?: 'crude_oil' | 'lng' | 'all';
  flow?: 'import' | 'export' | 'all';
  countryQuery?: string;
}): VerifiedSeriesSummaryRow[] {
  const q = normalizeTextKey(opts.countryQuery || '');
  return WEST_AFRICA_VERIFIED_SERIES.filter((row) => {
    if (opts.productId && opts.productId !== 'all' && row.productId !== opts.productId) {
      return false;
    }
    if (opts.flow && opts.flow !== 'all' && row.flow !== opts.flow) {
      return false;
    }
    if (q && !normalizeTextKey(row.country).includes(q)) {
      return false;
    }
    return true;
  }).sort((a, b) => b.totalTons - a.totalTons);
}

/**
 * Resolve a região geográfica de um registro de fluxo usando o catálogo de corredores.
 */
function resolveRowRegion(row: TradeFlowRecord): CorridorRegionId | undefined {
  if (row.regionId) return row.regionId;
  return findCountryCorridor(row.country)?.regionId;
}

/**
 * Verifica se a consulta efetivamente executada cobriu um produto e sentido específicos.
 */
export function doesExecutedQueryCover(
  executedQuery: ExecutedQuerySummary | null,
  productId: EnergyProductId,
  flow: 'import' | 'export',
): boolean {
  if (!executedQuery) return false;
  const flowCovered = executedQuery.mode === 'comparative' || executedQuery.mode === flow;
  if (!flowCovered) return false;
  const coveredProducts = resolveQueryableProducts(
    executedQuery.family,
    executedQuery.selectedProducts,
  );
  return coveredProducts.includes(productId);
}

/**
 * Agrega massa líquida (t) e FOB (US$) sem jamais converter ausência em zero confirmado.
 */
function aggregateMassAndFobStrict(rows: TradeFlowRecord[]): {
  tons: number | null;
  fobUsd: number | null;
  missingMassRows: number;
  missingFobRows: number;
} {
  let massSum = 0;
  let fobSum = 0;
  let validMassCount = 0;
  let validFobCount = 0;
  let missingMassRows = 0;
  let missingFobRows = 0;

  for (const row of rows) {
    if (row.netKgMissing || !Number.isFinite(row.netKg)) {
      missingMassRows += 1;
    } else {
      massSum += row.netKg / 1000;
      validMassCount += 1;
    }

    if (row.fobMissing || !Number.isFinite(row.fobUsd)) {
      missingFobRows += 1;
    } else {
      fobSum += row.fobUsd;
      validFobCount += 1;
    }
  }

  return {
    tons: validMassCount > 0 ? Math.round(massSum) : null,
    fobUsd: validFobCount > 0 ? Math.round(fobSum) : null,
    missingMassRows,
    missingFobRows,
  };
}

/**
 * Calcula país líder e CR3 estritamente dentro de um mesmo produto e sentido do fluxo,
 * usando FOB confirmado (ou massa confirmada quando FOB está ausente em todas as linhas).
 */
function computeProductDirectionConcentration(rows: TradeFlowRecord[]): {
  activeCountries: number;
  topCountry: string;
  topCountrySharePct: number | null;
  cr3SharePct: number | null;
  concentrationMetric: 'fob_usd' | 'tons' | 'none';
} {
  const countriesAll = new Set<string>();
  const fobByCountry = new Map<string, number>();
  const tonsByCountry = new Map<string, number>();
  let totalFob = 0;
  let totalTons = 0;

  for (const row of rows) {
    countriesAll.add(row.country);
    if (!row.fobMissing && Number.isFinite(row.fobUsd) && row.fobUsd > 0) {
      fobByCountry.set(row.country, (fobByCountry.get(row.country) || 0) + row.fobUsd);
      totalFob += row.fobUsd;
    }
    if (!row.netKgMissing && Number.isFinite(row.netKg) && row.netKg > 0) {
      const tons = row.netKg / 1000;
      tonsByCountry.set(row.country, (tonsByCountry.get(row.country) || 0) + tons);
      totalTons += tons;
    }
  }

  if (totalFob > 0) {
    const ranked = Array.from(fobByCountry.entries()).sort((a, b) => b[1] - a[1]);
    const cr3 = ranked.slice(0, 3).reduce((acc, item) => acc + item[1], 0);
    return {
      activeCountries: countriesAll.size,
      topCountry: ranked[0]?.[0] || NOT_CONFIRMED_LABEL,
      topCountrySharePct: ranked[0] ? Math.round((ranked[0][1] / totalFob) * 1000) / 10 : null,
      cr3SharePct: Math.round((cr3 / totalFob) * 1000) / 10,
      concentrationMetric: 'fob_usd',
    };
  }

  if (totalTons > 0) {
    const ranked = Array.from(tonsByCountry.entries()).sort((a, b) => b[1] - a[1]);
    const cr3 = ranked.slice(0, 3).reduce((acc, item) => acc + item[1], 0);
    return {
      activeCountries: countriesAll.size,
      topCountry: ranked[0]?.[0] || NOT_CONFIRMED_LABEL,
      topCountrySharePct: ranked[0] ? Math.round((ranked[0][1] / totalTons) * 1000) / 10 : null,
      cr3SharePct: Math.round((cr3 / totalTons) * 1000) / 10,
      concentrationMetric: 'tons',
    };
  }

  return {
    activeCountries: countriesAll.size,
    topCountry: NOT_CONFIRMED_LABEL,
    topCountrySharePct: null,
    cr3SharePct: null,
    concentrationMetric: 'none',
  };
}

/**
 * Resolve o estado analítico explícito para um eixo bilateral (produto + sentido).
 */
export function resolveBilateralAxisState(opts: {
  context: LiveQueryContextMeta;
  requiredProduct: EnergyProductId;
  requiredFlow: 'import' | 'export';
  matchedRows: TradeFlowRecord[];
}): {
  state: AnalyticsDataState;
  tons: number | null;
  fobUsd: number | null;
  missingMassRows: number;
  missingFobRows: number;
} {
  const { context, requiredProduct, requiredFlow, matchedRows } = opts;

  if (context.requestState === 'source_error') {
    return {
      state: 'source_error',
      tons: null,
      fobUsd: null,
      missingMassRows: 0,
      missingFobRows: 0,
    };
  }

  if (
    context.requestState === 'idle' ||
    context.requestState === 'loading' ||
    context.sourceKind === 'none'
  ) {
    return {
      state: 'not_queried',
      tons: null,
      fobUsd: null,
      missingMassRows: 0,
      missingFobRows: 0,
    };
  }

  // Para consultas Comex (ao vivo ou snapshot), confere se a consulta efetivamente incluiu produto e sentido
  if (context.sourceKind === 'comex_api' || context.sourceKind === 'comex_snapshot') {
    const covered = doesExecutedQueryCover(context.executedQuery, requiredProduct, requiredFlow);
    if (!covered) {
      return {
        state: 'not_queried',
        tons: null,
        fobUsd: null,
        missingMassRows: 0,
        missingFobRows: 0,
      };
    }
  }

  if (matchedRows.length === 0) {
    if (context.requestState === 'partial_coverage' || context.isStaleSnapshot) {
      return {
        state: 'partial_coverage',
        tons: null,
        fobUsd: null,
        missingMassRows: 0,
        missingFobRows: 0,
      };
    }
    // Consulta completa executada para este produto e sentido sem nenhum registro retornado
    return {
      state: 'complete_empty',
      tons: 0,
      fobUsd: 0,
      missingMassRows: 0,
      missingFobRows: 0,
    };
  }

  const agg = aggregateMassAndFobStrict(matchedRows);
  const hasMissing = agg.missingMassRows > 0 || agg.missingFobRows > 0;
  const isPartial =
    hasMissing || context.requestState === 'partial_coverage' || context.isStaleSnapshot;

  return {
    state: isPartial ? 'partial_coverage' : 'observed',
    tons: agg.tons,
    fobUsd: agg.fobUsd,
    missingMassRows: agg.missingMassRows,
    missingFobRows: agg.missingFobRows,
  };
}

/**
 * Agrupa fluxos ao vivo por (Corredor × Produto/NCM × Sentido), excluindo estritamente
 * registros não aditivos (bunker), produtos não identificados e direção indeterminada.
 * Jamais soma produtos distintos nem mistura importação e exportação em CR3/país líder.
 */
export function buildCorridorLiveSnapshots(
  activeFlows: TradeFlowRecord[],
  filter: CrossStudyFilter,
  context?: LiveQueryContextMeta,
): CorridorLiveSnapshot[] {
  if (context && (context.requestState === 'source_error' || context.requestState === 'idle')) {
    return [];
  }

  const q = normalizeTextKey(filter.countryQuery || '');

  const eligible = activeFlows.filter((row) => {
    if (row.nonAdditive || row.productId === 'bunker') return false;
    if (row.flow !== 'import' && row.flow !== 'export') return false;
    if (!row.productId || row.productUnidentified) return false;
    if (filter.productId !== 'all' && row.productId !== filter.productId) return false;
    const region = resolveRowRegion(row);
    if (!region) return false;
    if (filter.regionId !== 'all' && region !== filter.regionId) return false;
    if (q && !normalizeTextKey(row.country).includes(q)) return false;
    return true;
  });

  const studyByRegion = new Map<CorridorRegionId, StudyCatalogEntry>();
  for (const s of STUDIES_REGISTRY) {
    if (!studyByRegion.has(s.primaryCorridorRegion)) {
      studyByRegion.set(s.primaryCorridorRegion, s);
    }
  }

  const regionNameById = new Map(GLOBAL_REGIONS.map((r) => [r.id, r.name]));

  // Chave estrita: `${regionId}:${productId}:${flow}`
  const grouped = new Map<
    string,
    {
      regionId: CorridorRegionId;
      productId: EnergyProductId;
      flow: 'import' | 'export';
      rows: TradeFlowRecord[];
    }
  >();

  for (const row of eligible) {
    const regionId = resolveRowRegion(row)!;
    const productId = row.productId!;
    const flow = row.flow as 'import' | 'export';
    const key = `${regionId}:${productId}:${flow}`;
    const bucket = grouped.get(key) || { regionId, productId, flow, rows: [] };
    bucket.rows.push(row);
    grouped.set(key, bucket);
  }

  const out: CorridorLiveSnapshot[] = [];
  for (const [id, bucket] of grouped.entries()) {
    const prodSpec = ENERGY_PRODUCTS[bucket.productId];
    if (!prodSpec || prodSpec.nonAdditive) continue;
    const famSpec = ENERGY_FAMILIES[prodSpec.familyId];
    const linkedStudy = studyByRegion.get(bucket.regionId);
    const agg = aggregateMassAndFobStrict(bucket.rows);
    const conc = computeProductDirectionConcentration(bucket.rows);
    const hasPartial =
      agg.missingMassRows > 0 ||
      agg.missingFobRows > 0 ||
      context?.requestState === 'partial_coverage' ||
      Boolean(context?.isStaleSnapshot);

    out.push({
      id,
      regionId: bucket.regionId,
      regionName: regionNameById.get(bucket.regionId) || bucket.regionId,
      familyId: prodSpec.familyId,
      familyName: famSpec.shortName,
      productId: bucket.productId,
      productName: prodSpec.shortName,
      ncm: prodSpec.formattedNcm,
      flow: bucket.flow,
      linkedStudyTitle: linkedStudy ? linkedStudy.shortTitle : 'Sem caderno dedicado',
      linkedStudyStatus: linkedStudy ? linkedStudy.status : 'none',
      tons: agg.tons,
      fobUsd: agg.fobUsd,
      missingMassRows: agg.missingMassRows,
      missingFobRows: agg.missingFobRows,
      dataState: hasPartial ? 'partial_coverage' : 'observed',
      activeCountries: conc.activeCountries,
      topCountry: conc.topCountry,
      topCountrySharePct: conc.topCountrySharePct,
      cr3SharePct: conc.cr3SharePct,
      concentrationMetric: conc.concentrationMetric,
      records: bucket.rows.length,
    });
  }

  return out.sort((a, b) => {
    if (a.familyId !== b.familyId) return a.familyId.localeCompare(b.familyId);
    if (a.productId !== b.productId) return a.productId.localeCompare(b.productId);
    if (a.flow !== b.flow) return a.flow.localeCompare(b.flow);
    return (b.fobUsd ?? -1) - (a.fobUsd ?? -1) || (b.tons ?? -1) - (a.tons ?? -1);
  });
}

/**
 * Constrói subtotais por família, produto/NCM e sentido do fluxo — usados no modo
 * "Todos os produtos" para jamais somar bruto, GNL, diesel, QAV e demais famílias
 * em um único número. País líder e CR3 são calculados por produto e sentido.
 */
export function buildProductFamilySubtotals(
  activeFlows: TradeFlowRecord[],
  filter: CrossStudyFilter,
  context?: LiveQueryContextMeta,
): ProductFamilyDirectionSubtotal[] {
  if (context && (context.requestState === 'source_error' || context.requestState === 'idle')) {
    return [];
  }

  const q = normalizeTextKey(filter.countryQuery || '');
  const eligible = activeFlows.filter((row) => {
    if (row.nonAdditive || row.productId === 'bunker') return false;
    if (row.flow !== 'import' && row.flow !== 'export') return false;
    if (!row.productId || row.productUnidentified) return false;
    if (filter.productId !== 'all' && row.productId !== filter.productId) return false;
    const region = resolveRowRegion(row);
    if (filter.regionId !== 'all' && region !== filter.regionId) return false;
    if (q && !normalizeTextKey(row.country).includes(q)) return false;
    return true;
  });

  const grouped = new Map<
    string,
    {
      productId: EnergyProductId;
      flow: 'import' | 'export';
      rows: TradeFlowRecord[];
      regions: Set<CorridorRegionId>;
    }
  >();

  for (const row of eligible) {
    const productId = row.productId!;
    const flow = row.flow as 'import' | 'export';
    const key = `${productId}:${flow}`;
    const bucket = grouped.get(key) || {
      productId,
      flow,
      rows: [],
      regions: new Set<CorridorRegionId>(),
    };
    bucket.rows.push(row);
    const reg = resolveRowRegion(row);
    if (reg) bucket.regions.add(reg);
    grouped.set(key, bucket);
  }

  const out: ProductFamilyDirectionSubtotal[] = [];
  for (const [id, bucket] of grouped.entries()) {
    const prodSpec = ENERGY_PRODUCTS[bucket.productId];
    if (!prodSpec || prodSpec.nonAdditive) continue;
    const famSpec = ENERGY_FAMILIES[prodSpec.familyId];
    const agg = aggregateMassAndFobStrict(bucket.rows);
    const conc = computeProductDirectionConcentration(bucket.rows);
    const hasPartial =
      agg.missingMassRows > 0 ||
      agg.missingFobRows > 0 ||
      context?.requestState === 'partial_coverage' ||
      Boolean(context?.isStaleSnapshot);

    out.push({
      id,
      familyId: prodSpec.familyId,
      familyName: famSpec.shortName,
      productId: bucket.productId,
      productName: prodSpec.shortName,
      ncm: prodSpec.formattedNcm,
      flow: bucket.flow,
      tons: agg.tons,
      fobUsd: agg.fobUsd,
      missingMassRows: agg.missingMassRows,
      missingFobRows: agg.missingFobRows,
      dataState: hasPartial ? 'partial_coverage' : 'observed',
      corridorCount: bucket.regions.size,
      topCountry: conc.topCountry,
      topCountrySharePct: conc.topCountrySharePct,
      cr3SharePct: conc.cr3SharePct,
      concentrationMetric: conc.concentrationMetric,
      records: bucket.rows.length,
    });
  }

  return out.sort((a, b) => {
    if (a.familyId !== b.familyId) return a.familyId.localeCompare(b.familyId);
    if (a.productId !== b.productId) return a.productId.localeCompare(b.productId);
    return a.flow.localeCompare(b.flow);
  });
}

function parseCapacityBpd(label: string): number {
  const digits = (label || '').replace(/[^\d]/g, '');
  const n = Number(digits);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Constrói o cruzamento bilateral e de infraestrutura em 3 eixos:
 * 1) Importações brasileiras de petróleo e GNL da África Atlântica (indicador bilateral)
 * 2) Recorte selecionado de 4 refinarias brasileiras (capacidade instalada vs. projetada)
 * 3) Exportações brasileiras para mercados asiáticos (indicador bilateral + espaço do estudo futuro)
 *
 * Preserva rigorosamente dados ausentes como null / "Não confirmado", diferencia
 * consulta completa vazia de erro de fonte / cobertura parcial / consulta não realizada,
 * e jamais converte massa ou FOB ausentes em zero confirmado.
 */
export function buildTriAxisCrossAnalysis(
  activeFlows: TradeFlowRecord[],
  queriedPeriodLabel: string,
  contextOverride?: LiveQueryContextMeta,
): TriAxisCrossAnalysis {
  const nonBunkerFlows = activeFlows.filter((r) => !r.nonAdditive && r.productId !== 'bunker');

  // Fallback seguro caso um consumidor chame sem contexto explícito (ex.: testes legados)
  const inferredContext: LiveQueryContextMeta = contextOverride || {
    sourceKind: nonBunkerFlows.length > 0 ? 'comex_api' : 'none',
    sourceName: nonBunkerFlows.length > 0 ? 'Comex Stat / MDIC' : NOT_CONFIRMED_LABEL,
    requestState: nonBunkerFlows.length > 0 ? 'ok' : 'idle',
    executedQuery:
      nonBunkerFlows.length > 0
        ? {
            mode:
              nonBunkerFlows.some((r) => r.flow === 'import') &&
              nonBunkerFlows.some((r) => r.flow === 'export')
                ? 'comparative'
                : nonBunkerFlows.some((r) => r.flow === 'export')
                  ? 'export'
                  : 'import',
            family: 'all',
            selectedProducts: Array.from(
              new Set(
                nonBunkerFlows
                  .map((r) => r.productId)
                  .filter((p): p is EnergyProductId => Boolean(p) && p !== 'bunker'),
              ),
            ),
            from: '',
            to: '',
            monthDetail: false,
          }
        : null,
    fetchedAt: null,
    isSnapshotFallback: false,
    snapshotSavedAt: null,
    isStaleSnapshot: false,
    errorMessage: null,
  };

  // 1. Eixo 1: Importações brasileiras de petróleo e GNL da África Atlântica
  const histCrudeImports = WEST_AFRICA_VERIFIED_SERIES.filter(
    (r) => r.productId === 'crude_oil' && r.flow === 'import',
  );
  const histLngImports = WEST_AFRICA_VERIFIED_SERIES.filter(
    (r) => r.productId === 'lng' && r.flow === 'import',
  );
  const historicalCrudeImportTons = histCrudeImports.reduce((s, r) => s + r.totalTons, 0);
  const historicalLngImportTons = histLngImports.reduce((s, r) => s + r.totalTons, 0);
  const topHistCrude = [...histCrudeImports].sort((a, b) => b.totalTons - a.totalTons)[0];

  const liveWafCrudeImports = nonBunkerFlows.filter(
    (r) =>
      r.flow === 'import' &&
      r.productId === 'crude_oil' &&
      resolveRowRegion(r) === 'west_africa_south_atlantic',
  );
  const liveWafLngImports = nonBunkerFlows.filter(
    (r) =>
      r.flow === 'import' &&
      r.productId === 'lng' &&
      resolveRowRegion(r) === 'west_africa_south_atlantic',
  );

  const wafCrudeResolved = resolveBilateralAxisState({
    context: inferredContext,
    requiredProduct: 'crude_oil',
    requiredFlow: 'import',
    matchedRows: liveWafCrudeImports,
  });
  const wafLngResolved = resolveBilateralAxisState({
    context: inferredContext,
    requiredProduct: 'lng',
    requiredFlow: 'import',
    matchedRows: liveWafLngImports,
  });

  const liveWafCountries = Array.from(
    new Set([...liveWafCrudeImports, ...liveWafLngImports].map((r) => r.country)),
  );

  // 2. Eixo 2: Recorte selecionado de 4 refinarias brasileiras (capacidade instalada vs. projetada)
  const projectedCapacityTotalBpd = BRAZIL_REFINERIES.reduce(
    (acc, ref) => acc + (ref.projectedCapacityBpd ?? parseCapacityBpd(ref.capacity2030)),
    0,
  );
  const allInstalledConfirmed = BRAZIL_REFINERIES.every(
    (r) => typeof r.installedCapacityBpd === 'number' && Number.isFinite(r.installedCapacityBpd),
  );
  const installedCapacityTotalBpd = allInstalledConfirmed
    ? BRAZIL_REFINERIES.reduce((acc, r) => acc + (r.installedCapacityBpd || 0), 0)
    : null;

  // 3. Eixo 3: Exportações brasileiras para mercados asiáticos (bruto 2709.00.10)
  const asianRegions = new Set<CorridorRegionId>(['east_asia', 'south_southeast_asia']);
  const liveAsiaCrudeExports = nonBunkerFlows.filter((r) => {
    if (r.flow !== 'export' || r.productId !== 'crude_oil') return false;
    const reg = resolveRowRegion(r);
    return Boolean(reg && asianRegions.has(reg));
  });

  const asiaResolved = resolveBilateralAxisState({
    context: inferredContext,
    requiredProduct: 'crude_oil',
    requiredFlow: 'export',
    matchedRows: liveAsiaCrudeExports,
  });

  const asiaByCountry = new Map<string, TradeFlowRecord[]>();
  for (const row of liveAsiaCrudeExports) {
    const arr = asiaByCountry.get(row.country) || [];
    arr.push(row);
    asiaByCountry.set(row.country, arr);
  }
  const liveDestinations: BilateralDestinationSummary[] = Array.from(asiaByCountry.entries())
    .map(([country, rows]) => {
      const agg = aggregateMassAndFobStrict(rows);
      return {
        country,
        tons: agg.tons,
        fobUsd: agg.fobUsd,
        missingMassRows: agg.missingMassRows,
        missingFobRows: agg.missingFobRows,
      };
    })
    .sort((a, b) => (b.tons ?? -1) - (a.tons ?? -1) || (b.fobUsd ?? -1) - (a.fobUsd ?? -1));

  let asiaLiveNote: string;
  if (asiaResolved.state === 'source_error') {
    asiaLiveNote =
      inferredContext.errorMessage ||
      'Erro ou indisponibilidade da fonte primária; exportações brasileiras para mercados asiáticos permanecem como Não confirmado.';
  } else if (asiaResolved.state === 'not_queried') {
    asiaLiveNote =
      'O recorte efetivamente consultado no Observatório não inclui exportação de petróleo bruto (2709.00.10). Use "Carregar Bruto Comparativo (IMP × EXP)" para consultar.';
  } else if (asiaResolved.state === 'complete_empty') {
    asiaLiveNote = `Consulta completa executada (${queriedPeriodLabel}) sem registros observados de exportação brasileira de petróleo bruto para mercados asiáticos.`;
  } else if (asiaResolved.state === 'partial_coverage') {
    asiaLiveNote = `Cobertura parcial no recorte (${queriedPeriodLabel}): há campos ausentes, cobertura parcial da API ou snapshot vencido.`;
  } else {
    asiaLiveNote = `Exportações brasileiras observadas de petróleo bruto (2709.00.10) para Ásia Oriental e Sul/Sudeste Asiático no recorte consultado (${queriedPeriodLabel}).`;
  }

  const asiaCrudeTotalBench = ASIA_WINDOW_BENCHMARKS.find((b) => b.id === 'asia_exp_crude_total')!;
  const asiaCrude2026Bench = ASIA_WINDOW_BENCHMARKS.find((b) => b.id === 'asia_exp_crude_2026M11')!;
  const lngWorldTotalBench = ASIA_WINDOW_BENCHMARKS.find((b) => b.id === 'world_imp_lng_total')!;
  const lngWorld2026Bench = ASIA_WINDOW_BENCHMARKS.find((b) => b.id === 'world_imp_lng_2026M11')!;
  const topAsiaPartner = ASIA_CRUDE_EXPORT_PARTNERS[0] || null;

  return {
    queryContext: inferredContext,
    brazilAtlanticAfricaImports: {
      axisTitle: '1. Importações brasileiras de petróleo e GNL da África Atlântica',
      bilateralScopeNote:
        'Indicador bilateral aduaneiro do Brasil (Comex Stat/MDIC) — não representa a produção nem a oferta africana total.',
      historicalCrudeImportTons,
      historicalCrudeOrigins: histCrudeImports.length,
      historicalLngImportTons,
      historicalLngOrigins: histLngImports.length,
      historicalPeriodLabel: 'Jan/2015 – Nov/2026',
      liveCrudeState: wafCrudeResolved.state,
      liveCrudeImportTons: wafCrudeResolved.tons,
      liveCrudeFobUsd: wafCrudeResolved.fobUsd,
      liveCrudeMissingMassRows: wafCrudeResolved.missingMassRows,
      liveCrudeMissingFobRows: wafCrudeResolved.missingFobRows,
      liveLngState: wafLngResolved.state,
      liveLngImportTons: wafLngResolved.tons,
      liveLngFobUsd: wafLngResolved.fobUsd,
      liveLngMissingMassRows: wafLngResolved.missingMassRows,
      liveLngMissingFobRows: wafLngResolved.missingFobRows,
      liveActiveCountries: liveWafCountries,
      topHistoricalCrudeOrigin: topHistCrude
        ? {
            country: topHistCrude.country,
            tons: topHistCrude.totalTons,
            sharePct: Math.round((topHistCrude.totalTons / historicalCrudeImportTons) * 1000) / 10,
          }
        : null,
      namibiaStatus: WEST_AFRICA_DOCUMENTED_ABSENCE.statusLabel,
      sourceUrl: WEST_AFRICA_VERIFIED_SERIES[0].sourceUrl,
      stamp: 'FATO CONFIRMADO',
    },
    selectedBrazilianRefineries: {
      axisTitle: '2. Recorte selecionado de 4 refinarias brasileiras',
      selectionScopeNote:
        'Recorte selecionado (RNEST, REPLAN, REDUC e RPBC) — não representa a capacidade instalada total do parque de refino brasileiro.',
      refineryCount: BRAZIL_REFINERIES.length,
      installedCapacitySummaryLabel: allInstalledConfirmed
        ? `${installedCapacityTotalBpd!.toLocaleString('pt-BR')} bpd`
        : `${NOT_CONFIRMED_LABEL} (requer conferência direta na tabela ANP de capacidade autorizada)`,
      installedCapacityTotalBpd,
      projectedCapacityTotalBpd,
      projectedUnitLabel: 'bpd (meta projetada 2030 do recorte — não somar a toneladas)',
      refineries: BRAZIL_REFINERIES.map((r) => ({
        id: r.id,
        name: r.name,
        region: r.region,
        portLink: r.portLink,
        installedCapacityLabel:
          r.installedCapacityLabel || `${NOT_CONFIRMED_LABEL} (tabela ANP de capacidade autorizada)`,
        installedCapacityBpd: r.installedCapacityBpd ?? null,
        installedCapacityDate: r.installedCapacityDate || NOT_CONFIRMED_LABEL,
        installedCapacitySource: r.installedCapacitySource || 'ANP — Capacidade Autorizada',
        installedCapacitySourceUrl:
          r.installedCapacitySourceUrl ||
          'https://www.gov.br/anp/pt-br/centrais-de-conteudo/dados-abertos/processamento-de-petroleo-e-producao-de-derivados',
        capacity2030: r.capacity2030,
        projectedCapacityLabel: r.projectedCapacityLabel || `${r.capacity2030} (meta 2030)`,
        projectedCapacityDate: r.cutoffDate || 'Fev/2026',
        compatibility: r.compatibility,
        sourceName: r.sourceName || 'ANP / Planos públicos Petrobras',
        sourceUrl: r.sourceUrl || TITR_REFERENCE_META.url,
        provenanceStamp: r.provenanceStamp || 'ESTIMATIVA DOCUMENTADA',
      })),
      refineryCargoAllocationStatus: `${NOT_CONFIRMED_LABEL} em fontes aduaneiras isoladas (URF não comprova terminal físico nem refinaria de destino)`,
      stamp: 'ESTIMATIVA DOCUMENTADA',
      sourceUrl:
        BRAZIL_REFINERIES[0]?.sourceUrl ||
        'https://www.gov.br/anp/pt-br/centrais-de-conteudo/dados-abertos/processamento-de-petroleo-e-producao-de-derivados',
    },
    brazilExportsToAsia: {
      axisTitle: '3. Exportações brasileiras para mercados asiáticos',
      bilateralScopeNote:
        'Indicador bilateral das exportações brasileiras (Comex Stat/MDIC) — não mede a demanda energética asiática total nem comprova rota marítima física.',
      historicalCrudeExportTons: asiaCrudeTotalBench.tons ?? 495_241_496,
      historicalCrudeWorldSharePct: asiaCrudeTotalBench.worldSharePct ?? 59.71,
      historicalPeriodLabel: STUDY_03_METADATA.seriesPeriod,
      historicalActiveDestinations: ASIA_CRUDE_EXPORT_PARTNERS.length,
      historicalMonitoredDestinations: STUDY_03_METADATA.asiaPartnersMonitoredCount,
      historicalDocumentedAbsenceCount: ASIA_DOCUMENTED_ABSENCE_PARTNERS.length,
      recent2026M11CrudeExportTons: asiaCrude2026Bench.tons ?? 66_083_095,
      recent2026M11WorldSharePct: asiaCrude2026Bench.worldSharePct ?? 63.12,
      recent2026M11Cr3Pct: asiaCrude2026Bench.cr3Pct ?? 88.79,
      topHistoricalDestination: topAsiaPartner
        ? {
            country: topAsiaPartner.country,
            tons: topAsiaPartner.totalTons,
            sharePct: topAsiaPartner.totalAsiaSharePct,
          }
        : null,
      lngWorldImportTotalTons: lngWorldTotalBench.tons ?? 31_982_949,
      lngWorldImport2026M11Tons: lngWorld2026Bench.tons ?? 1_620_555,
      liveState: asiaResolved.state,
      liveCrudeExportTons: asiaResolved.tons,
      liveCrudeExportFobUsd: asiaResolved.fobUsd,
      missingMassRows: asiaResolved.missingMassRows,
      missingFobRows: asiaResolved.missingFobRows,
      liveDestinations,
      liveDataNote: asiaLiveNote,
      dedicatedStudyStatus: 'published',
      dedicatedStudyDoi: STUDY_03_METADATA.doi,
      dedicatedDatasetDoi: STUDY_03_METADATA.datasetDoi,
      dedicatedDatasetUrl: STUDY_03_METADATA.datasetDoiUrl,
      dedicatedStudyMetricStatus: `Publicado (${STUDY_03_METADATA.version} · Dataset ${STUDY_03_METADATA.datasetVersion} · data-base ${STUDY_03_METADATA.cutoffDate})`,
      stamp: 'FATO CONFIRMADO',
    },
    methodologicalGuardrails: [
      'Indicadores bilaterais do Brasil (Comex Stat/MDIC): importações da África Atlântica não medem a oferta africana total, e exportações para a Ásia não medem a demanda asiática total.',
      'No filtro "Todos os produtos", subtotais, país líder e CR3 são calculados separadamente por família/produto/NCM e por sentido do fluxo (Importação vs. Exportação), sem jamais somar produtos distintos. Bunker permanece excluído.',
      'Ausência de massa ou FOB nunca é convertida em zero confirmado: campos ausentes permanecem como null / "Não confirmado" e diferenciam-se de consulta completa sem registros, cobertura parcial, erro de fonte ou consulta não realizada.',
      'As 4 refinarias listadas (RNEST, REPLAN, REDUC e RPBC) compõem um recorte selecionado (não o parque nacional completo), separando capacidade instalada atual (pendente de extração direta ANP) da meta projetada 2030. URF aduaneira não comprova alocação física.',
    ],
  };
}

/**
 * Retorna a cobertura estrutural de corredores por estudo para matriz de interoperabilidade.
 */
export function countCatalogCorridorsForStudy(study: StudyCatalogEntry): number {
  const regionSet = new Set(study.dimensions.regions);
  return GLOBAL_COUNTRY_CORRIDORS.filter((c) => regionSet.has(c.regionId)).length;
}
