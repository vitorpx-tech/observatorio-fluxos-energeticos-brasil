import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  detectProductFromTextStrict,
  parseOptionalNumberBR,
  parseUploadedSpreadsheetRows,
} from '../server';
import {
  ECOSYSTEM_PILLARS,
  GLOBAL_COUNTRY_CORRIDORS,
  MARITIME_CHOKEPOINTS,
  buildRealisticCorridorPath,
} from '../src/data/globalCorridors';
import {
  AUTHOR_CONSULTING_PROFILE,
  COMEX_QUERYABLE_PRODUCTS,
  CONVERSION_FACTORS,
  ECOSYSTEM_DEEP_LINKS,
  EDITORIAL_DISCLAIMER,
  ENERGY_PRODUCTS,
  NCM_CATALOG_METADATA,
  NOT_CONFIRMED_LABEL,
  PROVENANCE_STAMP_META,
  STUDY_02_METADATA,
  STUDY_03_METADATA,
  STUDY_04_METADATA,
  VERSIONED_NCM_CATALOG,
  computeApparentSupply,
  computeEstimatedVolumes,
  computeWeightedUnitValue,
  getCoverageWarningsForSelection,
  getProductByNcm,
  reconcileCommercialAndEnrichment,
  resolveQueryableProducts,
} from '../src/data/ncmCatalog';
import {
  ASIA_AUDIT_TRAIL_CASES,
  ASIA_CRUDE_EXPORT_PARTNERS,
  ASIA_DATASET_INTEGRITY_FILES,
  ASIA_DOCUMENTED_ABSENCE_PARTNERS,
  ASIA_ENERGY_CORRELATIONS,
  ASIA_LNG_VERIFIED_FLOWS,
  ASIA_WINDOW_BENCHMARKS,
} from '../src/data/asiaCorridorData';
import {
  PUBLIC_DATA_SOURCES,
  buildThreeAxisEvidence,
  inferCrudeProfile,
  mapUrfToLogistics,
} from '../src/data/observatoryCatalog';
import {
  ASSAY_TABLE,
  BOTTLENECKS_LIST,
  BRAZIL_REFINERIES,
  NON_KEBCO_ALTERNATIVES,
  SCENARIOS_2035,
  TITR_NODES,
  TITR_ROUTES,
} from '../src/data/titrData';
import {
  buildDossierJson,
  buildDossierMarkdown,
  buildExportMetadataText,
  buildFlowsCsv,
  buildFlowsJson,
  decodeDossierNotes,
  encodeDossierNotes,
  validateMaritimeRouteGeometry,
} from '../src/lib/exporters';
import {
  AVAILABLE_REFERENCE_YEARS,
  buildDeterministicMarketSummary,
  buildRecommendedCitation,
  buildTimeSeriesData,
  MARKET_QUESTION_PRESETS,
  resolvePresetWithPeriod,
} from '../src/lib/marketInsights';
import {
  buildComexSnapshotKey,
  doesSnapshotMatchParams,
  isSnapshotStale,
} from '../src/lib/tradeDataClient';
import {
  ALL_STUDY_TAGS,
  IN_DEVELOPMENT_STUDIES,
  PUBLISHED_STUDIES,
  STUDIES_REGISTRY,
  WEST_AFRICA_AUDIT_TRAIL_NOTES,
  WEST_AFRICA_DOCUMENTED_ABSENCE,
  WEST_AFRICA_VERIFIED_SERIES,
} from '../src/data/studiesRegistry';
import {
  buildCorridorLiveSnapshots,
  buildProductFamilySubtotals,
  buildTriAxisCrossAnalysis,
  doesExecutedQueryCover,
  filterStudiesCatalog,
  filterWestAfricaVerifiedSeries,
  resolveBilateralAxisState,
  type LiveQueryContextMeta,
} from '../src/lib/crossStudyAnalytics';
import {
  buildShareableSearch,
  DEFAULT_SHAREABLE_STATE,
  parseShareableUrlState,
  parseShareableUrlStateWithValidation,
} from '../src/lib/urlState';
import type {
  ComexQueryResponse,
  DossierStructuredMeta,
  InvestigativeDossierDoc,
  TradeFlowRecord,
} from '../src/types/observatory';

test('Privacidade: nenhum documento privado de contextualização permanece em public/', () => {
  const privateDir = path.resolve(process.cwd(), 'public', 'assets', 'aistudio');
  assert.equal(
    fs.existsSync(privateDir),
    false,
    'Diretório public/assets/aistudio não deve existir na distribuição pública',
  );
  // Posicionamento institucional discreto sem implicar intermediação comercial
  assert.ok(AUTHOR_CONSULTING_PROFILE.servicesBody.includes('sem intermediação comercial'));
  assert.equal(AUTHOR_CONSULTING_PROFILE.servicesBody.includes('entrada no mercado'), false);

  // Estudo 02 publicado no Zenodo com DOI verificado, CSV mensal e exercício guiado
  assert.equal(STUDY_02_METADATA.status, 'published');
  assert.equal(STUDY_02_METADATA.doi, '10.5281/zenodo.25509997');
  assert.equal(STUDY_02_METADATA.version, 'v1.1');
  assert.equal(ECOSYSTEM_DEEP_LINKS.zenodoStudy02Doi, 'https://doi.org/10.5281/zenodo.25509997');
  assert.equal(STUDY_02_METADATA.license, 'CC BY 4.0');
  assert.ok(STUDY_02_METADATA.citation.includes('https://doi.org/10.5281/zenodo.25509997'));
  assert.ok(STUDY_02_METADATA.pdfPtUrl.includes('25509997'));
  assert.ok(STUDY_02_METADATA.csvUrl.includes('serie-mensal-comexstat-brasil-africa-2015-2026.csv'));
  assert.ok(STUDY_02_METADATA.dictionaryUrl.includes('dicionario-serie-mensal-comexstat.md'));
  assert.equal(STUDY_02_METADATA.comexExerciseUrl, 'https://comexstat.mdic.gov.br/pt/geral/167369');

  // Estudo 03 (Corredor Asiático & GNL) publicado no Zenodo com Relatório + Dataset reproduzível
  assert.equal(STUDY_03_METADATA.status, 'published');
  assert.equal(STUDY_03_METADATA.doi, '10.5281/zenodo.25735784');
  assert.equal(STUDY_03_METADATA.version, 'v1.3');
  assert.equal(STUDY_03_METADATA.datasetDoi, '10.5281/zenodo.25735794');
  assert.equal(STUDY_03_METADATA.datasetVersion, 'v1.0');
  assert.equal(ECOSYSTEM_DEEP_LINKS.zenodoStudy03Doi, 'https://doi.org/10.5281/zenodo.25735784');
  assert.equal(ECOSYSTEM_DEEP_LINKS.zenodoStudy03DatasetDoi, 'https://doi.org/10.5281/zenodo.25735794');
  assert.equal(STUDY_03_METADATA.license, 'CC BY 4.0');
  assert.ok(STUDY_03_METADATA.citation.includes('https://doi.org/10.5281/zenodo.25735784'));
  assert.ok(STUDY_03_METADATA.datasetCitation.includes('https://doi.org/10.5281/zenodo.25735794'));
  assert.ok(STUDY_03_METADATA.pdfPtUrl.includes('25735784'));
  assert.ok(STUDY_03_METADATA.pdfEnUrl.includes('25735784'));
  assert.ok(STUDY_03_METADATA.datasetZipUrl.includes('25735794'));

  // Estudo 04 publicado no Zenodo com DOI verificado e edição bilíngue
  assert.equal(STUDY_04_METADATA.status, 'published');
  assert.equal(STUDY_04_METADATA.doi, '10.5281/zenodo.25216343');
  assert.equal(ECOSYSTEM_DEEP_LINKS.zenodoStudy04Doi, 'https://doi.org/10.5281/zenodo.25216343');
  assert.equal(STUDY_04_METADATA.license, 'CC BY 4.0');
  assert.ok(STUDY_04_METADATA.citation.includes('https://doi.org/10.5281/zenodo.25216343'));
  assert.ok(STUDY_04_METADATA.pdfPtUrl.includes('25216343'));
  assert.ok(STUDY_04_METADATA.pdfEnUrl.includes('25216343'));
});

test('NCM Catalog: 11 códigos validados únicos, 4 NCMs no GLP e Bunker estritamente não aditivo', () => {
  assert.equal(VERSIONED_NCM_CATALOG.length, 11);
  const uniqueNcms = new Set(VERSIONED_NCM_CATALOG.map((e) => e.ncm));
  assert.equal(uniqueNcms.size, 11, 'Não pode haver código NCM duplicado no catálogo');

  // GLP consolida 4 NCMs (2711.19.10 + propano bruto/outros + butanos) e exclui olefinas
  assert.deepEqual(ENERGY_PRODUCTS.lpg.ncmCodes, ['27111910', '27111210', '27111290', '27111300']);
  assert.equal(getProductByNcm('2711.12.90'), 'lpg');
  assert.equal(getProductByNcm('2711.14.00'), undefined);

  // Gasolina automotiva exclui gasolina de aviação 2710.12.51
  assert.equal(getProductByNcm('2710.12.59'), 'gasoline');
  assert.equal(getProductByNcm('2710.12.51'), undefined);

  // Bunker é estritamente não aditivo e fora do endpoint Comex
  assert.equal(ENERGY_PRODUCTS.bunker.nonAdditive, true);
  assert.equal(ENERGY_PRODUCTS.bunker.comexQueryable, false);
  assert.equal(COMEX_QUERYABLE_PRODUCTS.includes('bunker'), false);
  assert.equal(resolveQueryableProducts('all').includes('bunker'), false);
  assert.equal(resolveQueryableProducts('fuels', ['bunker', 'diesel']).includes('bunker'), false);
  assert.deepEqual(resolveQueryableProducts('fuels', ['bunker', 'diesel']), ['diesel']);
});

