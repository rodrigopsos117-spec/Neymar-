import React, { useMemo, useState } from 'react';
import { CareerState, Fixture } from '../../engine/types';
import { formatDatePt } from '../../engine/economy';
import { ClubCrest } from '../ClubCrest';

export const ScheduleView: React.FC<{ state: CareerState }> = ({ state }) => {
  const userClub = state.clubs.find((c) => c.id === state.player.clubId)!;
  const [scope, setScope] = useState<'clube' | 'divisao'>('clube');
  const [status, setStatus] = useState<'todos' | 'futuros' | 'jogados'>('todos');
  const [selected, setSelected] = useState<Fixture | null>(null);

  const list = useMemo(() => {
    return state.fixtures.filter((f) => {
      if (scope === 'clube') {
        if (f.homeClubId !== userClub.id && f.awayClubId !== userClub.id) return false;
      } else {
        if (f.division !== userClub.division) return false;
      }
      if (status === 'futuros' && f.played) return false;
      if (status === 'jogados' && !f.played) return false;
      return true;
    });
  }, [state.fixtures, scope, status, userClub.id, userClub.division]);

  const getClub = (id: string) => state.clubs.find((c) => c.id === id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#111821] border border-white/10">
            <button
              onClick={() => setScope('clube')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                scope === 'clube' ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Jogos do {userClub.shortName}
            </button>
            <button
              onClick={() => setScope('divisao')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                scope === 'divisao' ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Toda a Divisão
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#111821] border border-white/10">
            {([['todos', 'Todos'], ['futuros', 'Próximos'], ['jogados', 'Resultados']] as const).map(([k, l]) => (
              <button
                key={k}
                onClick={() => setStatus(k)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                  status === k ? 'bg-white/10 text-slate-100' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
        <div className="text-xs text-slate-400 font-mono tabular-nums">{list.length} encontros</div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-xl border border-white/10 bg-[#111821] divide-y divide-white/6 max-h-[620px] overflow-y-auto">
          {list.map((f) => {
            const h = getClub(f.homeClubId);
            const a = getClub(f.awayClubId);
            const isUser = f.homeClubId === userClub.id || f.awayClubId === userClub.id;
            return (
              <button
                key={f.id}
                onClick={() => f.played && setSelected(f)}
                className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                  selected?.id === f.id
                    ? 'bg-emerald-500/12'
                    : isUser
                      ? 'bg-white/[0.02] hover:bg-white/6'
                      : 'hover:bg-white/4'
                } ${f.played ? 'cursor-pointer' : 'cursor-default'}`}
              >
                <div className="text-xs text-slate-400 font-mono tabular-nums w-28 shrink-0">
                  J{f.round} · {formatDatePt(f.date).slice(0, 6)}
                </div>

                <div className="flex items-center justify-end gap-2 flex-1 min-w-0">
                  <span className="text-sm text-slate-100 truncate font-medium">{h?.shortName}</span>
                  <ClubCrest club={h} size={22} />
                </div>

                <div className="w-16 text-center font-mono text-sm font-semibold tabular-nums shrink-0">
                  {f.played ? (
                    <span className="text-slate-50">{f.homeGoals} – {f.awayGoals}</span>
                  ) : (
                    <span className="text-slate-500 text-xs">vs</span>
                  )}
                </div>

                <div className="flex items-center justify-start gap-2 flex-1 min-w-0">
                  <ClubCrest club={a} size={22} />
                  <span className="text-sm text-slate-100 truncate font-medium">{a?.shortName}</span>
                </div>

                <div className="w-16 text-right font-mono text-xs tabular-nums shrink-0">
                  {f.userRating ? (
                    <span className={f.userRating >= 7 ? 'text-emerald-400' : f.userRating < 6 ? 'text-rose-400' : 'text-slate-300'}>
                      {f.userRating.toFixed(1)}
                    </span>
                  ) : f.played ? (
                    <span className="text-slate-500">Ver</span>
                  ) : (
                    <span className="text-slate-600">—</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-4 rounded-xl border border-white/10 bg-[#111821] p-5 h-fit">
          {selected ? (
            <div className="space-y-4">
              <div className="text-xs text-slate-400">
                {selected.competition} · Jornada {selected.round} · {formatDatePt(selected.date)}
              </div>
              <div className="flex items-center justify-between py-2 border-y border-white/8">
                <span className="font-display font-bold text-xl text-slate-100">{getClub(selected.homeClubId)?.shortName}</span>
                <span className="font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
                  {selected.homeGoals} – {selected.awayGoals}
                </span>
                <span className="font-display font-bold text-xl text-slate-100">{getClub(selected.awayClubId)?.shortName}</span>
              </div>

              {selected.stats && (
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between"><span className="font-mono">{selected.stats.possessionHome}%</span><span className="text-slate-400">Posse</span><span className="font-mono">{100 - selected.stats.possessionHome}%</span></div>
                  <div className="flex justify-between"><span className="font-mono">{selected.stats.shotsHome}</span><span className="text-slate-400">Remates</span><span className="font-mono">{selected.stats.shotsAway}</span></div>
                  <div className="flex justify-between"><span className="font-mono">{selected.stats.xgHome.toFixed(2)}</span><span className="text-slate-400">xG</span><span className="font-mono">{selected.stats.xgAway.toFixed(2)}</span></div>
                </div>
              )}

              <div className="pt-2 border-t border-white/8">
                <div className="text-xs font-medium text-slate-300 mb-2">Acontecimentos principais</div>
                <div className="space-y-1.5 text-xs max-h-60 overflow-y-auto">
                  {(selected.events ?? [])
                    .filter((e) => ['golo', 'amarelo', 'vermelho', 'lesao'].includes(e.type))
                    .map((ev, i) => (
                      <div key={i} className={`flex gap-2 ${ev.type === 'golo' ? 'text-emerald-300' : 'text-slate-400'}`}>
                        <span className="font-mono tabular-nums w-6 shrink-0">{ev.minute}&apos;</span>
                        <span>{ev.description}</span>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-sm text-slate-400 py-8 text-center">
              Seleciona qualquer jogo concluído para ver estatísticas detalhadas, xG e marcadores.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
