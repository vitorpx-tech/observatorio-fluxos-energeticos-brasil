import type {
  CorridorModalType,
  EnergyProductId,
  EvidenceLevel,
  GeoPoint,
  ProvenanceStamp,
  ThreeAxisEvidence,
} from '../types/observatory';
import {
  findCountryCorridor,
  getProvenanceStampForEvidence,
  UNAVAILABLE_LABEL,
} from './globalCorridors';
import { ENERGY_PRODUCTS, NOT_CONFIRMED_LABEL } from './ncmCatalog';

export { NOT_CONFIRMED_LABEL };

export interface PublicSourceCatalogItem {
  id: string;
  name: string;
  dimension:
    | 'Comércio Exterior & NCM'
    | 'ANP (Regulação & Fluxos)'
    | 'Logística & Energia'
    | 'Referências Internacionais';
  availability: string;
  integrationMode: 'API ao vivo no app' | 'Upload CSV/XLSX no app' | 'Consulta externa oficial';
  evidenceLevel: EvidenceLevel;
  provenanceStamp?: ProvenanceStamp;
  referenceDate: string;
  reuseCondition: string;
  url: string;
  description: string;
}

const RAW_PUBLIC_DATA_SOURCES: PublicSourceCatalogItem[] = [
  {
    id: 'comex_stat',
    name: 'Comex Stat — Dados Gerais (MDIC / Siscomex)',
    dimension: 'Comércio Exterior & NCM',
    availability:
      'Série comercial primária por NCM (petróleo, gás natural e combustíveis), mês/ano, país, via, URF, massa líquida (kg), quantidade estatística e FOB (US$)',
    integrationMode: 'API ao vivo no app',
    evidenceLevel: 'confirmed_trade',
    referenceDate: 'Atualização mensal MDIC (até 2026)',
    reuseCondition: 'Dados públicos governamentais brasileiros (atribuição obrigatória ao MDIC/Comex Stat).',
    url: 'https://comexstat.mdic.gov.br/pt/geral',
    description:
      'Fonte comercial primária consultada pelo servidor para os códigos NCM validados. Não identifica empresas importadoras nem terminal físico estrangeiro.',
  },
  {
    id: 'mdic_faq_bases',
    name: 'MDIC — Bases Brutas, Tabelas Auxiliares e FAQ Comex Stat',
    dimension: 'Comércio Exterior & NCM',
    availability: 'Séries históricas completas e tabelas auxiliares oficiais (NCM, URF, País, Via)',
    integrationMode: 'Upload CSV/XLSX no app',
    evidenceLevel: 'historical_trade',
    referenceDate: 'Série histórica MDIC (1997–2026)',
    reuseCondition: 'Dados abertos federais (Decreto nº 8.777/2016); citar MDIC/SECEX.',
    url: 'https://www.gov.br/mdic/pt-br/assuntos/comercio-exterior/estatisticas/base-de-dados-bruta',
    description:
      'Base bruta para processamento local, verificação cruzada de longas séries históricas e reconciliação metodológica.',
  },
  {
    id: 'receita_classif',
    name: 'Receita Federal — Sistema Classif & Tabela NCM Oficial (JSON)',
    dimension: 'Comércio Exterior & NCM',
    availability: 'Tabela NCM vigente (Resolução Gecex nº 948/2026), notas explicativas e vigências',
    integrationMode: 'Consulta externa oficial',
    evidenceLevel: 'confirmed_trade',
    referenceDate: 'Validado em 15/12/2026',
    reuseCondition: 'Norma pública oficial da Receita Federal / Portal Único Siscomex.',
    url: 'https://www.gov.br/receitafederal/pt-br/assuntos/aduana-e-comercio-exterior/classificacao-fiscal-de-mercadorias/classif',
    description:
      'Referência legal usada para validar cada código NCM de petróleo, gás natural e combustíveis derivados sem utilizar capítulos inteiros.',
  },
  {
    id: 'mdic_rastreador_ncm',
    name: 'MDIC — Rastreador Histórico de NCM',
    dimension: 'Comércio Exterior & NCM',
    availability: 'Correspondência histórica entre revisões SH/NCM (ex.: SH-2012, SH-2017, SH-2022)',
    integrationMode: 'Consulta externa oficial',
    evidenceLevel: 'historical_trade',
    referenceDate: 'Atualização contínua MDIC',
    reuseCondition: 'Ferramenta pública oficial do MDIC; atribuir fonte.',
    url: 'https://rastreador-ncm.dth.mdic.gov.br/',
    description:
      'Permite auditar alterações de vigência fiscal (como a criação de 2710.12.59 em 2012) antes de publicar totais de longo prazo.',
  },
  {
    id: 'anp_desembaracos',
    name: 'ANP — Relatório de Desembaraços de Importações',
    dimension: 'ANP (Regulação & Fluxos)',
    availability:
      'Importadores publicados nominalmente, NCM, país de origem, unidade de despacho e massa (petróleo, gás e derivados)',
    integrationMode: 'Upload CSV/XLSX no app',
    evidenceLevel: 'confirmed_trade',
    referenceDate: 'Séries ANP 2020–2026',
    reuseCondition:
      'Dados abertos ANP. Não atribuir registros agregados a empresa única sem vínculo documental nem presumir exportadores.',
    url: 'https://www.gov.br/anp/pt-br/assuntos/importacoes-e-exportacoes/relatorio-de-desembaracos-de-importacoes-de-petroleo-gas-derivados-e-biocombustiveis',
    description:
      'Fonte de enriquecimento nominal e reconciliação frente ao Comex Stat; nunca somada sobre os volumes do Comex Stat.',
  },
  {
    id: 'anp_imp_exp',
    name: 'ANP — Dados Abertos de Importações e Exportações',
    dimension: 'ANP (Regulação & Fluxos)',
    availability: 'Séries regulatórias mensais de importação e exportação de petróleo, gás e derivados',
    integrationMode: 'Upload CSV/XLSX no app',
    evidenceLevel: 'historical_trade',
    referenceDate: 'Dados Abertos ANP (2025–2026)',
    reuseCondition: 'Dados abertos ANP (citar agência e data de extração).',
    url: 'https://www.gov.br/anp/pt-br/centrais-de-conteudo/dados-abertos/importacoes-e-exportacoes',
    description:
      'Base regulatória para validação cruzada de volumes e diferenciação comercial de derivados (ex.: gasolina A, S10/S500).',
  },
  {
    id: 'anp_processamento',
    name: 'ANP — Processamento de Petróleo e Produção de Derivados',
    dimension: 'ANP (Regulação & Fluxos)',
    availability: 'Produção nacional por derivado (diesel, gasolina, QAV, GLP, óleo combustível) e carga processada',
    integrationMode: 'Upload CSV/XLSX no app',
    evidenceLevel: 'confirmed_trade',
    referenceDate: 'Séries mensais ANP (2025–2026)',
    reuseCondition: 'Dados abertos ANP; usar apenas para contexto industrial e oferta aparente simplificada.',
    url: 'https://www.gov.br/anp/pt-br/centrais-de-conteudo/dados-abertos/processamento-de-petroleo-e-producao-de-derivados',
    description:
      'Alimenta o módulo contextual de oferta aparente simplificada (Produção + Importações − Exportações) quando carregada pelo usuário.',
  },
  {
    id: 'anp_movimentacao_vendas',
    name: 'ANP — Movimentação, Vendas de Derivados e Painel de Logística',
    dimension: 'ANP (Regulação & Fluxos)',
    availability: 'Movimentação de derivados, recorte de abastecimento marítimo (bunker) e vendas nacionais',
    integrationMode: 'Upload CSV/XLSX no app',
    evidenceLevel: 'confirmed_trade',
    referenceDate: 'Dados Abertos ANP (2025–2026)',
    reuseCondition:
      'Dados abertos ANP. Recorte de bunker exibido separadamente sem somar ao total geral.',
    url: 'https://www.gov.br/anp/pt-br/centrais-de-conteudo/dados-abertos/dados-abertos-movimentacao-de-derivados-de-petroleo',
    description:
      'Fonte recomendada para carregar o recorte analítico separado de bunker / combustíveis marítimos e contextualizar vendas nacionais.',
  },
  {
    id: 'anp_anuario_2026',
    name: 'ANP — Anuário Estatístico 2026 (Dados Abertos 2016–2025)',
    dimension: 'ANP (Regulação & Fluxos)',
    availability: 'Consolidação anual auditável 2016–2025 (não substitui a série mensal)',
    integrationMode: 'Consulta externa oficial',
    evidenceLevel: 'historical_trade',
    referenceDate: 'Anuário 2026 (base 2016–2025)',
    reuseCondition: 'Publicação oficial ANP; referência anual complementar.',
    url: 'https://www.gov.br/anp/pt-br/centrais-de-conteudo/dados-abertos/anuario/anuario-estatistico-2026-dados-abertos',
    description:
      'Consolidação anual histórica da indústria brasileira de petróleo, gás natural e derivados.',
  },
  {
    id: 'antaq',
    name: 'ANTAQ — Dados Abertos e Estatísticos Aquaviários',
    dimension: 'Logística & Energia',
    availability: 'Atracações de longo curso, portos, TUPs e movimentação aquaviária de granéis líquidos e gasosos',
    integrationMode: 'Upload CSV/XLSX no app',
    evidenceLevel: 'confirmed_trade',
    referenceDate: 'Estatístico Aquaviário ANTAQ (2025–2026)',
    reuseCondition: 'Dados abertos ANTAQ; não somar fluxos portuários sobre estatísticas aduaneiras do Comex Stat.',
    url: 'https://www.gov.br/antaq/pt-br/acesso-a-informacao/dados-abertos',
    description:
      'Base logística para validar movimentação física por porto/TUP sem confundir URF aduaneira com terminal físico.',
  },
  {
    id: 'epe_ben_webmap',
    name: 'EPE — Balanço Energético Nacional (BEN) e Webmap EPE',
    dimension: 'Logística & Energia',
    availability: 'Oferta, transformação, fatores de densidade/equivalência e contexto geográfico energético',
    integrationMode: 'Consulta externa oficial',
    evidenceLevel: 'historical_trade',
    referenceDate: 'BEN / Webmap EPE (2025–2026)',
    reuseCondition: 'Publicação oficial EPE; atribuir edição e ano-base.',
    url: 'https://www.epe.gov.br/pt/publicacoes-dados-abertos/publicacoes/Balanco-Energetico-Nacional-BEN',
    description:
      'Referência nacional para fatores de densidade física e contextualização estrutural de petróleo, gás e combustíveis.',
  },
  {
    id: 'un_comtrade',
    name: 'UN Comtrade (Nações Unidas) & Política de Uso',
    dimension: 'Referências Internacionais',
    availability: 'Espelhamento internacional por códigos SH (2709, 2710, 2711)',
    integrationMode: 'Consulta externa oficial',
    evidenceLevel: 'historical_trade',
    referenceDate: 'Séries UN Comtrade (2025)',
    reuseCondition:
      'Sujeito à UN Comtrade Data Use Policy — não redistribuir bases brutas sem permissão; utilizar consulta direta por link.',
    url: 'https://comtrade.un.org/en/',
    description:
      'Permite comparação internacional por Sistema Harmonizado respeitando diferenças de valoração FOB/CIF e metodologia.',
  },
  {
    id: 'eia_chokepoints',
    name: 'EIA — World Oil Transit Chokepoints & Estatísticas Internacionais',
    dimension: 'Referências Internacionais',
    availability: 'Caracterização dos 9 pontos estratégicos de passagem marítima e contexto global de energia',
    integrationMode: 'Consulta externa oficial',
    evidenceLevel: 'estimated_route',
    referenceDate: 'Relatórios públicos EIA (2025–2026)',
    reuseCondition: 'Domínio público governamental EUA (U.S. EIA); atribuir relatório e data.',
    url: 'https://www.eia.gov/international/analysis/special-topics/World_Oil_Transit_Chokepoints',
    description:
      'Referência documental para os 9 chokepoints marítimos; não implica comprovação de passagem individual por carga brasileira.',
  },
  {
    id: 'port_operator_disclosures',
    name: 'Comunicados Públicos de Autoridades Portuárias, Operadores e Instituições',
    dimension: 'Referências Internacionais',
    availability: 'Notas técnicas oficiais de portos, operadores de gasodutos/GNL e instituições públicas',
    integrationMode: 'Consulta externa oficial',
    evidenceLevel: 'prospective_corridor',
    referenceDate: 'Publicações institucionais (2025–2026)',
    reuseCondition: 'Citar documento específico e data; não inferir volumes comerciais ativos.',
    url: 'https://www.gov.br/anp/pt-br/centrais-de-conteudo/paineis-dinamicos-da-anp/paineis-dinamicos-do-abastecimento/painel-dinamico-da-logistica-do-abastecimento-nacional-de-combustiveis',
    description:
      'Validação complementar de infraestrutura e cenários prospectivos sem depender de APIs pagas (Kpler, Vortexa ou MarineTraffic).',
  },
];

