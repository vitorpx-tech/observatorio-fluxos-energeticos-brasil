import crypto from 'crypto';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import {
  buildRealisticCorridorPath,
  findCountryCorridor,
  GLOBAL_REGIONS,
  UNAVAILABLE_LABEL,
} from './src/data/globalCorridors.ts';
import {
  ALL_PRODUCT_IDS,
  COMEX_QUERYABLE_PRODUCTS,
  computeEstimatedVolumes,
  computeWeightedUnitValue,
  CONVERSION_FACTORS,
  ENERGY_FAMILY_LIST,
  ENERGY_PRODUCTS,
  getCatalogEntryByNcm,
  getCoverageWarningsForSelection,
  getProductByNcm,
  NCM_CATALOG_METADATA,
  resolveQueryableProducts,
  VERSIONED_NCM_CATALOG,
} from './src/data/ncmCatalog.ts';
import {
  buildThreeAxisEvidence,
  inferCrudeProfile,
  lookupCountryPosition,
  mapUrfToLogistics,
  normalizeLookup,
} from './src/data/observatoryCatalog.ts';
import type {
  ComexFamilyBreakdown,
  ComexFlowDirection,
  ComexProductBreakdown,
  ComexQueryMode,
  ComexQueryResponse,
  ComparativePartnerRow,
  ComparativeProductRow,
  ComparativeSummary,
  CorridorModalType,
  EnergyFamilyId,
  EnergyProductId,
  FamilyFilterId,
  IndustrialProductionRow,
  PreviousPeriodComparison,
  ProductFilterId,
  RecordFlowDirection,
  TradeFlowRecord,
  UploadParseResponse,
} from './src/types/observatory.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const COMEX_API_ENDPOINT = NCM_CATALOG_METADATA.comexEndpoint;
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutos
const MAX_CACHE_ENTRIES = 100;
const REQUEST_TIMEOUT_MS = 18000;
const ROUTE_COMEX_TIMEOUT_MS = 25000;
const ROUTE_UPLOAD_TIMEOUT_MS = 20000;
const MAX_PERIOD_SPAN_MONTHS = 120; // Máximo 10 anos por consulta ao vivo
const ALLOWED_UPLOAD_SOURCES = new Set([
  'auto',
  'anp_desembaracos',
  'anp_refino',
  'anp_bunker',
  'comex_csv',
  'antaq',
]);

interface CacheEntry {
  expiresAt: number;
  payload: ComexQueryResponse;
}

const comexCache = new Map<string, CacheEntry>();

export function computeComexSnapshotHash(payload: {
  ncmCatalogVersion: string;
  fetchedAt: string;
  query: ComexQueryResponse['query'];
  totals: ComexQueryResponse['totals'];
  rowCount: number;
}): string {
  const canonical = JSON.stringify({
    v: payload.ncmCatalogVersion,
    fetchedAt: payload.fetchedAt,
    q: payload.query,
    totals: payload.totals,
    rowCount: payload.rowCount,
  });
  return crypto.createHash('sha256').update(canonical).digest('hex');
}

export function createInMemoryRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  label: string;
}) {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const now = Date.now();
    const forwarded = String(req.headers['x-forwarded-for'] || '')
      .split(',')[0]
      .trim();
    const clientIp = forwarded || req.socket.remoteAddress || 'unknown';
    const key = `${options.label}:${clientIp}`;

    // Limpeza periódica para evitar crescimento ilimitado de memória
    if (buckets.size > 500) {
      for (const [k, v] of buckets.entries()) {
        if (v.resetAt <= now) buckets.delete(k);
      }
    }

    const existing = buckets.get(key);
    if (!existing || existing.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + options.windowMs });
      return next();
    }
    if (existing.count >= options.maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        ok: false,
        status: 'rate_limited',
        error: `Limite de frequência atingido para ${options.label}. Aguarde ${retryAfterSec}s e tente novamente.`,
      });
    }
    existing.count += 1;
    return next();
  };
}

function getMonthSpan(fromYm: string, toYm: string): number {
  const [fy, fm] = fromYm.split('-').map(Number);
  const [ty, tm] = toYm.split('-').map(Number);
  return (ty - fy) * 12 + (tm - fm) + 1;
}

const ALLOWED_UPLOAD_MIMES = new Set([
  'text/csv',
  'text/plain',
  'application/csv',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/octet-stream',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
    files: 1,
    fields: 10,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mime = (file.mimetype || '').toLowerCase();
    const extOk = ext === '.csv' || ext === '.xlsx' || ext === '.xls';
    const mimeOk = !mime || ALLOWED_UPLOAD_MIMES.has(mime);
    if (extOk && mimeOk) {
      cb(null, true);
    } else {
      cb(new Error('Formato não suportado. Envie arquivos .csv, .xlsx ou .xls (até 10 MB).'));
    }
  },
});

const PERIOD_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * Parser numérico rigoroso: retorna `null` quando a célula está vazia, traço ou não numérica,
 * evitando substituição silenciosa de valores ausentes por zero.
 */
