import React, { useEffect, useMemo, useState } from 'react';
import {
  Anchor,
  ArrowUpRight,
  Compass,
  ExternalLink,
  MapPin,
  Search,
} from 'lucide-react';
import {
  ENERGY_PRODUCTS,
  EVIDENCE_LEVELS,
  GLOBAL_COUNTRY_CORRIDORS,
  GLOBAL_REGIONS,
  MARITIME_CHOKEPOINTS,
  getProvenanceStampForEvidence,
  normalizeTextKey,
  resolvePrimarySourceUrl,
} from '../data/globalCorridors';
import { NOT_CONFIRMED_LABEL, PROVENANCE_STAMP_META } from '../data/ncmCatalog';
import type { StudySlotId } from '../lib/urlState';
import type {
  CorridorModalType,
  CorridorRegionId,
  EnergyProductId,
  EvidenceLevel,
  GlobalCountryCorridor,
  MaritimeChokepoint,
  TradeFlowRecord,
} from '../types/observatory';

const STUDY_SHORT_LABELS: Record<string, string> = {
  titr_kebco: 'Corredor Médio (TITR)',
  atlantic_waf_roadmap: 'Atlântico Sul & Áfr. Ocidental',
  asia_lng_roadmap: 'Corredor Asiático & GNL',
  fuels_refining_roadmap: 'Combustíveis & Refino',
};

interface GlobalCorridorsViewProps {
  activeFlows: TradeFlowRecord[];
  queriedPeriodLabel: string;
  initialRegion?: CorridorRegionId | 'all';
  onInspectCorridorOnMap: (corridor: GlobalCountryCorridor) => void;
  onInspectChokepointOnMap: (chokepoint: MaritimeChokepoint) => void;
  onOpenStudy: (studyId: StudySlotId) => void;
}

const MODAL_LABELS: Record<CorridorModalType, string> = {
  maritime: 'Marítimo',
  pipeline: 'Gasoduto terrestre',
  multimodal: 'Multimodal / Marítimo',
};

