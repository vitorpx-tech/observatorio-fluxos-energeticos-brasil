import type {
  ApparentSupplySummary,
  ConversionFactorSpec,
  EnergyFamilyId,
  EnergyFamilySpec,
  EnergyProductId,
  EnergyProductSpec,
  FamilyFilterId,
  NcmCatalogEntry,
  ProvenanceStamp,
  ReconciliationSummary,
  TradeFlowRecord,
} from '../types/observatory';

export const NOT_CONFIRMED_LABEL = 'Não confirmado';

export const PROVENANCE_STAMP_META: Record<
  ProvenanceStamp,
  { label: ProvenanceStamp; shortLabel: string; toneClass: string; description: string }
> = {
  'FATO CONFIRMADO': {
    label: 'FATO CONFIRMADO',
    shortLabel: 'Fato confirmado',
    toneClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    description: 'Registro verificado diretamente em fonte primária pública oficial.',
  },
  'ESTIMATIVA DOCUMENTADA': {
    label: 'ESTIMATIVA DOCUMENTADA',
    shortLabel: 'Estimativa documentada',
    toneClass: 'bg-amber-50 text-amber-800 border-amber-200',
    description:
      'Conversão volumétrica, capacidade de referência ou rota esquemática baseada em metodologia e fontes públicas documentadas.',
  },
  'HIPÓTESE A VERIFICAR': {
    label: 'HIPÓTESE A VERIFICAR',
    shortLabel: 'Hipótese a verificar',
    toneClass: 'bg-violet-50 text-violet-800 border-violet-200',
    description:
      'Cenário prospectivo, corredor emergente ou hipótese analítica ainda sem comprovação operacional contínua.',
  },
};

export const BRAND_IDENTITY = {
  fullName: 'Observatório dos Fluxos Energéticos Brasil',
  shortNavName: 'Observatório Energético',
  subtitle: 'Petróleo, Gás Natural e Combustíveis',
  englishName: 'Brazilian Energy Flows Observatory',
  englishSubtitle: 'Crude Oil, Natural Gas & Refined Fuels',
  slug: 'observatorio-fluxos-energeticos-brasil',
  curator: 'Vitor Pereira Xavier — pesquisador independente',
  titrDoiUrl: 'https://doi.org/10.5281/zenodo.18675282',
  atlanticWafStudyDoiUrl: 'https://doi.org/10.5281/zenodo.25509997',
  asiaLngStudyDoiUrl: 'https://doi.org/10.5281/zenodo.25735784',
  asiaLngDatasetDoiUrl: 'https://doi.org/10.5281/zenodo.25735794',
  fuelsStudyDoiUrl: 'https://doi.org/10.5281/zenodo.25216343',
} as const;

export const ECOSYSTEM_DEEP_LINKS = {
  atlanticoHome: 'https://atlantico-offshore.pages.dev/',
  atlanticoStudies: 'https://atlantico-offshore.pages.dev/estudos/',
  atlanticoProposals: 'https://atlantico-offshore.pages.dev/sobre/#propostas',
  malhaHome: 'https://malha-energetica-brasil.pages.dev/',
  malhaMaterials: 'https://malha-energetica-brasil.pages.dev/?aba=materiais',
  orcid: 'https://orcid.org/0009-0005-5810-1845',
  linkedinIntl: 'https://www.linkedin.com/in/vitorpx/',
  linkedinBr: 'https://www.linkedin.com/in/vitorpereiraxavier/',
  zenodoDoi: 'https://doi.org/10.5281/zenodo.18675282',
  zenodoStudy02Doi: 'https://doi.org/10.5281/zenodo.25509997',
  zenodoStudy02Record: 'https://zenodo.org/records/25509997',
  zenodoStudy03Doi: 'https://doi.org/10.5281/zenodo.25735784',
  zenodoStudy03Record: 'https://zenodo.org/records/25735784',
  zenodoStudy03DatasetDoi: 'https://doi.org/10.5281/zenodo.25735794',
  zenodoStudy03DatasetRecord: 'https://zenodo.org/records/25735794',
  zenodoStudy04Doi: 'https://doi.org/10.5281/zenodo.25216343',
  zenodoStudy04Record: 'https://zenodo.org/records/25216343',
} as const;

export const STUDY_02_METADATA = {
  studyCode: 'Estudo 02',
  status: 'published' as const,
  title:
    'Atlântico Sul & África Ocidental — Petróleo Bruto, GNL e Fronteira Namíbia',
  author: 'Vitor Pereira Xavier',
  orcid: '0009-0005-5810-1845',
  publicationDate: '2026-12-21',
  publicationLabel: 'Dez/2026',
  version: 'v1.1',
  license: 'CC BY 4.0',
  doi: '10.5281/zenodo.25509997',
  doiUrl: 'https://doi.org/10.5281/zenodo.25509997',
  recordUrl: 'https://zenodo.org/records/25509997',
  pdfPtUrl:
    'https://zenodo.org/records/25509997/files/Atlantico_Sul_Africa_Ocidental_Petroleo_Bruto_GNL_Fronteira_Namibia_v1.1_pt-BR.pdf?download=1',
  csvUrl:
    'https://zenodo.org/records/25509997/files/serie-mensal-comexstat-brasil-africa-2015-2026.csv?download=1',
  dictionaryUrl:
    'https://zenodo.org/records/25509997/files/dicionario-serie-mensal-comexstat.md?download=1',
  comexExerciseUrl: 'https://comexstat.mdic.gov.br/pt/geral/167369',
  seriesPeriod: 'Jan/2015 – Nov/2026',
  crudeTotalMt: '34,229 Mt',
  crudeOriginsCount: 9,
  lngTotalMt: '4,834 Mt',
  lngOriginsCount: 4,
  exerciseReferenceSample: 'Jan/2015 · 80.170.485 kg · US$ 54.147.881 FOB',
  primarySources: [
    'Comex Stat/MDIC (NCM 2709.00.10 e 2711.11.00)',
    'Registros de agentes e portos',
    'Documentação empresarial pública',
    'Referências de imprensa especializada',
  ],
  citation:
    'XAVIER, Vitor Pereira (ORCID: https://orcid.org/0009-0005-5810-1845). Atlântico Sul & África Ocidental — Petróleo Bruto, GNL e Fronteira Namíbia. Relatório técnico independente, v1.1. Zenodo, 21 dez. 2026. Licença CC BY 4.0. DOI: https://doi.org/10.5281/zenodo.25509997.',
} as const;

