import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Check,
  Compass,
  Copy,
  Database,
  ExternalLink,
  FileText,
  ShieldCheck,
} from 'lucide-react';
import {
  ASIA_AUDIT_TRAIL_CASES,
  ASIA_CRUDE_EXPORT_PARTNERS,
  ASIA_DATASET_INTEGRITY_FILES,
  ASIA_DOCUMENTED_ABSENCE_PARTNERS,
  ASIA_ENERGY_CORRELATIONS,
  ASIA_LNG_VERIFIED_FLOWS,
  ASIA_WINDOW_BENCHMARKS,
  type AsiaSubregionLabel,
} from '../data/asiaCorridorData';
import {
  ECOSYSTEM_DEEP_LINKS,
  PROVENANCE_STAMP_META,
  STUDY_02_METADATA,
  STUDY_03_METADATA,
  STUDY_04_METADATA,
} from '../data/ncmCatalog';
import type { MarketQuestionPreset } from '../lib/marketInsights';
import type { StudySlotId } from '../lib/urlState';
import type { CorridorRegionId } from '../types/observatory';

interface AsiaCorridorStudyModuleProps {
  onExploreRegionInCorridors: (regionId: CorridorRegionId) => void;
  onOpenObservatoryPreset: (preset: MarketQuestionPreset) => void;
  onOpenRelatedStudy: (studyId: StudySlotId) => void;
}

type CrudeWindowOption = '2026M11' | 'total';
type LngViewOption = 'world_import_2026M11' | 'world_import_total' | 'asia_export_total';

function formatUsdCompact(val: number | null): string {
  if (val === null) return 'Sem registro';
  if (val >= 1_000_000_000) {
    return `US$ ${(val / 1_000_000_000).toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} bi`;
  }
  if (val >= 1_000_000) {
    return `US$ ${(val / 1_000_000).toLocaleString('pt-BR', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })} mi`;
  }
  return `US$ ${val.toLocaleString('pt-BR')}`;
}