export function parseOptionalNumberBR(val: unknown): number | null {
  if (val === null || val === undefined) return null;
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (lower === '-' || lower === '—' || lower === 'n/a' || lower === 'na' || lower === 'nd' || lower === 's/i' || lower === 'null') {
    return null;
  }
  const hasComma = trimmed.includes(',');
  const hasDot = trimmed.includes('.');
  let normalized = trimmed.replace(/\s+/g, '');
  if (hasComma && hasDot) {
    if (normalized.lastIndexOf(',') > normalized.lastIndexOf('.')) {
      normalized = normalized.replace(/\./g, '').replace(',', '.');
    } else {
      normalized = normalized.replace(/,/g, '');
    }
  } else if (hasComma) {
    normalized = normalized.replace(',', '.');
  }
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

function parseNumberBR(val: unknown): number {
  return parseOptionalNumberBR(val) ?? 0;
}

function shiftPeriodOneYearBack(ym: string): string {
  const year = Number(ym.slice(0, 4));
  const month = ym.slice(5, 7);
  return `${year - 1}-${month}`;
}

export function detectProductFromTextStrict(
  text: string,
  sourceHint?: string,
): EnergyProductId | null {
  const raw = String(text || '');
  const byNcm = getProductByNcm(raw);
  if (byNcm) return byNcm;

  const norm = normalizeLookup(raw);
  if (
    sourceHint === 'anp_bunker' ||
    norm.includes('bunker') ||
    norm.includes('maritimo') ||
    norm.includes('vlsfo') ||
    norm.includes('mf-380') ||
    norm.includes('mgo') ||
    norm.includes('provisao de bordo')
  ) {
    return 'bunker';
  }
  if (norm.includes('271111') || norm.includes('gnl') || norm.includes('lng') || norm.includes('gas natural liquefeito')) {
    return 'lng';
  }
  if (norm.includes('271121') || norm.includes('gasoso') || norm.includes('gas natural')) {
    return 'natural_gas';
  }
  if (norm.includes('27101921') || norm.includes('diesel') || norm.includes('gasoleo') || norm.includes('s10') || norm.includes('s500')) {
    return 'diesel';
  }
  if (norm.includes('27101259') || (norm.includes('gasolina') && !norm.includes('aviacao'))) {
    return 'gasoline';
  }
  if (norm.includes('27101911') || norm.includes('qav') || norm.includes('querosene') || norm.includes('jet')) {
    return 'jet_fuel';
  }
  if (
    norm.includes('27111910') ||
    norm.includes('271112') ||
    norm.includes('271113') ||
    norm.includes('glp') ||
    norm.includes('propano') ||
    norm.includes('butano') ||
    norm.includes('lpg')
  ) {
    return 'lpg';
  }
  if (norm.includes('27101922') || norm.includes('oleo combustivel') || norm.includes('fuel-oil') || norm.includes('fuel oil')) {
    return 'fuel_oil';
  }
  if (
    norm.includes('2709') ||
    norm.includes('petroleo') ||
    norm.includes('oleo bruto') ||
    norm.includes('oleos brutos') ||
    norm.includes('crude')
  ) {
    return 'crude_oil';
  }
  return null;
}

export function detectProductFromText(text: string, sourceHint?: string): EnergyProductId {
  return detectProductFromTextStrict(text, sourceHint) ?? 'crude_oil';
}

function inferModalType(
  via: string,
  productId: EnergyProductId,
  urfModalHint?: CorridorModalType,
  corridorModal?: CorridorModalType,
): CorridorModalType {
  const normVia = normalizeLookup(via || '');
  if (
    normVia.includes('conduto') ||
    normVia.includes('duto') ||
    normVia.includes('tubul') ||
    productId === 'natural_gas' ||
    urfModalHint === 'pipeline'
  ) {
    return 'pipeline';
  }
  if (corridorModal === 'multimodal' && normVia.includes('maritim')) {
    return 'maritime';
  }
  return 'maritime';
}

function buildOperationalNote(params: {
  productId: EnergyProductId;
  flow: RecordFlowDirection;
  via: string;
  netKg: number;
  statisticalQuantity?: number;
}): string | undefined {
  const normVia = normalizeLookup(params.via || '');
  if (params.productId === 'jet_fuel' && params.flow === 'export' && normVia.includes('aerea')) {
    return 'Via AÉREA em exportação de QAV (2710.19.11) corresponde predominantemente a abastecimento/provisão de bordo de aeronaves estrangeiras.';
  }
  if (params.productId === 'fuel_oil' && params.flow === 'export') {
    return 'NCM 2710.19.22 agrega exportação comercial e provisão de bordo marítima (bunker) no endpoint geral do Comex Stat; não presumir que todo volume seja bunker.';
  }
  if (
    params.productId === 'diesel' &&
    params.statisticalQuantity &&
    params.statisticalQuantity > 0 &&
    params.netKg > 0
  ) {
    const impliedDensity = params.netKg / params.statisticalQuantity;
    if (impliedDensity < 760 || impliedDensity > 920) {
      return `Quantidade estatística aduaneira (${params.statisticalQuantity.toLocaleString('pt-BR')} m³) implica densidade atípica (${impliedDensity.toFixed(0)} kg/m³); priorize massa líquida (t) e m³ estimado por densidade física.`;
    }
  }
  return undefined;
}

function buildTradeFlowRecord(params: {
  id: string;
  source: TradeFlowRecord['source'];
  sourceName: string;
  referenceDate: string;
  extractedAt: string;
  productId: EnergyProductId;
  rawNcm?: string;
  flow: RecordFlowDirection;
  directionStatus?: TradeFlowRecord['directionStatus'];
  year: number;
  month?: number;
  periodLabelOverride?: string;
  periodStatus?: TradeFlowRecord['periodStatus'];
  country: string;
  urf: string;
  via: string;
  importerName?: string;
  productLabel?: string;
  netKg: number;
  netKgMissing?: boolean;
  statisticalQuantity?: number;
  statisticalUnit?: string;
  fobUsd: number;
  fobMissing?: boolean;
  productUnidentified?: boolean;
  explicitVolumeBbl?: number;
  explicitIndustrialFacility?: string;
}): TradeFlowRecord {
  const productSpec = ENERGY_PRODUCTS[params.productId];
  const catalogEntry = params.rawNcm ? getCatalogEntryByNcm(params.rawNcm) : undefined;
  const formattedNcm = params.productUnidentified
    ? 'Não identificada'
    : catalogEntry?.formattedNcm || productSpec.formattedNcm;
  const metricTons = params.netKgMissing ? 0 : params.netKg / 1000;

  const estimated = params.netKgMissing
    ? { volumeBbl: 0, volumeGasMm3: 0, volumeM3Estimated: 0, conversionNote: undefined }
    : computeEstimatedVolumes(params.productId, params.netKg, params.explicitVolumeBbl);

  const fobPerBbl =
    !params.fobMissing && !params.netKgMissing && estimated.volumeBbl > 0
      ? computeWeightedUnitValue(params.fobUsd, estimated.volumeBbl)
      : 0;
  const fobPerTon =
    !params.fobMissing && !params.netKgMissing && metricTons > 0
      ? computeWeightedUnitValue(params.fobUsd, metricTons)
      : 0;

  const logistics = mapUrfToLogistics(params.urf, params.productId);
  const corridor = findCountryCorridor(params.country);
  const regionMeta = corridor
    ? GLOBAL_REGIONS.find((r) => r.id === corridor.regionId)
    : undefined;

  const modalType = inferModalType(
    params.via,
    params.productId,
    logistics.modalHint,
    corridor?.modalType,
  );

  const countryPos = corridor?.hubPosition || lookupCountryPosition(params.country);
  // Rota esquemática só é gerada quando TANTO o país quanto a URF possuem associação geográfica mapeada
  const routePath =
    countryPos && logistics.position
      ? buildRealisticCorridorPath({
          routeKey:
            modalType === 'pipeline' && normalizeLookup(params.country).includes('bolivia')
              ? 'pipeline_bolivia_gasbol'
              : corridor?.routeKey || 'atlantic_fallback',
          originHub: countryPos,
          brazilPoint: logistics.position,
          direction: params.flow === 'export' ? 'export' : 'import',
          modalType,
        })
      : undefined;

  const crude = inferCrudeProfile({
    country: params.country,
    fobPerBbl,
    mappedRefinery: logistics.refinery,
    flow: params.flow,
    productId: params.productId,
  });

  const evidenceAxes = buildThreeAxisEvidence({
    source: params.source,
    sourceName: params.sourceName,
    referenceDate: params.referenceDate,
    productId: params.productId,
    urf: params.urf,
    via: params.via,
    urfMatched: logistics.urfMatched,
    importerName: params.importerName,
    explicitIndustrialFacility: params.explicitIndustrialFacility,
  });

  const periodLabel =
    params.periodLabelOverride ||
    (params.year > 0
      ? params.month
        ? `${params.year}-${String(params.month).padStart(2, '0')}`
        : String(params.year)
      : 'Período não informado');

  const operationalNote = buildOperationalNote({
    productId: params.productId,
    flow: params.flow,
    via: params.via,
    netKg: params.netKg,
    statisticalQuantity: params.statisticalQuantity,
  });

  return {
    id: params.id,
    source: params.source,
    sourceName: params.sourceName,
    referenceDate: params.referenceDate,
    extractedAt: params.extractedAt,
    ncmVersion: NCM_CATALOG_METADATA.version,
    evidenceLevel: 'confirmed_trade',
    evidenceAxes,
    familyId: productSpec.familyId,
    productId: params.productId,
    ncm: formattedNcm,
    nonAdditive: Boolean(productSpec.nonAdditive),
    flow: params.flow,
    directionStatus:
      params.directionStatus || (params.flow === 'indeterminate' ? 'indeterminate' : 'declared'),
    year: params.year,
    month: params.month,
    periodLabel,
    periodStatus: params.periodStatus || (params.year > 0 ? 'declared' : 'indeterminate'),
    geographicStatus: logistics.urfMatched && Boolean(countryPos) ? 'urf_matched' : 'indeterminate',
    fobMissing: params.fobMissing,
    netKgMissing: params.netKgMissing,
    productUnidentified: params.productUnidentified,
    country: params.country || 'País não informado (indeterminado)',
    regionId: corridor?.regionId,
    corridorName: regionMeta
      ? corridor?.subCorridorLabel
        ? `${regionMeta.shortName} · ${corridor.subCorridorLabel}`
        : regionMeta.name
      : 'Parceiro dinâmico (fora do catálogo regional inicial)',
    modalType,
    embarkationTerminal: undefined, // Não consta no Comex Stat — nunca inventar
    urf: params.urf || 'Não informada',
    via: params.via || (modalType === 'pipeline' ? 'Conduto / Gasoduto' : 'Marítima'),
    importerName: params.importerName,
    productLabel: params.productLabel || `${productSpec.name} (${formattedNcm})`,
    netKg: params.netKgMissing ? 0 : Math.round(params.netKg),
    statisticalQuantity:
      params.statisticalQuantity !== undefined ? Math.round(params.statisticalQuantity) : undefined,
    statisticalUnit: params.statisticalUnit || catalogEntry?.statisticalUnit,
    volumeBbl: estimated.volumeBbl,
    volumeGasMm3: estimated.volumeGasMm3,
    volumeM3Estimated: estimated.volumeM3Estimated,
    conversionNote: estimated.conversionNote,
    fobUsd: params.fobMissing ? 0 : Math.round(params.fobUsd),
    fobPerBbl,
    fobPerTon,
    mappedTerminal: logistics.terminal,
    mappedRefinery: params.explicitIndustrialFacility || UNAVAILABLE_LABEL,
    probableGrade: crude.probableGrade,
    gradeConfidence: crude.gradeConfidence,
    gradeRationale: crude.gradeRationale,
    operationalNote,
    countryPosition: countryPos,
    brazilPosition: logistics.position,
    routePath,
    // Não atribuir passagem efetiva por estreitos apenas porque o grafo traçou caminho plausível
    chokepoints: [],
    isDynamicPartner: !corridor,
  };
}

function findColumnKey(headers: string[], patterns: string[]): string | undefined {
  for (const header of headers) {
    const norm = normalizeLookup(header);
    if (patterns.some((p) => norm.includes(p))) {
      return header;
    }
  }
  return undefined;
}

async function fetchComexProductWithRetry(params: {
  productId: EnergyProductId;
  flow: ComexFlowDirection;
  from: string;
  to: string;
  monthDetail: boolean;
  includeVia: boolean;
  extractedAt: string;
}): Promise<TradeFlowRecord[]> {
  const productSpec = ENERGY_PRODUCTS[params.productId];
  if (!productSpec.comexQueryable || productSpec.ncmCodes.length === 0) {
    return [];
  }

  // Contrato validado ao vivo: 'ncm' é obrigatório em `details` ao solicitar `metricStatistic`
  const details = params.includeVia ? ['country', 'urf', 'via', 'ncm'] : ['country', 'urf', 'ncm'];
  const bodyPayload = {
    flow: params.flow,
    monthDetail: params.monthDetail,
    period: { from: params.from, to: params.to },
    filters: [{ filter: 'ncm', values: productSpec.ncmCodes }],
    details,
    metrics: ['metricFOB', 'metricKG', 'metricStatistic'],
  };

  let lastError: Error | null = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const apiRes = await fetch(COMEX_API_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'User-Agent': 'ObservatorioFluxosEnergeticosBrasil/3.0',
        },
        body: JSON.stringify(bodyPayload),
        signal: controller.signal,
      });

      if (apiRes.status === 429 || apiRes.status >= 500) {
        lastError = new Error(`HTTP_${apiRes.status}`);
        await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
        continue;
      }
      if (!apiRes.ok) {
        throw new Error(`HTTP_${apiRes.status}`);
      }

      const json = (await apiRes.json()) as {
        data?: { list?: Record<string, unknown>[] } | Record<string, unknown>[];
      };

      const rawList: Record<string, unknown>[] = Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json?.data?.list)
          ? json.data.list
          : [];

      return rawList
        .map((item, idx) => {
          const year = Number(item.year || item.coAno || params.from.slice(0, 4)) || 2025;
          const monthVal = item.monthNumber ?? item.coMes;
          const month = monthVal ? Number(monthVal) : undefined;
          const country = String(item.country || item.noPais || 'Não informado');
          const urf = String(item.urf || item.noUrf || 'Não informada');
          const via = String(
            item.via || item.noVia || (params.productId === 'natural_gas' ? 'Conduto' : 'Marítima'),
          );
          const rawNcm = String(item.coNcm || productSpec.ncm);
          const catEntry = getCatalogEntryByNcm(rawNcm);
          const netKg = parseNumberBR(item.metricKG ?? item.kgLiquido ?? 0);
          const fobUsd = parseNumberBR(item.metricFOB ?? item.vlFob ?? 0);
          const statQty = parseNumberBR(item.metricStatistic ?? 0);

          return buildTradeFlowRecord({
            id: `comex_${params.productId}_${rawNcm}_${params.flow}_${idx}_${year}_${month || 0}`,
            source: 'comex_api',
            sourceName: `Comex Stat / MDIC (NCM ${catEntry?.formattedNcm || productSpec.formattedNcm})`,
            referenceDate: `${params.from} a ${params.to}`,
            extractedAt: params.extractedAt,
            productId: params.productId,
            rawNcm,
            flow: params.flow,
            year,
            month,
            country,
            urf,
            via,
            netKg,
            statisticalQuantity: statQty > 0 ? statQty : undefined,
            statisticalUnit: catEntry?.statisticalUnit,
            fobUsd,
          });
        })
        .filter((r) => r.netKg > 0 || r.fobUsd > 0);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt === 0 && !lastError.message.startsWith('HTTP_400')) {
        await new Promise((r) => setTimeout(r, 350));
      }
    } finally {
      clearTimeout(timeoutId);
    }
  }
  throw lastError || new Error('COMEX_UNREACHABLE');
}

