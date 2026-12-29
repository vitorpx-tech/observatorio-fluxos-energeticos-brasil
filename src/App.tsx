import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { ArrowLeft, ExternalLink, Presentation } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ObservatoryView } from './components/ObservatoryView';
import { ECOSYSTEM_PILLARS } from './data/globalCorridors';
import {
  BRAND_IDENTITY,
  ECOSYSTEM_DEEP_LINKS,
  EDITORIAL_DISCLAIMER,
  NCM_CATALOG_METADATA,
} from './data/ncmCatalog';
import { PUBLISHED_STUDIES } from './data/studiesRegistry';
import { httpTradeDataClient } from './lib/tradeDataClient';
import {
  resolvePresetWithPeriod,
  type MarketQuestionPreset,
} from './lib/marketInsights';
import {
  buildShareableSearch,
  DEFAULT_SHAREABLE_STATE,
  parseShareableUrlStateWithValidation,
  type StudySlotId,
} from './lib/urlState';
import type { LiveQueryContextMeta } from './lib/crossStudyAnalytics';
import type {
  CameraPresetId,
  ComexQueryMode,
  ComexQueryResponse,
  CorridorModalType,
  CorridorRegionId,
  EnergyProductId,
  FamilyFilterId,
  GlobalCountryCorridor,
  IndustrialProductionRow,
  InvestigativeDossierDoc,
  MaritimeChokepoint,
  SavedDatasetDoc,
  TradeFlowRecord,
  UploadParseResponse,
  WorkspaceTab,
} from './types/observatory';

// Carregamento sob demanda das demais abas e do modo Apresentação para reduzir o bundle inicial
const GlobalCorridorsView = React.lazy(() =>
  import('./components/GlobalCorridorsView').then((m) => ({ default: m.GlobalCorridorsView })),
);
const StudiesHubView = React.lazy(() =>
  import('./components/StudiesHubView').then((m) => ({ default: m.StudiesHubView })),
);
const SourcesUploadView = React.lazy(() =>
  import('./components/SourcesUploadView').then((m) => ({ default: m.SourcesUploadView })),
);
const DossiersCloudView = React.lazy(() =>
  import('./components/DossiersCloudView').then((m) => ({ default: m.DossiersCloudView })),
);
const PresentationMode = React.lazy(() =>
  import('./components/PresentationMode').then((m) => ({ default: m.PresentationMode })),
);

type FirebaseModule = typeof import('./lib/firebase');
let firebaseModulePromise: Promise<FirebaseModule> | null = null;
function loadFirebaseModule(): Promise<FirebaseModule> {
  if (!firebaseModulePromise) {
    firebaseModulePromise = import('./lib/firebase');
  }
  return firebaseModulePromise;
}

export interface ComexFallbackNotice {
  savedAt: string;
  isStale: boolean;
  reason: string;
  snapshotHash?: string;
  origin?: 'local' | 'embedded';
}

function cameraPresetForRegion(regionId: CorridorRegionId): CameraPresetId {
  switch (regionId) {
    case 'east_asia':
    case 'south_southeast_asia':
    case 'oceania':
      return 'asia_pacific';
    case 'middle_east_gulf':
    case 'north_africa_med':
      return 'middle_east_suez';
    case 'middle_corridor_caspian':
      return 'middle_corridor';
    case 'russia_eurasia':
      return 'transcontinental';
    case 'west_africa_south_atlantic':
    case 'europe':
      return 'atlantic_flows';
    case 'north_america':
    case 'latam_caribbean':
      return 'americas_cone_sul';
    default:
      return 'brazil_global';
  }
}

function cameraPresetForChokepoint(chokepoint: MaritimeChokepoint): CameraPresetId {
  switch (chokepoint.id) {
    case 'panama_canal':
      return 'americas_cone_sul';
    case 'suez_canal':
    case 'hormuz_strait':
    case 'bab_el_mandeb':
      return 'middle_east_suez';
    case 'malacca_strait':
      return 'asia_pacific';
    case 'bosphorus_strait':
    case 'dardanelles_strait':
      return 'ceyhan_hub';
    case 'gibraltar_strait':
    case 'cape_of_good_hope':
      return 'atlantic_flows';
    default:
      return 'brazil_global';
  }
}

function readInitialUrlState() {
  if (typeof window === 'undefined') {
    return { state: DEFAULT_SHAREABLE_STATE, warnings: [] as string[] };
  }
  return parseShareableUrlStateWithValidation(window.location.search);
}

const TabLoadingFallback: React.FC<{ label: string }> = ({ label }) => (
  <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-xs text-slate-500">
    Carregando {label}...
  </div>
);