export const AsiaCorridorStudyModule: React.FC<AsiaCorridorStudyModuleProps> = ({
  onExploreRegionInCorridors,
  onOpenObservatoryPreset,
  onOpenRelatedStudy,
}) => {
  const [crudeWindow, setCrudeWindow] = useState<CrudeWindowOption>('2026M11');
  const [subregionFilter, setSubregionFilter] = useState<AsiaSubregionLabel | 'all'>('all');
  const [countrySearch, setCountrySearch] = useState('');
  const [lngView, setLngView] = useState<LngViewOption>('world_import_2026M11');
  const [showAbsencePartners, setShowAbsencePartners] = useState(false);
  const [copiedTarget, setCopiedTarget] = useState<'report' | 'dataset' | null>(null);

  const asiaCrude2026M11 = useMemo(
    () => ASIA_WINDOW_BENCHMARKS.find((b) => b.id === 'asia_exp_crude_2026M11')!,
    [],
  );
  const asiaCrudeTotal = useMemo(
    () => ASIA_WINDOW_BENCHMARKS.find((b) => b.id === 'asia_exp_crude_total')!,
    [],
  );
  const lngWorldTotal = useMemo(
    () => ASIA_WINDOW_BENCHMARKS.find((b) => b.id === 'world_imp_lng_total')!,
    [],
  );
  const lngWorld2026M11 = useMemo(
    () => ASIA_WINDOW_BENCHMARKS.find((b) => b.id === 'world_imp_lng_2026M11')!,
    [],
  );

  const filteredCrudePartners = useMemo(() => {
    const q = countrySearch
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

    return ASIA_CRUDE_EXPORT_PARTNERS.filter((row) => {
      if (subregionFilter !== 'all' && row.subregion !== subregionFilter) return false;
      if (q) {
        const hay = row.country
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');
        if (!hay.includes(q) && !row.comexCountryCode.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => {
      if (crudeWindow === '2026M11') {
        return (b.recent2026M11Tons ?? -1) - (a.recent2026M11Tons ?? -1) || b.totalTons - a.totalTons;
      }
      return b.totalTons - a.totalTons;
    });
  }, [crudeWindow, subregionFilter, countrySearch]);

  const filteredLngRows = useMemo(() => {
    if (lngView === 'world_import_2026M11') {
      return ASIA_LNG_VERIFIED_FLOWS.filter(
        (r) => r.windowId === '2026M11' && r.scope === 'Mundo' && r.flow === 'import',
      );
    }
    if (lngView === 'world_import_total') {
      return ASIA_LNG_VERIFIED_FLOWS.filter(
        (r) => r.windowId === 'total' && r.scope === 'Mundo' && r.flow === 'import',
      );
    }
    return ASIA_LNG_VERIFIED_FLOWS.filter(
      (r) => r.windowId === 'total' && r.scope === 'Ásia' && r.flow === 'export',
    );
  }, [lngView]);

  const openLivePartnerInObservatory = (
    productId: 'crude_oil' | 'lng',
    flow: 'import' | 'export',
    country: string,
    region?: CorridorRegionId,
  ) => {
    onOpenObservatoryPreset({
      id: `asia_live_${productId}_${flow}`,
      label: `${country} · ${productId === 'crude_oil' ? 'Petróleo Bruto' : 'GNL'}`,
      question: `Série ao vivo no Comex Stat para ${country} (${productId === 'crude_oil' ? '2709.00.10' : '2711.11.00'}).`,
      mode: flow,
      family: productId === 'crude_oil' ? 'crude' : 'natural_gas',
      products: [productId],
      from: '2025-01',
      to: '2025-12',
      monthDetail: true,
      includePreviousPeriod: false,
      region,
      country,
    });
  };

  const handleCopyCitation = (kind: 'report' | 'dataset') => {
    const text = kind === 'report' ? STUDY_03_METADATA.citation : STUDY_03_METADATA.datasetCitation;
    navigator.clipboard?.writeText(text);
    setCopiedTarget(kind);
    window.setTimeout(() => setCopiedTarget(null), 2200);
  };

  return (
    <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
      {/* Cabeçalho editorial sem numeração sequencial pública */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="space-y-2 max-w-3xl">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-sky-900">
            <span className="font-semibold">
              Corredor &amp; Mercado Global · Publicado ({STUDY_03_METADATA.publicationLabel} ·{' '}
              {STUDY_03_METADATA.version})
            </span>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <a
              href={STUDY_03_METADATA.doiUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:underline"
            >
              DOI {STUDY_03_METADATA.doi}
              <ExternalLink className="w-3 h-3" />
            </a>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <a
              href={STUDY_03_METADATA.datasetDoiUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-emerald-800 hover:underline"
            >
              Dataset DOI {STUDY_03_METADATA.datasetDoi} ({STUDY_03_METADATA.datasetVersion})
              <ExternalLink className="w-3 h-3" />
            </a>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="text-slate-500">{STUDY_03_METADATA.license}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {STUDY_03_METADATA.title}
          </h1>
          <p className="text-xs text-slate-500">
            Autor: <span className="font-medium text-slate-700">{STUDY_03_METADATA.author}</span> ·
            ORCID{' '}
            <a
              href={ECOSYSTEM_DEEP_LINKS.orcid}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-sky-900 hover:underline"
            >
              {STUDY_03_METADATA.orcid}
            </a>{' '}
            · Data-base {STUDY_03_METADATA.cutoffDate} · Edição bilíngue (PT-BR / EN) + Dataset
            reproduzível (MDIC/Comex Stat, ONS e MME)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={STUDY_03_METADATA.doiUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-sky-800 text-white rounded-md hover:bg-sky-900 transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Abrir no Zenodo (DOI)
            <ExternalLink className="w-3 h-3" />
          </a>
          <a
            href={STUDY_03_METADATA.pdfPtUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-sky-800" />
            PDF (PT-BR · {STUDY_03_METADATA.version})
          </a>
          <a
            href={STUDY_03_METADATA.pdfEnUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-slate-600" />
            PDF (EN)
          </a>
          <a
            href={STUDY_03_METADATA.datasetZipUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-emerald-50 text-emerald-900 border border-emerald-300 rounded-md hover:bg-emerald-100 transition-colors"
          >
            <Database className="w-3.5 h-3.5 text-emerald-800" />
            Dataset ZIP ({STUDY_03_METADATA.datasetVersion})
          </a>
        </div>
      </div>

      {/* Síntese metodológica fiel aos registros Zenodo 25735784 e 25735794 */}
      <div className="space-y-3 text-sm text-slate-700 leading-relaxed max-w-4xl">
        <p>
          Examina o comércio brasileiro de petróleo bruto (NCM 2709.00.10) e gás natural liquefeito
          (GNL · NCM 2711.11.00) entre janeiro de 2015 e novembro de 2026, cobrindo 27 parceiros
          asiáticos (mantendo China, Hong Kong, Macau e Taiwan separados) e controles mundiais.
          Entre janeiro e novembro de 2026, a Ásia recebeu{' '}
          <strong className="text-slate-900">63,12% da massa de petróleo bruto exportada</strong>{' '}
          pelo Brasil (66,083 Mt de 104,691 Mt mundiais).
        </p>
        <p>
          O estudo distingue estritamente destinos aduaneiros declarados de rotas marítimas
          comprovadas (Cabo da Boa Esperança e Estreito de Malaca não são comprovados por NCM
          isolada) e cruza dados aduaneiros com hidrologia do SIN (ONS) e balanço de gás natural
          (MME) para avaliar como a concorrência asiática por GNL pode afetar o abastecimento
          brasileiro entre 2027 e 2035.
        </p>
      </div>

      {/* KPIs verificados com segregação estrita por produto e sentido (sem soma cruzada) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-slate-900">Bruto Exportado → Ásia (2709.00.10)</span>
            <span
              className={`px-1.5 py-0.5 text-[10px] font-mono rounded border ${PROVENANCE_STAMP_META['FATO CONFIRMADO'].toneClass}`}
            >
              FATO CONFIRMADO
            </span>
          </div>
          <div className="text-xl font-bold font-mono text-slate-900">
            {STUDY_03_METADATA.asiaCrudeExport2026M11Mt}{' '}
            <span className="text-xs font-semibold text-sky-900">
              ({asiaCrude2026M11.worldSharePct}% do mundo)
            </span>
          </div>
          <p className="text-slate-600 leading-relaxed">
            Jan–Nov/2026 (CR3 Ásia {asiaCrude2026M11.cr3Pct}% · HHI {asiaCrude2026M11.hhi}).
            Acumulado Jan/2015–Nov/2026:{' '}
            <span className="font-mono font-semibold text-slate-800">
              {STUDY_03_METADATA.asiaCrudeExportTotalMt}
            </span>{' '}
            ({asiaCrudeTotal.worldSharePct}% do mundo · 12 destinos ativos de 27).
          </p>
          <a
            href={STUDY_03_METADATA.datasetDoiUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] text-sky-900 hover:underline"
          >
            Fonte: Comex Stat/MDIC · Dataset Zenodo v1.0
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-slate-900">Importação de GNL · Mundo (2711.11.00)</span>
            <span
              className={`px-1.5 py-0.5 text-[10px] font-mono rounded border ${PROVENANCE_STAMP_META['FATO CONFIRMADO'].toneClass}`}
            >
              FATO CONFIRMADO
            </span>
          </div>
          <div className="text-xl font-bold font-mono text-slate-900">
            {STUDY_03_METADATA.lngWorldImportTotalMt}{' '}
            <span className="text-xs font-normal text-slate-600">
              (2015–Nov/2026 · CR3 {lngWorldTotal.cr3Pct}%)
            </span>
          </div>
          <p className="text-slate-600 leading-relaxed">
            Jan–Nov/2026: <span className="font-mono font-semibold text-slate-800">{STUDY_03_METADATA.lngWorldImport2026M11Mt}</span>{' '}
            (CR3 {lngWorld2026M11.cr3Pct}%: EUA, Reino Unido e Trinidad e Tobago). Origem direta
            asiática: <span className="font-medium text-slate-800">sem registro em 2026M11</span>{' '}
            (0,17% no acumulado; concorrência ocorre via preço/arbitragem global).
          </p>
          <a
            href={STUDY_03_METADATA.datasetDoiUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] text-sky-900 hover:underline"
          >
            Fonte: Comex Stat/MDIC · indicadores.csv
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-slate-900">Hidrologia (ONS) × Gás / GNL (MME)</span>
            <span
              className={`px-1.5 py-0.5 text-[10px] font-mono rounded border ${PROVENANCE_STAMP_META['FATO CONFIRMADO'].toneClass}`}
            >
              FATO CONFIRMADO
            </span>
          </div>
          <div className="text-xl font-bold font-mono text-slate-900">
            r = −0,82{' '}
            <span className="text-xs font-normal text-slate-600">(EAR × Geração a gás)</span>
          </div>
          <p className="text-slate-600 leading-relaxed">
            Meses pareados (n = 126 · Jan/2015–Jun/2025). Regaseificação × Geração: r = +0,74; EAR
            × Regaseificação: r = −0,48. Correlação estatística não implica causalidade; série MME
            cobre até jun/2025.
          </p>
          <a
            href={STUDY_03_METADATA.datasetDoiUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] text-sky-900 hover:underline"
          >
            Fonte: ONS + MME + Comex Stat · energia.csv
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Explorador Interativo 1: Exportações Brasileiras de Petróleo Bruto para a Ásia */}
      <div className="space-y-3 pt-2 border-t border-slate-200">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Explorador Interativo: Exportações Brasileiras de Petróleo Bruto para a Ásia (NCM
              2709.00.10)
            </h2>
            <p className="text-xs text-slate-500">
              12 parceiros asiáticos com registros observados entre os 27 monitorados (data-base
              28/12/2026). China, Hong Kong, Macau e Taiwan mantidos separados; ausência em 2026M11
              preservada sem conversão em zero fabricado.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label="Selecionar janela temporal da série asiática"
              value={crudeWindow}
              onChange={(e) => setCrudeWindow(e.target.value as CrudeWindowOption)}
              className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
            >
              <option value="2026M11">Jan–Nov/2026 (2026M11 · 66,083 Mt)</option>
              <option value="total">Acumulado Jan/2015–Nov/2026 (495,241 Mt)</option>
            </select>

            <select
              aria-label="Filtrar sub-região asiática"
              value={subregionFilter}
              onChange={(e) => setSubregionFilter(e.target.value as AsiaSubregionLabel | 'all')}
              className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
            >
              <option value="all">Todas as sub-regiões (3)</option>
              <option value="Ásia Oriental">Ásia Oriental</option>
              <option value="Ásia Meridional">Ásia Meridional</option>
              <option value="Sudeste Asiático">Sudeste Asiático</option>
            </select>

            <input
              type="text"
              value={countrySearch}
              onChange={(e) => setCountrySearch(e.target.value)}
              placeholder="Buscar destino ou código..."
              className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs w-44"
            />
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-md">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-600">
                <th className="py-2 px-3 font-semibold">Destino (Declaração MDIC)</th>
                <th className="py-2 px-3 font-semibold">Sub-região</th>
                <th className="py-2 px-3 font-semibold text-right">Massa Líquida (t)</th>
                <th className="py-2 px-3 font-semibold text-right">Valor FOB (US$)</th>
                <th className="py-2 px-3 font-semibold text-right">FOB / t</th>
                <th className="py-2 px-3 font-semibold text-right">Meses</th>
                <th className="py-2 px-3 font-semibold text-right">Partic. Ásia</th>
                <th className="py-2 px-3 font-semibold text-right">Ao vivo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCrudePartners.map((row) => {
                const tons = crudeWindow === '2026M11' ? row.recent2026M11Tons : row.totalTons;
                const fob = crudeWindow === '2026M11' ? row.recent2026M11FobUsd : row.totalFobUsd;
                const unitFob =
                  crudeWindow === '2026M11' ? row.recent2026M11FobUsdPerTon : row.totalFobUsdPerTon;
                const share =
                  crudeWindow === '2026M11' ? row.recent2026M11AsiaSharePct : row.totalAsiaSharePct;
                const months =
                  crudeWindow === '2026M11' ? row.recent2026M11ActiveMonths : row.totalActiveMonths;

                return (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="py-2 px-3">
                      <span className="font-medium text-slate-900">{row.country}</span>{' '}
                      <span className="font-mono text-[10px] text-slate-400">
                        #{row.comexCountryCode}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-slate-600">{row.subregion}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {tons !== null ? (
                        `${tons.toLocaleString('pt-BR')} t`
                      ) : (
                        <span className="font-sans font-normal text-slate-400">
                          Sem registro em 2026M11
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                      {formatUsdCompact(fob)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-600">
                      {unitFob !== null
                        ? `US$ ${unitFob.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                        : '—'}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-600">
                      {months}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                      {share !== null ? `${share.toFixed(2)}%` : '—'}
                    </td>
                    <td className="py-2 px-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          openLivePartnerInObservatory('crude_oil', 'export', row.country, row.regionId)
                        }
                        className="inline-flex items-center gap-0.5 text-[11px] text-sky-900 hover:underline"
                      >
                        Comex
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Ausência documentada: 15 parceiros asiáticos consultados sem registro em 2015–Nov/2026 */}
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-md text-xs space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-slate-700">
              <strong className="text-slate-900">
                Ausência documentada ({ASIA_DOCUMENTED_ABSENCE_PARTNERS.length} de 27 parceiros
                asiáticos):
              </strong>{' '}
              consulta completa em 2015–Nov/2026 sem registros aduaneiros em bruto ou GNL (distinta
              de erro de fonte).
            </div>
            <button
              type="button"
              onClick={() => setShowAbsencePartners((prev) => !prev)}
              className="text-[11px] font-medium text-sky-900 hover:underline shrink-0"
            >
              {showAbsencePartners ? 'Ocultar lista' : 'Listar os 15 parceiros'}
            </button>
          </div>
          {showAbsencePartners && (
            <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-200/80">
              {ASIA_DOCUMENTED_ABSENCE_PARTNERS.map((p) => (
                <span
                  key={p.comexCountryCode}
                  className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[11px] text-slate-700"
                >
                  {p.country}{' '}
                  <span className="font-mono text-[10px] text-slate-400">#{p.comexCountryCode}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Explorador Interativo 2: GNL (NCM 2711.11.00) — Importação Mundial e Exportações à Ásia */}
      <div className="space-y-3 pt-2 border-t border-slate-200">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Dinâmica Internacional de GNL (NCM 2711.11.00 — Sentidos &amp; Escopos Separados)
            </h2>
            <p className="text-xs text-slate-500">
              Importações brasileiras (FOB e CIF observados) mantidas separadas das reexportações /
              exportações pontuais para a Ásia. Nunca somar GNL com petróleo bruto.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(
              [
                ['world_import_2026M11', 'IMP Mundo · 2026M11'],
                ['world_import_total', 'IMP Mundo · 2015–2026 (Top 8)'],
                ['asia_export_total', 'EXP Ásia · 2015–2026'],
              ] as [LngViewOption, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setLngView(key)}
                className={`px-2.5 py-1.5 rounded text-xs font-medium border transition-colors ${
                  lngView === key
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-md">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-600">
                <th className="py-2 px-3 font-semibold">País (Declaração MDIC)</th>
                <th className="py-2 px-3 font-semibold">Sentido / Escopo</th>
                <th className="py-2 px-3 font-semibold text-right">Massa (t)</th>
                <th className="py-2 px-3 font-semibold text-right">FOB (US$)</th>
                <th className="py-2 px-3 font-semibold text-right">CIF (US$)</th>
                <th className="py-2 px-3 font-semibold text-right">FOB / t</th>
                <th className="py-2 px-3 font-semibold text-right">Partic.</th>
                <th className="py-2 px-3 font-semibold text-right">Ao vivo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLngRows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="py-2 px-3">
                    <div className="font-medium text-slate-900">{row.country}</div>
                    {row.note && <div className="text-[10px] text-amber-800">{row.note}</div>}
                  </td>
                  <td className="py-2 px-3 text-slate-600">
                    {row.flow === 'import' ? 'Importação' : 'Exportação'} · {row.scope}
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {row.tons.toLocaleString('pt-BR')} t
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                    {formatUsdCompact(row.fobUsd)}
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-600">
                    {row.cifUsd !== null ? formatUsdCompact(row.cifUsd) : '— (EXP)'}
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-600">
                    US${' '}
                    {row.fobUsdPerTon.toLocaleString('pt-BR', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                    {row.scopeSharePct.toFixed(2)}%
                  </td>
                  <td className="py-2 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => openLivePartnerInObservatory('lng', row.flow, row.country)}
                      className="inline-flex items-center gap-0.5 text-[11px] text-sky-900 hover:underline"
                    >
                      Comex
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Correlações Hidrologia (ONS) × Gás (MME) × GNL (Comex Stat) */}
      <div className="space-y-2.5 pt-2 border-t border-slate-200">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Hidrologia do SIN (ONS), Regaseificação (MME) e Importação de GNL (Comex Stat)
          </h2>
          <p className="text-xs text-slate-500">
            Correlações de Pearson reproduzidas diretamente sobre meses pareados em{' '}
            <span className="font-mono">energia.csv</span>. Associação estatística não comprova
            causalidade; série MME encerra em jun/2025 na versão examinada.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5 text-xs">
          {ASIA_ENERGY_CORRELATIONS.map((c) => (
            <div
              key={c.id}
              className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-1 flex flex-col justify-between"
            >
              <div className="space-y-1">
                <div className="text-[11px] font-semibold text-slate-900 leading-snug">
                  {c.pairLabel}
                </div>
                <div
                  className={`text-lg font-bold font-mono ${
                    c.pearsonR < 0 ? 'text-sky-900' : 'text-emerald-800'
                  }`}
                >
                  r = {c.pearsonR > 0 ? `+${c.pearsonR.toFixed(2)}` : c.pearsonR.toFixed(2)}
                </div>
                <p className="text-[11px] text-slate-600 leading-snug">{c.interpretationNote}</p>
              </div>
              <div className="pt-1.5 border-t border-slate-200/80 text-[10px] font-mono text-slate-500">
                n = {c.pairedMonths} meses · {c.periodLabel}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Trilhas de Auditoria Preservadas sem Reclassificação */}
      <div className="space-y-2.5 pt-2 border-t border-slate-200">
        <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
          <span>Trilhas de Auditoria Preservadas no Dataset (sem reclassificação imputada)</span>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 text-xs">
          {ASIA_AUDIT_TRAIL_CASES.map((audit) => (
            <div
              key={audit.id}
              className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-md space-y-1.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="font-semibold text-amber-950 leading-snug">{audit.title}</div>
                <span
                  className={`px-1.5 py-0.5 text-[9px] font-mono rounded border shrink-0 ${PROVENANCE_STAMP_META[audit.provenanceStamp].toneClass}`}
                >
                  {PROVENANCE_STAMP_META[audit.provenanceStamp].shortLabel}
                </span>
              </div>
              <div className="font-mono text-[11px] text-amber-900">
                {audit.periodLabel} · NCM {audit.ncm}
              </div>
              <p className="text-[11px] text-amber-950 leading-relaxed">
                <strong>Observado:</strong> {audit.metricSummary}. {audit.caveat}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Reprodutibilidade & Manifesto de Integridade SHA-256 */}
      <div className="p-4 bg-sky-50/70 border border-sky-200 rounded-md space-y-2.5 text-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-semibold text-sky-950">
            <ShieldCheck className="w-4 h-4 text-sky-800" />
            <span>
              Reprodutibilidade Auditável · Dataset {STUDY_03_METADATA.datasetVersion} (DOI{' '}
              {STUDY_03_METADATA.datasetDoi})
            </span>
          </div>
          <a
            href={STUDY_03_METADATA.datasetRecordUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-900 hover:underline"
          >
            Abrir pacote completo + reproduzir.py + SHA256SUMS.txt
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
          {ASIA_DATASET_INTEGRITY_FILES.slice(0, 4).map((item) => (
            <div key={item.file} className="p-2 bg-white border border-sky-200/80 rounded">
              <div className="font-mono font-semibold text-slate-900">{item.file}</div>
              <div className="text-slate-600 leading-snug mt-0.5">{item.scope}</div>
              <div className="font-mono text-[10px] text-slate-400 mt-0.5">
                SHA-256: {item.sha256Prefix}…
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Citações recomendadas (Relatório + Conjunto de Dados) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md flex flex-col justify-between gap-2.5">
          <div className="space-y-1">
            <div className="text-[11px] font-mono text-slate-500">
              Citação do Relatório (Zenodo · {STUDY_03_METADATA.license})
            </div>
            <p className="text-xs text-slate-700 leading-relaxed break-words">
              {STUDY_03_METADATA.citation}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleCopyCitation('report')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white text-slate-800 border border-slate-300 rounded-md hover:bg-slate-100 transition-colors self-start"
          >
            {copiedTarget === 'report' ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" />
                Citação copiada
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copiar citação do relatório
              </>
            )}
          </button>
        </div>

        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md flex flex-col justify-between gap-2.5">
          <div className="space-y-1">
            <div className="text-[11px] font-mono text-slate-500">
              Citação do Conjunto de Dados (Zenodo · {STUDY_03_METADATA.license})
            </div>
            <p className="text-xs text-slate-700 leading-relaxed break-words">
              {STUDY_03_METADATA.datasetCitation}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleCopyCitation('dataset')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white text-slate-800 border border-slate-300 rounded-md hover:bg-slate-100 transition-colors self-start"
          >
            {copiedTarget === 'dataset' ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" />
                Citação copiada
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copiar citação do dataset
              </>
            )}
          </button>
        </div>
      </div>

      {/* Atalhos interoperáveis */}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="button"
          onClick={() => onExploreRegionInCorridors('east_asia')}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-sky-800 text-white rounded-md hover:bg-sky-900 transition-colors"
        >
          <Compass className="w-3.5 h-3.5" />
          Explorar Ásia Oriental nos Corredores Globais
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onExploreRegionInCorridors('south_southeast_asia')}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-white text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
        >
          <Compass className="w-3.5 h-3.5" />
          Sul e Sudeste Asiático
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() =>
            onOpenObservatoryPreset({
              id: 'asia_crude_export_live',
              label: 'Exportação de Petróleo Bruto (Ásia)',
              question: 'Quais mercados asiáticos recebem petróleo bruto exportado pelo Brasil?',
              mode: 'export',
              family: 'crude',
              products: ['crude_oil'],
              from: '2025-01',
              to: '2025-12',
              monthDetail: false,
              includePreviousPeriod: false,
              region: 'east_asia',
            })
          }
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-white text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
        >
          <BarChart3 className="w-3.5 h-3.5" />
          Abrir Bruto (EXP) no Observatório
        </button>
        <button
          type="button"
          onClick={() =>
            onOpenObservatoryPreset({
              id: 'asia_lng_import_live',
              label: 'Importação de GNL (Global)',
              question: 'De onde o Brasil importa GNL (2711.11.00) no período selecionado?',
              mode: 'import',
              family: 'natural_gas',
              products: ['lng'],
              from: '2025-01',
              to: '2025-12',
              monthDetail: false,
              includePreviousPeriod: false,
            })
          }
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-white text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
        >
          <BarChart3 className="w-3.5 h-3.5" />
          Abrir GNL (IMP) no Observatório
        </button>
      </div>

      {/* Articulação sem numeração sequencial com os demais cadernos publicados */}
      <div className="pt-4 border-t border-slate-200 space-y-2.5">
        <div className="text-[11px] font-mono text-slate-500">
          Articulação com os demais cadernos publicados do Observatório
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <button
            type="button"
            onClick={() => onOpenRelatedStudy('atlantic_waf_roadmap')}
            className="text-left p-3 rounded-md border border-sky-200 bg-sky-50/50 hover:bg-sky-50 transition-colors space-y-1"
          >
            <div className="font-mono text-[11px] text-sky-800 font-semibold">
              Corredor Internacional · {STUDY_02_METADATA.publicationLabel} ·{' '}
              {STUDY_02_METADATA.version}
            </div>
            <div className="font-semibold text-slate-900">
              Atlântico Sul &amp; África Ocidental
            </div>
            <p className="text-slate-600 leading-snug">
              Importações brasileiras de bruto (34,229 Mt) e GNL (4,834 Mt) da costa africana e
              fronteira Namíbia.
            </p>
          </button>
          <button
            type="button"
            onClick={() => onOpenRelatedStudy('fuels_refining_roadmap')}
            className="text-left p-3 rounded-md border border-sky-200 bg-sky-50/50 hover:bg-sky-50 transition-colors space-y-1"
          >
            <div className="font-mono text-[11px] text-sky-800 font-semibold">
              Cadeia de Suprimentos · {STUDY_04_METADATA.publicationLabel} ·{' '}
              {STUDY_04_METADATA.version}
            </div>
            <div className="font-semibold text-slate-900">
              Combustíveis, Refino, Diesel e QAV (2026–2035)
            </div>
            <p className="text-slate-600 leading-snug">
              Paradoxo exportador de bruto vs. importador de diesel, parque de refino e segurança de
              suprimentos.
            </p>
          </button>
          <button
            type="button"
            onClick={() => onOpenRelatedStudy('titr_kebco')}
            className="text-left p-3 rounded-md border border-sky-200 bg-sky-50/50 hover:bg-sky-50 transition-colors space-y-1"
          >
            <div className="font-mono text-[11px] text-sky-800 font-semibold">
              Corredor Internacional · Fev/2026 · v1
            </div>
            <div className="font-semibold text-slate-900">
              Corredor Médio (TITR) &amp; KEBCO (2026–2035)
            </div>
            <p className="text-slate-600 leading-snug">
              Alternativas de suprimento pelo Cáspio, oleoduto BTC e hub VLCC de Ceyhan.
            </p>
          </button>
        </div>
      </div>
    </section>
  );
};