export const STUDY_03_METADATA = {
  studyCode: 'Estudo 03',
  status: 'published' as const,
  title:
    'Corredor Asiático (Boa Esperança/Malaca) & Dinâmica Internacional de GNL — Brasil, petróleo bruto, mercados asiáticos e segurança de suprimentos (2026–2035)',
  shortTitle: 'Corredor Asiático & Dinâmica de GNL',
  author: 'Vitor Pereira Xavier',
  orcid: '0009-0005-5810-1845',
  publicationDate: '2026-12-28',
  publicationLabel: 'Dez/2026',
  cutoffDate: '28/12/2026',
  version: 'v1.3',
  license: 'CC BY 4.0',
  doi: '10.5281/zenodo.25735784',
  conceptDoi: '10.5281/zenodo.25735783',
  doiUrl: 'https://doi.org/10.5281/zenodo.25735784',
  recordUrl: 'https://zenodo.org/records/25735784',
  pdfPtUrl:
    'https://zenodo.org/records/25735784/files/Corredor_Asiatico_GNL_Vitor_Pereira_Xavier_PT-BR_v1.3.pdf?download=1',
  pdfEnUrl:
    'https://zenodo.org/records/25735784/files/Corredor_Asiatico_GNL_Vitor_Pereira_Xavier_EN_v1.3_Zenodo.pdf?download=1',
  datasetTitle:
    'Fluxos Energéticos Brasil–Ásia — Petróleo Bruto e GNL (janeiro de 2015 a novembro de 2026)',
  datasetVersion: 'v1.0',
  datasetDoi: '10.5281/zenodo.25735794',
  datasetConceptDoi: '10.5281/zenodo.25735793',
  datasetDoiUrl: 'https://doi.org/10.5281/zenodo.25735794',
  datasetRecordUrl: 'https://zenodo.org/records/25735794',
  datasetZipUrl:
    'https://zenodo.org/records/25735794/files/Fluxos_Brasil_Asia_Vitor_Pereira_Xavier_Dataset_v1.0.zip?download=1',
  seriesPeriod: 'Jan/2015 – Nov/2026',
  recentWindowLabel: 'Jan–Nov/2026 (2026M11)',
  asiaCrudeExportTotalMt: '495,241 Mt',
  asiaCrudeExportTotalSharePct: 59.71,
  asiaCrudeExport2026M11Mt: '66,083 Mt',
  asiaCrudeExport2026M11SharePct: 63.12,
  asiaPartnersMonitoredCount: 27,
  asiaCrudeObservedPartnersCount: 12,
  lngWorldImportTotalMt: '31,983 Mt',
  lngWorldImport2026M11Mt: '1,621 Mt',
  primarySources: [
    'MDIC/SECEX — Comex Stat e Dados Abertos (extrações 28/12/2026)',
    'ONS — Energia Armazenada (EAR) diária por subsistema (até Nov/2026)',
    'MME — Balanço Mensal de Gás Natural (regaseificação e geração até Jun/2025)',
  ],
  citation:
    'XAVIER, Vitor Pereira (ORCID: https://orcid.org/0009-0005-5810-1845). Corredor Asiático (Boa Esperança/Malaca) & Dinâmica Internacional de GNL — Brasil, petróleo bruto, mercados asiáticos e segurança de suprimentos (2026–2035). Relatório técnico independente, v1.3. Zenodo, 28 dez. 2026. Licença CC BY 4.0. DOI: https://doi.org/10.5281/zenodo.25735784.',
  datasetCitation:
    'XAVIER, Vitor Pereira (ORCID: https://orcid.org/0009-0005-5810-1845). Fluxos Energéticos Brasil–Ásia — Petróleo Bruto e GNL (janeiro de 2015 a novembro de 2026). Conjunto de dados, v1.0. Zenodo, 28 dez. 2026. Licença CC BY 4.0. DOI: https://doi.org/10.5281/zenodo.25735794.',
} as const;

export const STUDY_04_METADATA = {
  studyCode: 'Estudo 04',
  status: 'published' as const,
  title:
    'Brasil e os Fluxos Internacionais de Combustíveis: Refino, Diesel, QAV e Segurança de Suprimentos (2026–2035)',
  englishTitle:
    'Brazil and International Fuel Flows: Refining, Diesel, Jet Fuel, and Supply Security (2026–2035)',
  author: 'Vitor Pereira Xavier',
  orcid: '0009-0005-5810-1845',
  publicationDate: '2026-12-14',
  publicationLabel: 'Dez/2026',
  version: 'v1',
  license: 'CC BY 4.0',
  doi: '10.5281/zenodo.25216343',
  doiUrl: 'https://doi.org/10.5281/zenodo.25216343',
  recordUrl: 'https://zenodo.org/records/25216343',
  pdfPtUrl:
    'https://zenodo.org/records/25216343/files/brasil-e-os-fluxos-internacionais-de-combustiveis-relatorio-tecnico-estrategico-vitor-pereira-xavier-2026.pdf?download=1',
  pdfEnUrl:
    'https://zenodo.org/records/25216343/files/brazil-and-international-fuel-flows-technical-strategic-report-vitor-pereira-xavier-2026.pdf?download=1',
  primarySources: ['ANP', 'MME/EPE (PDE 2036)', 'MDIC/Comex Stat', 'Petrobras'],
  citation:
    'XAVIER, Vitor Pereira (ORCID: https://orcid.org/0009-0005-5810-1845). Brasil e os Fluxos Internacionais de Combustíveis: Refino, Diesel, QAV e Segurança de Suprimentos (2026–2035). Relatório técnico-estratégico independente, v1. Zenodo, 14 dez. 2026. Licença CC BY 4.0. DOI: https://doi.org/10.5281/zenodo.25216343.',
} as const;

export const AUTHOR_CONSULTING_PROFILE = {
  heading: 'Sobre o autor e estudos técnicos',
  tagline:
    'Pesquisa independente e análise técnica em inteligência energética, dados públicos, infraestrutura, logística e cadeia de suprimentos.',
  creatorIntro:
    'Criei o Observatório dos Fluxos Energéticos Brasil como projeto independente de pesquisa e interesse público para apoiar estudantes, pesquisadores e profissionais na leitura dos corredores internacionais de petróleo bruto, gás natural e combustíveis — integrando registros oficiais do Comex Stat e da ANP a unidades aduaneiras (URFs), rotas esquemáticas e estudos de suprimento.',
  servicesHeading: 'Atuação técnica e estudos sob demanda',
  servicesBody:
    'Desenvolvo estudos técnicos independentes, análises de dados públicos, mapeamento de infraestrutura, inteligência energética e avaliações de logística portuária, marítima e de cadeia de suprimentos. A atuação restringe-se exclusivamente a pesquisa aplicada e análise técnica baseada em informações públicas — sem intermediação comercial, corretagem, representação corporativa ou garantia de acesso institucional. Os estudos publicados acima, bem como o Atlântico Offshore e a Malha Energética Brasil, apresentam exemplos metodológicos desse trabalho.',
  scopeHeading: 'O que o Observatório mostra',
  scopeCaveat:
    'O recorte de bunker marítimo e a oferta aparente simplificada operam em camadas separadas sem dupla contagem. Rotas marítimas, conversões volumétricas e correlações logísticas são representações analíticas em plano geral, não dados operacionais ou de rastreamento naval em tempo real.',
} as const;

