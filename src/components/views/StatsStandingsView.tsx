import React, { useMemo, useState } from 'react';
import { CareerState, DivisionId } from '../../engine/types';
import { sortStandings } from '../../engine/data';
import { ClubCrest } from '../ClubCrest';

export const StandingsView: React.FC<{ state: CareerState }> = ({ state }) => {
  const userClub = state.clubs.find((c) => c.id === state.player.clubId)!;
  const [division, setDivision] = useState<DivisionId>(userClub.division);
  const rows = useMemo(() => sortStandings(state.standings[division]), [state.standings, division]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#111821] border border-white/10">
          <button
            onClick={() => setDivision('primeira')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
              division === 'primeira' ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Primeira Divisão
          </button>
          <button
            onClick={() => setDivision('segunda')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
              division === 'segunda' ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Segunda Divisão
          </button>
        </div>

        <div className="text-xs text-slate-400">
          {division === 'primeira'
            ? '1º–3º Competições Europeias · Últimos 2 despromovidos'
            : '1º–2º Promoção direta à Primeira Divisão'}
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#111821] overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[700px]">
          <thead>
            <tr className="border-b border-white/10 text-xs text-slate-400">
              <th className="py-3 px-4 w-12">Pos.</th>
              <th className="py-3 px-3">Clube</th>
              <th className="py-3 px-2.5 text-right">J</th>
              <th className="py-3 px-2.5 text-right">V</th>
              <th className="py-3 px-2.5 text-right">E</th>
              <th className="py-3 px-2.5 text-right">D</th>
              <th className="py-3 px-2.5 text-right">GM</th>
              <th className="py-3 px-2.5 text-right">GS</th>
              <th className="py-3 px-2.5 text-right">DG</th>
              <th className="py-3 px-3 text-right">Pts</th>
              <th className="py-3 px-4 text-right">Forma</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/6 text-sm">
            {rows.map((r, idx) => {
              const club = state.clubs.find((c) => c.id === r.clubId)!;
              const isUserClub = club.id === userClub.id;
              const isTop = division === 'primeira' ? idx < 3 : idx < 2;
              const isDrop = division === 'primeira' && idx >= rows.length - 2;
              return (
                <tr
                  key={r.clubId}
                  className={isUserClub ? 'bg-emerald-500/12' : 'hover:bg-white/4'}
                >
                  <td className={`py-2.5 px-4 font-mono tabular-nums font-semibold ${isTop ? 'text-emerald-400' : isDrop ? 'text-rose-400' : 'text-slate-300'}`}>
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-2.5">
                      <ClubCrest club={club} size={22} />
                      <span className={`font-medium ${isUserClub ? 'text-emerald-200' : 'text-slate-100'}`}>
                        {club.name}
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-300">{r.played}</td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-300">{r.won}</td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-300">{r.drawn}</td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-300">{r.lost}</td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-300">{r.gf}</td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-300">{r.ga}</td>
                  <td className={`py-2.5 px-2.5 text-right font-mono tabular-nums ${r.gd > 0 ? 'text-emerald-400' : r.gd < 0 ? 'text-rose-400' : 'text-slate-400'}`}>
                    {r.gd > 0 ? `+${r.gd}` : r.gd}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-50">
                    {r.points}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono text-xs tracking-wider">
                    {r.form.length === 0 ? (
                      <span className="text-slate-500">—</span>
                    ) : (
                      r.form.map((res, i) => (
                        <span
                          key={i}
                          className={`ml-1 font-semibold ${
                            res === 'V' ? 'text-emerald-400' : res === 'E' ? 'text-amber-400' : 'text-rose-400'
                          }`}
                        >
                          {res}
                        </span>
                      ))
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const StatsView: React.FC<{ state: CareerState }> = ({ state }) => {
  const s = state.player.seasonStats;
  const userClub = state.clubs.find((c) => c.id === state.player.clubId)!;

  const topScorers = useMemo(() => {
    const all = state.clubs
      .filter((c) => c.division === userClub.division)
      .flatMap((c) =>
        c.squad.map((p) => ({
          name: p.name,
          club: c.shortName,
          goals: p.goals,
          assists: p.assists,
          apps: p.appearances,
          avg: p.appearances > 0 ? (p.ratingSum / p.appearances).toFixed(1) : '—',
          isUser: false,
        }))
      );
    all.push({
      name: `${state.player.name} (Tu)`,
      club: userClub.shortName,
      goals: s.goals,
      assists: s.assists,
      apps: s.appearances,
      avg: s.ratedGames > 0 ? (s.ratingSum / s.ratedGames).toFixed(1) : '—',
      isUser: true,
    });
    return all.sort((a, b) => b.goals - a.goals || b.assists - a.assists).slice(0, 12);
  }, [state.clubs, userClub, state.player.name, s]);

  const topAssists = useMemo(() => {
    const all = state.clubs
      .filter((c) => c.division === userClub.division)
      .flatMap((c) =>
        c.squad.map((p) => ({
          name: p.name,
          club: c.shortName,
          assists: p.assists,
          apps: p.appearances,
          isUser: false,
        }))
      );
    all.push({
      name: `${state.player.name} (Tu)`,
      club: userClub.shortName,
      assists: s.assists,
      apps: s.appearances,
      isUser: true,
    });
    return all.sort((a, b) => b.assists - a.assists).slice(0, 10);
  }, [state.clubs, userClub, state.player.name, s]);

  const passPct = s.passesAttempted > 0 ? `${Math.round((s.passesCompleted / s.passesAttempted) * 100)}%` : '—';
  const tacklePct = s.tacklesAttempted > 0 ? `${Math.round((s.tacklesWon / s.tacklesAttempted) * 100)}%` : '—';

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-white/10 bg-[#111821] p-6">
        <h2 className="font-display font-bold text-2xl text-slate-50 mb-4">
          Rendimento Individual — Época {state.seasonLabel}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-5 text-sm">
          <div><div className="text-xs text-slate-400">Jogos (Titular)</div><div className="font-mono text-2xl font-semibold tabular-nums mt-0.5">{s.appearances} <span className="text-xs text-slate-500">({s.starts})</span></div></div>
          <div><div className="text-xs text-slate-400">Minutos</div><div className="font-mono text-2xl font-semibold tabular-nums mt-0.5">{s.minutes}&apos;</div></div>
          <div><div className="text-xs text-slate-400">Golos · xG</div><div className="font-mono text-2xl font-semibold tabular-nums mt-0.5">{s.goals} <span className="text-xs text-slate-500">({s.xg.toFixed(2)})</span></div></div>
          <div><div className="text-xs text-slate-400">Assistências</div><div className="font-mono text-2xl font-semibold tabular-nums mt-0.5">{s.assists}</div></div>
          <div><div className="text-xs text-slate-400">Eficácia Passe</div><div className="font-mono text-2xl font-semibold tabular-nums mt-0.5">{passPct}</div></div>
          <div><div className="text-xs text-slate-400">Desarmes Ganhos</div><div className="font-mono text-2xl font-semibold tabular-nums mt-0.5">{tacklePct}</div></div>
        </div>
        <div className="mt-5 pt-4 border-t border-white/8 text-xs text-slate-400 flex flex-wrap gap-4">
          <span>Remates: <strong className="font-mono text-slate-200">{s.shots}</strong> ({s.shotsOnTarget} à baliza)</span>
          <span>Amarelos: <strong className="font-mono text-amber-300">{s.yellowCards}</strong></span>
          <span>Vermelhos: <strong className="font-mono text-rose-400">{s.redCards}</strong></span>
          <span>Jogos no banco sem entrar: <strong className="font-mono text-slate-200">{s.benchUnused}</strong></span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-white/10 bg-[#111821] overflow-x-auto">
          <div className="px-5 py-3.5 border-b border-white/10 font-display font-bold text-xl text-slate-100">
            Melhores Marcadores da Divisão
          </div>
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-white/8 text-xs text-slate-400">
                <th className="py-2.5 px-4">#</th>
                <th className="py-2.5 px-3">Jogador</th>
                <th className="py-2.5 px-3">Clube</th>
                <th className="py-2.5 px-3 text-right">Jogos</th>
                <th className="py-2.5 px-3 text-right">Golos</th>
                <th className="py-2.5 px-4 text-right">Nota</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {topScorers.map((p, idx) => (
                <tr key={`${p.name}-${idx}`} className={p.isUser ? 'bg-emerald-500/12' : 'hover:bg-white/4'}>
                  <td className="py-2 px-4 font-mono tabular-nums text-slate-400">{idx + 1}</td>
                  <td className={`py-2 px-3 font-medium ${p.isUser ? 'text-emerald-300' : 'text-slate-100'}`}>{p.name}</td>
                  <td className="py-2 px-3 font-mono text-xs text-slate-400">{p.club}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-300">{p.apps}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-slate-50">{p.goals}</td>
                  <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-300">{p.avg}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#111821] overflow-x-auto h-fit">
          <div className="px-5 py-3.5 border-b border-white/10 font-display font-bold text-xl text-slate-100">
            Assistências da Divisão
          </div>
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-white/8 text-xs text-slate-400">
                <th className="py-2.5 px-4">#</th>
                <th className="py-2.5 px-3">Jogador</th>
                <th className="py-2.5 px-3">Clube</th>
                <th className="py-2.5 px-4 text-right">Assist.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {topAssists.map((p, idx) => (
                <tr key={`${p.name}-${idx}`} className={p.isUser ? 'bg-emerald-500/12' : 'hover:bg-white/4'}>
                  <td className="py-2 px-4 font-mono tabular-nums text-slate-400">{idx + 1}</td>
                  <td className={`py-2 px-3 font-medium ${p.isUser ? 'text-emerald-300' : 'text-slate-100'}`}>{p.name}</td>
                  <td className="py-2 px-3 font-mono text-xs text-slate-400">{p.club}</td>
                  <td className="py-2 px-4 text-right font-mono tabular-nums font-semibold text-slate-50">{p.assists}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
