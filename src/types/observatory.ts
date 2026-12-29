export type WorkspaceTab = 'observatory' | 'corridors' | 'studies' | 'sources' | 'dossiers';

export type EnergyFamilyId = 'crude' | 'natural_gas' | 'fuels';
export type FamilyFilterId = 'all' | EnergyFamilyId;

export type EnergyProductId =
  | 'crude_oil'
  | 'lng'
  | 'natural_gas'
  | 'diesel'
  | 'gasoline'
  | 'jet_fuel'
  | 'lpg'
  | 'fuel_oil'
  | 'bunker';

export type ProductFilterId = 'all' | EnergyProductId;

export type ComexFlowDirection = 'import' | 'export';
export type ComexQueryMode = 'import' | 'export' | 'comparative';

export type QueryStatusState = 'ok' | 'zero_observed' | 'source_error' | 'partial_coverage';

export type EvidenceLevel =
  | 'confirmed_trade'
  | 'historical_trade'
  | 'estimated_route'
  | 'prospective_corridor'
  | 'case_study';

export type ProvenanceStamp =
  | 'FATO CONFIRMADO'
  | 'ESTIMATIVA DOCUMENTADA'
  | 'HIPÓTESE A VERIFICAR';

export type AxisEvidenceStatus = 'confirmed' | 'correlated' | 'hypothetical' | 'unavailable';

export interface AxisEvidenceDetail {
  status: AxisEvidenceStatus;
  label: string;
  source: string;
  referenceDate: string;
  note: string;
}

export interface ThreeAxisEvidence {
  commercial: AxisEvidenceDetail;
  logistic: AxisEvidenceDetail;
  industrial: AxisEvidenceDetail;
}

export type CorridorRegionId =
  | 'east_asia'
  | 'south_southeast_asia'
  | 'middle_east_gulf'
  | 'middle_corridor_caspian'
  | 'russia_eurasia'
  | 'west_africa_south_atlantic'
  | 'north_africa_med'
  | 'europe'
  | 'north_america'
  | 'latam_caribbean'
  | 'oceania';

export type CorridorModalType = 'maritime' | 'pipeline' | 'multimodal';

export type NodeCategory =
  | 'origin_field'
  | 'port_chokepoint'
  | 'brazil_refinery'
  | 'brazil_port';

export type MapLayerKey =
  | 'pipelines'
  | 'maritime'
  | 'multimodal'
  | 'terminals'
  | 'refineries';

export type GlobalMapLayerKey =
  | 'confirmed_trade'
  | 'historical_trade'
  | 'estimated_route'
  | 'prospective_corridor'
  | 'case_study'
  | 'chokepoints'
  | 'schematic_corridors';

export type MapThicknessUnit = 'tons' | 'fob_usd';

export type TitrScenarioId =
  | 'all'
  | 'kebco_preferred'
  | 'non_kebco_cpc'
  | 'non_kebco_kirkuk'
  | 'non_kebco_urals';

export type CameraPresetId =
  | 'brazil_global'
  | 'transcontinental'
  | 'middle_corridor'
  | 'ceyhan_hub'
  | 'brazil_refining'
  | 'atlantic_flows'
  | 'asia_pacific'
  | 'middle_east_suez'
  | 'americas_cone_sul';

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  center: GeoPoint;
  zoom: number;
}

export interface EnergyFamilySpec {
  id: EnergyFamilyId;
  name: string;
  shortName: string;
  englishName: string;
  color: string;
  description: string;
}

export interface ConversionFactorSpec {
  productId: EnergyProductId;
  version: string;
  estimatedUnit: 'bbl' | 'm3' | 'Mm3_gas_eq' | 'none';
  estimatedUnitLabel: string;
  factorPerTon: number;
  densityKgPerM3?: number;
  referenceConditions: string;
  source: string;
  sourceUrl?: string;
  provenanceStamp?: ProvenanceStamp;
  isEstimate: boolean;
  note: string;
}

