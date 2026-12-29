import type { MarketQuestionPreset } from '../lib/marketInsights';
import type { StudySlotId } from '../lib/urlState';
import type {
  CorridorRegionId,
  EnergyFamilyId,
  EnergyProductId,
  ProvenanceStamp,
} from '../types/observatory';
import {
  ECOSYSTEM_DEEP_LINKS,
  STUDY_02_METADATA,
  STUDY_03_METADATA,
  STUDY_04_METADATA,
} from './ncmCatalog';
import { TITR_REFERENCE_META } from './titrData';

export type StudyThematicScope =
  | 'Corredor Internacional'
  | 'Cadeia de Suprimentos'
  | 'Corredor & Mercado Global';

export type StudyPublicationStatus = 'published' | 'in_development';

export interface StudyDownloadResource {
  label: string;
  url: string;
  kind: 'doi' | 'pdf' | 'csv' | 'dictionary' | 'comex_exercise';
}

export interface StudyCatalogEntry {
  id: StudySlotId;
  /** Referência interna histórica apenas para rastreabilidade (não exibir como numeração pública). */
  legacyInternalRef: string;
  status: StudyPublicationStatus;
  title: string;
  shortTitle: string;
  thematicScope: StudyThematicScope;
  tags: string[];
  publicationDate: string | null;
  publicationLabel: string;
  version: string;
  license: string | null;
  doi: string | null;
  doiUrl: string | null;
  recordUrl: string | null;
  author: string;
  orcid: string;
  summary: string;
  citation: string | null;
  downloads: StudyDownloadResource[];
  /** Dimensões compartilhadas que conectam este estudo aos demais módulos do Observatório. */
  dimensions: {
    families: EnergyFamilyId[];
    products: EnergyProductId[];
    ncmCodes: string[];
    regions: CorridorRegionId[];
    focusCountries: string[];
    infrastructures: string[];
  };
  /** Capacidades analíticas ativadas por este estudo na base compartilhada. */
  analyticalCapabilities: string[];
  /** Preset pronto para abrir o recorte principal deste estudo ao vivo no Observatório. */
  observatoryPreset: MarketQuestionPreset;
  /** Região primária para abrir o recorte nos Corredores Globais. */
  primaryCorridorRegion: CorridorRegionId;
}

export interface VerifiedSeriesSummaryRow {
  id: string;
  studyId: StudySlotId;
  country: string;
  comexCountryCode: string;
  regionId: CorridorRegionId;
  productId: EnergyProductId;
  ncm: string;
  flow: 'import' | 'export';
  totalTons: number;
  activeMonths: number;
  periodLabel: string;
  cutoffDate: string;
  unit: 't';
  sourceName: string;
  sourceUrl: string;
  provenanceStamp: ProvenanceStamp;
  note?: string;
}

export interface DocumentedAbsenceRecord {
  id: string;
  studyId: StudySlotId;
  country: string;
  comexCountryCode: string;
  regionId: CorridorRegionId;
  productsChecked: EnergyProductId[];
  ncmCodesChecked: string[];
  periodChecked: string;
  cutoffDate: string;
  statusLabel: string;
  frontierLabel: string;
  sourceName: string;
  sourceUrl: string;
  commercialStamp: ProvenanceStamp;
  frontierStamp: ProvenanceStamp;
  explanation: string;
}

export interface AuditTrailNote {
  id: string;
  studyId: StudySlotId;
  title: string;
  country: string;
  productId: EnergyProductId;
  periodLabel: string;
  metricSummary: string;
  sourceName: string;
  sourceUrl: string;
  provenanceStamp: ProvenanceStamp;
  caveat: string;
}

/**
 * Catálogo modular e extensível dos estudos do Observatório.
 * Novos estudos podem ser adicionados aqui sem alterar módulos existentes.
 * Ordenação pública dos publicados: mais recentes primeiro (publicationDate desc).
 */
