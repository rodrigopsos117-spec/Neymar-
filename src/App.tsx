import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Briefcase,
  Calendar,
  Dumbbell,
  FastForward,
  FileText,
  History,
  Home,
  Menu,
  Newspaper,
  Play,
  Trophy,
  User,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ActiveTab,
  CareerState,
  LiveMatchState,
  PlayerCreationInput,
  TrainingPlan,
} from './engine/types';
import {
  advanceToNextEventOrWeek,
  askAgentToScoutMarket,
  changeAgent,
  chooseLiveMatchAction,
  createNewCareer,
  finalizeLiveMatch,
  requestContractRenewal,
  resolvePendingDecision,
  respondToTransferOffer,
  startUserMatch,
  tickLiveMatchState,
  toggleTransferOrLoanListing,
  updateTrainingPlan,
} from './engine/careerEngine';
import {
  deleteCareerSave,
  getSaveSummary,
  importCareerJson,
  loadCareer,
  saveCareer,
} from './engine/storage';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { auth } from './engine/firebase';
import {
  CloudCareerMeta,
  deleteCloudCareer,
  getCloudCareerMeta,
  loadCareerFromCloud,
  saveCareerToCloud,
  signInWithGoogle,
  signOutCloud,
} from './engine/cloudSync';
import { getNextUserFixture } from './engine/worldEngine';
import { formatDatePt } from './engine/economy';
import { audio } from './engine/audio';
import { TitleScreen } from './components/TitleScreen';
import { ClubCrest } from './components/ClubCrest';
import { LiveMatchView } from './components/LiveMatchView';
import { DashboardView } from './components/views/DashboardView';
import { ProfileView } from './components/views/ProfileView';
import { SquadView } from './components/views/SquadView';
import { ScheduleView } from './components/views/ScheduleView';
import { StandingsView, StatsView } from './components/views/StatsStandingsView';
import { TrainingView } from './components/views/TrainingView';
import { MarketView } from './components/views/MarketView';
import { ContractsView } from './components/views/ContractsView';
import { NewsView } from './components/views/NewsView';
import { HistoryView } from './components/views/HistoryView';

const NAV_ITEMS: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'painel', label: 'Painel', icon: Home },
  { id: 'perfil', label: 'Perfil', icon: User },
  { id: 'plantel', label: 'Plantel', icon: Users },
  { id: 'calendario', label: 'Calendário', icon: Calendar },
  { id: 'estatisticas', label: 'Estatísticas', icon: BarChart3 },
  { id: 'treinos', label: 'Treinos', icon: Dumbbell },
  { id: 'mercado', label: 'Mercado', icon: Briefcase },
  { id: 'contratos', label: 'Contratos', icon: FileText },
  { id: 'noticias', label: 'Notícias', icon: Newspaper },
  { id: 'classificacoes', label: 'Classificações', icon: Trophy },
  { id: 'historico', label: 'Histórico', icon: History },
];

const TAB_TITLES: Record<ActiveTab, string> = {
  painel: 'Painel da Carreira',
  perfil: 'Perfil do Futebolista',
  plantel: 'Plantel e Hierarquia',
  calendario: 'Calendário e Resultados',
  estatisticas: 'Estatísticas',
  treinos: 'Treinos e Evolução',
  mercado: 'Mercado de Transferências',
  contratos: 'Contratos e Empresários',
  noticias: 'Imprensa e Atualidade',
  classificacoes: 'Classificações',
  historico: 'Histórico e Salvaguarda',
};