export interface NcmCatalogEntry {
  productId: EnergyProductId;
  familyId: EnergyFamilyId;
  ncm: string;
  formattedNcm: string;
  officialDescription: string;
  validFrom: string;
  validTo: string;
  historicalStartYear: number;
  source: string;
  sourceUrl?: string;
  provenanceStamp?: ProvenanceStamp;
  legalAct: string;
  statisticalUnit: 'kg' | 'm3';
  inclusionRule: string;
  exclusionRule: string;
  validatedAt: string;
  methodologicalGap?: string;
}

export interface EnergyProductSpec {
  id: EnergyProductId;
  familyId: EnergyFamilyId;
  ncm: string;
  ncmCodes: string[];
  formattedNcm: string;
  name: string;
  shortName: string;
  englishName: string;
  defaultModal: CorridorModalType;
  primaryUnitLabel: string;
  secondaryUnitLabel?: string;
  nonAdditive?: boolean;
  comexQueryable: boolean;
  description: string;
  methodologicalWarning?: string;
}

export interface EvidenceLevelSpec {
  id: EvidenceLevel;
  label: string;
  shortLabel: string;
  color: string;
  lineStyle: 'solid' | 'dashed' | 'dotted';
  linePatternLabel: string;
  description: string;
}

export interface MaritimeChokepoint {
  id: string;
  name: string;
  regionLabel: string;
  position: GeoPoint;
  strategicRole: string;
  affectedRegions: CorridorRegionId[];
  sourceName: string;
  sourceUrl?: string;
  referenceDate: string;
  unit?: string;
  provenanceStamp?: ProvenanceStamp;
}

export interface GlobalRegionMeta {
  id: CorridorRegionId;
  name: string;
  shortName: string;
  cameraPreset: CameraPresetId;
  summary: string;
  primaryChokepoints: string[];
  color: string;
  hasDeepStudy?: boolean;
  linkedStudyId?: string;
  linkedStudyLabel?: string;
}

export interface GlobalCountryCorridor {
  id: string;
  name: string;
  comexAliases: string[];
  regionId: CorridorRegionId;
  subCorridorLabel?: string;
  hubName: string;
  hubPosition: GeoPoint;
  modalType: CorridorModalType;
  applicableProducts: EnergyProductId[];
  defaultEvidenceLevel: EvidenceLevel;
  defaultDirectionContext: 'Importação' | 'Exportação' | 'Bidirecional' | 'Referência / Prospectivo';
  chokepoints: string[];
  routeKey: string;
  sourceName: string;
  sourceUrl?: string;
  referenceDate: string;
  unit?: string;
  provenanceStamp?: ProvenanceStamp;
  notes: string;
  isProspective?: boolean;
  linkedStudyId?: string;
}

export interface TitrNode {
  id: string;
  name: string;
  country: string;
  region?: string;
  position: GeoPoint;
  category: NodeCategory;
  capacity: string;
  role: string;
  kebcoCompatibility?: 'Ideal' | 'Alta' | 'Média' | 'Secundária' | 'N/A';
  scenarios: TitrScenarioId[];
  highlightMetric?: string;
  sourceName?: string;
  sourceUrl?: string;
  cutoffDate?: string;
  unit?: string;
  provenanceStamp?: ProvenanceStamp;
}

export interface TitrRoute {
  id: string;
  name: string;
  shortLabel: string;
  layer: 'pipelines' | 'maritime' | 'multimodal';
  style: 'solid' | 'dashed';
  color: string;
  risk: 'Baixo' | 'Médio' | 'Alto' | 'Crítico';
  capacityOrLength: string;
  summary: string;
  scenarios: TitrScenarioId[];
  path: GeoPoint[];
  sourceName?: string;
  sourceUrl?: string;
  cutoffDate?: string;
  unit?: string;
  provenanceStamp?: ProvenanceStamp;
}