export const EDITORIAL_DISCLAIMER =
  'Plataforma independente de pesquisa e interesse público, baseada exclusivamente em fontes públicas autorizadas. Não representa empresas, órgãos reguladores ou governos. Não oferece dados operacionais em tempo real, intermediação comercial ou recomendações de trading. Rotas estimadas, conversões e hipóteses são identificadas separadamente dos dados observados. Consulte sempre as fontes primárias.';

export const NCM_CATALOG_METADATA = {
  version: '2026.12-gecex948',
  legalAct:
    'Resolução Gecex nº 948/2026 (Tabela NCM vigente; vigência contínua dos 11 códigos desde Res. Gecex nº 272/2021)',
  validatedAt: '2026-12-15',
  sourceName: 'Receita Federal / Portal Único Siscomex (Classif)',
  classifPageUrl:
    'https://www.gov.br/receitafederal/pt-br/assuntos/aduana-e-comercio-exterior/classificacao-fiscal-de-mercadorias/classif',
  sourceUrl: 'https://portalunico.siscomex.gov.br/classif/api/publico/nomenclatura/download/json',
  comexEndpoint: 'https://api-comexstat.mdic.gov.br/general?language=pt',
} as const;

export const ENERGY_FAMILIES: Record<EnergyFamilyId, EnergyFamilySpec> = {
  crude: {
    id: 'crude',
    name: 'Petróleo',
    shortName: 'Petróleo',
    englishName: 'Crude Oil',
    color: '#0369a1',
    description: 'Óleos brutos de petróleo (NCM 2709.00.10), excluindo minerais betuminosos e derivados.',
  },
  natural_gas: {
    id: 'natural_gas',
    name: 'Gás Natural',
    shortName: 'Gás Natural',
    englishName: 'Natural Gas',
    color: '#0f766e',
    description: 'Gás natural liquefeito — GNL (2711.11.00) e gás natural no estado gasoso (2711.21.00).',
  },
  fuels: {
    id: 'fuels',
    name: 'Combustíveis',
    shortName: 'Combustíveis',
    englishName: 'Refined Fuels',
    color: '#b45309',
    description:
      'Óleo diesel, gasolina automotiva, QAV, GLP e óleo combustível; bunker exibido exclusivamente em recorte analítico separado sem dupla contagem.',
  },
};

export const ENERGY_FAMILY_LIST: EnergyFamilySpec[] = [
  ENERGY_FAMILIES.crude,
  ENERGY_FAMILIES.natural_gas,
  ENERGY_FAMILIES.fuels,
];

/**
 * Cadastro fiscal versionado e validado ao vivo na tabela oficial Siscomex Classif
 * (https://portalunico.siscomex.gov.br/classif/api/publico/nomenclatura/download/json)
 * em 2026-12-15 (Resolução Gecex nº 948/2026; vigência dos itens desde 01/04/2022, Res. Gecex nº 272/2021).
 */
