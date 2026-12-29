import {
  ENERGY_PRODUCTS,
  NCM_CATALOG_METADATA,
  resolveQueryableProducts,
} from '../data/ncmCatalog';
import { EMBEDDED_SNAPSHOTS } from '../data/embeddedSnapshots';
import type {
  ComexFlowDirection,
  ComexQueryMode,
  ComexQueryResponse,
  EnergyProductId,
  FamilyFilterId,
  UploadParseResponse,
} from '../types/observatory';

export interface ComexQueryParams {
  mode: ComexQueryMode;
  flow?: ComexFlowDirection;
  family: FamilyFilterId;
  products: EnergyProductId[];
  from: string;
  to: string;
  monthDetail: boolean;
  includeVia?: boolean;
  includePreviousPeriod?: boolean;
}

export interface ComexQueryWithFallbackResult {
  data: ComexQueryResponse;
  usedFallback: boolean;
  isStale?: boolean;
  fallbackSavedAt?: string;
  fallbackSnapshotHash?: string;
  fallbackReason?: string;
  fallbackOrigin?: 'local' | 'embedded';
}

export interface UploadMetadataOverrides {
  referencePeriod?: string;
  flowDirection?: 'auto' | 'import' | 'export';
}

export interface StoredComexSnapshot {
  key: string;
  savedAt: string;
  ncmVersion: string;
  sourceUrl?: string;
  snapshotHash?: string;
  params: ComexQueryParams;
  resolvedProducts: EnergyProductId[];
  resolvedNcms: string[];
  response: ComexQueryResponse;
}

const SNAPSHOT_STORAGE_KEY = 'observatorio_comex_snapshots_v2';
const MAX_STORED_SNAPSHOTS = 10;
export const SNAPSHOT_STALE_MS = 24 * 60 * 60 * 1000; // 24 horas
const CLIENT_FETCH_TIMEOUT_MS = 25000;

export function resolveSnapshotNcms(
  family: FamilyFilterId,
  products: EnergyProductId[],
): { resolvedProducts: EnergyProductId[]; resolvedNcms: string[] } {
  const resolvedProducts = [...resolveQueryableProducts(family, products)].sort();
  const ncms = Array.from(
    new Set(resolvedProducts.flatMap((id) => ENERGY_PRODUCTS[id]?.ncmCodes || [])),
  ).sort();
  return { resolvedProducts, resolvedNcms: ncms };
}

export function buildComexSnapshotKey(params: ComexQueryParams): string {
  const { resolvedProducts, resolvedNcms } = resolveSnapshotNcms(params.family, params.products);
  const effectiveFlow = params.flow || (params.mode === 'export' ? 'export' : 'import');
  return [
    NCM_CATALOG_METADATA.version,
    params.mode,
    effectiveFlow,
    params.family,
    resolvedProducts.join(','),
    resolvedNcms.join(','),
    params.from,
    params.to,
    params.monthDetail ? 'm1' : 'm0',
    params.includeVia === false ? 'via0' : 'via1',
    params.includePreviousPeriod ? 'yoy1' : 'yoy0',
  ].join('|');
}

export function doesSnapshotMatchParams(
  snapshot: StoredComexSnapshot,
  params: ComexQueryParams,
): boolean {
  if (!snapshot || !snapshot.response || !Array.isArray(snapshot.response.rows)) return false;
  if (snapshot.ncmVersion !== NCM_CATALOG_METADATA.version) return false;
  if (snapshot.key !== buildComexSnapshotKey(params)) return false;

  const q = snapshot.response.query;
  if (!q) return false;
  if (q.mode !== params.mode) return false;
  if (q.family !== params.family) return false;
  if (q.from !== params.from || q.to !== params.to) return false;
  if (Boolean(q.monthDetail) !== Boolean(params.monthDetail)) return false;

  const { resolvedProducts } = resolveSnapshotNcms(params.family, params.products);
  const storedProducts = [...(q.selectedProducts || [])].sort();
  if (resolvedProducts.length !== storedProducts.length) return false;
  for (let i = 0; i < resolvedProducts.length; i++) {
    if (resolvedProducts[i] !== storedProducts[i]) return false;
  }
  return true;
}