export interface AssayRow {
  property: string;
  unit: string;
  urals2019: string;
  kebco2025: string;
  cpcBlend: string;
  kirkukMedium: string;
  refiningImpact: string;
  sourceName?: string;
  sourceUrl?: string;
  cutoffDate?: string;
  provenanceStamp?: ProvenanceStamp;
}

export interface NonKebcoAlternative {
  id: string;
  title: string;
  routeLabel: string;
  verdict: string;
  riskLevel: 'Baixo' | 'Médio' | 'Alto' | 'Crítico';
  summary: string;
  keyMetric: string;
  targetScenario: TitrScenarioId;
  targetCamera: CameraPresetId;
  sourceName?: string;
  sourceUrl?: string;
  cutoffDate?: string;
  unit?: string;
  provenanceStamp?: ProvenanceStamp;
}

export interface RefineryRow {
  id: string;
  name: string;
  portLink: string;
  region: string;
  /** Capacidade instalada atual (autorizada ANP) — separada da meta projetada */
  installedCapacityLabel?: string;
  installedCapacityBpd?: number | null;
  installedCapacitySource?: string;
  installedCapacitySourceUrl?: string;
  installedCapacityDate?: string;
  installedCapacityStamp?: ProvenanceStamp;
  /** Referência compacta projetada (meta 2030) preservada para tabelas e mapa */
  capacity2030: string;
  projectedCapacityLabel?: string;
  projectedCapacityBpd?: number | null;
  compatibility: 'Ideal' | 'Alta' | 'Média' | 'Secundária';
  technicalRole: string;
  nodeId: string;
  sourceName?: string;
  sourceUrl?: string;
  cutoffDate?: string;
  unit?: string;
  provenanceStamp?: ProvenanceStamp;
}

export interface Scenario2035 {
  id: string;
  title: string;
  probability: string;
  horizon: string;
  summary: string;
  keyTrigger: string;
  sourceName?: string;
  sourceUrl?: string;
  cutoffDate?: string;
  provenanceStamp?: ProvenanceStamp;
}

export interface BottleneckItem {
  id: string;
  title: string;
  severity: 'Crítico' | 'Médio-Alto' | 'Alto';
  metric: string;
  description: string;
  sourceName?: string;
  sourceUrl?: string;
  cutoffDate?: string;
  unit?: string;
  provenanceStamp?: ProvenanceStamp;
}

export interface PresentationSlide {
  index: number;
  code: string;
  module: 'TITR' | 'Observatório Brasil';
  title: string;
  subtitle: string;
  periodAndSource: string;
  evidenceNote: string;
  kpis: { label: string; value: string; note?: string }[];
  bullets: string[];
  callout?: string;
  scenario: TitrScenarioId;
  camera: CameraPresetId;
  focusNodeId?: string;
}

export type PublicSourceType =
  | 'comex_api'
  | 'anp_desembaracos'
  | 'comex_csv'
  | 'anp_refino'
  | 'anp_bunker'
  | 'antaq';

export type RecordFlowDirection = ComexFlowDirection | 'indeterminate';

export type DataFreshnessState =
  | 'live_source'
  | 'server_cache'
  | 'local_snapshot_fresh'
  | 'local_snapshot_stale'
  | 'zero_observed'
  | 'partial_coverage'
  | 'source_unavailable';