export const VERSIONED_NCM_CATALOG: NcmCatalogEntry[] = [
  {
    productId: 'crude_oil',
    familyId: 'crude',
    ncm: '27090010',
    formattedNcm: '2709.00.10',
    officialDescription: 'Óleos brutos de petróleo ou de minerais betuminosos — De petróleo',
    validFrom: '2022-04-01',
    validTo: '9999-12-31',
    historicalStartYear: 1997,
    source: NCM_CATALOG_METADATA.sourceName,
    sourceUrl: NCM_CATALOG_METADATA.classifPageUrl,
    provenanceStamp: 'FATO CONFIRMADO',
    legalAct: NCM_CATALOG_METADATA.legalAct,
    statisticalUnit: 'kg',
    inclusionRule: 'Óleos brutos de petróleo exclusivamente.',
    exclusionRule: 'Exclui 2709.00.90 (outros óleos de minerais betuminosos) e todos os derivados da posição 2710.',
    validatedAt: NCM_CATALOG_METADATA.validatedAt,
    methodologicalGap:
      'O código NCM não discrimina correntes comerciais (KEBCO, Urals, Búzios, Tupi) nem densidade °API específica de cada carregamento.',
  },
  {
    productId: 'lng',
    familyId: 'natural_gas',
    ncm: '27111100',
    formattedNcm: '2711.11.00',
    officialDescription: 'Gás de petróleo e outros hidrocarbonetos gasosos — Liquefeitos — Gás natural',
    validFrom: '2022-04-01',
    validTo: '9999-12-31',
    historicalStartYear: 1997,
    source: NCM_CATALOG_METADATA.sourceName,
    sourceUrl: NCM_CATALOG_METADATA.classifPageUrl,
    provenanceStamp: 'FATO CONFIRMADO',
    legalAct: NCM_CATALOG_METADATA.legalAct,
    statisticalUnit: 'kg',
    inclusionRule: 'Gás natural no estado liquefeito (GNL) movimentado por metaneiros.',
    exclusionRule: 'Exclui gás natural em estado gasoso (2711.21.00) e GLP (2711.12 / 2711.13 / 2711.19).',
    validatedAt: NCM_CATALOG_METADATA.validatedAt,
    methodologicalGap:
      'Volume em m³ equivalentes de gás regaseificado é estimativa por fator de conversão documentado; massa líquida (kg/t) é o dado observado.',
  },
  {
    productId: 'natural_gas',
    familyId: 'natural_gas',
    ncm: '27112100',
    formattedNcm: '2711.21.00',
    officialDescription: 'Gás de petróleo e outros hidrocarbonetos gasosos — No estado gasoso — Gás natural',
    validFrom: '2022-04-01',
    validTo: '9999-12-31',
    historicalStartYear: 1997,
    source: NCM_CATALOG_METADATA.sourceName,
    sourceUrl: NCM_CATALOG_METADATA.classifPageUrl,
    provenanceStamp: 'FATO CONFIRMADO',
    legalAct: NCM_CATALOG_METADATA.legalAct,
    statisticalUnit: 'kg',
    inclusionRule: 'Gás natural no estado gasoso (principalmente por gasoduto transfronteiriço).',
    exclusionRule: 'Exclui GNL (2711.11.00) e outros hidrocarbonetos gasosos (2711.29).',
    validatedAt: NCM_CATALOG_METADATA.validatedAt,
    methodologicalGap:
      'Conversão para m³ depende de composição molar e condições de referência (20 °C, 1 atm); massa (kg/t) permanece como base primária.',
  },
  {
    productId: 'diesel',
    familyId: 'fuels',
    ncm: '27101921',
    formattedNcm: '2710.19.21',
    officialDescription: 'Outros óleos combustíveis — "Gasóleo" (óleo diesel)',
    validFrom: '2022-04-01',
    validTo: '9999-12-31',
    historicalStartYear: 2002,
    source: NCM_CATALOG_METADATA.sourceName,
    sourceUrl: NCM_CATALOG_METADATA.classifPageUrl,
    provenanceStamp: 'FATO CONFIRMADO',
    legalAct: NCM_CATALOG_METADATA.legalAct,
    statisticalUnit: 'm3',
    inclusionRule: 'Óleo diesel / gasóleo classificado em 2710.19.21.',
    exclusionRule:
      'Exclui biodiesel puro (3826.00.00), fuel-oil (2710.19.22) e óleos lubrificantes (2710.19.3x).',
    validatedAt: NCM_CATALOG_METADATA.validatedAt,
    methodologicalGap:
      'NCM não distingue Diesel S10, S500 ou diesel marítimo (MGO). Em auditorias aduaneiras, metricStatistic apresentou desvios de preenchimento (~581 kg/m³); priorizar massa líquida (t) e m³ estimado por densidade física documentada.',
  },
  {
    productId: 'gasoline',
    familyId: 'fuels',
    ncm: '27101259',
    formattedNcm: '2710.12.59',
    officialDescription: 'Óleos leves e preparações — Gasolinas — Outras (exceto de aviação)',
    validFrom: '2022-04-01',
    validTo: '9999-12-31',
    historicalStartYear: 2012,
    source: NCM_CATALOG_METADATA.sourceName,
    sourceUrl: NCM_CATALOG_METADATA.classifPageUrl,
    provenanceStamp: 'FATO CONFIRMADO',
    legalAct: NCM_CATALOG_METADATA.legalAct,
    statisticalUnit: 'm3',
    inclusionRule:
      'Subitem fiscal "Outras" sob Gasolinas (2710.12.5): ponto de partida aduaneiro para gasolinas não aeronáuticas, sem equiparação automática à Gasolina A.',
    exclusionRule:
      'Exclui gasolina de aviação (2710.12.51), naftas petroquímicas (2710.12.41/49) e solventes.',
    validatedAt: NCM_CATALOG_METADATA.validatedAt,
    methodologicalGap:
      'NÃO equiparar automaticamente NCM 2710.12.59 à Gasolina A: a descrição oficial do Classif é "Outras" sob Gasolinas e pode abranger formulações distintas. A identificação de Gasolina A requer cruzamento com registros regulatórios da ANP. Código vigente a partir do SH-2012 (anteriormente 2710.11.59).',
  },
  {
    productId: 'jet_fuel',
    familyId: 'fuels',
    ncm: '27101911',
    formattedNcm: '2710.19.11',
    officialDescription: 'Querosenes — De aviação',
    validFrom: '2022-04-01',
    validTo: '9999-12-31',
    historicalStartYear: 2002,
    source: NCM_CATALOG_METADATA.sourceName,
    sourceUrl: NCM_CATALOG_METADATA.classifPageUrl,
    provenanceStamp: 'FATO CONFIRMADO',
    legalAct: NCM_CATALOG_METADATA.legalAct,
    statisticalUnit: 'm3',
    inclusionRule: 'Querosene de aviação (QAV / Jet A-1).',
    exclusionRule: 'Exclui outros querosenes (2710.19.19) e gasolina de aviação (2710.12.51).',
    validatedAt: NCM_CATALOG_METADATA.validatedAt,
    methodologicalGap:
      'Nas exportações do Comex Stat, a via AÉREA representa majoritariamente abastecimento/provisão de bordo de aeronaves estrangeiras em aeroportos brasileiros, não exportação marítima tradicional.',
  },
  {
    productId: 'lpg',
    familyId: 'fuels',
    ncm: '27111910',
    formattedNcm: '2711.19.10',
    officialDescription: 'Outros hidrocarbonetos liquefeitos — Gás liquefeito de petróleo (GLP)',
    validFrom: '2022-04-01',
    validTo: '9999-12-31',
    historicalStartYear: 1997,
    source: NCM_CATALOG_METADATA.sourceName,
    sourceUrl: NCM_CATALOG_METADATA.classifPageUrl,
    provenanceStamp: 'FATO CONFIRMADO',
    legalAct: NCM_CATALOG_METADATA.legalAct,
    statisticalUnit: 'kg',
    inclusionRule:
      'Código fiscal específico para misturas comerciais declaradas diretamente como GLP (2711.19.10).',
    exclusionRule: 'Exclui 2711.14.00 (olefinas petroquímicas) e 2711.19.90 (outros).',
    validatedAt: NCM_CATALOG_METADATA.validatedAt,
    methodologicalGap:
      'Critério documentado de agrupamento da cesta GLP: 2711.19.10 responde por fração menor isoladamente; no comércio brasileiro, parcelas relevantes de formulação GLP são declaradas em propano (2711.12.10/90) e butanos (2711.13.00), agrupados apenas com discriminação explícita de cada código e sem sobreposição.',
  },
  {
    productId: 'lpg',
    familyId: 'fuels',
    ncm: '27111210',
    formattedNcm: '2711.12.10',
    officialDescription: 'Propano liquefeito — Bruto',
    validFrom: '2022-04-01',
    validTo: '9999-12-31',
    historicalStartYear: 1997,
    source: NCM_CATALOG_METADATA.sourceName,
    sourceUrl: NCM_CATALOG_METADATA.classifPageUrl,
    provenanceStamp: 'FATO CONFIRMADO',
    legalAct: NCM_CATALOG_METADATA.legalAct,
    statisticalUnit: 'kg',
    inclusionRule:
      'Correlato fiscal agrupado à cesta GLP por critério documentado (propano bruto liquefeito, sem sobreposição com 2711.19.10).',
    exclusionRule: 'Exclui propeno/propileno (2711.14.00). Pode conter parcelas industriais/petroquímicas não separáveis na NCM.',
    validatedAt: NCM_CATALOG_METADATA.validatedAt,
    methodologicalGap:
      'Incluído na cesta GLP exclusivamente por critério aduaneiro documentado; validar destinação energética vs. petroquímica via ANP.',
  },
  {
    productId: 'lpg',
    familyId: 'fuels',
    ncm: '27111290',
    formattedNcm: '2711.12.90',
    officialDescription: 'Propano liquefeito — Outros',
    validFrom: '2022-04-01',
    validTo: '9999-12-31',
    historicalStartYear: 1997,
    source: NCM_CATALOG_METADATA.sourceName,
    sourceUrl: NCM_CATALOG_METADATA.classifPageUrl,
    provenanceStamp: 'FATO CONFIRMADO',
    legalAct: NCM_CATALOG_METADATA.legalAct,
    statisticalUnit: 'kg',
    inclusionRule:
      'Correlato fiscal agrupado à cesta GLP por critério documentado (propano liquefeito — principal insumo importado para formulação de GLP no Brasil).',
    exclusionRule: 'Exclui uso petroquímico apenas quando discriminado em bases setoriais externas (ANP).',
    validatedAt: NCM_CATALOG_METADATA.validatedAt,
    methodologicalGap:
      'Agrupado sob a cesta GLP com critério explícito e rastreável por código individual; não confundir com mistura pronta 2711.19.10.',
  },
  {
    productId: 'lpg',
    familyId: 'fuels',
    ncm: '27111300',
    formattedNcm: '2711.13.00',
    officialDescription: 'Butanos liquefeitos',
    validFrom: '2022-04-01',
    validTo: '9999-12-31',
    historicalStartYear: 1997,
    source: NCM_CATALOG_METADATA.sourceName,
    sourceUrl: NCM_CATALOG_METADATA.classifPageUrl,
    provenanceStamp: 'FATO CONFIRMADO',
    legalAct: NCM_CATALOG_METADATA.legalAct,
    statisticalUnit: 'kg',
    inclusionRule:
      'Correlato fiscal agrupado à cesta GLP por critério documentado (butanos liquefeitos empregados na formulação comercial de GLP).',
    exclusionRule: 'Exclui butenos/butadieno (2711.14.00) e butanos no estado gasoso (2711.29.10).',
    validatedAt: NCM_CATALOG_METADATA.validatedAt,
    methodologicalGap:
      'Agrupado sob a cesta GLP mediante critério explícito e audível por NCM; destinação energética vs. petroquímica requer confirmação ANP.',
  },
  {
    productId: 'fuel_oil',
    familyId: 'fuels',
    ncm: '27101922',
    formattedNcm: '2710.19.22',
    officialDescription: 'Outros óleos combustíveis — Fuel-oil',
    validFrom: '2022-04-01',
    validTo: '9999-12-31',
    historicalStartYear: 2002,
    source: NCM_CATALOG_METADATA.sourceName,
    sourceUrl: NCM_CATALOG_METADATA.classifPageUrl,
    provenanceStamp: 'FATO CONFIRMADO',
    legalAct: NCM_CATALOG_METADATA.legalAct,
    statisticalUnit: 'm3',
    inclusionRule: 'Óleos combustíveis pesados (fuel-oil) em 2710.19.22.',
    exclusionRule:
      'Exclui 2710.19.29 (outros óleos combustíveis) e não deve ser somado ao recorte analítico de bunker.',
    validatedAt: NCM_CATALOG_METADATA.validatedAt,
    methodologicalGap:
      'O endpoint geral do Comex Stat agrega exportação comercial e provisão de bordo (bunker) sob 2710.19.22; manter bunker estritamente separado e nunca presumir que todo óleo combustível seja bunker.',
  },
];

