import React, { Suspense, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  CalendarRange,
  Check,
  Database,
  Download,
  ExternalLink,
  Factory,
  FilePlus2,
  Info,
  Link2,
  MapPin,
  Quote,
  RefreshCw,
  Scale,
  Search,
  Ship,
  Upload,
  X,
} from 'lucide-react';
import {
  ECOSYSTEM_PILLARS,
  GLOBAL_COUNTRY_CORRIDORS,
  GLOBAL_REGIONS,
  MARITIME_CHOKEPOINTS,
  UNAVAILABLE_LABEL,
  resolvePrimarySourceUrl,
} from '../data/globalCorridors';
import {
  BRAND_IDENTITY,
  COMEX_QUERYABLE_PRODUCTS,
  CONVERSION_FACTORS,
  EDITORIAL_DISCLAIMER,
  ENERGY_FAMILIES,
  ENERGY_FAMILY_LIST,
  ENERGY_PRODUCTS,
  NCM_CATALOG_METADATA,
  NOT_CONFIRMED_LABEL,
  PROVENANCE_STAMP_META,
  computeApparentSupply,
  computeWeightedUnitValue,
  reconcileCommercialAndEnrichment,
} from '../data/ncmCatalog';
import { TRACEABILITY_MATRIX } from '../data/observatoryCatalog';
import {
  buildExportMetadataText,
  buildFlowsCsv,
  buildFlowsJson,
  triggerBrowserDownload,
} from '../lib/exporters';
import {
  AVAILABLE_REFERENCE_YEARS,
  buildDeterministicMarketSummary,
  buildRecommendedCitation,
  buildTimeSeriesData,
  MARKET_QUESTION_PRESETS,
  type MarketQuestionPreset,
} from '../lib/marketInsights';
import type {
  AxisEvidenceStatus,
  CameraPresetId,
  ComexQueryMode,
  ComexQueryResponse,
  CorridorModalType,
  CorridorRegionId,
  EnergyProductId,
  FamilyFilterId,
  GlobalCountryCorridor,
  IndustrialProductionRow,
  TradeFlowRecord,
} from '../types/observatory';

const CorridorMap = React.lazy(() =>
  import('./CorridorMap').then((m) => ({ default: m.CorridorMap })),
);
const PartnerRankingChart = React.lazy(() =>
  import('./ObservatoryCharts').then((m) => ({ default: m.PartnerRankingChart })),
);
const TimeSeriesFlowChart = React.lazy(() =>
  import('./ObservatoryCharts').then((m) => ({ default: m.TimeSeriesFlowChart })),
);

interface ObservatoryViewProps {
  comexData: ComexQueryResponse | null;
  comexLoading: boolean;
  comexError: string | null;
  comexFallbackNotice: {
    savedAt: string;
    isStale: boolean;
    reason: string;
    snapshotHash?: string;
    origin?: 'local' | 'embedded';
  } | null;
  urlWarnings: string[];
  onDismissUrlWarnings: () => void;
  mode: ComexQueryMode;
  family: FamilyFilterId;
  selectedProducts: EnergyProductId[];
  periodFrom: string;
  periodTo: string;
  monthDetail: boolean;
  includePreviousPeriod: boolean;
  regionFilter: CorridorRegionId | 'all';
  modalFilter: CorridorModalType | 'all';
  searchQuery: string;
  shareUrl: string;
  uploadedRows: TradeFlowRecord[];
  uploadedProductionRows: IndustrialProductionRow[];
  uploadedBunkerRows: TradeFlowRecord[];
  uploadedLabel: string | null;
  cameraPreset: CameraPresetId;
  highlightedCorridorId: string | null;
  highlightedChokepointId: string | null;
  onCameraPresetChange: (preset: CameraPresetId) => void;
  onRegionFilterChange: (region: CorridorRegionId | 'all') => void;
  onModalFilterChange: (modal: CorridorModalType | 'all') => void;
  onSearchQueryChange: (q: string) => void;
  onSelectReferenceYear: (year: number) => void;
  onApplyPreset: (preset: MarketQuestionPreset) => void;
  onActivateMonthlyDetail: () => void;
  onClearMapHighlights: () => void;
  onModeChange: (mode: ComexQueryMode) => void;
  onFamilyChange: (family: FamilyFilterId) => void;
  onToggleProduct: (productId: EnergyProductId) => void;
  onClearProductSelection: () => void;
  onPeriodFromChange: (val: string) => void;
  onPeriodToChange: (val: string) => void;
  onMonthDetailChange: (val: boolean) => void;
  onIncludePreviousPeriodChange: (val: boolean) => void;
  onFetchComex: () => void;
  onReturnToMainView: () => void;
  isMainView: boolean;
  onGoToSources: () => void;
  onGoToCorridors: () => void;
  onCreateDossierFromRow: (row: TradeFlowRecord) => void;
}

type DataLayerFilter = 'comex_api' | 'uploaded' | 'reconciled';

const AXIS_STATUS_STYLE: Record<AxisEvidenceStatus, { label: string; className: string }> = {
  confirmed: { label: 'Confirmado', className: 'text-emerald-800 font-semibold' },
  correlated: { label: 'Correlacionado', className: 'text-sky-800 font-medium' },
  hypothetical: { label: 'Hipotético', className: 'text-amber-800 font-medium' },
  unavailable: { label: 'Indisponível', className: 'text-slate-400' },
};

function formatTons(tons: number): string {
  if (Math.abs(tons) >= 1000) {
    return `${(tons / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kt`;
  }
  return `${tons.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} t`;
}

