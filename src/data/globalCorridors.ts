import type {
  CorridorModalType,
  CorridorRegionId,
  EnergyProductId,
  EnergyProductSpec,
  EvidenceLevel,
  EvidenceLevelSpec,
  GeoPoint,
  GlobalCountryCorridor,
  GlobalRegionMeta,
  MaritimeChokepoint,
  ProvenanceStamp,
} from '../types/observatory';
import {
  ALL_PRODUCT_IDS,
  ENERGY_PRODUCTS as VERSIONED_ENERGY_PRODUCTS,
  NOT_CONFIRMED_LABEL,
} from './ncmCatalog';

export { NOT_CONFIRMED_LABEL };

export function getProvenanceStampForEvidence(level: EvidenceLevel): ProvenanceStamp {
  if (level === 'confirmed_trade') return 'FATO CONFIRMADO';
  if (level === 'prospective_corridor') return 'HIPÓTESE A VERIFICAR';
  return 'ESTIMATIVA DOCUMENTADA';
}

export function resolvePrimarySourceUrl(sourceName: string): string {
  const s = (sourceName || '').toLowerCase();
  if (s.includes('18675282') || s.includes('estudo corredor médio') || s.includes('estudo titr') || s.includes('caderno titr')) {
    return 'https://doi.org/10.5281/zenodo.18675282';
  }
  if (s.includes('25509997') || s.includes('atlântico sul') || s.includes('áfrica ocidental')) {
    return 'https://doi.org/10.5281/zenodo.25509997';
  }
  if (s.includes('25216343') || s.includes('combustíveis (2026')) {
    return 'https://doi.org/10.5281/zenodo.25216343';
  }
  if (s.includes('comex stat') || s.includes('mdic')) {
    return 'https://comexstat.mdic.gov.br/pt/geral';
  }
  if (s.includes('anp')) {
    return 'https://www.gov.br/anp/pt-br/centrais-de-conteudo/dados-abertos/importacoes-e-exportacoes';
  }
  if (s.includes('antaq')) {
    return 'https://www.gov.br/antaq/pt-br/acesso-a-informacao/dados-abertos';
  }
  if (s.includes('epe')) {
    return 'https://www.epe.gov.br/pt/publicacoes-dados-abertos/publicacoes/Balanco-Energetico-Nacional-BEN';
  }
  if (s.includes('comtrade')) {
    return 'https://comtrade.un.org/en/';
  }
  if (s.includes('eia') || s.includes('chokepoint') || s.includes('suez') || s.includes('panam')) {
    return 'https://www.eia.gov/international/analysis/special-topics/World_Oil_Transit_Chokepoints';
  }
  return 'https://comexstat.mdic.gov.br/pt/geral';
}

export const ECOSYSTEM_PILLARS = [
  {
    id: 'atlantico_offshore',
    name: 'Atlântico Offshore',
    scope: 'Exploração e produção de petróleo e gás',
    url: 'https://atlantico-offshore.pages.dev/',
    active: false,
  },
  {
    id: 'malha_energetica',
    name: 'Malha Energética Brasil',
    scope: 'Infraestrutura, escoamento, transporte e terminais internos',
    url: 'https://malha-energetica-brasil.pages.dev/',
    active: false,
  },
  {
    id: 'observatorio_fluxos',
    name: 'Observatório dos Fluxos Energéticos Brasil',
    scope: 'Importação, exportação e corredores internacionais de petróleo, gás e combustíveis',
    url: '',
    active: true,
  },
] as const;

export const UNAVAILABLE_LABEL = 'Indisponível em fontes públicas consultadas';

export const ENERGY_PRODUCTS: Record<EnergyProductId, EnergyProductSpec> = VERSIONED_ENERGY_PRODUCTS;

export const ENERGY_PRODUCT_LIST: EnergyProductSpec[] = ALL_PRODUCT_IDS.map(
  (id) => VERSIONED_ENERGY_PRODUCTS[id],
);

export const EVIDENCE_LEVELS: Record<EvidenceLevel, EvidenceLevelSpec> = {
  confirmed_trade: {
    id: 'confirmed_trade',
    label: 'Relação comercial confirmada',
    shortLabel: 'Comercial confirmado',
    color: '#0369a1',
    lineStyle: 'solid',
    linePatternLabel: 'Linha contínua grossa',
    description:
      'Relação comercial observada em fonte oficial no período (Comex Stat/MDIC ou ANP). Não implica confirmação do trajeto marítimo ou terminal estrangeiro.',
  },
  historical_trade: {
    id: 'historical_trade',
    label: 'Fluxo histórico documentado',
    shortLabel: 'Histórico',
    color: '#475569',
    lineStyle: 'solid',
    linePatternLabel: 'Linha contínua fina',
    description:
      'Corredor com movimentação documentada em séries históricas oficiais (MDIC, ANP, UN Comtrade).',
  },
  estimated_route: {
    id: 'estimated_route',
    label: 'Trajeto logístico estimado (esquemático)',
    shortLabel: 'Rota estimada',
    color: '#d97706',
    lineStyle: 'dashed',
    linePatternLabel: 'Linha tracejada longa',
    description:
      'Trajeto marítimo ou dutoviário esquemático estimado por geografia; não comprova passagem efetiva por estreitos, canais ou terminais sem fonte logística independente.',
  },
  prospective_corridor: {
    id: 'prospective_corridor',
    label: 'Cenário prospectivo / potencial',
    shortLabel: 'Prospectivo',
    color: '#7c3aed',
    lineStyle: 'dotted',
    linePatternLabel: 'Linha pontilhada',
    description:
      'Eixo emergente, fronteira exploratória ou mercado de referência internacional sem fluxo ativo contínuo.',
  },
  case_study: {
    id: 'case_study',
    label: 'Estudo de caso aprofundado',
    shortLabel: 'Estudo de caso',
    color: '#0f766e',
    lineStyle: 'solid',
    linePatternLabel: 'Linha dupla / destaque',
    description:
      'Corredor analisado em profundidade documental em módulo dedicado (ex.: Corredor Médio — TITR/KEBCO).',
  },
};