/**
 * Fatores de conversão versionados e documentados (NÃO aplicar 7,33 bbl/t universalmente).
 * Massa líquida (kg / t) permanece como base observada primária.
 */
export const CONVERSION_FACTORS: Record<EnergyProductId, ConversionFactorSpec> = {
  crude_oil: {
    productId: 'crude_oil',
    version: 'conv-2026.1',
    estimatedUnit: 'bbl',
    estimatedUnitLabel: 'bbl (est.)',
    factorPerTon: 7.33,
    densityKgPerM3: 858,
    referenceConditions: 'Referência média ~30–33 °API a 15,6 °C (60 °F)',
    source: 'ANP / IEA Oil Information (fator médio ilustrativo; varia por °API)',
    sourceUrl: 'https://www.epe.gov.br/pt/publicacoes-dados-abertos/publicacoes/Balanco-Energetico-Nacional-BEN',
    provenanceStamp: 'ESTIMATIVA DOCUMENTADA',
    isEstimate: true,
    note: 'Estimativa de barris a partir de massa líquida (~858 kg/m³); petróleos pesados (~20 °API) geram ~6,7 bbl/t e leves (~40 °API) ~7,6 bbl/t.',
  },
  lng: {
    productId: 'lng',
    version: 'conv-2026.1',
    estimatedUnit: 'Mm3_gas_eq',
    estimatedUnitLabel: 'Mm³ eq. gás (est.)',
    factorPerTon: 0.00136,
    densityKgPerM3: 450,
    referenceConditions: '1 t GNL ≈ 1.360 m³ gás regaseificado (20 °C, 1 atm)',
    source: 'IGU / EPE — Balanço Energético Nacional (referência padrão GNL)',
    sourceUrl: 'https://www.epe.gov.br/pt/publicacoes-dados-abertos/publicacoes/Balanco-Energetico-Nacional-BEN',
    provenanceStamp: 'ESTIMATIVA DOCUMENTADA',
    isEstimate: true,
    note: 'Conversão estimada de massa de GNL para volume equivalente de gás natural regaseificado.',
  },
  natural_gas: {
    productId: 'natural_gas',
    version: 'conv-2026.1',
    estimatedUnit: 'Mm3_gas_eq',
    estimatedUnitLabel: 'Mm³ gás (est.)',
    factorPerTon: 0.001333,
    densityKgPerM3: 0.75,
    referenceConditions: 'Massa específica típica ~0,75 kg/m³ a 20 °C e 1 atm',
    source: 'ANP / EPE — Fator de referência para gás natural seco',
    sourceUrl: 'https://www.epe.gov.br/pt/publicacoes-dados-abertos/publicacoes/Balanco-Energetico-Nacional-BEN',
    provenanceStamp: 'ESTIMATIVA DOCUMENTADA',
    isEstimate: true,
    note: 'Estimativa sujeita à composição molar do gás; massa líquida registrada (t) é o dado observado.',
  },
  diesel: {
    productId: 'diesel',
    version: 'conv-2026.1',
    estimatedUnit: 'm3',
    estimatedUnitLabel: 'm³ (est.)',
    factorPerTon: 1 / 0.84,
    densityKgPerM3: 840,
    referenceConditions: 'Densidade de referência 840 kg/m³ a 20 °C (faixa ANP 815–865 kg/m³)',
    source: 'ANP — Resolução de especificação do óleo diesel / BEN-EPE',
    sourceUrl: 'https://www.gov.br/anp/pt-br/centrais-de-conteudo/dados-abertos/importacoes-e-exportacoes',
    provenanceStamp: 'ESTIMATIVA DOCUMENTADA',
    isEstimate: true,
    note: 'Volume em m³ estimado por densidade física; exibido separadamente da quantidade estatística aduaneira.',
  },
  gasoline: {
    productId: 'gasoline',
    version: 'conv-2026.1',
    estimatedUnit: 'm3',
    estimatedUnitLabel: 'm³ (est.)',
    factorPerTon: 1 / 0.742,
    densityKgPerM3: 742,
    referenceConditions: 'Densidade de referência 742 kg/m³ a 20 °C (gasolina automotiva)',
    source: 'ANP / BEN-EPE — Fator de densidade de referência',
    sourceUrl: 'https://www.epe.gov.br/pt/publicacoes-dados-abertos/publicacoes/Balanco-Energetico-Nacional-BEN',
    provenanceStamp: 'ESTIMATIVA DOCUMENTADA',
    isEstimate: true,
    note: 'Volume em m³ estimado a partir da massa líquida; NCM 2710.12.59 ("Outras" sob Gasolinas) não é equiparada automaticamente à Gasolina A.',
  },
  jet_fuel: {
    productId: 'jet_fuel',
    version: 'conv-2026.1',
    estimatedUnit: 'm3',
    estimatedUnitLabel: 'm³ (est.)',
    factorPerTon: 1 / 0.799,
    densityKgPerM3: 799,
    referenceConditions: 'Densidade de referência 799 kg/m³ a 20 °C (QAV-1 / Jet A-1)',
    source: 'ANP / BEN-EPE — Faixa 771–836 kg/m³',
    sourceUrl: 'https://www.epe.gov.br/pt/publicacoes-dados-abertos/publicacoes/Balanco-Energetico-Nacional-BEN',
    provenanceStamp: 'ESTIMATIVA DOCUMENTADA',
    isEstimate: true,
    note: 'Volume em m³ estimado por densidade média de QAV-1.',
  },
  lpg: {
    productId: 'lpg',
    version: 'conv-2026.1',
    estimatedUnit: 'none',
    estimatedUnitLabel: 't (base primária)',
    factorPerTon: 0,
    densityKgPerM3: 552,
    referenceConditions: 'Unidade oficial em massa (t); densidade líquida varia com fração propano/butano',
    source: 'ANP / BEN-EPE',
    sourceUrl: 'https://www.epe.gov.br/pt/publicacoes-dados-abertos/publicacoes/Balanco-Energetico-Nacional-BEN',
    provenanceStamp: 'FATO CONFIRMADO',
    isEstimate: false,
    note: 'GLP é reportado exclusivamente em massa (t) sem conversão volumétrica obrigatória.',
  },
  fuel_oil: {
    productId: 'fuel_oil',
    version: 'conv-2026.1',
    estimatedUnit: 'none',
    estimatedUnitLabel: 't (base primária)',
    factorPerTon: 0,
    densityKgPerM3: 956,
    referenceConditions: 'Unidade principal em massa (t); densidade típica ~950–990 kg/m³',
    source: 'ANP / Comex Stat',
    sourceUrl: 'https://comexstat.mdic.gov.br/pt/geral',
    provenanceStamp: 'FATO CONFIRMADO',
    isEstimate: false,
    note: 'Óleo combustível é apresentado em massa (t), preservando quantidade estatística (m³) separadamente.',
  },
  bunker: {
    productId: 'bunker',
    version: 'conv-2026.1',
    estimatedUnit: 'none',
    estimatedUnitLabel: 't (recorte ANP separado)',
    factorPerTon: 0,
    referenceConditions: 'Recorte analítico de uso marítimo — não aditivo ao consolidado geral',
    source: 'ANP (upload de série dedicada de abastecimento/movimentação marítima)',
    sourceUrl: 'https://www.gov.br/anp/pt-br/centrais-de-conteudo/dados-abertos/dados-abertos-movimentacao-de-derivados-de-petroleo',
    provenanceStamp: 'FATO CONFIRMADO',
    isEstimate: false,
    note: 'Categoria de uso marítimo que pode se sobrepor a 2710.19.22 (óleo combustível) e 2710.19.21 (diesel). Jamais somar novamente ao total geral.',
  },
};

