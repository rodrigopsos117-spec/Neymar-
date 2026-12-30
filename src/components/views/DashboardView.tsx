import React from 'react';
import { Calendar, ChevronRight, FastForward, Play, AlertCircle } from 'lucide-react';
import { ActiveTab, CareerState } from '../../engine/types';
import { ClubCrest, SafeImage } from '../ClubCrest';
import { formatCurrency, formatDatePt, getReputationLabel } from '../../engine/economy';
import { getNextUserFixture, getDivisionLabel } from '../../engine/worldEngine';

const PLAYER_AVATAR = '/src/assets/images/player_avatar_hero_1798632474346.jpg';

interface DashboardViewProps {
  state: CareerState;
  onAdvance: () => void;
  onStartMatch: () => void;
  onResolveDecision: (decisionId: string, optionId: string) => void;
  onNavigate: (tab: ActiveTab) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  onAdvance,
  onStartMatch,
  onResolveDecision,
  onNavigate,
}) => {
  const { player } = state;
  const userClub = state.clubs.find((c) => c.id === player.clubId)!;
  const nextFixture = getNextUserFixture(state);
  const isMatchDay = nextFixture?.date === state.currentDate;
  const homeClub = nextFixture ? state.clubs.find((c) => c.id === nextFixture.homeClubId) : undefined;
  const awayClub = nextFixture ? state.clubs.find((c) => c.id === nextFixture.awayClubId) : undefined;

  const divTable = state.standings[userClub.division];
  const clubRank = divTable.findIndex((r) => r.clubId === userClub.id) + 1;
  const clubRow = divTable.find((r) => r.clubId === userClub.id);

  const avgRating =
    player.seasonStats.ratedGames > 0
      ? (player.seasonStats.ratingSum / player.seasonStats.ratedGames).toFixed(1)
      : '—';

  const recentNews = state.news.slice(0, 5);
  const competitors = userClub.squad
    .filter((p) => p.position === player.position)
    .sort((a, b) => b.overall - a.overall)
    .slice(0, 2);

  return (
    <div className="space-y-6">
      {/* Top Focal Split: Next Fixture + Player Context */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Player Summary Strip */}
        <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#111821] p-6 flex flex-col justify-between">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-lg overflow-hidden border border-white/10 shrink-0 bg-[#0b1117]">
              <SafeImage
                src={PLAYER_AVATAR}
                alt={`Retrato de ${player.name}`}
                className="w-full h-full object-cover object-top"
                fallbackTitle={player.name.slice(0, 2)}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs text-slate-400">
                {player.position} · #{player.squadNumber} · {player.age} anos
              </div>
              <h2 className="font-display font-bold text-3xl text-slate-50 leading-tight truncate">
                {player.name}
              </h2>
              <div className="flex items-center gap-2 mt-1 text-xs text-slate-300">
                <ClubCrest club={userClub} size={18} />
                <span className="truncate">{userClub.name}</span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-400 font-medium">{player.currentRole}</span>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-xs text-slate-400">Geral</div>
              <div className="font-mono text-3xl font-semibold text-slate-50 tabular-nums leading-none mt-1">
                {player.overall}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-3 pt-5 mt-5 border-t border-white/8 text-xs">
            <div>
              <div className="text-slate-400">Condição</div>
              <div className={`font-mono text-base font-semibold tabular-nums mt-0.5 ${player.condition >= 75 ? 'text-emerald-400' : player.condition >= 55 ? 'text-amber-400' : 'text-rose-400'}`}>
                {Math.round(player.condition)}%
              </div>
            </div>
            <div>
              <div className="text-slate-400">Fadiga</div>
              <div className={`font-mono text-base font-semibold tabular-nums mt-0.5 ${player.fatigue >= 65 ? 'text-rose-400' : player.fatigue >= 40 ? 'text-amber-400' : 'text-slate-200'}`}>
                {Math.round(player.fatigue)}%
              </div>
            </div>
            <div>
              <div className="text-slate-400">Treinador</div>
              <div className={`font-mono text-base font-semibold tabular-nums mt-0.5 ${player.relationships.treinador >= 62 ? 'text-emerald-400' : player.relationships.treinador >= 45 ? 'text-amber-400' : 'text-rose-400'}`}>
                {Math.round(player.relationships.treinador)}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Confiança</div>
              <div className="font-mono text-base font-semibold text-slate-100 tabular-nums mt-0.5">
                {Math.round(player.confidence)}
              </div>
            </div>
          </div>

          {player.injury && (
            <div className="mt-4 pt-3 border-t border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>
                Lesionado: <strong>{player.injury.type}</strong> · {player.injury.daysRemaining} dias restantes
              </span>
            </div>
          )}
        </div>

        {/* Next Match Anchor */}
        <div className="lg:col-span-7 rounded-xl border border-white/10 bg-[#111821] p-6 flex flex-col justify-between">
          {nextFixture && homeClub && awayClub ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 mb-4">
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{nextFixture.competition}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">Jornada {nextFixture.round}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{formatDatePt(nextFixture.date)}</span>
                </div>
                <span className={isMatchDay ? 'text-emerald-400 font-semibold' : 'text-slate-400'}>
                  {isMatchDay ? 'Dia de jogo' : 'Próximo compromisso'}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4 py-4">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <ClubCrest club={homeClub} size={46} />
                  <div className="min-w-0">
                    <div className="font-display font-bold text-2xl md:text-3xl text-slate-50 truncate">
                      {homeClub.name}
                    </div>
                    <div className="text-xs text-slate-400 truncate">{homeClub.stadium}</div>
                  </div>
                </div>

                <div className="text-center px-3 shrink-0">
                  <div className="font-display font-bold text-2xl text-slate-500">VS</div>
                </div>

                <div className="flex items-center justify-end gap-3 min-w-0 flex-1 text-right">
                  <div className="min-w-0">
                    <div className="font-display font-bold text-2xl md:text-3xl text-slate-50 truncate">
                      {awayClub.name}
                    </div>
                    <div className="text-xs text-slate-400 truncate">{awayClub.city}</div>
                  </div>
                  <ClubCrest club={awayClub} size={46} />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/8">
                <div className="text-xs text-slate-400">
                  Sistema do treinador: <span className="text-slate-200">{userClub.manager.system}</span> · Clube em <span className="font-mono tabular-nums text-slate-200">{clubRank}º</span> ({clubRow?.points ?? 0} pts)
                </div>

                {isMatchDay ? (
                  <button
                    onClick={onStartMatch}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Ir para Jogo
                  </button>
                ) : (
                  <button
                    onClick={onAdvance}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <FastForward className="w-4 h-4" />
                    Avançar Tempo
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-start justify-center h-full py-6">
              <h3 className="font-display font-bold text-3xl text-slate-100 mb-2">
                Época {state.seasonLabel} Concluída
              </h3>
              <p className="text-sm text-slate-400 mb-5">
                Todos os jogos da temporada foram disputados. Avança para arquivar estatísticas, aplicar subidas/descidas e iniciar a pré-época seguinte.
              </p>
              <button
                onClick={onAdvance}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 cursor-pointer whitespace-nowrap shrink-0"
              >
                <FastForward className="w-4 h-4" />
                Iniciar Nova Época
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 4-Column Season Readout Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 border-y border-white/10 py-4">
        <div className="px-2">
          <div className="text-xs text-slate-400">Jogos · Minutos</div>
          <div className="font-mono text-2xl font-semibold text-slate-100 tabular-nums mt-1">
            {player.seasonStats.appearances} <span className="text-sm text-slate-500 font-normal">({player.seasonStats.minutes}&apos;)</span>
          </div>
        </div>
        <div className="px-2">
          <div className="text-xs text-slate-400">Golos · Assistências</div>
          <div className="font-mono text-2xl font-semibold text-slate-100 tabular-nums mt-1">
            {player.seasonStats.goals} <span className="text-sm text-slate-500 font-normal">/ {player.seasonStats.assists}</span>
          </div>
        </div>
        <div className="px-2">
          <div className="text-xs text-slate-400">Nota Média</div>
          <div className="font-mono text-2xl font-semibold text-emerald-400 tabular-nums mt-1">
            {avgRating}
          </div>
        </div>
        <div className="px-2">
          <div className="text-xs text-slate-400">Valor de Mercado · Reputação</div>
          <div className="font-mono text-2xl font-semibold text-slate-100 tabular-nums mt-1">
            {formatCurrency(player.marketValue, true)}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">{getReputationLabel(player.reputation)}</div>
        </div>
      </div>

      {/* Decisions + Competition + News */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Pending Decisions (NEVER skipped by the engine!) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-xl tracking-wide text-slate-100">
              Decisões Pendentes ({state.pendingDecisions.length})
            </h3>
            {state.pendingDecisions.length > 0 && (
              <span className="text-xs text-amber-400">Aguardam a tua escolha</span>
            )}
          </div>

          {state.pendingDecisions.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#111821] p-6 text-sm text-slate-400">
              Não existem situações urgentes pendentes. Avança no calendário ou ajusta o teu plano de treino semanal.
            </div>
          ) : (
            <div className="space-y-4">
              {state.pendingDecisions.map((dec) => (
                <div
                  key={dec.id}
                  className={`rounded-xl border p-5 bg-[#111821] ${
                    dec.urgent ? 'border-amber-500/40' : 'border-white/10'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 mb-1.5">
                    <span>
                      {dec.source} · <span className="font-mono tabular-nums">{formatDatePt(dec.date)}</span>
                    </span>
                    {dec.urgent && <span className="text-amber-400 font-medium">Prioritária</span>}
                  </div>
                  <h4 className="font-semibold text-base text-slate-100 mb-1.5">{dec.title}</h4>
                  <p className="text-sm text-slate-300 leading-relaxed mb-4">{dec.context}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {dec.options.map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => onResolveDecision(dec.id, opt.id)}
                        className="text-left p-3 rounded-lg border border-white/12 bg-[#0b1117] hover:border-emerald-400 hover:bg-emerald-500/8 transition-colors cursor-pointer"
                      >
                        <div className="text-xs font-semibold text-slate-100 leading-snug mb-1">
                          {opt.label}
                        </div>
                        <div className="text-[11px] text-slate-400 leading-relaxed">
                          {opt.description}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Competition + News */}
        <div className="lg:col-span-5 space-y-6">
          {/* Direct Internal Competition */}
          <div className="rounded-xl border border-white/10 bg-[#111821] p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-bold text-xl text-slate-100">
                Concorrência na Posição ({player.position})
              </h3>
              <button
                onClick={() => onNavigate('plantel')}
                className="text-xs text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-0.5 cursor-pointer"
              >
                Plantel <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="divide-y divide-white/8 text-sm">
              <div className="py-2.5 flex items-center justify-between">
                <div>
                  <div className="font-medium text-emerald-300">{player.name} (Tu)</div>
                  <div className="text-xs text-slate-400">{player.currentRole} · {player.age} anos</div>
                </div>
                <div className="font-mono font-semibold text-slate-100 tabular-nums">{player.overall}</div>
              </div>
              {competitors.map((comp) => (
                <div key={comp.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <div className="font-medium text-slate-200">{comp.name}</div>
                    <div className="text-xs text-slate-400">{comp.role} · {comp.age} anos</div>
                  </div>
                  <div className="font-mono font-semibold text-slate-300 tabular-nums">{comp.overall}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Latest World News */}
          <div className="rounded-xl border border-white/10 bg-[#111821] p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-bold text-xl text-slate-100">
                Atualidade · {getDivisionLabel(userClub.division)}
              </h3>
              <button
                onClick={() => onNavigate('noticias')}
                className="text-xs text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-0.5 cursor-pointer"
              >
                Todas <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="divide-y divide-white/8">
              {recentNews.map((n) => (
                <div key={n.id} className="py-3 first:pt-1 last:pb-1">
                  <div className="text-[11px] text-slate-400 mb-0.5">
                    {n.category} · <span className="font-mono tabular-nums">{formatDatePt(n.date)}</span>
                  </div>
                  <div className="text-sm font-medium text-slate-100 leading-snug">
                    {n.headline}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