export const MARITIME_CHOKEPOINTS: MaritimeChokepoint[] = [
  {
    id: 'panama_canal',
    name: 'Canal do Panamá',
    regionLabel: 'América Central · Atlântico ↔ Pacífico',
    position: { lat: 9.08, lng: -79.68 },
    strategicRole:
      'Elo marítimo entre o Atlântico/Caribe e a costa pacífica das Américas (Peru, Chile) e fluxos selecionados de GNL EUA–Ásia.',
    affectedRegions: ['latam_caribbean', 'north_america', 'east_asia'],
    sourceName: 'EIA World Oil Transit Chokepoints / Autoridade do Canal do Panamá (ACP)',
    sourceUrl: 'https://www.eia.gov/international/analysis/special-topics/World_Oil_Transit_Chokepoints',
    referenceDate: '2025–2026',
    unit: 'Ponto de trânsito marítimo (referência geográfica)',
    provenanceStamp: 'ESTIMATIVA DOCUMENTADA',
  },
  {
    id: 'suez_canal',
    name: 'Canal de Suez',
    regionLabel: 'Egito · Mediterrâneo ↔ Mar Vermelho',
    position: { lat: 30.58, lng: 32.3 },
    strategicRole:
      'Passagem crítica entre Mediterrâneo e Oceano Índico para navios Suezmax, Aframax e metaneiros de GNL (Catar/Oriente Médio ↔ Atlântico).',
    affectedRegions: ['north_africa_med', 'middle_east_gulf', 'south_southeast_asia', 'europe'],
    sourceName: 'EIA / Suez Canal Authority (SCA)',
    sourceUrl: 'https://www.eia.gov/international/analysis/special-topics/World_Oil_Transit_Chokepoints',
    referenceDate: '2025–2026',
    unit: 'Ponto de trânsito marítimo (referência geográfica)',
    provenanceStamp: 'ESTIMATIVA DOCUMENTADA',
  },
  {
    id: 'cape_good_hope',
    name: 'Cabo da Boa Esperança',
    regionLabel: 'África do Sul · Atlântico Sul ↔ Oceano Índico',
    position: { lat: -34.55, lng: 18.47 },
    strategicRole:
      'Rota oceânica principal para petroleiros VLCC que ligam o Pré-Sal brasileiro à China, Índia, Sudeste Asiático, Japão, Coreia do Sul e Golfo Pérsico.',
    affectedRegions: ['east_asia', 'south_southeast_asia', 'middle_east_gulf', 'oceania', 'west_africa_south_atlantic'],
    sourceName: 'EIA / ANTAQ / UNCTAD Review of Maritime Transport',
    sourceUrl: 'https://www.eia.gov/international/analysis/special-topics/World_Oil_Transit_Chokepoints',
    referenceDate: '2025–2026',
    unit: 'Ponto de trânsito marítimo (referência geográfica)',
    provenanceStamp: 'ESTIMATIVA DOCUMENTADA',
  },
  {
    id: 'malacca_strait',
    name: 'Estreito de Malaca',
    regionLabel: 'Malásia / Singapura / Indonésia · Índico ↔ Pacífico',
    position: { lat: 2.45, lng: 101.55 },
    strategicRole:
      'Principal gargalo marítimo entre o Oceano Índico e o Mar da China Meridional para exportações brasileiras de petróleo rumo à Ásia Oriental.',
    affectedRegions: ['east_asia', 'south_southeast_asia', 'russia_eurasia'],
    sourceName: 'EIA World Oil Transit Chokepoints / MPA Singapore',
    sourceUrl: 'https://www.eia.gov/international/analysis/special-topics/World_Oil_Transit_Chokepoints',
    referenceDate: '2025–2026',
    unit: 'Ponto de trânsito marítimo (referência geográfica)',
    provenanceStamp: 'ESTIMATIVA DOCUMENTADA',
  },
  {
    id: 'hormuz_strait',
    name: 'Estreito de Ormuz',
    regionLabel: 'Golfo Pérsico ↔ Mar da Arábia',
    position: { lat: 26.56, lng: 56.25 },
    strategicRole:
      'Porta de saída marítima de petróleo bruto da Arábia Saudita, Iraque (Basrah), EAU, Kuwait e de cargas globais de GNL do Catar.',
    affectedRegions: ['middle_east_gulf'],
    sourceName: 'EIA World Oil Transit Chokepoints',
    sourceUrl: 'https://www.eia.gov/international/analysis/special-topics/World_Oil_Transit_Chokepoints',
    referenceDate: '2025–2026',
    unit: 'Ponto de trânsito marítimo (referência geográfica)',
    provenanceStamp: 'ESTIMATIVA DOCUMENTADA',
  },
  {
    id: 'bab_el_mandeb',
    name: 'Estreito de Bab el-Mandeb',
    regionLabel: 'Mar Vermelho ↔ Golfo de Áden',
    position: { lat: 12.6, lng: 43.35 },
    strategicRole:
      'Acesso sul ao Mar Vermelho e ao Canal de Suez; desvios securitários redirecionam navios-tanque e metaneiros pelo Cabo da Boa Esperança.',
    affectedRegions: ['middle_east_gulf', 'north_africa_med', 'south_southeast_asia'],
    sourceName: 'EIA / IMO Maritime Security Bulletins',
    sourceUrl: 'https://www.eia.gov/international/analysis/special-topics/World_Oil_Transit_Chokepoints',
    referenceDate: '2025–2026',
    unit: 'Ponto de trânsito marítimo (referência geográfica)',
    provenanceStamp: 'ESTIMATIVA DOCUMENTADA',
  },
  {
    id: 'gibraltar_strait',
    name: 'Estreito de Gibraltar',
    regionLabel: 'Espanha / Marrocos · Atlântico ↔ Mediterrâneo',
    position: { lat: 35.98, lng: -5.5 },
    strategicRole:
      'Porta atlântica de entrada e saída para todas as cargas entre o Brasil e o Mediterrâneo (Ceyhan/TITR, Argélia, Líbia, Egito, Itália, França e Mar Negro).',
    affectedRegions: ['middle_corridor_caspian', 'north_africa_med', 'europe', 'russia_eurasia'],
    sourceName: 'Autoridade Portuária de Algeciras / EIA',
    sourceUrl: 'https://www.eia.gov/international/analysis/special-topics/World_Oil_Transit_Chokepoints',
    referenceDate: '2025–2026',
    unit: 'Ponto de trânsito marítimo (referência geográfica)',
    provenanceStamp: 'ESTIMATIVA DOCUMENTADA',
  },
  {
    id: 'bosporus_strait',
    name: 'Estreito de Bósforo',
    regionLabel: 'Turquia · Mar Negro ↔ Mar de Mármara',
    position: { lat: 41.12, lng: 29.07 },
    strategicRole:
      'Passagem restrita sob a Convenção de Montreux para cargas de Novorossiysk (CPC/Urals) e portos georgianos (Poti/Batumi); limita calado a Suezmax/Aframax.',
    affectedRegions: ['russia_eurasia', 'middle_corridor_caspian'],
    sourceName: 'EIA / Diretoria Geral de Segurança Costeira da Turquia',
    sourceUrl: 'https://www.eia.gov/international/analysis/special-topics/World_Oil_Transit_Chokepoints',
    referenceDate: '2025–2026',
    unit: 'Ponto de trânsito marítimo (referência geográfica)',
    provenanceStamp: 'ESTIMATIVA DOCUMENTADA',
  },
  {
    id: 'dardanelles_strait',
    name: 'Estreito de Dardanelos',
    regionLabel: 'Turquia · Mar de Mármara ↔ Mar Egeu',
    position: { lat: 40.2, lng: 26.4 },
    strategicRole:
      'Segundo elo dos Estreitos Turcos, conectando o tráfego energético do Mar Negro ao Mediterrâneo Oriental.',
    affectedRegions: ['russia_eurasia', 'middle_corridor_caspian'],
    sourceName: 'EIA / Diretoria Geral de Segurança Costeira da Turquia',
    sourceUrl: 'https://www.eia.gov/international/analysis/special-topics/World_Oil_Transit_Chokepoints',
    referenceDate: '2025–2026',
    unit: 'Ponto de trânsito marítimo (referência geográfica)',
    provenanceStamp: 'ESTIMATIVA DOCUMENTADA',
  },
];

export const GLOBAL_REGIONS: GlobalRegionMeta[] = [
  {
    id: 'east_asia',
    name: 'Ásia Oriental',
    shortName: 'Ásia Oriental',
    cameraPreset: 'asia_pacific',
    summary:
      'Principal polo de absorção das exportações brasileiras de petróleo bruto (especialmente China), complementado por Coreia do Sul, Japão e Taiwan via Cabo da Boa Esperança e Estreito de Malaca.',
    primaryChokepoints: ['cape_good_hope', 'malacca_strait'],
    color: '#0f766e',
    hasDeepStudy: true,
    linkedStudyId: 'asia_lng_roadmap',
    linkedStudyLabel: 'Abrir Corredor Asiático & GNL',
  },
  {
    id: 'south_southeast_asia',
    name: 'Sul e Sudeste Asiático',
    shortName: 'Sul/Sudeste Asiático',
    cameraPreset: 'asia_pacific',
    summary:
      'Corredor de grande escala para refino indiano e hubs de transbordo/bunkering e GNL em Singapura, Malásia, Indonésia, Tailândia e Vietnã.',
    primaryChokepoints: ['cape_good_hope', 'malacca_strait'],
    color: '#0d9488',
    hasDeepStudy: true,
    linkedStudyId: 'fuels_refining_roadmap',
    linkedStudyLabel: 'Abrir Combustíveis & Refino',
  },
  {
    id: 'middle_east_gulf',
    name: 'Oriente Médio e Golfo Pérsico',
    shortName: 'Oriente Médio',
    cameraPreset: 'middle_east_suez',
    summary:
      'Fornecimento estrutural de petróleos médios e pesados ao refino brasileiro (Arábia Saudita, Iraque, EAU, Kuwait, Omã) e cargas spot/contratuais de GNL do Catar.',
    primaryChokepoints: ['hormuz_strait', 'cape_good_hope', 'suez_canal', 'bab_el_mandeb'],
    color: '#d97706',
  },
  {
    id: 'middle_corridor_caspian',
    name: 'Corredor Médio, Cáspio e Cáucaso',
    shortName: 'Corredor Médio (TITR)',
    cameraPreset: 'middle_corridor',
    summary:
      'Eixo estratégico multipolar (Cazaquistão, Azerbaijão, Geórgia e Turquia/Ceyhan) aprofundado integralmente no caderno Corredor Médio (TITR) & KEBCO (2026–2035).',
    primaryChokepoints: ['gibraltar_strait', 'bosporus_strait', 'dardanelles_strait'],
    color: '#0369a1',
    hasDeepStudy: true,
    linkedStudyId: 'titr_kebco',
    linkedStudyLabel: 'Abrir Corredor Médio (TITR / KEBCO)',
  },
  {
    id: 'russia_eurasia',
    name: 'Rússia e Corredores Eurasiáticos',
    shortName: 'Rússia & Eurásia',
    cameraPreset: 'transcontinental',
    summary:
      'Quatro saídas marítimas distintas (Mar Negro, Mar Báltico, Ártico e Extremo Oriente) com regimes logísticos, climáticos e regulatórios próprios para petróleo, derivados e GNL.',
    primaryChokepoints: ['bosporus_strait', 'dardanelles_strait', 'gibraltar_strait', 'malacca_strait'],
    color: '#b91c1c',
    hasDeepStudy: true,
    linkedStudyId: 'fuels_refining_roadmap',
    linkedStudyLabel: 'Abrir Combustíveis & Refino',
  },
  {
    id: 'west_africa_south_atlantic',
    name: 'África Ocidental e Atlântico Sul',
    shortName: 'África Ocidental',
    cameraPreset: 'atlantic_flows',
    summary:
      'Corredor de curta travessia no Atlântico Sul (Nigéria, Angola, Gabão, Congo, Guiné Equatorial, Gana) para petróleos leves/médios, GNL e fronteira prospectiva da Namíbia.',
    primaryChokepoints: ['cape_good_hope'],
    color: '#0284c7',
    hasDeepStudy: true,
    linkedStudyId: 'atlantic_waf_roadmap',
    linkedStudyLabel: 'Abrir Atlântico Sul & África Ocidental',
  },
  {
    id: 'north_africa_med',
    name: 'Norte da África e Mediterrâneo',
    shortName: 'Norte da África',
    cameraPreset: 'middle_east_suez',
    summary:
      'Fornecedores mediterrâneos de petróleo leve (Argélia, Líbia) e eixo de GNL e trânsito estratégico pelo Egito/Canal de Suez via Estreito de Gibraltar.',
    primaryChokepoints: ['gibraltar_strait', 'suez_canal'],
    color: '#b45309',
  },
  {
    id: 'europe',
    name: 'Europa',
    shortName: 'Europa',
    cameraPreset: 'atlantic_flows',
    summary:
      'Destino relevante de exportações brasileiras de petróleo bruto (Espanha, Portugal, Países Baixos, França, Itália, Reino Unido, Alemanha) e origem de referência (Noruega).',
    primaryChokepoints: ['gibraltar_strait'],
    color: '#1d4ed8',
  },
  {
    id: 'north_america',
    name: 'América do Norte',
    shortName: 'América do Norte',
    cameraPreset: 'americas_cone_sul',
    summary:
      'Eixo atlântico bidirecional de alta intensidade: EUA (petróleo leve, exportações brasileiras e principal fornecedor de GNL ao Brasil), Canadá e México.',
    primaryChokepoints: ['panama_canal'],
    color: '#0369a1',
    hasDeepStudy: true,
    linkedStudyId: 'fuels_refining_roadmap',
    linkedStudyLabel: 'Abrir: Combustíveis & Refino',
  },
  {
    id: 'latam_caribbean',
    name: 'América Latina e Caribe',
    shortName: 'América Latina & Caribe',
    cameraPreset: 'americas_cone_sul',
    summary:
      'Integração gasodutoviária terrestre (Bolívia e Argentina — NCM 2711.21.00), fluxos regionais de petróleo/GNL (Guiana, Suriname, Colômbia, Venezuela, Trinidad e Tobago, Uruguai) e rota via Panamá (Chile, Peru).',
    primaryChokepoints: ['panama_canal'],
    color: '#15803d',
  },
  {
    id: 'oceania',
    name: 'Oceania',
    shortName: 'Oceania',
    cameraPreset: 'asia_pacific',
    summary:
      'Contextualização estrutural do mercado internacional de GNL a partir da Austrália (formação de preços JKM e equilíbrio global de metaneiros).',
    primaryChokepoints: ['cape_good_hope'],
    color: '#7c3aed',
  },
];

