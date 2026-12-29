import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  AlertTriangle,
  Compass,
  ExternalLink,
  Info,
  Layers,
  MapPin,
  RotateCcw,
  X,
} from 'lucide-react';
import ibgeBrazilUfRaw from '../data/geo/ibgeBrazilUf.json';
import worldCountriesRaw from '../data/geo/worldCountries110m.json';
import {
  buildRealisticCorridorPath,
  ENERGY_PRODUCTS,
  EVIDENCE_LEVELS,
  findCountryCorridor,
  getProvenanceStampForEvidence,
  GLOBAL_COUNTRY_CORRIDORS,
  GLOBAL_REGIONS,
  MARITIME_CHOKEPOINTS,
  resolvePrimarySourceUrl,
  UNAVAILABLE_LABEL,
} from '../data/globalCorridors';
import {
  ECOSYSTEM_DEEP_LINKS,
  NOT_CONFIRMED_LABEL,
  PROVENANCE_STAMP_META,
} from '../data/ncmCatalog';
import {
  CAMERA_PRESETS,
  TITR_NODES,
  TITR_REFERENCE_META,
  TITR_ROUTES,
} from '../data/titrData';
import type {
  CameraPresetId,
  CorridorRegionId,
  GeoPoint,
  GlobalCountryCorridor,
  GlobalMapLayerKey,
  MapLayerKey,
  MapThicknessUnit,
  MaritimeChokepoint,
  ProvenanceStamp,
  TitrNode,
  TitrRoute,
  TitrScenarioId,
  TradeFlowRecord,
} from '../types/observatory';

const IBGE_BRAZIL_GEOJSON = ibgeBrazilUfRaw as unknown as GeoJSON.GeoJsonObject;
const WORLD_COUNTRIES_GEOJSON = worldCountriesRaw as unknown as GeoJSON.GeoJsonObject;

export interface CorridorMapProps {
  mode: 'titr' | 'observatory' | 'presentation';
  scenario: TitrScenarioId;
  cameraPreset: CameraPresetId;
  focusNodeId?: string | null;
  liveFlows?: TradeFlowRecord[];
  selectedFlowId?: string | null;
  highlightedCorridorId?: string | null;
  highlightedChokepointId?: string | null;
  regionFilter?: CorridorRegionId | 'all';
  onSelectFlow?: (flow: TradeFlowRecord | null) => void;
  onSelectCorridor?: (corridor: GlobalCountryCorridor | null) => void;
  onCameraPresetChange?: (preset: CameraPresetId) => void;
  heightClassName?: string;
}

const DEFAULT_TITR_LAYERS: Record<MapLayerKey, boolean> = {
  pipelines: true,
  maritime: true,
  multimodal: true,
  terminals: true,
  refineries: true,
};

// Inicia no Observatório Global APENAS com fluxos comerciais confirmados ativos;
// camadas esquemáticas, históricas, prospectivas e chokepoints ficam opcionais.
const DEFAULT_GLOBAL_LAYERS: Record<GlobalMapLayerKey, boolean> = {
  confirmed_trade: true,
  historical_trade: false,
  estimated_route: false,
  prospective_corridor: false,
  case_study: false,
  chokepoints: false,
  schematic_corridors: false,
};

const BRAZIL_MARITIME_ANCHOR: GeoPoint = { lat: -22.71, lng: -43.27 };
const EMPTY_FLOWS: TradeFlowRecord[] = [];

function getTitrNodeColor(node: TitrNode, active: boolean): { fill: string; border: string; radius: number } {
  if (!active) {
    return { fill: '#cbd5e1', border: '#64748b', radius: 5 };
  }
  switch (node.category) {
    case 'origin_field':
      return { fill: '#0f172a', border: '#020617', radius: 6.5 };
    case 'port_chokepoint':
      if (node.id === 'novorossiysk' || node.id === 'primorsk_baltic') {
        return { fill: '#b91c1c', border: '#7f1d1d', radius: 7 };
      }
      if (node.id === 'ceyhan') {
        return { fill: '#0369a1', border: '#0c4a6e', radius: 8 };
      }
      return { fill: '#d97706', border: '#92400e', radius: 6.5 };
    case 'brazil_refinery':
      return { fill: '#0c4a6e', border: '#082f49', radius: 7 };
    case 'brazil_port':
      return { fill: '#15803d', border: '#14532d', radius: 6.5 };
  }
}

function getCategoryLabel(category: TitrNode['category']): string {
  switch (category) {
    case 'origin_field':
      return 'Campo Produtor / Hub Origem';
    case 'port_chokepoint':
      return 'Terminal Portuário / Chokepoint';
    case 'brazil_refinery':
      return 'Refinaria Brasileira';
    case 'brazil_port':
      return 'Porto Estratégico Brasileiro';
  }
}

function getChokepointNames(ids?: string[]): string {
  if (!ids || ids.length === 0) return 'Navegação oceânica direta / terrestre sem estreito crítico';
  return ids
    .map((id) => MARITIME_CHOKEPOINTS.find((c) => c.id === id)?.name || id)
    .join(' · ');
}