export const PUBLIC_DATA_SOURCES: PublicSourceCatalogItem[] = RAW_PUBLIC_DATA_SOURCES.map((src) => ({
  ...src,
  provenanceStamp:
    src.provenanceStamp ||
    (src.evidenceLevel === 'historical_trade'
      ? 'FATO CONFIRMADO'
      : getProvenanceStampForEvidence(src.evidenceLevel)),
}));

export interface TraceabilityQuestion {
  question: string;
  possibility: 'Sim' | 'Sim, por dados agregados' | 'Cruzamento de fontes' | 'Indisponível no NCM isolado';
  primarySource: string;
  methodNote: string;
}

export const TRACEABILITY_MATRIX: TraceabilityQuestion[] = [
  {
    question: 'Qual país originou ou recebeu petróleo, gás ou combustíveis?',
    possibility: 'Sim',
    primarySource: 'Comex Stat (NCMs validados no Classif) + ANP',
    methodNote:
      'País comercial declarado na aduana (origem na importação; destino na exportação). Não confundir com porto físico de embarque nem consumidor final.',
  },
  {
    question: 'Qual empresa brasileira realizou a importação?',
    possibility: 'Cruzamento de fontes',
    primarySource: 'ANP — Relatório de Desembaraços (upload)',
    methodNote:
      'Disponível somente quando publicada pela ANP e carregada pelo usuário. No Comex Stat permanece explicitamente indisponível; exportadores não são presumidos.',
  },
  {
    question: 'Qual a massa líquida e o volume estimado?',
    possibility: 'Sim',
    primarySource: 'Comex Stat (kg líquido e qtd. estatística) + fatores ANP/EPE',
    methodNote:
      'Massa (t) é o valor observado primário. Conversões para bbl ou m³ usam densidades documentadas por produto e são exibidas como estimativas.',
  },
  {
    question: 'Qual o valor unitário implícito FOB?',
    possibility: 'Sim, por dados agregados',
    primarySource: 'Comex Stat (FOB total / quantidade total válida)',
    methodNote:
      'Calculado apenas para produto homogêneo (nunca para cestas mistas). Não inclui frete, seguro nem representa margem de refino.',
  },
  {
    question: 'Por qual URF aduaneira ocorreu o despacho?',
    possibility: 'Sim',
    primarySource: 'Unidade da Receita Federal (URF) + Via aduaneira',
    methodNote:
      'A URF identifica a jurisdição aduaneira de despacho — NÃO equivale automaticamente ao terminal físico de atracação nem comprova a refinaria receptora.',
  },
  {
    question: 'Qual o trajeto marítimo efetivo ou estreito atravessado?',
    possibility: 'Indisponível no NCM isolado',
    primarySource: 'Requer evidência logística independente (ANTAQ / registros marítimos)',
    methodNote:
      'A camada padrão exibe a relação comercial; rotas marítimas esquemáticas são desligadas por padrão e nunca atribuem passagem efetiva por estreitos sem prova.',
  },
  {
    question: 'Qual refinaria, grau comercial (KEBCO/Urals/S10/Gasolina A) ou destino industrial?',
    possibility: 'Indisponível no NCM isolado',
    primarySource: 'ANP (Processamento/Qualidade) + estudos documentais específicos',
    methodNote:
      'O aplicativo não preenche automaticamente KEBCO, Urals, RNEST, S10 ou Gasolina A. Evidência industrial permanece indisponível até fonte específica.',
  },
];