test('Alertas metodológicos de cobertura (SH-2012 gasolina, QAV aérea, óleo combustível bunker e diesel)', () => {
  const warnings = getCoverageWarningsForSelection(
    ['gasoline', 'diesel', 'jet_fuel', 'fuel_oil'],
    '2010-01',
    'comparative',
  );
  assert.ok(warnings.some((w) => w.includes('SH-2012')));
  assert.ok(warnings.some((w) => w.includes('AÉREA')));
  assert.ok(warnings.some((w) => w.includes('2710.19.22')));
  assert.ok(warnings.some((w) => w.includes('2710.19.21')));
});

test('Conversões documentadas por produto, unitário ponderado e oferta aparente simplificada', () => {
  // Petróleo usa ~7.33 bbl/t; Diesel NÃO usa 7.33 bbl/t (usa densidade ~840 kg/m³)
  const crudeVol = computeEstimatedVolumes('crude_oil', 1_000_000); // 1000 t
  assert.equal(crudeVol.volumeBbl, Math.round(1000 * CONVERSION_FACTORS.crude_oil.factorPerTon));

  const dieselVol = computeEstimatedVolumes('diesel', 840_000); // 840 t -> 1000 m³
  assert.equal(dieselVol.volumeBbl, 0);
  assert.equal(dieselVol.volumeM3Estimated, 1000);

  const lpgVol = computeEstimatedVolumes('lpg', 500_000);
  assert.equal(lpgVol.volumeBbl, 0);
  assert.equal(lpgVol.volumeM3Estimated, 0);

  // Unitário ponderado: (10000) / 20 = 500
  assert.equal(computeWeightedUnitValue(10_000, 20), 500);
  assert.equal(computeWeightedUnitValue(10_000, 0), 0);

  // Oferta aparente simplificada = Produção + Importações − Exportações
  const apparent = computeApparentSupply({
    productId: 'diesel',
    periodLabel: '2025-01 a 2025-12',
    productionTons: 35_000,
    importsTons: 15_000,
    exportsTons: 2_000,
  });
  assert.equal(apparent.apparentSupplyTons, 48_000);
  assert.equal(apparent.importShareOfApparentPct, 31.3);
  assert.ok(apparent.methodologyNote.includes('Exclui variações de estoque'));
});

test('Mapas: sem inferência de refinaria/grau e URF não mapeada permanece sem coordenadas artificiais', () => {
  const suape = mapUrfToLogistics('PORTO DE SUAPE', 'crude_oil');
  assert.equal(suape.urfMatched, true);
  assert.ok(suape.position);
  assert.equal(suape.refinery.includes('RNEST'), false);

  // URF desconhecida JAMAIS recebe coordenada genérica de Rio de Janeiro ou Corumbá
  const unknown = mapUrfToLogistics('POSTO ADUANEIRO DESCONHECIDO XYZ', 'crude_oil');
  assert.equal(unknown.urfMatched, false);
  assert.equal(unknown.position, undefined);
  assert.ok(unknown.terminal.includes('associação geográfica indeterminada'));

  const unknownGas = mapUrfToLogistics('FRONTEIRA INEXISTENTE', 'natural_gas');
  assert.equal(unknownGas.urfMatched, false);
  assert.equal(unknownGas.position, undefined);

  const grade = inferCrudeProfile({
    country: 'Cazaquistão',
    fobPerBbl: 65,
    mappedRefinery: suape.refinery,
    flow: 'import',
    productId: 'crude_oil',
  });
  assert.equal(grade.probableGrade, 'Outro / Em Investigação');

  const axes = buildThreeAxisEvidence({
    source: 'comex_api',
    sourceName: 'Comex Stat / MDIC',
    referenceDate: '2025',
    productId: 'crude_oil',
    urf: 'PORTO DE SUAPE',
    via: 'MARITIMA',
    urfMatched: true,
  });
  assert.equal(axes.commercial.status, 'confirmed');
  assert.equal(axes.logistic.status, 'correlated');
  assert.equal(axes.industrial.status, 'unavailable');
});

test('Reconciliação Comex × ANP bloqueia dupla contagem e ignora Bunker não aditivo', () => {
  const baseRow: TradeFlowRecord = {
    id: 'c1',
    source: 'comex_api',
    sourceName: 'Comex Stat / MDIC',
    flow: 'import',
    year: 2025,
    periodLabel: '2025',
    country: 'Estados Unidos',
    urf: 'PORTO DE SANTOS',
    via: 'MARITIMA',
    netKg: 10_000_000,
    volumeBbl: 0,
    fobUsd: 8_000_000,
    fobPerBbl: 0,
    mappedTerminal: 'URF Santos',
    mappedRefinery: 'Indisponível',
    probableGrade: 'Outro / Em Investigação',
    gradeConfidence: 'Investigação complementar',
    gradeRationale: 'Comex',
  };

  const anpRow: TradeFlowRecord = {
    ...baseRow,
    id: 'a1',
    source: 'anp_desembaracos',
    sourceName: 'ANP Desembaraços',
    netKg: 9_800_000,
  };

  const bunkerRow: TradeFlowRecord = {
    ...baseRow,
    id: 'b1',
    source: 'anp_bunker',
    productId: 'bunker',
    nonAdditive: true,
    netKg: 5_000_000,
  };

  const rec = reconcileCommercialAndEnrichment([baseRow], [anpRow, bunkerRow]);
  assert.ok(rec);
  assert.equal(rec.doubleCountPrevented, true);
  assert.equal(rec.comexTons, 10_000);
  assert.equal(rec.uploadedTons, 9_800, 'Bunker não aditivo não deve entrar na reconciliação');
  assert.equal(rec.deltaTons, -200);
  assert.equal(rec.matchedCountries, 1);
});

test('Geometria de rotas marítimas não atravessa interiores continentais no catálogo global', () => {
  const brazilHub = { lat: -23.96, lng: -46.31 }; // Santos
  const maritimeCorridors = GLOBAL_COUNTRY_CORRIDORS.filter(
    (c) =>
      c.modalType === 'maritime' &&
      c.routeKey !== 'med_titr_kazakhstan' &&
      c.routeKey !== 'med_titr_azerbaijan',
  );

  assert.ok(maritimeCorridors.length >= 45, 'Catálogo deve conter corredores marítimos globais');

  const failures: string[] = [];
  for (const corridor of maritimeCorridors) {
    const pathPts = buildRealisticCorridorPath({
      routeKey: corridor.routeKey,
      originHub: corridor.hubPosition,
      brazilPoint: brazilHub,
      direction: 'import',
      modalType: corridor.modalType,
    });
    const check = validateMaritimeRouteGeometry(pathPts);
    if (!check.valid) {
      failures.push(`${corridor.name} (${corridor.routeKey}): ${check.violations.join('; ')}`);
    }
  }

  assert.deepEqual(failures, [], `Rotas marítimas cruzando continente:\n${failures.join('\n')}`);
});