export const STUDIES_REGISTRY: StudyCatalogEntry[] = [
  {
    id: 'atlantic_waf_roadmap',
    legacyInternalRef: 'Estudo 02',
    status: 'published',
    title: STUDY_02_METADATA.title,
    shortTitle: 'Atlântico Sul & África Ocidental',
    thematicScope: 'Corredor Internacional',
    tags: ['Petróleo Bruto', 'GNL', 'Atlântico Sul', 'África Ocidental', 'Fronteira Offshore'],
    publicationDate: STUDY_02_METADATA.publicationDate,
    publicationLabel: STUDY_02_METADATA.publicationLabel,
    version: STUDY_02_METADATA.version,
    license: STUDY_02_METADATA.license,
    doi: STUDY_02_METADATA.doi,
    doiUrl: STUDY_02_METADATA.doiUrl,
    recordUrl: STUDY_02_METADATA.recordUrl,
    author: STUDY_02_METADATA.author,
    orcid: STUDY_02_METADATA.orcid,
    summary:
      'Fluxos de petróleo bruto (34,229 Mt em 9 origens) e GNL (4,834 Mt em 4 origens) entre o Brasil e a costa atlântica africana (Jan/2015–Nov/2026), matriz de evidências e critérios para a fronteira exploratória da Namíbia.',
    citation: STUDY_02_METADATA.citation,
    downloads: [
      { label: 'Abrir no Zenodo (DOI)', url: STUDY_02_METADATA.doiUrl, kind: 'doi' },
      { label: `PDF (PT-BR · ${STUDY_02_METADATA.version})`, url: STUDY_02_METADATA.pdfPtUrl, kind: 'pdf' },
      { label: 'CSV mensal (2015–2026)', url: STUDY_02_METADATA.csvUrl, kind: 'csv' },
      { label: 'Dicionário (.md)', url: STUDY_02_METADATA.dictionaryUrl, kind: 'dictionary' },
      { label: 'Exercício Comex Stat #167369', url: STUDY_02_METADATA.comexExerciseUrl, kind: 'comex_exercise' },
    ],
    dimensions: {
      families: ['crude', 'natural_gas'],
      products: ['crude_oil', 'lng'],
      ncmCodes: ['27090010', '27111100'],
      regions: ['west_africa_south_atlantic'],
      focusCountries: [
        'Nigéria',
        'Angola',
        'Gabão',
        'Gana',
        'Guiné Equatorial',
        'Congo',
        'Costa do Marfim',
        'RD Congo',
        'Camarões',
        'África do Sul',
        'Namíbia',
      ],
      infrastructures: [
        'Bonny / Forcados (Nigéria)',
        'Soyo / Angola LNG',
        'Bioko / Punta Europa (Guiné Equatorial)',
        'Bacia de Orange (Namíbia — fronteira prospectiva)',
      ],
    },
    analyticalCapabilities: [
      'Série verificada de 16 fluxos Brasil × África (Jan/2015–Nov/2026) em petróleo bruto e GNL',
      'Distinção auditável entre declaração aduaneira, carga identificada e ausência documentada (Namíbia)',
      'Cruzamento direto com o parque de refino brasileiro e o saldo comparativo ao vivo no Comex Stat',
    ],
    observatoryPreset: {
      id: 'west_africa_crude_lng',
      label: 'Atlântico Sul & África Ocidental (Bruto e GNL)',
      question:
        'Qual é o volume observado de petróleo bruto e GNL entre o Brasil e a costa atlântica africana?',
      mode: 'comparative',
      family: 'all',
      products: ['crude_oil', 'lng'],
      from: '2025-01',
      to: '2025-12',
      monthDetail: false,
      includePreviousPeriod: false,
      region: 'west_africa_south_atlantic',
    },
    primaryCorridorRegion: 'west_africa_south_atlantic',
  },
  {
    id: 'fuels_refining_roadmap',
    legacyInternalRef: 'Estudo 04',
    status: 'published',
    title: STUDY_04_METADATA.title,
    shortTitle: 'Combustíveis, Refino & Suprimentos',
    thematicScope: 'Cadeia de Suprimentos',
    tags: ['Combustíveis', 'Refino', 'Diesel', 'QAV', 'GLP', 'Segurança de Suprimentos'],
    publicationDate: STUDY_04_METADATA.publicationDate,
    publicationLabel: STUDY_04_METADATA.publicationLabel,
    version: STUDY_04_METADATA.version,
    license: STUDY_04_METADATA.license,
    doi: STUDY_04_METADATA.doi,
    doiUrl: STUDY_04_METADATA.doiUrl,
    recordUrl: STUDY_04_METADATA.recordUrl,
    author: STUDY_04_METADATA.author,
    orcid: STUDY_04_METADATA.orcid,
    summary:
      'Paradoxo brasileiro de grande exportador de petróleo bruto e importador de diesel; configuração do parque de refino, balanços de derivados (diesel, QAV, gasolina, GLP, óleo combustível e nafta), concentração de origens e segurança de suprimentos até 2035/2036.',
    citation: STUDY_04_METADATA.citation,
    downloads: [
      { label: 'Abrir no Zenodo (DOI)', url: STUDY_04_METADATA.doiUrl, kind: 'doi' },
      { label: 'PDF (PT-BR)', url: STUDY_04_METADATA.pdfPtUrl, kind: 'pdf' },
      { label: 'PDF (EN)', url: STUDY_04_METADATA.pdfEnUrl, kind: 'pdf' },
    ],
    dimensions: {
      families: ['fuels', 'crude'],
      products: ['diesel', 'jet_fuel', 'gasoline', 'lpg', 'fuel_oil', 'crude_oil'],
      ncmCodes: ['27101921', '27101911', '27101259', '27111910', '27111210', '27111290', '27111300', '27101922', '27090010'],
      regions: ['north_america', 'russia_eurasia', 'south_southeast_asia', 'middle_east_gulf', 'latam_caribbean'],
      focusCountries: ['Estados Unidos', 'Rússia', 'Índia', 'Emirados Árabes Unidos', 'Arábia Saudita', 'Argentina'],
      infrastructures: [
        'RNEST (Suape/PE — meta 260k bpd)',
        'REPLAN (Paulínia/SP — 415k bpd)',
        'REDUC (Duque de Caxias/RJ — 239k bpd)',
        'RPBC (Cubatão/SP — 170k bpd)',
      ],
    },
    analyticalCapabilities: [
      'Leitura integrada de dependência externa de derivados (diesel, QAV, gasolina, GLP, óleo combustível)',
      'Cálculo determinístico de concentração de origens (CR3) e diversificação de corredores no Comex Stat',
      'Articulação entre capacidade de refino nacional (bpd) e fluxos aduaneiros (t / US$ FOB) sem somar unidades incompatíveis',
    ],
    observatoryPreset: {
      id: 'fuels_balance',
      label: 'Balanço de Combustíveis (IMP × EXP)',
      question: 'Qual é o saldo líquido de combustíveis (diesel, QAV, gasolina, GLP e óleo combustível)?',
      mode: 'comparative',
      family: 'fuels',
      products: ['diesel', 'jet_fuel', 'gasoline', 'lpg', 'fuel_oil'],
      from: '2025-01',
      to: '2025-12',
      monthDetail: false,
      includePreviousPeriod: false,
    },
    primaryCorridorRegion: 'north_america',
  },
  {
    id: 'titr_kebco',
    legacyInternalRef: 'Estudo 01',
    status: 'published',
    title: TITR_REFERENCE_META.title,
    shortTitle: 'Corredor Médio (TITR) & KEBCO',
    thematicScope: 'Corredor Internacional',
    tags: ['Petróleo Bruto', 'Corredor Médio', 'Refino', 'Logística Marítima', 'Segurança de Suprimentos'],
    publicationDate: '2026-02-01',
    publicationLabel: 'Fev/2026',
    version: 'v1',
    license: 'CC BY 4.0',
    doi: TITR_REFERENCE_META.doi,
    doiUrl: TITR_REFERENCE_META.url,
    recordUrl: TITR_REFERENCE_META.recordUrl,
    author: TITR_REFERENCE_META.author,
    orcid: '0009-0005-5810-1845',
    summary:
      'Análise do Corredor Médio Trans-Caspiano (TITR), oleoduto BTC, hub VLCC de Ceyhan, equivalência físico-química KEBCO vs. Urals e alternativas não-KEBCO (CPC Blend e Kirkuk–Ceyhan) frente ao parque de refino brasileiro.',
    citation:
      'XAVIER, Vitor Pereira (ORCID: https://orcid.org/0009-0005-5810-1845). O Corredor Médio e o Brasil: Convergência Energética Estratégica (2026–2035). Zenodo, fev. 2026. Licença CC BY 4.0. DOI: https://doi.org/10.5281/zenodo.18675282.',
    downloads: [
      { label: 'Abrir no Zenodo (DOI)', url: TITR_REFERENCE_META.url, kind: 'doi' },
    ],
    dimensions: {
      families: ['crude'],
      products: ['crude_oil'],
      ncmCodes: ['27090010'],
      regions: ['middle_corridor_caspian', 'russia_eurasia', 'middle_east_gulf'],
      focusCountries: ['Cazaquistão', 'Azerbaijão', 'Turquia', 'Geórgia', 'Iraque', 'Rússia'],
      infrastructures: [
        'Oleoduto BTC (1,0 Mbpd)',
        'Terminal VLCC de Ceyhan (300k DWT)',
        'Oleoduto CPC (1,2 Mbpd — não-KEBCO)',
        'Oleoduto Kirkuk–Ceyhan (alternativa)',
        'RNEST / REPLAN / REDUC / RPBC',
      ],
    },
    analyticalCapabilities: [
      'Mapa técnico interativo de nós, oleodutos e rotas logísticas do Cáspio ao Mediterrâneo e Brasil',
      'Matriz comparativa de assays (Urals, KEBCO, CPC Blend e Kirkuk Médio) e simulador ilustrativo de dieta',
      'Avaliação de gargalos logísticos (frota cáspia, tarifas, Zangezur/TRIPP) e cenários 2035',
    ],
    observatoryPreset: {
      id: 'crude_import_titr',
      label: 'Importação de Petróleo Bruto (Origens)',
      question: 'Quais são as origens das importações brasileiras de petróleo bruto (2709.00.10)?',
      mode: 'import',
      family: 'crude',
      products: ['crude_oil'],
      from: '2025-01',
      to: '2025-12',
      monthDetail: false,
      includePreviousPeriod: false,
    },
    primaryCorridorRegion: 'middle_corridor_caspian',
  },
  {
    id: 'asia_lng_roadmap',
    legacyInternalRef: 'Estudo 03',
    status: 'published',
    title: STUDY_03_METADATA.title,
    shortTitle: STUDY_03_METADATA.shortTitle,
    thematicScope: 'Corredor & Mercado Global',
    tags: [
      'Petróleo Bruto',
      'GNL',
      'Ásia',
      'Mercado Global',
      'Logística Marítima',
      'Segurança de Suprimentos',
    ],
    publicationDate: STUDY_03_METADATA.publicationDate,
    publicationLabel: STUDY_03_METADATA.publicationLabel,
    version: STUDY_03_METADATA.version,
    license: STUDY_03_METADATA.license,
    doi: STUDY_03_METADATA.doi,
    doiUrl: STUDY_03_METADATA.doiUrl,
    recordUrl: STUDY_03_METADATA.recordUrl,
    author: STUDY_03_METADATA.author,
    orcid: STUDY_03_METADATA.orcid,
    summary:
      'Comércio brasileiro de petróleo bruto e GNL com 27 parceiros asiáticos e controles mundiais (Jan/2015–Nov/2026): a Ásia recebeu 63,12% da massa de bruto exportada em Jan–Nov/2026 (59,71% no acumulado). Distingue destinos aduaneiros de rotas marítimas comprovadas e avalia a exposição brasileira ao mercado global de GNL em 2027–2035.',
    citation: STUDY_03_METADATA.citation,
    downloads: [
      { label: 'Abrir Relatório no Zenodo (DOI)', url: STUDY_03_METADATA.doiUrl, kind: 'doi' },
      { label: `PDF (PT-BR · ${STUDY_03_METADATA.version})`, url: STUDY_03_METADATA.pdfPtUrl, kind: 'pdf' },
      { label: `PDF (EN · ${STUDY_03_METADATA.version})`, url: STUDY_03_METADATA.pdfEnUrl, kind: 'pdf' },
      { label: `Dataset Zenodo (DOI · ${STUDY_03_METADATA.datasetVersion})`, url: STUDY_03_METADATA.datasetDoiUrl, kind: 'doi' },
      { label: 'Baixar Dataset ZIP (CSVs + Python)', url: STUDY_03_METADATA.datasetZipUrl, kind: 'csv' },
    ],
    dimensions: {
      families: ['crude', 'natural_gas'],
      products: ['crude_oil', 'lng'],
      ncmCodes: ['27090010', '27111100'],
      regions: ['east_asia', 'south_southeast_asia', 'oceania', 'middle_east_gulf'],
      focusCountries: [
        'China',
        'Índia',
        'Coreia do Sul',
        'Singapura',
        'Malásia',
        'Indonésia',
        'Taiwan (Formosa)',
        'Tailândia',
        'Mianmar',
        'Filipinas',
        'Hong Kong',
        'Japão',
        'Estados Unidos',
        'Catar',
      ],
      infrastructures: [
        'Cabo da Boa Esperança (referência esquemática — não comprovado por NCM)',
        'Estreito de Malaca (referência esquemática — não comprovado por NCM)',
        'Terminais de regaseificação BR (GNL · SIN)',
      ],
    },
    analyticalCapabilities: [
      'Séries verificadas Jan/2015–Nov/2026 com 27 parceiros asiáticos (12 ativos e 15 com ausência documentada) e controles mundiais',
      'Dinâmica de GNL (31,983 Mt importadas no período) e correlações hidrologia ONS (EAR) × gás MME × Comex Stat',
      'Cruzamento bilateral completo entre importações da África Atlântica, recorte de refino brasileiro e exportações para mercados asiáticos',
    ],
    observatoryPreset: {
      id: 'crude_export_asia',
      label: 'Exportação de Petróleo Bruto (Ásia e Global)',
      question: 'Para onde o Brasil exporta petróleo bruto (2709.00.10)?',
      mode: 'export',
      family: 'crude',
      products: ['crude_oil'],
      from: '2025-01',
      to: '2025-12',
      monthDetail: false,
      includePreviousPeriod: false,
      region: 'east_asia',
    },
    primaryCorridorRegion: 'east_asia',
  },
];

