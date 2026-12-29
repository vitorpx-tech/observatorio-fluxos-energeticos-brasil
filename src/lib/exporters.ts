import {
  BRAND_IDENTITY,
  ECOSYSTEM_DEEP_LINKS,
  EDITORIAL_DISCLAIMER,
  ENERGY_FAMILIES,
  ENERGY_PRODUCTS,
  NCM_CATALOG_METADATA,
} from '../data/ncmCatalog';
import type {
  DossierStructuredMeta,
  GeoPoint,
  InvestigativeDossierDoc,
  RecordFlowDirection,
  TradeFlowRecord,
} from '../types/observatory';

const STRUCTURED_HEADER = '--- METADADOS ESTRUTURADOS DO DOSSIÊ ---';
const STRUCTURED_FOOTER = '--- NOTAS TÉCNICAS ---';

function escapeCsvCell(val: unknown): string {
  const s = val === null || val === undefined ? '' : String(val);
  if (/[",\n\r;]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function formatFlowLabel(flow: RecordFlowDirection): string {
  if (flow === 'import') return 'Importação';
  if (flow === 'export') return 'Exportação';
  return 'Indeterminada';
}

export interface ExportFlowsMeta {
  period: string;
  direction: string;
  exportedAt?: string;
  extractedAt?: string;
  sourceName?: string;
  filtersSummary?: string;
  citation?: string;
  shareUrl?: string;
  dataStatusLabel?: string;
}

/**
 * Gera CSV estritamente tabular compatível com RFC 4180, Excel, Power BI, Tableau, R e Python:
 * - UTF-8 com BOM para preservação de acentuação em planilhas;
 * - Linha 1 contém exclusivamente os cabeçalhos de coluna (sem linhas de comentário `#`);
 * - Células ausentes (ex.: FOB ou massa ausente em planilhas) são exportadas vazias, nunca como zero artificial.
 * Metadados, citação bibliográfica e notas metodológicas são exportados separadamente via `buildExportMetadataText`.
 */
export function buildFlowsCsv(rows: TradeFlowRecord[], meta: ExportFlowsMeta): string {
  const exportedAt = meta.exportedAt || new Date().toISOString();
  const headers = [
    'id',
    'fonte',
    'versao_ncm',
    'direcao',
    'direcao_status',
    'familia',
    'produto',
    'ncm',
    'periodo',
    'periodo_status',
    'pais',
    'corredor',
    'via_aduaneira',
    'urf',
    'associacao_geografica',
    'importadora_documentada',
    'massa_liquida_kg',
    'massa_liquida_t',
    'qtd_estatistica',
    'unidade_estatistica',
    'volume_est_bbl',
    'volume_est_m3',
    'volume_est_gas_mm3',
    'fob_usd',
    'fob_por_t_usd',
    'evidencia_comercial',
    'evidencia_logistica',
    'evidencia_industrial',
    'data_referencia',
    'data_extracao',
    'observacoes',
  ];

  const lines: string[] = [headers.join(',')];

  for (const r of rows) {
    const prod = r.productId ? ENERGY_PRODUCTS[r.productId] : undefined;
    const fam = r.familyId ? ENERGY_FAMILIES[r.familyId] : undefined;
    const geoStatus =
      r.geographicStatus ||
      (r.countryPosition && r.brazilPosition ? 'urf_matched' : 'indeterminate');
    const netKgCell = r.netKgMissing ? '' : r.netKg;
    const netTonsCell = r.netKgMissing ? '' : Number((r.netKg / 1000).toFixed(3));
    const fobCell = r.fobMissing ? '' : r.fobUsd;
    const fobPerTonCell = r.fobMissing || r.netKgMissing ? '' : (r.fobPerTon ?? '');

    lines.push(
      [
        r.id,
        r.sourceName || r.source,
        r.ncmVersion || NCM_CATALOG_METADATA.version,
        formatFlowLabel(r.flow),
        r.directionStatus || (r.flow === 'indeterminate' ? 'indeterminate' : 'declared'),
        fam?.name || '',
        prod?.name || r.productLabel || '',
        r.ncm || prod?.formattedNcm || '',
        r.periodLabel,
        r.periodStatus || 'declared',
        r.country,
        r.corridorName || '',
        r.via,
        r.urf,
        geoStatus === 'urf_matched'
          ? 'URF associada a jurisdição mapeada (não comprova terminal físico)'
          : 'Associação geográfica indeterminada',
        r.importerName || 'Indisponível em fontes públicas consultadas',
        netKgCell,
        netTonsCell,
        r.statisticalQuantity ?? '',
        r.statisticalUnit || '',
        r.netKgMissing ? '' : r.volumeBbl || '',
        r.netKgMissing ? '' : r.volumeM3Estimated || '',
        r.netKgMissing ? '' : r.volumeGasMm3 || '',
        fobCell,
        fobPerTonCell,
        r.evidenceAxes?.commercial.status || 'confirmed',
        r.evidenceAxes?.logistic.status || 'correlated',
        r.evidenceAxes?.industrial.status || 'unavailable',
        r.referenceDate || r.periodLabel,
        r.extractedAt || meta.extractedAt || exportedAt,
        [r.operationalNote, r.conversionNote].filter(Boolean).join(' | '),
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }

  return `\uFEFF${lines.join('\r\n')}`;
}

/**
 * Gera arquivo complementar de proveniência (.txt) separado do CSV tabular,
 * preservando autoria da plataforma, responsabilidade institucional pelas bases primárias,
 * parâmetros da consulta, citação bibliográfica e notas metodológicas.
 */
export function buildExportMetadataText(
  meta: ExportFlowsMeta,
  recordCount: number,
): string {
  const exportedAt = meta.exportedAt || new Date().toISOString();
  const lines = [
    `${BRAND_IDENTITY.fullName} (${BRAND_IDENTITY.englishName})`,
    '========================================================================',
    '',
    '1. AUTORIA E CURADORIA DA PLATAFORMA',
    `   Autor/Curador: ${BRAND_IDENTITY.curator}`,
    `   ORCID: ${ECOSYSTEM_DEEP_LINKS.orcid}`,
    `   Plataforma: ${BRAND_IDENTITY.fullName}`,
    '',
    '2. RESPONSABILIDADE INSTITUCIONAL PELAS BASES PRIMÁRIAS',
    `   Fonte primária ativa: ${meta.sourceName || 'Comex Stat / MDIC (última base pública disponível)'}`,
    `   Catálogo fiscal NCM: ${NCM_CATALOG_METADATA.version} (${NCM_CATALOG_METADATA.legalAct})`,
    '   Nota de distinção: A autoria da plataforma, da metodologia de organização e da visualização',
    '   pertence ao pesquisador acima identificado. Os dados estatísticos primários pertencem',
    '   aos respectivos órgãos públicos detentores (MDIC/Comex Stat, Receita Federal/Siscomex,',
    '   ANP, ANTAQ, EPE, UN Comtrade e EIA).',
    '',
    '3. METADADOS DA CONSULTA',
    `   Direção / Modo: ${meta.direction}`,
    `   Período consultado: ${meta.period}`,
    `   Filtros ativos: ${meta.filtersSummary || 'Padrão'}`,
    `   Registros exportados: ${recordCount}`,
    `   Situação da fonte: ${meta.dataStatusLabel || 'Consulta pública'}`,
    `   Data de extração da fonte: ${meta.extractedAt || exportedAt}`,
    `   Data de exportação do arquivo: ${exportedAt}`,
    meta.shareUrl ? `   URL reproduzível do recorte: ${meta.shareUrl}` : null,
    '',
    '4. CITAÇÃO BIBLIOGRÁFICA RECOMENDADA',
    `   ${meta.citation || `${BRAND_IDENTITY.curator}. ${BRAND_IDENTITY.fullName}.`}`,
    '',
    '5. INFORMAÇÕES METODOLÓGICAS E AVISO EDITORIAL',
    '   - Massa líquida (kg/t) e valor FOB (US$) constituem as métricas primárias observadas.',
    '   - Volumes em barris (bbl), m³ e Mm³ de gás equivalente são conversões estimadas.',
    '   - URF indica jurisdição aduaneira de despacho e não comprova terminal físico ou refinaria.',
    '   - O recorte de bunker marítimo (ANP) nunca é somado ao consolidado das 3 famílias.',
    `   - ${EDITORIAL_DISCLAIMER}`,
  ];

  return lines.filter((line): line is string => line !== null).join('\n');
}

export function buildFlowsJson(rows: TradeFlowRecord[], meta: ExportFlowsMeta): string {
  const exportedAt = meta.exportedAt || new Date().toISOString();
  return JSON.stringify(
    {
      platform: BRAND_IDENTITY.fullName,
      englishName: BRAND_IDENTITY.englishName,
      platformAuthor: {
        name: 'Vitor Pereira Xavier',
        role: BRAND_IDENTITY.curator,
        orcid: '0009-0005-5810-1845',
        orcidUrl: ECOSYSTEM_DEEP_LINKS.orcid,
      },
      primaryDataStewardship: {
        source: meta.sourceName || 'Comex Stat / MDIC (última base pública disponível)',
        ncmCatalogVersion: NCM_CATALOG_METADATA.version,
        legalAct: NCM_CATALOG_METADATA.legalAct,
        disclaimer:
          'A autoria desta plataforma e de sua metodologia de visualização é distinta da responsabilidade institucional pelos registros primários, que pertence exclusivamente aos respectivos órgãos públicos produtores (MDIC/Comex Stat, Receita Federal, ANP, ANTAQ, EPE, UN Comtrade e EIA).',
      },
      exportedAt,
      extractedAt: meta.extractedAt || exportedAt,
      queryContext: {
        period: meta.period,
        direction: meta.direction,
        filtersSummary: meta.filtersSummary || null,
        dataStatusLabel: meta.dataStatusLabel || null,
      },
      citation: meta.citation || null,
      shareUrl: meta.shareUrl || null,
      methodologyNotes: [
        'Massa líquida (kg/t) e valor FOB (US$) representam grandezas primárias observadas; volumes secundários são estimados por fatores documentados.',
        'URF refere-se à unidade aduaneira de despacho e não comprova terminal físico de atracação, rota marítima efetiva ou refinaria consumidora.',
        'Registros com direção, período ou valores ausentes em planilhas importadas preservam status indeterminado/nulo sem substituição automática por zero.',
      ],
      editorialNotice: EDITORIAL_DISCLAIMER,
      recordCount: rows.length,
      records: rows.map((r) => ({
        id: r.id,
        source: r.sourceName || r.source,
        ncmVersion: r.ncmVersion || NCM_CATALOG_METADATA.version,
        flow: r.flow,
        directionStatus:
          r.directionStatus || (r.flow === 'indeterminate' ? 'indeterminate' : 'declared'),
        familyId: r.familyId,
        productId: r.productId,
        ncm: r.ncm,
        nonAdditive: Boolean(r.nonAdditive),
        period: r.periodLabel,
        periodStatus: r.periodStatus || 'declared',
        country: r.country,
        corridorName: r.corridorName,
        via: r.via,
        urf: r.urf,
        geographicStatus:
          r.geographicStatus ||
          (r.countryPosition && r.brazilPosition ? 'urf_matched' : 'indeterminate'),
        importerName: r.importerName || null,
        netKg: r.netKgMissing ? null : r.netKg,
        netTons: r.netKgMissing ? null : Number((r.netKg / 1000).toFixed(3)),
        statisticalQuantity: r.statisticalQuantity ?? null,
        statisticalUnit: r.statisticalUnit ?? null,
        estimatedVolumes: {
          bbl: r.netKgMissing ? null : r.volumeBbl || null,
          m3: r.netKgMissing ? null : r.volumeM3Estimated || null,
          gasMm3: r.netKgMissing ? null : r.volumeGasMm3 || null,
          conversionNote: r.conversionNote || null,
        },
        fobUsd: r.fobMissing ? null : r.fobUsd,
        fobPerTon: r.fobMissing || r.netKgMissing ? null : (r.fobPerTon ?? null),
        evidenceAxes: r.evidenceAxes || null,
        referenceDate: r.referenceDate || r.periodLabel,
        extractedAt: r.extractedAt || null,
        operationalNote: r.operationalNote || null,
      })),
    },
    null,
    2,
  );
}

/**
 * Serializa metadados estendidos dentro do campo `notes` (<= 4000 chars) para manter 100% de
 * retrocompatibilidade com as regras atuais do Firestore e com dossiês previamente gravados.
 */
export function encodeDossierNotes(meta: DossierStructuredMeta, freeNotes: string): string {
  const payload = JSON.stringify(meta);
  const body = (freeNotes || '').trim();
  const combined = `${STRUCTURED_HEADER}\n${payload}\n${STRUCTURED_FOOTER}\n${body}`;
  return combined.slice(0, 3990);
}

export function decodeDossierNotes(rawNotes: string): {
  meta: DossierStructuredMeta | null;
  freeNotes: string;
} {
  const text = rawNotes || '';
  if (!text.startsWith(STRUCTURED_HEADER)) {
    return { meta: null, freeNotes: text };
  }
  const footerIdx = text.indexOf(STRUCTURED_FOOTER);
  if (footerIdx === -1) {
    return { meta: null, freeNotes: text };
  }
  const jsonPart = text.slice(STRUCTURED_HEADER.length, footerIdx).trim();
  const freeNotes = text.slice(footerIdx + STRUCTURED_FOOTER.length).trim();
  try {
    const parsed = JSON.parse(jsonPart) as DossierStructuredMeta;
    return { meta: parsed, freeNotes };
  } catch {
    return { meta: null, freeNotes: text };
  }
}

export function buildDossierMarkdown(dossier: InvestigativeDossierDoc): string {
  const { meta, freeNotes } = decodeDossierNotes(dossier.notes);
  const prod = meta?.productId ? ENERGY_PRODUCTS[meta.productId] : undefined;
  const fam = meta?.familyId ? ENERGY_FAMILIES[meta.familyId] : undefined;

  const lines = [
    `# ${dossier.title}`,
    '',
    `- **Plataforma:** ${BRAND_IDENTITY.fullName}`,
    `- **Curadoria da Plataforma:** ${BRAND_IDENTITY.curator} (${ECOSYSTEM_DEEP_LINKS.orcid})`,
    `- **Status:** ${dossier.status}`,
    `- **Direção:** ${meta?.direction === 'export' ? 'Exportação' : 'Importação'}`,
    `- **Família / Produto:** ${fam?.name || 'Não especificada'} · ${prod?.name || 'Petróleo / Combustível'}`,
    `- **NCM:** ${meta?.ncm || 'Não informada'}`,
    `- **Período:** ${meta?.period || 'Não informado'}`,
    `- **País Parceiro:** ${dossier.country}`,
    `- **Empresa Documentada:** ${dossier.importerName || 'Indisponível / não preenchida'}`,
    `- **Modal Aduaneiro:** ${meta?.modal || 'Não informado'}`,
    `- **URF de Despacho:** ${dossier.urfName || 'Não informada'}`,
    `- **Terminal Comprovado:** ${meta?.provenTerminal || 'Não comprovado'}`,
    `- **Instalação Receptora Comprovada:** ${dossier.targetRefinery || 'Não comprovada'}`,
    `- **Quantidade:** ${meta ? `${meta.quantityValue.toLocaleString('pt-BR')} ${meta.quantityUnit}` : `${dossier.volumeBbl.toLocaleString('pt-BR')} bbl`}`,
    `- **Valor FOB:** ${meta?.fobTotalUsd ? `US$ ${meta.fobTotalUsd.toLocaleString('pt-BR')}` : `US$ ${dossier.avgFobPerBbl.toFixed(2)}/bbl`}`,
    `- **Fontes Citadas:** ${meta?.sources || 'Não informadas'}`,
    '',
    '## Evidência Independente (3 Eixos)',
    `- **Comercial:** ${meta?.commercialEvidence || 'não classificada'}`,
    `- **Logística:** ${meta?.logisticEvidence || 'não classificada'}`,
    `- **Industrial:** ${meta?.industrialEvidence || 'não classificada'}`,
    '',
    '## Notas Técnicas',
    freeNotes || '_Sem notas adicionais registradas._',
    '',
    '---',
    `> ${EDITORIAL_DISCLAIMER}`,
  ];
  return lines.join('\n');
}

export function buildDossierJson(dossier: InvestigativeDossierDoc): string {
  const { meta, freeNotes } = decodeDossierNotes(dossier.notes);
  return JSON.stringify(
    {
      platform: BRAND_IDENTITY.fullName,
      platformAuthor: {
        name: 'Vitor Pereira Xavier',
        role: BRAND_IDENTITY.curator,
        orcidUrl: ECOSYSTEM_DEEP_LINKS.orcid,
      },
      exportedAt: new Date().toISOString(),
      editorialNotice: EDITORIAL_DISCLAIMER,
      dossier: {
        id: dossier.id,
        title: dossier.title,
        status: dossier.status,
        country: dossier.country,
        importerName: dossier.importerName || null,
        urfName: dossier.urfName || null,
        targetFacility: dossier.targetRefinery || null,
        probableGrade: dossier.probableGrade,
        volumeBblLegacy: dossier.volumeBbl,
        avgFobPerBblLegacy: dossier.avgFobPerBbl,
        structuredMeta: meta,
        notes: freeNotes,
      },
    },
    null,
    2,
  );
}

export function triggerBrowserDownload(content: string, fileName: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Caixas simplificadas de interiores continentais para teste automatizado de geometria marítima,
 * prevenindo que segmentos de rotas marítimas esquemáticas atravessem blocos terrestres profundos.
 */
const CONTINENTAL_INTERIOR_BOXES: {
  name: string;
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}[] = [
  { name: 'Interior da América do Sul', minLat: -22, maxLat: -2, minLng: -68, maxLng: -46 },
  { name: 'Interior da África Central/Saara', minLat: 6, maxLat: 26, minLng: -6, maxLng: 28 },
  { name: 'Interior da África Austral', minLat: -25, maxLat: -4, minLng: 17, maxLng: 32 },
  { name: 'Interior da Europa Central', minLat: 47, maxLat: 53, minLng: 6, maxLng: 26 },
  { name: 'Interior da Ásia Central/Sibéria', minLat: 44, maxLat: 62, minLng: 58, maxLng: 118 },
  { name: 'Interior da América do Norte', minLat: 35, maxLat: 54, minLng: -115, maxLng: -86 },
  { name: 'Interior da Austrália', minLat: -30, maxLat: -18, minLng: 121, maxLng: 145 },
];

function pointInsideBox(
  p: GeoPoint,
  box: { minLat: number; maxLat: number; minLng: number; maxLng: number },
): boolean {
  return p.lat > box.minLat && p.lat < box.maxLat && p.lng > box.minLng && p.lng < box.maxLng;
}

export function validateMaritimeRouteGeometry(path: GeoPoint[]): {
  valid: boolean;
  violations: string[];
} {
  const violations: string[] = [];
  if (path.length < 2) return { valid: true, violations };

  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    // Amostra 12 pontos ao longo do segmento para checar interseção com interiores continentais
    const steps = 12;
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      const sample: GeoPoint = {
        lat: a.lat + (b.lat - a.lat) * t,
        lng: a.lng + (b.lng - a.lng) * t,
      };
      for (const box of CONTINENTAL_INTERIOR_BOXES) {
        if (pointInsideBox(sample, box)) {
          violations.push(
            `Segmento ${i}→${i + 1} (${a.lat.toFixed(1)},${a.lng.toFixed(1)} -> ${b.lat.toFixed(1)},${b.lng.toFixed(1)}) cruza ${box.name}`,
          );
          break;
        }
      }
    }
  }
  return { valid: violations.length === 0, violations: Array.from(new Set(violations)) };
}
