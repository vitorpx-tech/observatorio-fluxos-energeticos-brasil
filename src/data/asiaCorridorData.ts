import type { CorridorRegionId, ProvenanceStamp } from '../types/observatory';
import { STUDY_03_METADATA } from './ncmCatalog';

/**
 * Base verificada extraída diretamente do conjunto de dados publicado no Zenodo:
 * "Fluxos Energéticos Brasil–Ásia — Petróleo Bruto e GNL (janeiro de 2015 a novembro de 2026)"
 * Versão 1.0 · Data-base 28/12/2026 · DOI 10.5281/zenodo.25735794
 * Associado ao relatório v1.3 · DOI 10.5281/zenodo.25735784
 *
 * Regras rigorosas preservadas da fonte:
 * - Petróleo bruto (2709.00.10), Outros (2709.00.90) e GNL (2711.11.00) nunca são somados entre si.
 * - China, Hong Kong, Macau e Taiwan mantidos separados conforme códigos MDIC.
 * - Destinos/origens aduaneiros não comprovam rotas marítimas físicas, terminais nem consumo final.
 * - Ausência de registro em consulta completa é diferenciada de erro ou dado indisponível.
 */

export type AsiaDatasetWindowId = 'total' | '2026M11' | '2025';
export type AsiaSubregionLabel = 'Ásia Oriental' | 'Ásia Meridional' | 'Sudeste Asiático';

export interface AsiaWindowBenchmark {
  id: string;
  windowId: AsiaDatasetWindowId;
  windowLabel: string;
  productId: 'crude_oil' | 'lng';
  ncm: '2709.00.10' | '2711.11.00';
  flow: 'import' | 'export';
  scope: 'Ásia' | 'Mundo';
  /** null quando a consulta completa não retornou registros (nunca zero fabricado sem estado) */
  tons: number | null;
  fobUsd: number | null;
  cifUsd: number | null;
  worldSharePct: number | null;
  cr3Pct: number | null;
  hhi: number | null;
  activeMonths: number;
  top3Countries: string[];
  fobUsdPerTon: number | null;
  cifUsdPerTon: number | null;
  dataState: 'observed' | 'complete_empty';
  sourceName: string;
  sourceUrl: string;
  provenanceStamp: ProvenanceStamp;
}

export interface AsiaCrudeExportPartnerRow {
  id: string;
  country: string;
  comexCountryCode: string;
  subregion: AsiaSubregionLabel;
  regionId: CorridorRegionId;
  /** Acumulado Jan/2015–Nov/2026 (143 competências) */
  totalTons: number;
  totalFobUsd: number;
  totalAsiaSharePct: number;
  totalActiveMonths: number;
  totalFobUsdPerTon: number;
  /** Janela recente Jan–Nov/2026 (2026M11) — null quando sem registro nessa janela */
  recent2026M11Tons: number | null;
  recent2026M11FobUsd: number | null;
  recent2026M11AsiaSharePct: number | null;
  recent2026M11ActiveMonths: number;
  recent2026M11FobUsdPerTon: number | null;
  sourceName: string;
  sourceUrl: string;
  provenanceStamp: ProvenanceStamp;
}

export interface AsiaLngFlowRow {
  id: string;
  windowId: 'total' | '2026M11';
  scope: 'Mundo' | 'Ásia';
  flow: 'import' | 'export';
  country: string;
  tons: number;
  fobUsd: number;
  cifUsd: number | null;
  scopeSharePct: number;
  activeMonths: number;
  fobUsdPerTon: number;
  cifUsdPerTon: number | null;
  note?: string;
  sourceName: string;
  sourceUrl: string;
  provenanceStamp: ProvenanceStamp;
}

export interface AsiaDocumentedAbsencePartner {
  comexCountryCode: string;
  country: string;
  subregion: AsiaSubregionLabel;
}

export interface AsiaEnergyCorrelationMetric {
  id: string;
  pairLabel: string;
  variableX: string;
  variableY: string;
  pearsonR: number;
  pairedMonths: number;
  periodLabel: string;
  sourcesLabel: string;
  interpretationNote: string;
  provenanceStamp: ProvenanceStamp;
}

export interface AsiaAuditTrailCase {
  id: string;
  title: string;
  periodLabel: string;
  ncm: string;
  metricSummary: string;
  sourceName: string;
  sourceUrl: string;
  provenanceStamp: ProvenanceStamp;
  caveat: string;
}

const ASIA_DATASET_SOURCE =
  'MDIC/Comex Stat · Dataset Brasil–Ásia v1.0 (DOI 10.5281/zenodo.25735794 · data-base 28/12/2026)';