export interface TradeFlowRecord {
  id: string;
  source: PublicSourceType;
  sourceName?: string;
  referenceDate?: string;
  extractedAt?: string;
  ncmVersion?: string;
  evidenceLevel?: EvidenceLevel;
  evidenceAxes?: ThreeAxisEvidence;
  familyId?: EnergyFamilyId;
  productId?: EnergyProductId;
  ncm?: string;
  nonAdditive?: boolean;
  flow: RecordFlowDirection;
  directionStatus?: 'confirmed' | 'declared' | 'user_override' | 'indeterminate';
  year: number;
  month?: number;
  periodLabel: string;
  periodStatus?: 'confirmed' | 'declared' | 'user_override' | 'indeterminate';
  geographicStatus?: 'urf_matched' | 'indeterminate';
  fobMissing?: boolean;
  netKgMissing?: boolean;
  productUnidentified?: boolean;
  country: string;
  regionId?: CorridorRegionId;
  corridorName?: string;
  modalType?: CorridorModalType;
  embarkationTerminal?: string;
  urf: string;
  via: string;
  importerName?: string;
  productLabel?: string;
  netKg: number;
  statisticalQuantity?: number;
  statisticalUnit?: string;
  volumeBbl: number;
  volumeGasMm3?: number;
  volumeM3Estimated?: number;
  conversionNote?: string;
  fobUsd: number;
  fobPerBbl: number;
  fobPerTon?: number;
  mappedTerminal: string;
  mappedRefinery: string;
  probableGrade:
    | 'KEBCO'
    | 'Urals'
    | 'CPC Blend'
    | 'Kirkuk Médio'
    | 'Azeri Light'
    | 'Outro / Em Investigação';
  gradeConfidence: 'Alta' | 'Moderada' | 'Investigação complementar';
  gradeRationale: string;
  operationalNote?: string;
  countryPosition?: GeoPoint;
  brazilPosition?: GeoPoint;
  routePath?: GeoPoint[];
  chokepoints?: string[];
  isDynamicPartner?: boolean;
  sourceUrl?: string;
  provenanceStamp?: ProvenanceStamp;
}

export interface ComexProductBreakdown {
  productId: EnergyProductId;
  familyId: EnergyFamilyId;
  ncm: string;
  records: number;
  netKg: number;
  statisticalQuantity?: number;
  statisticalUnit?: string;
  volumeBbl: number;
  volumeGasMm3: number;
  volumeM3Estimated: number;
  fobUsd: number;
  weightedFobPerTon: number;
  weightedFobPerBbl?: number;
  nonAdditive?: boolean;
}

export interface ComexFamilyBreakdown {
  familyId: EnergyFamilyId;
  records: number;
  netKg: number;
  fobUsd: number;
  productCount: number;
}

export interface ComparativeProductRow {
  productId: EnergyProductId;
  familyId: EnergyFamilyId;
  ncm: string;
  importNetKg: number;
  exportNetKg: number;
  balanceNetKg: number;
  importFobUsd: number;
  exportFobUsd: number;
  balanceFobUsd: number;
  importPartners: number;
  exportPartners: number;
}

export interface ComparativePartnerRow {
  country: string;
  regionId?: CorridorRegionId;
  importNetKg: number;
  exportNetKg: number;
  balanceNetKg: number;
  importFobUsd: number;
  exportFobUsd: number;
  balanceFobUsd: number;
}

export interface ComparativeSummary {
  imports: {
    records: number;
    netKg: number;
    fobUsd: number;
    partners: number;
  };
  exports: {
    records: number;
    netKg: number;
    fobUsd: number;
    partners: number;
  };
  balance: {
    netKg: number;
    fobUsd: number;
  };
  byProduct: ComparativeProductRow[];
  byPartner: ComparativePartnerRow[];
}

export interface PreviousPeriodComparison {
  from: string;
  to: string;
  status: QueryStatusState;
  netKg: number;
  fobUsd: number;
  netKgDeltaPct: number | null;
  fobUsdDeltaPct: number | null;
}