test('Exportações: CSV estritamente tabular (RFC 4180 sem #), Metadados (.txt) e JSON separam autoria e fonte primária', () => {
  const meta: DossierStructuredMeta = {
    direction: 'import',
    familyId: 'fuels',
    productId: 'diesel',
    ncm: '2710.19.21',
    period: '2025-01 a 2025-12',
    modal: 'Marítima',
    provenTerminal: '',
    quantityValue: 45000,
    quantityUnit: 't',
    fobTotalUsd: 33750000,
    sources: 'Comex Stat/MDIC, ANP',
    commercialEvidence: 'confirmed',
    logisticEvidence: 'correlated',
    industrialEvidence: 'unavailable',
  };

  const encoded = encodeDossierNotes(meta, 'Nota investigativa de teste.');
  assert.ok(encoded.length <= 4000);
  const decoded = decodeDossierNotes(encoded);
  assert.deepEqual(decoded.meta, meta);
  assert.equal(decoded.freeNotes, 'Nota investigativa de teste.');

  const dossier: InvestigativeDossierDoc = {
    id: 'dos-1',
    ownerId: 'uid-test',
    title: 'Dossiê Diesel Teste',
    country: 'Estados Unidos',
    importerName: '',
    urfName: 'PORTO DE SUAPE',
    probableGrade: 'Outro / Em Investigação',
    targetRefinery: '',
    volumeBbl: 0,
    avgFobPerBbl: 0,
    notes: encoded,
    status: 'draft',
  };

  const md = buildDossierMarkdown(dossier);
  assert.ok(md.includes('# Dossiê Diesel Teste'));
  assert.ok(md.includes('2710.19.21'));
  assert.ok(md.includes('## Evidência Independente (3 Eixos)'));
  assert.ok(md.includes(EDITORIAL_DISCLAIMER));

  const dosJson = JSON.parse(buildDossierJson(dossier));
  assert.equal(dosJson.dossier.structuredMeta.productId, 'diesel');
  assert.equal(dosJson.editorialNotice, EDITORIAL_DISCLAIMER);

  const sampleFlow: TradeFlowRecord = {
    id: 'f1',
    source: 'comex_api',
    sourceName: 'Comex Stat / MDIC',
    ncmVersion: NCM_CATALOG_METADATA.version,
    familyId: 'fuels',
    productId: 'diesel',
    ncm: '2710.19.21',
    flow: 'import',
    year: 2025,
    periodLabel: '2025',
    country: 'Estados Unidos',
    urf: 'PORTO DE SUAPE',
    via: 'MARITIMA',
    netKg: 1_000_000,
    volumeBbl: 0,
    volumeM3Estimated: 1190.48,
    fobUsd: 750_000,
    fobPerBbl: 0,
    fobPerTon: 750,
    mappedTerminal: 'URF Suape',
    mappedRefinery: 'Indisponível',
    probableGrade: 'Outro / Em Investigação',
    gradeConfidence: 'Investigação complementar',
    gradeRationale: 'Teste',
  };

  const missingFobFlow: TradeFlowRecord = {
    ...sampleFlow,
    id: 'f2',
    flow: 'indeterminate',
    directionStatus: 'indeterminate',
    periodStatus: 'indeterminate',
    periodLabel: 'Período não informado',
    fobUsd: 0,
    fobMissing: true,
    fobPerTon: 0,
  };

  const citation = buildRecommendedCitation({
    mode: 'import',
    family: 'fuels',
    products: ['diesel'],
    periodFrom: '2025-01',
    periodTo: '2025-12',
    monthDetail: true,
    regionLabel: 'América do Norte',
    sourceName: 'Comex Stat / MDIC',
    fetchedAt: '2026-03-01T12:00:00Z',
    shareUrl: 'https://observatorio.example/?aba=observatory&modo=import&familia=fuels&produtos=diesel',
  });
  assert.ok(citation.includes('XAVIER, Vitor Pereira'));
  assert.ok(citation.includes('https://orcid.org/0009-0005-5810-1845'));
  assert.ok(citation.includes(NCM_CATALOG_METADATA.version));
  assert.ok(citation.includes('granularidade mensal'));
  assert.ok(citation.includes('Dados primários sob responsabilidade institucional de: Comex Stat / MDIC'));

  const exportMeta = {
    period: '2025-01 a 2025-12',
    direction: 'Importação',
    sourceName: 'Comex Stat / MDIC',
    filtersSummary: 'Família: Combustíveis | Produtos: Diesel',
    citation,
  };

  const csv = buildFlowsCsv([sampleFlow, missingFobFlow], exportMeta);
  // UTF-8 BOM + linha 1 é estritamente o cabeçalho tabular (zero linhas de comentário #)
  assert.equal(csv.startsWith('\uFEFF'), true);
  const csvLines = csv.replace(/^\uFEFF/, '').split('\r\n');
  assert.equal(csvLines[0].startsWith('id,fonte,versao_ncm,direcao,'), true);
  assert.equal(csvLines.some((line) => line.startsWith('#')), false);
  assert.equal(csvLines.length, 3);
  assert.ok(csvLines[1].includes('2710.19.21'));
  // Registro com FOB ausente deve ter célula vazia (não zero) e direção Indeterminada
  assert.ok(csvLines[2].includes(',Indeterminada,indeterminate,'));

  const metadataTxt = buildExportMetadataText(exportMeta, 2);
  assert.ok(metadataTxt.includes('AUTORIA E CURADORIA DA PLATAFORMA'));
  assert.ok(metadataTxt.includes('RESPONSABILIDADE INSTITUCIONAL PELAS BASES PRIMÁRIAS'));
  assert.ok(metadataTxt.includes('https://orcid.org/0009-0005-5810-1845'));
  assert.ok(metadataTxt.includes(EDITORIAL_DISCLAIMER));
  assert.ok(metadataTxt.includes(citation));

  const flowJson = JSON.parse(buildFlowsJson([sampleFlow, missingFobFlow], exportMeta));
  assert.equal(flowJson.recordCount, 2);
  assert.equal(flowJson.platformAuthor.name, 'Vitor Pereira Xavier');
  assert.equal(flowJson.platformAuthor.orcid, '0009-0005-5810-1845');
  assert.equal(flowJson.primaryDataStewardship.ncmCatalogVersion, NCM_CATALOG_METADATA.version);
  assert.equal(flowJson.citation, citation);
  assert.equal(flowJson.records[1].fobUsd, null, 'FOB ausente em JSON deve ser null, não 0');
});

test('URLs compartilháveis validam filtros, reportam avisos e preservam modal e país sem vazar dados privados', () => {
  const { state: parsed, warnings } = parseShareableUrlStateWithValidation(
    '?aba=observatory&modo=comparative&familia=fuels&produtos=diesel,bunker,lpg,invalido&de=2025-01&ate=2025-12&mensal=1&yoy=1&regiao=north_america&modal=maritime&pais=Estados+Unidos&token=secret123',
  );
  assert.equal(parsed.tab, 'observatory');
  assert.equal(parsed.mode, 'comparative');
  assert.equal(parsed.family, 'fuels');
  assert.deepEqual(parsed.products, ['diesel', 'lpg']);
  assert.equal(parsed.monthDetail, true);
  assert.equal(parsed.includePreviousPeriod, true);
  assert.equal(parsed.region, 'north_america');
  assert.equal(parsed.modal, 'maritime');
  assert.equal(parsed.country, 'Estados Unidos');
  assert.ok(warnings.some((w) => w.toLowerCase().includes('bunker')));
  assert.ok(warnings.some((w) => w.includes('invalido')));
  assert.ok(warnings.some((w) => w.includes('token')));

  // Rejeita intervalo invertido (de > ate) restaurando padrão e emitindo aviso
  const inverted = parseShareableUrlStateWithValidation('?de=2025-12&ate=2025-01');
  assert.equal(inverted.state.from, DEFAULT_SHAREABLE_STATE.from);
  assert.equal(inverted.state.to, DEFAULT_SHAREABLE_STATE.to);
  assert.ok(inverted.warnings.some((w) => w.includes('Intervalo invertido')));

  // Compatibilidade com parseShareableUrlState
  assert.equal(parseShareableUrlState('?modal=pipeline&pais=Bolivia').modal, 'pipeline');

  assert.equal(DEFAULT_SHAREABLE_STATE.mode, 'comparative');

  // Serialização preserva modal/pais e nunca vaza bunker nem parâmetros privados
  const qsFull = buildShareableSearch(
    {
      ...parsed,
      products: ['diesel', 'bunker'],
    },
    true,
  );
  assert.ok(qsFull.includes('modo=comparative'));
  assert.ok(qsFull.includes('produtos=diesel'));
  assert.ok(qsFull.includes('modal=maritime'));
  assert.ok(qsFull.includes('pais=Estados'));
  assert.equal(qsFull.includes('bunker'), false);
  assert.equal(qsFull.includes('secret123'), false);

  const qsImport = buildShareableSearch({
    ...parsed,
    mode: 'import',
    products: ['diesel', 'bunker'],
  });
  assert.ok(qsImport.includes('modo=import'));
  assert.equal(qsImport.includes('bunker'), false);
});

test('Cache/Snapshot: validação estrita impede substituir consulta por período, produto ou direção diferente', () => {
  const baseParams = {
    mode: 'import' as const,
    flow: 'import' as const,
    family: 'fuels' as const,
    products: ['diesel' as const, 'lpg' as const],
    from: '2025-01',
    to: '2025-12',
    monthDetail: true,
    includeVia: true,
    includePreviousPeriod: false,
  };

  // Chave de snapshot ignora a ordem do array de produtos
  const k1 = buildComexSnapshotKey(baseParams);
  const k2 = buildComexSnapshotKey({ ...baseParams, products: ['lpg', 'diesel'] });
  assert.equal(k1, k2);

  // Chave muda quando período, direção, granularidade ou NCM muda
  assert.notEqual(k1, buildComexSnapshotKey({ ...baseParams, from: '2024-01', to: '2024-12' }));
  assert.notEqual(k1, buildComexSnapshotKey({ ...baseParams, mode: 'export', flow: 'export' }));
  assert.notEqual(k1, buildComexSnapshotKey({ ...baseParams, monthDetail: false }));
  assert.notEqual(k1, buildComexSnapshotKey({ ...baseParams, products: ['diesel'] }));

  const mockData: ComexQueryResponse = {
    ok: true,
    status: 'ok',
    source: 'comex_api',
    cached: false,
    fetchedAt: '2026-03-01T10:00:00Z',
    ncmCatalogVersion: NCM_CATALOG_METADATA.version,
    query: {
      mode: 'import',
      flow: 'import',
      family: 'fuels',
      product: 'all',
      selectedProducts: ['diesel', 'lpg'],
      from: '2025-01',
      to: '2025-12',
      ncm: '2 produtos',
      monthDetail: true,
    },
    totals: {
      records: 1,
      netKg: 1000,
      volumeBbl: 0,
      fobUsd: 1000,
      weightedFobPerBbl: 0,
      weightedFobPerTon: 1000,
    },
    byFamily: [],
    byProduct: [],
    coverageWarnings: [],
    rows: [],
  };

  const entry = {
    key: k1,
    savedAt: '2026-03-01T10:00:00Z',
    ncmVersion: NCM_CATALOG_METADATA.version,
    params: baseParams,
    resolvedProducts: ['diesel' as const, 'lpg' as const],
    resolvedNcms: ['27101921', '27111210', '27111290', '27111300', '27111910'],
    response: mockData,
  };

  assert.equal(doesSnapshotMatchParams(entry, baseParams), true);
  assert.equal(
    doesSnapshotMatchParams(entry, { ...baseParams, from: '2024-01', to: '2024-12' }),
    false,
  );
  assert.equal(
    doesSnapshotMatchParams(entry, { ...baseParams, mode: 'export', flow: 'export' }),
    false,
  );
  assert.equal(doesSnapshotMatchParams(entry, { ...baseParams, monthDetail: false }), false);
  assert.equal(
    doesSnapshotMatchParams(entry, { ...baseParams, products: ['diesel'] }),
    false,
  );

  // Detecção de snapshot desatualizado (> 24h)
  const nowMs = Date.parse('2026-03-03T12:00:00Z');
  assert.equal(isSnapshotStale('2026-03-01T10:00:00Z', nowMs), true);
  assert.equal(isSnapshotStale('2026-03-03T08:00:00Z', nowMs), false);
});