export const ASIA_DATASET_INTEGRITY_FILES = [
  { file: 'parceiros.csv', scope: '2.863 linhas observadas (mês × NCM × sentido × país, mundo e Ásia)', sha256Prefix: 'e828300440a5' },
  { file: 'asia.csv', scope: '23.166 células (143 meses × 27 parceiros × 3 NCM × 2 sentidos)', sha256Prefix: '7d40f9348fe5' },
  { file: 'mundo.csv', scope: '858 combinações mensais de controle mundial', sha256Prefix: '3cf3eadf0f72' },
  { file: 'via_URF.csv', scope: '508 declarações agregadas de GNL por via e URF', sha256Prefix: 'db2b1810801b' },
  { file: 'indicadores.csv', scope: '168 combinações validadas de janela, produto, sentido e escopo', sha256Prefix: 'ed2686c72161' },
  { file: 'ranking.csv', scope: '953 linhas de ranking por janela, NCM, sentido e escopo', sha256Prefix: 'c2e83206ba32' },
  { file: 'energia.csv', scope: '143 competências (EAR ONS até nov/2026 · MME gás até jun/2025)', sha256Prefix: '7d6787b94ed2' },
] as const;

export const ASIA_WINDOW_BENCHMARKS: AsiaWindowBenchmark[] = [
  // Petróleo Bruto 2709.00.10 — Exportação Brasil → Ásia e Mundo
  {
    id: 'asia_exp_crude_2026M11',
    windowId: '2026M11',
    windowLabel: 'Jan–Nov/2026 (2026M11)',
    productId: 'crude_oil',
    ncm: '2709.00.10',
    flow: 'export',
    scope: 'Ásia',
    tons: 66_083_095,
    fobUsd: 37_534_123_735,
    cifUsd: null,
    worldSharePct: 63.12,
    cr3Pct: 88.79,
    hhi: 5714,
    activeMonths: 11,
    top3Countries: ['China', 'Índia', 'Coreia do Sul'],
    fobUsdPerTon: 567.98,
    cifUsdPerTon: null,
    dataState: 'observed',
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'world_exp_crude_2026M11',
    windowId: '2026M11',
    windowLabel: 'Jan–Nov/2026 (2026M11)',
    productId: 'crude_oil',
    ncm: '2709.00.10',
    flow: 'export',
    scope: 'Mundo',
    tons: 104_691_478,
    fobUsd: 59_581_812_907,
    cifUsd: null,
    worldSharePct: 100.0,
    cr3Pct: 62.23,
    hhi: 2463,
    activeMonths: 11,
    top3Countries: ['China', 'Estados Unidos', 'Países Baixos (Holanda)'],
    fobUsdPerTon: 569.12,
    cifUsdPerTon: null,
    dataState: 'observed',
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'asia_exp_crude_total',
    windowId: 'total',
    windowLabel: 'Jan/2015 – Nov/2026 (143 meses)',
    productId: 'crude_oil',
    ncm: '2709.00.10',
    flow: 'export',
    scope: 'Ásia',
    tons: 495_241_496,
    fobUsd: 222_377_200_123,
    cifUsd: null,
    worldSharePct: 59.71,
    cr3Pct: 91.53,
    hhi: 6311,
    activeMonths: 143,
    top3Countries: ['China', 'Índia', 'Coreia do Sul'],
    fobUsdPerTon: 449.03,
    cifUsdPerTon: null,
    dataState: 'observed',
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'world_exp_crude_total',
    windowId: 'total',
    windowLabel: 'Jan/2015 – Nov/2026 (143 meses)',
    productId: 'crude_oil',
    ncm: '2709.00.10',
    flow: 'export',
    scope: 'Mundo',
    tons: 829_417_462,
    fobUsd: 372_400_488_635,
    cifUsd: null,
    worldSharePct: 100.0,
    cr3Pct: 65.29,
    hhi: 2505,
    activeMonths: 143,
    top3Countries: ['China', 'Estados Unidos', 'Espanha'],
    fobUsdPerTon: 448.99,
    cifUsdPerTon: null,
    dataState: 'observed',
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  // GNL 2711.11.00 — Importação Brasil (Mundo e Ásia separados)
  {
    id: 'world_imp_lng_2026M11',
    windowId: '2026M11',
    windowLabel: 'Jan–Nov/2026 (2026M11)',
    productId: 'lng',
    ncm: '2711.11.00',
    flow: 'import',
    scope: 'Mundo',
    tons: 1_620_555,
    fobUsd: 1_291_199_215,
    cifUsd: 1_331_167_060,
    worldSharePct: 100.0,
    cr3Pct: 79.33,
    hhi: 2914,
    activeMonths: 11,
    top3Countries: ['Estados Unidos', 'Reino Unido', 'Trinidad e Tobago'],
    fobUsdPerTon: 796.76,
    cifUsdPerTon: 821.43,
    dataState: 'observed',
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'asia_imp_lng_2026M11',
    windowId: '2026M11',
    windowLabel: 'Jan–Nov/2026 (2026M11)',
    productId: 'lng',
    ncm: '2711.11.00',
    flow: 'import',
    scope: 'Ásia',
    tons: null,
    fobUsd: null,
    cifUsd: null,
    worldSharePct: null,
    cr3Pct: null,
    hhi: null,
    activeMonths: 0,
    top3Countries: [],
    fobUsdPerTon: null,
    cifUsdPerTon: null,
    dataState: 'complete_empty',
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'world_imp_lng_total',
    windowId: 'total',
    windowLabel: 'Jan/2015 – Nov/2026 (131 meses ativos)',
    productId: 'lng',
    ncm: '2711.11.00',
    flow: 'import',
    scope: 'Mundo',
    tons: 31_982_949,
    fobUsd: 18_096_037_830,
    cifUsd: 18_899_368_801,
    worldSharePct: 100.0,
    cr3Pct: 71.24,
    hhi: 2840,
    activeMonths: 131,
    top3Countries: ['Estados Unidos', 'Nigéria', 'Trinidad e Tobago'],
    fobUsdPerTon: 565.8,
    cifUsdPerTon: 590.92,
    dataState: 'observed',
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'asia_imp_lng_total',
    windowId: 'total',
    windowLabel: 'Jan/2015 – Nov/2026 (2 meses ativos)',
    productId: 'lng',
    ncm: '2711.11.00',
    flow: 'import',
    scope: 'Ásia',
    tons: 55_549,
    fobUsd: 56_704_390,
    cifUsd: 58_838_056,
    worldSharePct: 0.17,
    cr3Pct: 100.0,
    hhi: 6412,
    activeMonths: 2,
    top3Countries: ['China', 'Singapura'],
    fobUsdPerTon: 1020.79,
    cifUsdPerTon: 1059.2,
    dataState: 'observed',
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'asia_exp_lng_total',
    windowId: 'total',
    windowLabel: 'Jan/2015 – Nov/2026 (6 meses ativos)',
    productId: 'lng',
    ncm: '2711.11.00',
    flow: 'export',
    scope: 'Ásia',
    tons: 167_964,
    fobUsd: 73_054_426,
    cifUsd: null,
    worldSharePct: 20.39,
    cr3Pct: 97.3,
    hhi: 5978,
    activeMonths: 6,
    top3Countries: ['Índia', 'Singapura', 'China'],
    fobUsdPerTon: 434.94,
    cifUsdPerTon: null,
    dataState: 'observed',
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
];

/**
 * 12 destinos asiáticos observados nas exportações brasileiras de petróleo bruto (NCM 2709.00.10)
 * entre Jan/2015 e Nov/2026 (soma exata: 495.241.496 t · 2026M11: 66.083.095 t).
 * China, Hong Kong, Macau e Taiwan mantidos estritamente separados conforme códigos MDIC.
 */
export const ASIA_CRUDE_EXPORT_PARTNERS: AsiaCrudeExportPartnerRow[] = [
  {
    id: 'asia_crude_exp_chn',
    country: 'China',
    comexCountryCode: '160',
    subregion: 'Ásia Oriental',
    regionId: 'east_asia',
    totalTons: 389_745_211,
    totalFobUsd: 175_184_883_592,
    totalAsiaSharePct: 78.7,
    totalActiveMonths: 143,
    totalFobUsdPerTon: 449.49,
    recent2026M11Tons: 49_310_715,
    recent2026M11FobUsd: 28_005_137_085,
    recent2026M11AsiaSharePct: 74.62,
    recent2026M11ActiveMonths: 11,
    recent2026M11FobUsdPerTon: 567.93,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'asia_crude_exp_ind',
    country: 'Índia',
    comexCountryCode: '361',
    subregion: 'Ásia Meridional',
    regionId: 'south_southeast_asia',
    totalTons: 44_591_819,
    totalFobUsd: 18_158_339_543,
    totalAsiaSharePct: 9.0,
    totalActiveMonths: 119,
    totalFobUsdPerTon: 407.21,
    recent2026M11Tons: 6_530_662,
    recent2026M11FobUsd: 3_688_951_268,
    recent2026M11AsiaSharePct: 9.88,
    recent2026M11ActiveMonths: 10,
    recent2026M11FobUsdPerTon: 564.87,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'asia_crude_exp_kor',
    country: 'Coreia do Sul',
    comexCountryCode: '190',
    subregion: 'Ásia Oriental',
    regionId: 'east_asia',
    totalTons: 18_980_175,
    totalFobUsd: 9_445_638_904,
    totalAsiaSharePct: 3.83,
    totalActiveMonths: 66,
    totalFobUsdPerTon: 497.66,
    recent2026M11Tons: 2_833_886,
    recent2026M11FobUsd: 1_625_054_579,
    recent2026M11AsiaSharePct: 4.29,
    recent2026M11ActiveMonths: 9,
    recent2026M11FobUsdPerTon: 573.44,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'asia_crude_exp_sgp',
    country: 'Singapura',
    comexCountryCode: '741',
    subregion: 'Sudeste Asiático',
    regionId: 'south_southeast_asia',
    totalTons: 18_122_390,
    totalFobUsd: 8_479_710_673,
    totalAsiaSharePct: 3.66,
    totalActiveMonths: 83,
    totalFobUsdPerTon: 467.91,
    recent2026M11Tons: 1_960_039,
    recent2026M11FobUsd: 1_049_105_084,
    recent2026M11AsiaSharePct: 2.97,
    recent2026M11ActiveMonths: 10,
    recent2026M11FobUsdPerTon: 535.25,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'asia_crude_exp_mys',
    country: 'Malásia',
    comexCountryCode: '455',
    subregion: 'Sudeste Asiático',
    regionId: 'south_southeast_asia',
    totalTons: 13_589_989,
    totalFobUsd: 6_094_675_150,
    totalAsiaSharePct: 2.74,
    totalActiveMonths: 85,
    totalFobUsdPerTon: 448.47,
    recent2026M11Tons: 1_277_026,
    recent2026M11FobUsd: 720_740_607,
    recent2026M11AsiaSharePct: 1.93,
    recent2026M11ActiveMonths: 4,
    recent2026M11FobUsdPerTon: 564.39,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'asia_crude_exp_idn',
    country: 'Indonésia',
    comexCountryCode: '365',
    subregion: 'Sudeste Asiático',
    regionId: 'south_southeast_asia',
    totalTons: 4_708_267,
    totalFobUsd: 2_539_318_078,
    totalAsiaSharePct: 0.95,
    totalActiveMonths: 19,
    totalFobUsdPerTon: 539.33,
    recent2026M11Tons: 2_556_036,
    recent2026M11FobUsd: 1_556_392_792,
    recent2026M11AsiaSharePct: 3.87,
    recent2026M11ActiveMonths: 9,
    recent2026M11FobUsdPerTon: 608.91,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'asia_crude_exp_twn',
    country: 'Taiwan (Formosa)',
    comexCountryCode: '161',
    subregion: 'Ásia Oriental',
    regionId: 'east_asia',
    totalTons: 1_900_768,
    totalFobUsd: 706_953_603,
    totalAsiaSharePct: 0.38,
    totalActiveMonths: 12,
    totalFobUsdPerTon: 371.93,
    recent2026M11Tons: null,
    recent2026M11FobUsd: null,
    recent2026M11AsiaSharePct: null,
    recent2026M11ActiveMonths: 0,
    recent2026M11FobUsdPerTon: null,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'asia_crude_exp_tha',
    country: 'Tailândia',
    comexCountryCode: '776',
    subregion: 'Sudeste Asiático',
    regionId: 'south_southeast_asia',
    totalTons: 1_647_780,
    totalFobUsd: 826_807_185,
    totalAsiaSharePct: 0.33,
    totalActiveMonths: 11,
    totalFobUsdPerTon: 501.77,
    recent2026M11Tons: 396_349,
    recent2026M11FobUsd: 231_430_585,
    recent2026M11AsiaSharePct: 0.6,
    recent2026M11ActiveMonths: 1,
    recent2026M11FobUsdPerTon: 583.91,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'asia_crude_exp_mmr',
    country: 'Mianmar',
    comexCountryCode: '093',
    subregion: 'Sudeste Asiático',
    regionId: 'south_southeast_asia',
    totalTons: 811_945,
    totalFobUsd: 417_622_622,
    totalAsiaSharePct: 0.16,
    totalActiveMonths: 3,
    totalFobUsdPerTon: 514.35,
    recent2026M11Tons: 811_945,
    recent2026M11FobUsd: 417_622_622,
    recent2026M11AsiaSharePct: 1.23,
    recent2026M11ActiveMonths: 3,
    recent2026M11FobUsdPerTon: 514.35,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'asia_crude_exp_phl',
    country: 'Filipinas',
    comexCountryCode: '267',
    subregion: 'Sudeste Asiático',
    regionId: 'south_southeast_asia',
    totalTons: 802_881,
    totalFobUsd: 386_287_298,
    totalAsiaSharePct: 0.16,
    totalActiveMonths: 8,
    totalFobUsdPerTon: 481.13,
    recent2026M11Tons: 406_437,
    recent2026M11FobUsd: 239_689_113,
    recent2026M11AsiaSharePct: 0.62,
    recent2026M11ActiveMonths: 4,
    recent2026M11FobUsdPerTon: 589.73,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'asia_crude_exp_hkg',
    country: 'Hong Kong',
    comexCountryCode: '351',
    subregion: 'Ásia Oriental',
    regionId: 'east_asia',
    totalTons: 209_206,
    totalFobUsd: 71_714_862,
    totalAsiaSharePct: 0.04,
    totalActiveMonths: 2,
    totalFobUsdPerTon: 342.8,
    recent2026M11Tons: null,
    recent2026M11FobUsd: null,
    recent2026M11AsiaSharePct: null,
    recent2026M11ActiveMonths: 0,
    recent2026M11FobUsdPerTon: null,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'asia_crude_exp_jpn',
    country: 'Japão',
    comexCountryCode: '399',
    subregion: 'Ásia Oriental',
    regionId: 'east_asia',
    totalTons: 131_065,
    totalFobUsd: 65_248_613,
    totalAsiaSharePct: 0.03,
    totalActiveMonths: 1,
    totalFobUsdPerTon: 497.83,
    recent2026M11Tons: null,
    recent2026M11FobUsd: null,
    recent2026M11AsiaSharePct: null,
    recent2026M11ActiveMonths: 0,
    recent2026M11FobUsdPerTon: null,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
];

/**
 * 15 parceiros asiáticos (entre os 27 monitorados no arquivo asia.csv) com ausência documentada
 * de registros aduaneiros em petróleo bruto e GNL em toda a série Jan/2015–Nov/2026.
 * Consulta completa sem registro ≠ falha de consulta.
 */
export const ASIA_DOCUMENTED_ABSENCE_PARTNERS: AsiaDocumentedAbsencePartner[] = [
  { comexCountryCode: '013', country: 'Afeganistão', subregion: 'Ásia Meridional' },
  { comexCountryCode: '081', country: 'Bangladesh', subregion: 'Ásia Meridional' },
  { comexCountryCode: '108', country: 'Brunei', subregion: 'Sudeste Asiático' },
  { comexCountryCode: '119', country: 'Butão', subregion: 'Ásia Meridional' },
  { comexCountryCode: '141', country: 'Camboja', subregion: 'Sudeste Asiático' },
  { comexCountryCode: '187', country: 'Coreia do Norte', subregion: 'Ásia Oriental' },
  { comexCountryCode: '420', country: 'Laos', subregion: 'Sudeste Asiático' },
  { comexCountryCode: '447', country: 'Macau', subregion: 'Ásia Oriental' },
  { comexCountryCode: '461', country: 'Maldivas', subregion: 'Ásia Meridional' },
  { comexCountryCode: '497', country: 'Mongólia', subregion: 'Ásia Oriental' },
  { comexCountryCode: '517', country: 'Nepal', subregion: 'Ásia Meridional' },
  { comexCountryCode: '576', country: 'Paquistão', subregion: 'Ásia Meridional' },
  { comexCountryCode: '750', country: 'Sri Lanka', subregion: 'Ásia Meridional' },
  { comexCountryCode: '795', country: 'Timor Leste', subregion: 'Sudeste Asiático' },
  { comexCountryCode: '858', country: 'Vietnã', subregion: 'Sudeste Asiático' },
];

/**
 * Principais fluxos de GNL (NCM 2711.11.00) do conjunto de dados Brasil–Ásia v1.0.
 * Mantidos estritamente separados por sentido (Importação vs. Exportação) e escopo (Mundo vs. Ásia).
 */
export const ASIA_LNG_VERIFIED_FLOWS: AsiaLngFlowRow[] = [
  // Top 8 origens mundiais de importação de GNL (Jan/2015–Nov/2026 · total mundo 31.982.949 t)
  {
    id: 'lng_imp_world_usa_total',
    windowId: 'total',
    scope: 'Mundo',
    flow: 'import',
    country: 'Estados Unidos',
    tons: 15_910_015,
    fobUsd: 10_459_764_790,
    cifUsd: 10_862_897_381,
    scopeSharePct: 49.75,
    activeMonths: 99,
    fobUsdPerTon: 657.43,
    cifUsdPerTon: 682.77,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'lng_imp_world_nga_total',
    windowId: 'total',
    scope: 'Mundo',
    flow: 'import',
    country: 'Nigéria',
    tons: 3_601_119,
    fobUsd: 1_638_405_264,
    cifUsd: 1_698_294_920,
    scopeSharePct: 11.26,
    activeMonths: 38,
    fobUsdPerTon: 454.97,
    cifUsdPerTon: 471.6,
    note: 'Coincide integralmente com a série verificada Atlântico Sul & África Ocidental.',
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'lng_imp_world_tto_total',
    windowId: 'total',
    scope: 'Mundo',
    flow: 'import',
    country: 'Trinidad e Tobago',
    tons: 3_273_111,
    fobUsd: 1_550_970_963,
    cifUsd: 1_600_290_811,
    scopeSharePct: 10.23,
    activeMonths: 43,
    fobUsdPerTon: 473.85,
    cifUsdPerTon: 488.92,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'lng_imp_world_qat_total',
    windowId: 'total',
    scope: 'Mundo',
    flow: 'import',
    country: 'Catar',
    tons: 2_715_558,
    fobUsd: 1_076_698_116,
    cifUsd: 1_225_909_826,
    scopeSharePct: 8.49,
    activeMonths: 27,
    fobUsdPerTon: 396.49,
    cifUsdPerTon: 451.44,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'lng_imp_world_gbr_total',
    windowId: 'total',
    scope: 'Mundo',
    flow: 'import',
    country: 'Reino Unido',
    tons: 1_871_879,
    fobUsd: 1_198_791_623,
    cifUsd: 1_239_946_472,
    scopeSharePct: 5.85,
    activeMonths: 26,
    fobUsdPerTon: 640.42,
    cifUsdPerTon: 662.41,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'lng_imp_world_nor_total',
    windowId: 'total',
    scope: 'Mundo',
    flow: 'import',
    country: 'Noruega',
    tons: 1_321_992,
    fobUsd: 510_436_091,
    cifUsd: 538_106_452,
    scopeSharePct: 4.13,
    activeMonths: 18,
    fobUsdPerTon: 386.11,
    cifUsdPerTon: 407.04,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'lng_imp_world_ago_total',
    windowId: 'total',
    scope: 'Mundo',
    flow: 'import',
    country: 'Angola',
    tons: 646_095,
    fobUsd: 204_162_467,
    cifUsd: 210_798_106,
    scopeSharePct: 2.02,
    activeMonths: 9,
    fobUsdPerTon: 315.99,
    cifUsdPerTon: 326.26,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'lng_imp_world_gnq_total',
    windowId: 'total',
    scope: 'Mundo',
    flow: 'import',
    country: 'Guiné Equatorial',
    tons: 442_458,
    fobUsd: 189_521_322,
    cifUsd: 194_745_157,
    scopeSharePct: 1.38,
    activeMonths: 8,
    fobUsdPerTon: 428.34,
    cifUsdPerTon: 440.14,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  // Jan–Nov/2026 (2026M11) — origens materiais de importação de GNL (total 1.620.555 t)
  {
    id: 'lng_imp_world_usa_2026M11',
    windowId: '2026M11',
    scope: 'Mundo',
    flow: 'import',
    country: 'Estados Unidos',
    tons: 742_697,
    fobUsd: 562_728_290,
    cifUsd: 583_987_523,
    scopeSharePct: 45.83,
    activeMonths: 10,
    fobUsdPerTon: 757.68,
    cifUsdPerTon: 786.31,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'lng_imp_world_gbr_2026M11',
    windowId: '2026M11',
    scope: 'Mundo',
    flow: 'import',
    country: 'Reino Unido',
    tons: 382_503,
    fobUsd: 377_490_127,
    cifUsd: 384_831_434,
    scopeSharePct: 23.6,
    activeMonths: 7,
    fobUsdPerTon: 986.89,
    cifUsdPerTon: 1006.09,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'lng_imp_world_tto_2026M11',
    windowId: '2026M11',
    scope: 'Mundo',
    flow: 'import',
    country: 'Trinidad e Tobago',
    tons: 160_460,
    fobUsd: 161_254_125,
    cifUsd: 164_381_037,
    scopeSharePct: 9.9,
    activeMonths: 3,
    fobUsdPerTon: 1004.95,
    cifUsdPerTon: 1024.44,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'lng_imp_world_mex_2026M11',
    windowId: '2026M11',
    scope: 'Mundo',
    flow: 'import',
    country: 'México',
    tons: 150_760,
    fobUsd: 70_371_609,
    cifUsd: 75_293_336,
    scopeSharePct: 9.3,
    activeMonths: 3,
    fobUsdPerTon: 466.78,
    cifUsdPerTon: 499.42,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'lng_imp_world_bol_2026M11',
    windowId: '2026M11',
    scope: 'Mundo',
    flow: 'import',
    country: 'Bolívia',
    tons: 126_542,
    fobUsd: 56_643_329,
    cifUsd: 58_888_013,
    scopeSharePct: 7.81,
    activeMonths: 3,
    fobUsdPerTon: 447.62,
    cifUsdPerTon: 465.36,
    note: 'Trilha de auditoria preservada sem reclassificação (via AÉREA / URF Corumbá em set–nov/2026).',
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'lng_imp_world_che_2026M11',
    windowId: '2026M11',
    scope: 'Mundo',
    flow: 'import',
    country: 'Suíça',
    tons: 53_321,
    fobUsd: 58_403_909,
    cifUsd: 59_318_026,
    scopeSharePct: 3.29,
    activeMonths: 2,
    fobUsdPerTon: 1095.33,
    cifUsdPerTon: 1112.47,
    note: 'Trilha de auditoria preservada sem reclassificação (via MARÍTIMA / URF Belém em ago–set/2026).',
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'lng_imp_world_nld_2026M11',
    windowId: '2026M11',
    scope: 'Mundo',
    flow: 'import',
    country: 'Países Baixos (Holanda)',
    tons: 4_271,
    fobUsd: 4_307_766,
    cifUsd: 4_465_569,
    scopeSharePct: 0.26,
    activeMonths: 1,
    fobUsdPerTon: 1008.58,
    cifUsdPerTon: 1045.53,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  // Exportação brasileira de GNL para a Ásia (acumulado 2015–Nov/2026 · 167.964 t = 20,39% do mundo)
  {
    id: 'lng_exp_asia_ind_total',
    windowId: 'total',
    scope: 'Ásia',
    flow: 'export',
    country: 'Índia',
    tons: 125_686,
    fobUsd: 46_704_433,
    cifUsd: null,
    scopeSharePct: 74.83,
    activeMonths: 2,
    fobUsdPerTon: 371.6,
    cifUsdPerTon: null,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'lng_exp_asia_sgp_total',
    windowId: 'total',
    scope: 'Ásia',
    flow: 'export',
    country: 'Singapura',
    tons: 31_827,
    fobUsd: 23_042_590,
    cifUsd: null,
    scopeSharePct: 18.95,
    activeMonths: 2,
    fobUsdPerTon: 724.0,
    cifUsdPerTon: null,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'lng_exp_asia_chn_total',
    windowId: 'total',
    scope: 'Ásia',
    flow: 'export',
    country: 'China',
    tons: 5_912,
    fobUsd: 1_877_861,
    cifUsd: null,
    scopeSharePct: 3.52,
    activeMonths: 1,
    fobUsdPerTon: 317.64,
    cifUsdPerTon: null,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'lng_exp_asia_jpn_total',
    windowId: 'total',
    scope: 'Ásia',
    flow: 'export',
    country: 'Japão',
    tons: 4_539,
    fobUsd: 1_427_740,
    cifUsd: null,
    scopeSharePct: 2.7,
    activeMonths: 1,
    fobUsdPerTon: 314.52,
    cifUsdPerTon: null,
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
];

/**
 * Correlações de Pearson com meses pareados reproduzidas diretamente por reproduzir.py sobre energia.csv.
 * Correlação estatística não implica causalidade; série MME encerra em Jun/2025 na versão examinada.
 */
export const ASIA_ENERGY_CORRELATIONS: AsiaEnergyCorrelationMetric[] = [
  {
    id: 'corr_ear_geracao',
    pairLabel: 'EAR SIN (%) × Gás para Geração (MMm³/d)',
    variableX: 'EAR_pct (ONS)',
    variableY: 'geracao (MME)',
    pearsonR: -0.82,
    pairedMonths: 126,
    periodLabel: 'Jan/2015 – Jun/2025',
    sourcesLabel: 'ONS (EAR diário) × MME (Balanço de Gás Natural)',
    interpretationNote:
      'Forte associação inversa: reservatórios mais baixos no SIN coincidem com maior despacho termelétrico a gás natural.',
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'corr_regas_geracao',
    pairLabel: 'Regaseificação (MMm³/d) × Gás para Geração (MMm³/d)',
    variableX: 'regas (MME)',
    variableY: 'geracao (MME)',
    pearsonR: 0.74,
    pairedMonths: 126,
    periodLabel: 'Jan/2015 – Jun/2025',
    sourcesLabel: 'MME (Balanço Mensal de Gás Natural)',
    interpretationNote:
      'A regaseificação de GNL acompanha de perto os picos de geração termelétrica no sistema elétrico brasileiro.',
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'corr_regas_gnl',
    pairLabel: 'Regaseificação (MMm³/d) × Importação de GNL (t/dia)',
    variableX: 'regas (MME)',
    variableY: 'GNL_t_dia (Comex Stat)',
    pearsonR: 0.63,
    pairedMonths: 114,
    periodLabel: 'Jan/2015 – Jun/2025',
    sourcesLabel: 'MME × MDIC/Comex Stat (NCM 2711.11.00)',
    interpretationNote:
      'Coerência parcial entre desembaraços aduaneiros de GNL e envio à malha via terminais de regaseificação (diferenças de estoque/defasagem temporal).',
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'corr_ear_regas',
    pairLabel: 'EAR SIN (%) × Regaseificação de GNL (MMm³/d)',
    variableX: 'EAR_pct (ONS)',
    variableY: 'regas (MME)',
    pearsonR: -0.48,
    pairedMonths: 126,
    periodLabel: 'Jan/2015 – Jun/2025',
    sourcesLabel: 'ONS × MME',
    interpretationNote:
      'Quedas na energia armazenada tendem a elevar a regaseificação, expondo o Brasil à competição internacional por cargas spot (incluindo Ásia) em anos secos.',
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'corr_ear_gnl',
    pairLabel: 'EAR SIN (%) × Importação de GNL (t/dia)',
    variableX: 'EAR_pct (ONS)',
    variableY: 'GNL_t_dia (Comex Stat)',
    pearsonR: -0.28,
    pairedMonths: 131,
    periodLabel: 'Jan/2015 – Nov/2026',
    sourcesLabel: 'ONS × MDIC/Comex Stat',
    interpretationNote:
      'Associação negativa moderada sobre toda a janela até nov/2026 (série aduaneira reflete chegadas discretas de metaneiros e defasagens de despacho).',
    provenanceStamp: 'FATO CONFIRMADO',
  },
];

/**
 * Trilhas de auditoria explícitas preservadas no dataset sem reclassificação imputada.
 */
export const ASIA_AUDIT_TRAIL_CASES: AsiaAuditTrailCase[] = [
  {
    id: 'asia_audit_bolivia_lng_2026',
    title: 'Caso Bolívia (GNL · via AÉREA / URF Corumbá em 2026 — sem reclassificação imputada)',
    periodLabel: 'Set–Nov/2026 (3 meses em via_URF.csv)',
    ncm: '2711.11.00',
    metricSummary: '126.542 t · US$ 56,64 M FOB · US$ 58,89 M CIF (via AÉREA · 0147600 - ALF - CORUMBÁ)',
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'HIPÓTESE A VERIFICAR',
    caveat:
      'Mantido integralmente na série pública conforme declaração oficial MDIC/Comex Stat sem reclassificação imputada; evidencia que registros aduaneiros não comprovam modal físico ou terminal.',
  },
  {
    id: 'asia_audit_switzerland_lng_2026',
    title: 'Caso Suíça (GNL · via MARÍTIMA / URF Belém em 2026 — país sem litoral / trading hub)',
    periodLabel: 'Ago–Set/2026 (2 meses em via_URF.csv)',
    ncm: '2711.11.00',
    metricSummary: '53.321 t · US$ 58,40 M FOB · US$ 59,32 M CIF (via MARÍTIMA · 0217800 - ALF - BELÉM)',
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'HIPÓTESE A VERIFICAR',
    caveat:
      'Mantido sem reclassificação imputada: a declaração aduaneira de país pode refletir origem comercial ou intermediação, nunca comprovando produção física na Suíça nem trajetória marítima.',
  },
  {
    id: 'asia_audit_ncm_27090090',
    title: 'Controle NCM 2709.00.90 ("Outros" sob 2709 — mantido separado de 2709.00.10)',
    periodLabel: 'Jan/2015 – Nov/2026 (indicadores.csv)',
    ncm: '2709.00.90',
    metricSummary:
      'Exportação mundial: 458 t (0 para Ásia) · Importação mundial: 5.668 t (0,047 t Ásia/Japão)',
    sourceName: ASIA_DATASET_SOURCE,
    sourceUrl: STUDY_03_METADATA.datasetDoiUrl,
    provenanceStamp: 'FATO CONFIRMADO',
    caveat:
      'Mantido estritamente separado da NCM 2709.00.10 (óleos brutos de petróleo) no conjunto de dados — jamais somado aos subtotais de petróleo bruto.',
  },
];
