import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Briefcase,
  Check,
  Compass,
  Copy,
  ExternalLink,
  FileText,
  Layers,
  Search,
} from 'lucide-react';
import {
  GLOBAL_COUNTRY_CORRIDORS,
  GLOBAL_REGIONS,
  MARITIME_CHOKEPOINTS,
} from '../data/globalCorridors';
import {
  AUTHOR_CONSULTING_PROFILE,
  BRAND_IDENTITY,
  ECOSYSTEM_DEEP_LINKS,
  ENERGY_FAMILY_LIST,
  PROVENANCE_STAMP_META,
  STUDY_02_METADATA,
  STUDY_03_METADATA,
  STUDY_04_METADATA,
  VERSIONED_NCM_CATALOG,
} from '../data/ncmCatalog';
import {
  ALL_STUDY_TAGS,
  IN_DEVELOPMENT_STUDIES,
  PUBLISHED_STUDIES,
} from '../data/studiesRegistry';
import { BRAZIL_REFINERIES, TITR_REFERENCE_META } from '../data/titrData';
import { filterStudiesCatalog, type LiveQueryContextMeta } from '../lib/crossStudyAnalytics';
import { MARKET_QUESTION_PRESETS, type MarketQuestionPreset } from '../lib/marketInsights';
import type { StudySlotId } from '../lib/urlState';
import type { CorridorRegionId, TradeFlowRecord } from '../types/observatory';
import { AsiaCorridorStudyModule } from './AsiaCorridorStudyModule';
import { IntegratedIntelligencePanel } from './IntegratedIntelligencePanel';
import { TitrModuleView } from './TitrModuleView';
import { WestAfricaStudyModule } from './WestAfricaStudyModule';

interface StudiesHubViewProps {
  activeStudy: StudySlotId;
  activeFlows: TradeFlowRecord[];
  liveQueryContext: LiveQueryContextMeta;
  queriedPeriodLabel: string;
  activeRegionFilter: CorridorRegionId | 'all';
  onActiveStudyChange: (study: StudySlotId) => void;
  onExploreRegionInCorridors: (regionId: CorridorRegionId) => void;
  onOpenObservatoryPreset: (preset: MarketQuestionPreset) => void;
}

