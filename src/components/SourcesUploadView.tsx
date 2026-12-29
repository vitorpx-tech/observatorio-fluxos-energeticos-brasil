import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  CloudUpload,
  ExternalLink,
  FileSpreadsheet,
  Info,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { EVIDENCE_LEVELS } from '../data/globalCorridors';
import {
  EDITORIAL_DISCLAIMER,
  ENERGY_FAMILIES,
  ENERGY_PRODUCTS,
  NCM_CATALOG_METADATA,
  NOT_CONFIRMED_LABEL,
  PROVENANCE_STAMP_META,
  VERSIONED_NCM_CATALOG,
} from '../data/ncmCatalog';
import { PUBLIC_DATA_SOURCES } from '../data/observatoryCatalog';
import { httpTradeDataClient } from '../lib/tradeDataClient';
import type { UploadParseResponse } from '../types/observatory';

interface SourcesUploadViewProps {
  isAuthenticated: boolean;
  onSignIn: () => Promise<void>;
  onApplyUploadToObservatory: (parsed: UploadParseResponse) => void;
  onSaveUploadToCloud: (parsed: UploadParseResponse, customTitle: string) => Promise<void>;
}

const SOURCE_LABELS: Record<UploadParseResponse['detectedSource'], string> = {
  anp_desembaracos: 'ANP — Relatório de Desembaraços de Importações / Comércio Exterior',
  comex_csv: 'Comex Stat — Série Histórica CSV (Petróleo, Gás e Combustíveis)',
  anp_refino: 'ANP / EPE — Produção Nacional / Processamento de Refino',
  anp_bunker: 'ANP — Recorte Analítico de Bunker / Combustíveis Marítimos (Não Aditivo)',
  antaq: 'ANTAQ — Estatístico Aquaviário (Movimentação Portuária)',
};

const SOURCE_HINT_OPTIONS: { value: string; label: string }[] = [
  { value: 'auto', label: 'Detecção automática de esquema' },
  { value: 'anp_desembaracos', label: 'ANP — Desembaraços de Importação (empresas nominais)' },
  { value: 'comex_csv', label: 'Comex Stat — CSV oficial (NCM 2709 / 2710 / 2711)' },
  { value: 'anp_refino', label: 'ANP / BEN-EPE — Produção Nacional (Oferta Aparente)' },
  { value: 'anp_bunker', label: 'ANP — Bunker / Combustíveis Marítimos (Recorte separado)' },
  { value: 'antaq', label: 'ANTAQ — Estatístico Aquaviário' },
];

