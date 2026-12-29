import {
  BRAND_IDENTITY,
  ENERGY_FAMILIES,
  ENERGY_PRODUCTS,
  NCM_CATALOG_METADATA,
} from '../data/ncmCatalog';
import type {
  ComexQueryMode,
  CorridorRegionId,
  EnergyFamilyId,
  EnergyProductId,
  FamilyFilterId,
  QueryStatusState,
  TradeFlowRecord,
} from '../types/observatory';

export const AVAILABLE_REFERENCE_YEARS = [2026, 2025, 2024, 2023, 2022] as const;

export interface MarketQuestionPreset {
  id: string;
  label: string;
  question: string;
  mode: ComexQueryMode;
  family: FamilyFilterId;
  products: EnergyProductId[];
  /** Período padrão caso o usuário não tenha um período válido ativo */
  from: string;
  to: string;
  monthDetail: boolean;
  includePreviousPeriod: boolean;
  /** Filtro opcional de região/corredor ao abrir a partir dos módulos de estudos */
  region?: CorridorRegionId;
  /** Filtro opcional de país/busca textual ao abrir a partir de séries verificadas */
  country?: string;
}

export const MARKET_QUESTION_PRESETS: MarketQuestionPreset[] = [
  {
    id: 'overview_import',
    label: 'Importações (3 Famílias)',
    question: 'Qual o perfil consolidado das importações brasileiras em Petróleo, Gás e Combustíveis?',
    mode: 'import',
    family: 'all',
    products: [],
    from: '2025-01',
    to: '2025-12',
    monthDetail: false,
    includePreviousPeriod: false,
  },
  {
    id: 'fuels_balance',
    label: 'Balanço de Combustíveis',
    question: 'Como está o saldo entre importação e exportação de combustíveis derivados no período?',
    mode: 'comparative',
    family: 'fuels',
    products: [],
    from: '2025-01',
    to: '2025-12',
    monthDetail: false,
    includePreviousPeriod: false,
  },
  {
    id: 'diesel_import_monthly',
    label: 'Diesel · Evolução Mensal',
    question: 'Qual a trajetória mensal e quem fornece o óleo diesel (2710.19.21) importado pelo Brasil?',
    mode: 'import',
    family: 'fuels',
    products: ['diesel'],
    from: '2025-01',
    to: '2025-12',
    monthDetail: true,
    includePreviousPeriod: false,
  },
  {
    id: 'crude_export',
    label: 'Exportação de Petróleo Bruto',
    question: 'Para quais países e regiões o Brasil exporta petróleo bruto (2709.00.10)?',
    mode: 'export',
    family: 'crude',
    products: ['crude_oil'],
    from: '2025-01',
    to: '2025-12',
    monthDetail: false,
    includePreviousPeriod: false,
  },
  {
    id: 'gas_lng_monthly',
    label: 'GNL & Gás Gasoso · Mensal',
    question: 'Como varia ao longo dos meses a importação de GNL (marítimo) e gás gasoso (gasoduto)?',
    mode: 'import',
    family: 'natural_gas',
    products: [],
    from: '2025-01',
    to: '2025-12',
    monthDetail: true,
    includePreviousPeriod: false,
  },
  {
    id: 'lpg_import',
    label: 'GLP (4 NCMs)',
    question: 'Quais são as origens da cesta aduaneira completa de GLP (2711.19.10 + propano/butanos)?',
    mode: 'import',
    family: 'fuels',
    products: ['lpg'],
    from: '2025-01',
    to: '2025-12',
    monthDetail: false,
    includePreviousPeriod: false,
  },
];

/**
 * Aplica um atalho temático preservando o período de referência selecionado pelo usuário,
 * evitando travar os atalhos permanentemente em um único ano.
 */
export function resolvePresetWithPeriod(
  preset: MarketQuestionPreset,
  currentFrom?: string,
  currentTo?: string,
): MarketQuestionPreset {
  const validRange =
    currentFrom &&
    currentTo &&
    /^\d{4}-(0[1-9]|1[0-2])$/.test(currentFrom) &&
    /^\d{4}-(0[1-9]|1[0-2])$/.test(currentTo) &&
    currentFrom <= currentTo;
  return {
    ...preset,
    from: validRange ? currentFrom : preset.from,
    to: validRange ? currentTo : preset.to,
  };
}

export interface DeterministicSummaryItem {
  label: string;
  text: string;
}

export interface TimeSeriesPoint {
  period: string;
  importKt: number;
  exportKt: number;
  totalKt: number;
  importFobM: number;
  exportFobM: number;
  totalFobM: number;
}