/** Estudos publicados ordenados estritamente do mais recente para o mais antigo. */
export const PUBLISHED_STUDIES: StudyCatalogEntry[] = STUDIES_REGISTRY.filter(
  (s) => s.status === 'published',
).sort((a, b) => (b.publicationDate || '').localeCompare(a.publicationDate || ''));

/** Estudos em desenvolvimento separados claramente da coleção publicada. */
export const IN_DEVELOPMENT_STUDIES: StudyCatalogEntry[] = STUDIES_REGISTRY.filter(
  (s) => s.status === 'in_development',
);

export const ALL_STUDY_TAGS: string[] = Array.from(
  new Set(STUDIES_REGISTRY.flatMap((s) => s.tags)),
);

export function getStudyById(id: StudySlotId): StudyCatalogEntry | undefined {
  return STUDIES_REGISTRY.find((s) => s.id === id);
}

/**
 * 16 séries verificadas do CSV anexo ao estudo "Atlântico Sul & África Ocidental"
 * (DOI 10.5281/zenodo.25509997 · extração Comex Stat/MDIC de 21/12/2026 · base até nov/2026).
 * Massa líquida em toneladas (kg ÷ 1.000). Sem soma entre produtos distintos.
 */
const WAF_CSV_SOURCE_NAME =
  'Comex Stat/MDIC · CSV publicado (DOI 10.5281/zenodo.25509997 · extração 21/12/2026)';

