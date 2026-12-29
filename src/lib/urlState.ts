import { ENERGY_PRODUCTS } from '../data/ncmCatalog';
import type {
  ComexQueryMode,
  CorridorModalType,
  CorridorRegionId,
  EnergyProductId,
  FamilyFilterId,
  WorkspaceTab,
} from '../types/observatory';

export type StudySlotId =
  | 'titr_kebco'
  | 'atlantic_waf_roadmap'
  | 'asia_lng_roadmap'
  | 'fuels_refining_roadmap';

export interface ShareableAppState {
  tab: WorkspaceTab;
  mode: ComexQueryMode;
  family: FamilyFilterId;
  products: EnergyProductId[];
  from: string;
  to: string;
  monthDetail: boolean;
  includePreviousPeriod: boolean;
  region: CorridorRegionId | 'all';
  modal: CorridorModalType | 'all';
  country: string;
  study: StudySlotId;
}

const VALID_TABS = new Set<WorkspaceTab>([
  'observatory',
  'corridors',
  'studies',
  'sources',
  'dossiers',
]);
const VALID_MODES = new Set<ComexQueryMode>(['import', 'export', 'comparative']);
const VALID_FAMILIES = new Set<FamilyFilterId>(['all', 'crude', 'natural_gas', 'fuels']);
const VALID_MODALS = new Set<CorridorModalType>(['maritime', 'pipeline', 'multimodal']);
const VALID_STUDIES = new Set<StudySlotId>([
  'titr_kebco',
  'atlantic_waf_roadmap',
  'asia_lng_roadmap',
  'fuels_refining_roadmap',
]);
const VALID_REGIONS = new Set<CorridorRegionId>([
  'east_asia',
  'south_southeast_asia',
  'middle_east_gulf',
  'middle_corridor_caspian',
  'russia_eurasia',
  'west_africa_south_atlantic',
  'north_africa_med',
  'europe',
  'north_america',
  'latam_caribbean',
  'oceania',
]);

const ALLOWED_KEYS = new Set([
  'aba',
  'modo',
  'familia',
  'produtos',
  'de',
  'ate',
  'mensal',
  'yoy',
  'regiao',
  'modal',
  'pais',
  'estudo',
]);

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export const DEFAULT_SHAREABLE_STATE: ShareableAppState = {
  tab: 'observatory',
  mode: 'comparative',
  family: 'all',
  products: [],
  from: '2025-01',
  to: '2025-12',
  monthDetail: false,
  includePreviousPeriod: false,
  region: 'all',
  modal: 'all',
  country: '',
  study: 'asia_lng_roadmap',
};

function sanitizeCountryQuery(raw: string | null): string {
  if (!raw) return '';
  return raw
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .trim()
    .slice(0, 60);
}

/**
 * Lê e valida parâmetros públicos analíticos da query string, retornando também
 * avisos sobre parâmetros inválidos ou rejeitados (como 'bunker' ou datas inconsistentes).
 * Nunca expõe nem lê credenciais, tokens ou conteúdo de dossiês privados.
 */