test('Atalhos de inteligência preservam período/ano escolhido sem travar em 2025', () => {
  assert.equal(MARKET_QUESTION_PRESETS.length, 6);
  assert.ok(AVAILABLE_REFERENCE_YEARS.includes(2026));
  assert.ok(AVAILABLE_REFERENCE_YEARS.includes(2025));
  assert.ok(AVAILABLE_REFERENCE_YEARS.includes(2024));

  for (const preset of MARKET_QUESTION_PRESETS) {
    assert.equal(preset.label.includes('2025'), false, `Atalho ${preset.id} não deve travar rótulo em 2025`);
    const resolved2024 = resolvePresetWithPeriod(preset, '2024-01', '2024-12');
    assert.equal(resolved2024.from, '2024-01');
    assert.equal(resolved2024.to, '2024-12');
    assert.equal(resolved2024.mode, preset.mode);
    assert.equal(resolved2024.family, preset.family);
    assert.deepEqual(resolved2024.products, preset.products);
  }
});

test('Integridade de planilhas importadas: nunca fabrica ano corrente, direção import ou zero em células ausentes', () => {
  assert.equal(parseOptionalNumberBR(''), null);
  assert.equal(parseOptionalNumberBR('-'), null);
  assert.equal(parseOptionalNumberBR('N/A'), null);
  assert.equal(parseOptionalNumberBR('1.234,56'), 1234.56);
  assert.equal(detectProductFromTextStrict('ITEM DESCONHECIDO SEM NCM'), null);
  assert.equal(detectProductFromTextStrict('2710.19.21 Diesel'), 'diesel');

  // Planilha incompleta: sem coluna de ano, sem coluna de direção, FOB vazio e URF desconhecida
  const incomplete = parseUploadedSpreadsheetRows({
    headers: ['Pais', 'Produto', 'URF', 'Peso_kg', 'FOB_USD'],
    rawObjects: [
      {
        Pais: 'Estados Unidos',
        Produto: '2710.19.21 Diesel',
        URF: 'RECINTO DESCONHECIDO TESTE',
        Peso_kg: '500000',
        FOB_USD: '',
      },
    ],
    fileName: 'amostra_incompleta.csv',
    sourceHint: 'comex_csv',
  });

  assert.equal(incomplete.ok, true);
  if (incomplete.ok) {
    assert.equal(incomplete.rows.length, 1);
    const r = incomplete.rows[0];
    // Jamais atribui o ano corrente quando período está ausente
    assert.equal(r.year, 0);
    assert.equal(r.periodStatus, 'indeterminate');
    assert.equal(r.periodLabel, 'Período não informado');
    // Jamais classifica automaticamente como import quando direção está ausente
    assert.equal(r.flow, 'indeterminate');
    assert.equal(r.directionStatus, 'indeterminate');
    // Jamais substitui FOB ausente por zero como se fosse valor válido
    assert.equal(r.fobMissing, true);
    assert.equal(r.netKgMissing, false);
    // URF desconhecida permanece sem coordenadas artificiais
    assert.equal(r.brazilPosition, undefined);
    assert.equal(r.geographicStatus, 'indeterminate');
    // Deve emitir avisos claros ao usuário
    assert.ok(incomplete.validationWarnings.some((w) => w.includes('sem período de referência')));
    assert.ok(incomplete.validationWarnings.some((w) => w.includes('sem direção comercial')));
    assert.ok(incomplete.validationWarnings.some((w) => w.includes('sem valor FOB')));
  }

  // Quando o usuário declara período e direção opcionalmente, eles são aplicados com rastreabilidade
  const withOverrides = parseUploadedSpreadsheetRows({
    headers: ['Pais', 'Produto', 'URF', 'Peso_kg', 'FOB_USD'],
    rawObjects: [
      {
        Pais: 'Estados Unidos',
        Produto: '2710.19.21 Diesel',
        URF: 'PORTO DE SUAPE',
        Peso_kg: '500000',
        FOB_USD: '400000',
      },
    ],
    fileName: 'amostra_declarada.csv',
    sourceHint: 'comex_csv',
    referencePeriod: '2024-06',
    flowDirection: 'export',
  });

  assert.equal(withOverrides.ok, true);
  if (withOverrides.ok) {
    const r = withOverrides.rows[0];
    assert.equal(r.year, 2024);
    assert.equal(r.month, 6);
    assert.equal(r.periodLabel, '2024-06');
    assert.equal(r.periodStatus, 'user_override');
    assert.equal(r.flow, 'export');
    assert.equal(r.directionStatus, 'user_override');
    assert.equal(r.fobMissing, false);
    assert.equal(r.geographicStatus, 'urf_matched');
  }
});

test('Síntese factual determinística calcula CR3, saldo comparativo e ignora Bunker não aditivo', () => {
  const mkRow = (overrides: Partial<TradeFlowRecord>): TradeFlowRecord => ({
    id: 'r',
    source: 'comex_api',
    sourceName: 'Comex Stat / MDIC',
    flow: 'import',
    familyId: 'fuels',
    productId: 'diesel',
    year: 2025,
    month: 1,
    periodLabel: '2025-01',
    country: 'Rússia',
    urf: 'PORTO DE SANTOS',
    via: 'MARITIMA',
    netKg: 100_000_000,
    volumeBbl: 0,
    fobUsd: 60_000_000,
    fobPerBbl: 0,
    mappedTerminal: 'URF Santos',
    mappedRefinery: 'Indisponível',
    probableGrade: 'Outro / Em Investigação',
    gradeConfidence: 'Investigação complementar',
    gradeRationale: 'Teste',
    ...overrides,
  });

  const rows: TradeFlowRecord[] = [
    mkRow({ id: '1', country: 'Rússia', fobUsd: 60_000_000, netKg: 100_000_000, urf: 'PORTO DE SANTOS' }),
    mkRow({ id: '2', country: 'Estados Unidos', fobUsd: 30_000_000, netKg: 50_000_000, urf: 'PORTO DE SUAPE' }),
    mkRow({ id: '3', country: 'Índia', fobUsd: 10_000_000, netKg: 15_000_000, urf: 'PORTO DE PARANAGUA' }),
    mkRow({ id: 'b', country: 'Bunker', fobUsd: 999_000_000, netKg: 999_000_000, nonAdditive: true }),
  ];

  const summary = buildDeterministicMarketSummary({
    rows,
    mode: 'import',
    periodFrom: '2025-01',
    periodTo: '2025-12',
  });
  assert.equal(summary.length, 3);
  assert.ok(summary[1].text.includes('Rússia lidera o recorte com 60.0%'));
  assert.ok(summary[1].text.includes('100.0% do total observado'));
  assert.ok(summary[2].text.includes('PORTO DE SANTOS'));
  assert.ok(summary[2].text.includes('não comprova terminal físico'));

  const compSummary = buildDeterministicMarketSummary({
    rows: [
      mkRow({ id: 'imp', flow: 'import', fobUsd: 20_000_000, netKg: 20_000_000 }),
      mkRow({ id: 'exp', flow: 'export', fobUsd: 50_000_000, netKg: 60_000_000 }),
    ],
    mode: 'comparative',
    periodFrom: '2025-01',
    periodTo: '2025-12',
  });
  assert.ok(compSummary[0].text.includes('superávit comercial observado'));

  const zeroSummary = buildDeterministicMarketSummary({
    rows: [],
    mode: 'import',
    periodFrom: '2025-01',
    periodTo: '2025-12',
    status: 'zero_observed',
  });
  assert.equal(zeroSummary.length, 1);
  assert.ok(zeroSummary[0].label.includes('Sem operações'));
});

test('Série temporal ordena períodos cronologicamente, ignora períodos indeterminados e separa import/export', () => {
  const mkRow = (
    id: string,
    month: number,
    flow: 'import' | 'export',
    fobUsd: number,
    netKg: number,
    nonAdditive = false,
  ): TradeFlowRecord => ({
    id,
    source: 'comex_api',
    flow,
    familyId: 'fuels',
    productId: 'diesel',
    year: 2025,
    month,
    periodLabel: `2025-${String(month).padStart(2, '0')}`,
    country: 'Estados Unidos',
    urf: 'PORTO DE SANTOS',
    via: 'MARITIMA',
    netKg,
    volumeBbl: 0,
    fobUsd,
    fobPerBbl: 0,
    mappedTerminal: 'URF Santos',
    mappedRefinery: 'Indisponível',
    probableGrade: 'Outro / Em Investigação',
    gradeConfidence: 'Investigação complementar',
    gradeRationale: 'Teste',
    nonAdditive,
  });

  const indeterminatePeriodRow: TradeFlowRecord = {
    ...mkRow('indet', 1, 'import', 5_000_000, 5_000_000),
    year: 0,
    month: undefined,
    periodLabel: 'Período não informado',
    periodStatus: 'indeterminate',
  };

  const series = buildTimeSeriesData([
    mkRow('m3', 3, 'import', 15_000_000, 20_000_000),
    mkRow('m1-imp', 1, 'import', 10_000_000, 12_000_000),
    mkRow('m1-exp', 1, 'export', 4_000_000, 5_000_000),
    mkRow('m1-bunk', 1, 'export', 500_000_000, 500_000_000, true),
    indeterminatePeriodRow,
  ]);

  assert.equal(series.length, 2);
  assert.equal(series[0].period, '2025-01');
  assert.equal(series[0].importFobM, 10);
  assert.equal(series[0].exportFobM, 4);
  assert.equal(series[0].importKt, 12);
  assert.equal(series[0].exportKt, 5);
  assert.equal(series[1].period, '2025-03');
});