export default function App() {
  const initialUrlParsed = useMemo(() => readInitialUrlState(), []);
  const initialUrl = initialUrlParsed.state;

  const [activeTab, setActiveTab] = useState<WorkspaceTab>(initialUrl.tab);
  const [urlWarnings, setUrlWarnings] = useState<string[]>(initialUrlParsed.warnings);
  const [presentationOpen, setPresentationOpen] = useState(false);

  // Estado Comex Stat: inicializado via URL compartilhável ou padrão (Importação 3 famílias)
  const [mode, setMode] = useState<ComexQueryMode>(initialUrl.mode);
  const [family, setFamily] = useState<FamilyFilterId>(initialUrl.family);
  const [selectedProducts, setSelectedProducts] = useState<EnergyProductId[]>(initialUrl.products);
  const [periodFrom, setPeriodFrom] = useState(initialUrl.from);
  const [periodTo, setPeriodTo] = useState(initialUrl.to);
  const [monthDetail, setMonthDetail] = useState(initialUrl.monthDetail);
  const [includePreviousPeriod, setIncludePreviousPeriod] = useState(
    initialUrl.includePreviousPeriod,
  );
  const [comexData, setComexData] = useState<ComexQueryResponse | null>(null);
  const [comexLoading, setComexLoading] = useState(false);
  const [comexError, setComexError] = useState<string | null>(null);
  const [comexFallbackNotice, setComexFallbackNotice] = useState<ComexFallbackNotice | null>(null);

  // Navegação espacial do mapa global centrado no Brasil, filtros públicos adicionais & estudo ativo
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>(
    initialUrl.region !== 'all' ? cameraPresetForRegion(initialUrl.region) : 'brazil_global',
  );
  const [highlightedCorridorId, setHighlightedCorridorId] = useState<string | null>(null);
  const [highlightedChokepointId, setHighlightedChokepointId] = useState<string | null>(null);
  const [regionFilter, setRegionFilter] = useState<CorridorRegionId | 'all'>(initialUrl.region);
  const [modalFilter, setModalFilter] = useState<CorridorModalType | 'all'>(initialUrl.modal);
  const [searchQuery, setSearchQuery] = useState<string>(initialUrl.country);
  const [activeStudy, setActiveStudy] = useState<StudySlotId>(initialUrl.study);

  // Estado das planilhas importadas (separando fluxos comerciais, produção ANP/EPE e recorte não aditivo de Bunker)
  const [uploadedRows, setUploadedRows] = useState<TradeFlowRecord[]>([]);
  const [uploadedProductionRows, setUploadedProductionRows] = useState<IndustrialProductionRow[]>(
    [],
  );
  const [uploadedBunkerRows, setUploadedBunkerRows] = useState<TradeFlowRecord[]>([]);
  const [uploadedLabel, setUploadedLabel] = useState<string | null>(null);

  // Estado Firebase Auth & Firestore (carregado sob demanda — leitura pública nunca bloqueada)
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(true);
  const [firebaseConfigured, setFirebaseConfigured] = useState(true);
  const [datasets, setDatasets] = useState<SavedDatasetDoc[]>([]);
  const [dossiers, setDossiers] = useState<InvestigativeDossierDoc[]>([]);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [prefillDossierRow, setPrefillDossierRow] = useState<TradeFlowRecord | null>(null);
  const authSubscribedRef = useRef(false);
  const authUnsubRef = useRef<(() => void) | null>(null);

  // Sincronização limpa de parâmetros analíticos públicos na URL (nunca expõe dados privados, dossiês ou bunker)
  const shareableState = useMemo(
    () => ({
      tab: activeTab,
      mode,
      family,
      products: selectedProducts,
      from: periodFrom,
      to: periodTo,
      monthDetail,
      includePreviousPeriod,
      region: regionFilter,
      modal: modalFilter,
      country: searchQuery.trim(),
      study: activeStudy,
    }),
    [
      activeTab,
      mode,
      family,
      selectedProducts,
      periodFrom,
      periodTo,
      monthDetail,
      includePreviousPeriod,
      regionFilter,
      modalFilter,
      searchQuery,
      activeStudy,
    ],
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const nextSearch = buildShareableSearch(shareableState, false);
    const currentSearch = window.location.search || '';
    if (nextSearch !== currentSearch) {
      const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash || ''}`;
      window.history.replaceState(null, '', nextUrl);
    }
  }, [shareableState]);

  const currentShareUrl = useMemo(() => {
    const qs = buildShareableSearch(shareableState, true);
    if (typeof window === 'undefined') return qs;
    return `${window.location.origin}${window.location.pathname}${qs}`;
  }, [shareableState]);

  const fetchComexFlows = useCallback(
    async (opts?: {
      mode?: ComexQueryMode;
      family?: FamilyFilterId;
      products?: EnergyProductId[];
      from?: string;
      to?: string;
      monthDetail?: boolean;
      includePreviousPeriod?: boolean;
    }) => {
      const targetMode = opts?.mode ?? mode;
      const targetFamily = opts?.family ?? family;
      const targetProducts = opts?.products ?? selectedProducts;
      const targetFrom = opts?.from ?? periodFrom;
      const targetTo = opts?.to ?? periodTo;
      const targetMonth = opts?.monthDetail ?? monthDetail;
      const targetYoY = opts?.includePreviousPeriod ?? includePreviousPeriod;

      setComexLoading(true);
      setComexError(null);
      try {
        const result = await httpTradeDataClient.queryComexFlowsWithFallback({
          mode: targetMode,
          flow: targetMode === 'export' ? 'export' : 'import',
          family: targetFamily,
          products: targetProducts,
          from: targetFrom,
          to: targetTo,
          monthDetail: targetMonth,
          includeVia: true,
          includePreviousPeriod: targetYoY,
        });
        setComexData(result.data);
        if (result.usedFallback) {
          setComexFallbackNotice({
            savedAt: result.fallbackSavedAt || result.data.fetchedAt,
            isStale: Boolean(result.isStale),
            reason:
              result.fallbackReason || 'Indisponibilidade temporária da API Comex Stat/MDIC.',
            snapshotHash: result.fallbackSnapshotHash || result.data.snapshotHash,
            origin: result.fallbackOrigin || 'local',
          });
        } else {
          setComexFallbackNotice(null);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        // Integridade estrita: limpa resultados de recortes anteriores para jamais exibir dados de outro período/produto
        setComexData(null);
        setComexFallbackNotice(null);
        setComexError(
          msg ||
            'Não foi possível contatar o servidor de consulta ao Comex Stat. Nenhum recorte de outro período ou produto foi exibido em substituição.',
        );
      } finally {
        setComexLoading(false);
      }
    },
    [mode, family, selectedProducts, periodFrom, periodTo, monthDetail, includePreviousPeriod],
  );

  // Compatibilidade com botões Voltar / Avançar do navegador (popstate)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const { state, warnings } = parseShareableUrlStateWithValidation(window.location.search);
      setUrlWarnings(warnings);
      setActiveTab(state.tab);
      setMode(state.mode);
      setFamily(state.family);
      setSelectedProducts(state.products);
      setPeriodFrom(state.from);
      setPeriodTo(state.to);
      setMonthDetail(state.monthDetail);
      setIncludePreviousPeriod(state.includePreviousPeriod);
      setRegionFilter(state.region);
      setModalFilter(state.modal);
      setSearchQuery(state.country);
      setActiveStudy(state.study);
      if (state.region !== 'all') {
        setCameraPreset(cameraPresetForRegion(state.region));
      }
      void fetchComexFlows({
        mode: state.mode,
        family: state.family,
        products: state.products,
        from: state.from,
        to: state.to,
        monthDetail: state.monthDetail,
        includePreviousPeriod: state.includePreviousPeriod,
      });
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [fetchComexFlows]);

  // Carga inicial respeitando recorte público da URL ou padrão (Importação 3 famílias)
  useEffect(() => {
    void fetchComexFlows({
      mode: initialUrl.mode,
      family: initialUrl.family,
      products: initialUrl.products,
      from: initialUrl.from,
      to: initialUrl.to,
      monthDetail: initialUrl.monthDetail,
      includePreviousPeriod: initialUrl.includePreviousPeriod,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshCloudData = useCallback(async (uid: string) => {
    setLoadingCloud(true);
    setCloudError(null);
    try {
      const fb = await loadFirebaseModule();
      const [ds, dos] = await Promise.all([fb.listUserDatasets(uid), fb.listUserDossiers(uid)]);
      setDatasets(ds);
      setDossiers(dos);
    } catch {
      setCloudError(
        'Não foi possível sincronizar os dossiês agora. Tente recarregar ou entrar novamente.',
      );
    } finally {
      setLoadingCloud(false);
    }
  }, []);

  // Carrega Firebase Auth sob demanda apenas quando a aba Dossiês é visitada ou o login é solicitado
  const ensureAuthSubscription = useCallback(async () => {
    if (authSubscribedRef.current) return;
    authSubscribedRef.current = true;
    setAuthReady(false);
    try {
      const fb = await loadFirebaseModule();
      const configured = fb.isFirebaseConfigured();
      setFirebaseConfigured(configured);
      if (!configured) {
        setAuthReady(true);
        return;
      }
      const unsub = fb.subscribeAuth((currentUser) => {
        setUser(currentUser);
        setAuthReady(true);
        if (currentUser) {
          void fb
            .ensureUserProfile(currentUser)
            .then(() => refreshCloudData(currentUser.uid))
            .catch(() => {
              setCloudError('Não foi possível inicializar o perfil na nuvem.');
            });
        } else {
          setDatasets([]);
          setDossiers([]);
        }
      });
      authUnsubRef.current = unsub;
    } catch {
      setFirebaseConfigured(false);
      setAuthReady(true);
      setCloudError(
        'Serviço de nuvem indisponível no momento. A leitura pública permanece aberta.',
      );
    }
  }, [refreshCloudData]);

  useEffect(() => {
    if (activeTab === 'dossiers') {
      void ensureAuthSubscription();
    }
  }, [activeTab, ensureAuthSubscription]);

  useEffect(() => {
    return () => {
      authUnsubRef.current?.();
    };
  }, []);

  const handleSignIn = async () => {
    if (signingIn) return;
    setSigningIn(true);
    setCloudError(null);
    try {
      await ensureAuthSubscription();
      const fb = await loadFirebaseModule();
      if (!fb.isFirebaseConfigured()) {
        setFirebaseConfigured(false);
        setCloudError('Firebase não configurado neste ambiente. Modo somente leitura pública.');
        return;
      }
      const signedUser = await fb.signInWithGoogle();
      if (signedUser) {
        setUser(signedUser);
        await refreshCloudData(signedUser.uid);
      }
    } catch {
      setCloudError(
        'Não foi possível concluir o login com Google. Verifique se popups estão permitidos no navegador.',
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      const fb = await loadFirebaseModule();
      await fb.signOutUser();
    } finally {
      setUser(null);
      setDatasets([]);
      setDossiers([]);
    }
  };

  const handleApplyUpload = (parsed: UploadParseResponse) => {
    if (parsed.detectedSource === 'anp_bunker' && parsed.bunkerRows) {
      setUploadedBunkerRows(parsed.bunkerRows);
    } else if (parsed.detectedSource === 'anp_refino' && parsed.productionRows?.length) {
      setUploadedProductionRows(parsed.productionRows);
    } else {
      setUploadedRows(parsed.rows.filter((r) => !r.nonAdditive));
    }
    setUploadedLabel(`${parsed.fileName} (${parsed.periodLabel})`);
    setActiveTab('observatory');
  };

  const handleSaveUploadToCloud = async (parsed: UploadParseResponse, customTitle: string) => {
    if (!user) return;
    const fb = await loadFirebaseModule();
    // Retrocompatibilidade estrita com firestore.rules (enum: anp_desembaracos | comex_csv | anp_refino | antaq)
    const firestoreSourceType: SavedDatasetDoc['sourceType'] =
      parsed.detectedSource === 'anp_bunker' ? 'anp_desembaracos' : parsed.detectedSource;
    const rowsToPersist =
      parsed.detectedSource === 'anp_bunker' ? parsed.bunkerRows || parsed.rows : parsed.rows;
    await fb.saveUserDataset({
      uid: user.uid,
      title: customTitle,
      sourceType: firestoreSourceType,
      fileName: parsed.fileName,
      rowCount: parsed.totalRowsParsed,
      totalVolumeBbl: parsed.totals.volumeBbl,
      totalValueFobUsd: parsed.totals.fobUsd,
      periodLabel: parsed.periodLabel,
      rows: rowsToPersist,
    });
    await refreshCloudData(user.uid);
  };

  const handleLoadDatasetFromCloud = (ds: SavedDatasetDoc) => {
    const rows = ds.previewRows || [];
    const bunkerOnly = rows.filter((r) => r.nonAdditive || r.productId === 'bunker');
    const regularRows = rows.filter((r) => !r.nonAdditive && r.productId !== 'bunker');
    if (bunkerOnly.length > 0 && regularRows.length === 0) {
      setUploadedBunkerRows(bunkerOnly);
    } else {
      setUploadedRows(regularRows);
    }
    setUploadedLabel(`${ds.title} (${ds.periodLabel})`);
    setActiveTab('observatory');
  };

  const handleDeleteDataset = async (id: string) => {
    if (!user) return;
    const fb = await loadFirebaseModule();
    await fb.deleteUserDataset(user.uid, id);
    await refreshCloudData(user.uid);
  };

  const handleCreateDossier = async (payload: {
    title: string;
    country: string;
    importerName: string;
    urfName: string;
    probableGrade: InvestigativeDossierDoc['probableGrade'];
    targetRefinery: string;
    volumeBbl: number;
    avgFobPerBbl: number;
    notes: string;
    status: 'draft' | 'verified';
  }) => {
    if (!user) return;
    const fb = await loadFirebaseModule();
    await fb.createUserDossier({ uid: user.uid, ...payload });
    await refreshCloudData(user.uid);
  };

  const handleUpdateDossierStatus = async (
    id: string,
    status: 'draft' | 'verified' | 'archived',
  ) => {
    if (!user) return;
    const fb = await loadFirebaseModule();
    await fb.updateUserDossierStatus(user.uid, id, status);
    await refreshCloudData(user.uid);
  };

  const handleDeleteDossier = async (id: string) => {
    if (!user) return;
    const fb = await loadFirebaseModule();
    await fb.deleteUserDossier(user.uid, id);
    await refreshCloudData(user.uid);
  };

  // Fluxos oficiais Comex Stat (não aditivos excluídos): planilha enviada NUNCA substitui silenciosamente o Comex Stat
  const comexOnlyFlows = useMemo(
    () => (comexData?.rows || []).filter((r) => !r.nonAdditive && r.productId !== 'bunker'),
    [comexData?.rows],
  );

  // Metadados explícitos de proveniência, consulta efetivamente realizada, cobertura e frescor
  const liveQueryContext = useMemo<LiveQueryContextMeta>(() => {
    const uploadedValidCount = uploadedRows.filter(
      (r) => !r.nonAdditive && r.productId !== 'bunker',
    ).length;

    if (comexError) {
      return {
        sourceKind: 'none',
        sourceName: 'Comex Stat / MDIC (erro ou indisponibilidade)',
        sourceUrl: 'https://comexstat.mdic.gov.br/pt/geral',
        requestState: 'source_error',
        executedQuery: null,
        fetchedAt: null,
        isSnapshotFallback: false,
        snapshotSavedAt: null,
        isStaleSnapshot: false,
        snapshotHash: null,
        errorMessage: comexError,
        uploadedDatasetLabel: uploadedLabel,
        uploadedRowCount: uploadedValidCount,
      };
    }

    if (comexLoading && !comexData) {
      return {
        sourceKind: 'none',
        sourceName: 'Comex Stat / MDIC (consultando...)',
        sourceUrl: 'https://comexstat.mdic.gov.br/pt/geral',
        requestState: 'loading',
        executedQuery: null,
        fetchedAt: null,
        isSnapshotFallback: false,
        snapshotSavedAt: null,
        isStaleSnapshot: false,
        snapshotHash: null,
        errorMessage: null,
        uploadedDatasetLabel: uploadedLabel,
        uploadedRowCount: uploadedValidCount,
      };
    }

    if (!comexData) {
      return {
        sourceKind: 'none',
        sourceName: 'Consulta ao Comex Stat não realizada',
        sourceUrl: 'https://comexstat.mdic.gov.br/pt/geral',
        requestState: 'idle',
        executedQuery: null,
        fetchedAt: null,
        isSnapshotFallback: false,
        snapshotSavedAt: null,
        isStaleSnapshot: false,
        snapshotHash: null,
        errorMessage: null,
        uploadedDatasetLabel: uploadedLabel,
        uploadedRowCount: uploadedValidCount,
      };
    }

    const requestState: LiveQueryContextMeta['requestState'] =
      comexData.status === 'source_error'
        ? 'source_error'
        : comexData.status === 'partial_coverage'
          ? 'partial_coverage'
          : comexData.status === 'zero_observed'
            ? 'zero_observed'
            : 'ok';

    const sourceKind: LiveQueryContextMeta['sourceKind'] = comexFallbackNotice
      ? 'comex_snapshot'
      : 'comex_api';

    const sourceName = comexFallbackNotice
      ? comexFallbackNotice.isStale
        ? 'Snapshot local antigo do Comex Stat (>24h — NÃO é consulta atual)'
        : 'Snapshot local anterior do Comex Stat (NÃO é consulta ao vivo)'
      : comexData.cached
        ? 'Comex Stat / MDIC (cache recente do servidor ≤15 min)'
        : 'Comex Stat / MDIC (consulta direta à API oficial)';

    return {
      sourceKind,
      sourceName,
      sourceUrl: 'https://comexstat.mdic.gov.br/pt/geral',
      requestState,
      executedQuery: {
        mode: comexData.query.mode,
        family: comexData.query.family,
        selectedProducts: comexData.query.selectedProducts,
        from: comexData.query.from,
        to: comexData.query.to,
        monthDetail: comexData.query.monthDetail,
      },
      fetchedAt: comexData.fetchedAt,
      isSnapshotFallback: Boolean(comexFallbackNotice),
      snapshotSavedAt: comexFallbackNotice?.savedAt ?? null,
      isStaleSnapshot: Boolean(comexFallbackNotice?.isStale),
      snapshotHash: comexFallbackNotice?.snapshotHash ?? comexData.snapshotHash ?? null,
      errorMessage: comexData.error ?? null,
      uploadedDatasetLabel: uploadedLabel,
      uploadedRowCount: uploadedValidCount,
    };
  }, [comexData, comexLoading, comexError, comexFallbackNotice, uploadedLabel, uploadedRows]);

  const queriedPeriodLabel = useMemo(() => {
    const q = comexData?.query;
    const effectiveMode = q?.mode ?? mode;
    const effectiveFrom = q?.from ?? periodFrom;
    const effectiveTo = q?.to ?? periodTo;
    const dirLabel =
      effectiveMode === 'comparative'
        ? 'Comparativo'
        : effectiveMode === 'export'
          ? 'Exportação'
          : 'Importação';
    return `${dirLabel} · ${effectiveFrom} a ${effectiveTo}`;
  }, [comexData?.query, mode, periodFrom, periodTo]);

  const handleInspectCorridorOnMap = useCallback((corridor: GlobalCountryCorridor) => {
    setHighlightedChokepointId(null);
    setHighlightedCorridorId(corridor.id);
    setCameraPreset(cameraPresetForRegion(corridor.regionId));
    setActiveTab('observatory');
  }, []);

  const handleInspectChokepointOnMap = useCallback((chokepoint: MaritimeChokepoint) => {
    setHighlightedCorridorId(null);
    setHighlightedChokepointId(chokepoint.id);
    setCameraPreset(cameraPresetForChokepoint(chokepoint));
    setActiveTab('observatory');
  }, []);

  const handleExploreRegionInCorridors = useCallback((regionId: CorridorRegionId) => {
    setRegionFilter(regionId);
    setActiveTab('corridors');
  }, []);

  const handleToggleProduct = (productId: EnergyProductId) => {
    const next = selectedProducts.includes(productId)
      ? selectedProducts.filter((id) => id !== productId)
      : [...selectedProducts, productId];
    setSelectedProducts(next);
    void fetchComexFlows({ products: next });
  };

  const handleApplyMarketPreset = useCallback(
    (preset: MarketQuestionPreset) => {
      // Preserva o período/ano escolhido pelo visitante ao trocar de atalho temático
      const resolved = resolvePresetWithPeriod(preset, periodFrom, periodTo);
      setMode(resolved.mode);
      setFamily(resolved.family);
      setSelectedProducts(resolved.products);
      setPeriodFrom(resolved.from);
      setPeriodTo(resolved.to);
      setMonthDetail(resolved.monthDetail);
      setIncludePreviousPeriod(resolved.includePreviousPeriod);
      setRegionFilter(preset.region || 'all');
      setCameraPreset(preset.region ? cameraPresetForRegion(preset.region) : 'brazil_global');
      setModalFilter('all');
      setSearchQuery(preset.country ? preset.country.trim() : '');
      setActiveTab('observatory');
      void fetchComexFlows({
        mode: resolved.mode,
        family: resolved.family,
        products: resolved.products,
        from: resolved.from,
        to: resolved.to,
        monthDetail: resolved.monthDetail,
        includePreviousPeriod: resolved.includePreviousPeriod,
      });
    },
    [fetchComexFlows, periodFrom, periodTo],
  );

  // Voltar à página principal: restaura integralmente o recorte padrão do
  // Observatório (Comparativo · todas as famílias · jan–dez/2025), de qualquer
  // aba ou de qualquer recorte de Importação/Exportação/filtro aplicado.
  const handleReturnToMainView = useCallback(() => {
    const d = DEFAULT_SHAREABLE_STATE;
    setActiveTab('observatory');
    setMode(d.mode);
    setFamily(d.family);
    setSelectedProducts(d.products);
    setPeriodFrom(d.from);
    setPeriodTo(d.to);
    setMonthDetail(d.monthDetail);
    setIncludePreviousPeriod(d.includePreviousPeriod);
    setRegionFilter('all');
    setModalFilter('all');
    setSearchQuery('');
    setCameraPreset('brazil_global');
    setHighlightedCorridorId(null);
    setHighlightedChokepointId(null);
    void fetchComexFlows({
      mode: d.mode,
      family: d.family,
      products: d.products,
      from: d.from,
      to: d.to,
      monthDetail: d.monthDetail,
      includePreviousPeriod: d.includePreviousPeriod,
    });
  }, [fetchComexFlows]);

  const isMainView =
    activeTab === 'observatory' &&
    mode === DEFAULT_SHAREABLE_STATE.mode &&
    family === DEFAULT_SHAREABLE_STATE.family &&
    selectedProducts.length === 0 &&
    periodFrom === DEFAULT_SHAREABLE_STATE.from &&
    periodTo === DEFAULT_SHAREABLE_STATE.to &&
    monthDetail === DEFAULT_SHAREABLE_STATE.monthDetail &&
    includePreviousPeriod === DEFAULT_SHAREABLE_STATE.includePreviousPeriod;

  const handleSelectReferenceYear = useCallback(
    (year: number) => {
      const nextFrom = `${year}-01`;
      const nextTo = `${year}-12`;
      setPeriodFrom(nextFrom);
      setPeriodTo(nextTo);
      void fetchComexFlows({
        from: nextFrom,
        to: nextTo,
      });
    },
    [fetchComexFlows],
  );

  const handleActivateMonthlyDetail = useCallback(() => {
    setMonthDetail(true);
    void fetchComexFlows({ monthDetail: true });
  }, [fetchComexFlows]);

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        {/* Top Bar Contract: 3 zonas limpas separadas por gap-8 */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
          <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6 lg:gap-8">
            {/* Zona 1: Wordmark em linha única */}
            <button
              type="button"
              onClick={handleReturnToMainView}
              className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
              style={{ fontFamily: 'var(--font-display)' }}
              title="Página principal do Observatório"
            >
              {BRAND_IDENTITY.shortNavName}
            </button>

            {/* Zona 2: 5 links limpos de navegação (todas abertas sem login) */}
            <nav
              aria-label="Navegação principal"
              className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm font-medium overflow-x-auto thin-scrollbar"
            >
              {(
                [
                  ['observatory', 'Observatório'],
                  ['corridors', 'Corredores Globais'],
                  ['studies', 'Estudos'],
                  ['sources', 'Fontes & Upload'],
                  ['dossiers', 'Dossiês'],
                ] as [WorkspaceTab, string][]
              ).map(([tabId, label]) => (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => setActiveTab(tabId)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    activeTab === tabId
                      ? 'text-slate-950 border-sky-800'
                      : 'text-slate-500 border-transparent hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </nav>

            {/* Zona 3: voltar à página principal (fora da aba inicial) + 1 ação primária */}
            <div className="shrink-0 flex items-center gap-2">
              {!isMainView && (
                <button
                  type="button"
                  onClick={handleReturnToMainView}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-slate-300 text-slate-800 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                  title="Voltar à página principal do Observatório"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Voltar ao Observatório
                </button>
              )}
              <button
                type="button"
                onClick={() => setPresentationOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Presentation className="w-3.5 h-3.5" />
                Apresentação
              </button>
            </div>
          </div>
        </header>

        {/* Área principal de conteúdo */}
        <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 py-6">
          {activeTab === 'observatory' && (
            <ObservatoryView
              comexData={comexData}
              comexLoading={comexLoading}
              comexError={comexError}
              comexFallbackNotice={comexFallbackNotice}
              urlWarnings={urlWarnings}
              onDismissUrlWarnings={() => setUrlWarnings([])}
              mode={mode}
              family={family}
              selectedProducts={selectedProducts}
              periodFrom={periodFrom}
              periodTo={periodTo}
              monthDetail={monthDetail}
              includePreviousPeriod={includePreviousPeriod}
              regionFilter={regionFilter}
              modalFilter={modalFilter}
              searchQuery={searchQuery}
              shareUrl={currentShareUrl}
              uploadedRows={uploadedRows}
              uploadedProductionRows={uploadedProductionRows}
              uploadedBunkerRows={uploadedBunkerRows}
              uploadedLabel={uploadedLabel}
              cameraPreset={cameraPreset}
              highlightedCorridorId={highlightedCorridorId}
              highlightedChokepointId={highlightedChokepointId}
              onCameraPresetChange={setCameraPreset}
              onRegionFilterChange={setRegionFilter}
              onModalFilterChange={setModalFilter}
              onSearchQueryChange={setSearchQuery}
              onSelectReferenceYear={handleSelectReferenceYear}
              onApplyPreset={handleApplyMarketPreset}
              onActivateMonthlyDetail={handleActivateMonthlyDetail}
              onClearMapHighlights={() => {
                setHighlightedCorridorId(null);
                setHighlightedChokepointId(null);
              }}
              onModeChange={(nextMode) => {
                setMode(nextMode);
                void fetchComexFlows({ mode: nextMode });
              }}
              onFamilyChange={(nextFamily) => {
                setFamily(nextFamily);
                setSelectedProducts([]);
                void fetchComexFlows({ family: nextFamily, products: [] });
              }}
              onToggleProduct={handleToggleProduct}
              onClearProductSelection={() => {
                setSelectedProducts([]);
                void fetchComexFlows({ products: [] });
              }}
              onPeriodFromChange={setPeriodFrom}
              onPeriodToChange={setPeriodTo}
              onMonthDetailChange={setMonthDetail}
              onIncludePreviousPeriodChange={setIncludePreviousPeriod}
              onFetchComex={() => void fetchComexFlows()}
              onReturnToMainView={handleReturnToMainView}
              isMainView={isMainView}
              onGoToSources={() => setActiveTab('sources')}
              onGoToCorridors={() => setActiveTab('corridors')}
              onCreateDossierFromRow={(row) => {
                setPrefillDossierRow(row);
                setActiveTab('dossiers');
              }}
            />
          )}

          {activeTab === 'corridors' && (
            <Suspense fallback={<TabLoadingFallback label="Corredores Globais" />}>
              <GlobalCorridorsView
                activeFlows={comexOnlyFlows}
                queriedPeriodLabel={queriedPeriodLabel}
                initialRegion={regionFilter}
                onInspectCorridorOnMap={handleInspectCorridorOnMap}
                onInspectChokepointOnMap={handleInspectChokepointOnMap}
                onOpenStudy={(studyId) => {
                  setActiveStudy(studyId);
                  setActiveTab('studies');
                }}
              />
            </Suspense>
          )}

          {activeTab === 'studies' && (
            <Suspense fallback={<TabLoadingFallback label="Estudos Estratégicos" />}>
              <StudiesHubView
                activeStudy={activeStudy}
                activeFlows={comexOnlyFlows}
                liveQueryContext={liveQueryContext}
                queriedPeriodLabel={queriedPeriodLabel}
                activeRegionFilter={regionFilter}
                onActiveStudyChange={setActiveStudy}
                onExploreRegionInCorridors={handleExploreRegionInCorridors}
                onOpenObservatoryPreset={handleApplyMarketPreset}
              />
            </Suspense>
          )}

          {activeTab === 'sources' && (
            <Suspense fallback={<TabLoadingFallback label="Fontes & Upload" />}>
              <SourcesUploadView
                isAuthenticated={Boolean(user)}
                onSignIn={handleSignIn}
                onApplyUploadToObservatory={handleApplyUpload}
                onSaveUploadToCloud={handleSaveUploadToCloud}
              />
            </Suspense>
          )}

          {activeTab === 'dossiers' && (
            <Suspense fallback={<TabLoadingFallback label="Dossiês" />}>
              <DossiersCloudView
                user={user}
                authReady={authReady}
                firebaseConfigured={firebaseConfigured}
                signingIn={signingIn}
                cloudError={cloudError}
                datasets={datasets}
                dossiers={dossiers}
                loadingCloud={loadingCloud}
                prefillRow={prefillDossierRow}
                onClearPrefill={() => setPrefillDossierRow(null)}
                onSignIn={handleSignIn}
                onSignOut={handleSignOut}
                onLoadDatasetIntoObservatory={handleLoadDatasetFromCloud}
                onDeleteDataset={handleDeleteDataset}
                onCreateDossier={handleCreateDossier}
                onUpdateDossierStatus={handleUpdateDossierStatus}
                onDeleteDossier={handleDeleteDossier}
              />
            </Suspense>
          )}
        </main>

        {/* Rodapé editorial com ecossistema externo, curadoria e aviso permanente */}
        <footer className="border-t border-slate-200 bg-white mt-12">
          <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-5 space-y-2.5 text-xs text-slate-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                <span className="font-semibold text-slate-800">
                  Ecossistema de Inteligência Energética Brasil:
                </span>
                {ECOSYSTEM_PILLARS.map((p, idx) => (
                  <React.Fragment key={p.id}>
                    {idx > 0 && <span aria-hidden="true">·</span>}
                    {p.active ? (
                      <span className="font-medium text-sky-900">
                        {p.name} ({p.scope})
                      </span>
                    ) : (
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 text-slate-600 hover:text-sky-800 hover:underline"
                      >
                        {p.name} ({p.scope})
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </React.Fragment>
                ))}
              </div>
              <div className="font-mono text-[11px] text-slate-500">
                Catálogo NCM {NCM_CATALOG_METADATA.version} · Comex Stat · ANP · ANTAQ · EPE · UN
                Comtrade · EIA
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-500">
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                <span>
                  Curadoria:{' '}
                  <span className="text-slate-700 font-medium">{BRAND_IDENTITY.curator}</span>
                </span>
                {PUBLISHED_STUDIES.map((study) => (
                  <React.Fragment key={study.id}>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveStudy(study.id);
                        setActiveTab('studies');
                      }}
                      className="text-slate-700 hover:text-sky-900 hover:underline font-medium"
                    >
                      {study.shortTitle} ({study.publicationLabel} · {study.version})
                    </button>
                    {study.doi && study.doiUrl && (
                      <a
                        href={study.doiUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-slate-600 hover:text-sky-900 hover:underline"
                      >
                        DOI {study.doi}
                      </a>
                    )}
                    {study.license && <span>({study.license})</span>}
                  </React.Fragment>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('studies');
                    setTimeout(() => {
                      document
                        .getElementById('sobre-consultoria')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }, 60);
                  }}
                  className="font-medium text-sky-900 hover:underline"
                >
                  Sobre o autor e estudos técnicos
                </button>
                <span aria-hidden="true">·</span>
                <a
                  href={ECOSYSTEM_DEEP_LINKS.atlanticoStudies}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 text-slate-600 hover:text-sky-800 hover:underline"
                >
                  Estudos Atlântico Offshore
                  <ExternalLink className="w-3 h-3" />
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href={ECOSYSTEM_DEEP_LINKS.malhaMaterials}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 text-slate-600 hover:text-sky-800 hover:underline"
                >
                  Materiais Malha Energética
                  <ExternalLink className="w-3 h-3" />
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href={ECOSYSTEM_DEEP_LINKS.atlanticoProposals}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 text-slate-600 hover:text-sky-800 hover:underline"
                >
                  Contato técnico
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed pt-1 border-t border-slate-100">
              {EDITORIAL_DISCLAIMER}
            </p>
          </div>
        </footer>

        {/* Console fixo de Apresentação em 100dvh (carregado sob demanda) */}
        {presentationOpen && (
          <Suspense fallback={null}>
            <PresentationMode onExit={() => setPresentationOpen(false)} />
          </Suspense>
        )}
      </div>
    </ErrorBoundary>
  );
}
