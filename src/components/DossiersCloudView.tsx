import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Archive,
  CheckCircle2,
  Cloud,
  Database,
  Download,
  FilePlus2,
  LogIn,
  LogOut,
  Trash2,
} from 'lucide-react';
import {
  ALL_PRODUCT_IDS,
  EDITORIAL_DISCLAIMER,
  ENERGY_FAMILIES,
  ENERGY_FAMILY_LIST,
  ENERGY_PRODUCTS,
  NOT_CONFIRMED_LABEL,
} from '../data/ncmCatalog';
import {
  buildDossierJson,
  buildDossierMarkdown,
  decodeDossierNotes,
  encodeDossierNotes,
  triggerBrowserDownload,
} from '../lib/exporters';
import type {
  AxisEvidenceStatus,
  ComexFlowDirection,
  DossierStructuredMeta,
  EnergyFamilyId,
  EnergyProductId,
  InvestigativeDossierDoc,
  SavedDatasetDoc,
  TradeFlowRecord,
} from '../types/observatory';

interface DossiersCloudViewProps {
  user: User | null;
  authReady: boolean;
  firebaseConfigured?: boolean;
  signingIn?: boolean;
  cloudError?: string | null;
  datasets: SavedDatasetDoc[];
  dossiers: InvestigativeDossierDoc[];
  loadingCloud: boolean;
  prefillRow: TradeFlowRecord | null;
  onClearPrefill: () => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onLoadDatasetIntoObservatory: (ds: SavedDatasetDoc) => void;
  onDeleteDataset: (id: string) => Promise<void>;
  onCreateDossier: (payload: {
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
  }) => Promise<void>;
  onUpdateDossierStatus: (id: string, status: 'draft' | 'verified' | 'archived') => Promise<void>;
  onDeleteDossier: (id: string) => Promise<void>;
}

const AXIS_LABELS: Record<AxisEvidenceStatus, string> = {
  confirmed: 'Confirmado',
  correlated: 'Correlacionado',
  hypothetical: 'Hipotético',
  unavailable: 'Indisponível',
};