function formatFlowWeight(value: number, maxVal: number): number {
  if (maxVal <= 0 || value <= 0) return 2.2;
  const ratio = Math.sqrt(Math.min(1, value / maxVal));
  return Number((2 + ratio * 4.5).toFixed(2));
}

type InspectorState =
  | { kind: 'titr_node'; node: TitrNode }
  | { kind: 'titr_route'; route: TitrRoute }
  | { kind: 'live_flow'; flow: TradeFlowRecord; corridor?: GlobalCountryCorridor }
  | { kind: 'corridor'; corridor: GlobalCountryCorridor }
  | { kind: 'chokepoint'; chokepoint: MaritimeChokepoint }
  | null;

function StampBadge({ stamp }: { stamp: ProvenanceStamp }) {
  const meta = PROVENANCE_STAMP_META[stamp];
  return (
    <span
      className={`inline-block px-1.5 py-0.5 text-[9px] font-mono font-semibold border rounded ${meta.toneClass}`}
      title={meta.description}
    >
      {meta.label}
    </span>
  );
}

export const CorridorMap: React.FC<CorridorMapProps> = ({
  mode,
  scenario,
  cameraPreset,
  focusNodeId = null,
  liveFlows = EMPTY_FLOWS,
  selectedFlowId = null,
  highlightedCorridorId = null,
  highlightedChokepointId = null,
  regionFilter = 'all',
  onSelectFlow,
  onSelectCorridor,
  onCameraPresetChange,
  heightClassName = 'h-[clamp(460px,calc(100vh-225px),650px)]',
}) => {
  const isGlobalMode = mode === 'observatory';
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const overlayGroupRef = useRef<L.LayerGroup | null>(null);
  const onSelectFlowRef = useRef(onSelectFlow);
  const onSelectCorridorRef = useRef(onSelectCorridor);
  onSelectFlowRef.current = onSelectFlow;
  onSelectCorridorRef.current = onSelectCorridor;

  const [titrLayers, setTitrLayers] = useState<Record<MapLayerKey, boolean>>(DEFAULT_TITR_LAYERS);
  const [globalLayers, setGlobalLayers] = useState<Record<GlobalMapLayerKey, boolean>>(
    DEFAULT_GLOBAL_LAYERS,
  );
  const [thicknessUnit, setThicknessUnit] = useState<MapThicknessUnit>('fob_usd');
  const [layersPanelOpen, setLayersPanelOpen] = useState(false);
  const [inspector, setInspector] = useState<InspectorState>(null);
  const [recenterTick, setRecenterTick] = useState(0);

  // Separa fluxos com URF/origem mapeáveis vs registros com localização indeterminada (nunca fabrica coordenadas)
  const { mappedLiveFlows, unmappedFlowCount } = useMemo(() => {
    const mapped: Array<{
      flow: TradeFlowRecord;
      corridor?: GlobalCountryCorridor;
      originPoint: GeoPoint;
      brazilPoint: GeoPoint;
      path: GeoPoint[];
    }> = [];
    let unmapped = 0;

    for (const flow of liveFlows) {
      if (flow.nonAdditive) continue;
      if (regionFilter !== 'all' && flow.regionId && flow.regionId !== regionFilter) continue;

      const corridor = findCountryCorridor(flow.country);
      const brazilPoint = flow.brazilPosition;
      const originPoint = flow.countryPosition || corridor?.hubPosition;

      if (!brazilPoint || !originPoint || flow.geographicStatus === 'indeterminate') {
        unmapped += 1;
        continue;
      }

      const routeKey = corridor?.routeKey || 'direct_atlantic';
      const modalType = flow.modalType || corridor?.modalType || 'maritime';
      const path = buildRealisticCorridorPath({
        routeKey,
        originHub: originPoint,
        brazilPoint,
        direction: flow.flow === 'export' ? 'export' : 'import',
        modalType,
      });

      mapped.push({ flow, corridor, originPoint, brazilPoint, path });
    }

    return { mappedLiveFlows: mapped, unmappedFlowCount: unmapped };
  }, [liveFlows, regionFilter]);

  const maxFlowMetric = useMemo(() => {
    return mappedLiveFlows.reduce((max, item) => {
      const val = thicknessUnit === 'fob_usd' ? item.flow.fobUsd : item.flow.netKg;
      return val > max ? val : max;
    }, 0);
  }, [mappedLiveFlows, thicknessUnit]);

  const visibleCatalogCorridors = useMemo(() => {
    if (!isGlobalMode) return [];
    return GLOBAL_COUNTRY_CORRIDORS.filter((c) => {
      if (regionFilter !== 'all' && c.regionId !== regionFilter && c.id !== highlightedCorridorId) {
        return false;
      }
      if (c.id === highlightedCorridorId) return true;
      if (globalLayers.schematic_corridors) return true;
      if (c.defaultEvidenceLevel === 'historical_trade' && globalLayers.historical_trade) return true;
      if (c.defaultEvidenceLevel === 'estimated_route' && globalLayers.estimated_route) return true;
      if (c.defaultEvidenceLevel === 'prospective_corridor' && globalLayers.prospective_corridor) {
        return true;
      }
      if (c.defaultEvidenceLevel === 'case_study' && globalLayers.case_study) return true;
      return false;
    });
  }, [isGlobalMode, regionFilter, highlightedCorridorId, globalLayers]);

  const visibleChokepoints = useMemo(() => {
    if (!isGlobalMode) return [];
    if (globalLayers.chokepoints) return MARITIME_CHOKEPOINTS;
    if (highlightedChokepointId) {
      return MARITIME_CHOKEPOINTS.filter((cp) => cp.id === highlightedChokepointId);
    }
    return [];
  }, [isGlobalMode, globalLayers.chokepoints, highlightedChokepointId]);

  const visibleCameraPresets = useMemo(() => {
    const titrIds = new Set(['transcontinental', 'middle_corridor', 'ceyhan_hub', 'brazil_refining']);
    if (isGlobalMode) {
      return CAMERA_PRESETS.filter(
        (p) => !titrIds.has(p.id) || p.id === 'transcontinental' || p.id === 'brazil_refining',
      );
    }
    return CAMERA_PRESETS.filter((p) => titrIds.has(p.id));
  }, [isGlobalMode]);

  // Inicializa o mapa Leaflet 100% local (GeoJSON Natural Earth 1:110m + IBGE Malhas v3)
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const initialPreset = CAMERA_PRESETS.find((c) => c.id === cameraPreset) || CAMERA_PRESETS[0];
    const map = L.map(el, {
      center: [initialPreset.center.lat, initialPreset.center.lng],
      zoom: initialPreset.zoom,
      minZoom: 2,
      maxZoom: 8,
      zoomControl: true,
      attributionControl: false,
      worldCopyJump: true,
      preferCanvas: false,
    });

    // Camada vetorial mundial (Natural Earth 1:110m, domínio público, empacotada localmente)
    L.geoJSON(WORLD_COUNTRIES_GEOJSON, {
      interactive: false,
      style: {
        fillColor: '#f8fafc',
        color: '#cbd5e1',
        weight: 0.75,
        fillOpacity: 1,
      },
    }).addTo(map);

    // Camada oficial das 27 UFs do Brasil (IBGE Malhas v3, empacotada localmente)
    L.geoJSON(IBGE_BRAZIL_GEOJSON, {
      interactive: false,
      style: {
        fillColor: '#dde8f5',
        color: '#64748b',
        weight: 0.9,
        fillOpacity: 1,
      },
    }).addTo(map);

    const overlayGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    overlayGroupRef.current = overlayGroup;

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            map.invalidateSize({ animate: false });
          })
        : null;
    resizeObserver?.observe(el);

    return () => {
      resizeObserver?.disconnect();
      map.remove();
      mapRef.current = null;
      overlayGroupRef.current = null;
    };
  }, []);

  // Sincroniza foco de câmera (presets, nó, corredor, chokepoint ou fluxo selecionado)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!isGlobalMode && focusNodeId) {
      const node = TITR_NODES.find((n) => n.id === focusNodeId);
      if (node) {
        setInspector((prev) =>
          prev?.kind === 'titr_node' && prev.node.id === node.id
            ? prev
            : { kind: 'titr_node', node },
        );
        map.setView([node.position.lat, node.position.lng], 5, { animate: true });
        return;
      }
    }

    if (isGlobalMode && highlightedCorridorId) {
      const c = GLOBAL_COUNTRY_CORRIDORS.find((item) => item.id === highlightedCorridorId);
      if (c) {
        setInspector((prev) =>
          prev?.kind === 'corridor' && prev.corridor.id === c.id
            ? prev
            : { kind: 'corridor', corridor: c },
        );
        map.setView([c.hubPosition.lat, c.hubPosition.lng], 4, { animate: true });
        return;
      }
    }

    if (isGlobalMode && highlightedChokepointId) {
      const cp = MARITIME_CHOKEPOINTS.find((item) => item.id === highlightedChokepointId);
      if (cp) {
        setInspector((prev) =>
          prev?.kind === 'chokepoint' && prev.chokepoint.id === cp.id
            ? prev
            : { kind: 'chokepoint', chokepoint: cp },
        );
        map.setView([cp.position.lat, cp.position.lng], 5, { animate: true });
        return;
      }
    }

    if (isGlobalMode && selectedFlowId) {
      const matched = mappedLiveFlows.find((item) => item.flow.id === selectedFlowId);
      if (matched) {
        setInspector((prev) =>
          prev?.kind === 'live_flow' && prev.flow.id === matched.flow.id
            ? prev
            : { kind: 'live_flow', flow: matched.flow, corridor: matched.corridor },
        );
        const midLat = (matched.originPoint.lat + matched.brazilPoint.lat) / 2;
        const midLng = (matched.originPoint.lng + matched.brazilPoint.lng) / 2;
        map.setView([midLat, midLng], 3, { animate: true });
        return;
      }
    }

    const preset = CAMERA_PRESETS.find((c) => c.id === cameraPreset) || CAMERA_PRESETS[0];
    map.setView([preset.center.lat, preset.center.lng], preset.zoom, { animate: true });
  }, [
    isGlobalMode,
    cameraPreset,
    focusNodeId,
    highlightedCorridorId,
    highlightedChokepointId,
    selectedFlowId,
    recenterTick,
    mappedLiveFlows,
  ]);

  // Renderiza sobreposições interativas (fluxos, corredores, chokepoints, nós/rotas TITR)
  useEffect(() => {
    const group = overlayGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (isGlobalMode) {
      // 1) Corredores esquemáticos / históricos / prospectivos (opcionais)
      for (const corridor of visibleCatalogCorridors) {
        const isHighlighted = corridor.id === highlightedCorridorId;
        const ev = EVIDENCE_LEVELS[corridor.defaultEvidenceLevel];
        const pathPts = buildRealisticCorridorPath({
          routeKey: corridor.routeKey,
          originHub: corridor.hubPosition,
          brazilPoint: BRAZIL_MARITIME_ANCHOR,
          direction: 'import',
          modalType: corridor.modalType,
        });
        const latLngs: [number, number][] = pathPts.map((p) => [p.lat, p.lng]);

        const dashArray =
          ev.lineStyle === 'dotted' ? '2 6' : ev.lineStyle === 'dashed' ? '8 6' : undefined;

        const poly = L.polyline(latLngs, {
          color: isHighlighted ? '#0f172a' : ev.color,
          weight: isHighlighted ? 3.2 : 1.7,
          opacity: isHighlighted ? 0.95 : 0.65,
          dashArray,
        });
        poly.bindTooltip(`${corridor.name} · ${ev.shortLabel} (rota esquemática)`, {
          sticky: true,
          className: 'obs-map-tooltip',
        });
        poly.on('click', () => {
          setInspector({ kind: 'corridor', corridor });
          onSelectCorridorRef.current?.(corridor);
        });
        poly.addTo(group);

        const hubMarker = L.circleMarker([corridor.hubPosition.lat, corridor.hubPosition.lng], {
          radius: isHighlighted ? 7 : 4.5,
          color: '#ffffff',
          weight: 1.5,
          fillColor: ev.color,
          fillOpacity: 0.9,
        });
        hubMarker.bindTooltip(`${corridor.name} — ${corridor.hubName}`, {
          direction: 'top',
          className: 'obs-map-tooltip',
        });
        hubMarker.on('click', () => {
          setInspector({ kind: 'corridor', corridor });
          onSelectCorridorRef.current?.(corridor);
        });
        hubMarker.addTo(group);
      }

      // 2) Fluxos comerciais confirmados (Comex Stat / ANP)
      if (globalLayers.confirmed_trade) {
        const seenUrf = new Set<string>();
        const seenOrigins = new Set<string>();

        for (const item of mappedLiveFlows.slice(0, 80)) {
          const { flow, corridor, originPoint, brazilPoint, path } = item;
          const isSelected = flow.id === selectedFlowId;
          const metricVal = thicknessUnit === 'fob_usd' ? flow.fobUsd : flow.netKg;
          const weight = isSelected ? 5 : formatFlowWeight(metricVal, maxFlowMetric);
          const color =
            flow.flow === 'export'
              ? '#0f766e'
              : flow.familyId === 'fuels'
                ? '#b45309'
                : flow.familyId === 'natural_gas'
                  ? '#0d9488'
                  : '#0369a1';

          const latLngs: [number, number][] = path.map((p) => [p.lat, p.lng]);
          // Linha tracejada longa para indicar trajeto marítimo esquemático associado a fluxo comercial confirmado
          const poly = L.polyline(latLngs, {
            color: isSelected ? '#0f172a' : color,
            weight,
            opacity: isSelected ? 0.98 : 0.78,
            dashArray: flow.modalType === 'pipeline' ? undefined : '10 4',
          });
          const tonsLabel =
            flow.netKgMissing || flow.netKg <= 0
              ? NOT_CONFIRMED_LABEL
              : `${(flow.netKg / 1_000_000).toFixed(1)} kt`;
          const fobLabel =
            flow.fobMissing || flow.fobUsd <= 0
              ? NOT_CONFIRMED_LABEL
              : `US$ ${(flow.fobUsd / 1_000_000).toFixed(1)} M`;
          poly.bindTooltip(
            `${flow.country} → ${flow.urf} · ${tonsLabel} · ${fobLabel} (rota esquemática)`,
            { sticky: true, className: 'obs-map-tooltip' },
          );
          poly.on('click', () => {
            setInspector({ kind: 'live_flow', flow, corridor });
            onSelectFlowRef.current?.(flow);
          });
          poly.addTo(group);

          const originKey = `${originPoint.lat.toFixed(2)},${originPoint.lng.toFixed(2)}`;
          if (!seenOrigins.has(originKey) || isSelected) {
            seenOrigins.add(originKey);
            const originMarker = L.circleMarker([originPoint.lat, originPoint.lng], {
              radius: isSelected ? 7.5 : 5.5,
              color: '#ffffff',
              weight: 1.5,
              fillColor: color,
              fillOpacity: 0.95,
            });
            originMarker.bindTooltip(
              `${flow.country}${corridor ? ` (${corridor.hubName})` : ''} · Origem/Destino aduaneiro`,
              { direction: 'top', className: 'obs-map-tooltip' },
            );
            originMarker.on('click', () => {
              setInspector({ kind: 'live_flow', flow, corridor });
              onSelectFlowRef.current?.(flow);
            });
            originMarker.addTo(group);
          }

          const urfKey = `${brazilPoint.lat.toFixed(2)},${brazilPoint.lng.toFixed(2)}`;
          if (!seenUrf.has(urfKey) || isSelected) {
            seenUrf.add(urfKey);
            const urfMarker = L.circleMarker([brazilPoint.lat, brazilPoint.lng], {
              radius: isSelected ? 7 : 5,
              color: '#0f172a',
              weight: 1.5,
              fillColor: '#15803d',
              fillOpacity: 0.95,
            });
            urfMarker.bindTooltip(`URF ${flow.urf} (unidade aduaneira — não comprova terminal)`, {
              direction: 'top',
              className: 'obs-map-tooltip',
            });
            urfMarker.on('click', () => {
              setInspector({ kind: 'live_flow', flow, corridor });
              onSelectFlowRef.current?.(flow);
            });
            urfMarker.addTo(group);
          }
        }
      }

      // 3) Chokepoints marítimos (9 estreitos/canais)
      for (const cp of visibleChokepoints) {
        const isHi = cp.id === highlightedChokepointId;
        const cpMarker = L.circleMarker([cp.position.lat, cp.position.lng], {
          radius: isHi ? 8.5 : 6,
          color: '#78350f',
          weight: 2,
          fillColor: '#f59e0b',
          fillOpacity: 0.95,
        });
        cpMarker.bindTooltip(`Chokepoint: ${cp.name} (${cp.regionLabel})`, {
          direction: 'top',
          className: 'obs-map-tooltip',
        });
        cpMarker.on('click', () => {
          setInspector({ kind: 'chokepoint', chokepoint: cp });
        });
        cpMarker.addTo(group);
      }
    } else {
      // Modo TITR / Apresentação
      for (const route of TITR_ROUTES) {
        if (!titrLayers[route.layer]) continue;
        const active = scenario === 'all' || route.scenarios.includes(scenario);
        const latLngs: [number, number][] = route.path.map((p) => [p.lat, p.lng]);

        const poly = L.polyline(latLngs, {
          color: active ? route.color : '#94a3b8',
          weight: active ? 3.4 : 1.5,
          opacity: active ? 0.92 : 0.35,
          dashArray: route.style === 'dashed' ? '8 6' : undefined,
        });
        poly.bindTooltip(`${route.name} · ${route.capacityOrLength}`, {
          sticky: true,
          className: 'obs-map-tooltip',
        });
        poly.on('click', () => {
          setInspector({ kind: 'titr_route', route });
        });
        poly.addTo(group);
      }

      for (const node of TITR_NODES) {
        const isRefinery = node.category === 'brazil_refinery';
        if (isRefinery && !titrLayers.refineries) continue;
        if (!isRefinery && !titrLayers.terminals) continue;

        const active = scenario === 'all' || node.scenarios.includes(scenario);
        const style = getTitrNodeColor(node, active);
        const isFocused = node.id === focusNodeId;

        const marker = L.circleMarker([node.position.lat, node.position.lng], {
          radius: isFocused ? style.radius + 2.5 : style.radius,
          color: isFocused ? '#0f172a' : style.border,
          weight: isFocused ? 2.5 : 1.5,
          fillColor: style.fill,
          fillOpacity: active ? 0.95 : 0.45,
        });
        marker.bindTooltip(`${node.name} (${node.country})`, {
          direction: 'top',
          className: 'obs-map-tooltip',
        });
        marker.on('click', () => {
          setInspector({ kind: 'titr_node', node });
        });
        marker.addTo(group);
      }
    }
  }, [
    isGlobalMode,
    visibleCatalogCorridors,
    highlightedCorridorId,
    globalLayers.confirmed_trade,
    mappedLiveFlows,
    selectedFlowId,
    thicknessUnit,
    maxFlowMetric,
    visibleChokepoints,
    highlightedChokepointId,
    titrLayers,
    scenario,
    focusNodeId,
  ]);

  return (
    <div
      className={`relative isolate z-0 w-full ${heightClassName} rounded-lg border border-slate-200 overflow-hidden bg-[#eaf1f8]`}
    >
      {/* Canvas Vetorial Leaflet Local (sem chaves, tiles ou scripts externos) */}
      <div
        ref={containerRef}
        className="w-full h-full z-0"
        aria-label="Mapa geoespacial vetorial local de fluxos energéticos"
      />

      {/* Barra superior esquerda: Presets de Câmera + Recentralizar */}
      <div className="absolute top-3 left-12 z-[400] flex flex-wrap items-center gap-1 max-w-[calc(100%-170px)]">
        <div className="inline-flex flex-wrap items-center gap-1 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-md p-1 shadow-xs">
          {visibleCameraPresets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onCameraPresetChange?.(preset.id)}
              className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                cameraPreset === preset.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {preset.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setRecenterTick((t) => t + 1)}
            title="Recentralizar enquadramento atual"
            className="p-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded"
            aria-label="Recentralizar mapa"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {isGlobalMode && unmappedFlowCount > 0 && (
          <div
            className="inline-flex items-center gap-1 bg-amber-50/95 border border-amber-300 text-amber-950 rounded-md px-2 py-1 text-[10px] font-medium shadow-xs"
            title="Registros sem URF ou país mapeável permanecem na tabela e não recebem coordenadas genéricas artificiais"
          >
            <AlertTriangle className="w-3 h-3 text-amber-700 shrink-0" />
            <span>{unmappedFlowCount} reg. sem geolocalização confirmada (fora do mapa)</span>
          </div>
        )}
      </div>

      {/* Barra superior direita: Botão de Camadas */}
      <div className="absolute top-3 right-3 z-[400] flex flex-col items-end gap-2">
        <button
          type="button"
          onClick={() => setLayersPanelOpen((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white/95 backdrop-blur-xs text-slate-800 border border-slate-200 rounded-md shadow-xs hover:bg-slate-50"
        >
          <Layers className="w-3.5 h-3.5 text-sky-800" />
          Camadas
        </button>

        {layersPanelOpen && (
          <div className="w-72 bg-white/98 backdrop-blur-xs border border-slate-200 rounded-lg shadow-md p-3.5 text-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="font-semibold text-slate-900">
                {isGlobalMode ? 'Camadas Globais & Evidência' : 'Camadas do Estudo TITR'}
              </span>
              <button
                type="button"
                onClick={() => setLayersPanelOpen(false)}
                className="text-slate-400 hover:text-slate-700"
                aria-label="Fechar painel de camadas"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {isGlobalMode ? (
              <>
                <div className="space-y-1.5">
                  {(
                    [
                      ['confirmed_trade', 'Fluxos comerciais confirmados (Comex/ANP)'],
                      ['chokepoints', '9 Chokepoints marítimos (referência)'],
                      ['schematic_corridors', 'Todos os corredores esquemáticos'],
                      ['historical_trade', 'Fluxos históricos (estimativa)'],
                      ['estimated_route', 'Trajetos logísticos estimados'],
                      ['prospective_corridor', 'Corredores prospectivos (hipótese)'],
                      ['case_study', 'Estudos de caso (TITR/KEBCO)'],
                    ] as [GlobalMapLayerKey, string][]
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex items-center gap-2 text-[11px] text-slate-700 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={globalLayers[key]}
                        onChange={(e) =>
                          setGlobalLayers((prev) => ({ ...prev, [key]: e.target.checked }))
                        }
                        className="rounded border-slate-300 text-sky-800"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-1">
                  <div className="text-[11px] font-medium text-slate-700">
                    Espessura das linhas (unidade única)
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setThicknessUnit('fob_usd')}
                      className={`px-2 py-1 rounded text-[11px] font-medium border ${
                        thicknessUnit === 'fob_usd'
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      Valor FOB (US$)
                    </button>
                    <button
                      type="button"
                      onClick={() => setThicknessUnit('tons')}
                      className={`px-2 py-1 rounded text-[11px] font-medium border ${
                        thicknessUnit === 'tons'
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      Massa (t / kg)
                    </button>
                  </div>
                </div>

                <p className="text-[10px] text-slate-500 leading-snug pt-1 border-t border-slate-100">
                  Atenção metodológica: traços marítimos são <strong>rotas esquemáticas</strong>{' '}
                  (ESTIMATIVA DOCUMENTADA). Origem aduaneira e URF não comprovam rota naval,
                  terminal físico ou refinaria destino.
                </p>
              </>
            ) : (
              <div className="space-y-1.5">
                {(
                  [
                    ['pipelines', 'Oleodutos (BTC, CPC, Kirkuk-Ceyhan)'],
                    ['maritime', 'Rotas marítimas esquemáticas'],
                    ['multimodal', 'Corredor ferroviário / multimodal TITR'],
                    ['terminals', 'Campos, portos e chokepoints'],
                    ['refineries', 'Refinarias brasileiras (compatibilidade)'],
                  ] as [MapLayerKey, string][]
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center gap-2 text-[11px] text-slate-700 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={titrLayers[key]}
                      onChange={(e) =>
                        setTitrLayers((prev) => ({ ...prev, [key]: e.target.checked }))
                      }
                      className="rounded border-slate-300 text-sky-800"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Painel Inspetor (inferior direito) com selo de proveniência e fonte clicável */}
      {inspector && (
        <div className="absolute bottom-10 right-3 z-[400] w-[min(370px,calc(100%-24px))] bg-white/98 backdrop-blur-xs border border-slate-200 rounded-lg shadow-lg p-4 text-xs space-y-2.5 max-h-[65%] overflow-y-auto thin-scrollbar">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1">
              {inspector.kind === 'live_flow' && (
                <>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StampBadge stamp={inspector.flow.provenanceStamp || 'FATO CONFIRMADO'} />
                    <span className="text-[10px] font-mono text-amber-800">
                      Trajeto no mapa: rota esquemática
                    </span>
                  </div>
                  <div className="font-semibold text-sm text-slate-900">
                    {inspector.flow.country} ·{' '}
                    {inspector.flow.flow === 'export' ? 'Exportação' : 'Importação'}
                  </div>
                </>
              )}
              {inspector.kind === 'corridor' && (
                <>
                  <StampBadge
                    stamp={
                      inspector.corridor.provenanceStamp ||
                      getProvenanceStampForEvidence(inspector.corridor.defaultEvidenceLevel)
                    }
                  />
                  <div className="font-semibold text-sm text-slate-900">
                    {inspector.corridor.name} — {inspector.corridor.hubName}
                  </div>
                </>
              )}
              {inspector.kind === 'chokepoint' && (
                <>
                  <StampBadge
                    stamp={inspector.chokepoint.provenanceStamp || 'ESTIMATIVA DOCUMENTADA'}
                  />
                  <div className="font-semibold text-sm text-slate-900">
                    {inspector.chokepoint.name} ({inspector.chokepoint.regionLabel})
                  </div>
                </>
              )}
              {inspector.kind === 'titr_node' && (
                <>
                  <StampBadge
                    stamp={inspector.node.provenanceStamp || 'ESTIMATIVA DOCUMENTADA'}
                  />
                  <div className="font-semibold text-sm text-slate-900">
                    {inspector.node.name} ({inspector.node.country})
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {getCategoryLabel(inspector.node.category)}
                  </div>
                </>
              )}
              {inspector.kind === 'titr_route' && (
                <>
                  <StampBadge
                    stamp={inspector.route.provenanceStamp || 'ESTIMATIVA DOCUMENTADA'}
                  />
                  <div className="font-semibold text-sm text-slate-900">
                    {inspector.route.name}
                  </div>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setInspector(null);
                onSelectFlow?.(null);
                onSelectCorridor?.(null);
              }}
              className="p-1 text-slate-400 hover:text-slate-800 shrink-0"
              aria-label="Fechar inspetor do mapa"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {inspector.kind === 'live_flow' && (
            <div className="space-y-2 text-[11px] text-slate-700">
              <div className="grid grid-cols-2 gap-2 font-mono tabular-nums bg-slate-50 p-2 rounded border border-slate-100">
                <div>
                  <div className="font-sans text-[10px] text-slate-500">Massa Líquida</div>
                  <div className="font-semibold text-slate-900">
                    {inspector.flow.netKgMissing || inspector.flow.netKg <= 0
                      ? NOT_CONFIRMED_LABEL
                      : `${(inspector.flow.netKg / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kt`}
                  </div>
                </div>
                <div>
                  <div className="font-sans text-[10px] text-slate-500">Valor FOB</div>
                  <div className="font-semibold text-slate-900">
                    {inspector.flow.fobMissing || inspector.flow.fobUsd <= 0
                      ? NOT_CONFIRMED_LABEL
                      : `US$ ${(inspector.flow.fobUsd / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} M`}
                  </div>
                </div>
              </div>
              <div>
                <strong>Produto/NCM:</strong>{' '}
                {inspector.flow.productId
                  ? `${ENERGY_PRODUCTS[inspector.flow.productId].name} (${inspector.flow.ncm || ENERGY_PRODUCTS[inspector.flow.productId].formattedNcm})`
                  : inspector.flow.productLabel || NOT_CONFIRMED_LABEL}
              </div>
              <div>
                <strong>URF aduaneira:</strong> {inspector.flow.urf} ({inspector.flow.mappedTerminal})
              </div>
              <div>
                <strong>Empresa documentada:</strong>{' '}
                {inspector.flow.importerName || UNAVAILABLE_LABEL}
              </div>
              <div className="p-2 bg-amber-50/70 border border-amber-200 rounded text-[10px] text-amber-950">
                URF representa jurisdição aduaneira, não terminal físico nem refinaria. A linha
                tracejada no mapa é uma aproximação esquemática, não rastreamento naval AIS.
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[10px] text-slate-500">
                <span>Período: {inspector.flow.periodLabel}</span>
                <a
                  href={
                    inspector.flow.sourceUrl ||
                    resolvePrimarySourceUrl(inspector.flow.sourceName || 'Comex Stat / MDIC')
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 text-sky-800 hover:underline"
                >
                  {inspector.flow.sourceName || 'Comex Stat / MDIC'}
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
            </div>
          )}

          {inspector.kind === 'corridor' && (
            <div className="space-y-2 text-[11px] text-slate-700">
              <p className="leading-relaxed">{inspector.corridor.notes}</p>
              <div>
                <strong>Contexto:</strong> {inspector.corridor.defaultDirectionContext}
              </div>
              <div>
                <strong>Passagens marítimas:</strong>{' '}
                {getChokepointNames(inspector.corridor.chokepoints)}
              </div>
              <div>
                <strong>Produtos (NCM):</strong>{' '}
                {inspector.corridor.applicableProducts
                  .map((p) => `${ENERGY_PRODUCTS[p].shortName} (${ENERGY_PRODUCTS[p].formattedNcm})`)
                  .join(' · ')}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 text-[10px] text-slate-500">
                <span>
                  Corte: {inspector.corridor.referenceDate} · Unid.:{' '}
                  {inspector.corridor.unit || 't · US$ FOB'}
                </span>
                <a
                  href={
                    inspector.corridor.sourceUrl ||
                    resolvePrimarySourceUrl(inspector.corridor.sourceName)
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 text-sky-800 hover:underline"
                >
                  {inspector.corridor.sourceName}
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
            </div>
          )}

          {inspector.kind === 'chokepoint' && (
            <div className="space-y-2 text-[11px] text-slate-700">
              <p className="leading-relaxed">{inspector.chokepoint.strategicRole}</p>
              <div>
                <strong>Regiões impactadas:</strong>{' '}
                {inspector.chokepoint.affectedRegions
                  .map((rid) => GLOBAL_REGIONS.find((r) => r.id === rid)?.shortName || rid)
                  .join(' · ')}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 text-[10px] text-slate-500">
                <span>Corte: {inspector.chokepoint.referenceDate}</span>
                <a
                  href={
                    inspector.chokepoint.sourceUrl ||
                    resolvePrimarySourceUrl(inspector.chokepoint.sourceName)
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 text-sky-800 hover:underline"
                >
                  {inspector.chokepoint.sourceName}
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
            </div>
          )}

          {inspector.kind === 'titr_node' && (
            <div className="space-y-2 text-[11px] text-slate-700">
              <p className="leading-relaxed">{inspector.node.role}</p>
              <div className="font-mono text-slate-800 bg-slate-50 p-2 rounded border border-slate-100">
                {inspector.node.highlightMetric || inspector.node.capacity || NOT_CONFIRMED_LABEL}
              </div>
              {inspector.node.capacity && (
                <div className="text-slate-700 bg-slate-50/70 p-2 rounded border border-slate-200">
                  <strong>Capacidade / referência:</strong> {inspector.node.capacity}
                  {inspector.node.kebcoCompatibility && inspector.node.kebcoCompatibility !== 'N/A'
                    ? ` · Compatibilidade KEBCO: ${inspector.node.kebcoCompatibility}`
                    : ''}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 text-[10px] text-slate-500">
                <span>
                  Corte: {inspector.node.cutoffDate || '2025'} · Unid.:{' '}
                  {inspector.node.unit || 'Referência técnica'}
                </span>
                <a
                  href={inspector.node.sourceUrl || TITR_REFERENCE_META.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 text-sky-800 hover:underline"
                >
                  {inspector.node.sourceName || 'Caderno TITR/KEBCO · Zenodo'}
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
              {(inspector.node.category === 'brazil_refinery' ||
                inspector.node.category === 'brazil_port') && (
                <a
                  href={ECOSYSTEM_DEEP_LINKS.malhaMaterials}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-800 hover:underline"
                >
                  Ver infraestrutura interna na Malha Energética
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          )}

          {inspector.kind === 'titr_route' && (
            <div className="space-y-2 text-[11px] text-slate-700">
              <p className="leading-relaxed">{inspector.route.summary}</p>
              <div className="grid grid-cols-2 gap-2 font-mono bg-slate-50 p-2 rounded border border-slate-100">
                <div>
                  <div className="font-sans text-[10px] text-slate-500">Capacidade / Extensão</div>
                  <div className="font-semibold text-slate-900">
                    {inspector.route.capacityOrLength}
                  </div>
                </div>
                <div>
                  <div className="font-sans text-[10px] text-slate-500">Risco</div>
                  <div className="font-semibold text-slate-900">{inspector.route.risk}</div>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 text-[10px] text-slate-500">
                <span>Corte: {inspector.route.cutoffDate || '2025'}</span>
                <a
                  href={inspector.route.sourceUrl || TITR_REFERENCE_META.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 text-sky-800 hover:underline"
                >
                  {inspector.route.sourceName || 'Caderno TITR/KEBCO · Zenodo'}
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Rodapé cartográfico local (IBGE Malhas v3 + Natural Earth 1:110m · zero tiles/chaves externas) */}
      <div className="absolute bottom-2 left-2 z-[400] bg-white/92 backdrop-blur-xs border border-slate-200 rounded px-2.5 py-1 text-[10px] text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-0.5 shadow-xs max-w-[calc(100%-16px)]">
        <span className="inline-flex items-center gap-1 font-medium text-slate-800">
          <Compass className="w-3 h-3 text-sky-800" />
          Leaflet Local (sem chave/tiles externos)
        </span>
        <span aria-hidden="true">·</span>
        <a
          href="https://servicodados.ibge.gov.br/api/docs/malhas?versao=3"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sky-800 hover:underline"
        >
          Brasil: IBGE Malhas v3
        </a>
        <span aria-hidden="true">·</span>
        <span>Mundo: Natural Earth 1:110m (Public Domain)</span>
        <span aria-hidden="true">·</span>
        <span className="inline-flex items-center gap-1 text-slate-500">
          <Info className="w-3 h-3" />
          Traços marítimos ilustrativos/esquemáticos
        </span>
        {isGlobalMode && (
          <span className="inline-flex items-center gap-1 text-slate-500">
            <MapPin className="w-3 h-3 text-emerald-700" />
            {mappedLiveFlows.length} fluxo(s) geolocalizado(s)
          </span>
        )}
      </div>
    </div>
  );
};
