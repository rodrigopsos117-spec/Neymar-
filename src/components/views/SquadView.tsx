import React, { useMemo, useState } from 'react';
import { CareerState } from '../../engine/types';
import { evaluateTacticalFit, formatCurrency } from '../../engine/economy';
import { getPositionBadgeColor } from '../../engine/worldEngine';
import { ClubCrest } from '../ClubCrest';

export const SquadView: React.FC<{ state: CareerState }> = ({ state }) => {
  const club = state.clubs.find((c) => c.id === state.player.clubId)!;
  const [filterGroup, setFilterGroup] = useState<'TODOS' | 'MINHA' | 'GR' | 'DEF' | 'MED' | 'AVA'>('TODOS');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const combined = useMemo(() => {
    const list = [
      {
        id: 'user-player',
        name: `${state.player.name} (Tu)`,
        isUser: true,
        position: state.player.position,
        age: state.player.age,
        nationality: state.player.nationality,
        overall: state.player.overall,
        form: Math.round(state.player.confidence),
        condition: Math.round(state.player.condition),
        role: state.player.currentRole,
        wage: state.player.contract.weeklyWage,
        marketValue: state.player.marketValue,
        appearances: state.player.seasonStats.appearances,
        goals: state.player.seasonStats.goals,
        assists: state.player.seasonStats.assists,
        injuredDays: state.player.injury?.daysRemaining ?? 0,
      },
      ...club.squad.map((p) => ({ ...p, isUser: false })),
    ];

    return list
      .filter((p) => {
        if (filterGroup === 'TODOS') return true;
        if (filterGroup === 'MINHA') return p.position === state.player.position;
        if (filterGroup === 'GR') return p.position === 'GR';
        if (filterGroup === 'DEF') return ['DC', 'LD', 'LE'].includes(p.position);
        if (filterGroup === 'MED') return ['MD', 'MC', 'MO'].includes(p.position);
        return ['ED', 'EE', 'PL'].includes(p.position);
      })
      .sort((a, b) => b.overall - a.overall);
  }, [club.squad, filterGroup, state.player]);

  const tacticalFit = Math.round(evaluateTacticalFit(state.player.position, club.manager.system) * 100);
  const selected = combined.find((p) => p.id === selectedId);

  return (
    <div className="space-y-6">
      {/* Club & Manager Context */}
      <div className="rounded-xl border border-white/10 bg-[#111821] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <ClubCrest club={club} size={52} />
          <div>
            <h2 className="font-display font-bold text-3xl text-slate-50">{club.name}</h2>
            <div className="text-xs text-slate-400 mt-0.5">
              {club.stadium} ({club.capacity.toLocaleString('pt-PT')}) · Objetivo: <span className="text-slate-200">{club.objective}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 lg:gap-6 text-xs border-t lg:border-t-0 lg:border-l border-white/10 pt-4 lg:pt-0 lg:pl-6">
          <div>
            <div className="text-slate-400">Treinador</div>
            <div className="text-sm font-medium text-slate-100 mt-0.5">{club.manager.name}</div>
          </div>
          <div>
            <div className="text-slate-400">Sistema</div>
            <div className="text-sm font-medium text-emerald-400 mt-0.5">{club.manager.system}</div>
          </div>
          <div>
            <div className="text-slate-400">Encaixe na posição</div>
            <div className="font-mono text-sm font-semibold text-slate-100 tabular-nums mt-0.5">{tacticalFit}%</div>
          </div>
          <div>
            <div className="text-slate-400">Estabilidade</div>
            <div className={`font-mono text-sm font-semibold tabular-nums mt-0.5 ${club.manager.jobSecurity >= 55 ? 'text-emerald-400' : club.manager.jobSecurity >= 35 ? 'text-amber-400' : 'text-rose-400'}`}>
              {club.manager.jobSecurity}/100
            </div>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#111821] border border-white/10">
          {([
            ['TODOS', 'Todo o Plantel'],
            ['MINHA', `Minha Posição (${state.player.position})`],
            ['GR', 'GR'],
            ['DEF', 'Defesas'],
            ['MED', 'Médios'],
            ['AVA', 'Avançados'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilterGroup(key)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                filterGroup === key
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="text-xs text-slate-400 font-mono tabular-nums">
          {combined.length} jogadores
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-white/10 bg-[#111821] overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[760px]">
          <thead>
            <tr className="border-b border-white/10 text-xs text-slate-400 font-medium">
              <th className="py-3 px-4">Jogador</th>
              <th className="py-3 px-3">Pos.</th>
              <th className="py-3 px-3 text-right">Idade</th>
              <th className="py-3 px-3 text-right">Geral</th>
              <th className="py-3 px-3">Estatuto</th>
              <th className="py-3 px-3 text-right">Jogos</th>
              <th className="py-3 px-3 text-right">G / A</th>
              <th className="py-3 px-3 text-right">Cond.</th>
              <th className="py-3 px-4 text-right">Valor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/6 text-sm">
            {combined.map((p) => {
              const isSelected = p.id === selectedId;
              return (
                <tr
                  key={p.id}
                  onClick={() => setSelectedId(isSelected ? null : p.id)}
                  className={`cursor-pointer transition-colors ${
                    p.isUser
                      ? 'bg-emerald-500/10 hover:bg-emerald-500/15'
                      : isSelected
                        ? 'bg-white/6'
                        : 'hover:bg-white/4'
                  }`}
                >
                  <td className="py-2.5 px-4 font-medium text-slate-100">
                    {p.name}
                    {p.injuredDays > 0 && (
                      <span className="ml-2 text-xs text-rose-400">Lesão ({p.injuredDays}d)</span>
                    )}
                  </td>
                  <td className={`py-2.5 px-3 font-mono text-xs font-semibold ${getPositionBadgeColor(p.position)}`}>
                    {p.position}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-300">{p.age}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-100">{p.overall}</td>
                  <td className="py-2.5 px-3 text-xs text-slate-300">{p.role}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-300">{p.appearances}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-300">{p.goals}/{p.assists}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-300">{p.condition}%</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-300">
                    {formatCurrency(p.marketValue, true)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="rounded-xl border border-white/10 bg-[#111821] p-5 flex flex-wrap items-center justify-between gap-4 text-sm">
          <div>
            <div className="text-xs text-slate-400">{selected.nationality} · {selected.position}</div>
            <div className="font-semibold text-lg text-slate-100">{selected.name}</div>
            <div className="text-xs text-slate-400 mt-0.5">
              Estatuto: {selected.role} · Salário semanal: {formatCurrency(selected.wage)}
            </div>
          </div>
          <div className="text-xs text-slate-400">
            Forma interna: <span className="font-mono text-slate-100 tabular-nums">{selected.form}/100</span>
          </div>
        </div>
      )}
    </div>
  );
};