test('Classif/RFB, selos de proveniência e regra de não fabricação (Não confirmado)', () => {
  assert.equal(NCM_CATALOG_METADATA.version, '2026.12-gecex948');
  assert.ok(NCM_CATALOG_METADATA.classifPageUrl.includes('receitafederal'));
  assert.equal(NOT_CONFIRMED_LABEL, 'Não confirmado');

  const validStamps = new Set(Object.keys(PROVENANCE_STAMP_META));
  assert.deepEqual([...validStamps].sort(), [
    'ESTIMATIVA DOCUMENTADA',
    'FATO CONFIRMADO',
    'HIPÓTESE A VERIFICAR',
  ]);

  // Gasolina 2710.12.59 não é equiparada automaticamente à Gasolina A
  assert.equal(ENERGY_PRODUCTS.gasoline.name.startsWith('Gasolina A'), false);
  assert.ok(ENERGY_PRODUCTS.gasoline.name.includes('2710.12.59'));
  assert.ok((ENERGY_PRODUCTS.gasoline.methodologicalWarning || '').includes('Gasolina A'));

  // GLP documenta critério de agrupamento e exclusão de olefinas
  assert.ok((ENERGY_PRODUCTS.lpg.methodologicalWarning || '').includes('2711.19.10'));
  assert.ok(ENERGY_PRODUCTS.lpg.description.includes('2711.14'));

  // Todos os corredores globais, gargalos, TITR e fontes públicas carregam fonte com URL e selo
  for (const c of GLOBAL_COUNTRY_CORRIDORS) {
    assert.ok(c.sourceUrl?.startsWith('https://'), `Corredor ${c.id} sem sourceUrl`);
    assert.ok(
      c.provenanceStamp && validStamps.has(c.provenanceStamp),
      `Corredor ${c.id} sem selo válido`,
    );
    assert.ok(c.referenceDate.length >= 4, `Corredor ${c.id} sem data de corte`);
    assert.ok((c.unit || '').length > 0, `Corredor ${c.id} sem unidade`);
  }
  for (const cp of MARITIME_CHOKEPOINTS) {
    assert.ok(cp.sourceUrl?.startsWith('https://'), `Chokepoint ${cp.id} sem sourceUrl`);
    assert.ok(
      cp.provenanceStamp && validStamps.has(cp.provenanceStamp),
      `Chokepoint ${cp.id} sem selo válido`,
    );
  }
  for (const n of TITR_NODES) {
    assert.ok(n.sourceUrl?.startsWith('https://'), `TITR node ${n.id} sem sourceUrl`);
    assert.ok(
      n.provenanceStamp && validStamps.has(n.provenanceStamp),
      `TITR node ${n.id} sem selo válido`,
    );
  }
  for (const r of TITR_ROUTES) {
    assert.ok(r.sourceUrl?.startsWith('https://'), `TITR route ${r.id} sem sourceUrl`);
    assert.ok(
      r.provenanceStamp && validStamps.has(r.provenanceStamp),
      `TITR route ${r.id} sem selo válido`,
    );
  }
  for (const a of ASSAY_TABLE) {
    assert.ok(a.sourceUrl?.startsWith('https://'));
    assert.ok(a.provenanceStamp && validStamps.has(a.provenanceStamp));
  }
  for (const alt of NON_KEBCO_ALTERNATIVES) {
    assert.ok(alt.sourceUrl?.startsWith('https://'));
    assert.ok(alt.provenanceStamp && validStamps.has(alt.provenanceStamp));
  }
  for (const ref of BRAZIL_REFINERIES) {
    assert.ok(ref.sourceUrl?.startsWith('https://'));
    assert.ok(ref.provenanceStamp && validStamps.has(ref.provenanceStamp));
  }
  for (const sc of SCENARIOS_2035) {
    assert.ok(sc.sourceUrl?.startsWith('https://'));
    assert.ok(sc.provenanceStamp && validStamps.has(sc.provenanceStamp));
  }
  for (const bn of BOTTLENECKS_LIST) {
    assert.ok(bn.sourceUrl?.startsWith('https://'));
    assert.ok(bn.provenanceStamp && validStamps.has(bn.provenanceStamp));
  }
  for (const src of PUBLIC_DATA_SOURCES) {
    assert.ok(src.url.startsWith('https://'));
    assert.ok(src.provenanceStamp && validStamps.has(src.provenanceStamp));
  }
});

test('Mapa local: Leaflet + GeoJSON IBGE/Natural Earth empacotados sem dependência do Google Maps', () => {
  const ibgePath = path.resolve(process.cwd(), 'src', 'data', 'geo', 'ibgeBrazilUf.json');
  const worldPath = path.resolve(process.cwd(), 'src', 'data', 'geo', 'worldCountries110m.json');
  assert.equal(fs.existsSync(ibgePath), true, 'GeoJSON IBGE das UFs deve estar empacotado localmente');
  assert.equal(fs.existsSync(worldPath), true, 'GeoJSON mundial Natural Earth deve estar empacotado localmente');

  const ibge = JSON.parse(fs.readFileSync(ibgePath, 'utf8'));
  const world = JSON.parse(fs.readFileSync(worldPath, 'utf8'));
  assert.equal(ibge.type, 'FeatureCollection');
  assert.equal(ibge.features.length, 27, 'IBGE Malhas v3 deve conter as 27 UFs brasileiras');
  assert.equal(world.type, 'FeatureCollection');
  assert.ok(world.features.length >= 150, 'Malha mundial empacotada deve conter países globais');

  const mapSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src', 'components', 'CorridorMap.tsx'),
    'utf8',
  );
  assert.ok(mapSource.includes("from 'leaflet'"), 'CorridorMap deve usar Leaflet empacotado');
  assert.equal(mapSource.includes('@vis.gl/react-google-maps'), false);
  assert.equal(mapSource.includes('maps.googleapis.com'), false);
  assert.equal(mapSource.includes('VITE_GOOGLE_MAPS_API_KEY'), false);

  const appSource = fs.readFileSync(path.resolve(process.cwd(), 'src', 'App.tsx'), 'utf8');
  assert.equal(appSource.includes('VITE_GOOGLE_MAPS_API_KEY'), false);
  assert.equal(appSource.includes('gm_authFailure'), false);
});

test('Identidade da tríade e metadados públicos consistentes sem arquivos privados em public/', () => {
  const metadata = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'metadata.json'), 'utf8'),
  );
  assert.equal(metadata.name, 'Observatório dos Fluxos Energéticos Brasil');
  assert.ok(metadata.description.includes('TITR/KEBCO'));

  assert.equal(ECOSYSTEM_PILLARS.length, 3);
  assert.ok(ECOSYSTEM_PILLARS[0].scope.toLowerCase().includes('exploração e produção'));
  assert.ok(ECOSYSTEM_PILLARS[1].scope.toLowerCase().includes('terminais internos'));
  assert.ok(ECOSYSTEM_PILLARS[2].scope.toLowerCase().includes('corredores internacionais'));

  const publicAssetsDir = path.resolve(process.cwd(), 'public', 'assets');
  assert.equal(fs.existsSync(publicAssetsDir), false, 'public/assets não deve conter arquivos privados');
});

