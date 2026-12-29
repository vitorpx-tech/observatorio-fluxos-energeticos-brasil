import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Check,
  Compass,
  Copy,
  ExternalLink,
  FileText,
} from 'lucide-react';
import {
  ECOSYSTEM_DEEP_LINKS,
  PROVENANCE_STAMP_META,
  STUDY_02_METADATA,
  STUDY_03_METADATA,
} from '../data/ncmCatalog';
import {
  WEST_AFRICA_AUDIT_TRAIL_NOTES,
  WEST_AFRICA_DOCUMENTED_ABSENCE,
  WEST_AFRICA_VERIFIED_SERIES,
} from '../data/studiesRegistry';
import { filterWestAfricaVerifiedSeries } from '../lib/crossStudyAnalytics';
import type { MarketQuestionPreset } from '../lib/marketInsights';
import type { StudySlotId } from '../lib/urlState';
import type { CorridorRegionId } from '../types/observatory';

interface WestAfricaStudyModuleProps {
  onExploreRegionInCorridors: (regionId: CorridorRegionId) => void;
  onOpenObservatoryPreset: (preset: MarketQuestionPreset) => void;
  onOpenRelatedStudy: (studyId: StudySlotId) => void;
}

export const WestAfricaStudyModule: React.FC<WestAfricaStudyModuleProps> = ({
  onExploreRegionInCorridors,
  onOpenObservatoryPreset,
  onOpenRelatedStudy,
}) => {
  const [copiedCitation, setCopiedCitation] = useState(false);
  const [productFilter, setProductFilter] = useState<'all' | 'crude_oil' | 'lng'>('all');
  const [flowFilter, setFlowFilter] = useState<'all' | 'import' | 'export'>('import');
  const [countrySearch, setCountrySearch] = useState('');

  const filteredSeries = useMemo(
    () =>
      filterWestAfricaVerifiedSeries({
        productId: productFilter,
        flow: flowFilter,
        countryQuery: countrySearch,
      }),
    [productFilter, flowFilter, countrySearch],
  );

  // Totais estritamente separados por produto (jamais somar petróleo bruto + GNL)
  const crudeImportTotal = useMemo(
    () =>
      WEST_AFRICA_VERIFIED_SERIES.filter(
        (r) => r.productId === 'crude_oil' && r.flow === 'import',
      ).reduce((s, r) => s + r.totalTons, 0),
    [],
  );
  const lngImportTotal = useMemo(
    () =>
      WEST_AFRICA_VERIFIED_SERIES.filter(
        (r) => r.productId === 'lng' && r.flow === 'import',
      ).reduce((s, r) => s + r.totalTons, 0),
    [],
  );

  const openLiveCountryInObservatory = (
    productId: 'crude_oil' | 'lng',
    flow: 'import' | 'export',
    country: string,
  ) => {
    onOpenObservatoryPreset({
      id: `waf_live_${productId}_${flow}`,
      label: `${country} · ${productId === 'crude_oil' ? 'Petróleo Bruto' : 'GNL'}`,
      question: `Série ao vivo no Comex Stat para ${country} (${productId === 'crude_oil' ? '2709.00.10' : '2711.11.00'}).`,
      mode: flow,
      family: productId === 'crude_oil' ? 'crude' : 'natural_gas',
      products: [productId],
      from: '2025-01',
      to: '2025-12',
      monthDetail: true,
      includePreviousPeriod: false,
      region: 'west_africa_south_atlantic',
      country,
    });
  };

  return (
    <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
      {/* Cabeçalho editorial sem numeração sequencial pública */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="space-y-2 max-w-3xl">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-sky-900">
            <span className="font-semibold">
              Corredor Internacional · Publicado ({STUDY_02_METADATA.publicationLabel} ·{' '}
              {STUDY_02_METADATA.version})
            </span>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <a
              href={STUDY_02_METADATA.doiUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:underline"
            >
              DOI {STUDY_02_METADATA.doi}
              <ExternalLink className="w-3 h-3" />
            </a>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="text-slate-500">{STUDY_02_METADATA.license}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {STUDY_02_METADATA.title}
          </h1>
          <p className="text-xs text-slate-500">
            Autor: <span className="font-medium text-slate-700">{STUDY_02_METADATA.author}</span> ·
            ORCID{' '}
            <a
              href={ECOSYSTEM_DEEP_LINKS.orcid}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-sky-900 hover:underline"
            >
              {STUDY_02_METADATA.orcid}
            </a>{' '}
            · Relatório técnico independente com série mensal CSV (819 linhas) e dicionário de dados
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={STUDY_02_METADATA.doiUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-sky-800 text-white rounded-md hover:bg-sky-900 transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Abrir no Zenodo (DOI)
            <ExternalLink className="w-3 h-3" />
          </a>
          <a
            href={STUDY_02_METADATA.pdfPtUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-sky-800" />
            PDF (PT-BR · {STUDY_02_METADATA.version})
          </a>
          <a
            href={STUDY_02_METADATA.csvUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-emerald-700" />
            CSV (2015–2026)
          </a>
          <a
            href={STUDY_02_METADATA.dictionaryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-slate-600" />
            Dicionário (.md)
          </a>
        </div>
      </div>

      {/* Síntese metodológica fiel ao registro Zenodo */}
      <div className="space-y-3 text-sm text-slate-700 leading-relaxed max-w-4xl">
        <p>
          Como distinguir uma relação comercial entre países de uma carga com navio e terminal
          identificados? Este caderno orienta a leitura dos fluxos de petróleo bruto e gás natural
          liquefeito (GNL) entre o Brasil e países da costa atlântica africana e estabelece critérios
          para representar a fronteira exploratória da Namíbia no Observatório.
        </p>
        <p>
          A matriz de evidências combina estatísticas aduaneiras (Comex Stat/MDIC), registros de
          agentes e portos, documentação empresarial pública e referências de imprensa, explicitando
          fonte, período e limite de cada atribuição.
        </p>
      </div>

      {/* Números verificados (unidades segregadas, sem soma entre produtos distintos) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-slate-900">Petróleo Bruto (9 origens)</span>
            <span
              className={`px-1.5 py-0.5 text-[10px] font-mono rounded border ${PROVENANCE_STAMP_META['FATO CONFIRMADO'].toneClass}`}
            >
              FATO CONFIRMADO
            </span>
          </div>
          <div className="text-xl font-bold font-mono text-slate-900">
            {STUDY_02_METADATA.crudeTotalMt}
          </div>
          <p className="text-slate-600 leading-relaxed">
            NCM <span className="font-mono">2709.00.10</span> · Período:{' '}
            <span className="font-mono">{STUDY_02_METADATA.seriesPeriod}</span> · Unidade: milhões de
            toneladas (massa líquida).
          </p>
          <a
            href={STUDY_02_METADATA.csvUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] text-sky-900 hover:underline"
          >
            Fonte: Comex Stat/MDIC · CSV publicado
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-slate-900">GNL (4 origens)</span>
            <span
              className={`px-1.5 py-0.5 text-[10px] font-mono rounded border ${PROVENANCE_STAMP_META['FATO CONFIRMADO'].toneClass}`}
            >
              FATO CONFIRMADO
            </span>
          </div>
          <div className="text-xl font-bold font-mono text-slate-900">
            {STUDY_02_METADATA.lngTotalMt}
          </div>
          <p className="text-slate-600 leading-relaxed">
            NCM <span className="font-mono">2711.11.00</span> · Período:{' '}
            <span className="font-mono">{STUDY_02_METADATA.seriesPeriod}</span> · Unidade: milhões de
            toneladas (massa líquida).
          </p>
          <a
            href={STUDY_02_METADATA.csvUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] text-sky-900 hover:underline"
          >
            Fonte: Comex Stat/MDIC · CSV publicado
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-slate-900">Fronteira Namíbia (Bacia de Orange)</span>
            <span
              className={`px-1.5 py-0.5 text-[10px] font-mono rounded border ${PROVENANCE_STAMP_META['HIPÓTESE A VERIFICAR'].toneClass}`}
            >
              HIPÓTESE A VERIFICAR
            </span>
          </div>
          <div className="text-sm font-semibold text-slate-900 pt-1">
            {WEST_AFRICA_DOCUMENTED_ABSENCE.statusLabel}
          </div>
          <p className="text-slate-600 leading-relaxed">
            Código Comex 507 consultado em bruto e GNL (2015–Nov/2026) com retorno vazio documentado;
            fronteira exploratória mantida separada de fluxos comerciais.
          </p>
          <a
            href={WEST_AFRICA_DOCUMENTED_ABSENCE.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] text-sky-900 hover:underline"
          >
            Fonte: Dicionário de dados (Zenodo)
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Módulo Interativo das 16 Séries Verificadas (CSV 2015–Nov/2026) */}
      <div className="space-y-3 pt-2 border-t border-slate-200">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Explorador Interativo das 16 Séries Verificadas (Brasil × Costa Atlântica Africana ·
              Jan/2015–Nov/2026)
            </h2>
            <p className="text-xs text-slate-500">
              Massa líquida em toneladas (t) extraída do Comex Stat/MDIC em 21/12/2026 (base
              04/12/2026). Petróleo bruto e GNL são exibidos sem soma cruzada.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label="Filtrar produto nas séries africanas"
              value={productFilter}
              onChange={(e) => setProductFilter(e.target.value as 'all' | 'crude_oil' | 'lng')}
              className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
            >
              <option value="all">Bruto + GNL (linhas separadas)</option>
              <option value="crude_oil">Petróleo Bruto (2709.00.10)</option>
              <option value="lng">GNL (2711.11.00)</option>
            </select>

            <select
              aria-label="Filtrar direção nas séries africanas"
              value={flowFilter}
              onChange={(e) => setFlowFilter(e.target.value as 'all' | 'import' | 'export')}
              className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
            >
              <option value="import">Importação (Brasil compra)</option>
              <option value="export">Exportação (Brasil vende)</option>
              <option value="all">Ambos os sentidos</option>
            </select>

            <input
              type="text"
              value={countrySearch}
              onChange={(e) => setCountrySearch(e.target.value)}
              placeholder="Buscar país..."
              className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs w-36"
            />
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-md">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-600">
                <th className="py-2 px-3 font-semibold">País (Declaração Comex)</th>
                <th className="py-2 px-3 font-semibold">Produto / NCM</th>
                <th className="py-2 px-3 font-semibold">Sentido</th>
                <th className="py-2 px-3 font-semibold text-right">Massa Líquida (t)</th>
                <th className="py-2 px-3 font-semibold text-right">Meses c/ reg.</th>
                <th className="py-2 px-3 font-semibold text-right">Partic. no produto</th>
                <th className="py-2 px-3 font-semibold">Selo / Fonte</th>
                <th className="py-2 px-3 font-semibold text-right">Ao vivo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSeries.map((row) => {
                const denom =
                  row.flow === 'import'
                    ? row.productId === 'crude_oil'
                      ? crudeImportTotal
                      : lngImportTotal
                    : null;
                const share = denom && denom > 0 ? ((row.totalTons / denom) * 100).toFixed(1) : null;
                return (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="py-2 px-3">
                      <div className="font-medium text-slate-900">{row.country}</div>
                      {row.note && <div className="text-[10px] text-slate-500">{row.note}</div>}
                    </td>
                    <td className="py-2 px-3">
                      <span className="font-medium text-slate-800">
                        {row.productId === 'crude_oil' ? 'Petróleo Bruto' : 'GNL'}
                      </span>{' '}
                      <span className="font-mono text-[10px] text-slate-500">{row.ncm}</span>
                    </td>
                    <td className="py-2 px-3 text-slate-700">
                      {row.flow === 'import' ? 'Importação' : 'Exportação'}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {row.totalTons.toLocaleString('pt-BR')} t
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-600">
                      {row.activeMonths}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-600">
                      {share ? `${share}%` : 'Série isolada'}
                    </td>
                    <td className="py-2 px-3">
                      <span
                        className={`px-1.5 py-0.5 text-[10px] font-mono rounded border ${PROVENANCE_STAMP_META[row.provenanceStamp].toneClass}`}
                      >
                        {row.provenanceStamp}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          openLiveCountryInObservatory(
                            row.productId === 'crude_oil' ? 'crude_oil' : 'lng',
                            row.flow,
                            row.country,
                          )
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
      </div>

      {/* Trilha de Auditoria (Caso Libéria — fora do CSV principal) */}
      {WEST_AFRICA_AUDIT_TRAIL_NOTES.map((audit) => (
        <div
          key={audit.id}
          className="p-4 bg-amber-50/70 border border-amber-200 rounded-md space-y-1.5 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-semibold text-amber-950 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
              <span>{audit.title}</span>
            </div>
            <span
              className={`px-1.5 py-0.5 text-[10px] font-mono rounded border ${PROVENANCE_STAMP_META[audit.provenanceStamp].toneClass}`}
            >
              {audit.provenanceStamp}
            </span>
          </div>
          <p className="text-amber-950 leading-relaxed">
            <strong>{audit.periodLabel}:</strong> {audit.metricSummary}. {audit.caveat}
          </p>
        </div>
      ))}

      {/* Exercício guiado reproduzível no Comex Stat */}
      <div className="p-4 bg-sky-50/70 border border-sky-200 rounded-md flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="text-[11px] font-mono font-semibold uppercase tracking-wide text-sky-900">
            Exercício Guiado no Comex Stat (Edição {STUDY_02_METADATA.version} · Página 19)
          </div>
          <p className="text-xs text-slate-800 leading-relaxed">
            Consulta pública com filtros preenchidos para conferência direta e reaplicação do método
            em períodos futuros. O exemplo de referência ({STUDY_02_METADATA.exerciseReferenceSample})
            coincidiu integralmente entre o portal oficial e o CSV publicado.
          </p>
        </div>
        <a
          href={STUDY_02_METADATA.comexExerciseUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white text-sky-900 border border-sky-300 rounded-md hover:bg-sky-50 transition-colors shrink-0 self-start md:self-center"
        >
          Abrir consulta pública (Comex Stat #167369)
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* Citação recomendada */}
      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="text-[11px] font-mono text-slate-500">
            Citação bibliográfica recomendada (Zenodo · {STUDY_02_METADATA.license})
          </div>
          <p className="text-xs text-slate-700 leading-relaxed break-words">
            {STUDY_02_METADATA.citation}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(STUDY_02_METADATA.citation);
            setCopiedCitation(true);
            window.setTimeout(() => setCopiedCitation(false), 2200);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white text-slate-800 border border-slate-300 rounded-md hover:bg-slate-100 transition-colors shrink-0 self-start sm:self-center"
        >
          {copiedCitation ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-700" />
              Citação copiada
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              Copiar citação
            </>
          )}
        </button>
      </div>

      {/* Atalhos interoperáveis */}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="button"
          onClick={() => onExploreRegionInCorridors('west_africa_south_atlantic')}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-sky-800 text-white rounded-md hover:bg-sky-900 transition-colors"
        >
          <Compass className="w-3.5 h-3.5" />
          Explorar África Ocidental nos Corredores Globais
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() =>
            onOpenObservatoryPreset({
              id: 'waf_crude_import_live',
              label: 'Importação de Petróleo Bruto (África Ocidental)',
              question: 'Quais países africanos fornecem petróleo bruto ao Brasil no período?',
              mode: 'import',
              family: 'crude',
              products: ['crude_oil'],
              from: '2025-01',
              to: '2025-12',
              monthDetail: false,
              includePreviousPeriod: false,
              region: 'west_africa_south_atlantic',
            })
          }
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-white text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
        >
          <BarChart3 className="w-3.5 h-3.5" />
          Abrir Bruto (África Ocidental) no Observatório
        </button>
        <button
          type="button"
          onClick={() =>
            onOpenObservatoryPreset({
              id: 'waf_lng_import_live',
              label: 'Importação de GNL (África Ocidental)',
              question: 'Quais países africanos fornecem GNL ao Brasil no período?',
              mode: 'import',
              family: 'natural_gas',
              products: ['lng'],
              from: '2025-01',
              to: '2025-12',
              monthDetail: false,
              includePreviousPeriod: false,
              region: 'west_africa_south_atlantic',
            })
          }
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-white text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
        >
          <BarChart3 className="w-3.5 h-3.5" />
          Abrir GNL (África Ocidental) no Observatório
        </button>
      </div>

      {/* Articulação sem numeração sequencial com os demais cadernos */}
      <div className="pt-4 border-t border-slate-200 space-y-2.5">
        <div className="text-[11px] font-mono text-slate-500">
          Articulação com os demais cadernos do Observatório
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <button
            type="button"
            onClick={() => onOpenRelatedStudy('fuels_refining_roadmap')}
            className="text-left p-3 rounded-md border border-sky-200 bg-sky-50/50 hover:bg-sky-50 transition-colors space-y-1"
          >
            <div className="font-mono text-[11px] text-sky-800 font-semibold">
              Cadeia de Suprimentos · Dez/2026 · v1
            </div>
            <div className="font-semibold text-slate-900">
              Combustíveis, Refino, Diesel e QAV (2026–2035)
            </div>
            <p className="text-slate-600 leading-snug">
              Registro relacionado no Zenodo: parque de refino brasileiro e segurança de suprimentos.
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
              Registro relacionado no Zenodo: rota Trans-Caspiana, oleoduto BTC e terminal Ceyhan.
            </p>
          </button>
          <button
            type="button"
            onClick={() => onOpenRelatedStudy('asia_lng_roadmap')}
            className="text-left p-3 rounded-md border border-sky-200 bg-sky-50/50 hover:bg-sky-50 transition-colors space-y-1"
          >
            <div className="font-mono text-[11px] text-sky-800 font-semibold">
              Corredor &amp; Mercado Global · {STUDY_03_METADATA.publicationLabel} ·{' '}
              {STUDY_03_METADATA.version}
            </div>
            <div className="font-semibold text-slate-900">
              Corredor Asiático &amp; Dinâmica de GNL (2026–2035)
            </div>
            <p className="text-slate-600 leading-snug">
              63,12% do bruto exportado pelo Brasil para a Ásia em Jan–Nov/2026 e dinâmica global de
              GNL (DOI {STUDY_03_METADATA.doi}).
            </p>
          </button>
        </div>
      </div>
    </section>
  );
};