async function runBatchedProductQueries(params: {
  products: EnergyProductId[];
  flow: ComexFlowDirection;
  from: string;
  to: string;
  monthDetail: boolean;
  includeVia: boolean;
  extractedAt: string;
}): Promise<{ rows: TradeFlowRecord[]; failedProducts: EnergyProductId[]; lastError: string }> {
  const rows: TradeFlowRecord[] = [];
  const failedProducts: EnergyProductId[] = [];
  let lastError = '';
  const batchSize = 3;

  for (let i = 0; i < params.products.length; i += batchSize) {
    const chunk = params.products.slice(i, i + batchSize);
    const settled = await Promise.allSettled(
      chunk.map((pid) =>
        fetchComexProductWithRetry({
          productId: pid,
          flow: params.flow,
          from: params.from,
          to: params.to,
          monthDetail: params.monthDetail,
          includeVia: params.includeVia,
          extractedAt: params.extractedAt,
        }),
      ),
    );
    settled.forEach((result, idx) => {
      if (result.status === 'fulfilled') {
        rows.push(...result.value);
      } else {
        failedProducts.push(chunk[idx]);
        lastError = result.reason instanceof Error ? result.reason.message : String(result.reason);
      }
    });
  }

  return { rows, failedProducts, lastError };
}

function buildComparativeSummary(
  importRows: TradeFlowRecord[],
  exportRows: TradeFlowRecord[],
  selectedProducts: EnergyProductId[],
): ComparativeSummary {
  const impKg = importRows.reduce((s, r) => s + r.netKg, 0);
  const impFob = importRows.reduce((s, r) => s + r.fobUsd, 0);
  const expKg = exportRows.reduce((s, r) => s + r.netKg, 0);
  const expFob = exportRows.reduce((s, r) => s + r.fobUsd, 0);

  const byProduct: ComparativeProductRow[] = selectedProducts.map((pid) => {
    const pImp = importRows.filter((r) => r.productId === pid);
    const pExp = exportRows.filter((r) => r.productId === pid);
    const pImpKg = pImp.reduce((s, r) => s + r.netKg, 0);
    const pExpKg = pExp.reduce((s, r) => s + r.netKg, 0);
    const pImpFob = pImp.reduce((s, r) => s + r.fobUsd, 0);
    const pExpFob = pExp.reduce((s, r) => s + r.fobUsd, 0);
    return {
      productId: pid,
      familyId: ENERGY_PRODUCTS[pid].familyId,
      ncm: ENERGY_PRODUCTS[pid].formattedNcm,
      importNetKg: Math.round(pImpKg),
      exportNetKg: Math.round(pExpKg),
      balanceNetKg: Math.round(pExpKg - pImpKg),
      importFobUsd: Math.round(pImpFob),
      exportFobUsd: Math.round(pExpFob),
      balanceFobUsd: Math.round(pExpFob - pImpFob),
      importPartners: new Set(pImp.map((r) => r.country)).size,
      exportPartners: new Set(pExp.map((r) => r.country)).size,
    };
  });

  const partnerMap = new Map<string, ComparativePartnerRow>();
  for (const r of importRows) {
    const curr = partnerMap.get(r.country) || {
      country: r.country,
      regionId: r.regionId,
      importNetKg: 0,
      exportNetKg: 0,
      balanceNetKg: 0,
      importFobUsd: 0,
      exportFobUsd: 0,
      balanceFobUsd: 0,
    };
    curr.importNetKg += r.netKg;
    curr.importFobUsd += r.fobUsd;
    partnerMap.set(r.country, curr);
  }
  for (const r of exportRows) {
    const curr = partnerMap.get(r.country) || {
      country: r.country,
      regionId: r.regionId,
      importNetKg: 0,
      exportNetKg: 0,
      balanceNetKg: 0,
      importFobUsd: 0,
      exportFobUsd: 0,
      balanceFobUsd: 0,
    };
    curr.exportNetKg += r.netKg;
    curr.exportFobUsd += r.fobUsd;
    partnerMap.set(r.country, curr);
  }

  const byPartner = Array.from(partnerMap.values())
    .map((p) => ({
      ...p,
      importNetKg: Math.round(p.importNetKg),
      exportNetKg: Math.round(p.exportNetKg),
      balanceNetKg: Math.round(p.exportNetKg - p.importNetKg),
      importFobUsd: Math.round(p.importFobUsd),
      exportFobUsd: Math.round(p.exportFobUsd),
      balanceFobUsd: Math.round(p.exportFobUsd - p.importFobUsd),
    }))
    .sort((a, b) => b.importFobUsd + b.exportFobUsd - (a.importFobUsd + a.exportFobUsd));

  return {
    imports: {
      records: importRows.length,
      netKg: Math.round(impKg),
      fobUsd: Math.round(impFob),
      partners: new Set(importRows.map((r) => r.country)).size,
    },
    exports: {
      records: exportRows.length,
      netKg: Math.round(expKg),
      fobUsd: Math.round(expFob),
      partners: new Set(exportRows.map((r) => r.country)).size,
    },
    balance: {
      netKg: Math.round(expKg - impKg),
      fobUsd: Math.round(expFob - impFob),
    },
    byProduct,
    byPartner,
  };
}