export const WEST_AFRICA_VERIFIED_SERIES: VerifiedSeriesSummaryRow[] = [
  // Importação de Petróleo Bruto — NCM 2709.00.10 (9 séries · total 34.228.936 t ≈ 34,229 Mt)
  {
    id: 'waf_imp_crude_nga',
    studyId: 'atlantic_waf_roadmap',
    country: 'Nigéria',
    comexCountryCode: '528',
    regionId: 'west_africa_south_atlantic',
    productId: 'crude_oil',
    ncm: '2709.00.10',
    flow: 'import',
    totalTons: 21_709_283,
    activeMonths: 90,
    periodLabel: 'Jan/2015 – Nov/2026',
    cutoffDate: 'Nov/2026 (base 04/12/2026)',
    unit: 't',
    sourceName: WAF_CSV_SOURCE_NAME,
    sourceUrl: STUDY_02_METADATA.csvUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'waf_imp_crude_ago',
    studyId: 'atlantic_waf_roadmap',
    country: 'Angola',
    comexCountryCode: '040',
    regionId: 'west_africa_south_atlantic',
    productId: 'crude_oil',
    ncm: '2709.00.10',
    flow: 'import',
    totalTons: 4_670_512,
    activeMonths: 30,
    periodLabel: 'Jan/2015 – Nov/2026',
    cutoffDate: 'Nov/2026 (base 04/12/2026)',
    unit: 't',
    sourceName: WAF_CSV_SOURCE_NAME,
    sourceUrl: STUDY_02_METADATA.csvUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'waf_imp_crude_gab',
    studyId: 'atlantic_waf_roadmap',
    country: 'Gabão',
    comexCountryCode: '281',
    regionId: 'west_africa_south_atlantic',
    productId: 'crude_oil',
    ncm: '2709.00.10',
    flow: 'import',
    totalTons: 2_927_412,
    activeMonths: 26,
    periodLabel: 'Jan/2015 – Nov/2026',
    cutoffDate: 'Nov/2026 (base 04/12/2026)',
    unit: 't',
    sourceName: WAF_CSV_SOURCE_NAME,
    sourceUrl: STUDY_02_METADATA.csvUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'waf_imp_crude_gha',
    studyId: 'atlantic_waf_roadmap',
    country: 'Gana',
    comexCountryCode: '289',
    regionId: 'west_africa_south_atlantic',
    productId: 'crude_oil',
    ncm: '2709.00.10',
    flow: 'import',
    totalTons: 1_753_689,
    activeMonths: 12,
    periodLabel: 'Jan/2015 – Nov/2026',
    cutoffDate: 'Nov/2026 (base 04/12/2026)',
    unit: 't',
    sourceName: WAF_CSV_SOURCE_NAME,
    sourceUrl: STUDY_02_METADATA.csvUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'waf_imp_crude_gnq',
    studyId: 'atlantic_waf_roadmap',
    country: 'Guiné Equatorial',
    comexCountryCode: '331',
    regionId: 'west_africa_south_atlantic',
    productId: 'crude_oil',
    ncm: '2709.00.10',
    flow: 'import',
    totalTons: 1_232_527,
    activeMonths: 11,
    periodLabel: 'Jan/2015 – Nov/2026',
    cutoffDate: 'Nov/2026 (base 04/12/2026)',
    unit: 't',
    sourceName: WAF_CSV_SOURCE_NAME,
    sourceUrl: STUDY_02_METADATA.csvUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'waf_imp_crude_cog',
    studyId: 'atlantic_waf_roadmap',
    country: 'Congo',
    comexCountryCode: '177',
    regionId: 'west_africa_south_atlantic',
    productId: 'crude_oil',
    ncm: '2709.00.10',
    flow: 'import',
    totalTons: 1_186_065,
    activeMonths: 10,
    periodLabel: 'Jan/2015 – Nov/2026',
    cutoffDate: 'Nov/2026 (base 04/12/2026)',
    unit: 't',
    sourceName: WAF_CSV_SOURCE_NAME,
    sourceUrl: STUDY_02_METADATA.csvUrl,
    provenanceStamp: 'FATO CONFIRMADO',
    note: 'Congo-Brazzaville (código Comex 177).',
  },
  {
    id: 'waf_imp_crude_civ',
    studyId: 'atlantic_waf_roadmap',
    country: 'Costa do Marfim',
    comexCountryCode: '193',
    regionId: 'west_africa_south_atlantic',
    productId: 'crude_oil',
    ncm: '2709.00.10',
    flow: 'import',
    totalTons: 486_628,
    activeMonths: 5,
    periodLabel: 'Jan/2015 – Nov/2026',
    cutoffDate: 'Nov/2026 (base 04/12/2026)',
    unit: 't',
    sourceName: WAF_CSV_SOURCE_NAME,
    sourceUrl: STUDY_02_METADATA.csvUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'waf_imp_crude_cod',
    studyId: 'atlantic_waf_roadmap',
    country: 'RD Congo',
    comexCountryCode: '888',
    regionId: 'west_africa_south_atlantic',
    productId: 'crude_oil',
    ncm: '2709.00.10',
    flow: 'import',
    totalTons: 254_464,
    activeMonths: 2,
    periodLabel: 'Jan/2015 – Nov/2026',
    cutoffDate: 'Nov/2026 (base 04/12/2026)',
    unit: 't',
    sourceName: WAF_CSV_SOURCE_NAME,
    sourceUrl: STUDY_02_METADATA.csvUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'waf_imp_crude_zaf',
    studyId: 'atlantic_waf_roadmap',
    country: 'África do Sul',
    comexCountryCode: '756',
    regionId: 'west_africa_south_atlantic',
    productId: 'crude_oil',
    ncm: '2709.00.10',
    flow: 'import',
    totalTons: 8_356,
    activeMonths: 1,
    periodLabel: 'Mai/2024 (1 mês na série 2015–2026)',
    cutoffDate: 'Nov/2026 (base 04/12/2026)',
    unit: 't',
    sourceName: WAF_CSV_SOURCE_NAME,
    sourceUrl: STUDY_02_METADATA.csvUrl,
    provenanceStamp: 'FATO CONFIRMADO',
    note: 'Ocorrência pontual em mai/2024; declaração aduaneira não implica produção local.',
  },
  // Importação de GNL — NCM 2711.11.00 (4 séries · total 4.834.343 t ≈ 4,834 Mt)
  {
    id: 'waf_imp_lng_nga',
    studyId: 'atlantic_waf_roadmap',
    country: 'Nigéria',
    comexCountryCode: '528',
    regionId: 'west_africa_south_atlantic',
    productId: 'lng',
    ncm: '2711.11.00',
    flow: 'import',
    totalTons: 3_601_119,
    activeMonths: 38,
    periodLabel: 'Jan/2015 – Nov/2026',
    cutoffDate: 'Nov/2026 (base 04/12/2026)',
    unit: 't',
    sourceName: WAF_CSV_SOURCE_NAME,
    sourceUrl: STUDY_02_METADATA.csvUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'waf_imp_lng_ago',
    studyId: 'atlantic_waf_roadmap',
    country: 'Angola',
    comexCountryCode: '040',
    regionId: 'west_africa_south_atlantic',
    productId: 'lng',
    ncm: '2711.11.00',
    flow: 'import',
    totalTons: 646_095,
    activeMonths: 9,
    periodLabel: 'Jan/2015 – Nov/2026',
    cutoffDate: 'Nov/2026 (base 04/12/2026)',
    unit: 't',
    sourceName: WAF_CSV_SOURCE_NAME,
    sourceUrl: STUDY_02_METADATA.csvUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'waf_imp_lng_gnq',
    studyId: 'atlantic_waf_roadmap',
    country: 'Guiné Equatorial',
    comexCountryCode: '331',
    regionId: 'west_africa_south_atlantic',
    productId: 'lng',
    ncm: '2711.11.00',
    flow: 'import',
    totalTons: 442_458,
    activeMonths: 8,
    periodLabel: 'Jan/2015 – Nov/2026',
    cutoffDate: 'Nov/2026 (base 04/12/2026)',
    unit: 't',
    sourceName: WAF_CSV_SOURCE_NAME,
    sourceUrl: STUDY_02_METADATA.csvUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'waf_imp_lng_cmr',
    studyId: 'atlantic_waf_roadmap',
    country: 'Camarões',
    comexCountryCode: '145',
    regionId: 'west_africa_south_atlantic',
    productId: 'lng',
    ncm: '2711.11.00',
    flow: 'import',
    totalTons: 144_671,
    activeMonths: 3,
    periodLabel: 'Jan/2015 – Nov/2026',
    cutoffDate: 'Nov/2026 (base 04/12/2026)',
    unit: 't',
    sourceName: WAF_CSV_SOURCE_NAME,
    sourceUrl: STUDY_02_METADATA.csvUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  // Exportação de Petróleo Bruto — NCM 2709.00.10 (2 séries)
  {
    id: 'waf_exp_crude_zaf',
    studyId: 'atlantic_waf_roadmap',
    country: 'África do Sul',
    comexCountryCode: '756',
    regionId: 'west_africa_south_atlantic',
    productId: 'crude_oil',
    ncm: '2709.00.10',
    flow: 'export',
    totalTons: 1_337_821,
    activeMonths: 8,
    periodLabel: 'Jan/2015 – Nov/2026',
    cutoffDate: 'Nov/2026 (base 04/12/2026)',
    unit: 't',
    sourceName: WAF_CSV_SOURCE_NAME,
    sourceUrl: STUDY_02_METADATA.csvUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  {
    id: 'waf_exp_crude_nga',
    studyId: 'atlantic_waf_roadmap',
    country: 'Nigéria',
    comexCountryCode: '528',
    regionId: 'west_africa_south_atlantic',
    productId: 'crude_oil',
    ncm: '2709.00.10',
    flow: 'export',
    totalTons: 273_144,
    activeMonths: 1,
    periodLabel: 'Mai/2025 (1 mês na série 2015–2026)',
    cutoffDate: 'Nov/2026 (base 04/12/2026)',
    unit: 't',
    sourceName: WAF_CSV_SOURCE_NAME,
    sourceUrl: STUDY_02_METADATA.csvUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
  // Exportação de GNL — NCM 2711.11.00 (1 série)
  {
    id: 'waf_exp_lng_nga',
    studyId: 'atlantic_waf_roadmap',
    country: 'Nigéria',
    comexCountryCode: '528',
    regionId: 'west_africa_south_atlantic',
    productId: 'lng',
    ncm: '2711.11.00',
    flow: 'export',
    totalTons: 1_368,
    activeMonths: 1,
    periodLabel: 'Abr/2015 (1 mês na série 2015–2026)',
    cutoffDate: 'Nov/2026 (base 04/12/2026)',
    unit: 't',
    sourceName: WAF_CSV_SOURCE_NAME,
    sourceUrl: STUDY_02_METADATA.csvUrl,
    provenanceStamp: 'FATO CONFIRMADO',
  },
];

export const WEST_AFRICA_DOCUMENTED_ABSENCE: DocumentedAbsenceRecord = {
  id: 'waf_absence_namibia',
  studyId: 'atlantic_waf_roadmap',
  country: 'Namíbia',
  comexCountryCode: '507',
  regionId: 'west_africa_south_atlantic',
  productsChecked: ['crude_oil', 'lng'],
  ncmCodesChecked: ['2709.00.10', '2711.11.00'],
  periodChecked: 'Jan/2015 – Nov/2026',
  cutoffDate: 'Nov/2026 (extração 21/12/2026)',
  statusLabel: 'Ausência documentada de registros aduaneiros',
  frontierLabel: 'Fronteira exploratória offshore (Bacia de Orange)',
  sourceName: 'Comex Stat/MDIC · Dicionário publicado (DOI 10.5281/zenodo.25509997)',
  sourceUrl: STUDY_02_METADATA.dictionaryUrl,
  commercialStamp: 'FATO CONFIRMADO',
  frontierStamp: 'HIPÓTESE A VERIFICAR',
  explanation:
    'A Namíbia (código 507) integrou o filtro oficial nos dois produtos (2709.00.10 e 2711.11.00) e nos dois sentidos e não retornou nenhuma linha. A ausência documentada é evidência comercial distinta de falha de consulta; a Bacia de Orange permanece classificada como fronteira prospectiva.',
};

export const WEST_AFRICA_AUDIT_TRAIL_NOTES: AuditTrailNote[] = [
  {
    id: 'waf_audit_liberia_lng',
    studyId: 'atlantic_waf_roadmap',
    title: 'Caso Libéria (trilha de auditoria separada — fora das 819 linhas do CSV)',
    country: 'Libéria',
    productId: 'lng',
    periodLabel: 'Jul/2026 (linha material em consulta separada por via e URF)',
    metricSummary: '1.736,966 t · US$ 948.805 FOB (via marítima · URF Aracaju)',
    sourceName: 'Comex Stat/MDIC · Dicionário publicado (DOI 10.5281/zenodo.25509997)',
    sourceUrl: STUDY_02_METADATA.dictionaryUrl,
    provenanceStamp: 'HIPÓTESE A VERIFICAR',
    caveat:
      'Registro aduaneiro ≠ entrega física: em consumo de bordo, o MDIC prevê que o país declarado pode refletir a bandeira do navio. Excluído dos subtotais africanos.',
  },
];

export const STUDY_ECOSYSTEM_LINKS = {
  orcid: ECOSYSTEM_DEEP_LINKS.orcid,
};