export default function App() {
  const [career, setCareer] = useState<CareerState | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('painel');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [saveSummary, setSaveSummary] = useState(() => getSaveSummary());
  const [authReady, setAuthReady] = useState(false);
  const [cloudUser, setCloudUser] = useState<FirebaseUser | null>(null);
  const [cloudMeta, setCloudMeta] = useState<CloudCareerMeta>({ exists: false });
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudStatus, setCloudStatus] = useState<string | null>(null);
  const [cloudAutoSync, setCloudAutoSync] = useState(false);

  useEffect(() => {
    setSaveSummary(getSaveSummary());
  }, [career?.lastSavedAt]);

  useEffect(() => {
    if (career) {
      audio.setMuted(career.muted);
    }
  }, [career?.muted]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setCloudUser(user);
      setAuthReady(true);
      if (user && user.emailVerified) {
        try {
          const meta = await getCloudCareerMeta(user.uid);
          setCloudMeta(meta);
        } catch (err) {
          setCloudStatus(err instanceof Error ? err.message : 'Erro ao consultar nuvem.');
        }
      } else {
        setCloudMeta({ exists: false });
      }
    });
    return unsub;
  }, []);

  const handleContinue = useCallback(() => {
    const loaded = loadCareer();
    if (loaded) {
      audio.click();
      setCareer(loaded);
      setActiveTab('painel');
    }
  }, []);

  const handleStartNew = useCallback((input: PlayerCreationInput) => {
    audio.click();
    const fresh = createNewCareer(input);
    setCareer(fresh);
    setActiveTab('painel');
  }, []);

  const handleAdvance = useCallback(() => {
    if (!career) return;
    audio.click();
    const res = advanceToNextEventOrWeek(career);
    setCareer(res.state);
    if (res.reachedMatch) {
      audio.keyMoment();
    }
    if (cloudAutoSync && cloudUser && authReady && cloudUser.emailVerified) {
      void saveCareerToCloud(cloudUser.uid, res.state)
        .then(() => {
          setCloudMeta({
            exists: true,
            playerName: res.state.player.name,
            seasonLabel: res.state.seasonLabel,
          });
        })
        .catch((err) => setCloudStatus(err instanceof Error ? err.message : 'Falha na sincronização automática.'));
    }
  }, [career, cloudAutoSync, cloudUser, authReady]);

  const handleStartMatch = useCallback(() => {
    if (!career) return;
    audio.click();
    setCareer(startUserMatch(career));
  }, [career]);

  const handleTickMatch = useCallback(() => {
    setCareer((prev) => {
      if (!prev || !prev.liveMatch) return prev;
      const res = tickLiveMatchState(prev);
      if (res.triggerSound === 'whistle_half') audio.whistle('double');
      else if (res.triggerSound === 'whistle_full') audio.whistle('full');
      else if (res.triggerSound === 'goal_us') audio.goal(true);
      else if (res.triggerSound === 'goal_them') audio.goal(false);
      else if (res.triggerSound === 'moment') audio.keyMoment();
      else if (res.triggerSound === 'card') audio.warning();
      return res.state;
    });
  }, []);

  const handleStartLivePlay = useCallback(() => {
    setCareer((prev) => {
      if (!prev || !prev.liveMatch) return prev;
      return {
        ...prev,
        liveMatch: { ...prev.liveMatch, phase: 'em_curso' },
      };
    });
  }, []);

  const handleChooseLiveAction = useCallback((choiceId: string) => {
    setCareer((prev) => {
      if (!prev || !prev.liveMatch) return prev;
      const res = chooseLiveMatchAction(prev, choiceId);
      if (res.triggerSound === 'goal_us') audio.goal(true);
      else if (res.triggerSound === 'goal_them') audio.goal(false);
      else if (res.triggerSound === 'card') audio.warning();
      return res.state;
    });
  }, []);

  const handleFinishMatch = useCallback(() => {
    setCareer((prev) => (prev ? finalizeLiveMatch(prev) : prev));
    setActiveTab('painel');
  }, []);

  const handleChangePosture = useCallback((posture: LiveMatchState['tacticalPosture']) => {
    setCareer((prev) =>
      prev && prev.liveMatch
        ? { ...prev, liveMatch: { ...prev.liveMatch, tacticalPosture: posture } }
        : prev
    );
  }, []);

  const handleChangeSpeed = useCallback((speed: 1 | 2 | 4) => {
    setCareer((prev) =>
      prev && prev.liveMatch ? { ...prev, liveMatch: { ...prev.liveMatch, speed } } : prev
    );
  }, []);

  const handleToggleMute = useCallback(() => {
    setCareer((prev) => {
      if (!prev) return prev;
      const next = { ...prev, muted: !prev.muted };
      saveCareer(next);
      return next;
    });
  }, []);

  const handleResolveDecision = useCallback((decisionId: string, optionId: string) => {
    audio.click();
    setCareer((prev) => (prev ? resolvePendingDecision(prev, decisionId, optionId) : prev));
  }, []);

  const handleUpdatePlan = useCallback((plan: TrainingPlan) => {
    audio.click();
    setCareer((prev) => (prev ? updateTrainingPlan(prev, plan) : prev));
  }, []);

  const handleRespondOffer = useCallback((offerId: string, accept: boolean) => {
    audio.click();
    setCareer((prev) => (prev ? respondToTransferOffer(prev, offerId, accept) : prev));
  }, []);

  const handleScoutMarket = useCallback(() => {
    if (!career) return { message: '' };
    audio.click();
    const res = askAgentToScoutMarket(career);
    setCareer(res.state);
    return { message: res.message };
  }, [career]);

  const handleToggleList = useCallback((kind: 'transfer' | 'loan') => {
    audio.click();
    setCareer((prev) => (prev ? toggleTransferOrLoanListing(prev, kind) : prev));
  }, []);

  const handleRequestRenewal = useCallback(() => {
    if (!career) return { message: '', accepted: false };
    audio.click();
    const res = requestContractRenewal(career);
    setCareer(res.state);
    return { message: res.message, accepted: res.accepted };
  }, [career]);

  const handleChangeAgent = useCallback((agentId: string) => {
    audio.click();
    setCareer((prev) => (prev ? changeAgent(prev, agentId) : prev));
  }, []);

  const handleManualSave = useCallback(() => {
    if (!career) return;
    audio.click();
    const res = saveCareer(career);
    setCareer({ ...career, lastSavedAt: res.savedAt });
  }, [career]);

  const handleImportJson = useCallback((raw: string) => {
    const res = importCareerJson(raw);
    if (res.ok && res.state) {
      saveCareer(res.state);
      setCareer(res.state);
      return { ok: true };
    }
    return { ok: false, error: res.error };
  }, []);

  const handleResetCareer = useCallback(() => {
    deleteCareerSave();
    setCareer(null);
    setSaveSummary({ exists: false });
  }, []);

  const handleSignInGoogle = useCallback(async () => {
    audio.click();
    setCloudBusy(true);
    setCloudStatus(null);
    try {
      const user = await signInWithGoogle();
      setCloudUser(user);
      const meta = await getCloudCareerMeta(user.uid);
      setCloudMeta(meta);
      setCloudStatus(
        meta.exists
          ? `Ligado! Cópia encontrada na nuvem: ${meta.playerName} (${meta.seasonLabel}).`
          : 'Sessão iniciada com Google. Clica em "Guardar na Nuvem" quando quiseres sincronizar.'
      );
    } catch (err) {
      setCloudStatus(err instanceof Error ? err.message : 'Não foi possível iniciar sessão com Google.');
    } finally {
      setCloudBusy(false);
    }
  }, []);

  const handleSignOutGoogle = useCallback(async () => {
    audio.click();
    try {
      await signOutCloud();
      setCloudUser(null);
      setCloudMeta({ exists: false });
      setCloudAutoSync(false);
      setCloudStatus('Sessão Google terminada.');
    } catch (err) {
      setCloudStatus(err instanceof Error ? err.message : 'Erro ao terminar sessão.');
    }
  }, []);

  const handleSaveCloud = useCallback(async () => {
    if (!career || !cloudUser) return;
    audio.click();
    setCloudBusy(true);
    setCloudStatus(null);
    try {
      await saveCareerToCloud(cloudUser.uid, career);
      const meta = await getCloudCareerMeta(cloudUser.uid);
      setCloudMeta(meta);
      setCloudStatus('Carreira guardada na nuvem (Firebase Firestore) com sucesso.');
    } catch (err) {
      setCloudStatus(err instanceof Error ? err.message : 'Erro ao guardar na nuvem.');
    } finally {
      setCloudBusy(false);
    }
  }, [career, cloudUser]);

  const handleLoadCloud = useCallback(async () => {
    if (!cloudUser) return;
    audio.click();
    setCloudBusy(true);
    setCloudStatus(null);
    try {
      const loaded = await loadCareerFromCloud(cloudUser.uid);
      if (loaded) {
        saveCareer(loaded);
        setCareer(loaded);
        setActiveTab('painel');
        setCloudStatus('Carreira restaurada da nuvem com sucesso.');
      } else {
        setCloudStatus('Nenhuma carreira guardada encontrada na nuvem.');
      }
    } catch (err) {
      setCloudStatus(err instanceof Error ? err.message : 'Erro ao carregar da nuvem.');
    } finally {
      setCloudBusy(false);
    }
  }, [cloudUser]);

  const handleDeleteCloud = useCallback(async () => {
    if (!cloudUser) return;
    audio.click();
    setCloudBusy(true);
    setCloudStatus(null);
    try {
      await deleteCloudCareer(cloudUser.uid);
      setCloudMeta({ exists: false });
      setCloudStatus('Cópia na nuvem eliminada. A cópia local permanece intacta.');
    } catch (err) {
      setCloudStatus(err instanceof Error ? err.message : 'Erro ao eliminar cópia na nuvem.');
    } finally {
      setCloudBusy(false);
    }
  }, [cloudUser]);

  const navigate = (tab: ActiveTab) => {
    audio.click();
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  // Title Screen
  if (!career) {
    return (
      <TitleScreen
        saveSummary={saveSummary}
        cloudUserEmail={cloudUser?.email ?? null}
        cloudMeta={cloudMeta}
        cloudBusy={cloudBusy}
        cloudMessage={cloudStatus}
        onContinue={handleContinue}
        onStartNew={handleStartNew}
        onSignInGoogle={handleSignInGoogle}
        onLoadCloud={handleLoadCloud}
      />
    );
  }

  const userClub = career.clubs.find((c) => c.id === career.player.clubId)!;
  const nextFixture = getNextUserFixture(career);
  const isMatchDay = nextFixture?.date === career.currentDate;
  const pendingDecisionsCount = career.pendingDecisions.length;
  const pendingOffersCount = career.offers.filter((o) => o.status === 'Pendente').length;

  return (
    <div className="min-h-screen bg-[#0b1117] text-[#f1f5f9] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-[240px] shrink-0 flex-col border-r border-white/10 bg-[#0d141c] sticky top-0 h-screen">
        <div className="px-5 py-5 border-b border-white/8">
          <button
            onClick={() => setCareer(null)}
            className="text-left group cursor-pointer"
            title="Voltar ao ecrã inicial"
          >
            <div className="font-display font-bold text-2xl tracking-wide text-slate-50 leading-none group-hover:text-emerald-400 transition-colors">
              REAL FOOTBALL
            </div>
            <div className="font-display font-semibold text-sm tracking-[0.22em] text-emerald-400 mt-0.5">
              CAREER
            </div>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const badge =
              item.id === 'painel' && pendingDecisionsCount > 0
                ? pendingDecisionsCount
                : item.id === 'mercado' && pendingOffersCount > 0
                  ? pendingOffersCount
                  : 0;
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-emerald-500/14 text-emerald-300'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-white/5'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {badge > 0 && (
                  <span className="font-mono text-[11px] font-semibold text-amber-400 tabular-nums">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Club Context */}
        <div className="p-4 border-t border-white/8 flex items-center gap-3">
          <ClubCrest club={userClub} size={32} />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-100 truncate">{userClub.name}</div>
            <div className="text-[11px] text-slate-400 truncate">
              {career.seasonLabel} · {career.transferWindow}
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-10 w-[260px] bg-[#0d141c] border-r border-white/10 flex flex-col h-full">
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <span className="font-display font-bold text-xl text-slate-50">
                Real Football Career
              </span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-100"
                aria-label="Fechar menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => navigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      active ? 'bg-emerald-500/14 text-emerald-300' : 'text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 border-b border-white/10 bg-[#0b1117]/95 backdrop-blur-sm px-4 md:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-md text-slate-300 hover:bg-white/5"
              aria-label="Abrir menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display font-bold text-2xl tracking-wide text-slate-50 truncate">
              {TAB_TITLES[activeTab]}
            </h1>
          </div>

          <div className="flex items-center gap-3 md:gap-5 shrink-0">
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400">
              <Activity className="w-3.5 h-3.5 text-slate-500" />
              <span className="font-mono tabular-nums text-slate-200">{formatDatePt(career.currentDate)}</span>
              <span aria-hidden="true">·</span>
              <span className={career.transferWindow !== 'Fechado' ? 'text-emerald-400' : 'text-slate-400'}>
                Mercado: {career.transferWindow}
              </span>
            </div>

            <button
              onClick={handleToggleMute}
              className="p-2 rounded-md border border-white/10 text-slate-300 hover:bg-white/5 cursor-pointer"
              aria-label={career.muted ? 'Ativar som' : 'Silenciar som'}
            >
              {career.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {isMatchDay ? (
              <button
                onClick={handleStartMatch}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-emerald-500 text-slate-950 font-semibold text-xs hover:bg-emerald-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Ir para Jogo
              </button>
            ) : (
              <button
                onClick={handleAdvance}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-emerald-500 text-slate-950 font-semibold text-xs hover:bg-emerald-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <FastForward className="w-3.5 h-3.5" />
                Avançar
              </button>
            )}
          </div>
        </header>

        {/* Active View Content */}
        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 md:px-8 py-6">
          {activeTab === 'painel' && (
            <DashboardView
              state={career}
              onAdvance={handleAdvance}
              onStartMatch={handleStartMatch}
              onResolveDecision={handleResolveDecision}
              onNavigate={navigate}
            />
          )}
          {activeTab === 'perfil' && <ProfileView state={career} />}
          {activeTab === 'plantel' && <SquadView state={career} />}
          {activeTab === 'calendario' && <ScheduleView state={career} />}
          {activeTab === 'estatisticas' && <StatsView state={career} />}
          {activeTab === 'treinos' && (
            <TrainingView state={career} onUpdatePlan={handleUpdatePlan} />
          )}
          {activeTab === 'mercado' && (
            <MarketView
              state={career}
              onRespondOffer={handleRespondOffer}
              onScoutMarket={handleScoutMarket}
              onToggleList={handleToggleList}
            />
          )}
          {activeTab === 'contratos' && (
            <ContractsView
              state={career}
              onRequestRenewal={handleRequestRenewal}
              onChangeAgent={handleChangeAgent}
            />
          )}
          {activeTab === 'noticias' && <NewsView state={career} />}
          {activeTab === 'classificacoes' && <StandingsView state={career} />}
          {activeTab === 'historico' && (
            <HistoryView
              state={career}
              cloudUserEmail={cloudUser?.email ?? null}
              cloudMeta={cloudMeta}
              cloudBusy={cloudBusy}
              cloudStatus={cloudStatus}
              cloudAutoSync={cloudAutoSync}
              onManualSave={handleManualSave}
              onImportJson={handleImportJson}
              onResetCareer={handleResetCareer}
              onSignInGoogle={handleSignInGoogle}
              onSignOutGoogle={handleSignOutGoogle}
              onSaveCloud={handleSaveCloud}
              onLoadCloud={handleLoadCloud}
              onDeleteCloud={handleDeleteCloud}
              onToggleCloudAutoSync={() => setCloudAutoSync((v) => !v)}
            />
          )}
        </main>
      </div>

      {/* Live Interactive Match Overlay */}
      {career.liveMatch && (
        <LiveMatchView
          state={career}
          onTick={handleTickMatch}
          onChooseAction={handleChooseLiveAction}
          onFinish={handleFinishMatch}
          onToggleMute={handleToggleMute}
          onChangePosture={handleChangePosture}
          onChangeSpeed={handleChangeSpeed}
          onStartPlay={handleStartLivePlay}
        />
      )}
    </div>
  );
}