export const ENERGY_PRODUCTS: Record<EnergyProductId, EnergyProductSpec> = {
  crude_oil: {
    id: 'crude_oil',
    familyId: 'crude',
    ncm: '27090010',
    ncmCodes: ['27090010'],
    formattedNcm: '2709.00.10',
    name: 'Petróleo Bruto',
    shortName: 'Petróleo Bruto',
    englishName: 'Crude Oil',
    defaultModal: 'maritime',
    primaryUnitLabel: 't (bbl est.)',
    secondaryUnitLabel: 'Mbbl (est.)',
    comexQueryable: true,
    description:
      'Óleos brutos de petróleo (NCM 2709.00.10). Massa líquida observada em t e estimativa em barris por densidade documentada.',
  },
  lng: {
    id: 'lng',
    familyId: 'natural_gas',
    ncm: '27111100',
    ncmCodes: ['27111100'],
    formattedNcm: '2711.11.00',
    name: 'Gás Natural Liquefeito (GNL)',
    shortName: 'GNL',
    englishName: 'Liquefied Natural Gas (LNG)',
    defaultModal: 'maritime',
    primaryUnitLabel: 't (Mm³ eq. est.)',
    secondaryUnitLabel: 'Mm³ eq. gás (est.)',
    comexQueryable: true,
    description:
      'Gás natural liquefeito (NCM 2711.11.00) movimentado por navios metaneiros para terminais de regaseificação.',
  },
  natural_gas: {
    id: 'natural_gas',
    familyId: 'natural_gas',
    ncm: '27112100',
    ncmCodes: ['27112100'],
    formattedNcm: '2711.21.00',
    name: 'Gás Natural Gasoso',
    shortName: 'Gás Gasoso',
    englishName: 'Gaseous Natural Gas',
    defaultModal: 'pipeline',
    primaryUnitLabel: 't (Mm³ est.)',
    secondaryUnitLabel: 'Mm³ (est.)',
    comexQueryable: true,
    description:
      'Gás natural no estado gasoso (NCM 2711.21.00), predominantemente via gasodutos transfronteiriços.',
  },
  diesel: {
    id: 'diesel',
    familyId: 'fuels',
    ncm: '27101921',
    ncmCodes: ['27101921'],
    formattedNcm: '2710.19.21',
    name: 'Óleo Diesel',
    shortName: 'Diesel',
    englishName: 'Diesel Fuel',
    defaultModal: 'maritime',
    primaryUnitLabel: 't (m³ est.)',
    secondaryUnitLabel: 'm³ (est.)',
    comexQueryable: true,
    description: 'Gasóleo / óleo diesel (NCM 2710.19.21). Não distingue S10, S500 ou MGO na NCM.',
    methodologicalWarning:
      'A NCM 2710.19.21 não separa Diesel S10 de S500 nem diesel marítimo. A quantidade estatística aduaneira pode apresentar desvios; massa líquida (t) é a base primária.',
  },
  gasoline: {
    id: 'gasoline',
    familyId: 'fuels',
    ncm: '27101259',
    ncmCodes: ['27101259'],
    formattedNcm: '2710.12.59',
    name: 'Gasolinas — Outras (NCM 2710.12.59; Gasolina A via ANP)',
    shortName: 'Gasolinas (Outras)',
    englishName: 'Other Motor Gasolines (HS 2710.12.59)',
    defaultModal: 'maritime',
    primaryUnitLabel: 't (m³ est.)',
    secondaryUnitLabel: 'm³ (est.)',
    comexQueryable: true,
    description:
      'Subitem fiscal "Outras" sob Gasolinas no Classif (NCM 2710.12.59 — exclui gasolina de aviação 2710.12.51). Não é equiparado automaticamente à Gasolina A, cuja confirmação exige cruzamento com dados ANP.',
    methodologicalWarning:
      'Não equiparar automaticamente NCM 2710.12.59 à Gasolina A: trata-se do código residual de gasolinas não aeronáuticas. Cobertura direta inicia em 2012 (SH-2012).',
  },
  jet_fuel: {
    id: 'jet_fuel',
    familyId: 'fuels',
    ncm: '27101911',
    ncmCodes: ['27101911'],
    formattedNcm: '2710.19.11',
    name: 'Querosene de Aviação (QAV)',
    shortName: 'QAV',
    englishName: 'Jet Fuel (QAV)',
    defaultModal: 'maritime',
    primaryUnitLabel: 't (m³ est.)',
    secondaryUnitLabel: 'm³ (est.)',
    comexQueryable: true,
    description: 'Querosene de aviação (NCM 2710.19.11).',
    methodologicalWarning:
      'Nas exportações do Comex Stat, registros em via AÉREA correspondem majoritariamente a provisão de bordo de aeronaves estrangeiras.',
  },
  lpg: {
    id: 'lpg',
    familyId: 'fuels',
    ncm: '27111910',
    ncmCodes: ['27111910', '27111210', '27111290', '27111300'],
    formattedNcm: '2711.19.10 + Correlatos (Propano/Butanos)',
    name: 'GLP (2711.19.10 + Propano/Butanos documentados)',
    shortName: 'GLP',
    englishName: 'Liquefied Petroleum Gas (LPG)',
    defaultModal: 'maritime',
    primaryUnitLabel: 't',
    comexQueryable: true,
    description:
      'Consolidação por critério aduaneiro documentado e sem duplicação de 2711.19.10 (GLP) com os correlatos 2711.12.10/90 (propano) e 2711.13.00 (butanos), excluindo olefinas (2711.14).',
    methodologicalWarning:
      'Critério explícito de agrupamento GLP: 2711.19.10 é o código específico de GLP; propano (2711.12.10/90) e butanos (2711.13.00) são somados apenas sob critério documentado porque podem incluir parcelas industriais/petroquímicas não separadas na NCM.',
  },
  fuel_oil: {
    id: 'fuel_oil',
    familyId: 'fuels',
    ncm: '27101922',
    ncmCodes: ['27101922'],
    formattedNcm: '2710.19.22',
    name: 'Óleo Combustível',
    shortName: 'Óleo Comb.',
    englishName: 'Fuel Oil',
    defaultModal: 'maritime',
    primaryUnitLabel: 't',
    comexQueryable: true,
    description: 'Óleos combustíveis / Fuel-oil (NCM 2710.19.22).',
    methodologicalWarning:
      'Nas exportações do Comex Stat, 2710.19.22 inclui cargas comerciais e provisão de bordo marítima (bunker). Não presumir que todo óleo combustível seja bunker.',
  },
  bunker: {
    id: 'bunker',
    familyId: 'fuels',
    ncm: 'RECORTE_ANP',
    ncmCodes: [],
    formattedNcm: 'Recorte analítico ANP (sem NCM exclusivo)',
    name: 'Bunker / Combustíveis Marítimos',
    shortName: 'Bunker (Recorte)',
    englishName: 'Marine Bunker (Analytical Slice)',
    defaultModal: 'maritime',
    primaryUnitLabel: 't (não aditivo)',
    nonAdditive: true,
    comexQueryable: false,
    description:
      'Categoria de uso marítimo que pode se sobrepor a óleo combustível (2710.19.22) ou destilados (2710.19.21). Alimentado exclusivamente por upload oficial ANP e nunca somado ao consolidado geral.',
    methodologicalWarning:
      'Recorte analítico separado: o endpoint geral do Comex Stat não separa operações de provisão de bordo. Não somar ao total consolidado para evitar dupla contagem.',
  },
};

