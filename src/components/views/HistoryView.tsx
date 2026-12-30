import React, { useRef, useState } from 'react';
import { Download, Upload, Save, CheckCircle2, AlertTriangle, RotateCcw, Wrench, Cloud, LogOut, Trash2 } from 'lucide-react';
import { CareerState, DiagnosticResult } from '../../engine/types';
import { formatDatePt } from '../../engine/economy';
import { exportCareerJson } from '../../engine/storage';
import { CloudCareerMeta } from '../../engine/cloudSync';
import { runSimulationDiagnostics } from '../../engine/diagnostics';

interface HistoryViewProps {
  state: CareerState;
  cloudUserEmail: string | null;
  cloudMeta: CloudCareerMeta;
  cloudBusy: boolean;
  cloudStatus: string | null;
  cloudAutoSync: boolean;
  onManualSave: () => void;
  onImportJson: (raw: string) => { ok: boolean; error?: string };
  onResetCareer: () => void;
  onSignInGoogle: () => void;
  onSignOutGoogle: () => void;
  onSaveCloud: () => void;
  onLoadCloud: () => void;
  onDeleteCloud: () => void;
  onToggleCloudAutoSync: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  state,
  cloudUserEmail,
  cloudMeta,
  cloudBusy,
  cloudStatus,
  cloudAutoSync,
  onManualSave,
  onImportJson,
  onResetCareer,
  onSignInGoogle,
  onSignOutGoogle,
  onSaveCloud,
  onLoadCloud,
  onDeleteCloud,
  onToggleCloudAutoSync,
}) => {
  const [diagResults, setDiagResults] = useState<DiagnosticResult[] | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    const json = exportCareerJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `real-football-career-${state.player.name.toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Cópia de segurança exportada em ficheiro JSON.');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = onImportJson(String(reader.result ?? ''));
      setStatusMsg(res.ok ? 'Carreira restaurada com sucesso a partir do ficheiro JSON.' : res.error ?? 'Erro ao importar.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleRunTests = () => {
    const results = runSimulationDiagnostics(state);
    setDiagResults(results);
  };

  const allSeasons = [state.player.seasonStats, ...state.player.careerHistory];

  return (
    <div className="space-y-6">
      {/* Career Season Table */}
      <div className="rounded-xl border border-white/10 bg-[#111821] overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
          <h2 className="font-display font-bold text-2xl text-slate-50">
            Histórico de Épocas
          </h2>
          <span className="text-xs text-slate-400 font-mono tabular-nums">
            {state.totalDaysSimulated} dias simulados
          </span>
        </div>
        <table className="w-full text-left border-collapse text-sm min-w-[680px]">
          <thead>
            <tr className="border-b border-white/8 text-xs text-slate-400">
              <th className="py-2.5 px-4">Época</th>
              <th className="py-2.5 px-3">Clube</th>
              <th className="py-2.5 px-3">Competição</th>
              <th className="py-2.5 px-3 text-right">Jogos</th>
              <th className="py-2.5 px-3 text-right">Min.</th>
              <th className="py-2.5 px-3 text-right">G / A</th>
              <th className="py-2.5 px-4 text-right">Nota</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/6">
            {allSeasons.map((s, idx) => (
              <tr key={`${s.season}-${s.clubId}-${idx}`} className={idx === 0 ? 'bg-emerald-500/8' : 'hover:bg-white/4'}>
                <td className="py-2.5 px-4 font-mono tabular-nums text-slate-200">{s.season}</td>
                <td className="py-2.5 px-3 font-medium text-slate-100">{s.clubName}</td>
                <td className="py-2.5 px-3 text-xs text-slate-400">{s.divisionName}</td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-300">{s.appearances}</td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-300">{s.minutes}&apos;</td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-200">{s.goals} / {s.assists}</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-400">
                  {s.ratedGames > 0 ? (s.ratingSum / s.ratedGames).toFixed(1) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Milestones & League Archives */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-xl border border-white/10 bg-[#111821] p-5">
          <h3 className="font-display font-bold text-xl text-slate-100 mb-3">
            Marcos da Carreira
          </h3>
          <div className="divide-y divide-white/6 text-xs max-h-72 overflow-y-auto">
            {state.player.milestones.map((m, i) => (
              <div key={i} className="py-2.5 flex gap-3">
                <span className="font-mono tabular-nums text-slate-500 shrink-0">{formatDatePt(m.date)}</span>
                <span className="text-slate-200">{m.text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl border border-white/10 bg-[#111821] p-5">
          <h3 className="font-display font-bold text-xl text-slate-100 mb-3">
            Arquivo de Campeões e Troféus
          </h3>
          {state.seasonArchives.length === 0 ? (
            <div className="text-sm text-slate-400 py-4">
              O arquivo histórico será preenchido assim que a época {state.seasonLabel} terminar.
            </div>
          ) : (
            <div className="divide-y divide-white/6 text-xs">
              {state.seasonArchives.map((a) => (
                <div key={a.season} className="py-3 space-y-1">
                  <div className="font-mono text-slate-200 font-semibold">{a.season} · 1ª Divisão: {a.primeiraChampion}</div>
                  <div className="text-slate-400">
                    2ª Divisão: {a.segundaChampion} · Melhor marcador: {a.topScorer.name} ({a.topScorer.goals} golos)
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Persistence & Backups */}
      <div className="rounded-xl border border-white/10 bg-[#111821] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-display font-bold text-xl text-slate-100">
              Salvaguarda da Carreira
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Guardado automaticamente no navegador (localStorage) · Última gravação: <span className="font-mono tabular-nums text-slate-300">{new Date(state.lastSavedAt).toLocaleString('pt-PT')}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                onManualSave();
                setStatusMsg('Carreira guardada manualmente.');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-medium hover:bg-emerald-500/25 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Guardar Agora
            </button>
            <button
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-white/15 text-slate-200 text-xs font-medium hover:bg-white/6 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar JSON
            </button>
            <button
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-white/15 text-slate-200 text-xs font-medium hover:bg-white/6 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Importar JSON
            </button>
            <input ref={fileRef} type="file" accept=".json,application/json" onChange={handleFileChange} className="hidden" />
            {!confirmReset ? (
              <button
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-rose-500/35 text-rose-300 text-xs font-medium hover:bg-rose-500/10 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Nova Carreira
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={onResetCareer}
                  className="px-3 py-2 rounded-md bg-rose-600 text-white text-xs font-semibold hover:bg-rose-500 cursor-pointer"
                >
                  Confirmar Reset
                </button>
                <button
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-2 rounded-md border border-white/15 text-xs text-slate-300 cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>

        {statusMsg && (
          <div className="text-xs text-emerald-300 pt-2 border-t border-white/8">{statusMsg}</div>
        )}

        {/* Firebase Cloud Sync Panel */}
        <div className="pt-4 border-t border-white/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <Cloud className="w-4 h-4 text-emerald-400" />
                Sincronização na Nuvem (Firebase Firestore)
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {cloudUserEmail ? (
                  <>
                    Sessão iniciada: <span className="text-slate-200">{cloudUserEmail}</span>
                    {cloudMeta.exists && (
                      <>
                        {' · '}Última cópia na nuvem: <span className="font-mono tabular-nums text-emerald-300">{cloudMeta.playerName} ({cloudMeta.seasonLabel})</span>
                      </>
                    )}
                  </>
                ) : (
                  'Inicia sessão com conta Google para guardar e recuperar a carreira entre dispositivos (plano gratuito).'
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!cloudUserEmail ? (
                <button
                  onClick={onSignInGoogle}
                  disabled={cloudBusy}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-emerald-500 text-slate-950 text-xs font-semibold hover:bg-emerald-400 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Cloud className="w-3.5 h-3.5" />
                  {cloudBusy ? 'A ligar...' : 'Entrar com Google'}
                </button>
              ) : (
                <>
                  <button
                    onClick={onSaveCloud}
                    disabled={cloudBusy}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-emerald-500 text-slate-950 text-xs font-semibold hover:bg-emerald-400 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {cloudBusy ? 'A sincronizar...' : 'Guardar na Nuvem'}
                  </button>
                  {cloudMeta.exists && (
                    <button
                      onClick={onLoadCloud}
                      disabled={cloudBusy}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-white/15 text-slate-200 text-xs font-medium hover:bg-white/6 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      Carregar da Nuvem
                    </button>
                  )}
                  <button
                    onClick={onToggleCloudAutoSync}
                    className={`px-3 py-2 rounded-md border text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                      cloudAutoSync
                        ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
                        : 'border-white/15 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Auto-sync: {cloudAutoSync ? 'Ativo' : 'Manual'}
                  </button>
                  {cloudMeta.exists && (
                    <button
                      onClick={onDeleteCloud}
                      disabled={cloudBusy}
                      className="p-2 rounded-md border border-rose-500/35 text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                      title="Apagar cópia na nuvem"
                      aria-label="Apagar cópia na nuvem"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    onClick={onSignOutGoogle}
                    className="p-2 rounded-md border border-white/15 text-slate-300 hover:bg-white/6 cursor-pointer"
                    title="Terminar sessão Google"
                    aria-label="Terminar sessão Google"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>

          {cloudStatus && (
            <div className="text-xs text-slate-300">{cloudStatus}</div>
          )}
        </div>
      </div>

      {/* Integrity Tests & Technical Integrations Registry (Explicitly requested by user §10 & §11) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-xl border border-white/10 bg-[#111821] p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-xl text-slate-100">
                Testes de Integridade do Motor
              </h3>
              <p className="text-xs text-slate-400">
                Executa verificações reais de matemática, limites e realismo estatístico.
              </p>
            </div>
            <button
              onClick={handleRunTests}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-white/15 text-slate-200 text-xs font-medium hover:bg-white/6 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Wrench className="w-3.5 h-3.5" />
              Executar Testes
            </button>
          </div>

          {diagResults ? (
            <div className="divide-y divide-white/8 text-xs">
              {diagResults.map((r) => (
                <div key={r.name} className="py-2.5 flex items-start gap-2.5">
                  {r.passed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-medium text-slate-100">{r.name}</div>
                    <div className="text-slate-400 mt-0.5">{r.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-slate-500">
              Clica em &ldquo;Executar Testes&rdquo; para validar a integridade da classificação, orçamentos e distribuição de golos em 100 jogos simulados.
            </div>
          )}
        </div>

        <div className="lg:col-span-6 rounded-xl border border-white/10 bg-[#111821] p-6 space-y-3 text-xs">
          <h3 className="font-display font-bold text-xl text-slate-100">
            Ferramentas, Dados e Integrações
          </h3>
          <div className="divide-y divide-white/8">
            <div className="py-2.5 flex justify-between gap-3">
              <div>
                <div className="font-medium text-slate-100">Motor de Simulação Autónomo (Local)</div>
                <div className="text-slate-400">PRNG determinístico, mercado IA, treinadores e eventos emergentes.</div>
              </div>
              <span className="text-emerald-400 font-medium shrink-0">Ativo</span>
            </div>
            <div className="py-2.5 flex justify-between gap-3">
              <div>
                <div className="font-medium text-slate-100">Persistência Local + Backup JSON</div>
                <div className="text-slate-400">Sem dependências externas nem custos. Dados salvos no dispositivo.</div>
              </div>
              <span className="text-emerald-400 font-medium shrink-0">Ativo</span>
            </div>
            <div className="py-2.5 flex justify-between gap-3">
              <div>
                <div className="font-medium text-slate-100">Licenciamento de Clubes e Emblemas</div>
                <div className="text-slate-400">Estrutura portuguesa realista com nomes e emblemas SVG originais.</div>
              </div>
              <span className="text-slate-300 shrink-0">Original</span>
            </div>
            <div className="py-2.5 flex justify-between gap-3">
              <div>
                <div className="font-medium text-slate-100">Nuvem / Sincronização (Firebase Firestore)</div>
                <div className="text-slate-400">Regras de segurança por utilizador (Google Auth verificado) + documentos divididos para poupar quota gratuita.</div>
              </div>
              <span className="text-emerald-400 font-medium shrink-0">Ativo</span>
            </div>
            <div className="py-2.5 flex justify-between gap-3">
              <div>
                <div className="font-medium text-slate-100">API Externa de Dados Reais (ex: Football-Data.org)</div>
                <div className="text-slate-400">Plano gratuito limitado (10 req/min) e restrições de licença. Requer chave e autorização.</div>
              </div>
              <span className="text-amber-400 shrink-0">Não ligado</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