export function parseShareableUrlStateWithValidation(search: string): {
  state: ShareableAppState;
  warnings: string[];
} {
  const params = new URLSearchParams(search || '');
  const state: ShareableAppState = { ...DEFAULT_SHAREABLE_STATE };
  const warnings: string[] = [];

  for (const key of params.keys()) {
    if (!ALLOWED_KEYS.has(key)) {
      warnings.push(`Parâmetro não reconhecido ignorado: "${key}".`);
    }
  }

  const aba = params.get('aba');
  if (aba) {
    if (VALID_TABS.has(aba as WorkspaceTab)) {
      state.tab = aba as WorkspaceTab;
    } else {
      warnings.push(`Aba inválida na URL ("${aba}") ajustada para o Observatório.`);
    }
  }

  const modo = params.get('modo');
  if (modo) {
    if (VALID_MODES.has(modo as ComexQueryMode)) {
      state.mode = modo as ComexQueryMode;
    } else {
      warnings.push(`Direção inválida na URL ("${modo}") ajustada para Comparativo.`);
    }
  }

  const familia = params.get('familia');
  if (familia) {
    if (VALID_FAMILIES.has(familia as FamilyFilterId)) {
      state.family = familia as FamilyFilterId;
    } else {
      warnings.push(`Família inválida na URL ("${familia}") ajustada para Todas (3 famílias).`);
    }
  }

  const produtosRaw = params.get('produtos');
  if (produtosRaw) {
    const requested = produtosRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const validProducts: EnergyProductId[] = [];
    const rejected: string[] = [];

    for (const rawId of requested) {
      const id = rawId as EnergyProductId;
      const spec = ENERGY_PRODUCTS[id];
      if (spec?.comexQueryable && (state.family === 'all' || spec.familyId === state.family)) {
        if (!validProducts.includes(id)) validProducts.push(id);
      } else {
        rejected.push(rawId);
      }
    }
    state.products = validProducts;
    if (rejected.length > 0) {
      warnings.push(
        `Produto(s) ignorado(s) na URL por serem inválidos, não aditivos ou fora da família ativa: ${rejected.join(', ')}.`,
      );
    }
  }

  const de = params.get('de');
  if (de) {
    if (MONTH_RE.test(de)) {
      state.from = de;
    } else {
      warnings.push(`Período inicial inválido na URL ("${de}"); mantido padrão.`);
    }
  }

  const ate = params.get('ate');
  if (ate) {
    if (MONTH_RE.test(ate)) {
      state.to = ate;
    } else {
      warnings.push(`Período final inválido na URL ("${ate}"); mantido padrão.`);
    }
  }

  if (state.from > state.to) {
    warnings.push(
      `Intervalo invertido na URL (${state.from} > ${state.to}) restaurado para ${DEFAULT_SHAREABLE_STATE.from} a ${DEFAULT_SHAREABLE_STATE.to}.`,
    );
    state.from = DEFAULT_SHAREABLE_STATE.from;
    state.to = DEFAULT_SHAREABLE_STATE.to;
  }

  state.monthDetail = params.get('mensal') === '1';
  state.includePreviousPeriod = params.get('yoy') === '1';

  const regiao = params.get('regiao');
  if (regiao) {
    if (VALID_REGIONS.has(regiao as CorridorRegionId)) {
      state.region = regiao as CorridorRegionId;
    } else {
      warnings.push(`Região inválida na URL ("${regiao}") ignorada.`);
    }
  }

  const modal = params.get('modal');
  if (modal) {
    if (VALID_MODALS.has(modal as CorridorModalType)) {
      state.modal = modal as CorridorModalType;
    } else {
      warnings.push(`Modal inválido na URL ("${modal}") ignorado.`);
    }
  }

  const pais = sanitizeCountryQuery(params.get('pais'));
  if (pais) {
    state.country = pais;
  }

  const estudo = params.get('estudo');
  if (estudo) {
    if (VALID_STUDIES.has(estudo as StudySlotId)) {
      state.study = estudo as StudySlotId;
    } else {
      warnings.push(
        `Caderno inválido na URL ("${estudo}") ajustado para a publicação mais recente.`,
      );
    }
  }

  return { state, warnings };
}

export function parseShareableUrlState(search: string): ShareableAppState {
  return parseShareableUrlStateWithValidation(search).state;
}

/**
 * Constrói query string limpa contendo apenas parâmetros públicos analíticos.
 * Nunca serializa bunker, credenciais, tokens ou dados de dossiês individuais.
 */
export function buildShareableSearch(state: ShareableAppState, shareFull = false): string {
  const params = new URLSearchParams();

  if (shareFull || state.tab !== 'observatory') {
    params.set('aba', state.tab);
  }

  if (state.tab === 'observatory' || shareFull) {
    if (shareFull || state.mode !== DEFAULT_SHAREABLE_STATE.mode) {
      params.set('modo', state.mode);
    }
    if (shareFull || state.family !== DEFAULT_SHAREABLE_STATE.family) {
      params.set('familia', state.family);
    }
    const safeProducts = state.products.filter(
      (id) =>
        ENERGY_PRODUCTS[id]?.comexQueryable &&
        (state.family === 'all' || ENERGY_PRODUCTS[id].familyId === state.family),
    );
    if (safeProducts.length > 0) {
      params.set('produtos', Array.from(new Set(safeProducts)).join(','));
    }
    if (shareFull || state.from !== DEFAULT_SHAREABLE_STATE.from) {
      params.set('de', state.from);
    }
    if (shareFull || state.to !== DEFAULT_SHAREABLE_STATE.to) {
      params.set('ate', state.to);
    }
    if (state.monthDetail) {
      params.set('mensal', '1');
    }
    if (state.includePreviousPeriod) {
      params.set('yoy', '1');
    }
    if (state.region !== 'all') {
      params.set('regiao', state.region);
    }
    if (state.modal !== 'all') {
      params.set('modal', state.modal);
    }
    const cleanCountry = sanitizeCountryQuery(state.country);
    if (cleanCountry) {
      params.set('pais', cleanCountry);
    }
  } else if (state.tab === 'corridors' && state.region !== 'all') {
    params.set('regiao', state.region);
  } else if (state.tab === 'studies' && state.study !== DEFAULT_SHAREABLE_STATE.study) {
    params.set('estudo', state.study);
  }

  const qs = params.toString();
  return qs ? `?${qs}` : '';
}