export const COMEX_QUERYABLE_PRODUCTS: EnergyProductId[] = [
  'crude_oil',
  'lng',
  'natural_gas',
  'diesel',
  'gasoline',
  'jet_fuel',
  'lpg',
  'fuel_oil',
];

export const ALL_PRODUCT_IDS: EnergyProductId[] = [...COMEX_QUERYABLE_PRODUCTS, 'bunker'];

export function getProductsByFamily(family: FamilyFilterId): EnergyProductSpec[] {
  if (family === 'all') {
    return ALL_PRODUCT_IDS.map((id) => ENERGY_PRODUCTS[id]);
  }
  return ALL_PRODUCT_IDS.map((id) => ENERGY_PRODUCTS[id]).filter((p) => p.familyId === family);
}

export function resolveQueryableProducts(
  family: FamilyFilterId,
  selectedProducts?: EnergyProductId[],
): EnergyProductId[] {
  const familyPool =
    family === 'all'
      ? COMEX_QUERYABLE_PRODUCTS
      : COMEX_QUERYABLE_PRODUCTS.filter((id) => ENERGY_PRODUCTS[id].familyId === family);

  if (!selectedProducts || selectedProducts.length === 0) {
    return familyPool;
  }
  const uniqueValid = Array.from(
    new Set(
      selectedProducts.filter(
        (id) => ENERGY_PRODUCTS[id]?.comexQueryable && familyPool.includes(id),
      ),
    ),
  );
  return uniqueValid.length > 0 ? uniqueValid : familyPool;
}

export function getProductByNcm(rawNcm: string): EnergyProductId | undefined {
  const clean = String(rawNcm || '').replace(/\D/g, '');
  if (!clean) return undefined;
  const entry = VERSIONED_NCM_CATALOG.find((item) => item.ncm === clean);
  return entry?.productId;
}

export function getCatalogEntryByNcm(rawNcm: string): NcmCatalogEntry | undefined {
  const clean = String(rawNcm || '').replace(/\D/g, '');
  return VERSIONED_NCM_CATALOG.find((item) => item.ncm === clean);
}