export interface UrfMapping {
  keywords: string[];
  jurisdictionLabel: string;
  modalHint?: CorridorModalType;
  position: GeoPoint;
}

/**
 * Coordenadas geográficas de referência para URFs aduaneiras brasileiras.
 * Regra rigorosa: mapeia APENAS a região/jurisdição geográfica da URF — NUNCA atribui
 * automaticamente uma refinaria específica ou terminal físico não comprovado.
 */
export const BRAZIL_URF_MAPPINGS: UrfMapping[] = [
  {
    keywords: ['corumba', 'corumbá', 'ponta pora', 'mato grosso do sul'],
    jurisdictionLabel: 'URF Corumbá / Fronteira MS',
    modalHint: 'pipeline',
    position: { lat: -19.01, lng: -57.65 },
  },
  {
    keywords: ['uruguaiana', 'santana do livramento'],
    jurisdictionLabel: 'URF Uruguaiana / Fronteira RS',
    modalHint: 'pipeline',
    position: { lat: -29.76, lng: -57.09 },
  },
  {
    keywords: ['suape', 'recife', 'ipojuca', 'pernambuco'],
    jurisdictionLabel: 'URF Recife / Área Portuária de Suape (PE)',
    position: { lat: -8.39, lng: -35.03 },
  },
  {
    keywords: ['pecem', 'pecém', 'fortaleza', 'ceara', 'ceará'],
    jurisdictionLabel: 'URF Fortaleza / Área Portuária do Pecém (CE)',
    position: { lat: -3.54, lng: -38.81 },
  },
  {
    keywords: ['aracaju', 'sergipe', 'barra dos coqueiros'],
    jurisdictionLabel: 'URF Aracaju (SE)',
    position: { lat: -10.92, lng: -37.03 },
  },
  {
    keywords: ['sao sebastiao', 'são sebastião', 'tebar', 'campinas', 'paulinia', 'paulínia'],
    jurisdictionLabel: 'URF São Sebastião / Litoral Norte SP',
    position: { lat: -23.81, lng: -45.4 },
  },
  {
    keywords: ['santos', 'cubatao', 'cubatão', 'guaruja', 'guarujá'],
    jurisdictionLabel: 'URF Porto de Santos (SP)',
    position: { lat: -23.95, lng: -46.33 },
  },
  {
    keywords: ['angra', 'tebig', 'itaguai', 'itaguaí', 'rio de janeiro', 'duque de caxias', 'niteroi', 'guanabara', 'galeao', 'galeão'],
    jurisdictionLabel: 'URF Rio de Janeiro / Itaguaí / Angra (RJ)',
    position: { lat: -22.71, lng: -43.27 },
  },
  {
    keywords: ['vitoria', 'vitória', 'tubarao', 'tubarão', 'macae', 'macaé', 'acu', 'açu', 'campos dos goytacazes', 'sao joao da barra'],
    jurisdictionLabel: 'URF Vitória / Macaé / Norte Fluminense (ES/RJ)',
    position: { lat: -21.82, lng: -41.01 },
  },
  {
    keywords: ['itaqui', 'sao luis', 'são luís', 'vila do conde', 'barcarena', 'belem', 'belém'],
    jurisdictionLabel: 'URF São Luís / Belém / Arco Norte (MA/PA)',
    position: { lat: -2.57, lng: -44.37 },
  },
  {
    keywords: ['sao francisco do sul', 'são francisco', 'itajai', 'itajaí', 'joinville', 'paranagua', 'paranaguá', 'curitiba', 'araucaria'],
    jurisdictionLabel: 'URF Paranaguá / São Francisco do Sul (PR/SC)',
    position: { lat: -25.5, lng: -48.51 },
  },
  {
    keywords: ['salvador', 'madre de deus', 'aratu', 'bahia', 'camacari', 'camaçari'],
    jurisdictionLabel: 'URF Salvador / Baía de Todos-os-Santos (BA)',
    position: { lat: -12.74, lng: -38.62 },
  },
  {
    keywords: ['tramandai', 'tramandaí', 'rio grande', 'canoas', 'porto alegre'],
    jurisdictionLabel: 'URF Rio Grande / Porto Alegre (RS)',
    position: { lat: -29.98, lng: -50.13 },
  },
  {
    keywords: ['manaus', 'amazonas'],
    jurisdictionLabel: 'URF Manaus (AM)',
    position: { lat: -3.13, lng: -60.02 },
  },
  {
    keywords: ['guarulhos', 'viracopos', 'confins', 'brasilia', 'brasília'],
    jurisdictionLabel: 'URF Aeroportuária Internacional (BR)',
    position: { lat: -23.43, lng: -46.47 },
  },
];