function formatFobMillions(fobUsd: number): string {
  const abs = Math.abs(fobUsd);
  const sign = fobUsd < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}US$ ${(abs / 1_000_000_000).toLocaleString('pt-BR', {
      maximumFractionDigits: 2,
    })} Bi`;
  }
  return `${sign}US$ ${(abs / 1_000_000).toLocaleString('pt-BR', {
    maximumFractionDigits: 1,
  })} M`;
}

export const ObservatoryView: React.FC<ObservatoryViewProps> = ({
  comexData,
  comexLoading,
  comexError,
  comexFallbackNotice,
  urlWarnings,
  onDismissUrlWarnings,
  mode,
  family,
  selectedProducts,
  periodFrom,
  periodTo,
  monthDetail,
  includePreviousPeriod,
  regionFilter,
  modalFilter,
  searchQuery,
  shareUrl,
  uploadedRows,
  uploadedProductionRows,
  uploadedBunkerRows,
  uploadedLabel,
  cameraPreset,
  highlightedCorridorId,
  highlightedChokepointId,
  onCameraPresetChange,
  onRegionFilterChange,
  onModalFilterChange,
  onSearchQueryChange,
  onSelectReferenceYear,
  onApplyPreset,
  onActivateMonthlyDetail,
  onClearMapHighlights,
  onModeChange,
  onFamilyChange,
  onToggleProduct,
  onClearProductSelection,
  onPeriodFromChange,
  onPeriodToChange,
  onMonthDetailChange,
  onIncludePreviousPeriodChange,
  onFetchComex,
  onReturnToMainView,
  isMainView,
  onGoToSources,
  onGoToCorridors,
  onCreateDossierFromRow,
}) => {
  const [dataLayer, setDataLayer] = useState<DataLayerFilter>('comex_api');
  const [directionTableFilter, setDirectionTableFilter] = useState<'all' | 'import' | 'export'>(
    'all',
  );
  const [bunkerSliceOpen, setBunkerSliceOpen] = useState(false);
  const [selectedFlow, setSelectedFlow] = useState<TradeFlowRecord | null>(null);
  const [selectedCorridorObj, setSelectedCorridorObj] = useState<GlobalCountryCorridor | null>(
    null,
  );
  const [copiedFeedback, setCopiedFeedback] = useState<'link' | 'citation' | null>(null);
  const [showComparativeHint, setShowComparativeHint] = useState(true);
  const mapSectionRef = useRef<HTMLDivElement>(null);

  const familyProducts = useMemo(() => {
    const pool =
      family === 'all'
        ? COMEX_QUERYABLE_PRODUCTS
        : COMEX_QUERYABLE_PRODUCTS.filter((id) => ENERGY_PRODUCTS[id].familyId === family);
    return pool.map((id) => ENERGY_PRODUCTS[id]);
  }, [family]);

  // Se houver exatamente 1 produto selecionado na consulta ou no filtro, exibe métricas específicas desse produto
  const activeSingleProduct: EnergyProductId | null = useMemo(() => {
    if (selectedProducts.length === 1) return selectedProducts[0];
    if (family === 'crude') return 'crude_oil';
    return null;
  }, [selectedProducts, family]);

  const apiRows = useMemo(
    () => (comexData?.rows || []).filter((r) => !r.nonAdditive),
    [comexData],
  );
  const validUploadedRows = useMemo(
    () => uploadedRows.filter((r) => !r.nonAdditive),
    [uploadedRows],
  );

  // Reconciliação automática: protege contra soma dupla quando há Comex + ANP carregados simultaneamente
  const reconciliation = useMemo(
    () => reconcileCommercialAndEnrichment(apiRows, validUploadedRows),
    [apiRows, validUploadedRows],
  );

  // Em modo 'reconciled', a tabela exibe os registros da planilha ao lado do Comex para cruzamento,
  // mas os KPIs SEMPRE totalizam apenas a base primária (Comex Stat) para evitar dupla contagem.
  const activeTableRows = useMemo(() => {
    if (dataLayer === 'uploaded') return validUploadedRows;
    if (dataLayer === 'reconciled') return [...validUploadedRows, ...apiRows];
    return apiRows;
  }, [apiRows, validUploadedRows, dataLayer]);

  const activeMetricRows = useMemo(() => {
    if (dataLayer === 'uploaded') return validUploadedRows;
    return apiRows;
  }, [apiRows, validUploadedRows, dataLayer]);

  const filterPredicate = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (row: TradeFlowRecord) => {
      if (family !== 'all' && row.familyId && row.familyId !== family) return false;
      if (
        selectedProducts.length > 0 &&
        row.productId &&
        !selectedProducts.includes(row.productId)
      ) {
        return false;
      }
      if (regionFilter !== 'all' && row.regionId !== regionFilter) return false;
      if (modalFilter !== 'all' && row.modalType !== modalFilter) return false;
      if (mode === 'comparative' && directionTableFilter !== 'all' && row.flow !== directionTableFilter) {
        return false;
      }
      if (!q) return true;
      return (
        row.country.toLowerCase().includes(q) ||
        row.urf.toLowerCase().includes(q) ||
        row.mappedTerminal.toLowerCase().includes(q) ||
        (row.corridorName || '').toLowerCase().includes(q) ||
        (row.importerName || '').toLowerCase().includes(q) ||
        (row.productLabel || '').toLowerCase().includes(q) ||
        (row.ncm || '').toLowerCase().includes(q)
      );
    };
  }, [family, selectedProducts, regionFilter, modalFilter, mode, directionTableFilter, searchQuery]);

  const filteredTableRows = useMemo(
    () => activeTableRows.filter(filterPredicate),
    [activeTableRows, filterPredicate],
  );

  const filteredMetricRows = useMemo(
    () => activeMetricRows.filter(filterPredicate),
    [activeMetricRows, filterPredicate],
  );

  const summary = useMemo(() => {
    const totalKg = filteredMetricRows.reduce((s, r) => s + r.netKg, 0);
    const totalTons = totalKg / 1000;
    const totalBbl = filteredMetricRows.reduce((s, r) => s + r.volumeBbl, 0);
    const totalGasMm3 = filteredMetricRows.reduce((s, r) => s + (r.volumeGasMm3 || 0), 0);
    const totalM3Est = filteredMetricRows.reduce((s, r) => s + (r.volumeM3Estimated || 0), 0);
    const totalFob = filteredMetricRows.reduce((s, r) => s + r.fobUsd, 0);
    const weightedFobTon = computeWeightedUnitValue(totalFob, totalTons);
    const weightedFobBbl = computeWeightedUnitValue(totalFob, totalBbl);

    const uniqueCountries = new Set(filteredMetricRows.map((r) => r.country)).size;
    const uniqueRegions = new Set(
      filteredMetricRows.map((r) => r.regionId).filter((v): v is CorridorRegionId => Boolean(v)),
    ).size;
    const uniqueImporters = new Set(
      [...filteredMetricRows, ...validUploadedRows]
        .map((r) => r.importerName)
        .filter((v): v is string => Boolean(v)),
    ).size;

    const byFamilyMap = {
      crude: { tons: 0, fobUsd: 0, records: 0 },
      natural_gas: { tons: 0, fobUsd: 0, records: 0 },
      fuels: { tons: 0, fobUsd: 0, records: 0 },
    };

    const byProductMap: Record<
      string,
      {
        productId: EnergyProductId;
        tons: number;
        fobUsd: number;
        records: number;
        volumeBbl: number;
        volumeM3Estimated: number;
        volumeGasMm3: number;
      }
    > = {};

    filteredMetricRows.forEach((r) => {
      const fam = r.familyId || 'crude';
      byFamilyMap[fam].tons += r.netKg / 1000;
      byFamilyMap[fam].fobUsd += r.fobUsd;
      byFamilyMap[fam].records += 1;

      const pid = r.productId || 'crude_oil';
      if (!byProductMap[pid]) {
        byProductMap[pid] = {
          productId: pid,
          tons: 0,
          fobUsd: 0,
          records: 0,
          volumeBbl: 0,
          volumeM3Estimated: 0,
          volumeGasMm3: 0,
        };
      }
      byProductMap[pid].tons += r.netKg / 1000;
      byProductMap[pid].fobUsd += r.fobUsd;
      byProductMap[pid].records += 1;
      byProductMap[pid].volumeBbl += r.volumeBbl;
      byProductMap[pid].volumeM3Estimated += r.volumeM3Estimated || 0;
      byProductMap[pid].volumeGasMm3 += r.volumeGasMm3 || 0;
    });

    const importTons = filteredMetricRows
      .filter((r) => r.flow === 'import')
      .reduce((s, r) => s + r.netKg / 1000, 0);
    const exportTons = filteredMetricRows
      .filter((r) => r.flow === 'export')
      .reduce((s, r) => s + r.netKg / 1000, 0);
    const importFob = filteredMetricRows
      .filter((r) => r.flow === 'import')
      .reduce((s, r) => s + r.fobUsd, 0);
    const exportFob = filteredMetricRows
      .filter((r) => r.flow === 'export')
      .reduce((s, r) => s + r.fobUsd, 0);

    return {
      totalKg,
      totalTons,
      totalBbl,
      totalGasMm3,
      totalM3Est,
      totalFob,
      weightedFobTon,
      weightedFobBbl,
      uniqueCountries,
      uniqueRegions,
      uniqueImporters,
      byFamily: byFamilyMap,
      byProduct: Object.values(byProductMap).sort((a, b) => b.fobUsd - a.fobUsd),
      importTons,
      exportTons,
      balanceTons: exportTons - importTons,
      importFob,
      exportFob,
      balanceFob: exportFob - importFob,
    };
  }, [filteredMetricRows, validUploadedRows]);

  // Oferta aparente simplificada — calculada APENAS quando há planilhas ANP/EPE de produção carregadas
  const apparentSupplyRows = useMemo(() => {
    if (uploadedProductionRows.length === 0) return [];
    const prodByProduct: Record<string, { tons: number; period: string }> = {};
    for (const row of uploadedProductionRows) {
      if (!prodByProduct[row.productId]) {
        prodByProduct[row.productId] = { tons: 0, period: row.periodLabel };
      }
      prodByProduct[row.productId].tons += row.productionTons;
    }

    return Object.entries(prodByProduct).map(([pid, info]) => {
      const productId = pid as EnergyProductId;
      const importsTons = apiRows
        .filter((r) => r.productId === productId && r.flow === 'import')
        .reduce((s, r) => s + r.netKg / 1000, 0);
      const exportsTons = apiRows
        .filter((r) => r.productId === productId && r.flow === 'export')
        .reduce((s, r) => s + r.netKg / 1000, 0);

      return computeApparentSupply({
        productId,
        periodLabel: `${periodFrom} a ${periodTo} (Produção: ${info.period})`,
        productionTons: info.tons,
        importsTons,
        exportsTons,
      });
    });
  }, [uploadedProductionRows, apiRows, periodFrom, periodTo]);

  // Gráfico por país — usa Massa (kt) ou Valor FOB (US$ M) de forma homogênea
  const [chartMetric, setChartMetric] = useState<'fob' | 'tons'>('fob');

  const chartByCountry = useMemo(() => {
    const agg: Record<string, { country: string; fobUsd: number; tons: number }> = {};
    filteredMetricRows.forEach((r) => {
      if (!agg[r.country]) {
        agg[r.country] = { country: r.country, fobUsd: 0, tons: 0 };
      }
      agg[r.country].fobUsd += r.fobUsd;
      agg[r.country].tons += r.netKg / 1000;
    });
    return Object.values(agg)
      .map((item) => ({
        country: item.country.length > 18 ? `${item.country.slice(0, 17)}…` : item.country,
        fullCountry: item.country,
        metricValue:
          chartMetric === 'fob'
            ? Number((item.fobUsd / 1_000_000).toFixed(2))
            : Number((item.tons / 1000).toFixed(2)),
      }))
      .sort((a, b) => b.metricValue - a.metricValue)
      .slice(0, 8);
  }, [filteredMetricRows, chartMetric]);

  const activeHighlightLabel = useMemo(() => {
    if (highlightedCorridorId) {
      const c = GLOBAL_COUNTRY_CORRIDORS.find((item) => item.id === highlightedCorridorId);
      return c ? `Corredor em destaque: ${c.name} (${c.hubName})` : null;
    }
    if (highlightedChokepointId) {
      const cp = MARITIME_CHOKEPOINTS.find((item) => item.id === highlightedChokepointId);
      return cp ? `Chokepoint em destaque: ${cp.name}` : null;
    }
    if (selectedCorridorObj) {
      return `Corredor selecionado: ${selectedCorridorObj.name}`;
    }
    return null;
  }, [highlightedCorridorId, highlightedChokepointId, selectedCorridorObj]);

  const handleFocusRowOnMap = (row: TradeFlowRecord) => {
    setSelectedFlow(row);
    const region = row.regionId
      ? GLOBAL_REGIONS.find((r) => r.id === row.regionId)
      : undefined;
    onCameraPresetChange(region?.cameraPreset || 'brazil_global');
    mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  // Correspondência puramente temática dos atalhos (independente do ano/período selecionado)
  const activePresetId = useMemo(() => {
    const sortedSel = [...selectedProducts].sort().join(',');
    const match = MARKET_QUESTION_PRESETS.find(
      (p) =>
        p.mode === mode &&
        p.family === family &&
        [...p.products].sort().join(',') === sortedSel &&
        p.monthDetail === monthDetail,
    );
    return match?.id || null;
  }, [mode, family, selectedProducts, monthDetail]);

  const activeReferenceYear = useMemo(() => {
    const matchFrom = periodFrom.match(/^(\d{4})-01$/);
    const matchTo = periodTo.match(/^(\d{4})-12$/);
    if (matchFrom && matchTo && matchFrom[1] === matchTo[1]) {
      return Number(matchFrom[1]);
    }
    return null;
  }, [periodFrom, periodTo]);

  const deterministicSummary = useMemo(
    () =>
      buildDeterministicMarketSummary({
        rows: filteredMetricRows,
        mode,
        periodFrom,
        periodTo,
        status: comexData?.status,
      }),
    [filteredMetricRows, mode, periodFrom, periodTo, comexData?.status],
  );

  const timeSeriesData = useMemo(
    () => buildTimeSeriesData(filteredMetricRows),
    [filteredMetricRows],
  );

  const activeRegionLabel = useMemo(() => {
    if (regionFilter === 'all') return undefined;
    return GLOBAL_REGIONS.find((r) => r.id === regionFilter)?.name || regionFilter;
  }, [regionFilter]);

  const activeModalLabel = useMemo(() => {
    if (modalFilter === 'maritime') return 'Marítimo';
    if (modalFilter === 'pipeline') return 'Gasoduto terrestre';
    return undefined;
  }, [modalFilter]);

  const activeSourceLabel = useMemo(() => {
    if (dataLayer === 'uploaded' && uploadedLabel) {
      return `Planilha importada (${uploadedLabel})`;
    }
    if (dataLayer === 'reconciled' && uploadedLabel) {
      return `Comex Stat / MDIC + Reconciliação (${uploadedLabel})`;
    }
    return 'Comex Stat / MDIC';
  }, [dataLayer, uploadedLabel]);

  const dataFreshnessMeta = useMemo(() => {
    if (comexError) {
      return {
        label: 'Indisponível / erro de comunicação',
        className: 'bg-red-50 border-red-200 text-red-800',
      };
    }
    if (comexFallbackNotice) {
      return comexFallbackNotice.isStale
        ? {
            label: 'Snapshot local idêntico (desatualizado >24h)',
            className: 'bg-amber-50 border-amber-300 text-amber-900',
          }
        : {
            label: 'Snapshot local idêntico (consulta anterior)',
            className: 'bg-amber-50 border-amber-200 text-amber-900',
          };
    }
    if (!comexData) {
      return {
        label: comexLoading ? 'Consultando fonte oficial...' : 'Aguardando consulta',
        className: 'bg-slate-50 border-slate-200 text-slate-600',
      };
    }
    if (comexData.status === 'partial_coverage') {
      return {
        label: 'Cobertura parcial (Comex Stat/MDIC)',
        className: 'bg-amber-50 border-amber-200 text-amber-900',
      };
    }
    if (comexData.status === 'zero_observed') {
      return {
        label: 'Ausência efetiva de registros (zero observado)',
        className: 'bg-slate-100 border-slate-200 text-slate-700',
      };
    }
    if (comexData.cached) {
      return {
        label: 'Cache recente do servidor (≤15 min)',
        className: 'bg-sky-50 border-sky-200 text-sky-900',
      };
    }
    return {
      label: 'Dados diretos da fonte (Comex Stat/MDIC)',
      className: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    };
  }, [comexError, comexFallbackNotice, comexData, comexLoading]);

  const recommendedCitation = useMemo(
    () =>
      buildRecommendedCitation({
        mode,
        family,
        products: selectedProducts,
        periodFrom,
        periodTo,
        monthDetail,
        regionLabel: activeRegionLabel,
        modalLabel: activeModalLabel,
        countryFilter: searchQuery.trim() || undefined,
        sourceName: activeSourceLabel,
        fetchedAt: comexData?.fetchedAt,
        shareUrl,
      }),
    [
      mode,
      family,
      selectedProducts,
      periodFrom,
      periodTo,
      monthDetail,
      activeRegionLabel,
      activeModalLabel,
      searchQuery,
      activeSourceLabel,
      comexData?.fetchedAt,
      shareUrl,
    ],
  );

  const filtersSummaryLabel = useMemo(() => {
    const famLabel = family === 'all' ? 'Todas (3 famílias)' : ENERGY_FAMILIES[family].name;
    const prodLabel =
      selectedProducts.length > 0
        ? selectedProducts.map((p) => ENERGY_PRODUCTS[p]?.shortName || p).join(', ')
        : 'Todos da família';
    const regLabel = activeRegionLabel || 'Todas as regiões';
    const modLabel = activeModalLabel || 'Todos os modais';
    const countryPart = searchQuery.trim() ? ` | Busca: ${searchQuery.trim()}` : '';
    return `Família: ${famLabel} | Produtos: ${prodLabel} | Região: ${regLabel} | Modal: ${modLabel} | Mensal: ${monthDetail ? 'Sim' : 'Não'}${countryPart}`;
  }, [family, selectedProducts, activeRegionLabel, activeModalLabel, monthDetail, searchQuery]);

  const copyToClipboard = async (text: string, kind: 'link' | 'citation') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedFeedback(kind);
      setTimeout(() => setCopiedFeedback((prev) => (prev === kind ? null : prev)), 2400);
    } catch {
      // Silencia indisponibilidade de clipboard em navegadores restritos
    }
  };

  const buildCurrentExportMeta = () => {
    const dirLabel =
      mode === 'comparative' ? 'Comparativo' : mode === 'export' ? 'Exportação' : 'Importação';
    return {
      period: `${periodFrom} a ${periodTo}`,
      direction: dirLabel,
      extractedAt: comexData?.fetchedAt,
      sourceName: activeSourceLabel,
      dataStatusLabel: dataFreshnessMeta.label,
      filtersSummary: filtersSummaryLabel,
      citation: recommendedCitation,
      shareUrl,
    };
  };

  const handleExportCsv = () => {
    const csv = buildFlowsCsv(filteredTableRows, buildCurrentExportMeta());
    triggerBrowserDownload(
      csv,
      `observatorio-fluxos-${mode}-${periodFrom}_${periodTo}.csv`,
      'text/csv;charset=utf-8;',
    );
  };

  const handleExportMetadataTxt = () => {
    const txt = buildExportMetadataText(buildCurrentExportMeta(), filteredTableRows.length);
    triggerBrowserDownload(
      txt,
      `observatorio-fluxos-${mode}-${periodFrom}_${periodTo}-metadados.txt`,
      'text/plain;charset=utf-8;',
    );
  };

  const handleExportJson = () => {
    const json = buildFlowsJson(filteredTableRows, buildCurrentExportMeta());
    triggerBrowserDownload(
      json,
      `observatorio-fluxos-${mode}-${periodFrom}_${periodTo}.json`,
      'application/json;charset=utf-8;',
    );
  };

  const bunkerTotals = useMemo(() => {
    const tons = uploadedBunkerRows.reduce((s, r) => s + r.netKg / 1000, 0);
    const fob = uploadedBunkerRows.reduce((s, r) => s + r.fobUsd, 0);
    return { tons, fob, count: uploadedBunkerRows.length };
  }, [uploadedBunkerRows]);

  const queryStatus = comexData?.status;

  return (
    <div className="space-y-7">
      {/* Cabeçalho analítico, ecossistema externo, famílias e controles Comex Stat */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
              <span>Ecossistema:</span>
              {ECOSYSTEM_PILLARS.map((pillar, idx) => (
                <React.Fragment key={pillar.id}>
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  {pillar.active ? (
                    <span className="font-semibold text-sky-900">{pillar.name}</span>
                  ) : (
                    <a
                      href={pillar.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-slate-600 hover:text-sky-800 hover:underline"
                    >
                      {pillar.name}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </React.Fragment>
              ))}
            </div>
            <button
              type="button"
              onClick={onReturnToMainView}
              className="text-left group block"
              title="Voltar à página principal do Observatório"
            >
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 group-hover:text-sky-900 group-hover:underline underline-offset-4">
                {BRAND_IDENTITY.fullName}
              </h1>
            </button>
            <p className="text-xs text-slate-500">
              <span className="font-medium text-slate-700">{BRAND_IDENTITY.subtitle}</span> ·{' '}
              <span className="italic">{BRAND_IDENTITY.englishName}</span> · Catálogo NCM{' '}
              <span className="font-mono">{NCM_CATALOG_METADATA.version}</span>
            </p>
            {!isMainView && (
              <button
                type="button"
                onClick={onReturnToMainView}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-800 hover:text-sky-950 hover:underline underline-offset-2 pt-0.5"
              >
                <ArrowLeft className="w-3 h-3" />
                Voltar à página principal
              </button>
            )}
          </div>

          {/* Controles de Direção / Período / Ações */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex items-center p-1 bg-slate-100 rounded-md border border-slate-200"
              role="group"
              aria-label="Modo de fluxo comercial"
            >
              {(
                [
                  ['import', 'Importação'],
                  ['export', 'Exportação'],
                  ['comparative', 'Comparativo'],
                ] as [ComexQueryMode, string][]
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onModeChange(m)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    mode === m
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <label className="text-slate-500" htmlFor="period-from">
                De
              </label>
              <input
                id="period-from"
                type="month"
                value={periodFrom}
                onChange={(e) => onPeriodFromChange(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-200 rounded-md font-mono text-xs text-slate-800 bg-white focus:outline-none focus:border-sky-600"
              />
              <label className="text-slate-500" htmlFor="period-to">
                até
              </label>
              <input
                id="period-to"
                type="month"
                value={periodTo}
                onChange={(e) => onPeriodToChange(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-200 rounded-md font-mono text-xs text-slate-800 bg-white focus:outline-none focus:border-sky-600"
              />
            </div>

            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 px-1.5 py-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={monthDetail}
                onChange={(e) => onMonthDetailChange(e.target.checked)}
                className="rounded border-slate-300 text-sky-700 focus:ring-sky-600"
              />
              Mensal
            </label>

            <label
              className="inline-flex items-center gap-1.5 text-xs text-slate-600 px-1.5 py-1 cursor-pointer select-none"
              title="Compara massa líquida e valor FOB contra o mesmo intervalo do ano anterior no Comex Stat"
            >
              <input
                type="checkbox"
                checked={includePreviousPeriod}
                onChange={(e) => onIncludePreviousPeriodChange(e.target.checked)}
                className="rounded border-slate-300 text-sky-700 focus:ring-sky-600"
              />
              Comparar ano anterior
            </label>

            <button
              type="button"
              onClick={onFetchComex}
              disabled={comexLoading}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-sky-800 text-white rounded-md hover:bg-sky-900 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${comexLoading ? 'animate-spin' : ''}`} />
              {comexLoading
                ? mode === 'comparative'
                  ? 'Consultando IMP + EXP...'
                  : 'Consultando MDIC...'
                : 'Consultar Comex Stat'}
            </button>

            <button
              type="button"
              onClick={onGoToSources}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              Subir Planilha ANP
            </button>
          </div>
        </div>

        {/* Seletor de Famílias (3 famílias) + Produtos Múltiplos sem duplicação + Recorte Bunker */}
        <div className="pt-3 border-t border-slate-100 space-y-2.5 text-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-slate-500 mr-1 font-medium">Família:</span>
              <button
                type="button"
                onClick={() => onFamilyChange('all')}
                className={`px-2.5 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  family === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                Todas (3 famílias)
              </button>
              {ENERGY_FAMILY_LIST.map((fam) => (
                <button
                  key={fam.id}
                  type="button"
                  onClick={() => onFamilyChange(fam.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    family === fam.id
                      ? 'bg-sky-800 text-white'
                      : 'bg-slate-100 text-slate-700 hover:text-slate-900'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: family === fam.id ? '#ffffff' : fam.color }}
                  />
                  {fam.name}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-slate-500">Base ativa:</span>
              {(
                [
                  ['comex_api', `Comex Stat (${apiRows.length})`],
                  ['uploaded', `Upload (${validUploadedRows.length})`],
                  ...(validUploadedRows.length > 0
                    ? [['reconciled', 'Reconciliação (sem soma dupla)'] as [DataLayerFilter, string]]
                    : []),
                ] as [DataLayerFilter, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setDataLayer(key)}
                  className={`px-2 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    dataLayer === key
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Produtos individuais (seleção múltipla sem duplicação) + Recorte Bunker separado */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-slate-500 mr-1">Produtos (NCM):</span>
            <button
              type="button"
              onClick={onClearProductSelection}
              className={`px-2 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 border ${
                selectedProducts.length === 0
                  ? 'bg-sky-50 border-sky-300 text-sky-900'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              Todos da seleção ({familyProducts.length})
            </button>
            {familyProducts.map((prod) => {
              const active = selectedProducts.includes(prod.id);
              return (
                <button
                  key={prod.id}
                  type="button"
                  onClick={() => onToggleProduct(prod.id)}
                  className={`px-2 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 border ${
                    active
                      ? 'bg-sky-800 border-sky-800 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                  title={`${prod.name} · NCM ${prod.formattedNcm}`}
                >
                  {prod.shortName}{' '}
                  <span className={`font-mono text-[10px] ${active ? 'text-sky-100' : 'text-slate-400'}`}>
                    {prod.id === 'lpg' ? '4 NCMs' : prod.formattedNcm}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setBunkerSliceOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 border ${
                bunkerSliceOpen || uploadedBunkerRows.length > 0
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : 'bg-white border-dashed border-slate-300 text-slate-600 hover:bg-slate-50'
              }`}
              title="Recorte analítico separado de uso marítimo — nunca somado ao consolidado geral"
            >
              <Ship className="w-3 h-3" />
              Recorte Bunker (ANP · não aditivo{uploadedBunkerRows.length > 0 ? `: ${uploadedBunkerRows.length}` : ''})
            </button>
          </div>
          {/* Perguntas de Mercado em 1 Clique + Ano de referência independente */}
          <div className="pt-2 border-t border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-slate-500 mr-1 font-medium">Perguntas rápidas:</span>
              {MARKET_QUESTION_PRESETS.map((preset) => {
                const isActive = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onApplyPreset(preset)}
                    title={`${preset.question} (preserva o período selecionado)`}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 border ${
                      isActive
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1 shrink-0">
              <span className="text-slate-500 mr-1 font-medium">Ano de ref.:</span>
              {AVAILABLE_REFERENCE_YEARS.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => onSelectReferenceYear(yr)}
                  disabled={comexLoading}
                  title={`Aplicar período anual ${yr}-01 a ${yr}-12 mantendo os filtros temáticos ativos`}
                  className={`px-2 py-0.5 rounded font-mono text-[11px] transition-colors border ${
                    activeReferenceYear === yr
                      ? 'bg-sky-800 border-sky-800 text-white font-semibold'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {yr}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Metadados da consulta, indicador de integridade da fonte, compartilhamento e exportações */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 font-mono tabular-nums pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded border font-sans text-[11px] font-medium ${dataFreshnessMeta.className}`}
            >
              {dataFreshnessMeta.label}
            </span>
            <span>
              {comexData ? (
                <>
                  <a
                    href={comexData.sourceUrl || 'https://comexstat.mdic.gov.br/pt/geral'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-sky-800 hover:underline mr-1"
                  >
                    Comex Stat/MDIC
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                  · Período {comexData.query.from} a {comexData.query.to} ·{' '}
                  {comexData.query.selectedProducts.length} prod. · Extração{' '}
                  {new Date(comexData.fetchedAt).toLocaleString('pt-BR')}
                  {comexData.snapshotHash && (
                    <> · SHA-256 {comexData.snapshotHash.slice(0, 12)}</>
                  )}
                </>
              ) : comexError ? (
                'Sem dados exibidos para o recorte atual'
              ) : (
                'Aguardando consulta à última base pública disponível do Comex Stat/MDIC'
              )}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 font-sans">
            {uploadedLabel && (
              <span className="text-emerald-800 font-medium mr-1">Upload ativo: {uploadedLabel}</span>
            )}
            <button
              type="button"
              onClick={() => void copyToClipboard(shareUrl, 'link')}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded hover:bg-slate-100 transition-colors"
              title="Copiar URL pública com os filtros analíticos ativos (sem dados privados)"
            >
              {copiedFeedback === 'link' ? (
                <>
                  <Check className="w-3 h-3 text-emerald-700" />
                  <span className="text-emerald-800">Link copiado</span>
                </>
              ) : (
                <>
                  <Link2 className="w-3 h-3" />
                  Copiar link
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => void copyToClipboard(recommendedCitation, 'citation')}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded hover:bg-slate-100 transition-colors"
              title="Copiar citação bibliográfica recomendada para relatórios e estudos"
            >
              {copiedFeedback === 'citation' ? (
                <>
                  <Check className="w-3 h-3 text-emerald-700" />
                  <span className="text-emerald-800">Citação copiada</span>
                </>
              ) : (
                <>
                  <Quote className="w-3 h-3" />
                  Copiar citação
                </>
              )}
            </button>
            {filteredTableRows.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  title="Exportar tabela pura em CSV (RFC 4180, UTF-8 BOM, cabeçalho na linha 1, pronto para Excel e BI)"
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded hover:bg-slate-100"
                >
                  <Download className="w-3 h-3" />
                  CSV (BI)
                </button>
                <button
                  type="button"
                  onClick={handleExportMetadataTxt}
                  title="Exportar metadados da consulta, autoria, responsabilidade institucional e citação bibliográfica (.txt)"
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded hover:bg-slate-100"
                >
                  <Download className="w-3 h-3" />
                  Metadados (.txt)
                </button>
                <button
                  type="button"
                  onClick={handleExportJson}
                  title="Exportar registros estruturados em JSON com metadados, autoria e citação separados"
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded hover:bg-slate-100"
                >
                  <Download className="w-3 h-3" />
                  JSON
                </button>
              </>
            )}
          </div>
        </div>

        {/* Aviso informativo sobre a visão inicial em Modo Comparativo (IMP x EXP) */}
        {mode === 'comparative' && showComparativeHint && (
          <div className="p-3 bg-sky-50/70 border border-sky-200 rounded-md flex items-start justify-between gap-3 text-xs text-sky-950">
            <div className="flex items-start gap-2">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-sky-800" />
              <div className="space-y-1">
                <div className="leading-relaxed">
                  <span className="font-semibold">
                    Modo Comparativo (Importação × Exportação) ativo por padrão:
                  </span>{' '}
                  exibe simultaneamente as compras brasileiras (ex.: diesel, GNL e África Atlântica)
                  e as vendas ao exterior (ex.: petróleo bruto para China, Japão, Indonésia e demais
                  mercados), sempre separadas por produto (NCM) e sentido comercial. Como a consulta
                  abrange as duas direções no Comex Stat/MDIC, o primeiro carregamento sem cache
                  pode levar alguns segundos extras.
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="text-sky-800">Prefere isolar um único sentido?</span>
                  <button
                    type="button"
                    onClick={() => onModeChange('import')}
                    className="px-2 py-0.5 rounded bg-white border border-sky-300 text-sky-900 font-medium hover:bg-sky-100 transition-colors"
                  >
                    Ver somente Importação
                  </button>
                  <button
                    type="button"
                    onClick={() => onModeChange('export')}
                    className="px-2 py-0.5 rounded bg-white border border-sky-300 text-sky-900 font-medium hover:bg-sky-100 transition-colors"
                  >
                    Ver somente Exportação
                  </button>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowComparativeHint(false)}
              className="p-1 text-sky-700 hover:text-sky-950 shrink-0"
              aria-label="Dispensar aviso sobre Modo Comparativo"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Aviso de validação de URL compartilhada (quando parâmetros inválidos foram saneados) */}
        {urlWarnings.length > 0 && (
          <div className="p-3 bg-sky-50/80 border border-sky-200 rounded-md flex items-start justify-between gap-3 text-xs text-sky-950">
            <div className="flex items-start gap-2">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-sky-800" />
              <div className="space-y-0.5">
                <div className="font-semibold">Ajuste automático de parâmetros da URL</div>
                <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-sky-900">
                  {urlWarnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </div>
            </div>
            <button
              type="button"
              onClick={onDismissUrlWarnings}
              className="p-1 text-sky-700 hover:text-sky-950 shrink-0"
              aria-label="Dispensar aviso de URL"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Fallback estrito: apenas quando existe snapshot local com correspondência exata aos filtros */}
        {comexFallbackNotice && (
          <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-950">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <div className="space-y-0.5">
                <div className="font-semibold">
                  {comexFallbackNotice.origin === 'embedded'
                    ? 'Edição estática — exibindo a extração oficial incorporada a esta edição'
                    : comexFallbackNotice.isStale
                      ? 'Dados recuperados de consulta anterior (desatualizados >24h)'
                      : 'Dados recuperados de consulta anterior idêntica'}{' '}
                  — extração de {new Date(comexFallbackNotice.savedAt).toLocaleString('pt-BR')}
                </div>
                <p className="text-[11px] text-amber-900">
                  {comexFallbackNotice.origin === 'embedded' ? (
                    <>
                      A consulta direta ao Comex Stat/MDIC exige o componente de servidor, que não
                      está ativo nesta hospedagem estática. Os registros abaixo são a extração real
                      do Comex Stat/MDIC incorporada a esta edição, correspondente exatamente aos
                      filtros ativos (família, produtos/NCM, período, direção e granularidade) —
                      sem reextração histórica simulada.
                    </>
                  ) : (
                    <>
                      A consulta direta ao Comex Stat/MDIC falhou ({comexFallbackNotice.reason}).
                      Os registros preservados abaixo correspondem exatamente aos filtros ativos
                      (família, produtos/NCM, período, direção e granularidade) — sem reextração
                      histórica simulada.
                    </>
                  )}
                  {comexFallbackNotice.snapshotHash && (
                    <span className="font-mono ml-1">
                      [Hash SHA-256: {comexFallbackNotice.snapshotHash.slice(0, 12)}]
                    </span>
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onFetchComex}
              disabled={comexLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium bg-white border border-amber-300 text-amber-950 rounded hover:bg-amber-100 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3 h-3 ${comexLoading ? 'animate-spin' : ''}`} />
              Tentar consulta direta
            </button>
          </div>
        )}

        {/* Estados diferenciados: erro de fonte vs cobertura parcial vs zero observado */}
        {comexError && (
          <div className="p-3.5 bg-red-50 border border-red-200 rounded-md flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs text-red-900">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" />
              <div className="space-y-1">
                <div className="font-semibold">
                  Consulta indisponível — erro de comunicação com a fonte externa (Comex Stat/MDIC)
                </div>
                <p>{comexError}</p>
                <p className="text-[11px] text-red-800">
                  A indisponibilidade da fonte externa <strong>não</strong> indica ausência de
                  movimentação comercial. Nenhum dado de outro período ou produto foi exibido em
                  substituição.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onFetchComex}
              disabled={comexLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium bg-white border border-red-300 text-red-900 rounded hover:bg-red-100 whitespace-nowrap shrink-0 self-start"
            >
              <RefreshCw className={`w-3 h-3 ${comexLoading ? 'animate-spin' : ''}`} />
              Tentar novamente
            </button>
          </div>
        )}

        {!comexError && queryStatus === 'zero_observed' && (
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-md flex items-start gap-2 text-xs text-slate-700">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-slate-500" />
            <div>
              <span className="font-semibold text-slate-900">Ausência efetiva de registros (zero comercial observado):</span>{' '}
              a consulta à API oficial do Comex Stat concluiu sem erros de comunicação, porém não há
              operações declaradas para o recorte (produto/direção/período) selecionado.
            </div>
          </div>
        )}

        {!comexError && comexData && comexData.coverageWarnings.length > 0 && (
          <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-md space-y-1 text-xs text-amber-950">
            <div className="flex items-center gap-1.5 font-semibold">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              <span>Notas metodológicas e de cobertura fiscal do recorte</span>
            </div>
            <ul className="list-disc pl-5 space-y-0.5 text-[11px] text-amber-900">
              {comexData.coverageWarnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Banner de reconciliação (proteção explícita contra soma dupla Comex + ANP) */}
        {reconciliation && (
          <div className="p-3 bg-sky-50/70 border border-sky-200 rounded-md flex flex-col md:flex-row md:items-center justify-between gap-2 text-xs text-sky-950">
            <div className="space-y-0.5">
              <div className="font-semibold flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5 text-sky-800" />
                <span>Reconciliação de Fontes Ativa (Proteção contra Dupla Contagem)</span>
              </div>
              <p className="text-[11px] text-sky-900">{reconciliation.overlapWarning}</p>
            </div>
            <div className="font-mono text-[11px] tabular-nums whitespace-nowrap shrink-0 text-sky-900">
              Comex: {formatTons(reconciliation.comexTons)} · Upload:{' '}
              {formatTons(reconciliation.uploadedTons)}
              {reconciliation.deltaPct !== null && ` (${reconciliation.deltaPct > 0 ? '+' : ''}${reconciliation.deltaPct}%)`}
            </div>
          </div>
        )}
      </section>

      {/* Recorte Analítico Separado de Bunker (NÃO ADITIVO) */}
      {(bunkerSliceOpen || uploadedBunkerRows.length > 0) && (
        <section className="bg-amber-50/50 border border-amber-200 rounded-lg p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-950">
                <Ship className="w-4 h-4 text-amber-800" />
                <span>Recorte Analítico Separado — Bunker / Combustíveis Marítimos (Não Aditivo)</span>
              </div>
              <p className="text-xs text-amber-900 leading-relaxed max-w-4xl">
                {ENERGY_PRODUCTS.bunker.methodologicalWarning} Sobreposição possível com Óleo
                Combustível (<span className="font-mono">2710.19.22</span>) e Óleo Diesel (
                <span className="font-mono">2710.19.21</span>). Os volumes abaixo são mantidos fora
                dos totais consolidados das 3 famílias.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onGoToSources}
                className="px-2.5 py-1.5 text-xs font-medium bg-white border border-amber-300 text-amber-950 rounded hover:bg-amber-100"
              >
                Importar série ANP Bunker
              </button>
              <button
                type="button"
                onClick={() => setBunkerSliceOpen(false)}
                className="p-1 text-amber-700 hover:text-amber-950"
                aria-label="Fechar painel de bunker"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {uploadedBunkerRows.length > 0 ? (
            <div className="bg-white border border-amber-200 rounded-md p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums text-slate-800">
                <span>
                  Registros ANP Bunker carregados: <strong>{bunkerTotals.count}</strong>
                </span>
                <span>
                  Massa isolada (não somada): <strong>{formatTons(bunkerTotals.tons)}</strong>
                  {bunkerTotals.fob > 0 && ` · ${formatFobMillions(bunkerTotals.fob)}`}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-1.5 pr-3">Período</th>
                      <th className="py-1.5 pr-3">País / Origem-Destino</th>
                      <th className="py-1.5 pr-3">Porto / URF</th>
                      <th className="py-1.5 pr-3 text-right">Massa (t)</th>
                      <th className="py-1.5 text-right">Valor FOB</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {uploadedBunkerRows.slice(0, 12).map((row) => (
                      <tr key={row.id}>
                        <td className="py-1.5 pr-3 font-mono">{row.periodLabel}</td>
                        <td className="py-1.5 pr-3">{row.country}</td>
                        <td className="py-1.5 pr-3">{row.urf}</td>
                        <td className="py-1.5 pr-3 text-right font-mono tabular-nums">
                          {(row.netKg / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}
                        </td>
                        <td className="py-1.5 text-right font-mono tabular-nums">
                          {row.fobUsd > 0 ? formatFobMillions(row.fobUsd) : NOT_CONFIRMED_LABEL}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="text-xs text-amber-900 bg-white/80 border border-amber-200 rounded p-3">
              Nenhuma planilha dedicada de bunker/combustível marítimo (ANP) carregada nesta sessão.
              Na aba <strong>Fontes &amp; Upload</strong>, selecione o tipo{' '}
              <strong>ANP Bunker / Combustíveis Marítimos</strong> para visualizar este recorte sem
              risco de dupla contagem com o Comex Stat.
            </div>
          )}
        </section>
      )}

      {/* Faixa de KPIs Tabulares (Rigor Físico: sem misturar unidades nem médias heterogêneas) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Massa Líquida Primária (+ estimado apenas se produto único) */}
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="text-xs text-slate-500">
              {mode === 'comparative'
                ? 'Massa Líquida Movimentada (IMP + EXP)'
                : activeSingleProduct
                  ? `Massa Líquida (${ENERGY_PRODUCTS[activeSingleProduct].shortName})`
                  : 'Massa Líquida Consolidada (Registros Únicos)'}
            </div>
            <span
              className={`px-1.5 py-0.5 text-[9px] font-mono font-semibold border rounded shrink-0 ${PROVENANCE_STAMP_META['FATO CONFIRMADO'].toneClass}`}
            >
              FATO CONFIRMADO
            </span>
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {comexLoading && filteredMetricRows.length === 0
              ? '—'
              : filteredMetricRows.length === 0
                ? NOT_CONFIRMED_LABEL
                : formatTons(summary.totalTons)}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {activeSingleProduct === 'crude_oil'
              ? `${(summary.totalBbl / 1_000_000).toFixed(2)} Mbbl (ESTIMATIVA DOCUMENTADA · ${CONVERSION_FACTORS.crude_oil.factorPerTon} bbl/t)`
              : activeSingleProduct === 'lng' || activeSingleProduct === 'natural_gas'
                ? `${summary.totalGasMm3.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} Mm³ gás eq. (ESTIMATIVA DOCUMENTADA)`
                : activeSingleProduct && CONVERSION_FACTORS[activeSingleProduct].estimatedUnit === 'm3'
                  ? `${(summary.totalM3Est / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil m³ (ESTIMATIVA DOCUMENTADA)`
                  : comexData?.previousPeriod && comexData.previousPeriod.netKgDeltaPct !== null
                    ? `YoY vs ${comexData.previousPeriod.from}: ${comexData.previousPeriod.netKgDeltaPct > 0 ? '+' : ''}${comexData.previousPeriod.netKgDeltaPct}%`
                    : 'Unid.: t/kt · Base observada (exclui Bunker)'}
          </div>
        </div>

        {/* KPI 2: Valor Comercial FOB + detalhamento por família */}
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="text-xs text-slate-500">
              {mode === 'comparative'
                ? 'Corrente Comercial Total (FOB)'
                : 'Valor Comercial Total (US$ FOB)'}
            </div>
            <span
              className={`px-1.5 py-0.5 text-[9px] font-mono font-semibold border rounded shrink-0 ${PROVENANCE_STAMP_META['FATO CONFIRMADO'].toneClass}`}
            >
              FATO CONFIRMADO
            </span>
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {comexLoading && filteredMetricRows.length === 0
              ? '—'
              : filteredMetricRows.length === 0
                ? NOT_CONFIRMED_LABEL
                : formatFobMillions(summary.totalFob)}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {comexData?.previousPeriod && comexData.previousPeriod.fobUsdDeltaPct !== null
              ? `YoY: ${comexData.previousPeriod.fobUsdDeltaPct > 0 ? '+' : ''}${comexData.previousPeriod.fobUsdDeltaPct}% · ${filteredMetricRows.length} reg.`
              : `Petr. ${formatFobMillions(summary.byFamily.crude.fobUsd)} · Gás ${formatFobMillions(summary.byFamily.natural_gas.fobUsd)} · Comb. ${formatFobMillions(summary.byFamily.fuels.fobUsd)}`}
          </div>
        </div>

        {/* KPI 3: Saldo (se Comparativo) OU Preço Ponderado (se produto único) OU Composição por Família (se múltiplo) */}
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          {mode === 'comparative' ? (
            <>
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs text-slate-500">Saldo Comercial (EXP − IMP)</div>
                <span
                  className={`px-1.5 py-0.5 text-[9px] font-mono font-semibold border rounded shrink-0 ${PROVENANCE_STAMP_META['FATO CONFIRMADO'].toneClass}`}
                >
                  FATO CONFIRMADO
                </span>
              </div>
              <div
                className={`mt-1.5 text-2xl font-bold font-mono tabular-nums ${
                  summary.balanceFob >= 0 ? 'text-emerald-800' : 'text-amber-800'
                }`}
              >
                {filteredMetricRows.length === 0
                  ? NOT_CONFIRMED_LABEL
                  : `${summary.balanceFob >= 0 ? '+' : ''}${formatFobMillions(summary.balanceFob)}`}
              </div>
              <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                Massa: {summary.balanceTons >= 0 ? '+' : ''}
                {formatTons(summary.balanceTons)}
              </div>
            </>
          ) : activeSingleProduct ? (
            <>
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs text-slate-500">
                  Unitário Implícito ({ENERGY_PRODUCTS[activeSingleProduct].shortName})
                </div>
                <span
                  className={`px-1.5 py-0.5 text-[9px] font-mono font-semibold border rounded shrink-0 ${PROVENANCE_STAMP_META['ESTIMATIVA DOCUMENTADA'].toneClass}`}
                >
                  ESTIMATIVA DOCUMENTADA
                </span>
              </div>
              <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-sky-900">
                {summary.weightedFobTon > 0
                  ? `US$ ${summary.weightedFobTon.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}/t`
                  : NOT_CONFIRMED_LABEL}
              </div>
              <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                {activeSingleProduct === 'crude_oil' && summary.weightedFobBbl > 0
                  ? `≈ US$ ${summary.weightedFobBbl.toFixed(2)}/bbl (est., sem frete/seguro)`
                  : 'Unid.: US$/t · FOB total ÷ massa líquida válida'}
              </div>
            </>
          ) : (
            <>
              <div className="text-xs text-slate-500">Composição de Massa por Família (t/kt)</div>
              <div className="mt-1.5 text-sm font-mono tabular-nums space-y-0.5 text-slate-900">
                <div className="flex justify-between">
                  <span className="text-sky-800 font-sans font-medium">Petróleo</span>
                  <span className="font-semibold">{formatTons(summary.byFamily.crude.tons)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-teal-800 font-sans font-medium">Gás Natural</span>
                  <span className="font-semibold">
                    {formatTons(summary.byFamily.natural_gas.tons)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-amber-800 font-sans font-medium">Combustíveis</span>
                  <span className="font-semibold">{formatTons(summary.byFamily.fuels.tons)}</span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* KPI 4: Alcance Geográfico e Empresas */}
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="text-xs text-slate-500">Alcance Geográfico &amp; Empresas</div>
            <span
              className={`px-1.5 py-0.5 text-[9px] font-mono font-semibold border rounded shrink-0 ${PROVENANCE_STAMP_META['FATO CONFIRMADO'].toneClass}`}
            >
              FATO CONFIRMADO
            </span>
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {summary.uniqueCountries} países · {summary.uniqueRegions} reg.
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {summary.uniqueImporters > 0
              ? `${summary.uniqueImporters} empresa(s) nominal(is) via ANP`
              : 'Empresas: Não confirmado no Comex (requer ANP)'}
          </div>
        </div>
      </section>

      {/* Síntese Factual do Recorte (Determinística — estritamente baseada nos registros observados) */}
      {deterministicSummary.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
              Síntese Factual do Recorte (Cálculo Determinístico sobre Registros Observados)
            </h2>
            <span className="text-[11px] text-slate-400">
              Sem inferência causal ou projeção comercial
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {deterministicSummary.map((item) => (
              <div
                key={item.label}
                className="bg-slate-50 border border-slate-200/80 rounded-md p-3 space-y-1"
              >
                <div className="text-[11px] font-semibold text-sky-900">{item.label}</div>
                <p className="text-xs text-slate-700 leading-relaxed">{item.text}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Detalhamento por Produto (obrigatório quando mais de 1 produto está ativo) */}
      {summary.byProduct.length > 1 && (
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Detalhamento por Família e Produto (Massa Líquida, Valor FOB e Unitário Ponderado)
              </h2>
              <p className="text-[11px] text-slate-500">
                Valores unitários calculados separadamente por produto (FOB ÷ massa válida). Volumes
                estimados seguem fatores documentados por produto — jamais misturados entre famílias.
              </p>
            </div>
            <span className="text-[11px] font-mono text-slate-400">
              {summary.byProduct.length} produtos com movimento observado
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-medium">
                  <th className="py-2 px-3">Família · Produto</th>
                  <th className="py-2 px-3">NCM</th>
                  <th className="py-2 px-3 text-right">Massa Líquida</th>
                  <th className="py-2 px-3 text-right">Volume Secundário (Est.)</th>
                  <th className="py-2 px-3 text-right">Valor FOB</th>
                  <th className="py-2 px-3 text-right">FOB Ponderado / t</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.byProduct.map((item) => {
                  const prod = ENERGY_PRODUCTS[item.productId];
                  const fam = ENERGY_FAMILIES[prod.familyId];
                  const weightedTon = computeWeightedUnitValue(item.fobUsd, item.tons);
                  let secVol = '—';
                  if (item.productId === 'crude_oil') {
                    secVol = `${(item.volumeBbl / 1_000_000).toFixed(2)} Mbbl (est.)`;
                  } else if (item.productId === 'lng' || item.productId === 'natural_gas') {
                    secVol = `${item.volumeGasMm3.toFixed(1)} Mm³ eq. (est.)`;
                  } else if (item.volumeM3Estimated > 0) {
                    secVol = `${(item.volumeM3Estimated / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil m³ (est.)`;
                  }
                  return (
                    <tr key={item.productId} className="hover:bg-slate-50">
                      <td className="py-2 px-3">
                        <span
                          className="inline-block w-2 h-2 rounded-full mr-1.5"
                          style={{ backgroundColor: fam.color }}
                        />
                        <span className="text-slate-500">{fam.shortName} · </span>
                        <span className="font-medium text-slate-900">{prod.name}</span>
                      </td>
                      <td className="py-2 px-3 font-mono text-[11px] text-slate-600">
                        {prod.formattedNcm}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums font-medium text-slate-900">
                        {formatTons(item.tons)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-600">
                        {secVol}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-900">
                        {formatFobMillions(item.fobUsd)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-sky-900">
                        {weightedTon > 0 ? `US$ ${weightedTon.toFixed(1)}/t` : NOT_CONFIRMED_LABEL}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Painel Comparativo Importação × Exportação × Saldo (ativo quando mode === 'comparative') */}
      {mode === 'comparative' && comexData?.comparative && (
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Balanço Comercial Comparativo (Importação × Exportação × Saldo Líquido)
              </h2>
              <p className="text-[11px] text-slate-500">
                Importações: {formatTons(comexData.comparative.imports.netKg / 1000)} (
                {formatFobMillions(comexData.comparative.imports.fobUsd)}) · Exportações:{' '}
                {formatTons(comexData.comparative.exports.netKg / 1000)} (
                {formatFobMillions(comexData.comparative.exports.fobUsd)})
              </p>
            </div>
            <span className="text-[11px] font-mono text-slate-500">
              Saldo = Exportação − Importação
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-medium">
                  <th className="py-2 px-3">Produto</th>
                  <th className="py-2 px-3 text-right">Importação (Massa)</th>
                  <th className="py-2 px-3 text-right">Exportação (Massa)</th>
                  <th className="py-2 px-3 text-right">Saldo (Massa)</th>
                  <th className="py-2 px-3 text-right">Importação (FOB)</th>
                  <th className="py-2 px-3 text-right">Exportação (FOB)</th>
                  <th className="py-2 px-3 text-right">Saldo (FOB)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {comexData.comparative.byProduct.map((row) => {
                  const prod = ENERGY_PRODUCTS[row.productId];
                  const balTons = row.balanceNetKg / 1000;
                  return (
                    <tr key={row.productId} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-medium text-slate-900">
                        {prod.name}{' '}
                        <span className="font-mono text-[10px] text-slate-400">
                          ({prod.formattedNcm})
                        </span>
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">
                        {formatTons(row.importNetKg / 1000)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">
                        {formatTons(row.exportNetKg / 1000)}
                      </td>
                      <td
                        className={`py-2 px-3 text-right font-mono tabular-nums font-medium ${
                          balTons >= 0 ? 'text-emerald-800' : 'text-amber-800'
                        }`}
                      >
                        {balTons >= 0 ? '+' : ''}
                        {formatTons(balTons)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">
                        {formatFobMillions(row.importFobUsd)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">
                        {formatFobMillions(row.exportFobUsd)}
                      </td>
                      <td
                        className={`py-2 px-3 text-right font-mono tabular-nums font-medium ${
                          row.balanceFobUsd >= 0 ? 'text-emerald-800' : 'text-amber-800'
                        }`}
                      >
                        {row.balanceFobUsd >= 0 ? '+' : ''}
                        {formatFobMillions(row.balanceFobUsd)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Mapa Global Centrado no Brasil + Gráfico de Parceiros */}
      <section ref={mapSectionRef} className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-8 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Mapa Global Centrado no Brasil (Petróleo, Gás Natural e Combustíveis)
              </h2>
              <p className="text-[11px] text-slate-500">
                Exibe fluxos comerciais confirmados com espessura proporcional em unidade única (FOB
                ou Massa). Ative os 9 chokepoints e 11 corredores esquemáticos em Camadas.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {activeHighlightLabel && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCorridorObj(null);
                    onClearMapHighlights();
                  }}
                  className="inline-flex items-center gap-1 text-xs text-amber-900 bg-amber-50 border border-amber-200 px-2 py-1 rounded hover:bg-amber-100"
                >
                  <span>{activeHighlightLabel}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {selectedFlow && (
                <button
                  type="button"
                  onClick={() => setSelectedFlow(null)}
                  className="text-xs text-sky-800 hover:underline"
                >
                  Limpar seleção ({selectedFlow.country})
                </button>
              )}
            </div>
          </div>
          <Suspense
            fallback={
              <div className="h-[clamp(480px,calc(100vh-225px),600px)] w-full rounded-lg border border-slate-200 bg-slate-100 flex items-center justify-center text-xs text-slate-500">
                Carregando mapa geoespacial local (IBGE Malhas v3 / Natural Earth · Leaflet)...
              </div>
            }
          >
            <CorridorMap
              mode="observatory"
              scenario="all"
              cameraPreset={cameraPreset}
              onCameraPresetChange={onCameraPresetChange}
              liveFlows={filteredMetricRows}
              selectedFlowId={selectedFlow?.id || null}
              highlightedCorridorId={highlightedCorridorId}
              highlightedChokepointId={highlightedChokepointId}
              regionFilter={regionFilter}
              onSelectFlow={setSelectedFlow}
              onSelectCorridor={setSelectedCorridorObj}
              heightClassName="h-[clamp(480px,calc(100vh-225px),600px)]"
            />
          </Suspense>
        </div>

        <div className="xl:col-span-4 bg-white border border-slate-200 rounded-lg p-4 flex flex-col">
          <div className="pb-3 mb-3 border-b border-slate-100 flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Principais Parceiros ({chartMetric === 'fob' ? 'US$ M FOB' : 'kt Massa'})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Ranking em unidade única homogênea no recorte ativo
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <div className="inline-flex items-center bg-slate-100 rounded p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setChartMetric('fob')}
                  className={`px-1.5 py-0.5 rounded font-medium ${
                    chartMetric === 'fob' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  FOB
                </button>
                <button
                  type="button"
                  onClick={() => setChartMetric('tons')}
                  className={`px-1.5 py-0.5 rounded font-medium ${
                    chartMetric === 'tons' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  kt
                </button>
              </div>
              <button
                type="button"
                onClick={onGoToCorridors}
                className="text-[11px] font-medium text-sky-800 hover:underline whitespace-nowrap"
              >
                11 corredores
              </button>
            </div>
          </div>

          {chartByCountry.length > 0 ? (
            <Suspense
              fallback={
                <div className="flex-1 min-h-[360px] flex items-center justify-center text-xs text-slate-500">
                  Carregando gráfico de parceiros...
                </div>
              }
            >
              <PartnerRankingChart
                data={chartByCountry}
                chartMetric={chartMetric}
                family={family}
              />
            </Suspense>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-slate-500">
              <Database className="w-6 h-6 text-slate-300 mb-2" />
              <p className="text-xs font-medium text-slate-700">
                {comexLoading
                  ? 'Consultando registros no Comex Stat...'
                  : 'Sem registros observados no recorte'}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Altere a família, produto (NCM), direção ou período acima, ou carregue uma planilha
                oficial da ANP.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Série Temporal Interativa (Evolução Mensal ou Anual em Unidade Homogênea) */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <CalendarRange className="w-4 h-4 text-sky-800" />
              <span>
                Série Temporal — Evolução {monthDetail ? 'Mensal' : 'por Período'} (
                {chartMetric === 'fob' ? 'US$ M FOB' : 'kt Massa'})
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {mode === 'comparative'
                ? 'Comparativo lado a lado de Importação e Exportação na unidade homogênea selecionada.'
                : 'Agregação cronológica estrita dos registros observados no recorte ativo (exclui Bunker).'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!monthDetail && (
              <button
                type="button"
                onClick={onActivateMonthlyDetail}
                disabled={comexLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-sky-50 text-sky-900 border border-sky-200 rounded hover:bg-sky-100 disabled:opacity-60 transition-colors"
              >
                <CalendarRange className="w-3.5 h-3.5" />
                Ativar detalhamento mensal
              </button>
            )}
            <div className="inline-flex items-center bg-slate-100 rounded p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setChartMetric('fob')}
                className={`px-2 py-0.5 rounded font-medium ${
                  chartMetric === 'fob' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                US$ M FOB
              </button>
              <button
                type="button"
                onClick={() => setChartMetric('tons')}
                className={`px-2 py-0.5 rounded font-medium ${
                  chartMetric === 'tons' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                kt Massa
              </button>
            </div>
          </div>
        </div>

        {timeSeriesData.length > 0 ? (
          <div className="space-y-2">
            {!monthDetail && timeSeriesData.length === 1 && (
              <div className="bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Consulta atual agregada por ano ({timeSeriesData[0].period}). Ative o detalhamento
                  mensal acima para visualizar a curva mês a mês ({periodFrom} a {periodTo}).
                </span>
              </div>
            )}
            <Suspense
              fallback={
                <div className="h-[240px] w-full flex items-center justify-center text-xs text-slate-500">
                  Carregando série temporal...
                </div>
              }
            >
              <TimeSeriesFlowChart
                data={timeSeriesData}
                chartMetric={chartMetric}
                mode={mode}
                family={family}
              />
            </Suspense>
          </div>
        ) : (
          <div className="bg-slate-50 border border-slate-200 rounded-md p-4 text-xs text-slate-500 text-center">
            {comexLoading
              ? 'Carregando série temporal do Comex Stat...'
              : 'Sem pontos temporais disponíveis para os filtros ativos.'}
          </div>
        )}
      </section>

      {/* Contexto Industrial Complementar (Oferta Aparente Simplificada ANP / BEN-EPE) */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Factory className="w-4 h-4 text-slate-700" />
              <span>
                Contexto Industrial Complementar — Oferta Aparente Simplificada (ANP / BEN-EPE)
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Fórmula: <span className="font-mono">Produção Nacional + Importações − Exportações</span>{' '}
              (exclui variações de estoque, perdas, transferências internas e consumo efetivo).
              Ativada exclusivamente quando planilhas oficiais de produção ANP/EPE são importadas.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
            <a
              href="https://www.gov.br/anp/pt-br/centrais-de-conteudo/dados-abertos"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sky-800 hover:underline"
            >
              Dados Abertos ANP
              <ExternalLink className="w-3 h-3" />
            </a>
            <span className="text-slate-300">·</span>
            <a
              href="https://www.epe.gov.br/pt/publicacoes-dados-abertos/publicacoes/balanco-energetico-nacional-ben"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sky-800 hover:underline"
            >
              BEN / EPE
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={onGoToSources}
              className="px-2.5 py-1 text-xs font-medium bg-slate-100 text-slate-800 rounded hover:bg-slate-200"
            >
              Subir Produção ANP/EPE
            </button>
          </div>
        </div>

        {apparentSupplyRows.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-medium">
                  <th className="py-2 px-3">Produto</th>
                  <th className="py-2 px-3 text-right">Produção ANP</th>
                  <th className="py-2 px-3 text-right">Importações (Comex)</th>
                  <th className="py-2 px-3 text-right">Exportações (Comex)</th>
                  <th className="py-2 px-3 text-right">Oferta Aparente Simplificada</th>
                  <th className="py-2 px-3 text-right">Part. Importações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {apparentSupplyRows.map((row) => (
                  <tr key={row.productId}>
                    <td className="py-2 px-3 font-medium text-slate-900">
                      {ENERGY_PRODUCTS[row.productId].name}
                      <div className="text-[10px] text-slate-400">{row.periodLabel}</div>
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">
                      {formatTons(row.productionTons)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">
                      {formatTons(row.importsTons)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">
                      {formatTons(row.exportsTons)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {formatTons(row.apparentSupplyTons)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-sky-900">
                      {row.importShareOfApparentPct !== null
                        ? `${row.importShareOfApparentPct.toFixed(1)}%`
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-[11px] text-slate-500 mt-2">
              {apparentSupplyRows[0].methodologyNote}
            </p>
          </div>
        ) : (
          <div className="bg-slate-50 border border-slate-200 rounded-md p-3 text-xs text-slate-600">
            Nenhuma série de produção de refinarias (ANP) ou Balanço Energético (BEN/EPE) carregada
            nesta sessão. Para manter rigor factual e não estimar produção nacional sem fonte
            primária, a oferta aparente simplificada é calculada apenas após o upload de planilhas
            harmonizadas na aba <strong>Fontes &amp; Upload</strong>.
          </div>
        )}
      </section>

      {/* Mesa de Cruzamento Tridimensional com Evidência em 3 Eixos Independentes */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-slate-200 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Mesa de Cruzamento Tridimensional (Evidência Independente em 3 Eixos)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Separação estrita entre evidência Comercial, Logística e Industrial. URF representa
                unidade aduaneira de despacho e não comprova terminal físico ou refinaria destino.
              </p>
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-500">
              {filteredTableRows.length} registros exibidos
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative flex-1 min-w-[210px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchQueryChange(e.target.value)}
                placeholder="Filtrar país, NCM, URF, empresa documentada..."
                className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-md focus:outline-none focus:border-sky-600"
              />
            </div>

            <select
              value={regionFilter}
              onChange={(e) => onRegionFilterChange(e.target.value as CorridorRegionId | 'all')}
              className="px-2.5 py-1.5 border border-slate-200 rounded-md bg-white text-slate-700 focus:outline-none focus:border-sky-600"
              aria-label="Filtrar por região geográfica"
            >
              <option value="all">Todas as 11 regiões</option>
              {GLOBAL_REGIONS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>

            <select
              value={modalFilter}
              onChange={(e) => onModalFilterChange(e.target.value as CorridorModalType | 'all')}
              className="px-2.5 py-1.5 border border-slate-200 rounded-md bg-white text-slate-700 focus:outline-none focus:border-sky-600"
              aria-label="Filtrar por modal"
            >
              <option value="all">Todos os modais</option>
              <option value="maritime">Marítimo</option>
              <option value="pipeline">Gasoduto terrestre</option>
            </select>

            {mode === 'comparative' && (
              <select
                value={directionTableFilter}
                onChange={(e) =>
                  setDirectionTableFilter(e.target.value as 'all' | 'import' | 'export')
                }
                className="px-2.5 py-1.5 border border-slate-200 rounded-md bg-white text-slate-700 focus:outline-none focus:border-sky-600"
                aria-label="Filtrar direção na tabela"
              >
                <option value="all">Importação + Exportação</option>
                <option value="import">Apenas Importação</option>
                <option value="export">Apenas Exportação</option>
              </select>
            )}
          </div>
        </div>

        <div className="overflow-x-auto thin-scrollbar">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-medium">
                <th className="py-2.5 px-3">País · Família · NCM</th>
                <th className="py-2.5 px-3">Empresa / Via Aduaneira</th>
                <th className="py-2.5 px-3">URF (Unidade Aduaneira)</th>
                <th className="py-2.5 px-3 text-right">Massa / Est. Secundária</th>
                <th className="py-2.5 px-3 text-right">Valor FOB</th>
                <th className="py-2.5 px-3">Evidência (3 Eixos Independentes)</th>
                <th className="py-2.5 px-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {comexLoading && activeTableRows.length === 0 ? (
                Array.from({ length: 6 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td className="py-3 px-3" colSpan={7}>
                      <div className="h-4 bg-slate-100 rounded w-full" />
                    </td>
                  </tr>
                ))
              ) : filteredTableRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    Nenhum registro encontrado para os filtros aplicados. Ajuste a família, produto
                    (NCM), direção ou período acima, ou carregue uma planilha oficial na aba Fontes
                    &amp; Upload.
                  </td>
                </tr>
              ) : (
                filteredTableRows.slice(0, 90).map((row) => {
                  const prodSpec = row.productId
                    ? ENERGY_PRODUCTS[row.productId]
                    : ENERGY_PRODUCTS.crude_oil;
                  const famSpec = ENERGY_FAMILIES[row.familyId || prodSpec.familyId];
                  const axes = row.evidenceAxes;
                  return (
                    <tr
                      key={row.id}
                      className={`hover:bg-slate-50 transition-colors ${
                        selectedFlow?.id === row.id ? 'bg-sky-50/60' : ''
                      }`}
                    >
                      <td className="py-2.5 px-3 align-top">
                        <div className="font-medium text-slate-900">
                          {row.country}
                          {row.isDynamicPartner && (
                            <span className="ml-1.5 text-[10px] font-normal text-sky-800">
                              (parceiro dinâmico)
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          <span style={{ color: famSpec.color }} className="font-medium">
                            {famSpec.shortName}
                          </span>{' '}
                          · {row.corridorName || 'Fora do catálogo inicial'}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                          {row.productUnidentified ? 'Produto não identificado' : prodSpec.shortName}{' '}
                          ({row.ncm || prodSpec.formattedNcm}) · {row.periodLabel} ·{' '}
                          {row.flow === 'import'
                            ? 'IMP'
                            : row.flow === 'export'
                              ? 'EXP'
                              : 'Indeterminada'}
                        </div>
                      </td>

                      <td className="py-2.5 px-3 align-top max-w-[180px]">
                        <div
                          className={
                            row.importerName ? 'text-slate-900 font-medium' : 'text-slate-400'
                          }
                        >
                          {row.importerName || UNAVAILABLE_LABEL}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Via: {row.via}
                        </div>
                        {row.operationalNote && (
                          <div className="text-[10px] text-amber-800 mt-0.5 leading-snug">
                            {row.operationalNote}
                          </div>
                        )}
                      </td>

                      <td className="py-2.5 px-3 align-top max-w-[195px]">
                        <div className="text-slate-900 font-medium truncate" title={row.urf}>
                          {row.urf}
                        </div>
                        <div className="text-[11px] text-slate-500 leading-snug">
                          {row.mappedTerminal}
                        </div>
                      </td>

                      <td className="py-2.5 px-3 align-top text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                        <div className="font-medium">
                          {row.netKgMissing || row.netKg <= 0
                            ? NOT_CONFIRMED_LABEL
                            : formatTons(row.netKg / 1000)}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {row.netKgMissing || row.netKg <= 0
                            ? 'Sem massa confirmada'
                            : row.productId === 'crude_oil'
                              ? `${row.volumeBbl.toLocaleString('pt-BR')} bbl (est.)`
                              : row.productId === 'lng' || row.productId === 'natural_gas'
                                ? `${(row.volumeGasMm3 || 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} Mm³ (est.)`
                                : row.volumeM3Estimated && row.volumeM3Estimated > 0
                                  ? `${row.volumeM3Estimated.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} m³ (est.)`
                                  : row.statisticalQuantity
                                    ? `${row.statisticalQuantity.toLocaleString('pt-BR')} ${row.statisticalUnit || ''}`
                                    : 'Base massa (t)'}
                        </div>
                      </td>

                      <td className="py-2.5 px-3 align-top text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                        <div>
                          {row.fobMissing || row.fobUsd <= 0
                            ? NOT_CONFIRMED_LABEL
                            : formatFobMillions(row.fobUsd)}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {row.fobMissing || row.fobUsd <= 0
                            ? 'Sem FOB confirmado'
                            : row.fobPerTon && row.fobPerTon > 0
                              ? `US$ ${row.fobPerTon.toFixed(0)}/t`
                              : NOT_CONFIRMED_LABEL}
                        </div>
                      </td>

                      <td className="py-2.5 px-3 align-top max-w-[250px] space-y-1">
                        <span
                          className={`inline-block px-1.5 py-0.5 text-[9px] font-mono font-semibold border rounded ${
                            PROVENANCE_STAMP_META[
                              row.provenanceStamp || 'FATO CONFIRMADO'
                            ].toneClass
                          }`}
                        >
                          {row.provenanceStamp || 'FATO CONFIRMADO'}
                        </span>
                        {axes ? (
                          <div className="space-y-0.5 text-[11px]">
                            <div>
                              <span className="text-slate-500">Comercial: </span>
                              <span className={AXIS_STATUS_STYLE[axes.commercial.status].className}>
                                {AXIS_STATUS_STYLE[axes.commercial.status].label}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-500">Logística: </span>
                              <span className={AXIS_STATUS_STYLE[axes.logistic.status].className}>
                                {AXIS_STATUS_STYLE[axes.logistic.status].label}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-500">Industrial: </span>
                              <span className={AXIS_STATUS_STYLE[axes.industrial.status].className}>
                                {AXIS_STATUS_STYLE[axes.industrial.status].label}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="text-[11px] text-slate-500">Comercial confirmado</div>
                        )}
                        <a
                          href={
                            row.sourceUrl ||
                            resolvePrimarySourceUrl(row.sourceName || 'Comex Stat / MDIC')
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 text-[10px] text-sky-800 hover:underline"
                        >
                          {row.sourceName || 'Comex Stat/MDIC'} ({row.referenceDate || row.periodLabel})
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      </td>

                      <td className="py-2.5 px-3 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleFocusRowOnMap(row)}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 border border-slate-200 rounded hover:bg-slate-100 transition-colors"
                            title="Localizar rota no mapa global"
                          >
                            <MapPin className="w-3 h-3" />
                            Mapa
                          </button>
                          <button
                            type="button"
                            onClick={() => onCreateDossierFromRow(row)}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-sky-900 border border-sky-200 bg-sky-50/70 rounded hover:bg-sky-100 transition-colors"
                            title="Criar dossiê investigativo na nuvem"
                          >
                            <FilePlus2 className="w-3 h-3" />
                            Dossiê
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Matriz de Rastreabilidade (Limites e Alcance das Bases Públicas) */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Matriz de Rastreabilidade (Petróleo, Gás Natural e Combustíveis)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Transparência metodológica: o que as bases públicas comprovam diretamente e o que
              permanece indisponível sem cruzamento documental complementar.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToSources}
            className="inline-flex items-center gap-1 text-xs font-medium text-sky-800 hover:underline whitespace-nowrap shrink-0"
          >
            Catálogo NCM &amp; Fontes
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-medium">
                <th className="py-2.5 px-4">Pergunta Investigativa</th>
                <th className="py-2.5 px-4">Possibilidade de Identificação</th>
                <th className="py-2.5 px-4">Fonte Primária</th>
                <th className="py-2.5 px-4">Metodologia e Limite</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {TRACEABILITY_MATRIX.map((item) => (
                <tr key={item.question} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-medium text-slate-900">{item.question}</td>
                  <td className="py-2.5 px-4">
                    <span
                      className={`font-medium ${
                        item.possibility === 'Sim'
                          ? 'text-emerald-800'
                          : item.possibility === 'Sim, por dados agregados'
                            ? 'text-sky-800'
                            : item.possibility === 'Cruzamento de fontes'
                              ? 'text-amber-800'
                              : 'text-red-700'
                      }`}
                    >
                      {item.possibility}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-slate-700">{item.primarySource}</td>
                  <td className="py-2.5 px-4 text-slate-500">{item.methodNote}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-600 leading-relaxed">
          <strong className="text-slate-800">Aviso editorial:</strong> {EDITORIAL_DISCLAIMER}
        </div>
      </section>
    </div>
  );
};