function parseReferencePeriodString(raw?: string): {
  year: number;
  month?: number;
  label: string;
} | null {
  const cleaned = String(raw || '').trim();
  if (!cleaned) return null;
  const ym = cleaned.match(/^(20\d{2})[-/](0?[1-9]|1[0-2])$/);
  if (ym) {
    const year = Number(ym[1]);
    const month = Number(ym[2]);
    return { year, month, label: `${year}-${String(month).padStart(2, '0')}` };
  }
  const my = cleaned.match(/^(0?[1-9]|1[0-2])[-/](20\d{2})$/);
  if (my) {
    const month = Number(my[1]);
    const year = Number(my[2]);
    return { year, month, label: `${year}-${String(month).padStart(2, '0')}` };
  }
  const yOnly = cleaned.match(/(20\d{2})/);
  if (yOnly) {
    const year = Number(yOnly[1]);
    return { year, label: String(year) };
  }
  return null;
}

export function parseUploadedSpreadsheetRows(params: {
  rawObjects: Record<string, unknown>[];
  headers: string[];
  fileName: string;
  sourceHint?: string;
  referencePeriod?: string;
  flowDirection?: 'auto' | 'import' | 'export';
  extractedAt?: string;
}): UploadParseResponse | { ok: false; error: string } {
  const { rawObjects, headers, fileName } = params;
  const sourceHint = params.sourceHint || 'auto';
  const userPeriodOverride = parseReferencePeriodString(params.referencePeriod);
  const userFlowOverride =
    params.flowDirection === 'import' || params.flowDirection === 'export'
      ? params.flowDirection
      : undefined;

  if (headers.length < 2) {
    return {
      ok: false,
      error:
        'Cabeçalho inválido: são necessárias ao menos duas colunas identificáveis (ex.: País/Produto e Massa/Volume/FOB).',
    };
  }

  const joinedHeaders = normalizeLookup(headers.join(' | '));
  const validationWarnings: string[] = [];

  let detectedSource: UploadParseResponse['detectedSource'] = 'comex_csv';
  if (
    sourceHint === 'anp_desembaracos' ||
    sourceHint === 'comex_csv' ||
    sourceHint === 'anp_refino' ||
    sourceHint === 'anp_bunker' ||
    sourceHint === 'antaq'
  ) {
    detectedSource = sourceHint;
  } else if (
    joinedHeaders.includes('bunker') ||
    joinedHeaders.includes('abastecimento maritimo') ||
    normalizeLookup(fileName).includes('bunker')
  ) {
    detectedSource = 'anp_bunker';
  } else if (
    joinedHeaders.includes('importador') ||
    joinedHeaders.includes('razao social') ||
    joinedHeaders.includes('empresa') ||
    joinedHeaders.includes('despacho') ||
    joinedHeaders.includes('desembaraco')
  ) {
    detectedSource = 'anp_desembaracos';
  } else if (
    joinedHeaders.includes('refinaria') ||
    joinedHeaders.includes('processamento') ||
    joinedHeaders.includes('producao')
  ) {
    detectedSource = 'anp_refino';
  } else if (
    joinedHeaders.includes('instalacao') ||
    joinedHeaders.includes('atracacao') ||
    joinedHeaders.includes('antaq')
  ) {
    detectedSource = 'antaq';
  }

  const sourceLabels: Record<UploadParseResponse['detectedSource'], string> = {
    anp_desembaracos: 'ANP — Relatório de Desembaraços (Upload)',
    comex_csv: 'Comex Stat — Série CSV/XLSX (Upload)',
    anp_refino: 'ANP / EPE — Produção & Processamento de Refino (Upload)',
    anp_bunker: 'ANP — Recorte Analítico Bunker / Marítimo (Upload)',
    antaq: 'ANTAQ — Estatístico Aquaviário (Upload)',
  };
  const sourceLabel = sourceLabels[detectedSource];

  const colCountry = findColumnKey(headers, ['pais', 'origem', 'destino', 'procedencia', 'country']);
  const colImporter = findColumnKey(headers, ['importador', 'empresa', 'razao social', 'agente', 'cnpj']);
  const colUrf = findColumnKey(headers, ['urf', 'despacho', 'porto', 'terminal', 'recinto', 'local', 'refinaria', 'unidade']);
  const colVia = findColumnKey(headers, ['via', 'modal', 'transporte']);
  const colKg = findColumnKey(headers, ['kg', 'quilograma', 'peso', 'tonelada', 'massa']);
  const colM3 = findColumnKey(headers, ['m3', 'metro cubico', 'volume', 'barril', 'bbl', 'quantidade', 'producao']);
  const colFob = findColumnKey(headers, ['fob', 'valor', 'usd', 'dolar']);
  const colYear = findColumnKey(headers, ['ano', 'year', 'data', 'periodo', 'mes']);
  const colMonth = findColumnKey(headers, ['mes', 'month']);
  const colProduct = findColumnKey(headers, ['produto', 'ncm', 'derivado', 'combustivel', 'descricao', 'oleo', 'gas']);
  const colFlow = findColumnKey(headers, ['fluxo', 'operacao', 'tipo', 'direcao']);

  if (!colKg && !colM3 && !colFob) {
    return {
      ok: false,
      error:
        'Nenhuma coluna numérica reconhecida para massa (kg/t), volume (m³/bbl/produção) ou valor FOB. Verifique o arquivo enviado.',
    };
  }

  const extractedAt = params.extractedAt || new Date().toISOString();
  const maxRowsToProcess = Math.min(rawObjects.length, 3000);
  const parsedRows: TradeFlowRecord[] = [];
  const bunkerRows: TradeFlowRecord[] = [];
  const productionRows: IndustrialProductionRow[] = [];
  const yearsFound = new Set<number>();

  let missingPeriodCount = 0;
  let missingDirectionCount = 0;
  let missingFobCount = 0;
  let missingMassCount = 0;
  let missingCountryCount = 0;
  let unidentifiedProductCount = 0;

  if (rawObjects.length > maxRowsToProcess) {
    validationWarnings.push(
      `Arquivo contém ${rawObjects.length.toLocaleString('pt-BR')} linhas; foram processadas as primeiras ${maxRowsToProcess.toLocaleString('pt-BR')} linhas.`,
    );
  }

  for (let i = 0; i < maxRowsToProcess; i++) {
    const row = rawObjects[i];
    const productText = colProduct ? String(row[colProduct] || '').trim() : '';
    const detectedStrict =
      detectProductFromTextStrict(productText, detectedSource) ??
      (productText ? null : detectProductFromTextStrict(fileName, detectedSource));
    const productUnidentified = detectedStrict === null;
    const productId: EnergyProductId = detectedStrict ?? 'crude_oil';
    if (productUnidentified) {
      unidentifiedProductCount += 1;
    }

    const rawCountry = colCountry ? String(row[colCountry] || '').trim() : '';
    let country = rawCountry;
    if (!country) {
      if (detectedSource === 'anp_refino') {
        country = 'Brasil (Produção Nacional)';
      } else {
        country = 'País não informado (indeterminado)';
        missingCountryCount += 1;
      }
    }

    const importerName = colImporter ? String(row[colImporter] || '').trim() : undefined;
    const urf = colUrf ? String(row[colUrf] || '').trim() : 'URF / Unidade não informada';
    const via = colVia
      ? String(row[colVia] || '').trim()
      : productId === 'natural_gas'
        ? 'Conduto'
        : 'Não informada';

    const rawKgParsed = colKg ? parseOptionalNumberBR(row[colKg]) : null;
    const rawVolParsed = colM3 ? parseOptionalNumberBR(row[colM3]) : null;
    const rawFobParsed = colFob ? parseOptionalNumberBR(row[colFob]) : null;

    let netKg: number | null = rawKgParsed;
    if (netKg !== null && colKg && normalizeLookup(colKg).includes('tonelada')) {
      netKg = netKg * 1000;
    }

    let explicitBbl = 0;
    const factor = CONVERSION_FACTORS[productId];
    if (rawVolParsed !== null && colM3) {
      const normVolHeader = normalizeLookup(colM3);
      if (productId === 'crude_oil' && (normVolHeader.includes('bbl') || normVolHeader.includes('barril'))) {
        explicitBbl = rawVolParsed;
        if ((netKg === null || netKg === 0) && factor.factorPerTon > 0) {
          netKg = (explicitBbl / factor.factorPerTon) * 1000;
        }
      } else if (normVolHeader.includes('tonelada') || normVolHeader.includes('(t)')) {
        if (netKg === null || netKg === 0) netKg = rawVolParsed * 1000;
      } else if (
        normVolHeader.includes('m3') ||
        normVolHeader.includes('metro') ||
        detectedSource === 'anp_desembaracos' ||
        detectedSource === 'anp_refino'
      ) {
        if (productId === 'crude_oil') {
          explicitBbl = rawVolParsed * 6.28981;
          if (netKg === null || netKg === 0) netKg = rawVolParsed * (factor.densityKgPerM3 || 858);
        } else if (netKg === null || netKg === 0) {
          netKg = rawVolParsed * (factor.densityKgPerM3 || 800);
        }
      } else if (netKg === null || netKg === 0) {
        netKg = rawVolParsed;
      }
    }

    const hasValidMass = netKg !== null && netKg > 0;
    const hasValidBbl = explicitBbl > 0;
    const hasValidFob = rawFobParsed !== null && rawFobParsed > 0;

    if (!hasValidMass && !hasValidBbl && !hasValidFob) {
      continue;
    }

    const netKgMissing = !hasValidMass;
    const fobMissing = rawFobParsed === null;
    if (netKgMissing) missingMassCount += 1;
    if (fobMissing) missingFobCount += 1;

    // Período de referência: NUNCA atribuir o ano corrente automaticamente quando ausente
    const yearRaw = colYear ? String(row[colYear] || '').trim() : '';
    const monthRaw = colMonth ? String(row[colMonth] || '').trim() : '';
    const parsedRowPeriod = parseReferencePeriodString(yearRaw);
    const monthNum = monthRaw ? Number(monthRaw.replace(/\D/g, '')) : NaN;
    const rowMonth =
      Number.isFinite(monthNum) && monthNum >= 1 && monthNum <= 12
        ? monthNum
        : parsedRowPeriod?.month;

    let year = 0;
    let month: number | undefined;
    let periodLabel = 'Período não informado';
    let periodStatus: TradeFlowRecord['periodStatus'] = 'indeterminate';

    if (parsedRowPeriod) {
      year = parsedRowPeriod.year;
      month = rowMonth;
      periodLabel = month ? `${year}-${String(month).padStart(2, '0')}` : String(year);
      periodStatus = 'declared';
      yearsFound.add(year);
    } else if (userPeriodOverride) {
      year = userPeriodOverride.year;
      month = rowMonth ?? userPeriodOverride.month;
      periodLabel = month ? `${year}-${String(month).padStart(2, '0')}` : userPeriodOverride.label;
      periodStatus = 'user_override';
      yearsFound.add(year);
    } else {
      missingPeriodCount += 1;
    }

    if (detectedSource === 'anp_refino' && !netKgMissing) {
      productionRows.push({
        id: `prod_${i}`,
        productId,
        productLabel: productText || ENERGY_PRODUCTS[productId].name,
        periodLabel,
        facilityOrRegion: urf,
        productionTons: Number(((netKg || 0) / 1000).toFixed(2)),
        sourceName: `${sourceLabel} · ${fileName}`,
      });
    }

    // Direção comercial: NUNCA classificar como 'import' automaticamente quando ausente
    const flowHint = colFlow ? normalizeLookup(String(row[colFlow] || '')) : '';
    let flow: RecordFlowDirection = 'indeterminate';
    let directionStatus: TradeFlowRecord['directionStatus'] = 'indeterminate';

    if (flowHint.includes('export') || flowHint === 'exp' || flowHint.includes('saida')) {
      flow = 'export';
      directionStatus = 'declared';
    } else if (flowHint.includes('import') || flowHint === 'imp' || flowHint.includes('entrada')) {
      flow = 'import';
      directionStatus = 'declared';
    } else if (userFlowOverride) {
      flow = userFlowOverride;
      directionStatus = 'user_override';
    } else if (detectedSource === 'anp_desembaracos') {
      // Relatório oficial de desembaraços de importação da ANP refere-se estritamente a importações
      flow = 'import';
      directionStatus = 'declared';
    } else {
      missingDirectionCount += 1;
    }

    const built = buildTradeFlowRecord({
      id: `upload_${detectedSource}_${i}`,
      source: detectedSource,
      sourceName: `${sourceLabel} · ${fileName}`,
      referenceDate: periodLabel,
      extractedAt,
      productId,
      rawNcm: productUnidentified ? undefined : productText,
      flow,
      directionStatus,
      year,
      month,
      periodLabelOverride: periodLabel,
      periodStatus,
      country,
      urf,
      via,
      importerName: importerName || undefined,
      productLabel: productUnidentified
        ? productText
          ? `${productText} (produto não identificado)`
          : 'Produto não identificado na planilha'
        : productText || undefined,
      netKg: netKg ?? 0,
      netKgMissing,
      fobUsd: rawFobParsed ?? 0,
      fobMissing,
      productUnidentified,
      explicitVolumeBbl: explicitBbl > 0 ? explicitBbl : undefined,
      explicitIndustrialFacility: detectedSource === 'anp_refino' ? urf : undefined,
    });

    if (productId === 'bunker' || detectedSource === 'anp_bunker') {
      built.nonAdditive = true;
      bunkerRows.push(built);
    } else {
      parsedRows.push(built);
    }
  }

  if (!parsedRows.length && !bunkerRows.length && !productionRows.length) {
    return {
      ok: false,
      error:
        'A planilha foi lida, mas nenhum registro numérico válido (> 0) foi encontrado nas colunas de volume/massa/FOB.',
    };
  }

  if (missingPeriodCount > 0) {
    validationWarnings.push(
      `${missingPeriodCount} registro(s) sem período de referência identificável: classificados como "Período não informado" (o ano corrente não foi atribuído automaticamente). Informe o campo opcional "Período de referência" acima caso deseje declarar o período da fonte.`,
    );
  }
  if (missingDirectionCount > 0) {
    validationWarnings.push(
      `${missingDirectionCount} registro(s) sem direção comercial declarada: classificados como "Indeterminada" (não foram presumidos como Importação). Informe o campo opcional "Direção comercial" acima se a planilha referir-se a uma única direção.`,
    );
  }
  if (missingFobCount > 0) {
    validationWarnings.push(
      `${missingFobCount} registro(s) sem valor FOB informado: preservados como ausentes/nulos sem substituição por zero.`,
    );
  }
  if (missingMassCount > 0) {
    validationWarnings.push(
      `${missingMassCount} registro(s) sem massa/volume informado: preservados como ausentes/nulos sem substituição por zero.`,
    );
  }
  if (missingCountryCount > 0) {
    validationWarnings.push(
      `${missingCountryCount} registro(s) sem país de origem/destino identificado: classificados como indeterminados.`,
    );
  }
  if (unidentifiedProductCount > 0) {
    validationWarnings.push(
      `${unidentifiedProductCount} registro(s) sem código NCM ou produto energético reconhecido: marcados como não identificados para revisão documental.`,
    );
  }

  parsedRows.sort((a, b) => b.fobUsd - a.fobUsd || b.netKg - a.netKg);
  bunkerRows.sort((a, b) => b.netKg - a.netKg);

  const summaryPool = parsedRows.length > 0 ? parsedRows : bunkerRows;
  const totalKg = summaryPool.reduce((acc, r) => acc + (r.netKgMissing ? 0 : r.netKg), 0);
  const totalBbl = summaryPool.reduce((acc, r) => acc + (r.netKgMissing ? 0 : r.volumeBbl), 0);
  const totalGasMm3 = summaryPool.reduce(
    (acc, r) => acc + (r.netKgMissing ? 0 : r.volumeGasMm3 || 0),
    0,
  );
  const totalM3Est = summaryPool.reduce(
    (acc, r) => acc + (r.netKgMissing ? 0 : r.volumeM3Estimated || 0),
    0,
  );
  const totalFob = summaryPool.reduce((acc, r) => acc + (r.fobMissing ? 0 : r.fobUsd), 0);

  const sortedYears = Array.from(yearsFound).sort();
  const periodLabel =
    sortedYears.length > 1
      ? `${sortedYears[0]}–${sortedYears[sortedYears.length - 1]}`
      : sortedYears.length === 1
        ? String(sortedYears[0])
        : userPeriodOverride?.label || 'Período não informado (indeterminado)';

  const reconciliationNote =
    detectedSource === 'anp_bunker' || bunkerRows.length > 0
      ? 'Registros de Bunker/combustíveis marítimos foram isolados em recorte analítico separado (não aditivo) para evitar dupla contagem com Óleo Combustível (2710.19.22) e Diesel (2710.19.21).'
      : detectedSource === 'anp_refino'
        ? 'Planilha reconhecida como Produção/Processamento ANP: utilizada exclusivamente no painel contextual de Oferta Aparente Simplificada (nunca somada aos fluxos aduaneiros do Comex Stat).'
        : detectedSource === 'anp_desembaracos' || detectedSource === 'antaq'
          ? 'Fonte de enriquecimento/validação: usada para reconciliação e identificação nominal de importadoras sem somar volumes em duplicidade sobre o Comex Stat.'
          : 'Série histórica Comex Stat carregada; substitui ou compara-se à consulta online sem duplicar registros.';

  return {
    ok: true,
    fileName,
    detectedSource,
    headers,
    totalRowsParsed: parsedRows.length + bunkerRows.length,
    totals: {
      netKg: Math.round(totalKg),
      volumeBbl: Math.round(totalBbl),
      volumeGasMm3: Number(totalGasMm3.toFixed(3)),
      volumeM3Estimated: Number(totalM3Est.toFixed(2)),
      fobUsd: Math.round(totalFob),
      weightedFobPerBbl: computeWeightedUnitValue(totalFob, totalBbl),
      weightedFobPerTon: computeWeightedUnitValue(totalFob, totalKg / 1000),
    },
    periodLabel,
    reconciliationNote,
    validationWarnings,
    rows: parsedRows.slice(0, 500),
    productionRows: productionRows.length > 0 ? productionRows.slice(0, 500) : undefined,
    bunkerRows: bunkerRows.length > 0 ? bunkerRows.slice(0, 500) : undefined,
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  const comexRateLimit = createInMemoryRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 40,
    label: 'consultas Comex Stat',
  });
  const uploadRateLimit = createInMemoryRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 15,
    label: 'upload de planilhas',
  });

  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      service: 'observatorio-fluxos-energeticos-brasil',
      ncmCatalogVersion: NCM_CATALOG_METADATA.version,
      ncms: VERSIONED_NCM_CATALOG.map((c) => c.ncm),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/ncm/catalog', (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.json({
      ok: true,
      metadata: NCM_CATALOG_METADATA,
      families: ENERGY_FAMILY_LIST,
      products: ALL_PRODUCT_IDS.map((id) => ENERGY_PRODUCTS[id]),
      entries: VERSIONED_NCM_CATALOG,
      conversions: CONVERSION_FACTORS,
    });
  });

  /**
   * Proxy controlado para a API oficial Comex Stat (MDIC) — suporta 3 famílias
   * (Petróleo, Gás Natural e Combustíveis), seleção múltipla sem duplicação,
   * modo Comparativo (importação + exportação + saldo) e comparação opcional com período anterior.
   */
  app.post('/api/comex/flows', comexRateLimit, async (req, res) => {
    req.setTimeout(ROUTE_COMEX_TIMEOUT_MS);
    res.setTimeout(ROUTE_COMEX_TIMEOUT_MS);
    try {
      const modeRaw = String(req.body?.mode || req.body?.flow || 'import').trim();
      const familyRaw = String(req.body?.family || 'all').trim();
      const productSingleRaw = req.body?.product ? String(req.body.product).trim() : undefined;
      const productsArrayRaw = Array.isArray(req.body?.products)
        ? (req.body.products as unknown[]).slice(0, 12).map((x) => String(x).trim())
        : undefined;
      const fromRaw = String(req.body?.from || '2025-01').trim();
      const toRaw = String(req.body?.to || '2025-12').trim();
      const monthDetail = Boolean(req.body?.monthDetail);
      const includeVia = req.body?.includeVia !== false;
      const includePreviousPeriod = Boolean(req.body?.includePreviousPeriod);

      if (modeRaw !== 'import' && modeRaw !== 'export' && modeRaw !== 'comparative') {
        return res.status(400).json({
          ok: false,
          status: 'source_error',
          error: 'Parâmetro mode/flow deve ser "import", "export" ou "comparative".',
        });
      }
      if (
        familyRaw !== 'all' &&
        familyRaw !== 'crude' &&
        familyRaw !== 'natural_gas' &&
        familyRaw !== 'fuels'
      ) {
        return res.status(400).json({
          ok: false,
          status: 'source_error',
          error: 'Família inválida. Utilize "all", "crude", "natural_gas" ou "fuels".',
        });
      }
      if (!PERIOD_REGEX.test(fromRaw) || !PERIOD_REGEX.test(toRaw) || fromRaw > toRaw) {
        return res.status(400).json({
          ok: false,
          status: 'source_error',
          error: 'Período inválido. Use formato AAAA-MM com data inicial menor ou igual à final.',
        });
      }
      const fromYear = Number(fromRaw.slice(0, 4));
      const toYear = Number(toRaw.slice(0, 4));
      if (fromYear < 1997 || toYear > 2030 || getMonthSpan(fromRaw, toRaw) > MAX_PERIOD_SPAN_MONTHS) {
        return res.status(400).json({
          ok: false,
          status: 'source_error',
          error: 'Janela temporal fora dos limites permitidos (1997–2030, máximo de 10 anos por consulta).',
        });
      }

      const mode: ComexQueryMode = modeRaw;
      const flow: ComexFlowDirection = mode === 'export' ? 'export' : 'import';
      const family: FamilyFilterId = familyRaw;

      let requestedProducts: EnergyProductId[] | undefined;
      if (productsArrayRaw && productsArrayRaw.length > 0) {
        requestedProducts = productsArrayRaw.filter((p): p is EnergyProductId =>
          COMEX_QUERYABLE_PRODUCTS.includes(p as EnergyProductId),
        );
      } else if (productSingleRaw && productSingleRaw !== 'all') {
        if (!ALL_PRODUCT_IDS.includes(productSingleRaw as EnergyProductId)) {
          return res.status(400).json({
            ok: false,
            status: 'source_error',
            error: `Produto desconhecido: ${productSingleRaw}.`,
          });
        }
        requestedProducts = [productSingleRaw as EnergyProductId];
      }

      const selectedProducts = resolveQueryableProducts(family, requestedProducts);
      const productFilter: ProductFilterId =
        selectedProducts.length === 1 ? selectedProducts[0] : 'all';

      const cacheKey = `${NCM_CATALOG_METADATA.version}|${mode}|${family}|${selectedProducts.join(',')}|${fromRaw}|${toRaw}|${monthDetail}|${includeVia}|${includePreviousPeriod}`;
      const cached = comexCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        res.setHeader('Cache-Control', 'public, max-age=300');
        return res.json({ ...cached.payload, cached: true });
      }

      const extractedAt = new Date().toISOString();
      const coverageWarnings = getCoverageWarningsForSelection(selectedProducts, fromRaw, mode);

      let rows: TradeFlowRecord[] = [];
      let comparative: ComparativeSummary | undefined;
      let failedProducts: EnergyProductId[] = [];
      let lastError = '';

      if (mode === 'comparative') {
        const [impRes, expRes] = await Promise.all([
          runBatchedProductQueries({
            products: selectedProducts,
            flow: 'import',
            from: fromRaw,
            to: toRaw,
            monthDetail,
            includeVia,
            extractedAt,
          }),
          runBatchedProductQueries({
            products: selectedProducts,
            flow: 'export',
            from: fromRaw,
            to: toRaw,
            monthDetail,
            includeVia,
            extractedAt,
          }),
        ]);
        failedProducts = Array.from(new Set([...impRes.failedProducts, ...expRes.failedProducts]));
        lastError = impRes.lastError || expRes.lastError;
        if (
          impRes.failedProducts.length === selectedProducts.length &&
          expRes.failedProducts.length === selectedProducts.length
        ) {
          return res.status(502).json({
            ok: false,
            status: 'source_error',
            source: 'comex_api',
            error:
              'A API pública do Comex Stat não respondeu no momento. Tente novamente ou carregue um arquivo CSV/XLSX oficial em Fontes & Upload.',
          });
        }
        comparative = buildComparativeSummary(impRes.rows, expRes.rows, selectedProducts);
        rows = [...impRes.rows, ...expRes.rows];
      } else {
        const resBatch = await runBatchedProductQueries({
          products: selectedProducts,
          flow,
          from: fromRaw,
          to: toRaw,
          monthDetail,
          includeVia,
          extractedAt,
        });
        failedProducts = resBatch.failedProducts;
        lastError = resBatch.lastError;
        if (failedProducts.length === selectedProducts.length) {
          const isTimeout = lastError.includes('AbortError');
          return res.status(isTimeout ? 504 : 502).json({
            ok: false,
            status: 'source_error',
            source: 'comex_api',
            error: isTimeout
              ? 'Tempo limite excedido ao consultar api-comexstat.mdic.gov.br. Tente novamente ou suba a planilha CSV/XLSX oficial.'
              : 'Falha de resposta da API pública do Comex Stat. Nenhum dado foi inventado; tente novamente ou use Fontes & Upload.',
          });
        }
        rows = resBatch.rows;
      }

      if (failedProducts.length > 0) {
        coverageWarnings.push(
          `Cobertura parcial nesta consulta: falha temporária ao consultar ${failedProducts.map((p) => ENERGY_PRODUCTS[p].shortName).join(', ')}.`,
        );
      }

      rows.sort((a, b) => b.fobUsd - a.fobUsd || b.netKg - a.netKg);

      const additiveRows = rows.filter((r) => !r.nonAdditive);
      const totalKg = additiveRows.reduce((acc, r) => acc + r.netKg, 0);
      const totalBbl = additiveRows.reduce((acc, r) => acc + r.volumeBbl, 0);
      const totalGasMm3 = additiveRows.reduce((acc, r) => acc + (r.volumeGasMm3 || 0), 0);
      const totalM3Est = additiveRows.reduce((acc, r) => acc + (r.volumeM3Estimated || 0), 0);
      const totalFob = additiveRows.reduce((acc, r) => acc + r.fobUsd, 0);
      const totalTons = totalKg / 1000;

      const byProduct: ComexProductBreakdown[] = selectedProducts.map((pid) => {
        const subset = additiveRows.filter((r) => r.productId === pid);
        const pKg = subset.reduce((s, r) => s + r.netKg, 0);
        const pTons = pKg / 1000;
        const pBbl = subset.reduce((s, r) => s + r.volumeBbl, 0);
        const pGas = subset.reduce((s, r) => s + (r.volumeGasMm3 || 0), 0);
        const pM3 = subset.reduce((s, r) => s + (r.volumeM3Estimated || 0), 0);
        const pFob = subset.reduce((s, r) => s + r.fobUsd, 0);
        const pStat = subset.reduce((s, r) => s + (r.statisticalQuantity || 0), 0);
        const statUnit = subset.find((r) => r.statisticalUnit)?.statisticalUnit;
        return {
          productId: pid,
          familyId: ENERGY_PRODUCTS[pid].familyId,
          ncm: ENERGY_PRODUCTS[pid].formattedNcm,
          records: subset.length,
          netKg: Math.round(pKg),
          statisticalQuantity: pStat > 0 ? Math.round(pStat) : undefined,
          statisticalUnit: statUnit,
          volumeBbl: Math.round(pBbl),
          volumeGasMm3: Number(pGas.toFixed(3)),
          volumeM3Estimated: Number(pM3.toFixed(2)),
          fobUsd: Math.round(pFob),
          weightedFobPerTon: computeWeightedUnitValue(pFob, pTons),
          weightedFobPerBbl: pid === 'crude_oil' ? computeWeightedUnitValue(pFob, pBbl) : undefined,
          nonAdditive: ENERGY_PRODUCTS[pid].nonAdditive,
        };
      });

      const byFamily: ComexFamilyBreakdown[] = (['crude', 'natural_gas', 'fuels'] as EnergyFamilyId[]).map(
        (fid) => {
          const fRows = additiveRows.filter((r) => r.familyId === fid);
          return {
            familyId: fid,
            records: fRows.length,
            netKg: Math.round(fRows.reduce((s, r) => s + r.netKg, 0)),
            fobUsd: Math.round(fRows.reduce((s, r) => s + r.fobUsd, 0)),
            productCount: new Set(fRows.map((r) => r.productId)).size,
          };
        },
      );

      // Comparação opcional com período equivalente anterior (YoY)
      let previousPeriod: PreviousPeriodComparison | undefined;
      if (includePreviousPeriod && mode !== 'comparative') {
        const prevFrom = shiftPeriodOneYearBack(fromRaw);
        const prevTo = shiftPeriodOneYearBack(toRaw);
        try {
          const prevRes = await runBatchedProductQueries({
            products: selectedProducts,
            flow,
            from: prevFrom,
            to: prevTo,
            monthDetail: false,
            includeVia: false,
            extractedAt,
          });
          const prevKg = prevRes.rows.reduce((s, r) => s + r.netKg, 0);
          const prevFob = prevRes.rows.reduce((s, r) => s + r.fobUsd, 0);
          previousPeriod = {
            from: prevFrom,
            to: prevTo,
            status: prevRes.rows.length === 0 ? 'zero_observed' : 'ok',
            netKg: Math.round(prevKg),
            fobUsd: Math.round(prevFob),
            netKgDeltaPct: prevKg > 0 ? Number((((totalKg - prevKg) / prevKg) * 100).toFixed(1)) : null,
            fobUsdDeltaPct: prevFob > 0 ? Number((((totalFob - prevFob) / prevFob) * 100).toFixed(1)) : null,
          };
        } catch {
          previousPeriod = {
            from: prevFrom,
            to: prevTo,
            status: 'source_error',
            netKg: 0,
            fobUsd: 0,
            netKgDeltaPct: null,
            fobUsdDeltaPct: null,
          };
        }
      }

      const ncmLabel =
        selectedProducts.length === 1
          ? ENERGY_PRODUCTS[selectedProducts[0]].formattedNcm
          : `${selectedProducts.length} produtos (${selectedProducts.map((p) => ENERGY_PRODUCTS[p].shortName).join(', ')})`;

      const status =
        failedProducts.length > 0
          ? 'partial_coverage'
          : additiveRows.length === 0
            ? 'zero_observed'
            : 'ok';

      const resolvedNcmCodes = Array.from(
        new Set(selectedProducts.flatMap((pid) => ENERGY_PRODUCTS[pid].ncmCodes)),
      ).sort();

      const queryMeta: ComexQueryResponse['query'] = {
        mode,
        flow,
        family,
        product: productFilter,
        selectedProducts,
        from: fromRaw,
        to: toRaw,
        ncm: ncmLabel,
        monthDetail,
      };
      const totalsMeta: ComexQueryResponse['totals'] = {
        records: additiveRows.length,
        netKg: Math.round(totalKg),
        volumeBbl: Math.round(totalBbl),
        volumeGasMm3: Number(totalGasMm3.toFixed(3)),
        volumeM3Estimated: Number(totalM3Est.toFixed(2)),
        fobUsd: Math.round(totalFob),
        // Preço unitário ponderado calculado apenas quando há homogeneidade de produto
        weightedFobPerBbl:
          selectedProducts.length === 1 && selectedProducts[0] === 'crude_oil'
            ? computeWeightedUnitValue(totalFob, totalBbl)
            : 0,
        weightedFobPerTon:
          selectedProducts.length === 1 ? computeWeightedUnitValue(totalFob, totalTons) : 0,
      };
      const snapshotHash = computeComexSnapshotHash({
        ncmCatalogVersion: NCM_CATALOG_METADATA.version,
        fetchedAt: extractedAt,
        query: queryMeta,
        totals: totalsMeta,
        rowCount: additiveRows.length,
      });

      const responsePayload: ComexQueryResponse = {
        ok: true,
        status,
        source: 'comex_api',
        sourceUrl: 'https://comexstat.mdic.gov.br/pt/geral',
        cached: false,
        fetchedAt: extractedAt,
        ncmCatalogVersion: NCM_CATALOG_METADATA.version,
        snapshotHash,
        extractionParameters: {
          endpoint: COMEX_API_ENDPOINT,
          ncmCodes: resolvedNcmCodes,
          mode,
          flow,
          family,
          from: fromRaw,
          to: toRaw,
          monthDetail,
          includeVia,
          includePreviousPeriod,
        },
        query: queryMeta,
        totals: totalsMeta,
        byFamily,
        byProduct,
        comparative,
        previousPeriod,
        coverageWarnings,
        rows: additiveRows,
      };

      // Cache somente para consultas públicas ao Comex Stat (com limite de entradas)
      if (comexCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = comexCache.keys().next().value;
        if (oldestKey) comexCache.delete(oldestKey);
      }
      comexCache.set(cacheKey, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        payload: responsePayload,
      });

      res.setHeader('Cache-Control', 'public, max-age=300');
      return res.json(responsePayload);
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      return res.status(504).json({
        ok: false,
        status: 'source_error',
        source: 'comex_api',
        error: isTimeout
          ? 'Tempo limite excedido ao consultar api-comexstat.mdic.gov.br. Tente novamente ou suba a planilha CSV/XLSX oficial.'
          : 'Não foi possível conectar à API pública do Comex Stat neste momento. Utilize o importador CSV/XLSX na aba Fontes & Upload.',
      });
    }
  });

  /**
   * Parser real de planilhas CSV / XLSX / XLS (ANP Desembaraços, ANP Produção/Refino,
   * ANP Bunker, Comex Stat CSV e ANTAQ) com carregamento sob demanda do leitor Excel,
   * limite de tamanho/frequência, timeout e política explícita de nunca cachear uploads.
   */
  app.post('/api/upload/parse', uploadRateLimit, upload.single('file'), async (req, res) => {
    req.setTimeout(ROUTE_UPLOAD_TIMEOUT_MS);
    res.setTimeout(ROUTE_UPLOAD_TIMEOUT_MS);
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    try {
      const file = req.file;
      if (!file) {
        return res.status(400).json({ ok: false, error: 'Nenhum arquivo enviado.' });
      }

      const sourceHintRaw = String(req.body?.sourceHint || 'auto').trim();
      const sourceHint = ALLOWED_UPLOAD_SOURCES.has(sourceHintRaw) ? sourceHintRaw : 'auto';
      const referencePeriod =
        typeof req.body?.referencePeriod === 'string'
          ? req.body.referencePeriod.trim().slice(0, 10)
          : undefined;
      if (
        referencePeriod &&
        !/^\d{4}(-(0[1-9]|1[0-2]))?$/.test(referencePeriod)
      ) {
        return res.status(400).json({
          ok: false,
          error: 'Período de referência inválido. Use formato AAAA ou AAAA-MM.',
        });
      }
      const flowDirectionRaw = String(req.body?.flowDirection || 'auto').trim();
      const flowDirection: 'auto' | 'import' | 'export' =
        flowDirectionRaw === 'import' || flowDirectionRaw === 'export' ? flowDirectionRaw : 'auto';

      // Carregamento sob demanda do leitor de Excel (não pesa na inicialização do servidor)
      const XLSX = await import('xlsx');
      const workbook = XLSX.read(file.buffer, { type: 'buffer', raw: false });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        return res.status(400).json({ ok: false, error: 'Planilha vazia ou ilegível.' });
      }

      const sheet = workbook.Sheets[firstSheetName];
      const rawObjects = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
        defval: '',
        raw: false,
      });

      if (!rawObjects.length) {
        return res.status(400).json({
          ok: false,
          error: 'Nenhuma linha de dados encontrada na primeira aba da planilha.',
        });
      }

      const headers = Object.keys(rawObjects[0]).filter((h) => !h.startsWith('__EMPTY'));
      const result = parseUploadedSpreadsheetRows({
        rawObjects,
        headers,
        fileName: file.originalname,
        sourceHint,
        referencePeriod,
        flowDirection,
      });

      if (!result.ok) {
        return res.status(400).json(result);
      }
      return res.json(result);
    } catch (err) {
      return res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Erro ao interpretar a planilha enviada.',
      });
    }
  });

  // Tratamento de erros do multer
  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err instanceof Error) {
      return res.status(400).json({ ok: false, error: err.message });
    }
    return next(err);
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Observatório dos Fluxos Energéticos Brasil ativo em http://localhost:${PORT}`);
  });
}

// Só sobe o servidor HTTP quando executado diretamente (permite importar helpers em testes automatizados)
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  startServer();
}