export function isSnapshotStale(savedAtIso: string, nowMs = Date.now()): boolean {
  const ts = Date.parse(savedAtIso);
  if (!Number.isFinite(ts)) return true;
  return nowMs - ts > SNAPSHOT_STALE_MS;
}

function readStoredSnapshots(): StoredComexSnapshot[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(SNAPSHOT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is StoredComexSnapshot =>
        Boolean(
          item &&
            typeof item.key === 'string' &&
            item.response &&
            Array.isArray(item.response.rows),
        ),
    );
  } catch {
    return [];
  }
}

export function saveValidatedSnapshot(
  params: ComexQueryParams,
  response: ComexQueryResponse,
): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const key = buildComexSnapshotKey(params);
    const { resolvedProducts, resolvedNcms } = resolveSnapshotNcms(params.family, params.products);
    const existing = readStoredSnapshots().filter((item) => item.key !== key);
    const nextEntry: StoredComexSnapshot = {
      key,
      savedAt: response.fetchedAt || new Date().toISOString(),
      ncmVersion: NCM_CATALOG_METADATA.version,
      sourceUrl: response.sourceUrl || 'https://comexstat.mdic.gov.br/pt/geral',
      snapshotHash: response.snapshotHash,
      params: { ...params, products: [...params.products] },
      resolvedProducts,
      resolvedNcms,
      response,
    };
    const nextList = [nextEntry, ...existing].slice(0, MAX_STORED_SNAPSHOTS);
    window.localStorage.setItem(SNAPSHOT_STORAGE_KEY, JSON.stringify(nextList));
  } catch {
    // Silencia quota excedida ou modo privado sem interromper a consulta ao vivo
  }
}

/**
 * Recupera EXCLUSIVAMENTE um snapshot com correspondência exata de família, produtos,
 * códigos NCM, período, direção, granularidade e versão do catálogo.
 * Nunca retorna dados de outro período, produto ou direção como fallback.
 */
export function loadExactValidatedSnapshot(params: ComexQueryParams): {
  snapshot: StoredComexSnapshot;
  isStale: boolean;
} | null {
  const snapshots = readStoredSnapshots();
  if (snapshots.length === 0) return null;
  const exact = snapshots.find((s) => doesSnapshotMatchParams(s, params));
  if (!exact) return null;
  return {
    snapshot: exact,
    isStale: isSnapshotStale(exact.savedAt),
  };
}

/**
 * Extrações oficiais incorporadas à edição estática (recorte padrão e
 * perguntas rápidas do Observatório, período de referência 2025).
 * Cada arquivo público foi gerado a partir de uma consulta real ao
 * Comex Stat/MDIC e é validado pela MESMA função de correspondência exata
 * dos snapshots locais: só é usado quando família, produtos/NCM, período,
 * direção, granularidade e versão do catálogo coincidem integralmente
 * com os filtros ativos.
 */
const embeddedFilePromises = new Map<string, Promise<StoredComexSnapshot | null>>();

function fetchEmbeddedSnapshotFile(file: string): Promise<StoredComexSnapshot | null> {
  let pending = embeddedFilePromises.get(file);
  if (!pending) {
    pending = (async () => {
      try {
        const res = await fetch(`/embedded/${file}`, { cache: 'force-cache' });
        if (!res.ok) return null;
        const parsed = (await res.json()) as StoredComexSnapshot;
        if (!parsed || typeof parsed.key !== 'string' || !Array.isArray(parsed.response?.rows)) {
          return null;
        }
        return parsed;
      } catch {
        return null;
      }
    })();
    embeddedFilePromises.set(file, pending);
  }
  return pending;
}

export async function loadEmbeddedExactSnapshot(params: ComexQueryParams): Promise<{
  snapshot: StoredComexSnapshot;
  isStale: boolean;
} | null> {
  const key = buildComexSnapshotKey(params);
  const entry = EMBEDDED_SNAPSHOTS.find((item) => item.key === key);
  if (!entry) return null;
  const embedded = await fetchEmbeddedSnapshotFile(entry.file);
  if (!embedded) return null;
  if (!doesSnapshotMatchParams(embedded, params)) return null;
  return { snapshot: embedded, isStale: isSnapshotStale(embedded.savedAt) };
}

