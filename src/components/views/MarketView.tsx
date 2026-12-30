import React, { useState } from 'react';
import { CareerState } from '../../engine/types';
import { formatCurrency, formatDatePt } from '../../engine/economy';
import { ClubCrest } from '../ClubCrest';

interface MarketViewProps {
  state: CareerState;
  onRespondOffer: (offerId: string, accept: boolean) => void;
  onScoutMarket: () => { message: string };
  onToggleList: (kind: 'transfer' | 'loan') => void;
}

export const MarketView: React.FC<MarketViewProps> = ({
  state,
  onRespondOffer,
  onScoutMarket,
  onToggleList,
}) => {
  const [feedback, setFeedback] = useState<string | null>(null);
  const agent = state.agents.find((a) => a.id === state.player.agentId)!;
  const pendingOffers = state.offers.filter((o) => o.status === 'Pendente');
  const pastOffers = state.offers.filter((o) => o.status !== 'Pendente').slice(0, 6);

  const handleScout = () => {
    const res = onScoutMarket();
    setFeedback(res.message);
  };

  return (
    <div className="space-y-6">
      {/* Window Status Header */}
      <div className="rounded-xl border border-white/10 bg-[#111821] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <div className="text-xs text-slate-400">
            Janela atual: <strong className={state.transferWindow !== 'Fechado' ? 'text-emerald-400' : 'text-amber-400'}>{state.transferWindow}</strong> · Regra Bosman ativa nos últimos 6 meses de contrato
          </div>
          <h2 className="font-display font-bold text-3xl text-slate-50 mt-0.5">
            Mercado de Transferências
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Valor estimado: <strong className="font-mono tabular-nums text-slate-200">{formatCurrency(state.player.marketValue)}</strong> · Contrato restante: <strong className="font-mono tabular-nums text-slate-200">{state.player.contract.monthsRemaining} meses</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleScout}
            className="px-4 py-2 rounded-md bg-emerald-500 text-slate-950 font-semibold text-xs hover:bg-emerald-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Pedir a {agent.name.split(' ')[0]} para sondar
          </button>
          <button
            onClick={() => onToggleList('loan')}
            className={`px-3.5 py-2 rounded-md border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              state.player.loanListed
                ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                : 'border-white/15 text-slate-300 hover:bg-white/5'
            }`}
          >
            {state.player.loanListed ? 'Retirar pedido de empréstimo' : 'Pedir empréstimo'}
          </button>
          <button
            onClick={() => onToggleList('transfer')}
            className={`px-3.5 py-2 rounded-md border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              state.player.transferListed
                ? 'bg-rose-500/15 border-rose-500/50 text-rose-300'
                : 'border-white/15 text-slate-300 hover:bg-white/5'
            }`}
          >
            {state.player.transferListed ? 'Retirar pedido de saída' : 'Pedir lista transferências'}
          </button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-lg border border-white/12 bg-[#141c26] px-4 py-3 text-sm text-slate-200">
          {feedback}
        </div>
      )}

      {/* Pending Offers */}
      <div className="space-y-3">
        <h3 className="font-display font-bold text-xl text-slate-100">
          Propostas Recebidas ({pendingOffers.length})
        </h3>
        {pendingOffers.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#111821] p-6 text-sm text-slate-400">
            Não há propostas formais em carteira neste momento. As ofertas surgem de forma autónoma com base no teu rendimento, idade, situação contratual e necessidades dos clubes.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingOffers.map((off) => {
              const club = state.clubs.find((c) => c.id === off.clubId);
              return (
                <div key={off.id} className="rounded-xl border border-emerald-500/35 bg-[#111821] p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3">
                        <ClubCrest club={club} size={36} />
                        <div>
                          <div className="font-semibold text-base text-slate-100">{club?.name}</div>
                          <div className="text-xs text-emerald-400">{off.type} · expira em {off.expiresInDays} dias</div>
                        </div>
                      </div>
                      <div className="text-right text-xs text-slate-400">
                        <div>{club?.division === 'primeira' ? '1ª Divisão' : '2ª Divisão'}</div>
                        <div className="font-mono text-slate-200">{off.promisedRole}</div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed mb-4">{off.reason}</p>

                    <div className="grid grid-cols-2 gap-3 text-xs pt-3 border-t border-white/8">
                      <div>
                        <span className="text-slate-400">Verba:</span>{' '}
                        <span className="font-mono text-slate-100 tabular-nums">{off.fee > 0 ? formatCurrency(off.fee, true) : 'Zero / Empréstimo'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400">Salário:</span>{' '}
                        <span className="font-mono text-slate-100 tabular-nums">{formatCurrency(off.weeklyWage)}/sem</span>
                      </div>
                      <div>
                        <span className="text-slate-400">Duração:</span>{' '}
                        <span className="font-mono text-slate-100 tabular-nums">{off.contractYears} época(s)</span>
                      </div>
                      <div>
                        <span className="text-slate-400">Cláusula:</span>{' '}
                        <span className="font-mono text-slate-100 tabular-nums">{formatCurrency(off.releaseClause, true)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      onClick={() => onRespondOffer(off.id, true)}
                      className="flex-1 py-2 rounded-md bg-emerald-500 text-slate-950 font-semibold text-xs hover:bg-emerald-400 cursor-pointer"
                    >
                      Aceitar Proposta
                    </button>
                    <button
                      onClick={() => onRespondOffer(off.id, false)}
                      className="flex-1 py-2 rounded-md border border-white/15 text-slate-200 text-xs hover:bg-white/5 cursor-pointer"
                    >
                      Recusar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Autonomous League Transfer Activity */}
      <div className="rounded-xl border border-white/10 bg-[#111821] overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
          <h3 className="font-display font-bold text-xl text-slate-100">
            Movimentações Recentes do Mundo do Futebol
          </h3>
          <span className="text-xs text-slate-400 font-mono tabular-nums">{state.transferHistory.length} registos</span>
        </div>
        {state.transferHistory.length === 0 ? (
          <div className="p-6 text-sm text-slate-400">
            Ainda não foram concluídas transferências entre clubes nesta época.
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-sm min-w-[640px]">
            <thead>
              <tr className="border-b border-white/8 text-xs text-slate-400">
                <th className="py-2.5 px-4">Data</th>
                <th className="py-2.5 px-3">Jogador</th>
                <th className="py-2.5 px-3">Pos.</th>
                <th className="py-2.5 px-3">Origem → Destino</th>
                <th className="py-2.5 px-3">Tipo</th>
                <th className="py-2.5 px-4 text-right">Valor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {state.transferHistory.slice(0, 20).map((t) => (
                <tr key={t.id} className="hover:bg-white/4">
                  <td className="py-2.5 px-4 font-mono text-xs text-slate-400 tabular-nums">{formatDatePt(t.date)}</td>
                  <td className="py-2.5 px-3 font-medium text-slate-100">{t.playerName} <span className="text-xs text-slate-500">({t.age})</span></td>
                  <td className="py-2.5 px-3 font-mono text-xs text-slate-300">{t.position}</td>
                  <td className="py-2.5 px-3 text-slate-300">{t.fromClubName} → <strong className="text-slate-100">{t.toClubName}</strong></td>
                  <td className="py-2.5 px-3 text-xs text-slate-400">{t.type}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-400">
                    {t.fee > 0 ? formatCurrency(t.fee, true) : 'Livre'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {pastOffers.length > 0 && (
        <div className="text-xs text-slate-500">
          Histórico de respostas: {pastOffers.map((o) => `${state.clubs.find((c) => c.id === o.clubId)?.shortName} (${o.status})`).join(' · ')}
        </div>
      )}
    </div>
  );
};