function fmtKt(tons: number): string {
  const kt = tons / 1000;
  return `${kt.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kt`;
}

function fmtFobM(usd: number): string {
  const abs = Math.abs(usd);
  const sign = usd < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}US$ ${(abs / 1_000_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} Bi`;
  }
  return `${sign}US$ ${(abs / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} M`;
}

/**
 * Gera síntese estritamente factual e determinística a partir dos registros observados.
 * Nunca produz inferências causais, previsões comerciais ou recomendações de mercado.
 */
export function buildDeterministicMarketSummary(params: {
  rows: TradeFlowRecord[];
  mode: ComexQueryMode;
  periodFrom: string;
  periodTo: string;
  status?: QueryStatusState;
}): DeterministicSummaryItem[] {
  const validRows = params.rows.filter((r) => !r.nonAdditive);
  if (validRows.length === 0) {
    if (params.status === 'zero_observed') {
      return [
        {
          label: 'Sem operações declaradas',
          text: `No período ${params.periodFrom} a ${params.periodTo}, a fonte oficial não registrou operações comerciais para os filtros ativos.`,
        },
      ];
    }
    return [];
  }

  const items: DeterministicSummaryItem[] = [];
  const totalTons = validRows.reduce((s, r) => s + (r.netKgMissing ? 0 : r.netKg / 1000), 0);
  const totalFob = validRows.reduce((s, r) => s + (r.fobMissing ? 0 : r.fobUsd), 0);
  const indeterminateFlowCount = validRows.filter((r) => r.flow === 'indeterminate').length;

  // 1. Composição ou Saldo Comercial
  if (params.mode === 'comparative') {
    const impTons = validRows
      .filter((r) => r.flow === 'import')
      .reduce((s, r) => s + (r.netKgMissing ? 0 : r.netKg / 1000), 0);
    const expTons = validRows
      .filter((r) => r.flow === 'export')
      .reduce((s, r) => s + (r.netKgMissing ? 0 : r.netKg / 1000), 0);
    const impFob = validRows
      .filter((r) => r.flow === 'import')
      .reduce((s, r) => s + (r.fobMissing ? 0 : r.fobUsd), 0);
    const expFob = validRows
      .filter((r) => r.flow === 'export')
      .reduce((s, r) => s + (r.fobMissing ? 0 : r.fobUsd), 0);
    const balFob = expFob - impFob;
    const balTons = expTons - impTons;
    const position = balFob >= 0 ? 'superávit comercial observado' : 'déficit comercial observado';
    const indNote =
      indeterminateFlowCount > 0
        ? ` (${indeterminateFlowCount} registro(s) com direção indeterminada foram excluídos do saldo.)`
        : '';

    items.push({
      label: 'Balanço observado',
      text: `De ${params.periodFrom} a ${params.periodTo}, o recorte registra ${position} de ${fmtFobM(balFob)} (${balTons >= 0 ? '+' : ''}${fmtKt(balTons)}), com ${fmtKt(expTons)} exportadas contra ${fmtKt(impTons)} importadas.${indNote}`,
    });
  } else {
    const famTotals: Record<EnergyFamilyId, { fob: number; tons: number }> = {
      crude: { fob: 0, tons: 0 },
      natural_gas: { fob: 0, tons: 0 },
      fuels: { fob: 0, tons: 0 },
    };
    validRows.forEach((r) => {
      const f = r.familyId || 'crude';
      if (!r.fobMissing) famTotals[f].fob += r.fobUsd;
      if (!r.netKgMissing) famTotals[f].tons += r.netKg / 1000;
    });
    const activeFamilies = (Object.entries(famTotals) as [EnergyFamilyId, { fob: number; tons: number }][])
      .filter(([, v]) => v.tons > 0 || v.fob > 0)
      .sort((a, b) => b[1].fob - a[1].fob || b[1].tons - a[1].tons);

    if (activeFamilies.length > 1 && totalFob > 0) {
      const [leadFamId, leadVals] = activeFamilies[0];
      const sharePct = ((leadVals.fob / totalFob) * 100).toFixed(1);
      items.push({
        label: 'Peso por família',
        text: `${ENERGY_FAMILIES[leadFamId].name} concentra ${sharePct}% do valor FOB observado (${fmtFobM(leadVals.fob)} · ${fmtKt(leadVals.tons)}) entre as ${activeFamilies.length} famílias ativas no recorte.`,
      });
    } else {
      const prodCounts = new Map<EnergyProductId, { fob: number; tons: number }>();
      validRows.forEach((r) => {
        const pid = r.productId || 'crude_oil';
        const cur = prodCounts.get(pid) || { fob: 0, tons: 0 };
        if (!r.fobMissing) cur.fob += r.fobUsd;
        if (!r.netKgMissing) cur.tons += r.netKg / 1000;
        prodCounts.set(pid, cur);
      });
      const rankedProds = Array.from(prodCounts.entries()).sort(
        (a, b) => b[1].fob - a[1].fob || b[1].tons - a[1].tons,
      );
      if (rankedProds.length > 1 && totalFob > 0) {
        const [topPid, topVal] = rankedProds[0];
        const sharePct = ((topVal.fob / totalFob) * 100).toFixed(1);
        items.push({
          label: 'Produto predominante',
          text: `${ENERGY_PRODUCTS[topPid].name} representa ${sharePct}% do valor FOB no recorte (${fmtFobM(topVal.fob)} · ${fmtKt(topVal.tons)}).`,
        });
      } else if (rankedProds.length === 1) {
        const [pid, val] = rankedProds[0];
        items.push({
          label: 'Volume observado',
          text: `${ENERGY_PRODUCTS[pid].name} soma ${fmtKt(val.tons)}${val.fob > 0 ? ` e ${fmtFobM(val.fob)}` : ''} em ${params.mode === 'export' ? 'exportações' : 'importações'} no período ${params.periodFrom} a ${params.periodTo}.`,
        });
      }
    }
  }

  // 2. Concentração de parceiros (Top 1 e CR3 por valor FOB ou massa quando FOB ausente)
  const partnerTotals = new Map<string, { fob: number; tons: number }>();
  validRows.forEach((r) => {
    const cur = partnerTotals.get(r.country) || { fob: 0, tons: 0 };
    if (!r.fobMissing) cur.fob += r.fobUsd;
    if (!r.netKgMissing) cur.tons += r.netKg / 1000;
    partnerTotals.set(r.country, cur);
  });
  const useFobRanking = totalFob > 0;
  const rankedPartners = Array.from(partnerTotals.entries()).sort((a, b) =>
    useFobRanking ? b[1].fob - a[1].fob : b[1].tons - a[1].tons,
  );
  const denom = useFobRanking ? totalFob : totalTons;
  if (rankedPartners.length > 0 && denom > 0) {
    const [topCountry, topStats] = rankedPartners[0];
    const topMetric = useFobRanking ? topStats.fob : topStats.tons;
    const topShare = ((topMetric / denom) * 100).toFixed(1);
    const top3Metric = rankedPartners
      .slice(0, 3)
      .reduce((s, [, v]) => s + (useFobRanking ? v.fob : v.tons), 0);
    const cr3 = ((top3Metric / denom) * 100).toFixed(1);
    const top3Names = rankedPartners
      .slice(0, 3)
      .map(([c]) => c)
      .join(', ');

    items.push({
      label: 'Concentração geográfica (CR3)',
      text: `${topCountry} lidera o recorte com ${topShare}% ${useFobRanking ? 'do valor FOB' : 'da massa observada'} (${fmtKt(topStats.tons)}). Os ${Math.min(3, rankedPartners.length)} principais parceiros (${top3Names}) respondem por ${cr3}% do total observado.`,
    });
  }

  // 3. Principal URF aduaneira declarada (com ressalva URF ≠ terminal físico)
  const urfTons = new Map<string, number>();
  validRows.forEach((r) => {
    const key = r.urf || 'URF não especificada';
    urfTons.set(key, (urfTons.get(key) || 0) + (r.netKgMissing ? 0 : r.netKg / 1000));
  });
  const topUrf = Array.from(urfTons.entries()).sort((a, b) => b[1] - a[1])[0];
  if (topUrf && totalTons > 0) {
    const urfShare = ((topUrf[1] / totalTons) * 100).toFixed(1);
    items.push({
      label: 'Principal unidade aduaneira (URF)',
      text: `${topUrf[0]} concentra ${urfShare}% da massa declarada (${fmtKt(topUrf[1])}). URF indica despacho aduaneiro e não comprova terminal físico ou refinaria destino.`,
    });
  }

  return items;
}

/**
 * Agrega registros filtrados por período (`YYYY-MM` ou `YYYY`) em ordem cronológica estrita
 * para visualização de série temporal (Massa em kt e Valor em US$ M FOB).
 * Exclui registros não aditivos (Bunker) e registros com período indeterminado.
 */
export function buildTimeSeriesData(rows: TradeFlowRecord[]): TimeSeriesPoint[] {
  const map = new Map<
    string,
    {
      importTons: number;
      exportTons: number;
      otherTons: number;
      importFob: number;
      exportFob: number;
      otherFob: number;
    }
  >();

  for (const r of rows) {
    if (r.nonAdditive) continue;
    if (r.periodStatus === 'indeterminate' || !r.year || r.year <= 0) continue;

    const period =
      r.month && r.month >= 1 && r.month <= 12
        ? `${r.year}-${String(r.month).padStart(2, '0')}`
        : /^\d{4}(-\d{2})?$/.test(String(r.periodLabel || ''))
          ? String(r.periodLabel)
          : String(r.year);

    const cur = map.get(period) || {
      importTons: 0,
      exportTons: 0,
      otherTons: 0,
      importFob: 0,
      exportFob: 0,
      otherFob: 0,
    };
    const tons = r.netKgMissing ? 0 : r.netKg / 1000;
    const fob = r.fobMissing ? 0 : r.fobUsd;

    if (r.flow === 'export') {
      cur.exportTons += tons;
      cur.exportFob += fob;
    } else if (r.flow === 'import') {
      cur.importTons += tons;
      cur.importFob += fob;
    } else {
      cur.otherTons += tons;
      cur.otherFob += fob;
    }
    map.set(period, cur);
  }

  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([period, vals]) => ({
      period,
      importKt: Number((vals.importTons / 1000).toFixed(2)),
      exportKt: Number((vals.exportTons / 1000).toFixed(2)),
      totalKt: Number(((vals.importTons + vals.exportTons + vals.otherTons) / 1000).toFixed(2)),
      importFobM: Number((vals.importFob / 1_000_000).toFixed(2)),
      exportFobM: Number((vals.exportFob / 1_000_000).toFixed(2)),
      totalFobM: Number(((vals.importFob + vals.exportFob + vals.otherFob) / 1_000_000).toFixed(2)),
    }));
}

/**
 * Gera citação bibliográfica recomendada distinguindo claramente a autoria da plataforma
 * (Vitor Pereira Xavier, ORCID) da responsabilidade institucional pelas fontes primárias de dados.
 */
export function buildRecommendedCitation(params: {
  mode: ComexQueryMode;
  family: FamilyFilterId;
  products: EnergyProductId[];
  periodFrom: string;
  periodTo: string;
  monthDetail?: boolean;
  regionLabel?: string;
  modalLabel?: string;
  countryFilter?: string;
  sourceName?: string;
  fetchedAt?: string;
  shareUrl?: string;
}): string {
  const dirLabel =
    params.mode === 'comparative'
      ? 'Comparativo (Importação × Exportação)'
      : params.mode === 'export'
        ? 'Exportação'
        : 'Importação';
  const scopeLabel =
    params.products.length > 0
      ? params.products
          .map((p) => {
            const spec = ENERGY_PRODUCTS[p];
            return spec ? `${spec.shortName} (${spec.formattedNcm})` : p;
          })
          .join(', ')
      : params.family === 'all'
        ? 'Petróleo, Gás Natural e Combustíveis (3 famílias)'
        : ENERGY_FAMILIES[params.family].name;

  const extraFilters: string[] = [];
  if (params.monthDetail) extraFilters.push('granularidade mensal');
  if (params.regionLabel) extraFilters.push(`região: ${params.regionLabel}`);
  if (params.modalLabel) extraFilters.push(`modal: ${params.modalLabel}`);
  if (params.countryFilter?.trim()) extraFilters.push(`filtro textual: "${params.countryFilter.trim()}"`);
  const extraSuffix = extraFilters.length > 0 ? ` [${extraFilters.join('; ')}]` : '';

  const extractionDate = params.fetchedAt
    ? new Date(params.fetchedAt).toISOString().slice(0, 10)
    : 'data de extração indisponível';
  const primarySource = params.sourceName || 'Comex Stat/MDIC (Secretaria de Comércio Exterior)';
  const urlSuffix = params.shareUrl ? ` URL do recorte: ${params.shareUrl}.` : '';

  return `XAVIER, Vitor Pereira (ORCID: https://orcid.org/0009-0005-5810-1845). ${BRAND_IDENTITY.fullName} (${BRAND_IDENTITY.englishName}). Recorte consultado: ${dirLabel} — ${scopeLabel}, período ${params.periodFrom} a ${params.periodTo}${extraSuffix}. Catálogo NCM ${NCM_CATALOG_METADATA.version} (${NCM_CATALOG_METADATA.legalAct}). Dados primários sob responsabilidade institucional de: ${primarySource}. Extração em: ${extractionDate}.${urlSuffix}`;
}