export const DossiersCloudView: React.FC<DossiersCloudViewProps> = ({
  user,
  authReady,
  firebaseConfigured = true,
  signingIn = false,
  cloudError = null,
  datasets,
  dossiers,
  loadingCloud,
  prefillRow,
  onClearPrefill,
  onSignIn,
  onSignOut,
  onLoadDatasetIntoObservatory,
  onDeleteDataset,
  onCreateDossier,
  onUpdateDossierStatus,
  onDeleteDossier,
}) => {
  // Campos principais — opcionais SEMPRE iniciam vazios (sem RNEST ou KEBCO pré-preenchidos)
  const [title, setTitle] = useState('');
  const [direction, setDirection] = useState<ComexFlowDirection>('import');
  const [familyId, setFamilyId] = useState<EnergyFamilyId>('fuels');
  const [productId, setProductId] = useState<EnergyProductId>('diesel');
  const [ncm, setNcm] = useState(ENERGY_PRODUCTS.diesel.formattedNcm);
  const [period, setPeriod] = useState('2025-01 a 2025-12');
  const [country, setCountry] = useState('');
  const [importerName, setImporterName] = useState('');
  const [modal, setModal] = useState('Marítima');
  const [urfName, setUrfName] = useState('');
  const [provenTerminal, setProvenTerminal] = useState('');
  const [targetRefinery, setTargetRefinery] = useState('');
  const [quantityValue, setQuantityValue] = useState<string>('');
  const [quantityUnit, setQuantityUnit] = useState<'t' | 'bbl' | 'm3' | 'Mm3'>('t');
  const [fobTotalUsd, setFobTotalUsd] = useState<string>('');
  const [sources, setSources] = useState('Comex Stat / MDIC');
  const [commercialEvidence, setCommercialEvidence] = useState<AxisEvidenceStatus>('confirmed');
  const [logisticEvidence, setLogisticEvidence] = useState<AxisEvidenceStatus>('correlated');
  const [industrialEvidence, setIndustrialEvidence] = useState<AxisEvidenceStatus>('unavailable');
  const [freeNotes, setFreeNotes] = useState('');
  const [status, setStatus] = useState<'draft' | 'verified'>('draft');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!prefillRow) return;
    const pid = prefillRow.productId || 'crude_oil';
    const prodMeta = ENERGY_PRODUCTS[pid];
    const fam = prefillRow.familyId || prodMeta.familyId;

    const flowTag =
      prefillRow.flow === 'export'
        ? 'EXP'
        : prefillRow.flow === 'import'
          ? 'IMP'
          : 'INDET';
    setTitle(
      `Dossiê ${prodMeta.shortName} · ${prefillRow.country} (${flowTag} · ${prefillRow.periodLabel})`,
    );
    setDirection(prefillRow.flow === 'export' ? 'export' : 'import');
    setFamilyId(fam);
    setProductId(pid);
    setNcm(prefillRow.ncm || prodMeta.formattedNcm);
    setPeriod(prefillRow.periodLabel);
    setCountry(prefillRow.country);
    // Apenas preenche empresa se efetivamente existir na fonte (ex.: ANP); caso contrário mantém vazio
    setImporterName(prefillRow.importerName || '');
    setModal(prefillRow.via || (prefillRow.modalType === 'pipeline' ? 'Conduto' : 'Marítima'));
    setUrfName(prefillRow.urf || '');
    // Nunca auto-preenche terminal físico ou refinaria a partir de URF aduaneira
    setProvenTerminal('');
    setTargetRefinery('');
    setQuantityValue(
      prefillRow.netKgMissing || prefillRow.netKg <= 0
        ? ''
        : String(Math.round(prefillRow.netKg / 1000)),
    );
    setQuantityUnit('t');
    setFobTotalUsd(
      prefillRow.fobMissing || prefillRow.fobUsd <= 0
        ? ''
        : String(Math.round(prefillRow.fobUsd)),
    );
    setSources(
      `${prefillRow.sourceName || 'Comex Stat / MDIC'} (Ref.: ${prefillRow.referenceDate || prefillRow.periodLabel})`,
    );
    setCommercialEvidence(prefillRow.evidenceAxes?.commercial.status || 'confirmed');
    setLogisticEvidence(prefillRow.evidenceAxes?.logistic.status || 'correlated');
    setIndustrialEvidence(prefillRow.evidenceAxes?.industrial.status || 'unavailable');
    setFreeNotes(
      [
        prefillRow.operationalNote ? `Nota operacional: ${prefillRow.operationalNote}` : '',
        prefillRow.conversionNote ? `Conversão: ${prefillRow.conversionNote}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
    );
    setStatus('draft');
  }, [prefillRow]);

  const handleProductChange = (nextPid: EnergyProductId) => {
    setProductId(nextPid);
    const prod = ENERGY_PRODUCTS[nextPid];
    setFamilyId(prod.familyId);
    setNcm(prod.formattedNcm);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim() || !country.trim()) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const qtyNum = Math.max(0, Number(quantityValue) || 0);
      const fobNum = Math.max(0, Number(fobTotalUsd) || 0);

      const meta: DossierStructuredMeta = {
        direction,
        familyId,
        productId,
        ncm: ncm.trim(),
        period: period.trim(),
        modal: modal.trim(),
        provenTerminal: provenTerminal.trim(),
        quantityValue: qtyNum,
        quantityUnit,
        fobTotalUsd: fobNum,
        sources: sources.trim(),
        commercialEvidence,
        logisticEvidence,
        industrialEvidence,
      };

      const encodedNotes = encodeDossierNotes(meta, freeNotes);

      // Campos legados preenchidos de forma neutra para compatibilidade 100% com firestore.rules
      const legacyVolBbl = quantityUnit === 'bbl' ? Math.round(qtyNum) : 0;
      const legacyFobPerBbl =
        legacyVolBbl > 0 && fobNum > 0 ? Number((fobNum / legacyVolBbl).toFixed(2)) : 0;

      await onCreateDossier({
        title: title.trim(),
        country: country.trim(),
        importerName: importerName.trim(),
        urfName: urfName.trim(),
        probableGrade: 'Outro / Em Investigação',
        targetRefinery: targetRefinery.trim().slice(0, 60),
        volumeBbl: legacyVolBbl,
        avgFobPerBbl: legacyFobPerBbl,
        notes: encodedNotes,
        status,
      });

      setTitle('');
      setCountry('');
      setImporterName('');
      setUrfName('');
      setProvenTerminal('');
      setTargetRefinery('');
      setQuantityValue('');
      setFobTotalUsd('');
      setFreeNotes('');
      onClearPrefill();
      setFeedback('Dossiê investigativo salvo com segurança na sua conta privada do Firebase.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportDossierMd = (dos: InvestigativeDossierDoc) => {
    const md = buildDossierMarkdown(dos);
    const slug = dos.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 50);
    triggerBrowserDownload(md, `dossie-${slug || dos.id}.md`, 'text/markdown;charset=utf-8;');
  };

  const handleExportDossierJson = (dos: InvestigativeDossierDoc) => {
    const json = buildDossierJson(dos);
    const slug = dos.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 50);
    triggerBrowserDownload(
      json,
      `dossie-${slug || dos.id}.json`,
      'application/json;charset=utf-8;',
    );
  };

  if (!user) {
    return (
      <div className="space-y-6">
        <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="text-xs font-mono text-sky-900">
                Leitura Pública Aberta · Persistência Privada Opcional via Firebase
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Dossiês Investigativos &amp; Bases Privadas na Nuvem
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Todas as consultas públicas do Observatório, Corredores Globais, Estudos e Fontes
                funcionam sem login. A autenticação Google é exigida <strong>exclusivamente</strong>{' '}
                para salvar, editar ou sincronizar dossiês investigativos e planilhas pessoais na
                sua conta privada.
              </p>
            </div>
            <div className="shrink-0 flex flex-col items-start md:items-end gap-2">
              {firebaseConfigured ? (
                <button
                  type="button"
                  disabled={signingIn || !authReady}
                  onClick={() => void onSignIn()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium bg-slate-900 text-white rounded-md hover:bg-slate-800 disabled:opacity-60 transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  {signingIn
                    ? 'Conectando...'
                    : !authReady
                      ? 'Inicializando sessão...'
                      : 'Entrar com Google para salvar'}
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200 rounded-md">
                  <Cloud className="w-3.5 h-3.5" />
                  Modo somente leitura pública (Firebase não configurado)
                </span>
              )}
              <span className="text-[11px] text-slate-500">
                Nenhum dossiê ou dado privado é exibido sem login.
              </span>
            </div>
          </div>

          {cloudError && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded text-xs text-amber-900">
              {cloudError} A leitura pública do Observatório permanece integralmente disponível.
            </div>
          )}

          {prefillRow && (
            <div className="p-3 bg-sky-50 border border-sky-200 rounded text-xs text-sky-950 flex flex-wrap items-center justify-between gap-2">
              <span>
                Registro selecionado para dossiê:{' '}
                <strong>
                  {prefillRow.country} · {prefillRow.periodLabel}
                </strong>
                . Faça login acima caso deseje salvar este dossiê na sua conta privada.
              </span>
              <button
                type="button"
                onClick={onClearPrefill}
                className="text-sky-800 hover:underline font-medium"
              >
                Limpar seleção
              </button>
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900">
              Estrutura Metodológica dos Dossiês (3 Eixos Independentes de Evidência)
            </h2>
            <p className="text-xs text-slate-600">
              Cada dossiê registra separadamente o que é confirmado em base aduaneira oficial, o que
              é correlacionado por logística portuária/URF e o que possui comprovação industrial —
              evitando inferências automáticas e exportável em Markdown (.md) e JSON (.json).
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-1">
              <div className="font-semibold text-emerald-900">1. Eixo Comercial</div>
              <p className="text-slate-600 leading-relaxed">
                Fatos confirmados em fontes primárias (Comex Stat/MDIC, ANP): país parceiro, NCM,
                período, massa líquida (kg/t) e valor FOB (US$).
              </p>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-1">
              <div className="font-semibold text-sky-900">2. Eixo Logístico</div>
              <p className="text-slate-600 leading-relaxed">
                Unidade aduaneira (URF) e via declarada. Uma URF não comprova terminal físico nem
                trajeto marítimo sem cruzamento documental (ANTAQ / atracação).
              </p>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-1">
              <div className="font-semibold text-amber-900">3. Eixo Industrial</div>
              <p className="text-slate-600 leading-relaxed">
                Empresa importadora, terminal comprovado e instalação receptora permanecem vazios
                por padrão e só são preenchidos com comprovação documental explícita.
              </p>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 pt-1">{EDITORIAL_DISCLAIMER}</p>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Cabeçalho da conta autenticada */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500">
            Sessão sincronizada via Firebase Firestore (isolamento privado por usuário)
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-0.5">
            Dossiês Investigativos &amp; Bases Salvas
          </h1>
          <div className="text-xs text-slate-600 mt-0.5">
            Pesquisador:{' '}
            <span className="font-medium text-slate-900">{user.displayName || user.email}</span> ·{' '}
            {user.email}
          </div>
        </div>
        <button
          type="button"
          onClick={() => void onSignOut()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sair da conta
        </button>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Formulário Multissetorial de Novo Dossiê */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-1.5">
              <FilePlus2 className="w-4 h-4 text-sky-800" />
              Registrar Novo Dossiê
            </h2>
            {prefillRow && (
              <button
                type="button"
                onClick={onClearPrefill}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Limpar pré-preenchimento
              </button>
            )}
          </div>

          <p className="text-[11px] text-slate-500">
            Campos de empresa, terminal físico e instalação receptora permanecem vazios por padrão —
            preencha apenas quando houver comprovação documental explícita.
          </p>

          {feedback && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3 text-xs">
            <div>
              <label className="block font-medium text-slate-700 mb-1" htmlFor="dos-title">
                Título do Dossiê *
              </label>
              <input
                id="dos-title"
                required
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Importação de Óleo Diesel via URF Suape (2025)"
                className="w-full px-3 py-2 border border-slate-200 rounded-md focus:outline-none focus:border-sky-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block font-medium text-slate-700 mb-1" htmlFor="dos-dir">
                  Direção
                </label>
                <select
                  id="dos-dir"
                  value={direction}
                  onChange={(e) => setDirection(e.target.value as ComexFlowDirection)}
                  className="w-full px-2.5 py-2 border border-slate-200 rounded-md bg-white focus:outline-none focus:border-sky-600"
                >
                  <option value="import">Importação</option>
                  <option value="export">Exportação</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1" htmlFor="dos-family">
                  Família
                </label>
                <select
                  id="dos-family"
                  value={familyId}
                  onChange={(e) => {
                    const nextFam = e.target.value as EnergyFamilyId;
                    setFamilyId(nextFam);
                    const firstInFam = ALL_PRODUCT_IDS.find(
                      (pid) => ENERGY_PRODUCTS[pid].familyId === nextFam,
                    );
                    if (firstInFam) {
                      setProductId(firstInFam);
                      setNcm(ENERGY_PRODUCTS[firstInFam].formattedNcm);
                    }
                  }}
                  className="w-full px-2.5 py-2 border border-slate-200 rounded-md bg-white focus:outline-none focus:border-sky-600"
                >
                  {ENERGY_FAMILY_LIST.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1" htmlFor="dos-prod">
                  Produto
                </label>
                <select
                  id="dos-prod"
                  value={productId}
                  onChange={(e) => handleProductChange(e.target.value as EnergyProductId)}
                  className="w-full px-2.5 py-2 border border-slate-200 rounded-md bg-white focus:outline-none focus:border-sky-600"
                >
                  {ALL_PRODUCT_IDS.map((pid) => (
                    <option key={pid} value={pid}>
                      {ENERGY_PRODUCTS[pid].shortName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block font-medium text-slate-700 mb-1" htmlFor="dos-ncm">
                  NCM
                </label>
                <input
                  id="dos-ncm"
                  maxLength={40}
                  value={ncm}
                  onChange={(e) => setNcm(e.target.value)}
                  className="w-full px-2.5 py-2 border border-slate-200 rounded-md font-mono focus:outline-none focus:border-sky-600"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1" htmlFor="dos-period">
                  Período
                </label>
                <input
                  id="dos-period"
                  maxLength={40}
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  placeholder="2025-01 a 2025-12"
                  className="w-full px-2.5 py-2 border border-slate-200 rounded-md font-mono focus:outline-none focus:border-sky-600"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1" htmlFor="dos-country">
                  País Parceiro *
                </label>
                <input
                  id="dos-country"
                  required
                  maxLength={80}
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="Ex.: Estados Unidos"
                  className="w-full px-2.5 py-2 border border-slate-200 rounded-md focus:outline-none focus:border-sky-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block font-medium text-slate-700 mb-1" htmlFor="dos-importer">
                  Empresa Documentada (opcional)
                </label>
                <input
                  id="dos-importer"
                  maxLength={140}
                  value={importerName}
                  onChange={(e) => setImporterName(e.target.value)}
                  placeholder="Preencher apenas se comprovada (ex.: ANP)"
                  className="w-full px-2.5 py-2 border border-slate-200 rounded-md focus:outline-none focus:border-sky-600"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1" htmlFor="dos-modal">
                  Modal / Via Aduaneira
                </label>
                <input
                  id="dos-modal"
                  maxLength={60}
                  value={modal}
                  onChange={(e) => setModal(e.target.value)}
                  placeholder="Marítima / Conduto / Aérea"
                  className="w-full px-2.5 py-2 border border-slate-200 rounded-md focus:outline-none focus:border-sky-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block font-medium text-slate-700 mb-1" htmlFor="dos-urf">
                  URF de Despacho
                </label>
                <input
                  id="dos-urf"
                  maxLength={120}
                  value={urfName}
                  onChange={(e) => setUrfName(e.target.value)}
                  placeholder="Unidade Receita Federal"
                  className="w-full px-2.5 py-2 border border-slate-200 rounded-md focus:outline-none focus:border-sky-600"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1" htmlFor="dos-term">
                  Terminal Comprovado
                </label>
                <input
                  id="dos-term"
                  maxLength={80}
                  value={provenTerminal}
                  onChange={(e) => setProvenTerminal(e.target.value)}
                  placeholder="Opcional (se provado)"
                  className="w-full px-2.5 py-2 border border-slate-200 rounded-md focus:outline-none focus:border-sky-600"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1" htmlFor="dos-ref">
                  Instalação Receptora
                </label>
                <input
                  id="dos-ref"
                  maxLength={60}
                  value={targetRefinery}
                  onChange={(e) => setTargetRefinery(e.target.value)}
                  placeholder="Opcional (se provada)"
                  className="w-full px-2.5 py-2 border border-slate-200 rounded-md focus:outline-none focus:border-sky-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block font-medium text-slate-700 mb-1" htmlFor="dos-qty">
                  Quantidade
                </label>
                <input
                  id="dos-qty"
                  type="number"
                  min={0}
                  step="any"
                  placeholder={NOT_CONFIRMED_LABEL}
                  value={quantityValue}
                  onChange={(e) => setQuantityValue(e.target.value)}
                  className="w-full px-2.5 py-2 border border-slate-200 rounded-md font-mono tabular-nums focus:outline-none focus:border-sky-600"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1" htmlFor="dos-unit">
                  Unidade
                </label>
                <select
                  id="dos-unit"
                  value={quantityUnit}
                  onChange={(e) => setQuantityUnit(e.target.value as 't' | 'bbl' | 'm3' | 'Mm3')}
                  className="w-full px-2.5 py-2 border border-slate-200 rounded-md bg-white font-mono focus:outline-none focus:border-sky-600"
                >
                  <option value="t">t (toneladas)</option>
                  <option value="m3">m³</option>
                  <option value="bbl">bbl</option>
                  <option value="Mm3">Mm³</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1" htmlFor="dos-fob">
                  FOB Total (US$)
                </label>
                <input
                  id="dos-fob"
                  type="number"
                  min={0}
                  step="any"
                  placeholder={NOT_CONFIRMED_LABEL}
                  value={fobTotalUsd}
                  onChange={(e) => setFobTotalUsd(e.target.value)}
                  className="w-full px-2.5 py-2 border border-slate-200 rounded-md font-mono tabular-nums focus:outline-none focus:border-sky-600"
                />
              </div>
            </div>

            {/* Evidência independente em 3 eixos */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2">
              <div className="text-[11px] font-semibold text-slate-800">
                Classificação Independente de Evidência (3 Eixos)
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-600 mb-0.5" htmlFor="ev-com">
                    Comercial
                  </label>
                  <select
                    id="ev-com"
                    value={commercialEvidence}
                    onChange={(e) => setCommercialEvidence(e.target.value as AxisEvidenceStatus)}
                    className="w-full px-2 py-1.5 border border-slate-200 rounded bg-white text-[11px]"
                  >
                    <option value="confirmed">Confirmado</option>
                    <option value="correlated">Correlacionado</option>
                    <option value="hypothetical">Hipotético</option>
                    <option value="unavailable">Indisponível</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-600 mb-0.5" htmlFor="ev-log">
                    Logística
                  </label>
                  <select
                    id="ev-log"
                    value={logisticEvidence}
                    onChange={(e) => setLogisticEvidence(e.target.value as AxisEvidenceStatus)}
                    className="w-full px-2 py-1.5 border border-slate-200 rounded bg-white text-[11px]"
                  >
                    <option value="confirmed">Confirmado</option>
                    <option value="correlated">Correlacionado</option>
                    <option value="hypothetical">Hipotético</option>
                    <option value="unavailable">Indisponível</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-600 mb-0.5" htmlFor="ev-ind">
                    Industrial
                  </label>
                  <select
                    id="ev-ind"
                    value={industrialEvidence}
                    onChange={(e) => setIndustrialEvidence(e.target.value as AxisEvidenceStatus)}
                    className="w-full px-2 py-1.5 border border-slate-200 rounded bg-white text-[11px]"
                  >
                    <option value="confirmed">Confirmado</option>
                    <option value="correlated">Correlacionado</option>
                    <option value="hypothetical">Hipotético</option>
                    <option value="unavailable">Indisponível</option>
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1" htmlFor="dos-sources">
                Fontes Públicas Citadas
              </label>
              <input
                id="dos-sources"
                maxLength={240}
                value={sources}
                onChange={(e) => setSources(e.target.value)}
                placeholder="Ex.: Comex Stat/MDIC, ANP Desembaraços, ANTAQ"
                className="w-full px-2.5 py-2 border border-slate-200 rounded-md focus:outline-none focus:border-sky-600"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1" htmlFor="dos-notes">
                Notas Técnicas e Evidências Documentais
              </label>
              <textarea
                id="dos-notes"
                rows={4}
                maxLength={2800}
                value={freeNotes}
                onChange={(e) => setFreeNotes(e.target.value)}
                placeholder="Registre observações metodológicas, cruzamentos ANP/ANTAQ e lacunas identificadas..."
                className="w-full px-3 py-2 border border-slate-200 rounded-md focus:outline-none focus:border-sky-600"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'draft' | 'verified')}
                className="px-2.5 py-1.5 border border-slate-200 rounded-md bg-white text-slate-700"
              >
                <option value="draft">Status: Rascunho</option>
                <option value="verified">Status: Verificado</option>
              </select>

              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-xs font-medium bg-sky-800 text-white rounded-md hover:bg-sky-900 disabled:opacity-60 transition-colors"
              >
                {submitting ? 'Salvando...' : 'Salvar Dossiê na Nuvem'}
              </button>
            </div>
          </form>
        </section>

        {/* Lista de Dossiês + Exportação MD/JSON + Bases Salvas */}
        <div className="xl:col-span-7 space-y-6">
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Meus Dossiês Investigativos ({dossiers.length})
              </h2>
              {loadingCloud && <span className="text-xs text-slate-500">Sincronizando...</span>}
            </div>

            {dossiers.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                Nenhum dossiê salvo ainda. Clique em &ldquo;Dossiê&rdquo; em qualquer linha do
                Observatório ou preencha o formulário ao lado.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {dossiers.map((dos) => {
                  const decoded = decodeDossierNotes(dos.notes);
                  const meta = decoded.meta;
                  const prodSpec = meta?.productId ? ENERGY_PRODUCTS[meta.productId] : undefined;
                  const famSpec = meta?.familyId ? ENERGY_FAMILIES[meta.familyId] : undefined;

                  return (
                    <div key={dos.id} className="p-4 space-y-2.5 text-xs">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="font-semibold text-sm text-slate-900">{dos.title}</div>
                          <div className="text-slate-500 mt-0.5">
                            {dos.country}
                            {famSpec && prodSpec
                              ? ` · ${famSpec.shortName} (${prodSpec.shortName} · ${meta?.ncm || prodSpec.formattedNcm})`
                              : ` · ${dos.probableGrade}`}
                            {meta?.direction &&
                              ` · ${meta.direction === 'export' ? 'Exportação' : 'Importação'}`}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`font-medium ${
                              dos.status === 'verified'
                                ? 'text-emerald-800'
                                : dos.status === 'archived'
                                  ? 'text-slate-500'
                                  : 'text-amber-800'
                            }`}
                          >
                            {dos.status === 'verified'
                              ? 'Verificado'
                              : dos.status === 'archived'
                                ? 'Arquivado'
                                : 'Rascunho'}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleExportDossierMd(dos)}
                            className="inline-flex items-center gap-1 px-2 py-1 border border-slate-200 rounded hover:bg-slate-50 text-slate-700"
                            title="Exportar dossiê em Markdown (.md)"
                          >
                            <Download className="w-3 h-3" />
                            MD
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExportDossierJson(dos)}
                            className="inline-flex items-center gap-1 px-2 py-1 border border-slate-200 rounded hover:bg-slate-50 text-slate-700"
                            title="Exportar dossiê em JSON (.json)"
                          >
                            <Download className="w-3 h-3" />
                            JSON
                          </button>
                          {dos.status !== 'archived' && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  void onUpdateDossierStatus(
                                    dos.id,
                                    dos.status === 'verified' ? 'draft' : 'verified',
                                  )
                                }
                                className="px-2 py-1 border border-slate-200 rounded hover:bg-slate-50 text-slate-700"
                              >
                                {dos.status === 'verified' ? 'Reabrir' : 'Verificar'}
                              </button>
                              <button
                                type="button"
                                onClick={() => void onUpdateDossierStatus(dos.id, 'archived')}
                                className="p-1 border border-slate-200 rounded hover:bg-slate-50 text-slate-600"
                                title="Arquivar definitivamente"
                              >
                                <Archive className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => void onDeleteDossier(dos.id)}
                            className="p-1 border border-slate-200 rounded hover:bg-red-50 text-red-700"
                            title="Excluir dossiê"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono tabular-nums text-[11px] text-slate-600">
                        {meta ? (
                          <>
                            <span>
                              Qtd.:{' '}
                              {meta.quantityValue > 0
                                ? `${meta.quantityValue.toLocaleString('pt-BR')} ${meta.quantityUnit}`
                                : NOT_CONFIRMED_LABEL}
                            </span>
                            <span>
                              FOB:{' '}
                              {meta.fobTotalUsd > 0
                                ? `US$ ${meta.fobTotalUsd.toLocaleString('pt-BR')}`
                                : NOT_CONFIRMED_LABEL}
                            </span>
                            <span>Período: {meta.period || NOT_CONFIRMED_LABEL}</span>
                          </>
                        ) : (
                          <>
                            <span>
                              Vol.:{' '}
                              {dos.volumeBbl > 0
                                ? `${dos.volumeBbl.toLocaleString('pt-BR')} bbl`
                                : NOT_CONFIRMED_LABEL}
                            </span>
                            <span>
                              FOB:{' '}
                              {dos.avgFobPerBbl > 0
                                ? `US$ ${dos.avgFobPerBbl.toFixed(2)}/bbl`
                                : NOT_CONFIRMED_LABEL}
                            </span>
                          </>
                        )}
                        {dos.importerName && (
                          <span className="font-sans">Empresa: {dos.importerName}</span>
                        )}
                        {dos.urfName && <span className="font-sans">URF: {dos.urfName}</span>}
                        {meta?.provenTerminal && (
                          <span className="font-sans">Terminal: {meta.provenTerminal}</span>
                        )}
                        {dos.targetRefinery && (
                          <span className="font-sans">Instalação: {dos.targetRefinery}</span>
                        )}
                      </div>

                      {meta && (
                        <div className="text-[11px] text-slate-500">
                          Evidência — Comercial:{' '}
                          <strong className="text-slate-800">
                            {AXIS_LABELS[meta.commercialEvidence]}
                          </strong>{' '}
                          · Logística:{' '}
                          <strong className="text-slate-800">
                            {AXIS_LABELS[meta.logisticEvidence]}
                          </strong>{' '}
                          · Industrial:{' '}
                          <strong className="text-slate-800">
                            {AXIS_LABELS[meta.industrialEvidence]}
                          </strong>
                          {meta.sources && ` · Fontes: ${meta.sources}`}
                        </div>
                      )}

                      {decoded.freeNotes && (
                        <p className="text-slate-600 leading-relaxed whitespace-pre-wrap">
                          {decoded.freeNotes}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="p-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900 flex items-center gap-1.5">
                <Database className="w-4 h-4 text-slate-700" />
                Planilhas Públicas Salvas na Nuvem ({datasets.length})
              </h2>
            </div>

            {datasets.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                Nenhuma planilha salva ainda. Suba um arquivo CSV/XLSX da ANP ou Comex Stat na aba
                Fontes &amp; Upload.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {datasets.map((ds) => (
                  <div
                    key={ds.id}
                    className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-slate-900">{ds.title}</div>
                      <div className="text-slate-500 font-mono tabular-nums mt-0.5">
                        {ds.fileName} · {ds.rowCount} linhas · {ds.periodLabel}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onLoadDatasetIntoObservatory(ds)}
                        className="px-3 py-1.5 font-medium bg-sky-50 text-sky-900 border border-sky-200 rounded hover:bg-sky-100 transition-colors"
                      >
                        Carregar no Observatório
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteDataset(ds.id)}
                        className="p-1.5 border border-slate-200 rounded hover:bg-red-50 text-red-700"
                        title="Excluir base salva"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <p className="text-[11px] text-slate-500 px-1">{EDITORIAL_DISCLAIMER}</p>
        </div>
      </div>
    </div>
  );
};
