import React from 'react';
import { CareerState, PlayerAttributes } from '../../engine/types';
import { POSITION_LABEL } from '../../engine/data';
import { formatCurrency, formatDatePt, getReputationLabel, getScoutPotentialRange } from '../../engine/economy';
import { ClubCrest, SafeImage } from '../ClubCrest';

const PLAYER_AVATAR = '/src/assets/images/player_avatar_hero_1798632474346.jpg';

const ATTR_LABELS: Record<keyof PlayerAttributes, string> = {
  finalizacao: 'Finalização',
  passe: 'Passe',
  controloBola: 'Controlo de Bola',
  drible: 'Drible',
  cruzamento: 'Cruzamento',
  desarme: 'Desarme',
  marcacao: 'Marcação',
  cabecamento: 'Cabeceamento',
  velocidade: 'Velocidade',
  aceleracao: 'Aceleração',
  resistencia: 'Resistência',
  forca: 'Força',
  agilidade: 'Agilidade',
  posicionamento: 'Posicionamento',
  visaoJogo: 'Visão de Jogo',
  decisoes: 'Decisões',
  compostura: 'Compostura',
  trabalhoEquipa: 'Trabalho de Equipa',
  lideranca: 'Liderança',
  reflexos: 'Reflexos',
  jogoMaos: 'Jogo de Mãos',
};

const GROUPS: { title: string; keys: (keyof PlayerAttributes)[] }[] = [
  { title: 'Técnicos', keys: ['finalizacao', 'passe', 'controloBola', 'drible', 'cruzamento', 'desarme', 'marcacao', 'cabecamento'] },
  { title: 'Físicos', keys: ['velocidade', 'aceleracao', 'resistencia', 'forca', 'agilidade'] },
  { title: 'Táticos e Mentais', keys: ['posicionamento', 'visaoJogo', 'decisoes', 'compostura', 'trabalhoEquipa', 'lideranca'] },
];