test('Organização editorial modular: mais recentes primeiro, publicados separados e zero numeração sequencial pública', () => {
  assert.equal(STUDIES_REGISTRY.length, 4);
  assert.equal(PUBLISHED_STUDIES.length, 4);
  assert.equal(IN_DEVELOPMENT_STUDIES.length, 0);

  // Ordenação decrescente por data de publicação (mais recentes primeiro)
  assert.deepEqual(
    PUBLISHED_STUDIES.map((s) => s.id),
    ['asia_lng_roadmap', 'atlantic_waf_roadmap', 'fuels_refining_roadmap', 'titr_kebco'],
  );
  for (let i = 0; i < PUBLISHED_STUDIES.length - 1; i += 1) {
    const curr = PUBLISHED_STUDIES[i].publicationDate;
    const next = PUBLISHED_STUDIES[i + 1].publicationDate;
    assert.ok(curr && next && curr >= next, 'Estudos publicados devem estar em ordem decrescente');
  }

  // Todos os 4 cadernos publicados possuem DOI, URL e citação verificados
  for (const s of PUBLISHED_STUDIES) {
    assert.equal(s.status, 'published');
    assert.ok(s.doi && s.doi.startsWith('10.5281/zenodo.'));
    assert.ok(s.doiUrl && s.doiUrl.startsWith('https://doi.org/10.5281/zenodo.'));
    assert.ok(s.citation && s.citation.includes(s.doi));
  }

  // Estudo padrão na URL acompanha o estudo publicado mais recente
  assert.equal(DEFAULT_SHAREABLE_STATE.study, 'asia_lng_roadmap');

  // Referências internas legadas preservadas apenas para rastreabilidade interna
  for (const s of STUDIES_REGISTRY) {
    assert.ok(s.legacyInternalRef.startsWith('Estudo 0'));
    assert.equal(s.title.includes('Estudo 0'), false);
    assert.equal(s.shortTitle.includes('Estudo 0'), false);
  }

  // Etiquetas temáticas não rígidas e filtros funcionam
  assert.ok(ALL_STUDY_TAGS.length >= 8);
  const lngStudies = filterStudiesCatalog(STUDIES_REGISTRY, { productId: 'lng' });
  assert.ok(lngStudies.some((s) => s.id === 'atlantic_waf_roadmap'));
  assert.ok(lngStudies.some((s) => s.id === 'asia_lng_roadmap'));
  const namibiaMatches = filterStudiesCatalog(STUDIES_REGISTRY, { query: 'Namíbia' });
  assert.deepEqual(
    namibiaMatches.map((s) => s.id),
    ['atlantic_waf_roadmap'],
  );

  // Auditoria de interface pública: nenhuma menção a "Estudo 01..04" ou "Estudos 0" em telas/rodapé/HTML
  const publicFilesToAudit = [
    'src/App.tsx',
    'src/components/StudiesHubView.tsx',
    'src/components/AsiaCorridorStudyModule.tsx',
    'src/components/WestAfricaStudyModule.tsx',
    'src/components/IntegratedIntelligencePanel.tsx',
    'src/components/TitrModuleView.tsx',
    'src/components/GlobalCorridorsView.tsx',
    'src/components/CorridorMap.tsx',
    'src/data/globalCorridors.ts',
    'src/data/titrData.ts',
    'index.html',
  ];
  const forbiddenPattern = /\bEstudos?\s+0[1-4]\b/i;
  for (const relPath of publicFilesToAudit) {
    const content = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
    assert.equal(
      forbiddenPattern.test(content),
      false,
      `Arquivo público ${relPath} ainda contém numeração sequencial de estudo`,
    );
  }
});

test('Base verificada Atlântico Sul & África Ocidental: 16 séries exatas, ausência Namíbia e trilha Libéria', () => {
  assert.equal(WEST_AFRICA_VERIFIED_SERIES.length, 16);

  const crudeImports = filterWestAfricaVerifiedSeries({ productId: 'crude_oil', flow: 'import' });
  const lngImports = filterWestAfricaVerifiedSeries({ productId: 'lng', flow: 'import' });
  const crudeExports = filterWestAfricaVerifiedSeries({ productId: 'crude_oil', flow: 'export' });
  const lngExports = filterWestAfricaVerifiedSeries({ productId: 'lng', flow: 'export' });

  assert.equal(crudeImports.length, 9);
  assert.equal(lngImports.length, 4);
  assert.equal(crudeExports.length, 2);
  assert.equal(lngExports.length, 1);

  const totalCrudeImportTons = crudeImports.reduce((acc, r) => acc + r.totalTons, 0);
  const totalLngImportTons = lngImports.reduce((acc, r) => acc + r.totalTons, 0);
  assert.equal(totalCrudeImportTons, 34_228_936);
  assert.equal(totalLngImportTons, 4_834_343);

  for (const row of WEST_AFRICA_VERIFIED_SERIES) {
    assert.equal(row.provenanceStamp, 'FATO CONFIRMADO');
    assert.ok(row.sourceUrl.includes('25509997'));
  }

  assert.equal(WEST_AFRICA_DOCUMENTED_ABSENCE.country, 'Namíbia');
  assert.equal(WEST_AFRICA_DOCUMENTED_ABSENCE.comexCountryCode, '507');
  assert.equal(WEST_AFRICA_DOCUMENTED_ABSENCE.commercialStamp, 'FATO CONFIRMADO');
  assert.ok(WEST_AFRICA_DOCUMENTED_ABSENCE.statusLabel.toLowerCase().includes('ausência'));
  assert.ok(WEST_AFRICA_AUDIT_TRAIL_NOTES.some((n) => n.country === 'Libéria'));
});

test('Base analítica compartilhada: eixos bilaterais, recorte de 4 refinarias (instalada vs. projetada) e exclusão de bunker', () => {
  const mkRow = (overrides: Partial<TradeFlowRecord>): TradeFlowRecord => ({
    id: 'cs-1',
    source: 'comex_api',
    sourceName: 'Comex Stat / MDIC',
    flow: 'import',
    familyId: 'crude',
    productId: 'crude_oil',
    year: 2025,
    periodLabel: '2025',
    country: 'Nigéria',
    urf: 'PORTO DE SANTOS',
    via: 'MARITIMA',
    netKg: 2_000_000_000,
    volumeBbl: 0,
    fobUsd: 1_100_000_000,
    fobPerBbl: 0,
    mappedTerminal: 'URF Santos',
    mappedRefinery: 'Indisponível',
    probableGrade: 'Outro / Em Investigação',
    gradeConfidence: 'Investigação complementar',
    gradeRationale: 'Teste',
    ...overrides,
  });

  const sampleFlows: TradeFlowRecord[] = [
    mkRow({ id: 'ng-crude', country: 'Nigéria', flow: 'import', productId: 'crude_oil', netKg: 2_000_000_000, fobUsd: 1_100_000_000 }),
    mkRow({ id: 'cn-exp', country: 'China', flow: 'export', productId: 'crude_oil', netKg: 5_000_000_000, fobUsd: 2_600_000_000 }),
    mkRow({ id: 'bunker-skip', country: 'Singapura', flow: 'export', productId: 'bunker', nonAdditive: true, netKg: 9_000_000_000, fobUsd: 9_000_000_000 }),
  ];

  // Snapshots ao vivo por corredor × produto × sentido excluem bunker não aditivo
  const snapshots = buildCorridorLiveSnapshots(sampleFlows, {
    productId: 'all',
    regionId: 'all',
    countryQuery: '',
  });
  assert.equal(snapshots.some((s) => s.topCountry === 'Singapura'), false);
  const wafSnap = snapshots.find(
    (s) => s.regionId === 'west_africa_south_atlantic' && s.productId === 'crude_oil' && s.flow === 'import',
  );
  assert.ok(wafSnap);
  assert.equal(wafSnap.tons, 2_000_000);
  const asiaSnap = snapshots.find(
    (s) => s.regionId === 'east_asia' && s.productId === 'crude_oil' && s.flow === 'export',
  );
  assert.ok(asiaSnap);
  assert.equal(asiaSnap.tons, 5_000_000);

  // Cruzamento 3 eixos: rótulos bilaterais explícitos + recorte selecionado de 4 refinarias
  const ctx: LiveQueryContextMeta = {
    sourceKind: 'comex_api',
    sourceName: 'Comex Stat / MDIC (consulta direta à API oficial)',
    requestState: 'ok',
    executedQuery: {
      mode: 'comparative',
      family: 'crude',
      selectedProducts: ['crude_oil'],
      from: '2025-01',
      to: '2025-12',
      monthDetail: false,
    },
    fetchedAt: '2026-12-22T10:00:00Z',
    isSnapshotFallback: false,
    snapshotSavedAt: null,
    isStaleSnapshot: false,
  };

  const tri = buildTriAxisCrossAnalysis(sampleFlows, 'Comparativo · 2025-01 a 2025-12', ctx);
  assert.equal(
    tri.brazilAtlanticAfricaImports.axisTitle,
    '1. Importações brasileiras de petróleo e GNL da África Atlântica',
  );
  assert.equal(tri.brazilAtlanticAfricaImports.historicalCrudeImportTons, 34_228_936);
  assert.equal(tri.brazilAtlanticAfricaImports.historicalLngImportTons, 4_834_343);
  assert.equal(tri.brazilAtlanticAfricaImports.liveCrudeImportTons, 2_000_000);
  assert.equal(tri.brazilAtlanticAfricaImports.liveCrudeState, 'observed');
  // GNL não foi consultado (family: 'crude', selectedProducts: ['crude_oil']) -> not_queried e null
  assert.equal(tri.brazilAtlanticAfricaImports.liveLngState, 'not_queried');
  assert.equal(tri.brazilAtlanticAfricaImports.liveLngImportTons, null);

  assert.equal(
    tri.selectedBrazilianRefineries.axisTitle,
    '2. Recorte selecionado de 4 refinarias brasileiras',
  );
  assert.equal(tri.selectedBrazilianRefineries.refineryCount, 4);
  assert.equal(tri.selectedBrazilianRefineries.installedCapacityTotalBpd, null);
  assert.ok(tri.selectedBrazilianRefineries.installedCapacitySummaryLabel.includes(NOT_CONFIRMED_LABEL));
  assert.equal(tri.selectedBrazilianRefineries.projectedCapacityTotalBpd, 1_084_000);
  assert.ok(tri.selectedBrazilianRefineries.refineryCargoAllocationStatus.includes(NOT_CONFIRMED_LABEL));
  // RNEST meta 2030 (Trem 2) marcada como HIPÓTESE A VERIFICAR e cada refinaria tem fonte/data própria
  const rnest = tri.selectedBrazilianRefineries.refineries.find((r) => r.id === 'rnest');
  assert.ok(rnest);
  assert.equal(rnest.installedCapacityBpd, null);
  assert.equal(rnest.provenanceStamp, 'HIPÓTESE A VERIFICAR');
  for (const ref of tri.selectedBrazilianRefineries.refineries) {
    assert.ok(ref.sourceUrl.startsWith('https://'));
    assert.ok(ref.projectedCapacityDate.length >= 4);
    assert.ok(ref.installedCapacityLabel.includes(NOT_CONFIRMED_LABEL));
  }

  assert.equal(
    tri.brazilExportsToAsia.axisTitle,
    '3. Exportações brasileiras para mercados asiáticos',
  );
  assert.equal(tri.brazilExportsToAsia.liveState, 'observed');
  assert.equal(tri.brazilExportsToAsia.liveCrudeExportTons, 5_000_000);
  assert.equal(tri.brazilExportsToAsia.dedicatedStudyStatus, 'published');
  assert.equal(tri.brazilExportsToAsia.dedicatedStudyDoi, '10.5281/zenodo.25735784');
  assert.equal(tri.brazilExportsToAsia.dedicatedDatasetDoi, '10.5281/zenodo.25735794');
  assert.equal(tri.brazilExportsToAsia.historicalCrudeExportTons, 495_241_496);
  assert.equal(tri.brazilExportsToAsia.recent2026M11CrudeExportTons, 66_083_095);
  assert.equal(tri.brazilExportsToAsia.recent2026M11WorldSharePct, 63.12);
  assert.equal(tri.brazilExportsToAsia.stamp, 'FATO CONFIRMADO');
  assert.ok(tri.methodologicalGuardrails.length >= 4);
});