export interface TradeDataAdapter {
  queryComexFlows(params: ComexQueryParams): Promise<ComexQueryResponse>;
  queryComexFlowsWithFallback(params: ComexQueryParams): Promise<ComexQueryWithFallbackResult>;
  parseUploadedSpreadsheet(
    file: File,
    sourceHint?: string,
    overrides?: UploadMetadataOverrides,
  ): Promise<UploadParseResponse>;
}

/**
 * Adaptador HTTP desacoplado da interface React com preservação estritamente exata
 * da última extração pública validada para o mesmo recorte (nunca substitui por outro recorte).
 */
export const httpTradeDataClient: TradeDataAdapter = {
  async queryComexFlows(params: ComexQueryParams): Promise<ComexQueryResponse> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), CLIENT_FETCH_TIMEOUT_MS);
    try {
      const res = await fetch('/api/comex/flows', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          mode: params.mode,
          flow: params.flow || (params.mode === 'export' ? 'export' : 'import'),
          family: params.family,
          products: params.products,
          from: params.from,
          to: params.to,
          monthDetail: params.monthDetail,
          includeVia: params.includeVia !== false,
          includePreviousPeriod: Boolean(params.includePreviousPeriod),
        }),
      });
      const json = (await res.json()) as ComexQueryResponse;
      if (!res.ok || !json.ok) {
        throw new Error(json.error || `Falha na consulta ao Comex Stat (HTTP ${res.status}).`);
      }
      return json;
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error('Tempo limite excedido na consulta ao Comex Stat/MDIC (25s).');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  },

  async queryComexFlowsWithFallback(
    params: ComexQueryParams,
  ): Promise<ComexQueryWithFallbackResult> {
    try {
      const liveData = await this.queryComexFlows(params);
      saveValidatedSnapshot(params, liveData);
      return { data: liveData, usedFallback: false };
    } catch (err) {
      const reason =
        err instanceof Error
          ? err.message
          : 'Indisponibilidade temporária da API Comex Stat/MDIC.';
      const exactMatch = loadExactValidatedSnapshot(params);
      if (exactMatch) {
        return {
          data: exactMatch.snapshot.response,
          usedFallback: true,
          isStale: exactMatch.isStale,
          fallbackSavedAt: exactMatch.snapshot.savedAt,
          fallbackSnapshotHash:
            exactMatch.snapshot.snapshotHash || exactMatch.snapshot.response.snapshotHash,
          fallbackReason: reason,
          fallbackOrigin: 'local',
        };
      }
      const embeddedMatch = await loadEmbeddedExactSnapshot(params);
      if (embeddedMatch) {
        return {
          data: embeddedMatch.snapshot.response,
          usedFallback: true,
          isStale: embeddedMatch.isStale,
          fallbackSavedAt: embeddedMatch.snapshot.savedAt,
          fallbackSnapshotHash:
            embeddedMatch.snapshot.snapshotHash || embeddedMatch.snapshot.response.snapshotHash,
          fallbackReason: reason,
          fallbackOrigin: 'embedded',
        };
      }
      throw err;
    }
  },

  async parseUploadedSpreadsheet(
    file: File,
    sourceHint = 'auto',
    overrides?: UploadMetadataOverrides,
  ): Promise<UploadParseResponse> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('sourceHint', sourceHint);
    if (overrides?.referencePeriod?.trim()) {
      formData.append('referencePeriod', overrides.referencePeriod.trim());
    }
    if (overrides?.flowDirection && overrides.flowDirection !== 'auto') {
      formData.append('flowDirection', overrides.flowDirection);
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), CLIENT_FETCH_TIMEOUT_MS);
    try {
      const res = await fetch('/api/upload/parse', {
        method: 'POST',
        body: formData,
        cache: 'no-store',
        signal: controller.signal,
      });
      const json = (await res.json()) as UploadParseResponse;
      if (!res.ok || !json.ok) {
        throw new Error(json.error || `Não foi possível interpretar o arquivo (HTTP ${res.status}).`);
      }
      return json;
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error('Tempo limite excedido ao processar a planilha enviada.');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  },
};