export const StudiesHubView: React.FC<StudiesHubViewProps> = ({
  activeStudy,
  activeFlows,
  liveQueryContext,
  queriedPeriodLabel,
  activeRegionFilter,
  onActiveStudyChange,
  onExploreRegionInCorridors,
  onOpenObservatoryPreset,
}) => {
  const studyTopRef = useRef<HTMLDivElement>(null);
  const crossAnalysisRef = useRef<HTMLDivElement>(null);

  const [scopeFilter, setScopeFilter] = useState<string>('all');
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedFuelsCitation, setCopiedFuelsCitation] = useState(false);

  const setActiveStudy = (study: StudySlotId) => {
    onActiveStudyChange(study);
    window.requestAnimationFrame(() => {
      studyTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const filteredPublished = useMemo(
    () =>
      filterStudiesCatalog(PUBLISHED_STUDIES, {
        scope: scopeFilter,
        tag: tagFilter,
        query: searchQuery,
      }),
    [scopeFilter, tagFilter, searchQuery],
  );

  const filteredInDevelopment = useMemo(
    () =>
      filterStudiesCatalog(IN_DEVELOPMENT_STUDIES, {
        scope: scopeFilter,
        tag: tagFilter,
        query: searchQuery,
      }),
    [scopeFilter, tagFilter, searchQuery],
  );

  const fuelsBalancePreset = MARKET_QUESTION_PRESETS.find((p) => p.id === 'fuels_balance');
  const crudeImportPreset: MarketQuestionPreset = {
    id: 'crude_import',
    label: 'Importação de Petróleo Bruto',
    question: 'Quais são as origens das importações brasileiras de petróleo bruto (2709.00.10)?',
    mode: 'import',
    family: 'crude',
    products: ['crude_oil'],
    from: '2025-01',
    to: '2025-12',
    monthDetail: false,
    includePreviousPeriod: false,
  };

  const highlightTags = useMemo(
    () =>
      ALL_STUDY_TAGS.filter((t) =>
        [
          'Petróleo Bruto',
          'GNL',
          'Combustíveis',
          'Refino',
          'Fronteira Offshore',
          'Logística Marítima',
          'Segurança de Suprimentos',
        ].includes(t),
      ),
    [],
  );

  return (
    <div className="space-y-6">
      {/* Navegação editorial modular — sem numeração sequencial pública, mais recentes primeiro */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-mono text-slate-500">
              Observatório dos Fluxos Energéticos Brasil · Cadernos de Inteligência Estratégica
            </div>
            <h2 className="text-base font-semibold text-slate-900 mt-0.5">
              Estudos Publicados e Módulos Analíticos Integrados
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500">
              {PUBLISHED_STUDIES.length} publicados (mais recentes primeiro)
              {IN_DEVELOPMENT_STUDIES.length > 0
                ? ` · ${IN_DEVELOPMENT_STUDIES.length} em desenvolvimento`
                : ''}
            </span>
            <button
              type="button"
              onClick={() =>
                crossAnalysisRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-sky-50 text-sky-900 border border-sky-200 rounded-md hover:bg-sky-100 transition-colors"
            >
              <Layers className="w-3.5 h-3.5" />
              Cruzamentos entre Estudos
            </button>
          </div>
        </div>

        {/* Filtros temáticos não rígidos */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <select
              aria-label="Filtrar por recorte temático"
              value={scopeFilter}
              onChange={(e) => setScopeFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-800"
            >
              <option value="all">Todos os recortes</option>
              <option value="Corredor Internacional">Corredor Internacional</option>
              <option value="Cadeia de Suprimentos">Cadeia de Suprimentos</option>
              <option value="Corredor & Mercado Global">Corredor &amp; Mercado Global</option>
            </select>

            <button
              type="button"
              onClick={() => setTagFilter('all')}
              className={`px-2.5 py-1 rounded text-[11px] border transition-colors ${
                tagFilter === 'all'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              Todos os temas
            </button>

            {highlightTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setTagFilter(tagFilter === tag ? 'all' : tag)}
                className={`px-2.5 py-1 rounded text-[11px] border transition-colors ${
                  tagFilter === tag
                    ? 'bg-sky-800 text-white border-sky-800'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-56 shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar tema, país ou NCM..."
              className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-800"
            />
          </div>
        </div>

        {/* Bloco 1: Estudos Publicados (mais recentes primeiro, sem numeração pública) */}
        <div className="space-y-2">
          <div className="text-[11px] font-mono uppercase tracking-wide text-slate-500">
            Estudos publicados · ordenados do mais recente para o anterior
          </div>
          {filteredPublished.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {filteredPublished.map((study) => {
                const isActive = activeStudy === study.id;
                return (
                  <button
                    key={study.id}
                    type="button"
                    onClick={() => setActiveStudy(study.id)}
                    className={`text-left p-4 rounded-md border transition-colors space-y-2 flex flex-col justify-between ${
                      isActive
                        ? 'border-sky-800 bg-sky-50/70'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-mono">
                        <span className="text-sky-900 font-semibold">
                          {study.thematicScope} · {study.publicationLabel} ({study.version})
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-slate-900 leading-snug">
                        {study.shortTitle}
                      </div>
                      <p className="text-xs text-slate-600 leading-snug line-clamp-3">
                        {study.summary}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 space-y-1.5">
                      <div className="flex flex-wrap gap-1">
                        {study.tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="px-1.5 py-0.5 text-[10px] bg-slate-100 text-slate-700 rounded"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                      {study.doi && (
                        <div className="text-[10px] font-mono text-slate-500">
                          DOI {study.doi} · {study.license}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded text-xs text-slate-600">
              Nenhum estudo publicado corresponde ao filtro temático atual.
            </div>
          )}
        </div>

        {/* Bloco 2: Estudos em Desenvolvimento (separação visual clara, sem dados fabricados) */}
        {filteredInDevelopment.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="text-[11px] font-mono uppercase tracking-wide text-slate-500">
              Em desenvolvimento · pontos de integração preparados (sem DOI ou dados próprios)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredInDevelopment.map((study) => (
                <button
                  key={study.id}
                  type="button"
                  onClick={() => setActiveStudy(study.id)}
                  className={`text-left p-3.5 rounded-md border border-dashed transition-colors space-y-1 ${
                    activeStudy === study.id
                      ? 'border-sky-800 bg-sky-50/50'
                      : 'border-slate-300 bg-slate-50/50 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
                    <span>
                      {study.thematicScope} · {study.publicationLabel}
                    </span>
                    <span>Sem DOI publicado</span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900">{study.title}</div>
                  <div className="text-xs text-slate-500 leading-snug">{study.summary}</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Conteúdo do Estudo Selecionado */}
      <div ref={studyTopRef} className="scroll-mt-20" />

      {activeStudy === 'atlantic_waf_roadmap' && (
        <WestAfricaStudyModule
          onExploreRegionInCorridors={onExploreRegionInCorridors}
          onOpenObservatoryPreset={onOpenObservatoryPreset}
          onOpenRelatedStudy={setActiveStudy}
        />
      )}

      {activeStudy === 'titr_kebco' && (
        <TitrModuleView
          onInspectLiveCrudeInObservatory={() => onOpenObservatoryPreset(crudeImportPreset)}
          onOpenRelatedStudy={setActiveStudy}
        />
      )}

      {activeStudy === 'fuels_refining_roadmap' && (
        <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-5 border-b border-slate-200">
            <div className="space-y-2 max-w-3xl">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-sky-900">
                <span className="font-semibold">
                  Cadeia de Suprimentos · Publicado ({STUDY_04_METADATA.publicationLabel} ·{' '}
                  {STUDY_04_METADATA.version})
                </span>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <a
                  href={STUDY_04_METADATA.doiUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:underline"
                >
                  DOI {STUDY_04_METADATA.doi}
                  <ExternalLink className="w-3 h-3" />
                </a>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="text-slate-500">{STUDY_04_METADATA.license}</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                {STUDY_04_METADATA.title}
              </h1>
              <p className="text-xs text-slate-500">
                Autor:{' '}
                <span className="font-medium text-slate-700">{STUDY_04_METADATA.author}</span> ·
                ORCID{' '}
                <a
                  href={ECOSYSTEM_DEEP_LINKS.orcid}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-sky-900 hover:underline"
                >
                  {STUDY_04_METADATA.orcid}
                </a>{' '}
                · Relatório técnico-estratégico independente (edição bilíngue PT-BR / EN)
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={STUDY_04_METADATA.doiUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-sky-800 text-white rounded-md hover:bg-sky-900 transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Abrir no Zenodo (DOI)
                <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href={STUDY_04_METADATA.pdfPtUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-sky-800" />
                PDF (PT-BR)
              </a>
              <a
                href={STUDY_04_METADATA.pdfEnUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-slate-600" />
                PDF (EN)
              </a>
            </div>
          </div>

          <div className="space-y-3 text-sm text-slate-700 leading-relaxed max-w-4xl">
            <p>
              O Brasil é um dos grandes produtores e exportadores mundiais de petróleo bruto, mas
              permanece dependente de importações de diesel e, em menor grau, de outros derivados.
              Este relatório técnico-estratégico explica esse paradoxo e examina em que condições a
              expansão, a modernização e a reorganização do parque nacional de refino alteram o
              quadro entre 2026 e 2035.
            </p>
            <p>
              A análise cruza produção de petróleo, capacidade e configuração das refinarias,
              balanços de diesel, querosene de aviação (QAV), gasolina, GLP, óleo combustível e
              nafta, comércio internacional por produto e país, concentração de fornecedores,
              corredores potenciais, geografia regional do abastecimento e os projetos anunciados,
              com base em fontes públicas da ANP, do MME/EPE (PDE 2036), do MDIC/Comex Stat e da
              Petrobras.
            </p>
          </div>

          <div className="p-4 bg-sky-50/70 border border-sky-200 rounded-md space-y-1.5">
            <div className="text-[11px] font-mono font-semibold uppercase tracking-wide text-sky-900">
              Conclusão Central do Caderno Publicado
            </div>
            <p className="text-sm text-slate-800 leading-relaxed">
              Nas projeções oficiais, a expansão do refino não fecha o déficit de diesel até
              2035/2036, enquanto QAV, gasolina, GLP e nafta melhoram substancialmente. Segurança
              de suprimentos, portanto, não é sinônimo de autossuficiência integral: é uma
              estratégia por produto e por região, combinando refino seletivo, diversificação de
              origens, estoques e logística entregável, eficiência e biocombustíveis.
            </p>
          </div>

          {/* Integração funcional: recorte selecionado de 4 refinarias (capacidade instalada vs. projetada) */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Recorte Selecionado de 4 Refinarias Brasileiras (Capacidade Instalada vs. Meta
                  Projetada 2030 · Unidade: bpd)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Recorte selecionado (RNEST, REPLAN, REDUC e RPBC) — não representa a capacidade
                  total do parque de refino brasileiro. URF aduaneira não comprova entrega física.
                </p>
              </div>
              <span
                className={`px-1.5 py-0.5 text-[10px] font-mono rounded border ${PROVENANCE_STAMP_META['ESTIMATIVA DOCUMENTADA'].toneClass}`}
              >
                RECORTE SELECIONADO
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {BRAZIL_REFINERIES.map((ref) => {
                const stamp = ref.provenanceStamp || 'ESTIMATIVA DOCUMENTADA';
                return (
                  <div
                    key={ref.id}
                    className="p-3.5 bg-slate-50 border border-slate-200 rounded-md space-y-1.5 flex flex-col justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-1.5">
                        <div className="font-semibold text-slate-900 leading-snug">{ref.name}</div>
                        <span
                          className={`px-1 py-0.5 text-[9px] font-mono rounded border shrink-0 ${PROVENANCE_STAMP_META[stamp].toneClass}`}
                        >
                          {PROVENANCE_STAMP_META[stamp].shortLabel}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600">
                        <span className="font-medium text-slate-700">Instalada:</span>{' '}
                        <span className="text-amber-900">
                          {ref.installedCapacityLabel || 'Não confirmado'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-700">
                        <span className="font-medium">Projetada 2030:</span>{' '}
                        <span className="font-mono font-bold text-sky-900">
                          {ref.projectedCapacityLabel || ref.capacity2030}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600">{ref.portLink}</div>
                      <p className="text-[11px] text-slate-600 leading-snug pt-0.5">
                        {ref.technicalRole}
                      </p>
                    </div>
                    <div className="pt-1.5 border-t border-slate-200/80 text-[10px] text-slate-500 space-y-0.5">
                      <div>Data de corte: {ref.cutoffDate || 'Não confirmado'}</div>
                      <a
                        href={ref.sourceUrl || TITR_REFERENCE_META.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 text-sky-900 hover:underline"
                      >
                        {ref.sourceName || 'Fonte primária'}
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-1.5">
              <div className="font-semibold text-slate-900">
                Parque de Refino e Balanço por Derivado
              </div>
              <p className="text-slate-600 leading-relaxed">
                Articula produção de petróleo bruto, capacidade e configuração das refinarias
                brasileiras e projetos anunciados com os balanços de diesel, QAV, gasolina, GLP,
                óleo combustível e nafta no horizonte 2026–2035/2036.
              </p>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-1.5">
              <div className="font-semibold text-slate-900">
                Comércio Exterior, Concentração e Geografia Regional
              </div>
              <p className="text-slate-600 leading-relaxed">
                Examina o comércio internacional por produto e país, concentração de fornecedores,
                corredores potenciais de suprimento, logística entregável e assimetrias regionais do
                abastecimento nacional.
              </p>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-1.5">
              <div className="font-semibold text-slate-900">
                Fontes Públicas e Nota de Independência
              </div>
              <p className="text-slate-600 leading-relaxed">
                Baseado em fontes públicas da ANP, MME/EPE (PDE 2036), MDIC/Comex Stat e Petrobras.
                Relatório independente de caráter analítico e propositivo, sem vínculo institucional
                formal com os órgãos e empresas mencionados.
              </p>
            </div>
          </div>

          {/* Citação recomendada */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="text-[11px] font-mono text-slate-500">
                Citação bibliográfica recomendada (Zenodo · {STUDY_04_METADATA.license})
              </div>
              <p className="text-xs text-slate-700 leading-relaxed break-words">
                {STUDY_04_METADATA.citation}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(STUDY_04_METADATA.citation);
                setCopiedFuelsCitation(true);
                window.setTimeout(() => setCopiedFuelsCitation(false), 2200);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white text-slate-800 border border-slate-300 rounded-md hover:bg-slate-100 transition-colors shrink-0 self-start sm:self-center"
            >
              {copiedFuelsCitation ? (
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

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {fuelsBalancePreset && (
              <button
                type="button"
                onClick={() => onOpenObservatoryPreset(fuelsBalancePreset)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-sky-800 text-white rounded-md hover:bg-sky-900 transition-colors"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                Abrir Balanço de Combustíveis no Observatório
              </button>
            )}
            <button
              type="button"
              onClick={() => onExploreRegionInCorridors('north_america')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-white text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
            >
              <Compass className="w-3.5 h-3.5" />
              Explorar Corredores de Combustíveis
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Articulação sem numeração sequencial */}
          <div className="pt-4 border-t border-slate-200 space-y-2.5">
            <div className="text-[11px] font-mono text-slate-500">
              Articulação com os demais cadernos do Observatório
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <button
                type="button"
                onClick={() => setActiveStudy('atlantic_waf_roadmap')}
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
                  Fluxos de petróleo bruto (34,229 Mt) e GNL (4,834 Mt) e fronteira Namíbia.
                </p>
              </button>
              <button
                type="button"
                onClick={() => setActiveStudy('titr_kebco')}
                className="text-left p-3 rounded-md border border-sky-200 bg-sky-50/50 hover:bg-sky-50 transition-colors space-y-1"
              >
                <div className="font-mono text-[11px] text-sky-800 font-semibold">
                  Corredor Internacional · Fev/2026 · v1
                </div>
                <div className="font-semibold text-slate-900">
                  Corredor Médio (TITR) &amp; KEBCO (2026–2035)
                </div>
                <p className="text-slate-600 leading-snug">
                  Referência temática complementar citada no relatório de combustíveis (hipóteses
                  mantidas independentes).
                </p>
              </button>
              <button
                type="button"
                onClick={() => setActiveStudy('asia_lng_roadmap')}
                className="text-left p-3 rounded-md border border-sky-200 bg-sky-50/50 hover:bg-sky-50 transition-colors space-y-1"
              >
                <div className="font-mono text-[11px] text-sky-800 font-semibold">
                  Corredor &amp; Mercado Global · {STUDY_03_METADATA.publicationLabel} ·{' '}
                  {STUDY_03_METADATA.version}
                </div>
                <div className="font-semibold text-slate-900">
                  Corredor Asiático &amp; Dinâmica de GNL
                </div>
                <p className="text-slate-600 leading-snug">
                  63,12% do bruto exportado pelo Brasil em Jan–Nov/2026 para a Ásia e dinâmica
                  global de GNL (2015–2026).
                </p>
              </button>
            </div>
          </div>
        </section>
      )}

      {activeStudy === 'asia_lng_roadmap' && (
        <AsiaCorridorStudyModule
          onExploreRegionInCorridors={onExploreRegionInCorridors}
          onOpenObservatoryPreset={onOpenObservatoryPreset}
          onOpenRelatedStudy={setActiveStudy}
        />
      )}

      {/* Base Analítica Compartilhada e Cruzamentos Interoperáveis */}
      <div ref={crossAnalysisRef} className="scroll-mt-20">
        <IntegratedIntelligencePanel
          activeFlows={activeFlows}
          liveQueryContext={liveQueryContext}
          queriedPeriodLabel={queriedPeriodLabel}
          activeRegionFilter={activeRegionFilter}
          onOpenObservatoryPreset={onOpenObservatoryPreset}
          onExploreRegionInCorridors={onExploreRegionInCorridors}
          onOpenStudy={setActiveStudy}
        />
      </div>

      {/* Sobre o autor, propostas de consultoria e escopo do Observatório */}
      <section
        id="sobre-consultoria"
        className="bg-white border border-slate-200 rounded-lg p-6 space-y-5 scroll-mt-20"
      >
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="space-y-1">
            <div className="text-xs font-mono text-sky-900 flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5" />
              <span>{BRAND_IDENTITY.curator}</span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              {AUTHOR_CONSULTING_PROFILE.heading}
            </h2>
            <p className="text-sm text-slate-600">{AUTHOR_CONSULTING_PROFILE.tagline}</p>
          </div>

          <a
            href={ECOSYSTEM_DEEP_LINKS.atlanticoProposals}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 self-start"
          >
            Contato e estudos sob demanda
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs leading-relaxed">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-2">
            <h3 className="text-sm font-semibold text-slate-900">Propósito do Observatório</h3>
            <p className="text-slate-600">{AUTHOR_CONSULTING_PROFILE.creatorIntro}</p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-2.5 flex flex-col justify-between">
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-slate-900">
                {AUTHOR_CONSULTING_PROFILE.servicesHeading}
              </h3>
              <p className="text-slate-600">{AUTHOR_CONSULTING_PROFILE.servicesBody}</p>
            </div>
            <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <a
                href={ECOSYSTEM_DEEP_LINKS.atlanticoStudies}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-sky-900 hover:underline"
              >
                Atlântico Offshore · Estudos
                <ExternalLink className="w-3 h-3" />
              </a>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <a
                href={ECOSYSTEM_DEEP_LINKS.malhaMaterials}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-sky-900 hover:underline"
              >
                Malha Energética · Materiais
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-2">
            <h3 className="text-sm font-semibold text-slate-900">
              {AUTHOR_CONSULTING_PROFILE.scopeHeading}
            </h3>
            <p className="text-slate-600">
              A plataforma reúne{' '}
              <span className="font-mono font-medium text-slate-900">
                {ENERGY_FAMILY_LIST.length}
              </span>{' '}
              famílias energéticas (Petróleo, Gás Natural e Combustíveis),{' '}
              <span className="font-mono font-medium text-slate-900">
                {VERSIONED_NCM_CATALOG.length}
              </span>{' '}
              códigos NCM validados,{' '}
              <span className="font-mono font-medium text-slate-900">{GLOBAL_REGIONS.length}</span>{' '}
              regiões geográficas,{' '}
              <span className="font-mono font-medium text-slate-900">
                {GLOBAL_COUNTRY_CORRIDORS.length}
              </span>{' '}
              corredores de países catalogados (além de parceiros dinâmicos do Comex Stat) e{' '}
              <span className="font-mono font-medium text-slate-900">
                {MARITIME_CHOKEPOINTS.length}
              </span>{' '}
              pontos de passagem marítima estratégicos — integrando Comex Stat/MDIC, ANP, ANTAQ,
              EPE, UN Comtrade e EIA. {AUTHOR_CONSULTING_PROFILE.scopeCaveat}
            </p>
          </div>
        </div>

        {/* Identificadores públicos verificáveis do autor (sem numeração sequencial) */}
        <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span className="font-medium text-slate-700">
            Perfis e registros públicos verificáveis:
          </span>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <a
              href={ECOSYSTEM_DEEP_LINKS.orcid}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-mono text-[11px] text-sky-900 hover:underline"
            >
              ORCID 0009-0005-5810-1845
              <ExternalLink className="w-3 h-3" />
            </a>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <a
              href={ECOSYSTEM_DEEP_LINKS.linkedinBr}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-slate-700 hover:text-sky-900 hover:underline"
            >
              LinkedIn (PT)
              <ExternalLink className="w-3 h-3" />
            </a>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <a
              href={ECOSYSTEM_DEEP_LINKS.linkedinIntl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-slate-700 hover:text-sky-900 hover:underline"
            >
              LinkedIn (EN)
              <ExternalLink className="w-3 h-3" />
            </a>
            {PUBLISHED_STUDIES.map((st) =>
              st.doiUrl && st.doi ? (
                <React.Fragment key={st.id}>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <a
                    href={st.doiUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-sky-900 hover:underline"
                  >
                    {st.shortTitle} · DOI {st.doi}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </React.Fragment>
              ) : null,
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