test('Integridade analítica em crossStudyAnalytics: diferencia complete_empty, partial_coverage, source_error, not_queried e nunca transforma ausência em zero', () => {
  const mkMissingRow = (overrides: Partial<TradeFlowRecord>): TradeFlowRecord => ({
    id: 'm1',
    source: 'comex_api',
    sourceName: 'Comex Stat / MDIC',
    flow: 'import',
    familyId: 'crude',
    productId: 'crude_oil',
    year: 2025,
    periodLabel: '2025',
    country: 'Angola',
    urf: 'PORTO DE SANTOS',
    via: 'MARITIMA',
    netKg: 0,
    netKgMissing: true,
    volumeBbl: 0,
    fobUsd: 0,
    fobMissing: true,
    fobPerBbl: 0,
    mappedTerminal: 'URF Santos',
    mappedRefinery: 'Indisponível',
    probableGrade: 'Outro / Em Investigação',
    gradeConfidence: 'Investigação complementar',
    gradeRationale: 'Teste',
    ...overrides,
  });

  const fullCrudeContext: LiveQueryContextMeta = {
    sourceKind: 'comex_api',
    sourceName: 'Comex Stat / MDIC',
    requestState: 'ok',
    executedQuery: {
      mode: 'comparative',
      family: 'crude',
      selectedProducts: ['crude_oil'],
      from: '2025-01',
      to: '2025-12',
      monthDetail: false,
    },
    fetchedAt: '2026-12-22T12:00:00Z',
    isSnapshotFallback: false,
    snapshotSavedAt: null,
    isStaleSnapshot: false,
  };

  // 1. Consulta completa sem registros -> complete_empty
  assert.equal(doesExecutedQueryCover(fullCrudeContext.executedQuery, 'crude_oil', 'import'), true);
  assert.equal(doesExecutedQueryCover(fullCrudeContext.executedQuery, 'lng', 'import'), false);
  const emptyRes = resolveBilateralAxisState({
    context: fullCrudeContext,
    requiredProduct: 'crude_oil',
    requiredFlow: 'import',
    matchedRows: [],
  });
  assert.equal(emptyRes.state, 'complete_empty');
  assert.equal(emptyRes.tons, 0);

  // 2. Produto não incluído na consulta efetiva -> not_queried com null
  const notQueriedRes = resolveBilateralAxisState({
    context: fullCrudeContext,
    requiredProduct: 'lng',
    requiredFlow: 'import',
    matchedRows: [],
  });
  assert.equal(notQueriedRes.state, 'not_queried');
  assert.equal(notQueriedRes.tons, null);
  assert.equal(notQueriedRes.fobUsd, null);

  // 3. Erro de fonte -> source_error com null (nunca 0)
  const errCtx: LiveQueryContextMeta = {
    ...fullCrudeContext,
    sourceKind: 'none',
    requestState: 'source_error',
    executedQuery: null,
    errorMessage: 'HTTP_503',
  };
  const errRes = resolveBilateralAxisState({
    context: errCtx,
    requiredProduct: 'crude_oil',
    requiredFlow: 'import',
    matchedRows: [],
  });
  assert.equal(errRes.state, 'source_error');
  assert.equal(errRes.tons, null);
  assert.equal(errRes.fobUsd, null);

  // 4. Cobertura parcial / snapshot antigo sem registros -> partial_coverage com null (nunca 0)
  const staleCtx: LiveQueryContextMeta = {
    ...fullCrudeContext,
    sourceKind: 'comex_snapshot',
    isSnapshotFallback: true,
    isStaleSnapshot: true,
    snapshotSavedAt: '2026-12-10T10:00:00Z',
  };
  const staleEmpty = resolveBilateralAxisState({
    context: staleCtx,
    requiredProduct: 'crude_oil',
    requiredFlow: 'export',
    matchedRows: [],
  });
  assert.equal(staleEmpty.state, 'partial_coverage');
  assert.equal(staleEmpty.tons, null);

  // 5. Registros com netKgMissing e fobMissing preservam null (JAMAIS 0) e sinalizam partial_coverage
  const missingBothRow = mkMissingRow({ id: 'miss-1', netKgMissing: true, fobMissing: true });
  const missingRes = resolveBilateralAxisState({
    context: fullCrudeContext,
    requiredProduct: 'crude_oil',
    requiredFlow: 'import',
    matchedRows: [missingBothRow],
  });
  assert.equal(missingRes.state, 'partial_coverage');
  assert.equal(missingRes.tons, null, 'Massa ausente jamais pode ser convertida em zero');
  assert.equal(missingRes.fobUsd, null, 'FOB ausente jamais pode ser convertido em zero');
  assert.equal(missingRes.missingMassRows, 1);
  assert.equal(missingRes.missingFobRows, 1);

  // 6. Em buildCorridorLiveSnapshots e buildProductFamilySubtotals, massa ausente retorna null e estado partial_coverage
  const missingSnaps = buildCorridorLiveSnapshots(
    [missingBothRow],
    { productId: 'all', regionId: 'all', countryQuery: '' },
    fullCrudeContext,
  );
  assert.equal(missingSnaps.length, 1);
  assert.equal(missingSnaps[0].tons, null);
  assert.equal(missingSnaps[0].fobUsd, null);
  assert.equal(missingSnaps[0].dataState, 'partial_coverage');
  assert.equal(missingSnaps[0].topCountry, NOT_CONFIRMED_LABEL);
  assert.equal(missingSnaps[0].cr3SharePct, null);
});

test('Filtro "Todos os produtos": subtotais separados por família/NCM, bunker não aditivo e CR3/país líder independentes por produto e sentido', () => {
  const mkFlow = (overrides: Partial<TradeFlowRecord>): TradeFlowRecord => ({
    id: 'p',
    source: 'comex_api',
    sourceName: 'Comex Stat / MDIC',
    flow: 'import',
    familyId: 'crude',
    productId: 'crude_oil',
    year: 2025,
    periodLabel: '2025',
    country: 'Nigéria',
    urf: 'PORTO DE SANTOS',
    via: 'MARITIMA',
    netKg: 100_000_000,
    volumeBbl: 0,
    fobUsd: 50_000_000,
    fobPerBbl: 0,
    mappedTerminal: 'URF Santos',
    mappedRefinery: 'Indisponível',
    probableGrade: 'Outro / Em Investigação',
    gradeConfidence: 'Investigação complementar',
    gradeRationale: 'Teste',
    ...overrides,
  });

  const mixedFlows: TradeFlowRecord[] = [
    // Petróleo bruto IMPORTAÇÃO: Nigéria (70%) + Angola (30%) -> líder Nigéria, CR3 100%
    mkFlow({ id: 'c-imp-1', productId: 'crude_oil', familyId: 'crude', flow: 'import', country: 'Nigéria', netKg: 700_000_000, fobUsd: 70_000_000 }),
    mkFlow({ id: 'c-imp-2', productId: 'crude_oil', familyId: 'crude', flow: 'import', country: 'Angola', netKg: 300_000_000, fobUsd: 30_000_000 }),
    // Petróleo bruto EXPORTAÇÃO: China (80%) + Índia (20%) -> líder China (NÃO mistura com importação!)
    mkFlow({ id: 'c-exp-1', productId: 'crude_oil', familyId: 'crude', flow: 'export', country: 'China', netKg: 800_000_000, fobUsd: 80_000_000 }),
    mkFlow({ id: 'c-exp-2', productId: 'crude_oil', familyId: 'crude', flow: 'export', country: 'Índia', netKg: 200_000_000, fobUsd: 20_000_000 }),
    // Diesel IMPORTAÇÃO: Rússia (60%) + Estados Unidos (40%) -> líder Rússia (NÃO soma com bruto!)
    mkFlow({ id: 'd-imp-1', productId: 'diesel', familyId: 'fuels', flow: 'import', country: 'Rússia', netKg: 600_000_000, fobUsd: 60_000_000 }),
    mkFlow({ id: 'd-imp-2', productId: 'diesel', familyId: 'fuels', flow: 'import', country: 'Estados Unidos', netKg: 400_000_000, fobUsd: 40_000_000 }),
    // GNL IMPORTAÇÃO: Estados Unidos (100%)
    mkFlow({ id: 'l-imp-1', productId: 'lng', familyId: 'natural_gas', flow: 'import', country: 'Estados Unidos', netKg: 150_000_000, fobUsd: 90_000_000 }),
    // Bunker (não aditivo — DEVE ser ignorado)
    mkFlow({ id: 'bunk-1', productId: 'bunker', familyId: 'fuels', flow: 'export', country: 'Singapura', nonAdditive: true, netKg: 999_000_000, fobUsd: 999_000_000 }),
  ];

  const subtotals = buildProductFamilySubtotals(mixedFlows, {
    productId: 'all',
    regionId: 'all',
    countryQuery: '',
  });

  // Deve produzir 4 linhas estritamente segregadas: crude(import), crude(export), diesel(import), lng(import)
  assert.equal(subtotals.length, 4);
  assert.equal(subtotals.some((s) => s.productId === 'bunker'), false);

  const crudeImp = subtotals.find((s) => s.productId === 'crude_oil' && s.flow === 'import');
  const crudeExp = subtotals.find((s) => s.productId === 'crude_oil' && s.flow === 'export');
  const dieselImp = subtotals.find((s) => s.productId === 'diesel' && s.flow === 'import');
  const lngImp = subtotals.find((s) => s.productId === 'lng' && s.flow === 'import');

  assert.ok(crudeImp && crudeExp && dieselImp && lngImp);
  assert.equal(crudeImp.tons, 1_000_000);
  assert.equal(crudeImp.topCountry, 'Nigéria');
  assert.equal(crudeImp.topCountrySharePct, 70);
  assert.equal(crudeImp.cr3SharePct, 100);

  assert.equal(crudeExp.tons, 1_000_000);
  assert.equal(crudeExp.topCountry, 'China');
  assert.equal(crudeExp.topCountrySharePct, 80);

  assert.equal(dieselImp.tons, 1_000_000);
  assert.equal(dieselImp.topCountry, 'Rússia');
  assert.equal(dieselImp.topCountrySharePct, 60);

  assert.equal(lngImp.tons, 150_000);
  assert.equal(lngImp.topCountry, 'Estados Unidos');

  // Mesmo no corredor América do Norte, Diesel (IMP) e GNL (IMP) não se somam no buildCorridorLiveSnapshots
  const corridorSnaps = buildCorridorLiveSnapshots(mixedFlows, {
    productId: 'all',
    regionId: 'north_america',
    countryQuery: '',
  });
  assert.equal(corridorSnaps.length, 2);
  assert.deepEqual(
    corridorSnaps.map((c) => `${c.productId}:${c.flow}`).sort(),
    ['diesel:import', 'lng:import'],
  );
});