export const GlobalCorridorsView: React.FC<GlobalCorridorsViewProps> = ({
  activeFlows,
  queriedPeriodLabel,
  initialRegion = 'all',
  onInspectCorridorOnMap,
  onInspectChokepointOnMap,
  onOpenStudy,
}) => {
  const [selectedRegion, setSelectedRegion] = useState<CorridorRegionId | 'all'>(initialRegion);
  const [selectedProduct, setSelectedProduct] = useState<EnergyProductId | 'all'>('all');
  const [selectedModal, setSelectedModal] = useState<CorridorModalType | 'all'>('all');
  const [selectedEvidence, setSelectedEvidence] = useState<EvidenceLevel | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setSelectedRegion(initialRegion);
  }, [initialRegion]);

  // Indexa fluxos confirmados atualmente carregados no Observatório por país normalizado
  const confirmedByCountry = useMemo(() => {
    const map = new Map<
      string,
      { fobUsd: number; netKg: number; records: number; directions: Set<string>; products: Set<string> }
    >();
    activeFlows.forEach((row) => {
      const key = normalizeTextKey(row.country);
      const curr = map.get(key) || {
        fobUsd: 0,
        netKg: 0,
        records: 0,
        directions: new Set<string>(),
        products: new Set<string>(),
      };
      curr.fobUsd += row.fobUsd;
      curr.netKg += row.netKg;
      curr.records += 1;
      curr.directions.add(
        row.flow === 'import'
          ? 'Importação'
          : row.flow === 'export'
            ? 'Exportação'
            : 'Indeterminada',
      );
      if (row.productId) curr.products.add(ENERGY_PRODUCTS[row.productId].shortName);
      map.set(key, curr);
    });
    return map;
  }, [activeFlows]);

  const getConfirmedStats = (corridor: GlobalCountryCorridor) => {
    const keys = [normalizeTextKey(corridor.name), ...corridor.comexAliases.map(normalizeTextKey)];
    for (const k of keys) {
      if (!k) continue;
      const direct = confirmedByCountry.get(k);
      if (direct) return direct;
    }
    return null;
  };

  const filteredCorridors = useMemo(() => {
    const q = normalizeTextKey(searchQuery);
    return GLOBAL_COUNTRY_CORRIDORS.filter((c) => {
      if (selectedRegion !== 'all' && c.regionId !== selectedRegion) return false;
      if (selectedProduct !== 'all' && !c.applicableProducts.includes(selectedProduct)) return false;
      if (selectedModal !== 'all' && c.modalType !== selectedModal) return false;

      const confirmed = getConfirmedStats(c);
      const effectiveEvidence: EvidenceLevel = confirmed ? 'confirmed_trade' : c.defaultEvidenceLevel;
      if (selectedEvidence !== 'all' && effectiveEvidence !== selectedEvidence && c.defaultEvidenceLevel !== selectedEvidence) {
        return false;
      }

      if (!q) return true;
      const regionName = GLOBAL_REGIONS.find((r) => r.id === c.regionId)?.name || '';
      return (
        normalizeTextKey(c.name).includes(q) ||
        normalizeTextKey(c.hubName).includes(q) ||
        normalizeTextKey(regionName).includes(q) ||
        normalizeTextKey(c.notes).includes(q) ||
        normalizeTextKey(c.subCorridorLabel || '').includes(q)
      );
    });
  }, [selectedRegion, selectedProduct, selectedModal, selectedEvidence, searchQuery, confirmedByCountry]);

  const groupedByRegion = useMemo(() => {
    return GLOBAL_REGIONS.map((region) => ({
      region,
      items: filteredCorridors.filter((c) => c.regionId === region.id),
    })).filter((g) => g.items.length > 0);
  }, [filteredCorridors]);

  const totalConfirmedCatalogCountries = useMemo(() => {
    return GLOBAL_COUNTRY_CORRIDORS.filter((c) => Boolean(getConfirmedStats(c))).length;
  }, [confirmedByCountry]);

  // Parceiros retornados pelo Comex Stat / ANP que ainda não constam no catálogo inicial de 56 eixos
  const dynamicPartners = useMemo(() => {
    const knownKeys = new Set<string>();
    GLOBAL_COUNTRY_CORRIDORS.forEach((c) => {
      knownKeys.add(normalizeTextKey(c.name));
      c.comexAliases.forEach((a) => knownKeys.add(normalizeTextKey(a)));
    });
    const out: {
      country: string;
      fobUsd: number;
      netKg: number;
      records: number;
      products: string[];
      directions: string[];
    }[] = [];
    const seen = new Map<
      string,
      {
        country: string;
        fobUsd: number;
        netKg: number;
        records: number;
        products: Set<string>;
        directions: Set<string>;
      }
    >();
    activeFlows.forEach((row) => {
      const k = normalizeTextKey(row.country);
      if (!k || knownKeys.has(k)) return;
      const curr = seen.get(k) || {
        country: row.country,
        fobUsd: 0,
        netKg: 0,
        records: 0,
        products: new Set<string>(),
        directions: new Set<string>(),
      };
      curr.fobUsd += row.fobUsd;
      curr.netKg += row.netKg;
      curr.records += 1;
      if (row.productId) curr.products.add(ENERGY_PRODUCTS[row.productId].shortName);
      curr.directions.add(
        row.flow === 'import'
          ? 'Importação'
          : row.flow === 'export'
            ? 'Exportação'
            : 'Indeterminada',
      );
      seen.set(k, curr);
    });
    seen.forEach((v) => {
      out.push({
        country: v.country,
        fobUsd: v.fobUsd,
        netKg: v.netKg,
        records: v.records,
        products: Array.from(v.products),
        directions: Array.from(v.directions),
      });
    });
    return out.sort((a, b) => b.fobUsd - a.fobUsd);
  }, [activeFlows]);

  return (
    <div className="space-y-8">
      {/* Cabeçalho Metodológico dos 11 Corredores Globais */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-mono text-slate-500">
              11 Corredores Geográficos · {GLOBAL_COUNTRY_CORRIDORS.length} Países e Eixos · 9 Chokepoints · Petróleo, Gás Natural &amp; Combustíveis
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Catálogo de Corredores Internacionais de Petróleo, Gás Natural e Combustíveis
            </h1>
            <p className="text-sm text-slate-600 max-w-4xl leading-relaxed">
              Mapeamento estrutural dos corredores marítimos e dutoviários relacionados ao Brasil. A presença de um país no catálogo <strong>não implica fluxo comercial ativo</strong>: os volumes confirmados refletem estritamente o período consultado no Comex Stat / ANP (<span className="font-mono text-slate-800">{queriedPeriodLabel}</span>), e novos parceiros detectados nas bases oficiais aparecem automaticamente abaixo.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 font-mono tabular-nums text-xs shrink-0">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded">
              <div className="font-sans text-slate-500">Regiões</div>
              <div className="text-base font-bold text-slate-900 mt-0.5">{GLOBAL_REGIONS.length}</div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded">
              <div className="font-sans text-slate-500">Ativos no recorte</div>
              <div className="text-base font-bold text-sky-900 mt-0.5">
                {totalConfirmedCatalogCountries + dynamicPartners.length}
              </div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded">
              <div className="font-sans text-slate-500">Chokepoints</div>
              <div className="text-base font-bold text-amber-800 mt-0.5">{MARITIME_CHOKEPOINTS.length}</div>
            </div>
          </div>
        </div>

        {/* Régua editorial dos 5 níveis de evidência (texto + padrão de linha, sem depender só de cor) */}
        <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          {(Object.values(EVIDENCE_LEVELS) as (typeof EVIDENCE_LEVELS)[EvidenceLevel][]).map((ev) => (
            <div key={ev.id} className="space-y-1">
              <div className="flex items-center gap-2 font-semibold text-slate-900">
                <span
                  className="inline-block w-5 h-0.5 shrink-0"
                  style={{
                    borderTop:
                      ev.lineStyle === 'dotted'
                        ? `2px dotted ${ev.color}`
                        : ev.lineStyle === 'dashed'
                          ? `2px dashed ${ev.color}`
                          : `2px solid ${ev.color}`,
                  }}
                />
                <span>{ev.shortLabel}</span>
              </div>
              <div className="text-[10px] font-mono text-slate-500">{ev.linePatternLabel}</div>
              <p className="text-[11px] text-slate-500 leading-snug">{ev.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Barra de Filtros do Catálogo */}
      <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedRegion('all')}
            className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              selectedRegion === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900'
            }`}
          >
            Todas as regiões ({GLOBAL_COUNTRY_CORRIDORS.length})
          </button>
          {GLOBAL_REGIONS.map((region) => {
            const count = GLOBAL_COUNTRY_CORRIDORS.filter((c) => c.regionId === region.id).length;
            return (
              <button
                key={region.id}
                type="button"
                onClick={() => setSelectedRegion(region.id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  selectedRegion === region.id
                    ? 'bg-sky-800 text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                {region.shortName} ({count})
              </button>
            );
          })}
        </div>

        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2.5 text-xs">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar país, hub portuário, gasoduto ou corredor..."
              className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-md focus:outline-none focus:border-sky-600"
            />
          </div>

          <select
            value={selectedProduct}
            onChange={(e) => setSelectedProduct(e.target.value as EnergyProductId | 'all')}
            className="px-2.5 py-1.5 border border-slate-200 rounded-md bg-white text-slate-700 focus:outline-none focus:border-sky-600"
            aria-label="Filtrar por produto energético"
          >
            <option value="all">Todos os produtos</option>
            <option value="crude_oil">Petróleo Bruto (2709.00.10)</option>
            <option value="lng">GNL (2711.11.00)</option>
            <option value="natural_gas">Gás Natural Gasoso (2711.21.00)</option>
            <option value="diesel">Óleo Diesel (2710.19.21)</option>
            <option value="gasoline">Gasolinas — Outras (2710.12.59)</option>
            <option value="jet_fuel">QAV (2710.19.11)</option>
            <option value="lpg">GLP (2711.19.10 + Propano/Butano)</option>
            <option value="fuel_oil">Óleo Combustível (2710.19.22)</option>
          </select>

          <select
            value={selectedModal}
            onChange={(e) => setSelectedModal(e.target.value as CorridorModalType | 'all')}
            className="px-2.5 py-1.5 border border-slate-200 rounded-md bg-white text-slate-700 focus:outline-none focus:border-sky-600"
            aria-label="Filtrar por modal"
          >
            <option value="all">Todos os modais</option>
            <option value="maritime">Marítimo</option>
            <option value="pipeline">Gasoduto terrestre</option>
            <option value="multimodal">Multimodal / Marítimo</option>
          </select>

          <select
            value={selectedEvidence}
            onChange={(e) => setSelectedEvidence(e.target.value as EvidenceLevel | 'all')}
            className="px-2.5 py-1.5 border border-slate-200 rounded-md bg-white text-slate-700 focus:outline-none focus:border-sky-600"
            aria-label="Filtrar por nível de evidência"
          >
            <option value="all">Todos os níveis de evidência</option>
            <option value="confirmed_trade">Relação comercial confirmada (no recorte)</option>
            <option value="historical_trade">Fluxo histórico</option>
            <option value="estimated_route">Trajeto logístico estimado</option>
            <option value="prospective_corridor">Cenário prospectivo / potencial</option>
            <option value="case_study">Estudo de caso</option>
          </select>
        </div>
      </section>

      {/* Parceiros Dinâmicos Detectados Automaticamente nas Bases Oficiais (Fora do Catálogo Inicial) */}
      {dynamicPartners.length > 0 && (
        <section className="bg-white border border-sky-200 rounded-lg overflow-hidden">
          <div className="p-4 border-b border-sky-100 bg-sky-50/50 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Parceiros Dinâmicos Identificados no Comex Stat ({dynamicPartners.length})
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Países presentes nos dados oficiais do período consultado fora dos 56 eixos do catálogo inicial — exibidos automaticamente sem truncar a consulta.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`px-1.5 py-0.5 text-[10px] font-mono font-semibold border rounded ${PROVENANCE_STAMP_META['FATO CONFIRMADO'].toneClass}`}
              >
                FATO CONFIRMADO
              </span>
              <a
                href="https://comexstat.mdic.gov.br/pt/geral"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-mono text-sky-900 hover:underline"
              >
                Comex Stat/MDIC ({queriedPeriodLabel})
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-medium">
                  <th className="py-2 px-4">País Parceiro</th>
                  <th className="py-2 px-4">Direção</th>
                  <th className="py-2 px-4">Produtos</th>
                  <th className="py-2 px-4 text-right">Massa (kt)</th>
                  <th className="py-2 px-4 text-right">Valor FOB (US$ M)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dynamicPartners.slice(0, 20).map((dp) => (
                  <tr key={dp.country} className="hover:bg-slate-50">
                    <td className="py-2 px-4 font-medium text-slate-900">{dp.country}</td>
                    <td className="py-2 px-4 text-slate-600">{dp.directions.join(' / ')}</td>
                    <td className="py-2 px-4 text-slate-700">{dp.products.join(', ')}</td>
                    <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-800">
                      {(dp.netKg / 1_000_000).toFixed(2)}
                    </td>
                    <td className="py-2 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                      {(dp.fobUsd / 1_000_000).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Listagem Agrupada das 11 Regiões */}
      <div className="space-y-6">
        {groupedByRegion.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-xs text-slate-500">
            Nenhum país ou corredor corresponde aos filtros selecionados.
          </div>
        ) : (
          groupedByRegion.map(({ region, items }) => (
            <section
              key={region.id}
              className="bg-white border border-slate-200 rounded-lg overflow-hidden"
            >
              <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-semibold text-slate-900">{region.name}</h2>
                    <span className="text-xs font-mono text-slate-500">
                      · {items.length} {items.length === 1 ? 'eixo' : 'países/eixos'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 max-w-4xl">{region.summary}</p>
                </div>

                {region.linkedStudyId && (
                  <button
                    type="button"
                    onClick={() => onOpenStudy(region.linkedStudyId as StudySlotId)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      region.hasDeepStudy
                        ? 'bg-sky-800 text-white hover:bg-sky-900'
                        : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {region.linkedStudyLabel || 'Abrir Estudo'}
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="overflow-x-auto thin-scrollbar">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-medium bg-white">
                      <th className="py-2.5 px-4">País / Eixo</th>
                      <th className="py-2.5 px-4">Hub de Referência &amp; Modal</th>
                      <th className="py-2.5 px-4">Produtos (NCM)</th>
                      <th className="py-2.5 px-4">Status no Recorte ({queriedPeriodLabel})</th>
                      <th className="py-2.5 px-4">Evidência, Fonte &amp; Referência</th>
                      <th className="py-2.5 px-4 text-right">Mapa / Estudo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((item) => {
                      const confirmed = getConfirmedStats(item);
                      const ev = confirmed
                        ? EVIDENCE_LEVELS.confirmed_trade
                        : EVIDENCE_LEVELS[item.defaultEvidenceLevel];
                      const stamp = confirmed
                        ? 'FATO CONFIRMADO'
                        : item.provenanceStamp || getProvenanceStampForEvidence(item.defaultEvidenceLevel);
                      const stampMeta = PROVENANCE_STAMP_META[stamp];
                      const sourceUrl = item.sourceUrl || resolvePrimarySourceUrl(item.sourceName);
                      const cpNames = item.chokepoints
                        .map((cid) => MARITIME_CHOKEPOINTS.find((cp) => cp.id === cid)?.name)
                        .filter(Boolean)
                        .join(', ');

                      return (
                        <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 align-top">
                            <div className="font-semibold text-slate-900">{item.name}</div>
                            {item.subCorridorLabel && (
                              <div className="text-[11px] text-slate-500">{item.subCorridorLabel}</div>
                            )}
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              Contexto: {item.defaultDirectionContext}
                            </div>
                          </td>

                          <td className="py-3 px-4 align-top max-w-[240px]">
                            <div className="text-slate-800">{item.hubName}</div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {MODAL_LABELS[item.modalType]}
                              {cpNames ? ` · Passagem: ${cpNames}` : ''}
                            </div>
                          </td>

                          <td className="py-3 px-4 align-top whitespace-nowrap font-mono text-[11px] text-slate-700">
                            {item.applicableProducts.map((pid) => (
                              <div key={pid}>
                                {ENERGY_PRODUCTS[pid].shortName} ({ENERGY_PRODUCTS[pid].formattedNcm})
                              </div>
                            ))}
                          </td>

                          <td className="py-3 px-4 align-top">
                            {confirmed ? (
                              <div className="space-y-0.5">
                                <div className="font-semibold text-sky-900">
                                  Fluxo confirmado ({Array.from(confirmed.directions).join(' / ')})
                                </div>
                                <div className="font-mono tabular-nums text-[11px] text-slate-700">
                                  {confirmed.fobUsd > 0
                                    ? `US$ ${(confirmed.fobUsd / 1_000_000).toFixed(2)} M FOB`
                                    : `FOB: ${NOT_CONFIRMED_LABEL}`}{' '}
                                  ·{' '}
                                  {confirmed.netKg > 0
                                    ? `${(confirmed.netKg / 1_000_000).toFixed(1)} kt`
                                    : `Massa: ${NOT_CONFIRMED_LABEL}`}
                                </div>
                              </div>
                            ) : (
                              <div className="text-slate-500 space-y-0.5">
                                <div className="font-medium text-slate-700">
                                  {NOT_CONFIRMED_LABEL}
                                </div>
                                <div className="text-[11px]">
                                  Sem fluxo confirmado no período consultado
                                </div>
                                {item.isProspective && (
                                  <div className="text-[11px] text-violet-800">
                                    Corredor potencial / hipótese a verificar
                                  </div>
                                )}
                              </div>
                            )}
                          </td>

                          <td className="py-3 px-4 align-top max-w-[300px] space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-block px-1.5 py-0.5 text-[10px] font-mono font-semibold border rounded ${stampMeta.toneClass}`}
                                title={stampMeta.description}
                              >
                                {stampMeta.label}
                              </span>
                              <span className="font-semibold" style={{ color: ev.color }}>
                                {ev.shortLabel}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-600 leading-snug">
                              {item.notes}
                            </div>
                            <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                              <span>Fonte:</span>
                              <a
                                href={sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-0.5 text-sky-800 hover:underline"
                              >
                                {item.sourceName}
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                              <span>· Corte: {item.referenceDate}</span>
                              <span>· Unid.: {item.unit || 't · US$ FOB'}</span>
                            </div>
                          </td>

                          <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onInspectCorridorOnMap(item)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-700 border border-slate-200 rounded hover:bg-slate-100 transition-colors"
                              >
                                <MapPin className="w-3 h-3" />
                                Ver no mapa
                              </button>
                              {item.linkedStudyId && (
                                <button
                                  type="button"
                                  onClick={() => onOpenStudy(item.linkedStudyId as StudySlotId)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-sky-900 border border-sky-200 bg-sky-50/70 rounded hover:bg-sky-100 transition-colors"
                                >
                                  <Compass className="w-3 h-3" />
                                  {STUDY_SHORT_LABELS[item.linkedStudyId] || 'Estudo'}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          ))
        )}
      </div>

      {/* Diretório dos 9 Pontos de Passagem Marítima (Chokepoints) */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Anchor className="w-4 h-4 text-amber-700" />
              Pontos de Passagem Marítima Estratégicos (9 Chokepoints)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Estreitos e canais monitorados nas rotas marítimas esquemáticas entre o Brasil e os 11 corredores internacionais.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y md:divide-y-0 md:gap-px bg-slate-200">
          {MARITIME_CHOKEPOINTS.map((cp) => {
            const cpStamp = PROVENANCE_STAMP_META[cp.provenanceStamp || 'ESTIMATIVA DOCUMENTADA'];
            const cpUrl = cp.sourceUrl || resolvePrimarySourceUrl(cp.sourceName);
            return (
              <div key={cp.id} className="bg-white p-4 flex flex-col justify-between gap-3 text-xs">
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold text-sm text-slate-900">{cp.name}</div>
                      <div className="text-[11px] text-slate-500">{cp.regionLabel}</div>
                    </div>
                    <span className="font-mono tabular-nums text-[10px] text-slate-400 shrink-0">
                      {cp.position.lat.toFixed(1)}°, {cp.position.lng.toFixed(1)}°
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-block px-1.5 py-0.5 text-[10px] font-mono font-semibold border rounded ${cpStamp.toneClass}`}
                    >
                      {cpStamp.label}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">
                      {cp.unit || 'Referência geográfica'} · Corte: {cp.referenceDate}
                    </span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">{cp.strategicRole}</p>
                  <div className="text-[11px] text-slate-500">
                    Corredores:{' '}
                    <span className="text-slate-700">
                      {cp.affectedRegions
                        .map((rid) => GLOBAL_REGIONS.find((r) => r.id === rid)?.shortName || rid)
                        .join(' · ')}
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                  <a
                    href={cpUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[10px] text-sky-800 hover:underline truncate"
                    title={cp.sourceName}
                  >
                    <span className="truncate">{cp.sourceName}</span>
                    <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                  </a>
                  <button
                    type="button"
                    onClick={() => onInspectChokepointOnMap(cp)}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-amber-900 border border-amber-200 bg-amber-50/70 rounded hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0"
                  >
                    <MapPin className="w-3 h-3" />
                    Mapa
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
