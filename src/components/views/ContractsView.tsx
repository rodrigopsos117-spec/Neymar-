import React, { useState } from 'react';
import { CareerState } from '../../engine/types';
import { formatCurrency } from '../../engine/economy';
import { ClubCrest, SafeImage } from '../ClubCrest';

const OFFICE_IMG = '/src/assets/images/manager_office_tactics_1798632475578.jpg';

interface ContractsViewProps {
  state: CareerState;
  onRequestRenewal: () => { message: string; accepted: boolean };
  onChangeAgent: (agentId: string) => void;
}

export const ContractsView: React.FC<ContractsViewProps> = ({
  state,
  onRequestRenewal,
  onChangeAgent,
}) => {
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const { player } = state;
  const club = state.clubs.find((c) => c.id === player.clubId)!;
  const currentAgent = state.agents.find((a) => a.id === player.agentId)!;

  const handleRenew = () => {
    const res = onRequestRenewal();
    setMessage({ text: res.message, ok: res.accepted });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="relative rounded-xl overflow-hidden border border-white/10 min-h-[155px] flex items-end">
        <SafeImage
          src={OFFICE_IMG}
          alt="Gabinete de negociações"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b1117] via-[#0b1117]/80 to-[#0b1117]/35" />
        <div className="relative z-10 p-6 w-full flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <ClubCrest club={club} size={46} />
            <div>
              <div className="text-xs text-slate-300">Vínculo Profissional Ativo</div>
              <h2 className="font-display font-bold text-3xl text-slate-50">
                Contrato e Representação
              </h2>
            </div>
          </div>

          <button
            onClick={handleRenew}
            className="px-5 py-2.5 rounded-md bg-emerald-500 text-slate-950 font-semibold text-xs hover:bg-emerald-400 cursor-pointer whitespace-nowrap shrink-0"
          >
            Solicitar Renovação
          </button>
        </div>
      </div>

      {message && (
        <div className={`rounded-lg border px-4 py-3 text-sm ${message.ok ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200' : 'border-amber-500/40 bg-amber-500/10 text-amber-200'}`}>
          {message.text}
        </div>
      )}

      {/* Contract Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-white/10 bg-[#111821] p-6">
          <h3 className="font-display font-bold text-xl text-slate-100 mb-4">
            Termos do Contrato Atual
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-5 text-sm">
            <div>
              <div className="text-xs text-slate-400">Salário semanal</div>
              <div className="font-mono text-xl font-semibold text-slate-50 tabular-nums mt-0.5">
                {formatCurrency(player.contract.weeklyWage)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Prémio por golo</div>
              <div className="font-mono text-xl font-semibold text-slate-200 tabular-nums mt-0.5">
                {formatCurrency(player.contract.goalBonus)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Prémio por jogo</div>
              <div className="font-mono text-xl font-semibold text-slate-200 tabular-nums mt-0.5">
                {formatCurrency(player.contract.appearanceBonus)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Duração restante</div>
              <div className={`font-mono text-xl font-semibold tabular-nums mt-0.5 ${player.contract.monthsRemaining <= 6 ? 'text-amber-400' : 'text-slate-100'}`}>
                {player.contract.monthsRemaining} meses
              </div>
              <div className="text-[11px] text-slate-500">Até junho {player.contract.endSeasonYear}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Cláusula rescisão</div>
              <div className="font-mono text-xl font-semibold text-slate-200 tabular-nums mt-0.5">
                {formatCurrency(player.contract.releaseClause, true)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Tipo de vínculo</div>
              <div className="text-base font-semibold text-slate-200 mt-1">
                {player.contract.isLoan ? 'Empréstimo' : 'Definitivo'}
              </div>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-white/8 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-slate-400">Estatuto prometido:</span>{' '}
              <strong className="text-slate-100">{player.contract.promisedRole}</strong>
            </div>
            <div>
              <span className="text-slate-400">Estatuto real no plantel:</span>{' '}
              <strong className="text-emerald-400">{player.currentRole}</strong>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#111821] p-6 space-y-4">
          <h3 className="font-display font-bold text-xl text-slate-100">
            Resumo Financeiro Pessoal
          </h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between py-2 border-b border-white/6">
              <span className="text-slate-400">Saldo acumulado (líquido)</span>
              <span className="font-mono font-semibold text-emerald-400 tabular-nums">{formatCurrency(player.bankBalance)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-white/6">
              <span className="text-slate-400">Total ganho na carreira</span>
              <span className="font-mono text-slate-100 tabular-nums">{formatCurrency(player.totalCareerEarnings)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-white/6">
              <span className="text-slate-400">Comissão do empresário</span>
              <span className="font-mono text-slate-200 tabular-nums">{Math.round(currentAgent.commissionRate * 100)}%</span>
            </div>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Modelo estritamente desportivo: sem compras pagas, moedas artificiais ou vantagens externas. Todos os valores refletem salários e prémios ganhos na carreira.
          </p>
        </div>
      </div>

      {/* Agents Selection */}
      <div>
        <h3 className="font-display font-bold text-xl text-slate-100 mb-3">
          Empresários Disponíveis
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {state.agents.map((ag) => {
            const active = ag.id === player.agentId;
            return (
              <div
                key={ag.id}
                className={`rounded-xl border p-5 flex flex-col justify-between gap-4 ${
                  active ? 'bg-emerald-500/10 border-emerald-500/55' : 'bg-[#111821] border-white/10'
                }`}
              >
                <div>
                  <div className="text-xs text-slate-400">{ag.agency}</div>
                  <div className="font-semibold text-base text-slate-100 mt-0.5">{ag.name}</div>
                  <div className="text-xs text-emerald-400 mt-1">
                    {ag.style} · Comissão {Math.round(ag.commissionRate * 100)}% · Rede {ag.network}/100
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed mt-2.5">{ag.description}</p>
                </div>
                {active ? (
                  <div className="text-xs font-medium text-emerald-300">Representante atual</div>
                ) : (
                  <button
                    onClick={() => onChangeAgent(ag.id)}
                    className="w-full py-2 rounded-md border border-white/15 text-xs font-medium text-slate-200 hover:bg-white/6 cursor-pointer"
                  >
                    Contratar Empresário
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