export function normalizeLookup(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function mapUrfToLogistics(
  urf: string,
  _productId: EnergyProductId = 'crude_oil',
): {
  terminal: string;
  refinery: string;
  position: GeoPoint | undefined;
  modalHint?: CorridorModalType;
  urfMatched: boolean;
} {
  const norm = normalizeLookup(urf || '');
  for (const item of BRAZIL_URF_MAPPINGS) {
    if (item.keywords.some((kw) => norm.includes(normalizeLookup(kw)))) {
      return {
        // Nunca confundir URF com terminal físico ou atribuir refinaria automaticamente!
        terminal: item.jurisdictionLabel,
        refinery: UNAVAILABLE_LABEL,
        position: item.position,
        modalHint: item.modalHint,
        urfMatched: true,
      };
    }
  }
  // Integridade metodológica: jamais atribuir coordenadas genéricas de Rio de Janeiro ou Corumbá
  // quando a unidade aduaneira ou instalação não tiver localização comprovada no cadastro.
  return {
    terminal: urf
      ? `URF: ${urf} (associação geográfica indeterminada)`
      : 'URF não informada (associação geográfica indeterminada)',
    refinery: UNAVAILABLE_LABEL,
    position: undefined,
    urfMatched: false,
  };
}

export function lookupCountryPosition(country: string): GeoPoint | undefined {
  const match = findCountryCorridor(country);
  if (match) return match.hubPosition;
  return undefined;
}

/**
 * Constrói os 3 eixos independentes de evidência (Comercial, Logística e Industrial)
 * sem jamais preencher automaticamente KEBCO, Urals, RNEST ou grau comercial como fato.
 */
export function buildThreeAxisEvidence(params: {
  source: 'comex_api' | 'anp_desembaracos' | 'comex_csv' | 'anp_refino' | 'anp_bunker' | 'antaq';
  sourceName: string;
  referenceDate: string;
  productId: EnergyProductId;
  urf: string;
  via: string;
  urfMatched: boolean;
  importerName?: string;
  explicitIndustrialFacility?: string;
}): ThreeAxisEvidence {
  const prod = ENERGY_PRODUCTS[params.productId];
  const isCommercialObserved =
    params.source === 'comex_api' ||
    params.source === 'comex_csv' ||
    params.source === 'anp_desembaracos' ||
    params.source === 'anp_bunker';

  const commercial = {
    status: isCommercialObserved ? ('confirmed' as const) : ('correlated' as const),
    label: isCommercialObserved ? 'Confirmada' : 'Correlacionada',
    source: params.sourceName,
    referenceDate: params.referenceDate,
    note:
      params.source === 'anp_desembaracos' && params.importerName
        ? `Desembaraço nominal documentado pela ANP (${params.importerName}).`
        : `Fluxo comercial agregado oficial (${prod.formattedNcm}); empresa/destinatário final não consta no Comex Stat.`,
  };

  const logistic =
    params.source === 'antaq'
      ? {
          status: 'confirmed' as const,
          label: 'Confirmada',
          source: params.sourceName,
          referenceDate: params.referenceDate,
          note: `Movimentação portuária/aquaviária reportada na base ANTAQ (${params.urf}).`,
        }
      : {
          status: params.urfMatched ? ('correlated' as const) : ('unavailable' as const),
          label: params.urfMatched ? 'Correlacionada (URF)' : 'Indisponível',
          source: params.sourceName,
          referenceDate: params.referenceDate,
          note: params.urfMatched
            ? `Jurisdição aduaneira (${params.urf}) e via (${params.via}) registradas; terminal físico, embarcação e trajeto efetivo não são comprovados pelo Comex Stat.`
            : 'Terminal físico de embarque/desembarque e trajeto marítimo efetivo indisponíveis na fonte aduaneira.',
        };

  const industrial =
    params.source === 'anp_refino' && params.explicitIndustrialFacility
      ? {
          status: 'confirmed' as const,
          label: 'Confirmada',
          source: params.sourceName,
          referenceDate: params.referenceDate,
          note: `Instalação/processamento informado diretamente na planilha ANP (${params.explicitIndustrialFacility}).`,
        }
      : {
          status: 'unavailable' as const,
          label: 'Indisponível',
          source: 'Sem fonte industrial vinculada',
          referenceDate: params.referenceDate,
          note:
            params.productId === 'crude_oil'
              ? 'Refinaria receptora e grau comercial (ex.: KEBCO, Urals, CPC) não são preenchidos automaticamente a partir de NCM/URF; requer cruzamento documental.'
              : `Destino industrial e especificação comercial (ex.: S10/S500, Gasolina A, qualidade marítima) indisponíveis na NCM ${prod.formattedNcm}.`,
        };

  return { commercial, logistic, industrial };
}

/**
 * Mantido por compatibilidade estrutural, porém rigorosamente aderente à diretriz de não
 * autopreenchimento: NUNCA atribui KEBCO, Urals, Kirkuk, CPC ou Azeri Light automaticamente.
 */
export function inferCrudeProfile(params: {
  country: string;
  fobPerBbl: number;
  mappedRefinery: string;
  flow: 'import' | 'export' | 'indeterminate';
  productId?: EnergyProductId;
}): {
  probableGrade:
    | 'KEBCO'
    | 'Urals'
    | 'CPC Blend'
    | 'Kirkuk Médio'
    | 'Azeri Light'
    | 'Outro / Em Investigação';
  gradeConfidence: 'Alta' | 'Moderada' | 'Investigação complementar';
  gradeRationale: string;
} {
  const pid = params.productId || 'crude_oil';
  const prod = ENERGY_PRODUCTS[pid];

  return {
    probableGrade: 'Outro / Em Investigação',
    gradeConfidence: 'Investigação complementar',
    gradeRationale:
      pid === 'crude_oil'
        ? `NCM ${prod.formattedNcm} não identifica grau comercial (KEBCO, Urals, CPC, Búzios etc.), navio nem refinaria receptora; preenchimento automático desativado por política de rigor documental.`
        : `${prod.name} (${prod.formattedNcm}): especificação comercial e instalação industrial não são inferidas automaticamente a partir da classificação aduaneira.`,
  };
}
