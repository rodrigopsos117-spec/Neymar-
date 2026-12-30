import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2, VolumeX, FastForward, ArrowRight } from 'lucide-react';
import { CareerState, LiveMatchState } from '../engine/types';
import { ClubCrest } from './ClubCrest';
import { audio } from '../engine/audio';

interface LiveMatchViewProps {
  state: CareerState;
  onTick: () => void;
  onChooseAction: (choiceId: string) => void;
  onFinish: () => void;
  onToggleMute: () => void;
  onChangePosture: (posture: LiveMatchState['tacticalPosture']) => void;
  onChangeSpeed: (speed: 1 | 2 | 4) => void;
  onStartPlay: () => void;
}

export const LiveMatchView: React.FC<LiveMatchViewProps> = ({
  state,
  onTick,
  onChooseAction,
  onFinish,
  onToggleMute,
  onChangePosture,
  onChangeSpeed,
  onStartPlay,
}) => {
  const live = state.liveMatch!;
  const home = state.clubs.find((c) => c.id === live.homeClubId)!;
  const away = state.clubs.find((c) => c.id === live.awayClubId)!;
  const [running, setRunning] = useState(false);
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (live.phase === 'decisao' || live.phase === 'intervalo' || live.phase === 'terminado' || live.phase === 'pre_jogo') {
      setRunning(false);
    }
  }, [live.phase]);

  useEffect(() => {
    if (!running || live.phase !== 'em_curso') return;
    const ms = live.speed === 4 ? 140 : live.speed === 2 ? 320 : 650;
    const timer = window.setInterval(() => {
      onTick();
    }, ms);
    return () => window.clearInterval(timer);
  }, [running, live.phase, live.speed, onTick]);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = 0;
    }
  }, [live.events.length]);

  const handleKickoff = () => {
    audio.whistle('short');
    onStartPlay();
    setRunning(true);
  };

  const handleResumeSecondHalf = () => {
    audio.whistle('short');
    onStartPlay();
    setRunning(true);
  };

  const handleChoice = (id: string) => {
    onChooseAction(id);
    setRunning(true);
  };

  const userWon =
    live.phase === 'terminado' &&
    ((live.isHome && live.homeGoals > live.awayGoals) || (!live.isHome && live.awayGoals > live.homeGoals));
  const userDraw = live.phase === 'terminado' && live.homeGoals === live.awayGoals;

  return (
    <div className="fixed inset-0 z-50 bg-[#080d12] flex flex-col overflow-y-auto">
      {/* Compact Scoreboard Header */}
      <div className="border-b border-white/10 bg-[#0d141c] px-4 md:px-8 py-3.5 sticky top-0 z-20">
        <div className="max-w-[1280px] mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span className="text-slate-200 font-medium">{live.competition}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">Jornada {live.round}</span>
            <span aria-hidden="true">·</span>
            <span className="hidden sm:inline">{home.stadium}</span>
          </div>

          <div className="flex items-center gap-4 md:gap-7">
            <div className="flex items-center gap-2.5">
              <span className="font-display font-bold text-lg md:text-2xl tracking-wide text-slate-100 hidden sm:inline">
                {home.name}
              </span>
              <span className="font-display font-bold text-lg text-slate-100 sm:hidden">
                {home.shortName}
              </span>
              <ClubCrest club={home} size={32} />
            </div>

            <div className="flex items-center gap-2.5 px-4 py-1.5 rounded-md bg-[#070c10] border border-white/10">
              <span className="font-display font-bold text-3xl text-slate-50 tabular-nums leading-none">
                {live.homeGoals}
              </span>
              <span className="text-slate-500 font-mono text-sm">–</span>
              <span className="font-display font-bold text-3xl text-slate-50 tabular-nums leading-none">
                {live.awayGoals}
              </span>
              <span className="ml-2 pl-2 border-l border-white/10 font-mono text-sm font-semibold text-emerald-400 tabular-nums min-w-[38px] text-center">
                {live.phase === 'terminado' ? 'FIM' : live.phase === 'intervalo' ? 'INT' : `${live.minute}'`}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <ClubCrest club={away} size={32} />
              <span className="font-display font-bold text-lg md:text-2xl tracking-wide text-slate-100 hidden sm:inline">
                {away.name}
              </span>
              <span className="font-display font-bold text-lg text-slate-100 sm:hidden">
                {away.shortName}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onToggleMute}
              className="p-2 rounded-md border border-white/10 text-slate-300 hover:bg-white/5 cursor-pointer"
              aria-label={state.muted ? 'Ativar som' : 'Silenciar som'}
            >
              {state.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Main Arena */}
      <div className="flex-1 max-w-[1280px] w-full mx-auto px-4 md:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Pitch + Controls + Key Decision */}
        <div className="lg:col-span-8 flex flex-col gap-5">
          {/* 2D Minimalist Tactical Pitch SVG */}
          <div className="relative rounded-xl border border-white/10 bg-[#0d1a14] overflow-hidden p-4">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
              <span>
                O teu estado: <strong className="text-slate-100">{live.userStatus}</strong>
                {live.userMinutesPlayed > 0 && (
                  <> · <span className="font-mono tabular-nums">{live.userMinutesPlayed} min</span></>
                )}
              </span>
              <span>
                Ímpeto: <span className="font-mono tabular-nums text-slate-200">{live.momentum > 4 ? home.shortName : live.momentum < -4 ? away.shortName : 'Equilibrado'}</span>
              </span>
            </div>

            <svg viewBox="0 0 600 260" className="w-full h-auto rounded-lg bg-[#0f3622] border border-emerald-400/20">
              {/* Pitch grass stripes */}
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
                <rect
                  key={i}
                  x={i * 60}
                  y={0}
                  width={30}
                  height={260}
                  fill="rgba(255,255,255,0.025)"
                />
              ))}
              {/* Markings */}
              <rect x="18" y="14" width="564" height="232" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="2" />
              <line x1="300" y1="14" x2="300" y2="246" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
              <circle cx="300" cy="130" r="38" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
              <circle cx="300" cy="130" r="3" fill="rgba(255,255,255,0.55)" />
              {/* Left Box */}
              <rect x="18" y="64" width="76" height="132" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
              <rect x="18" y="96" width="28" height="68" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" />
              {/* Right Box */}
              <rect x="506" y="64" width="76" height="132" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
              <rect x="554" y="96" width="28" height="68" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" />

              {/* Home / Away Formation subtle dots */}
              {[
                [48, 130], [115, 75], [115, 185], [160, 115], [160, 145], [225, 65], [225, 195], [260, 130],
              ].map(([cx, cy], idx) => {
                const shift = (live.ballZone - 50) * 1.4;
                const x = Math.max(30, Math.min(560, cx + shift));
                return (
                  <circle key={`h-${idx}`} cx={x} cy={cy} r="6" fill={home.primaryColor} stroke="#fff" strokeWidth="1.4" opacity="0.88" />
                );
              })}
              {[
                [552, 130], [485, 75], [485, 185], [440, 115], [440, 145], [375, 65], [375, 195], [340, 130],
              ].map(([cx, cy], idx) => {
                const shift = (live.ballZone - 50) * 1.4;
                const x = Math.max(40, Math.min(570, cx + shift));
                return (
                  <circle key={`a-${idx}`} cx={x} cy={cy} r="6" fill={away.primaryColor} stroke="#fff" strokeWidth="1.4" opacity="0.88" />
                );
              })}

              {/* Highlight active ball zone glow */}
              <circle
                cx={24 + (live.ballZone / 100) * 552}
                cy={130 + Math.sin(live.minute * 1.1) * 48}
                r="16"
                fill="rgba(16,185,129,0.22)"
              />
              {/* Ball */}
              <circle
                cx={24 + (live.ballZone / 100) * 552}
                cy={130 + Math.sin(live.minute * 1.1) * 48}
                r="5.5"
                fill="#FFFFFF"
                stroke="#0B1117"
                strokeWidth="1.5"
                style={{ transition: 'cx 260ms ease-out, cy 260ms ease-out' }}
              />
            </svg>

            {/* Feedback line */}
            {live.lastActionFeedback && (
              <div className="mt-3 text-sm text-emerald-200 bg-emerald-500/10 border border-emerald-500/25 rounded-md px-3.5 py-2">
                {live.lastActionFeedback}
              </div>
            )}
          </div>

          {/* Interactive Match Controls / Phase Panels */}
          {live.phase === 'pre_jogo' && (
            <div className="rounded-xl border border-white/10 bg-[#111821] p-6">
              <h3 className="font-display font-bold text-2xl text-slate-100 mb-2">
                Preparação Pré-Jogo
              </h3>
              <p className="text-sm text-slate-300 mb-5 leading-relaxed">
                {live.events[0]?.description}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">Postura individual:</span>
                  {(['Defensiva', 'Equilibrada', 'Ofensiva'] as const).map((p) => (
                    <button
                      key={p}
                      onClick={() => onChangePosture(p)}
                      className={`px-3 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        live.tacticalPosture === p
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-[#0b1117] text-slate-400 border border-white/10 hover:text-slate-200'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                <button
                  onClick={handleKickoff}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-md bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Iniciar Partida
                </button>
              </div>
            </div>
          )}

          {live.phase === 'decisao' && live.pendingMoment && (
            <div className="rounded-xl border border-amber-500/45 bg-[#151a1e] p-6">
              <div className="flex items-center justify-between gap-3 mb-2">
                <span className="text-xs font-mono font-semibold text-amber-400 tabular-nums">
                  Minuto {live.pendingMoment.minute}&apos; · Decisão em campo
                </span>
                <span className="text-xs text-slate-400">
                  Energia: <strong className="font-mono tabular-nums text-slate-200">{Math.round(live.userEnergy)}%</strong>
                </span>
              </div>
              <h3 className="font-display font-bold text-2xl text-slate-50 mb-1.5">
                {live.pendingMoment.title}
              </h3>
              <p className="text-sm text-slate-300 mb-5 leading-relaxed">
                {live.pendingMoment.description}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {live.pendingMoment.choices.map((ch) => (
                  <button
                    key={ch.id}
                    onClick={() => handleChoice(ch.id)}
                    className="text-left p-4 rounded-lg border border-white/12 bg-[#0d141c] hover:border-emerald-400 hover:bg-emerald-500/8 transition-colors cursor-pointer flex flex-col justify-between gap-2"
                  >
                    <div className="font-semibold text-sm text-slate-100 leading-snug">
                      {ch.label}
                    </div>
                    <div className="text-xs text-slate-400 space-y-1">
                      <div>{ch.attributeHint}</div>
                      <div className="flex items-center gap-2 font-mono tabular-nums">
                        <span className={ch.riskLabel === 'Alto' ? 'text-rose-400' : ch.riskLabel === 'Médio' ? 'text-amber-400' : 'text-emerald-400'}>
                          Risco {ch.riskLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>-{ch.energyCost} energ.</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {live.phase === 'intervalo' && (
            <div className="rounded-xl border border-white/12 bg-[#111821] p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-display font-bold text-2xl text-slate-100">
                  Intervalo · {home.shortName} {live.homeGoals}–{live.awayGoals} {away.shortName}
                </h3>
                <p className="text-sm text-slate-400 mt-1">
                  Avaliação provisória: <span className="font-mono tabular-nums text-slate-100">{live.userRating.toFixed(1)}</span> · Energia: <span className="font-mono tabular-nums text-slate-100">{Math.round(live.userEnergy)}%</span>
                </p>
              </div>
              <button
                onClick={handleResumeSecondHalf}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-md bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 fill-current" />
                Iniciar 2ª Parte
              </button>
            </div>
          )}

          {live.phase === 'terminado' && (
            <div className="rounded-xl border border-white/12 bg-[#111821] p-6">
              <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                <div>
                  <span className={`text-xs font-semibold ${userWon ? 'text-emerald-400' : userDraw ? 'text-amber-400' : 'text-rose-400'}`}>
                    {userWon ? 'Vitória' : userDraw ? 'Empate' : 'Derrota'} · Apito Final
                  </span>
                  <h3 className="font-display font-bold text-3xl text-slate-50 mt-0.5">
                    {live.mediaHeadline ?? 'Relatório Final da Partida'}
                  </h3>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-400">Nota individual</div>
                  <div className="font-mono text-3xl font-semibold text-emerald-400 tabular-nums">
                    {live.userMinutesPlayed > 0 ? live.userRating.toFixed(1) : '—'}
                  </div>
                </div>
              </div>
              <p className="text-sm text-slate-300 mb-5 pb-5 border-b border-white/10">
                <strong className="text-slate-100">Avaliação do treinador:</strong> {live.managerNote}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6 text-sm">
                <div>
                  <div className="text-xs text-slate-400">Minutos</div>
                  <div className="font-mono text-lg font-semibold tabular-nums">{live.userMinutesPlayed}&apos;</div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Golos / Assist.</div>
                  <div className="font-mono text-lg font-semibold tabular-nums">{live.userGoals} / {live.userAssists}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Passes certos</div>
                  <div className="font-mono text-lg font-semibold tabular-nums">
                    {live.userPassesAttempted > 0 ? `${Math.round((live.userPassesCompleted / live.userPassesAttempted) * 100)}%` : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Energia final</div>
                  <div className="font-mono text-lg font-semibold tabular-nums">{Math.round(live.userEnergy)}%</div>
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  onClick={onFinish}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-md bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 cursor-pointer whitespace-nowrap shrink-0"
                >
                  Regressar ao Painel da Carreira
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {live.phase === 'em_curso' && (
            <div className="rounded-xl border border-white/10 bg-[#111821] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setRunning((r) => !r)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-white/10 hover:bg-white/15 text-sm font-medium text-slate-100 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                  {running ? 'Pausar' : 'Continuar'}
                </button>
                <div className="flex items-center gap-1 bg-[#090f15] p-1 rounded-md border border-white/10">
                  {([1, 2, 4] as const).map((sp) => (
                    <button
                      key={sp}
                      onClick={() => onChangeSpeed(sp)}
                      className={`px-2.5 py-1 rounded text-xs font-mono cursor-pointer ${
                        live.speed === sp ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {sp}x
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => onTick()}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-md border border-white/10 text-xs text-slate-300 hover:bg-white/5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  +1 min
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400 hidden sm:inline">Postura:</span>
                {(['Defensiva', 'Equilibrada', 'Ofensiva'] as const).map((p) => (
                  <button
                    key={p}
                    onClick={() => onChangePosture(p)}
                    className={`px-2.5 py-1.5 rounded text-xs cursor-pointer whitespace-nowrap shrink-0 ${
                      live.tacticalPosture === p
                        ? 'bg-emerald-500/18 text-emerald-300 border border-emerald-500/35'
                        : 'text-slate-400 border border-white/10 hover:text-slate-200'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Stats + Live Commentary */}
        <div className="lg:col-span-4 flex flex-col gap-5">
          {/* Individual Readout */}
          <div className="rounded-xl border border-white/10 bg-[#111821] p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-xs text-slate-400">{state.player.position} · #{state.player.squadNumber}</div>
                <div className="font-semibold text-base text-slate-100">{state.player.name}</div>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-400">Nota</div>
                <div className="font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
                  {live.userMinutesPlayed > 0 ? live.userRating.toFixed(1) : '—'}
                </div>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">Energia física</span>
                  <span className="font-mono tabular-nums text-slate-200">{Math.round(live.userEnergy)}%</span>
                </div>
                <div className="h-2 rounded-full bg-white/8 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 ${live.userEnergy >= 60 ? 'bg-emerald-500' : live.userEnergy >= 40 ? 'bg-amber-500' : 'bg-rose-500'}`}
                    style={{ width: `${live.userEnergy}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-y-2 pt-2 border-t border-white/8 text-xs">
                <div className="text-slate-400">Remates: <span className="font-mono text-slate-100 tabular-nums">{live.userShots}</span></div>
                <div className="text-slate-400">xG ind.: <span className="font-mono text-slate-100 tabular-nums">{live.userXg.toFixed(2)}</span></div>
                <div className="text-slate-400">Passes: <span className="font-mono text-slate-100 tabular-nums">{live.userPassesCompleted}/{live.userPassesAttempted}</span></div>
                <div className="text-slate-400">Desarmes: <span className="font-mono text-slate-100 tabular-nums">{live.userTacklesWon}/{live.userTacklesAttempted}</span></div>
              </div>
            </div>
          </div>

          {/* Match Stats */}
          <div className="rounded-xl border border-white/10 bg-[#111821] p-5">
            <h4 className="text-xs font-semibold text-slate-300 mb-3">Estatísticas do Encontro</h4>
            <div className="space-y-2.5 text-xs">
              {[
                { label: 'Posse (%)', h: live.stats.possessionHome, a: 100 - live.stats.possessionHome },
                { label: 'Remates', h: live.stats.shotsHome, a: live.stats.shotsAway },
                { label: 'À baliza', h: live.stats.onTargetHome, a: live.stats.onTargetAway },
                { label: 'xG', h: live.stats.xgHome.toFixed(2), a: live.stats.xgAway.toFixed(2) },
                { label: 'Faltas', h: live.stats.foulsHome, a: live.stats.foulsAway },
                { label: 'Amarelos', h: live.stats.yellowHome, a: live.stats.yellowAway },
              ].map((row) => (
                <div key={row.label} className="grid grid-cols-3 items-center py-1 border-b border-white/5 last:border-0">
                  <span className="font-mono tabular-nums text-slate-100 text-left">{row.h}</span>
                  <span className="text-slate-400 text-center">{row.label}</span>
                  <span className="font-mono tabular-nums text-slate-100 text-right">{row.a}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Commentary Feed */}
          <div className="rounded-xl border border-white/10 bg-[#111821] p-5 flex-1 flex flex-col min-h-[220px] max-h-[300px]">
            <h4 className="text-xs font-semibold text-slate-300 mb-3">Relato em Direto</h4>
            <div ref={feedRef} className="overflow-y-auto space-y-2.5 pr-1 text-xs">
              {[...live.events].reverse().map((ev, i) => (
                <div
                  key={`${ev.minute}-${i}`}
                  className={`flex gap-2.5 pb-2 border-b border-white/5 last:border-0 ${
                    ev.type === 'golo'
                      ? 'text-emerald-300 font-medium'
                      : ev.type === 'vermelho' || ev.type === 'lesao'
                        ? 'text-rose-300'
                        : ev.type === 'amarelo'
                          ? 'text-amber-300'
                          : ev.isUserInvolved
                            ? 'text-slate-100'
                            : 'text-slate-400'
                  }`}
                >
                  <span className="font-mono tabular-nums text-slate-500 w-7 shrink-0">{ev.minute}&apos;</span>
                  <span className="leading-relaxed">{ev.description}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