export function computeEstimatedVolumes(
  productId: EnergyProductId,
  netKg: number,
  explicitVolumeBbl?: number,
): {
  volumeBbl: number;
  volumeGasMm3: number;
  volumeM3Estimated: number;
  conversionNote: string;
} {
  const metricTons = Math.max(0, netKg) / 1000;
  const factor = CONVERSION_FACTORS[productId];

  if (productId === 'crude_oil') {
    const bbl =
      explicitVolumeBbl && explicitVolumeBbl > 0
        ? explicitVolumeBbl
        : metricTons * factor.factorPerTon;
    return {
      volumeBbl: Math.round(bbl),
      volumeGasMm3: 0,
      volumeM3Estimated: Number((metricTons / ((factor.densityKgPerM3 || 858) / 1000)).toFixed(2)),
      conversionNote:
        explicitVolumeBbl && explicitVolumeBbl > 0
          ? 'Volume em barris informado pela fonte de upload.'
          : `${factor.note} (${factor.version}).`,
    };
  }

  if (productId === 'lng' || productId === 'natural_gas') {
    return {
      volumeBbl: 0,
      volumeGasMm3: Number((metricTons * factor.factorPerTon).toFixed(3)),
      volumeM3Estimated: 0,
      conversionNote: `${factor.note} (${factor.version}).`,
    };
  }

  if (factor.estimatedUnit === 'm3' && factor.factorPerTon > 0) {
    return {
      volumeBbl: 0,
      volumeGasMm3: 0,
      volumeM3Estimated: Number((metricTons * factor.factorPerTon).toFixed(2)),
      conversionNote: `${factor.note} (${factor.version}).`,
    };
  }

  return {
    volumeBbl: 0,
    volumeGasMm3: 0,
    volumeM3Estimated: 0,
    conversionNote: `${factor.note} (${factor.version}).`,
  };
}

/**
 * Valor unitário implícito ponderado: FOB total / quantidade total válida (nunca média simples de razões).
 */
export function computeWeightedUnitValue(totalFobUsd: number, totalValidQuantity: number): number {
  if (!Number.isFinite(totalFobUsd) || !Number.isFinite(totalValidQuantity) || totalValidQuantity <= 0) {
    return 0;
  }
  return Number((totalFobUsd / totalValidQuantity).toFixed(2));
}

/**
 * Oferta aparente simplificada = Produção + Importações − Exportações.
 * Explicita exclusão de estoques, perdas, transferências e demais ajustes.
 */
export function computeApparentSupply(params: {
  productId: EnergyProductId;
  periodLabel: string;
  productionTons: number;
  importsTons: number;
  exportsTons: number;
}): ApparentSupplySummary {
  const productionTons = Math.max(0, params.productionTons);
  const importsTons = Math.max(0, params.importsTons);
  const exportsTons = Math.max(0, params.exportsTons);
  const apparentSupplyTons = Number((productionTons + importsTons - exportsTons).toFixed(2));
  const importShareOfApparentPct =
    apparentSupplyTons > 0 ? Number(((importsTons / apparentSupplyTons) * 100).toFixed(1)) : null;

  return {
    productId: params.productId,
    periodLabel: params.periodLabel,
    productionTons: Number(productionTons.toFixed(2)),
    importsTons: Number(importsTons.toFixed(2)),
    exportsTons: Number(exportsTons.toFixed(2)),
    apparentSupplyTons,
    importShareOfApparentPct,
    methodologyNote:
      'Oferta aparente simplificada = Produção ANP + Importações Comex Stat − Exportações Comex Stat (em toneladas). Exclui variações de estoque, perdas operacionais, transferências internas e ajustes; não representa consumo efetivo nem garantia de abastecimento.',
  };
}

/**
 * Reconciliação entre Comex Stat (série comercial primária) e planilhas ANP/ANTAQ (validação/enriquecimento)
 * garantindo que os volumes nunca sejam somados em duplicidade.
 */
export function reconcileCommercialAndEnrichment(
  comexRows: TradeFlowRecord[],
  uploadedRows: TradeFlowRecord[],
): ReconciliationSummary | null {
  const validComex = comexRows.filter((r) => !r.nonAdditive);
  const validUpload = uploadedRows.filter((r) => !r.nonAdditive);
  if (!validComex.length || !validUpload.length) return null;

  const comexTons = validComex.reduce((acc, r) => acc + r.netKg / 1000, 0);
  const uploadedTons = validUpload.reduce((acc, r) => acc + r.netKg / 1000, 0);
  const deltaTons = uploadedTons - comexTons;
  const deltaPct = comexTons > 0 ? Number(((deltaTons / comexTons) * 100).toFixed(2)) : null;

  const comexCountries = new Set(validComex.map((r) => r.country.toLowerCase().trim()));
  const matchedCountries = new Set(
    validUpload
      .map((r) => r.country.toLowerCase().trim())
      .filter((c) => comexCountries.has(c)),
  ).size;

  const enrichmentSource = validUpload[0]?.sourceName || 'Planilha ANP/ANTAQ carregada';

  return {
    primarySource: 'Comex Stat / MDIC (série comercial primária)',
    enrichmentSource,
    overlapWarning:
      'Proteção ativa contra dupla contagem: os volumes da planilha importada são exibidos para reconciliação e enriquecimento nominal (ex.: importadoras ANP) e NÃO são somados sobre os totais do Comex Stat.',
    comexTons: Number(comexTons.toFixed(1)),
    uploadedTons: Number(uploadedTons.toFixed(1)),
    deltaTons: Number(deltaTons.toFixed(1)),
    deltaPct,
    matchedCountries,
    doubleCountPrevented: true,
  };
}

export function getCoverageWarningsForSelection(
  selectedProducts: EnergyProductId[],
  fromPeriod: string,
  mode: 'import' | 'export' | 'comparative',
): string[] {
  const warnings: string[] = [];
  const startYear = Number(String(fromPeriod || '2025').slice(0, 4)) || 2025;

  if (selectedProducts.includes('gasoline') && startYear < 2012) {
    warnings.push(
      'Cobertura histórica parcial em Gasolina (2710.12.59): código criado na revisão SH-2012; anos anteriores a 2012 utilizavam 2710.11.59 e não são consolidados automaticamente como série completa.',
    );
  }
  if (selectedProducts.includes('diesel')) {
    warnings.push(
      'Óleo Diesel (2710.19.21): o código NCM não distingue S10, S500 ou MGO. Massa líquida (t) é a métrica primária devido a heterogeneidades conhecidas na quantidade estatística aduaneira.',
    );
  }
  if (selectedProducts.includes('jet_fuel') && (mode === 'export' || mode === 'comparative')) {
    warnings.push(
      'QAV (2710.19.11) em Exportação: registros na via AÉREA refletem predominantemente provisão de bordo (abastecimento de aeronaves estrangeiras), distinta de exportação marítima.',
    );
  }
  if (selectedProducts.includes('fuel_oil') && (mode === 'export' || mode === 'comparative')) {
    warnings.push(
      'Óleo Combustível (2710.19.22): o endpoint geral do Comex Stat agrega cargas comerciais e provisão de bordo marítima (bunker). Não presumir que todo óleo combustível seja bunker.',
    );
  }
  return warnings;
}