export const SourcesUploadView: React.FC<SourcesUploadViewProps> = ({
  isAuthenticated,
  onSignIn,
  onApplyUploadToObservatory,
  onSaveUploadToCloud,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [sourceHint, setSourceHint] = useState<string>('auto');
  const [referencePeriodOverride, setReferencePeriodOverride] = useState<string>('');
  const [flowDirectionOverride, setFlowDirectionOverride] = useState<'auto' | 'import' | 'export'>(
    'auto',
  );
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [parsedResult, setParsedResult] = useState<UploadParseResponse | null>(null);
  const [datasetTitle, setDatasetTitle] = useState('');
  const [savingCloud, setSavingCloud] = useState(false);
  const [cloudNotice, setCloudNotice] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    setParseError(null);
    setCloudNotice(null);
    setUploading(true);
    try {
      const json = await httpTradeDataClient.parseUploadedSpreadsheet(file, sourceHint, {
        referencePeriod: referencePeriodOverride.trim() || undefined,
        flowDirection: flowDirectionOverride,
      });
      setParsedResult(json);
      setDatasetTitle(file.name.replace(/\.[^.]+$/, ''));
    } catch (err) {
      setParseError(
        err instanceof Error
          ? err.message
          : 'Não foi possível interpretar o arquivo enviado. Verifique cabeçalhos e colunas numéricas.',
      );
      setParsedResult(null);
    } finally {
      setUploading(false);
    }
  };

  const handleCloudSave = async () => {
    if (!parsedResult) return;
    if (!isAuthenticated) {
      await onSignIn();
      return;
    }
    setSavingCloud(true);
    setCloudNotice(null);
    try {
      await onSaveUploadToCloud(parsedResult, datasetTitle || parsedResult.fileName);
      setCloudNotice('Base normalizada salva com sucesso na sua conta privada do Firebase.');
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Erro ao salvar base na nuvem.');
    } finally {
      setSavingCloud(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Importador Real de Planilhas CSV / XLSX */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
        <div className="space-y-1.5">
          <div className="text-xs text-slate-500 font-mono">
            Parser Validado · Formatos .CSV, .XLSX e .XLS (até 10 MB · sem cache de conteúdo) · 3 Famílias Energéticas
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Fontes Públicas, Catálogo NCM Versionado &amp; Importação de Planilhas
          </h1>
          <p className="text-sm text-slate-600 max-w-4xl">
            Carregue bases públicas oficiais da <strong>ANP</strong> (Desembaraços com importadoras
            nominais, Produção/Refino para Oferta Aparente Simplificada ou Recorte de Bunker),
            arquivos CSV do <strong>Comex Stat</strong> ou séries do{' '}
            <strong>Estatístico Aquaviário da ANTAQ</strong> para Petróleo, Gás Natural e
            Combustíveis (Diesel, Gasolina, QAV, GLP e Óleo Combustível).
          </p>
        </div>

        {/* Aviso explícito de uso de dados públicos (sem dados confidenciais/PII) */}
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-md flex items-start gap-2.5 text-xs text-slate-700">
          <ShieldCheck className="w-4 h-4 text-sky-800 shrink-0 mt-0.5" />
          <div>
            <strong className="text-slate-900">Política de Dados Públicos e Privacidade:</strong>{' '}
            envie apenas planilhas públicas oficiais (ANP, Comex Stat, ANTAQ, EPE). Não faça upload
            de contratos privados, dados pessoais sensíveis (PII) ou documentos confidenciais.
            Planilhas de comércio da ANP/ANTAQ são reconciliadas sem soma dupla sobre o Comex Stat.
          </div>
        </div>

        {/* Seletor explícito de tipo de fonte + metadados opcionais (quando ausentes na planilha) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="space-y-1">
            <label htmlFor="upload-source-hint" className="block font-medium text-slate-700">
              Tipo de planilha oficial
            </label>
            <select
              id="upload-source-hint"
              value={sourceHint}
              onChange={(e) => setSourceHint(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-md bg-white text-slate-800 focus:outline-none focus:border-sky-600 w-full"
            >
              {SOURCE_HINT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="upload-period-override" className="block font-medium text-slate-700">
              Período de referência (opcional, se ausente)
            </label>
            <input
              id="upload-period-override"
              type="text"
              maxLength={24}
              value={referencePeriodOverride}
              onChange={(e) => setReferencePeriodOverride(e.target.value)}
              placeholder="Ex.: 2025 ou 2025-06 (vazio = detectar)"
              className="px-3 py-2 border border-slate-300 rounded-md bg-white text-slate-800 focus:outline-none focus:border-sky-600 w-full font-mono"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="upload-flow-override" className="block font-medium text-slate-700">
              Direção comercial (opcional, se ausente)
            </label>
            <select
              id="upload-flow-override"
              value={flowDirectionOverride}
              onChange={(e) =>
                setFlowDirectionOverride(e.target.value as 'auto' | 'import' | 'export')
              }
              className="px-3 py-2 border border-slate-300 rounded-md bg-white text-slate-800 focus:outline-none focus:border-sky-600 w-full"
            >
              <option value="auto">Detectar na planilha (indeterminada se ausente)</option>
              <option value="import">Declarar como Importação</option>
              <option value="export">Declarar como Exportação</option>
            </select>
          </div>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const dropped = e.dataTransfer.files?.[0];
            if (dropped) void handleFile(dropped);
          }}
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
            dragging
              ? 'border-sky-600 bg-sky-50/60'
              : 'border-slate-300 bg-slate-50/70 hover:border-slate-400'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            className="hidden"
            onChange={(e) => {
              const selected = e.target.files?.[0];
              if (selected) void handleFile(selected);
              e.target.value = '';
            }}
          />
          <FileSpreadsheet className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-800">
            {uploading
              ? 'Validando cabeçalhos e normalizando colunas da planilha...'
              : 'Arraste uma planilha oficial da ANP, Comex Stat, EPE ou ANTAQ aqui'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Validação de cabeçalhos, detecção de NCM/produto, massa líquida (kg/t), m³, valor FOB e
            separação automática de séries de produção (ANP/EPE) ou bunker não aditivo.
          </p>
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-md hover:bg-slate-800 disabled:opacity-60 transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            Selecionar arquivo (.csv / .xlsx)
          </button>
        </div>

        {parseError && (
          <div className="p-3.5 bg-red-50 border border-red-200 rounded-md flex items-start gap-2.5 text-xs text-red-900">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" />
            <span>{parseError}</span>
          </div>
        )}

        {cloudNotice && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-md flex items-start gap-2.5 text-xs text-emerald-900">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
            <span>{cloudNotice}</span>
          </div>
        )}

        {parsedResult && (
          <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-sky-900">
                  Esquema validado: {SOURCE_LABELS[parsedResult.detectedSource]}
                </div>
                <div className="text-sm font-semibold text-slate-900 mt-0.5">
                  {parsedResult.fileName} ·{' '}
                  {parsedResult.totalRowsParsed.toLocaleString('pt-BR')} registros válidos (
                  {parsedResult.periodLabel})
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onApplyUploadToObservatory(parsedResult)}
                  className="px-3.5 py-2 text-xs font-medium bg-sky-800 text-white rounded-md hover:bg-sky-900 transition-colors whitespace-nowrap shrink-0"
                >
                  Aplicar no Observatório
                </button>
              </div>
            </div>

            {/* Nota de reconciliação / separação */}
            <div className="p-2.5 bg-white border border-slate-200 rounded text-xs text-slate-700 flex items-start gap-2">
              <Info className="w-4 h-4 text-sky-800 shrink-0 mt-0.5" />
              <span>{parsedResult.reconciliationNote}</span>
            </div>

            {parsedResult.validationWarnings.length > 0 && (
              <div className="p-2.5 bg-amber-50 border border-amber-200 rounded text-xs text-amber-950 space-y-1">
                <div className="font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
                  <span>Avisos de validação ({parsedResult.validationWarnings.length})</span>
                </div>
                <ul className="list-disc pl-5 text-[11px] space-y-0.5">
                  {parsedResult.validationWarnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono tabular-nums text-xs">
              <div className="p-3 bg-white border border-slate-200 rounded">
                <div className="font-sans text-slate-500">Massa Líquida Normalizada</div>
                <div className="text-sm font-bold text-slate-900 mt-0.5">
                  {(parsedResult.totals.netKg / 1_000_000).toLocaleString('pt-BR', {
                    maximumFractionDigits: 2,
                  })}{' '}
                  kt
                  {parsedResult.totals.volumeBbl > 0 && (
                    <span className="text-xs font-normal text-slate-500">
                      {' '}
                      · {(parsedResult.totals.volumeBbl / 1_000_000).toFixed(2)} Mbbl (est.)
                    </span>
                  )}
                </div>
              </div>
              <div className="p-3 bg-white border border-slate-200 rounded">
                <div className="font-sans text-slate-500">Valor FOB Total</div>
                <div className="text-sm font-bold text-slate-900 mt-0.5">
                  {parsedResult.totals.fobUsd > 0
                    ? `US$ ${(parsedResult.totals.fobUsd / 1_000_000).toFixed(2)} M`
                    : 'Sem FOB (série física)'}
                </div>
              </div>
              <div className="p-3 bg-white border border-slate-200 rounded">
                <div className="font-sans text-slate-500">Valor Implícito Ponderado</div>
                <div className="text-sm font-bold text-sky-900 mt-0.5">
                  {parsedResult.totals.weightedFobPerTon && parsedResult.totals.weightedFobPerTon > 0
                    ? `US$ ${parsedResult.totals.weightedFobPerTon.toFixed(1)}/t`
                    : 'Não aplicável'}
                </div>
              </div>
            </div>

            {/* Pré-visualização de até 5 registros normalizados antes de aplicar */}
            <div className="bg-white border border-slate-200 rounded overflow-hidden">
              <div className="px-3 py-2 bg-slate-100/70 border-b border-slate-200 text-[11px] font-medium text-slate-700">
                Pré-visualização dos primeiros registros normalizados
              </div>
              <div className="overflow-x-auto">
                {parsedResult.detectedSource === 'anp_refino' && parsedResult.productionRows?.length ? (
                  <table className="w-full text-left text-[11px] border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-1.5 px-3">Período</th>
                        <th className="py-1.5 px-3">Produto</th>
                        <th className="py-1.5 px-3">Instalação / Região</th>
                        <th className="py-1.5 px-3 text-right">Produção (t)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {parsedResult.productionRows.slice(0, 5).map((pr) => (
                        <tr key={pr.id}>
                          <td className="py-1.5 px-3 font-mono">{pr.periodLabel}</td>
                          <td className="py-1.5 px-3 font-medium">
                            {ENERGY_PRODUCTS[pr.productId]?.name || pr.productLabel}
                          </td>
                          <td className="py-1.5 px-3">{pr.facilityOrRegion}</td>
                          <td className="py-1.5 px-3 text-right font-mono tabular-nums">
                            {pr.productionTons.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <table className="w-full text-left text-[11px] border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-1.5 px-3">Período</th>
                        <th className="py-1.5 px-3">Direção</th>
                        <th className="py-1.5 px-3">Produto</th>
                        <th className="py-1.5 px-3">País</th>
                        <th className="py-1.5 px-3">Empresa / URF</th>
                        <th className="py-1.5 px-3 text-right">Massa (t)</th>
                        <th className="py-1.5 px-3 text-right">FOB (US$)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(parsedResult.bunkerRows?.length ? parsedResult.bunkerRows : parsedResult.rows)
                        .slice(0, 5)
                        .map((row) => (
                          <tr key={row.id}>
                            <td className="py-1.5 px-3 font-mono">{row.periodLabel}</td>
                            <td className="py-1.5 px-3">
                              {row.flow === 'import'
                                ? 'Importação'
                                : row.flow === 'export'
                                  ? 'Exportação'
                                  : 'Indeterminada'}
                            </td>
                            <td className="py-1.5 px-3">
                              {row.productUnidentified
                                ? 'Não identificado'
                                : row.productId
                                  ? ENERGY_PRODUCTS[row.productId].shortName
                                  : 'Produto'}
                            </td>
                            <td className="py-1.5 px-3">{row.country}</td>
                            <td className="py-1.5 px-3">
                              {row.importerName || row.urf}
                            </td>
                            <td className="py-1.5 px-3 text-right font-mono tabular-nums">
                              {row.netKgMissing
                                ? NOT_CONFIRMED_LABEL
                                : (row.netKg / 1000).toLocaleString('pt-BR', {
                                    maximumFractionDigits: 1,
                                  })}
                            </td>
                            <td className="py-1.5 px-3 text-right font-mono tabular-nums">
                              {row.fobMissing || row.fobUsd <= 0
                                ? NOT_CONFIRMED_LABEL
                                : row.fobUsd.toLocaleString('pt-BR')}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end gap-3 pt-2 border-t border-slate-200">
              <div className="flex-1">
                <label
                  htmlFor="dataset-cloud-title"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Nome para salvar na nuvem (Firebase privado por usuário)
                </label>
                <input
                  id="dataset-cloud-title"
                  type="text"
                  maxLength={140}
                  value={datasetTitle}
                  onChange={(e) => setDatasetTitle(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-sky-600"
                />
              </div>
              <button
                type="button"
                disabled={savingCloud}
                onClick={() => void handleCloudSave()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-md hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                <CloudUpload className="w-3.5 h-3.5" />
                {!isAuthenticated
                  ? 'Entrar com Google e salvar'
                  : savingCloud
                    ? 'Salvando...'
                    : 'Salvar na nuvem'}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Catálogo Fiscal NCM Versionado e Auditado (Siscomex Classif) */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Catálogo Fiscal NCM Versionado ({VERSIONED_NCM_CATALOG.length} Códigos Validados ·{' '}
              {NCM_CATALOG_METADATA.version})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Validado em{' '}
              <span className="font-mono text-slate-700">{NCM_CATALOG_METADATA.validatedAt}</span>{' '}
              sobre {NCM_CATALOG_METADATA.legalAct} ({NCM_CATALOG_METADATA.sourceName}). Bunker não
              possui NCM exclusivo e opera exclusivamente em recorte ANP separado.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <span
              className={`px-1.5 py-0.5 text-[10px] font-mono font-semibold border rounded ${PROVENANCE_STAMP_META['FATO CONFIRMADO'].toneClass}`}
            >
              FATO CONFIRMADO
            </span>
            <a
              href={NCM_CATALOG_METADATA.classifPageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-800 hover:underline"
            >
              Classif Receita Federal
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href={NCM_CATALOG_METADATA.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-sky-800 hover:underline"
            >
              JSON Siscomex
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-medium">
                <th className="py-2.5 px-3">Família · Produto</th>
                <th className="py-2.5 px-3">NCM · Vigência</th>
                <th className="py-2.5 px-3">Descrição Oficial</th>
                <th className="py-2.5 px-3">Unid. Estat.</th>
                <th className="py-2.5 px-3">Inclusões, Exclusões &amp; Lacunas Metodológicas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {VERSIONED_NCM_CATALOG.map((entry) => {
                const fam = ENERGY_FAMILIES[entry.familyId];
                const prod = ENERGY_PRODUCTS[entry.productId];
                return (
                  <tr key={entry.ncm} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 align-top whitespace-nowrap">
                      <div className="font-medium text-slate-900">{prod.name}</div>
                      <div className="text-[11px]" style={{ color: fam.color }}>
                        {fam.name}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 align-top font-mono whitespace-nowrap">
                      <div className="font-semibold text-slate-900">{entry.formattedNcm}</div>
                      <div className="text-[10px] text-slate-500">
                        Série desde {entry.historicalStartYear} · vig. {entry.validFrom}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 align-top text-slate-700 max-w-xs">
                      {entry.officialDescription}
                    </td>
                    <td className="py-2.5 px-3 align-top font-mono text-slate-600">
                      {entry.statisticalUnit}
                    </td>
                    <td className="py-2.5 px-3 align-top text-[11px] text-slate-600 space-y-1 max-w-md">
                      <div>
                        <strong className="text-slate-800">Inclusão:</strong> {entry.inclusionRule}
                      </div>
                      <div>
                        <strong className="text-slate-800">Exclusão:</strong> {entry.exclusionRule}
                      </div>
                      {entry.methodologicalGap && (
                        <div className="text-amber-900 bg-amber-50/70 px-2 py-1 rounded border border-amber-200/80">
                          <strong>Lacuna:</strong> {entry.methodologicalGap}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Catálogo Completo das 14 Fontes Públicas Verificáveis */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Diretório das {PUBLIC_DATA_SOURCES.length} Fontes Públicas e Verificáveis
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Prioridade exclusiva para bases públicas auditáveis (MDIC, Receita Federal, ANP, ANTAQ,
            EPE, UN Comtrade, EIA, Eurostat, JODI, IMO, OECD/ITF e Zenodo), com referência, modo de
            integração e condição de reutilização.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-medium">
                <th className="py-2.5 px-3">Fonte Oficial</th>
                <th className="py-2.5 px-3">Dimensão</th>
                <th className="py-2.5 px-3">Evidência &amp; Ref.</th>
                <th className="py-2.5 px-3">Integração</th>
                <th className="py-2.5 px-3">Cobertura &amp; Condição de Reutilização</th>
                <th className="py-2.5 px-3 text-right">Portal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PUBLIC_DATA_SOURCES.map((src) => {
                const ev = EVIDENCE_LEVELS[src.evidenceLevel];
                const stampMeta =
                  PROVENANCE_STAMP_META[src.provenanceStamp || 'FATO CONFIRMADO'];
                return (
                  <tr key={src.id} className="hover:bg-slate-50">
                    <td className="py-3 px-3 font-medium text-slate-900 align-top">
                      {src.name}
                      <div className="text-[11px] text-slate-500 font-normal mt-0.5 max-w-xs">
                        {src.description}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-700 align-top whitespace-nowrap">
                      {src.dimension}
                    </td>
                    <td className="py-3 px-3 align-top whitespace-nowrap space-y-1">
                      <span
                        className={`inline-block px-1.5 py-0.5 text-[9px] font-mono font-semibold border rounded ${stampMeta.toneClass}`}
                      >
                        {stampMeta.label}
                      </span>
                      <div className="flex items-center gap-1.5 font-medium text-slate-800">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: ev.color }}
                        />
                        {ev.shortLabel}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        Corte: {src.referenceDate}
                      </div>
                    </td>
                    <td className="py-3 px-3 align-top whitespace-nowrap">
                      <span
                        className={`font-medium ${
                          src.integrationMode === 'API ao vivo no app'
                            ? 'text-emerald-800'
                            : src.integrationMode === 'Upload CSV/XLSX no app'
                              ? 'text-sky-800'
                              : 'text-slate-600'
                        }`}
                      >
                        {src.integrationMode}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-600 align-top max-w-sm space-y-1">
                      <div>{src.availability}</div>
                      {src.reuseCondition && (
                        <div className="text-[11px] text-slate-500">
                          <strong className="text-slate-700">Reuso:</strong> {src.reuseCondition}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right align-top whitespace-nowrap">
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sky-800 font-medium hover:underline"
                      >
                        Abrir
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-600">
          {EDITORIAL_DISCLAIMER}
        </div>
      </section>
    </div>
  );
};