const RAW_GLOBAL_COUNTRY_CORRIDORS: GlobalCountryCorridor[] = [
  // 1. Ásia Oriental (4)
  {
    id: 'china',
    name: 'China',
    comexAliases: ['china', 'republica popular da china'],
    regionId: 'east_asia',
    hubName: 'Qingdao / Ningbo–Zhoushan (Mar da China)',
    hubPosition: { lat: 31.23, lng: 121.85 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Exportação',
    chokepoints: ['cape_good_hope', 'malacca_strait'],
    routeKey: 'east_asia_china',
    sourceName: 'Comex Stat/MDIC · ANP · EIA',
    referenceDate: '2025–2026',
    notes: 'Principal destino histórico das exportações brasileiras de petróleo bruto (Pré-Sal) via VLCC pelo Cabo da Boa Esperança e Malaca.',
  },
  {
    id: 'japan',
    name: 'Japão',
    comexAliases: ['japao', 'japan'],
    regionId: 'east_asia',
    hubName: 'Baía de Tóquio / Chiba (Pacífico)',
    hubPosition: { lat: 35.45, lng: 139.85 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Exportação',
    chokepoints: ['cape_good_hope', 'malacca_strait'],
    routeKey: 'east_asia_japan',
    sourceName: 'Comex Stat/MDIC · EIA · EPE',
    referenceDate: '2025–2026',
    notes: 'Mercado importador relevante de petróleo bruto e referência global de demanda de GNL no Pacífico.',
  },
  {
    id: 'south_korea',
    name: 'Coreia do Sul',
    comexAliases: ['coreia do sul', 'republica da coreia', 'south korea', 'coreia, republica da'],
    regionId: 'east_asia',
    hubName: 'Ulsan / Yeosu',
    hubPosition: { lat: 35.5, lng: 129.38 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Exportação',
    chokepoints: ['cape_good_hope', 'malacca_strait'],
    routeKey: 'east_asia_korea',
    sourceName: 'Comex Stat/MDIC · ANP · UN Comtrade',
    referenceDate: '2025–2026',
    notes: 'Polo de refino de alta complexidade na Ásia Oriental com compras recorrentes de petróleo bruto brasileiro.',
  },
  {
    id: 'taiwan',
    name: 'Taiwan',
    comexAliases: ['taiwan', 'formosa', 'taipei chines'],
    regionId: 'east_asia',
    hubName: 'Kaohsiung / Mailiao',
    hubPosition: { lat: 22.62, lng: 120.26 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Exportação',
    chokepoints: ['cape_good_hope', 'malacca_strait'],
    routeKey: 'east_asia_taiwan',
    sourceName: 'Comex Stat/MDIC · UN Comtrade · EIA',
    referenceDate: '2025–2026',
    notes: 'Destino asiático complementar de petróleo bruto e grande importador insular de GNL.',
  },

  // 2. Sul e Sudeste Asiático (6)
  {
    id: 'india',
    name: 'Índia',
    comexAliases: ['india'],
    regionId: 'south_southeast_asia',
    hubName: 'Sikka / Jamnagar / Mumbai (Costa Oeste)',
    hubPosition: { lat: 22.43, lng: 69.83 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Exportação',
    chokepoints: ['cape_good_hope'],
    routeKey: 'south_asia_india',
    sourceName: 'Comex Stat/MDIC · ANP · EIA',
    referenceDate: '2025–2026',
    notes: 'Um dos maiores polos de refino do mundo; recebe cargas brasileiras de petróleo bruto em VLCC via Cabo da Boa Esperança e atua como fornecedor relevante de diesel e QAV (ver estudo Combustíveis & Refino).',
    linkedStudyId: 'fuels_refining_roadmap',
  },
  {
    id: 'singapore',
    name: 'Singapura',
    comexAliases: ['singapura', 'cingapura', 'singapore'],
    regionId: 'south_southeast_asia',
    hubName: 'Jurong Island / Porto de Singapura',
    hubPosition: { lat: 1.26, lng: 103.82 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Exportação',
    chokepoints: ['cape_good_hope', 'malacca_strait'],
    routeKey: 'se_asia_singapore',
    sourceName: 'Comex Stat/MDIC · MPA Singapore · UN Comtrade',
    referenceDate: '2025–2026',
    notes: 'Hub asiático de comercialização, armazenagem, refino e transbordo de petróleo e GNL na saída de Malaca.',
  },
  {
    id: 'malaysia',
    name: 'Malásia',
    comexAliases: ['malasia', 'malaysia'],
    regionId: 'south_southeast_asia',
    hubName: 'Pengerang / Bintulu (GNL)',
    hubPosition: { lat: 1.37, lng: 104.12 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'estimated_route',
    defaultDirectionContext: 'Bidirecional',
    chokepoints: ['cape_good_hope', 'malacca_strait'],
    routeKey: 'se_asia_malaysia',
    sourceName: 'Comex Stat/MDIC · UN Comtrade · EIA',
    referenceDate: '2025–2026',
    notes: 'Polo regional de refino e relevante exportador internacional de GNL no Sudeste Asiático.',
  },
  {
    id: 'indonesia',
    name: 'Indonésia',
    comexAliases: ['indonesia'],
    regionId: 'south_southeast_asia',
    hubName: 'Cilacap / Bontang (GNL)',
    hubPosition: { lat: -7.73, lng: 109.0 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'estimated_route',
    defaultDirectionContext: 'Bidirecional',
    chokepoints: ['cape_good_hope'],
    routeKey: 'se_asia_indonesia',
    sourceName: 'UN Comtrade · EIA',
    referenceDate: '2025–2026',
    notes: 'Importador líquido de petróleo bruto e produtor histórico de GNL no arco índico-pacífico.',
  },
  {
    id: 'thailand',
    name: 'Tailândia',
    comexAliases: ['tailandia', 'thailand'],
    regionId: 'south_southeast_asia',
    hubName: 'Map Ta Phut / Si Racha',
    hubPosition: { lat: 12.66, lng: 101.16 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'estimated_route',
    defaultDirectionContext: 'Exportação',
    chokepoints: ['cape_good_hope', 'malacca_strait'],
    routeKey: 'se_asia_thailand',
    sourceName: 'Comex Stat/MDIC · UN Comtrade · EIA',
    referenceDate: '2025–2026',
    notes: 'Mercado importador de petróleo bruto e GNL no Golfo da Tailândia via Estreito de Malaca.',
  },
  {
    id: 'vietnam',
    name: 'Vietnã',
    comexAliases: ['vietna', 'vietnam'],
    regionId: 'south_southeast_asia',
    hubName: 'Nghi Son / Cai Mep (GNL)',
    hubPosition: { lat: 10.52, lng: 107.01 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'prospective_corridor',
    defaultDirectionContext: 'Referência / Prospectivo',
    chokepoints: ['cape_good_hope', 'malacca_strait'],
    routeKey: 'se_asia_vietnam',
    sourceName: 'EIA · UN Comtrade',
    referenceDate: '2025–2026',
    notes: 'Demanda crescente de refino e primeiros terminais de importação de GNL no Sudeste Asiático.',
  },

  // 3. Oriente Médio e Golfo Pérsico (6)
  {
    id: 'saudi_arabia',
    name: 'Arábia Saudita',
    comexAliases: ['arabia saudita', 'saudi arabia'],
    regionId: 'middle_east_gulf',
    hubName: 'Ras Tanura / Ju’aymah (Golfo Pérsico)',
    hubPosition: { lat: 26.65, lng: 50.16 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Importação',
    chokepoints: ['hormuz_strait', 'cape_good_hope'],
    routeKey: 'me_gulf_saudi',
    sourceName: 'Comex Stat/MDIC · ANP · EIA',
    referenceDate: '2025–2026',
    notes: 'Fornecedor tradicional de petróleos médios e leves (Arab Light / Medium) para o parque de refino brasileiro via Ormuz e Cabo da Boa Esperança.',
  },
  {
    id: 'iraq',
    name: 'Iraque',
    comexAliases: ['iraque', 'iraq'],
    regionId: 'middle_east_gulf',
    hubName: 'Basrah (Al Basrah Oil Terminal) / Kirkuk–Ceyhan',
    hubPosition: { lat: 29.68, lng: 48.8 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Importação',
    chokepoints: ['hormuz_strait', 'cape_good_hope', 'gibraltar_strait'],
    routeKey: 'me_gulf_iraq',
    sourceName: 'Comex Stat/MDIC · ANP · Estudo TITR (2026)',
    referenceDate: '2025–2026',
    notes: 'Atua tanto via Golfo Pérsico (Basrah Medium/Heavy) quanto via oleoduto Kirkuk–Ceyhan no Mediterrâneo (alternativa não-KEBCO).',
  },
  {
    id: 'uae',
    name: 'Emirados Árabes Unidos',
    comexAliases: ['emirados arabes unidos', 'united arab emirates', 'eau'],
    regionId: 'middle_east_gulf',
    hubName: 'Fujairah / Das Island',
    hubPosition: { lat: 25.17, lng: 56.36 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Importação',
    chokepoints: ['hormuz_strait', 'cape_good_hope'],
    routeKey: 'me_gulf_uae',
    sourceName: 'Comex Stat/MDIC · ANP · EIA',
    referenceDate: '2025–2026',
    notes: 'Terminal de Fujairah oferece saída direta no Golfo de Omã fora do Estreito de Ormuz; relevante em petróleo e GNL.',
  },
  {
    id: 'kuwait',
    name: 'Kuwait',
    comexAliases: ['kuwait', 'coveite', 'koweit'],
    regionId: 'middle_east_gulf',
    hubName: 'Mina Al-Ahmadi',
    hubPosition: { lat: 29.07, lng: 48.16 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Importação',
    chokepoints: ['hormuz_strait', 'cape_good_hope'],
    routeKey: 'me_gulf_kuwait',
    sourceName: 'Comex Stat/MDIC · UN Comtrade · EIA',
    referenceDate: '2025–2026',
    notes: 'Exportador de petróleo médio-ácido no extremo norte do Golfo Pérsico via Estreito de Ormuz.',
  },
  {
    id: 'oman',
    name: 'Omã',
    comexAliases: ['oma', 'oman'],
    regionId: 'middle_east_gulf',
    hubName: 'Mina Al Fahal / Qalhat (GNL)',
    hubPosition: { lat: 23.64, lng: 58.53 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'estimated_route',
    defaultDirectionContext: 'Bidirecional',
    chokepoints: ['cape_good_hope'],
    routeKey: 'me_oman',
    sourceName: 'EIA · UN Comtrade',
    referenceDate: '2025–2026',
    notes: 'Saída direta no Mar da Arábia sem dependência do Estreito de Ormuz; exportador de petróleo médio e GNL.',
  },
  {
    id: 'qatar',
    name: 'Catar',
    comexAliases: ['catar', 'qatar'],
    regionId: 'middle_east_gulf',
    hubName: 'Ras Laffan (Complexo GNL)',
    hubPosition: { lat: 25.92, lng: 51.55 },
    modalType: 'maritime',
    applicableProducts: ['lng', 'crude_oil'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Importação',
    chokepoints: ['hormuz_strait', 'bab_el_mandeb', 'suez_canal', 'cape_good_hope'],
    routeKey: 'me_gulf_qatar',
    sourceName: 'Comex Stat/MDIC · ANP · EPE · EIA',
    referenceDate: '2025–2026',
    notes: 'Um dos maiores exportadores mundiais de GNL; cargas ao Brasil transitam por Ormuz e Suez ou Cabo da Boa Esperança.',
  },

  // 4. Corredor Médio, Cáspio e Cáucaso (4 — preserva TITR/KEBCO intacto)
  {
    id: 'kazakhstan',
    name: 'Cazaquistão',
    comexAliases: ['cazaquistao', 'kazakhstan'],
    regionId: 'middle_corridor_caspian',
    hubName: 'Tengiz / Aktau → BTC → Ceyhan',
    hubPosition: { lat: 43.65, lng: 51.16 },
    modalType: 'multimodal',
    applicableProducts: ['crude_oil'],
    defaultEvidenceLevel: 'case_study',
    defaultDirectionContext: 'Importação',
    chokepoints: ['gibraltar_strait', 'bosporus_strait', 'dardanelles_strait'],
    routeKey: 'med_titr_kazakhstan',
    sourceName: 'Estudo Corredor Médio (Xavier, 2026 · DOI 10.5281/zenodo.18675282) · Comex Stat',
    referenceDate: 'Fev/2026',
    notes: 'Origem central do grau KEBCO (30–31 °API) escoado via Cáspio/BTC/Ceyhan e do CPC Blend (via Novorossiysk). Ver caderno Corredor Médio (TITR/KEBCO).',
    linkedStudyId: 'titr_kebco',
  },
  {
    id: 'azerbaijan',
    name: 'Azerbaijão',
    comexAliases: ['azerbaijao', 'azerbaijan'],
    regionId: 'middle_corridor_caspian',
    hubName: 'Baku / Sangachal / Alat (Cabeceira BTC)',
    hubPosition: { lat: 39.96, lng: 49.42 },
    modalType: 'multimodal',
    applicableProducts: ['crude_oil'],
    defaultEvidenceLevel: 'case_study',
    defaultDirectionContext: 'Importação',
    chokepoints: ['gibraltar_strait'],
    routeKey: 'med_titr_azerbaijan',
    sourceName: 'Estudo Corredor Médio (Xavier, 2026) · Comex Stat/MDIC',
    referenceDate: 'Fev/2026',
    notes: 'Cabeceira do oleoduto BTC (1,0 Mbpd) e produtor de Azeri Light; articula a travessia Trans-Caspiana rumo a Ceyhan.',
    linkedStudyId: 'titr_kebco',
  },
  {
    id: 'georgia',
    name: 'Geórgia',
    comexAliases: ['georgia', 'geogia'],
    regionId: 'middle_corridor_caspian',
    hubName: 'Tbilisi (BTC) / Portos de Poti e Batumi',
    hubPosition: { lat: 42.15, lng: 41.67 },
    modalType: 'multimodal',
    applicableProducts: ['crude_oil'],
    defaultEvidenceLevel: 'case_study',
    defaultDirectionContext: 'Referência / Prospectivo',
    chokepoints: ['bosporus_strait', 'dardanelles_strait', 'gibraltar_strait'],
    routeKey: 'black_sea_georgia',
    sourceName: 'Estudo Corredor Médio (Xavier, 2026) · APM Terminals Poti',
    referenceDate: 'Fev/2026',
    notes: 'Elo de trânsito indispensável do oleoduto BTC e da malha multimodal do Corredor Médio (Mar Negro → Mediterrâneo → Atlântico).',
    linkedStudyId: 'titr_kebco',
  },
  {
    id: 'turkey',
    name: 'Turquia',
    comexAliases: ['turquia', 'turkey', 'turkiye'],
    regionId: 'middle_corridor_caspian',
    hubName: 'Terminal Marítimo de Ceyhan (Mediterrâneo)',
    hubPosition: { lat: 36.88, lng: 35.92 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'case_study',
    defaultDirectionContext: 'Importação',
    chokepoints: ['gibraltar_strait', 'bosporus_strait', 'dardanelles_strait'],
    routeKey: 'med_ceyhan',
    sourceName: 'Estudo Corredor Médio (Xavier, 2026) · Comex Stat/MDIC',
    referenceDate: 'Fev/2026',
    notes: 'Hub VLCC (2× 300k DWT) que concentra embarques de KEBCO, Azeri Light e Kirkuk Médio sem travessia do Bósforo.',
    linkedStudyId: 'titr_kebco',
  },

  // 5. Rússia e Corredores Eurasiáticos (4 sub-corredores distintos)
  {
    id: 'russia_black_sea',
    name: 'Rússia — Mar Negro',
    comexAliases: ['russia', 'federacao russa', 'russian federation'],
    regionId: 'russia_eurasia',
    subCorridorLabel: 'Eixo Mar Negro (Novorossiysk)',
    hubName: 'Novorossiysk / Terminal CPC',
    hubPosition: { lat: 44.72, lng: 37.77 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Importação',
    chokepoints: ['bosporus_strait', 'dardanelles_strait', 'gibraltar_strait'],
    routeKey: 'russia_black_sea',
    sourceName: 'Comex Stat/MDIC · ANP · Estudo TITR (2026) · EIA',
    referenceDate: '2025–2026',
    notes: 'Saída de Urals, CPC Blend e derivados via Mar Negro e Estreitos Turcos (Bósforo/Dardanelos); elevada exposição securitária e de seguros (ver cadernos TITR/KEBCO e Combustíveis & Refino).',
    linkedStudyId: 'fuels_refining_roadmap',
  },
  {
    id: 'russia_baltic',
    name: 'Rússia — Mar Báltico',
    comexAliases: [],
    regionId: 'russia_eurasia',
    subCorridorLabel: 'Eixo Mar Báltico (Primorsk / Ust-Luga)',
    hubName: 'Primorsk / Ust-Luga',
    hubPosition: { lat: 60.37, lng: 28.61 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Importação',
    chokepoints: [],
    routeKey: 'russia_baltic',
    sourceName: 'Comex Stat/MDIC · ANP · EIA',
    referenceDate: '2025–2026',
    notes: 'Principal porta báltica de exportação de Urals (petróleo bruto), diesel e cargas de GNL báltico rumo ao Atlântico (ver estudo Combustíveis & Refino).',
    linkedStudyId: 'fuels_refining_roadmap',
  },
  {
    id: 'russia_arctic',
    name: 'Rússia — Ártico',
    comexAliases: [],
    regionId: 'russia_eurasia',
    subCorridorLabel: 'Eixo Ártico (Murmansk / Sabetta–Yamal)',
    hubName: 'Murmansk / Sabetta (Yamal LNG)',
    hubPosition: { lat: 69.0, lng: 33.1 },
    modalType: 'maritime',
    applicableProducts: ['lng', 'crude_oil'],
    defaultEvidenceLevel: 'prospective_corridor',
    defaultDirectionContext: 'Referência / Prospectivo',
    chokepoints: [],
    routeKey: 'russia_arctic',
    sourceName: 'EIA · UN Comtrade · Comunicados públicos portuários',
    referenceDate: '2025–2026',
    notes: 'Corredor polar especializado em metaneiros quebra-gelo (Yamal LNG) e transbordo de petróleo ártico em Murmansk.',
    isProspective: true,
  },
  {
    id: 'russia_far_east',
    name: 'Rússia — Extremo Oriente',
    comexAliases: [],
    regionId: 'russia_eurasia',
    subCorridorLabel: 'Eixo Pacífico (Kozmino / Sakhalin)',
    hubName: 'Kozmino (ESPO) / Prigorodnoye (Sakhalin GNL)',
    hubPosition: { lat: 42.73, lng: 133.08 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'prospective_corridor',
    defaultDirectionContext: 'Referência / Prospectivo',
    chokepoints: ['malacca_strait', 'cape_good_hope'],
    routeKey: 'russia_far_east',
    sourceName: 'EIA · UN Comtrade',
    referenceDate: '2025–2026',
    notes: 'Terminal pacífico do oleoduto ESPO (petróleo) e GNL de Sakhalin; voltado primordialmente à Ásia Oriental, referência competitiva no mercado asiático.',
    isProspective: true,
  },

  // 6. África Ocidental e Atlântico Sul (7)
  {
    id: 'nigeria',
    name: 'Nigéria',
    comexAliases: ['nigeria'],
    regionId: 'west_africa_south_atlantic',
    hubName: 'Bonny Island (GNL & Petróleo) / Forcados',
    hubPosition: { lat: 4.43, lng: 7.16 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Importação',
    chokepoints: [],
    routeKey: 'waf_nigeria',
    sourceName: 'Comex Stat/MDIC · ANP · EPE · EIA',
    referenceDate: '2025–2026',
    notes: 'Fornecedor histórico central no Atlântico Sul de petróleo leve-doce (Bonny Light/Qua Iboe) e cargas de GNL para o Brasil.',
  },
  {
    id: 'angola',
    name: 'Angola',
    comexAliases: ['angola'],
    regionId: 'west_africa_south_atlantic',
    hubName: 'Soyo (Angola LNG) / Luanda / Cabinda',
    hubPosition: { lat: -8.83, lng: 13.23 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Importação',
    chokepoints: [],
    routeKey: 'waf_angola',
    sourceName: 'Comex Stat/MDIC · ANP · EIA',
    referenceDate: '2025–2026',
    notes: 'Parceiro direto de travessia curta no Atlântico Sul em petróleo bruto e GNL (terminal de Soyo).',
  },
  {
    id: 'gabon',
    name: 'Gabão',
    comexAliases: ['gabao', 'gabon'],
    regionId: 'west_africa_south_atlantic',
    hubName: 'Cap Lopez / Port-Gentil',
    hubPosition: { lat: -0.63, lng: 8.71 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Importação',
    chokepoints: [],
    routeKey: 'waf_gabon',
    sourceName: 'Comex Stat/MDIC · ANP · UN Comtrade',
    referenceDate: '2025–2026',
    notes: 'Exportador atlântico de petróleo bruto médio (Mandji/Rabi Light) com navegação direta para a costa brasileira.',
  },
  {
    id: 'congo_rep',
    name: 'República do Congo',
    comexAliases: ['republica do congo', 'congo', 'congo, republica do'],
    regionId: 'west_africa_south_atlantic',
    hubName: 'Djeno / Pointe-Noire',
    hubPosition: { lat: -4.81, lng: 11.86 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Importação',
    chokepoints: [],
    routeKey: 'waf_congo',
    sourceName: 'Comex Stat/MDIC · ANP · EIA',
    referenceDate: '2025–2026',
    notes: 'Produtor offshore no Atlântico Sul com exportações de petróleo bruto e projeto flutuante de GNL (Congo LNG).',
  },
  {
    id: 'equatorial_guinea',
    name: 'Guiné Equatorial',
    comexAliases: ['guine equatorial', 'equatorial guinea'],
    regionId: 'west_africa_south_atlantic',
    hubName: 'Punta Europa (Bioko — GNL) / Zafiro',
    hubPosition: { lat: 3.76, lng: 8.74 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Importação',
    chokepoints: [],
    routeKey: 'waf_eq_guinea',
    sourceName: 'Comex Stat/MDIC · ANP · UN Comtrade',
    referenceDate: '2025–2026',
    notes: 'Exportador do Golfo da Guiné com histórico de fornecimento de petróleo bruto e GNL (EG LNG) para o Atlântico.',
  },
  {
    id: 'ghana',
    name: 'Gana',
    comexAliases: ['gana', 'ghana'],
    regionId: 'west_africa_south_atlantic',
    hubName: 'Takoradi / FPSO Jubilee & TEN',
    hubPosition: { lat: 4.88, lng: -1.75 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Importação',
    chokepoints: [],
    routeKey: 'waf_ghana',
    sourceName: 'Comex Stat/MDIC · ANP · EIA',
    referenceDate: '2025–2026',
    notes: 'Produtor offshore de petróleo leve-médio na Bacia de Tano com travessia direta até o Nordeste/Sudeste brasileiro.',
  },
  {
    id: 'namibia',
    name: 'Namíbia',
    comexAliases: ['namibia'],
    regionId: 'west_africa_south_atlantic',
    hubName: 'Walvis Bay / Bacia de Orange (Prospectivo)',
    hubPosition: { lat: -22.95, lng: 14.48 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'prospective_corridor',
    defaultDirectionContext: 'Referência / Prospectivo',
    chokepoints: ['cape_good_hope'],
    routeKey: 'waf_namibia',
    sourceName: 'Comunicados públicos de operadores (Bacia de Orange) · EIA',
    referenceDate: '2025–2026',
    notes: 'Fronteira exploratória offshore de águas ultraprofundas (Bacia de Orange) com alto potencial futuro no Atlântico Sul; sem fluxo comercial ativo de exportação ainda.',
    isProspective: true,
  },

  // 7. Norte da África e Mediterrâneo (3)
  {
    id: 'algeria',
    name: 'Argélia',
    comexAliases: ['argelia', 'algeria'],
    regionId: 'north_africa_med',
    hubName: 'Arzew / Skikda (Petróleo & GNL)',
    hubPosition: { lat: 35.85, lng: -0.3 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Importação',
    chokepoints: ['gibraltar_strait'],
    routeKey: 'med_algeria',
    sourceName: 'Comex Stat/MDIC · ANP · EIA',
    referenceDate: '2025–2026',
    notes: 'Fornecedor recorrente de petróleo leve de alto valor (Saharan Blend) e condensado/GNL para o Brasil via Estreito de Gibraltar.',
  },
  {
    id: 'libya',
    name: 'Líbia',
    comexAliases: ['libia', 'libya'],
    regionId: 'north_africa_med',
    hubName: 'Es Sider / Ras Lanuf / Zawiya',
    hubPosition: { lat: 30.63, lng: 18.35 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Importação',
    chokepoints: ['gibraltar_strait'],
    routeKey: 'med_libya',
    sourceName: 'Comex Stat/MDIC · ANP · EIA',
    referenceDate: '2025–2026',
    notes: 'Produtor mediterrâneo de petróleos leves de baixo enxofre escoados pelo Estreito de Gibraltar.',
  },
  {
    id: 'egypt',
    name: 'Egito',
    comexAliases: ['egito', 'egypt'],
    regionId: 'north_africa_med',
    hubName: 'Damietta / Idku (GNL) · Porto Said / Suez',
    hubPosition: { lat: 31.42, lng: 31.81 },
    modalType: 'maritime',
    applicableProducts: ['lng', 'crude_oil'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Bidirecional',
    chokepoints: ['suez_canal', 'gibraltar_strait'],
    routeKey: 'med_egypt',
    sourceName: 'Comex Stat/MDIC · EIA · Suez Canal Authority',
    referenceDate: '2025–2026',
    notes: 'Nó estratégico duplo: terminais mediterrâneos de GNL (Damietta/Idku) e controle do Canal de Suez/oleoduto SUMED.',
  },

  // 8. Europa (8)
  {
    id: 'portugal',
    name: 'Portugal',
    comexAliases: ['portugal'],
    regionId: 'europe',
    hubName: 'Porto de Sines (Petróleo & GNL)',
    hubPosition: { lat: 37.95, lng: -8.87 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Exportação',
    chokepoints: [],
    routeKey: 'eu_portugal',
    sourceName: 'Comex Stat/MDIC · ANP · Porto de Sines',
    referenceDate: '2025–2026',
    notes: 'Porta atlântica europeia de recepção de petróleo bruto brasileiro (refinaria de Sines) e hub ibérico de GNL.',
  },
  {
    id: 'spain',
    name: 'Espanha',
    comexAliases: ['espanha', 'spain'],
    regionId: 'europe',
    hubName: 'Bilbao / Cartagena / Algeciras / Huelva',
    hubPosition: { lat: 37.18, lng: -6.92 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Exportação',
    chokepoints: ['gibraltar_strait'],
    routeKey: 'eu_spain',
    sourceName: 'Comex Stat/MDIC · ANP · Enagás / Puertos del Estado',
    referenceDate: '2025–2026',
    notes: 'Um dos principais destinos europeus das exportações brasileiras de petróleo bruto e maior malha de regaseificação de GNL da UE.',
  },
  {
    id: 'france',
    name: 'França',
    comexAliases: ['franca', 'france'],
    regionId: 'europe',
    hubName: 'Le Havre / Fos-sur-Mer',
    hubPosition: { lat: 49.48, lng: 0.11 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Exportação',
    chokepoints: [],
    routeKey: 'eu_france',
    sourceName: 'Comex Stat/MDIC · UN Comtrade · EIA',
    referenceDate: '2025–2026',
    notes: 'Destino europeu recorrente de exportações de petróleo bruto brasileiro via Canal da Mancha e Mediterrâneo.',
  },
  {
    id: 'italy',
    name: 'Itália',
    comexAliases: ['italia', 'italy'],
    regionId: 'europe',
    hubName: 'Trieste / Gênova / Augusta (Sicília)',
    hubPosition: { lat: 37.23, lng: 15.22 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Exportação',
    chokepoints: ['gibraltar_strait'],
    routeKey: 'eu_italy',
    sourceName: 'Comex Stat/MDIC · UN Comtrade · EIA',
    referenceDate: '2025–2026',
    notes: 'Polo de refino mediterrâneo conectado ao Atlântico pelo Estreito de Gibraltar.',
  },
  {
    id: 'netherlands',
    name: 'Países Baixos',
    comexAliases: ['paises baixos', 'holanda', 'netherlands'],
    regionId: 'europe',
    hubName: 'Porto de Roterdã (ARA Hub)',
    hubPosition: { lat: 51.92, lng: 4.13 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Exportação',
    chokepoints: [],
    routeKey: 'eu_netherlands',
    sourceName: 'Comex Stat/MDIC · ANP · Port of Rotterdam',
    referenceDate: '2025–2026',
    notes: 'Principal hub portuário-petrolífero do Noroeste da Europa (ARA), absorvendo grandes volumes de petróleo bruto brasileiro.',
  },
  {
    id: 'uk',
    name: 'Reino Unido',
    comexAliases: ['reino unido', 'united kingdom', 'gra-bretanha'],
    regionId: 'europe',
    hubName: 'Milford Haven / Hound Point / Isle of Grain',
    hubPosition: { lat: 51.7, lng: -5.05 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Bidirecional',
    chokepoints: [],
    routeKey: 'eu_uk',
    sourceName: 'Comex Stat/MDIC · UN Comtrade · EIA',
    referenceDate: '2025–2026',
    notes: 'Referência de precificação Brent no Mar do Norte, destino de petróleo brasileiro e mercado de GNL atlântico.',
  },
  {
    id: 'germany',
    name: 'Alemanha',
    comexAliases: ['alemanha', 'germany'],
    regionId: 'europe',
    hubName: 'Wilhelmshaven / Brunsbüttel (Petróleo & FSRU GNL)',
    hubPosition: { lat: 53.52, lng: 8.15 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Exportação',
    chokepoints: [],
    routeKey: 'eu_germany',
    sourceName: 'Comex Stat/MDIC · UN Comtrade · EIA',
    referenceDate: '2025–2026',
    notes: 'Recebe petróleo bruto via Mar do Norte (Wilhelmshaven/Roterdã) e expandiu terminais flutuantes de GNL após 2022.',
  },
  {
    id: 'norway',
    name: 'Noruega',
    comexAliases: ['noruega', 'norway'],
    regionId: 'europe',
    hubName: 'Mongstad / Sture / Melkøya (GNL)',
    hubPosition: { lat: 60.81, lng: 5.03 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Importação',
    chokepoints: [],
    routeKey: 'eu_norway',
    sourceName: 'Comex Stat/MDIC · ANP · Equinor / Gassco',
    referenceDate: '2025–2026',
    notes: 'Grande produtor europeu de petróleo bruto (Johan Sverdrup/Ekofisk) e GNL (Hammerfest/Melkøya).',
  },

  // 9. América do Norte (3)
  {
    id: 'usa',
    name: 'Estados Unidos',
    comexAliases: ['estados unidos', 'eua', 'united states'],
    regionId: 'north_america',
    hubName: 'Costa do Golfo (Houston / Corpus Christi / Sabine Pass GNL)',
    hubPosition: { lat: 29.55, lng: -94.9 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Bidirecional',
    chokepoints: [],
    routeKey: 'na_usa_gulf',
    sourceName: 'Comex Stat/MDIC · ANP · EIA · EPE',
    referenceDate: '2025–2026',
    notes: 'Fluxo bidirecional de alta escala: principal origem de GNL, diesel, QAV e GLP importados pelo Brasil, fornecedor de petróleo leve (WTI) e grande comprador de petróleo brasileiro (ver estudo Combustíveis & Refino).',
    linkedStudyId: 'fuels_refining_roadmap',
  },
  {
    id: 'canada',
    name: 'Canadá',
    comexAliases: ['canada'],
    regionId: 'north_america',
    hubName: 'Come By Chance / Saint John (Atlântico)',
    hubPosition: { lat: 47.56, lng: -52.71 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Bidirecional',
    chokepoints: [],
    routeKey: 'na_canada_east',
    sourceName: 'Comex Stat/MDIC · UN Comtrade · EIA',
    referenceDate: '2025–2026',
    notes: 'Fluxos atlânticos de petróleo bruto com a costa leste canadense e expansão de capacidade exportadora de GNL.',
  },
  {
    id: 'mexico',
    name: 'México',
    comexAliases: ['mexico'],
    regionId: 'north_america',
    hubName: 'Dos Bocas / Cayo Arcas / Coatzacoalcos',
    hubPosition: { lat: 18.43, lng: -93.19 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Bidirecional',
    chokepoints: [],
    routeKey: 'na_mexico_gulf',
    sourceName: 'Comex Stat/MDIC · ANP · EIA',
    referenceDate: '2025–2026',
    notes: 'Corredor do Golfo do México para trocas ocasionais de petróleo bruto e novos projetos de liquefação de GNL.',
  },

  // 10. América Latina e Caribe (10)
  {
    id: 'argentina',
    name: 'Argentina',
    comexAliases: ['argentina'],
    regionId: 'latam_caribbean',
    hubName: 'Bahía Blanca / Vaca Muerta (Marítimo & Gasoduto)',
    hubPosition: { lat: -38.79, lng: -62.27 },
    modalType: 'multimodal',
    applicableProducts: ['crude_oil', 'natural_gas', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Bidirecional',
    chokepoints: [],
    routeKey: 'latam_argentina_maritime',
    sourceName: 'Comex Stat/MDIC · ANP · EPE · Secretaria de Energia AR',
    referenceDate: '2025–2026',
    notes: 'Integração crescente: exportação de petróleo bruto (Medanito/Vaca Muerta), fornecimento relevante de GLP (ver estudo Combustíveis & Refino) e corredor gasodutoviário de gás natural gasoso (via Bolívia/Uruguaiana).',
    linkedStudyId: 'fuels_refining_roadmap',
  },
  {
    id: 'bolivia',
    name: 'Bolívia',
    comexAliases: ['bolivia'],
    regionId: 'latam_caribbean',
    hubName: 'Santa Cruz / Río Grande → Corumbá (GASBOL)',
    hubPosition: { lat: -17.95, lng: -63.1 },
    modalType: 'pipeline',
    applicableProducts: ['natural_gas'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Importação',
    chokepoints: [],
    routeKey: 'pipeline_bolivia_gasbol',
    sourceName: 'Comex Stat/MDIC (NCM 2711.21.00) · ANP · EPE · TBG',
    referenceDate: '2025–2026',
    notes: 'Eixo terrestre histórico de importação de gás natural gasoso pelo Brasil via gasoduto GASBOL (entrada aduaneira em Corumbá–MS).',
  },
  {
    id: 'colombia',
    name: 'Colômbia',
    comexAliases: ['colombia'],
    regionId: 'latam_caribbean',
    hubName: 'Coveñas / Cartagena (Caribe)',
    hubPosition: { lat: 9.41, lng: -75.68 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Bidirecional',
    chokepoints: [],
    routeKey: 'latam_colombia',
    sourceName: 'Comex Stat/MDIC · ANP · UN Comtrade',
    referenceDate: '2025–2026',
    notes: 'Corredor caribenho de petróleo bruto (Castilla/Vasconia) e mercado importador regional de GNL em Cartagena.',
  },
  {
    id: 'venezuela',
    name: 'Venezuela',
    comexAliases: ['venezuela'],
    regionId: 'latam_caribbean',
    hubName: 'Jose / Amuay (Caribe)',
    hubPosition: { lat: 10.15, lng: -64.84 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Importação',
    chokepoints: [],
    routeKey: 'latam_venezuela',
    sourceName: 'Comex Stat/MDIC · ANP · EIA',
    referenceDate: '2025–2026',
    notes: 'Detentor das maiores reservas provadas de petróleo pesado; fluxo sujeito a oscilações regulatórias e sancionatórias.',
  },
  {
    id: 'guyana',
    name: 'Guiana',
    comexAliases: ['guiana', 'guyana'],
    regionId: 'latam_caribbean',
    hubName: 'Bloco Stabroek (FPSOs Offshore) / Georgetown',
    hubPosition: { lat: 7.4, lng: -57.2 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Importação',
    chokepoints: [],
    routeKey: 'latam_guyana',
    sourceName: 'Comex Stat/MDIC · ANP · EIA',
    referenceDate: '2025–2026',
    notes: 'Polo offshore de rápido crescimento na Margem Equatorial Sul-Americana (Liza/Unity/Payara), com proximidade imediata ao Norte/Nordeste brasileiro.',
  },
  {
    id: 'suriname',
    name: 'Suriname',
    comexAliases: ['suriname'],
    regionId: 'latam_caribbean',
    hubName: 'Paramaribo / Bloco 58 Offshore (Prospectivo)',
    hubPosition: { lat: 6.2, lng: -55.1 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil'],
    defaultEvidenceLevel: 'prospective_corridor',
    defaultDirectionContext: 'Referência / Prospectivo',
    chokepoints: [],
    routeKey: 'latam_suriname',
    sourceName: 'Comunicados públicos de operadores (Bloco 58) · EIA',
    referenceDate: '2025–2026',
    notes: 'Extensão geológica da Bacia Guiana–Suriname com desenvolvimento offshore previsto (GranMorgu); corredor regional emergente.',
    isProspective: true,
  },
  {
    id: 'chile',
    name: 'Chile',
    comexAliases: ['chile'],
    regionId: 'latam_caribbean',
    hubName: 'Quintero / Mejillones / San Vicente (Pacífico)',
    hubPosition: { lat: -32.78, lng: -71.53 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Exportação',
    chokepoints: ['panama_canal'],
    routeKey: 'latam_chile_pacific',
    sourceName: 'Comex Stat/MDIC · ANP · ENAP',
    referenceDate: '2025–2026',
    notes: 'Destino sul-americano relevante para petróleo bruto brasileiro (via Estreito de Magalhães ou Canal do Panamá) e importador de GNL.',
  },
  {
    id: 'peru',
    name: 'Peru',
    comexAliases: ['peru'],
    regionId: 'latam_caribbean',
    hubName: 'Callao / Pampa Melchorita (GNL)',
    hubPosition: { lat: -13.25, lng: -76.3 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil', 'lng'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Bidirecional',
    chokepoints: ['panama_canal'],
    routeKey: 'latam_peru_pacific',
    sourceName: 'Comex Stat/MDIC · ANP · Peru LNG / EIA',
    referenceDate: '2025–2026',
    notes: 'Atua na compra de petróleo bruto na costa pacífica e possui planta de liquefação de GNL (Pampa Melchorita) com trânsito via Panamá.',
  },
  {
    id: 'uruguay',
    name: 'Uruguai',
    comexAliases: ['uruguai', 'uruguay'],
    regionId: 'latam_caribbean',
    hubName: 'Bóia José Ignacio / Montevidéu (Refinaria La Teja)',
    hubPosition: { lat: -34.86, lng: -54.63 },
    modalType: 'maritime',
    applicableProducts: ['crude_oil'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Exportação',
    chokepoints: [],
    routeKey: 'latam_uruguay',
    sourceName: 'Comex Stat/MDIC · ANP · ANCAP',
    referenceDate: '2025–2026',
    notes: 'Corredor costeiro imediato no Atlântico Sul para abastecimento de petróleo bruto à refinaria La Teja e operações de transbordo.',
  },
  {
    id: 'trinidad_tobago',
    name: 'Trinidad e Tobago',
    comexAliases: ['trinidad e tobago', 'trindade e tobago', 'trinidad and tobago'],
    regionId: 'latam_caribbean',
    hubName: 'Point Fortin (Atlantic LNG)',
    hubPosition: { lat: 10.18, lng: -61.69 },
    modalType: 'maritime',
    applicableProducts: ['lng', 'crude_oil'],
    defaultEvidenceLevel: 'historical_trade',
    defaultDirectionContext: 'Importação',
    chokepoints: [],
    routeKey: 'latam_trinidad',
    sourceName: 'Comex Stat/MDIC · ANP · EPE · EIA',
    referenceDate: '2025–2026',
    notes: 'Fornecedor caribenho tradicional de GNL para os terminais brasileiros de regaseificação por rota atlântica curta.',
  },

  // 11. Oceania (1)
  {
    id: 'australia',
    name: 'Austrália',
    comexAliases: ['australia'],
    regionId: 'oceania',
    hubName: 'Dampier / North West Shelf / Gladstone (GNL)',
    hubPosition: { lat: -20.6, lng: 116.7 },
    modalType: 'maritime',
    applicableProducts: ['lng'],
    defaultEvidenceLevel: 'prospective_corridor',
    defaultDirectionContext: 'Referência / Prospectivo',
    chokepoints: ['cape_good_hope'],
    routeKey: 'oceania_australia_lng',
    sourceName: 'EIA · IGU World LNG Report · EPE',
    referenceDate: '2025–2026',
    notes: 'Referência estrutural do mercado internacional de GNL (ao lado de EUA e Catar); contextualiza competição global por metaneiros e preços spot, sem fluxo comercial regular direto com o Brasil.',
    isProspective: true,
  },
];

export const GLOBAL_COUNTRY_CORRIDORS: GlobalCountryCorridor[] = RAW_GLOBAL_COUNTRY_CORRIDORS.map(
  (corridor) => ({
    ...corridor,
    sourceUrl: corridor.sourceUrl || resolvePrimarySourceUrl(corridor.sourceName),
    unit:
      corridor.unit ||
      (corridor.modalType === 'pipeline'
        ? 't / Mm³ (est.) via gasoduto'
        : 't / US$ FOB (série aduaneira)'),
    provenanceStamp:
      corridor.provenanceStamp ||
      (corridor.isProspective || corridor.defaultEvidenceLevel === 'prospective_corridor'
        ? 'HIPÓTESE A VERIFICAR'
        : corridor.defaultEvidenceLevel === 'historical_trade'
          ? 'FATO CONFIRMADO'
          : 'ESTIMATIVA DOCUMENTADA'),
  }),
);

export function normalizeTextKey(value: string): string {
  return (value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function findCountryCorridor(countryName: string): GlobalCountryCorridor | undefined {
  const norm = normalizeTextKey(countryName);
  if (!norm) return undefined;

  for (const c of GLOBAL_COUNTRY_CORRIDORS) {
    if (normalizeTextKey(c.name) === norm) return c;
    if (c.comexAliases.some((a) => normalizeTextKey(a) === norm)) return c;
  }

  for (const c of GLOBAL_COUNTRY_CORRIDORS) {
    if (c.comexAliases.some((a) => norm.includes(normalizeTextKey(a)) || normalizeTextKey(a).includes(norm))) {
      return c;
    }
  }
  return undefined;
}

/**
 * Gera a saída costeira brasileira segura para que rotas marítimas
 * saindo do Sudeste/Sul rumo ao Hemisfério Norte contornem o saliente do Nordeste
 * e nunca atravessem o continente sul-americano.
 */
function getBrazilCoastDeparture(brazilPoint: GeoPoint, targetHemisphere: 'north_west' | 'north_east' | 'south_east' | 'south_west'): GeoPoint[] {
  const lat = brazilPoint.lat;
  const pts: GeoPoint[] = [brazilPoint];

  if (targetHemisphere === 'north_west') {
    // Rumo ao Caribe / EUA / Panamá / Guiana: contorna o Nordeste pelo Atlântico
    if (lat < -16) {
      pts.push({ lat: -15.5, lng: -37.2 });
    }
    if (lat < -6) {
      pts.push({ lat: -5.2, lng: -34.2 });
    }
    pts.push({ lat: 3.5, lng: -44.0 });
    return pts;
  }

  if (targetHemisphere === 'north_east') {
    // Rumo a Europa / Gibraltar / Mediterrâneo / África Ocidental Norte
    if (lat < -15) {
      pts.push({ lat: -15.0, lng: -36.5 });
    }
    if (lat < -7) {
      pts.push({ lat: -6.5, lng: -33.2 });
    }
    return pts;
  }

  if (targetHemisphere === 'south_west') {
    // Rumo ao Cone Sul / Estreito de Magalhães
    if (lat > -20) {
      pts.push({ lat: -22.5, lng: -39.5 });
    }
    pts.push({ lat: -29.5, lng: -48.0 });
    return pts;
  }

  // south_east: Rumo ao Cabo da Boa Esperança / África Austral / Ásia / Golfo Pérsico
  if (lat > -12) {
    pts.push({ lat: -15.0, lng: -35.0 });
  }
  pts.push({ lat: -25.5, lng: -35.5 });
  return pts;
}

/**
 * Construtor determinístico de rotas marítimas e dutoviárias realistas (evita cruzamento continental).
 * Retorna o array ordenado de waypoints na direção solicitada (import: exterior -> Brasil; export: Brasil -> exterior).
 */
export function buildRealisticCorridorPath(params: {
  routeKey: string;
  originHub: GeoPoint;
  brazilPoint: GeoPoint;
  direction: 'import' | 'export';
  modalType?: CorridorModalType;
}): GeoPoint[] {
  const { routeKey, originHub, brazilPoint, direction, modalType } = params;

  // 1. Rotas terrestres / gasodutos (Gás Natural Gasoso NCM 2711.21.00)
  if (routeKey === 'pipeline_bolivia_gasbol' || (modalType === 'pipeline' && routeKey.includes('bolivia'))) {
    const boliviaToBr: GeoPoint[] = [
      { lat: -17.95, lng: -63.1 }, // Santa Cruz / Río Grande
      { lat: -18.95, lng: -59.5 }, // Chiquitanía
      { lat: -19.01, lng: -57.65 }, // Corumbá (Fronteira)
      { lat: -20.47, lng: -54.62 }, // Campo Grande
      brazilPoint,
    ];
    return direction === 'import' ? boliviaToBr : [...boliviaToBr].reverse();
  }

  if (modalType === 'pipeline' && routeKey.includes('argentina')) {
    const argToBr: GeoPoint[] = [
      { lat: -38.3, lng: -68.8 }, // Neuquén / Vaca Muerta
      { lat: -31.73, lng: -60.53 }, // Paraná
      { lat: -29.76, lng: -57.09 }, // Uruguaiana
      brazilPoint,
    ];
    return direction === 'import' ? argToBr : [...argToBr].reverse();
  }

  // 2. Rotas marítimas oceânicas (sempre construídas de Brasil -> Exterior e invertidas na importação)
  let brToForeign: GeoPoint[] = [];

  if (routeKey.startsWith('east_asia_') || routeKey === 'russia_far_east') {
    const base = [
      ...getBrazilCoastDeparture(brazilPoint, 'south_east'),
      { lat: -32.0, lng: -12.0 },
      { lat: -35.8, lng: 17.5 }, // Sul do Cabo da Boa Esperança
      { lat: -35.2, lng: 24.5 }, // Cabo Agulhas
      { lat: -22.5, lng: 50.0 }, // Leste de Madagascar
      { lat: -4.0, lng: 76.0 }, // Índico Central
      { lat: 5.4, lng: 95.8 }, // Entrada Malaca (Aceh)
      { lat: 2.45, lng: 101.55 }, // Estreito de Malaca
      { lat: 1.25, lng: 104.2 }, // Estreito de Singapura
      { lat: 12.5, lng: 113.5 }, // Mar da China Meridional
      { lat: 21.8, lng: 118.8 }, // Estreito de Taiwan
    ];
    if (routeKey === 'east_asia_japan') {
      base.push({ lat: 30.5, lng: 132.5 });
    } else if (routeKey === 'east_asia_korea' || routeKey === 'russia_far_east') {
      base.push({ lat: 32.5, lng: 128.5 });
    }
    base.push(originHub);
    brToForeign = base;
  } else if (routeKey.startsWith('se_asia_')) {
    const base = [
      ...getBrazilCoastDeparture(brazilPoint, 'south_east'),
      { lat: -32.0, lng: -12.0 },
      { lat: -35.8, lng: 17.5 },
      { lat: -35.2, lng: 24.5 },
      { lat: -22.5, lng: 50.0 },
      { lat: -5.5, lng: 78.0 },
    ];
    if (routeKey === 'se_asia_indonesia') {
      base.push({ lat: -9.0, lng: 105.0 }, originHub);
    } else {
      base.push(
        { lat: 5.4, lng: 95.8 },
        { lat: 2.45, lng: 101.55 },
        { lat: 1.25, lng: 104.2 },
      );
      if (routeKey === 'se_asia_thailand' || routeKey === 'se_asia_vietnam') {
        base.push({ lat: 7.5, lng: 105.0 });
      }
      base.push(originHub);
    }
    brToForeign = base;
  } else if (routeKey === 'south_asia_india') {
    brToForeign = [
      ...getBrazilCoastDeparture(brazilPoint, 'south_east'),
      { lat: -32.0, lng: -12.0 },
      { lat: -35.8, lng: 17.5 },
      { lat: -35.2, lng: 24.5 },
      { lat: -19.0, lng: 51.0 },
      { lat: 3.0, lng: 62.5 },
      { lat: 17.5, lng: 68.0 },
      originHub,
    ];
  } else if (routeKey === 'oceania_australia_lng') {
    brToForeign = [
      ...getBrazilCoastDeparture(brazilPoint, 'south_east'),
      { lat: -33.5, lng: -12.0 },
      { lat: -36.5, lng: 18.5 },
      { lat: -36.5, lng: 48.0 },
      { lat: -32.5, lng: 82.0 },
      { lat: -24.5, lng: 109.0 },
      originHub,
    ];
  } else if (routeKey.startsWith('me_')) {
    const base = [
      ...getBrazilCoastDeparture(brazilPoint, 'south_east'),
      { lat: -32.0, lng: -12.0 },
      { lat: -35.8, lng: 17.5 },
      { lat: -35.2, lng: 24.5 },
      { lat: -18.5, lng: 51.0 },
      { lat: 4.5, lng: 56.5 },
      { lat: 22.0, lng: 60.5 }, // Mar de Omã
    ];
    if (routeKey !== 'me_oman' && routeKey !== 'me_gulf_uae') {
      base.push({ lat: 26.56, lng: 56.25 }); // Estreito de Ormuz
    }
    base.push(originHub);
    brToForeign = base;
  } else if (
    routeKey.startsWith('med_') ||
    routeKey === 'black_sea_georgia' ||
    routeKey === 'russia_black_sea' ||
    routeKey === 'eu_italy'
  ) {
    const base = [
      ...getBrazilCoastDeparture(brazilPoint, 'north_east'),
      { lat: 11.0, lng: -24.0 },
      { lat: 28.0, lng: -16.5 },
      { lat: 35.98, lng: -5.5 }, // Estreito de Gibraltar
    ];
    if (routeKey === 'med_algeria') {
      base.push(originHub);
    } else if (routeKey === 'eu_italy') {
      base.push({ lat: 36.8, lng: 7.0 }, originHub);
    } else if (routeKey === 'med_libya') {
      base.push({ lat: 36.8, lng: 10.5 }, { lat: 34.0, lng: 16.0 }, originHub);
    } else if (routeKey === 'med_egypt') {
      base.push({ lat: 36.6, lng: 13.5 }, { lat: 34.5, lng: 24.5 }, originHub);
    } else if (routeKey === 'med_ceyhan' || routeKey === 'med_titr_kazakhstan' || routeKey === 'med_titr_azerbaijan') {
      base.push(
        { lat: 36.6, lng: 13.5 },
        { lat: 35.2, lng: 24.5 },
        { lat: 36.88, lng: 35.92 }, // Ceyhan
      );
      if (routeKey === 'med_titr_azerbaijan' || routeKey === 'med_titr_kazakhstan') {
        base.push({ lat: 41.71, lng: 44.83 }, { lat: 39.96, lng: 49.42 }); // Oleoduto BTC até Baku
      }
      if (routeKey === 'med_titr_kazakhstan') {
        base.push(originHub); // Travessia Cáspio até Aktau
      }
    } else {
      // Mar Negro (Geórgia ou Rússia Novorossiysk) via Dardanelos e Bósforo
      base.push(
        { lat: 36.6, lng: 13.5 },
        { lat: 35.5, lng: 23.0 },
        { lat: 38.6, lng: 25.2 }, // Egeu
        { lat: 40.2, lng: 26.4 }, // Dardanelos
        { lat: 40.75, lng: 28.1 }, // Mármara
        { lat: 41.12, lng: 29.07 }, // Bósforo
        { lat: 42.8, lng: 34.5 }, // Mar Negro
        originHub,
      );
    }
    brToForeign = base;
  } else if (routeKey.startsWith('eu_') || routeKey === 'russia_baltic' || routeKey === 'russia_arctic') {
    const base = [
      ...getBrazilCoastDeparture(brazilPoint, 'north_east'),
      { lat: 12.0, lng: -25.0 },
      { lat: 31.0, lng: -15.5 },
      { lat: 38.2, lng: -10.5 }, // Costa de Portugal
    ];
    if (routeKey === 'eu_portugal' || routeKey === 'eu_spain') {
      base.push(originHub);
    } else if (routeKey === 'russia_arctic') {
      base.push(
        { lat: 44.5, lng: -10.5 },
        { lat: 57.5, lng: -7.5 }, // Oeste da Escócia
        { lat: 66.0, lng: 6.5 }, // Mar da Noruega
        { lat: 71.4, lng: 25.5 }, // Cabo Norte
        originHub,
      );
    } else {
      base.push({ lat: 44.5, lng: -10.0 }, { lat: 49.4, lng: -5.2 }); // Entrada do Canal da Mancha
      if (routeKey === 'eu_uk' || routeKey === 'eu_france') {
        base.push(originHub);
      } else if (routeKey === 'eu_netherlands' || routeKey === 'eu_germany' || routeKey === 'eu_norway') {
        base.push({ lat: 51.3, lng: 1.7 }); // Estreito de Dover
        if (routeKey === 'eu_germany') {
          base.push({ lat: 53.8, lng: 4.5 }); // Mar do Norte (ao largo da Holanda/Frísia)
        }
        if (routeKey === 'eu_norway') {
          base.push({ lat: 56.5, lng: 4.0 });
        }
        base.push(originHub);
      } else if (routeKey === 'russia_baltic') {
        base.push(
          { lat: 51.3, lng: 1.7 },
          { lat: 56.2, lng: 7.0 },
          { lat: 57.8, lng: 10.7 }, // Skagerrak/Kattegat
          { lat: 55.4, lng: 14.8 }, // Báltico
          { lat: 59.6, lng: 23.5 },
          originHub,
        );
      }
    }
    brToForeign = base;
  } else if (routeKey.startsWith('waf_')) {
    const isSouthernWaf = routeKey === 'waf_angola' || routeKey === 'waf_namibia' || routeKey === 'waf_congo';
    if (isSouthernWaf) {
      brToForeign = [
        ...getBrazilCoastDeparture(brazilPoint, 'south_east'),
        { lat: -15.0, lng: -12.0 },
        originHub,
      ];
    } else {
      brToForeign = [
        ...getBrazilCoastDeparture(brazilPoint, 'north_east'),
        { lat: -2.0, lng: -14.0 },
        { lat: 2.5, lng: 0.5 },
        originHub,
      ];
    }
  } else if (routeKey === 'na_usa_gulf' || routeKey === 'na_mexico_gulf') {
    brToForeign = [
      ...getBrazilCoastDeparture(brazilPoint, 'north_west'),
      { lat: 14.0, lng: -58.0 }, // Leste do Caribe
      { lat: 18.0, lng: -76.0 }, // Mar do Caribe
      { lat: 21.8, lng: -85.5 }, // Canal de Yucatán
      { lat: 25.5, lng: -90.5 }, // Golfo do México
      originHub,
    ];
  } else if (routeKey === 'na_canada_east') {
    brToForeign = [
      ...getBrazilCoastDeparture(brazilPoint, 'north_west'),
      { lat: 18.0, lng: -48.0 },
      { lat: 36.0, lng: -54.0 },
      originHub,
    ];
  } else if (routeKey === 'latam_peru_pacific' || routeKey === 'latam_chile_pacific') {
    if (routeKey === 'latam_chile_pacific') {
      // Rota sul via Estreito de Magalhães para Chile (ou Panamá — para petróleo do Sudeste BR, Magalhães é a rota costeira natural)
      brToForeign = [
        ...getBrazilCoastDeparture(brazilPoint, 'south_west'),
        { lat: -42.0, lng: -59.0 },
        { lat: -52.5, lng: -68.2 }, // Entrada Estreito de Magalhães
        { lat: -52.8, lng: -74.5 }, // Saída Pacífico
        { lat: -42.0, lng: -75.5 },
        originHub,
      ];
    } else {
      // Peru via Canal do Panamá
      brToForeign = [
        ...getBrazilCoastDeparture(brazilPoint, 'north_west'),
        { lat: 12.2, lng: -64.0 },
        { lat: 11.5, lng: -75.0 },
        { lat: 9.4, lng: -79.9 },
        { lat: 9.08, lng: -79.68 }, // Canal do Panamá
        { lat: 7.4, lng: -79.9 },
        { lat: -4.5, lng: -82.2 },
        originHub,
      ];
    }
  } else if (
    routeKey === 'latam_guyana' ||
    routeKey === 'latam_suriname' ||
    routeKey === 'latam_trinidad' ||
    routeKey === 'latam_venezuela' ||
    routeKey === 'latam_colombia'
  ) {
    const base = [...getBrazilCoastDeparture(brazilPoint, 'north_west')];
    if (routeKey === 'latam_colombia' || routeKey === 'latam_venezuela') {
      base.push({ lat: 11.5, lng: -61.0 });
    }
    if (routeKey === 'latam_colombia') {
      base.push({ lat: 12.5, lng: -71.5 });
    }
    base.push(originHub);
    brToForeign = base;
  } else if (routeKey === 'latam_uruguay' || routeKey === 'latam_argentina_maritime') {
    brToForeign = [
      ...getBrazilCoastDeparture(brazilPoint, 'south_west'),
      { lat: -35.2, lng: -53.8 },
      originHub,
    ];
  } else {
    // Fallback atlântico seguro
    brToForeign = [brazilPoint, { lat: 5.0, lng: -28.0 }, originHub];
  }

  return direction === 'import' ? [...brToForeign].reverse() : brToForeign;
}