export const ProfileView: React.FC<{ state: CareerState }> = ({ state }) => {
  const { player } = state;
  const club = state.clubs.find((c) => c.id === player.clubId)!;
  const agent = state.agents.find((a) => a.id === player.agentId);

  const barColor = (v: number) =>
    v >= 78 ? 'bg-emerald-400' : v >= 64 ? 'bg-sky-400' : v >= 50 ? 'bg-slate-300' : 'bg-amber-500';

  return (
    <div className="space-y-6">
      {/* Header Bio */}
      <div className="rounded-xl border border-white/10 bg-[#111821] p-6 flex flex-col md:flex-row gap-6 md:items-center justify-between">
        <div className="flex items-center gap-5">
          <div className="w-24 h-24 rounded-xl overflow-hidden border border-white/12 shrink-0 bg-[#0b1117]">
            <SafeImage
              src={PLAYER_AVATAR}
              alt={player.name}
              className="w-full h-full object-cover object-top"
              fallbackTitle={player.name.slice(0, 2)}
            />
          </div>
          <div>
            <div className="text-xs text-slate-400">
              {POSITION_LABEL[player.position]} ({player.position}) · Pé {player.preferredFoot} · {player.nationality}
            </div>
            <h2 className="font-display font-bold text-4xl text-slate-50 leading-tight mt-0.5">
              {player.name}
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 mt-1.5">
              <ClubCrest club={club} size={18} />
              <span>{club.name}</span>
              <span aria-hidden="true">·</span>
              <span>#{player.squadNumber}</span>
              <span aria-hidden="true">·</span>
              <span>{player.age} anos ({player.heightCm} cm / {player.weightKg} kg)</span>
              <span aria-hidden="true">·</span>
              <span>Perfil {player.personality}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-6 border-t md:border-t-0 md:border-l border-white/10 pt-4 md:pt-0 md:pl-6 text-center md:text-right">
          <div>
            <div className="text-xs text-slate-400">Geral</div>
            <div className="font-mono text-3xl font-semibold text-slate-50 tabular-nums">{player.overall}</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Valor</div>
            <div className="font-mono text-xl font-semibold text-emerald-400 tabular-nums mt-1">
              {formatCurrency(player.marketValue, true)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Reputação</div>
            <div className="text-sm font-medium text-slate-200 mt-2">{getReputationLabel(player.reputation)}</div>
          </div>
        </div>
      </div>

      {/* Scout Estimate & Recent Ratings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-5">
          {GROUPS.map((grp) => (
            <div key={grp.title} className="rounded-xl border border-white/10 bg-[#111821] p-5">
              <h3 className="font-display font-bold text-xl text-slate-100 mb-4 pb-2 border-b border-white/8">
                {grp.title}
              </h3>
              <div className="space-y-3">
                {grp.keys.map((k) => {
                  const val = player.attributes[k];
                  const prog = Math.round((player.attributeProgress[k] ?? 0) * 100);
                  return (
                    <div key={String(k)}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-slate-300">{ATTR_LABELS[k]}</span>
                        <span className="font-mono tabular-nums font-semibold text-slate-100">
                          {val}
                          {prog >= 15 && (
                            <span className="text-[10px] text-emerald-400/80 ml-1">+{prog}%</span>
                          )}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
                        <div className={`h-full ${barColor(val)}`} style={{ width: `${val}%` }} />
                      </div>
                    </div>
                  );
                })}
                {grp.title === 'Técnicos' && player.position === 'GR' && (
                  <>
                    {(['reflexos', 'jogoMaos'] as const).map((gk) => (
                      <div key={gk}>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-amber-300">{ATTR_LABELS[gk]}</span>
                          <span className="font-mono tabular-nums font-semibold text-slate-100">{player.attributes[gk]}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
                          <div className="h-full bg-amber-400" style={{ width: `${player.attributes[gk]}%` }} />
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-4 space-y-5">
          {/* Relationships */}
          <div className="rounded-xl border border-white/10 bg-[#111821] p-5">
            <h3 className="font-display font-bold text-xl text-slate-100 mb-3">
              Relações Profissionais
            </h3>
            <div className="space-y-3 text-xs">
              {[
                { label: `Treinador (${club.manager.name})`, value: player.relationships.treinador },
                { label: 'Colegas de plantel', value: player.relationships.plantel },
                { label: 'Direção do clube', value: player.relationships.direcao },
                { label: 'Adeptos', value: player.relationships.adeptos },
                { label: `Empresário (${agent?.name ?? '—'})`, value: player.relationships.empresario },
              ].map((rel) => (
                <div key={rel.label}>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-300 truncate pr-2">{rel.label}</span>
                    <span className="font-mono tabular-nums text-slate-100">{Math.round(rel.value)}/100</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
                    <div
                      className={`h-full ${rel.value >= 65 ? 'bg-emerald-500' : rel.value >= 45 ? 'bg-amber-500' : 'bg-rose-500'}`}
                      style={{ width: `${rel.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Scout Note & Goals */}
          <div className="rounded-xl border border-white/10 bg-[#111821] p-5 space-y-4">
            <div>
              <div className="text-xs text-slate-400">Avaliação qualitativa de prospeção</div>
              <div className="text-sm font-medium text-emerald-300 mt-0.5">
                {getScoutPotentialRange(player.potentialCap, player.overall)}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                O teto real depende da idade, minutos jogados, lesões e qualidade dos treinos.
              </p>
            </div>

            <div className="pt-3 border-t border-white/8">
              <div className="text-xs text-slate-400 mb-2">Últimas 5 notas em jogo</div>
              {player.recentRatings.length === 0 ? (
                <div className="text-xs text-slate-500">Ainda sem exibições avaliadas esta época.</div>
              ) : (
                <div className="flex items-center gap-2">
                  {player.recentRatings.map((r, i) => (
                    <div
                      key={i}
                      className={`px-2.5 py-1.5 rounded font-mono text-sm font-semibold tabular-nums border ${
                        r >= 7.2
                          ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                          : r >= 6.4
                            ? 'bg-white/5 border-white/10 text-slate-200'
                            : 'bg-rose-500/15 border-rose-500/35 text-rose-300'
                      }`}
                    >
                      {r.toFixed(1)}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-white/8">
              <div className="text-xs text-slate-400 mb-2">Objetivos pessoais</div>
              <div className="space-y-2">
                {player.personalGoals.map((g) => (
                  <div key={g.id} className="text-xs flex items-center justify-between gap-2">
                    <span className={g.completed ? 'text-emerald-300 line-through' : 'text-slate-300'}>
                      {g.label}
                    </span>
                    <span className="font-mono tabular-nums text-slate-400 shrink-0">
                      {g.current}/{g.target}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Medical History */}
          {player.injuryHistory.length > 0 && (
            <div className="rounded-xl border border-white/10 bg-[#111821] p-5">
              <h3 className="font-display font-bold text-lg text-slate-100 mb-2">Histórico Clínico</h3>
              <div className="divide-y divide-white/8 text-xs">
                {player.injuryHistory.map((inj, idx) => (
                  <div key={idx} className="py-2 flex justify-between gap-2">
                    <span className="text-slate-300">{inj.type} ({inj.severity})</span>
                    <span className="font-mono tabular-nums text-slate-400 shrink-0">
                      {inj.totalDays}d {inj.occurredOn ? `· ${formatDatePt(inj.occurredOn)}` : ''}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