export interface ComexQueryResponse {
  ok: boolean;
  status: QueryStatusState;
  source: 'comex_api';
  sourceUrl?: string;
  cached: boolean;
  fetchedAt: string;
  ncmCatalogVersion: string;
  snapshotHash?: string;
  extractionParameters?: {
    endpoint: string;
    ncmCodes: string[];
    mode: ComexQueryMode;
    flow: ComexFlowDirection;
    family: FamilyFilterId;
    from: string;
    to: string;
    monthDetail: boolean;
    includeVia: boolean;
    includePreviousPeriod: boolean;
  };
  query: {
    mode: ComexQueryMode;
    flow: ComexFlowDirection;
    family: FamilyFilterId;
    product: ProductFilterId;
    selectedProducts: EnergyProductId[];
    from: string;
    to: string;
    ncm: string;
    monthDetail: boolean;
  };
  totals: {
    records: number;
    netKg: number;
    volumeBbl: number;
    volumeGasMm3?: number;
    volumeM3Estimated?: number;
    fobUsd: number;
    weightedFobPerBbl: number;
    weightedFobPerTon?: number;
  };
  byFamily: ComexFamilyBreakdown[];
  byProduct?: ComexProductBreakdown[];
  comparative?: ComparativeSummary;
  previousPeriod?: PreviousPeriodComparison;
  coverageWarnings: string[];
  rows: TradeFlowRecord[];
  error?: string;
}

export interface IndustrialProductionRow {
  id: string;
  productId: EnergyProductId;
  productLabel: string;
  periodLabel: string;
  facilityOrRegion: string;
  productionTons: number;
  sourceName: string;
}

export interface ApparentSupplySummary {
  productId: EnergyProductId;
  periodLabel: string;
  productionTons: number;
  importsTons: number;
  exportsTons: number;
  apparentSupplyTons: number;
  importShareOfApparentPct: number | null;
  methodologyNote: string;
}

export interface ReconciliationSummary {
  primarySource: string;
  enrichmentSource: string;
  overlapWarning: string;
  comexTons: number;
  uploadedTons: number;
  deltaTons: number;
  deltaPct: number | null;
  matchedCountries: number;
  doubleCountPrevented: boolean;
}

export interface UploadParseResponse {
  ok: boolean;
  fileName: string;
  detectedSource: 'anp_desembaracos' | 'comex_csv' | 'anp_refino' | 'anp_bunker' | 'antaq';
  headers: string[];
  totalRowsParsed: number;
  totals: {
    netKg: number;
    volumeBbl: number;
    volumeGasMm3?: number;
    volumeM3Estimated?: number;
    fobUsd: number;
    weightedFobPerBbl: number;
    weightedFobPerTon?: number;
  };
  periodLabel: string;
  reconciliationNote: string;
  validationWarnings: string[];
  rows: TradeFlowRecord[];
  productionRows?: IndustrialProductionRow[];
  bunkerRows?: TradeFlowRecord[];
  error?: string;
}

export interface SavedDatasetDoc {
  id: string;
  ownerId: string;
  title: string;
  sourceType: 'anp_desembaracos' | 'comex_csv' | 'anp_refino' | 'antaq';
  fileName: string;
  rowCount: number;
  totalVolumeBbl: number;
  totalValueFobUsd: number;
  periodLabel: string;
  previewRows: TradeFlowRecord[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DossierStructuredMeta {
  direction: ComexFlowDirection;
  familyId: EnergyFamilyId;
  productId: EnergyProductId;
  ncm: string;
  period: string;
  modal: string;
  provenTerminal: string;
  quantityValue: number;
  quantityUnit: 't' | 'bbl' | 'm3' | 'Mm3';
  fobTotalUsd: number;
  sources: string;
  commercialEvidence: AxisEvidenceStatus;
  logisticEvidence: AxisEvidenceStatus;
  industrialEvidence: AxisEvidenceStatus;
}

export interface InvestigativeDossierDoc {
  id: string;
  ownerId: string;
  title: string;
  country: string;
  importerName: string;
  urfName: string;
  probableGrade:
    | 'KEBCO'
    | 'Urals'
    | 'CPC Blend'
    | 'Kirkuk Médio'
    | 'Azeri Light'
    | 'Outro / Em Investigação';
  targetRefinery: string;
  volumeBbl: number;
  avgFobPerBbl: number;
  notes: string;
  status: 'draft' | 'verified' | 'archived';
  createdAt?: unknown;
  updatedAt?: unknown;
}