test('Proveniência de sessão, filtro de país e preparação para hospedagem (sem cache local, deps Google ou fontes externas)', () => {
  // 1. App.tsx não faz fallback silencioso de Comex Stat para uploadedRows
  const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src', 'App.tsx'), 'utf8');
  assert.equal(appSrc.includes('api.length > 0 ? api : uploadedRows'), false);
  assert.ok(appSrc.includes('liveQueryContext'));

  // 2. Filtro de país preservado ao abrir o Observatório a partir do painel integrado e do módulo África Ocidental
  const panelSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src', 'components', 'IntegratedIntelligencePanel.tsx'),
    'utf8',
  );
  assert.ok(panelSrc.includes('country: trimmedCountry || undefined'));
  const wafSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src', 'components', 'WestAfricaStudyModule.tsx'),
    'utf8',
  );
  assert.ok(wafSrc.includes("region: 'west_africa_south_atlantic',\n      country,"));

  // 3. Higiene de repositório e hospedagem
  assert.equal(
    fs.existsSync(path.resolve(process.cwd(), '.gmp_cache')),
    false,
    '.gmp_cache/ deve estar removido',
  );
  const gitignore = fs.readFileSync(path.resolve(process.cwd(), '.gitignore'), 'utf8');
  assert.ok(gitignore.includes('.aistudio/'));
  assert.ok(gitignore.includes('.gmp_cache/'));

  const pkg = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8'));
  assert.equal(Boolean(pkg.dependencies?.['@google/genai']), false);
  assert.equal(Boolean(pkg.dependencies?.['@vis.gl/react-google-maps']), false);

  const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
  assert.equal(html.includes('fonts.googleapis.com'), false);
  assert.equal(html.includes('fonts.gstatic.com'), false);

  const envExample = fs.readFileSync(path.resolve(process.cwd(), '.env.example'), 'utf8');
  assert.equal(envExample.includes('GEMINI_API_KEY'), false);
  assert.equal(envExample.includes('VITE_GOOGLE_MAPS_API_KEY'), false);

  const hostingDocPath = path.resolve(process.cwd(), 'HOSTING_ARCHITECTURE.md');
  assert.equal(fs.existsSync(hostingDocPath), true);
  const hostingDoc = fs.readFileSync(hostingDocPath, 'utf8');
  assert.ok(hostingDoc.includes('/api/comex/flows'));
  assert.ok(hostingDoc.includes('/api/upload/parse'));
});

test('Base verificada Corredor Asiático & Dinâmica de GNL: 27 parceiros (12 ativos + 15 ausências), somas exatas, GNL separado e trilhas Bolívia/Suíça/2709.00.90', () => {
  // 27 parceiros asiáticos monitorados = 12 com registro + 15 com ausência documentada
  assert.equal(ASIA_CRUDE_EXPORT_PARTNERS.length, 12);
  assert.equal(ASIA_DOCUMENTED_ABSENCE_PARTNERS.length, 15);
  assert.equal(
    ASIA_CRUDE_EXPORT_PARTNERS.length + ASIA_DOCUMENTED_ABSENCE_PARTNERS.length,
    27,
  );

  // China, Hong Kong, Macau e Taiwan mantidos estritamente separados
  assert.ok(ASIA_CRUDE_EXPORT_PARTNERS.some((p) => p.country === 'China'));
  assert.ok(ASIA_CRUDE_EXPORT_PARTNERS.some((p) => p.country === 'Taiwan (Formosa)'));
  assert.ok(ASIA_CRUDE_EXPORT_PARTNERS.some((p) => p.country === 'Hong Kong'));
  assert.ok(ASIA_DOCUMENTED_ABSENCE_PARTNERS.some((p) => p.country === 'Macau'));

  // Somas exatas conferidas contra ranking.csv e indicadores.csv (dataset Zenodo 25735794)
  const totalCrudeTons = ASIA_CRUDE_EXPORT_PARTNERS.reduce((acc, r) => acc + r.totalTons, 0);
  const recentCrudeTons = ASIA_CRUDE_EXPORT_PARTNERS.reduce(
    (acc, r) => acc + (r.recent2026M11Tons ?? 0),
    0,
  );
  assert.equal(totalCrudeTons, 495_241_496);
  assert.equal(recentCrudeTons, 66_083_095);

  // Parceiros sem registro em 2026M11 preservam null (jamais zero fabricado)
  for (const name of ['Taiwan (Formosa)', 'Hong Kong', 'Japão']) {
    const row = ASIA_CRUDE_EXPORT_PARTNERS.find((p) => p.country === name);
    assert.ok(row, `${name} deve estar nos 12 parceiros históricos`);
    assert.equal(row.recent2026M11Tons, null, `${name} deve preservar null em 2026M11`);
  }

  // Benchmarks de janela e ausência completa em IMP GNL Ásia 2026M11
  const asiaLngImp2026M11 = ASIA_WINDOW_BENCHMARKS.find((b) => b.id === 'asia_imp_lng_2026M11');
  assert.ok(asiaLngImp2026M11);
  assert.equal(asiaLngImp2026M11.dataState, 'complete_empty');
  assert.equal(asiaLngImp2026M11.tons, null);
  assert.equal(asiaLngImp2026M11.fobUsd, null);

  // Fluxos verificados de GNL mantêm sentidos/escopos separados
  assert.ok(
    ASIA_LNG_VERIFIED_FLOWS.some(
      (r) => r.windowId === '2026M11' && r.scope === 'Mundo' && r.flow === 'import' && r.country === 'Estados Unidos',
    ),
  );
  assert.ok(
    ASIA_LNG_VERIFIED_FLOWS.some(
      (r) => r.windowId === 'total' && r.scope === 'Ásia' && r.flow === 'export' && r.country === 'Índia',
    ),
  );

  // Correlações ONS/MME/Comex Stat (energia.csv)
  assert.equal(ASIA_ENERGY_CORRELATIONS.length, 5);
  const earGen = ASIA_ENERGY_CORRELATIONS.find((c) => c.id === 'corr_ear_geracao');
  assert.ok(earGen);
  assert.equal(earGen.pearsonR, -0.82);
  assert.equal(earGen.pairedMonths, 126);

  // Trilhas de auditoria preservadas sem reclassificação (Bolívia, Suíça e NCM 2709.00.90)
  assert.equal(ASIA_AUDIT_TRAIL_CASES.length, 3);
  assert.ok(ASIA_AUDIT_TRAIL_CASES.some((a) => a.title.includes('Bolívia')));
  assert.ok(ASIA_AUDIT_TRAIL_CASES.some((a) => a.title.includes('Suíça')));
  assert.ok(ASIA_AUDIT_TRAIL_CASES.some((a) => a.ncm === '2709.00.90'));

  // Manifesto de integridade SHA-256 com os 7 CSVs auditados
  assert.equal(ASIA_DATASET_INTEGRITY_FILES.length, 7);
});




