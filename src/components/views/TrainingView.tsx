import React from 'react';
import {
  CareerState,
  TrainingBehavior,
  TrainingFocus,
  TrainingIntensity,
  TrainingPlan,
} from '../../engine/types';
import { SafeImage } from '../ClubCrest';

const TRAINING_IMG = '/src/assets/images/training_ground_morning_1798632475270.jpg';

const FOCUS_OPTIONS: { id: TrainingFocus; label: string; desc: string }[] = [
  { id: 'Equilibrado', label: 'Equilibrado', desc: 'Passe, controlo, posicionamento, resistência e decisões.' },
  { id: 'Técnico', label: 'Técnico', desc: 'Qualidade com bola, drible, passe e finalização (ou reflexos para GR).' },
  { id: 'Físico', label: 'Físico', desc: 'Velocidade, aceleração, resistência, força e agilidade.' },
  { id: 'Tático', label: 'Tático', desc: 'Posicionamento, visão de jogo, decisões e trabalho coletivo.' },
  { id: 'Mental', label: 'Mental', desc: 'Compostura, decisões, liderança e espírito de equipa.' },
  { id: 'Especialização', label: 'Especialização da Posição', desc: 'Reforço concentrado nos atributos chave da tua posição.' },
  { id: 'Recuperação', label: 'Recuperação Ativa', desc: 'Reduz fadiga acumulada e risco de lesão; evolução pausada.' },
];

const INTENSITY_OPTIONS: { id: TrainingIntensity; label: string; risk: string; pace: string }[] = [
  { id: 'Leve', label: 'Leve', risk: 'Risco muito baixo', pace: 'Evolução lenta' },
  { id: 'Normal', label: 'Normal', risk: 'Risco controlado', pace: 'Ritmo base' },
  { id: 'Alta', label: 'Alta', risk: 'Risco elevado +fadiga', pace: 'Evolução acelerada' },
  { id: 'Extra', label: 'Carga Extra', risk: 'Risco crítico de lesão', pace: 'Máximo estímulo' },
];

const BEHAVIOR_OPTIONS: { id: TrainingBehavior; label: string; desc: string }[] = [
  { id: 'Exemplar', label: 'Exemplar', desc: 'Chegas cedo e apoias colegas. Sobe confiança do treinador.' },
  { id: 'Profissional', label: 'Profissional', desc: 'Cumpres o plano sem ruído nem desgaste adicional.' },
  { id: 'Descontraído', label: 'Descontraído', desc: 'Poupa alguma fadiga, mas o treinador perde confiança.' },
  { id: 'Conflituoso', label: 'Conflituoso', desc: 'Tensão no balneário e queda rápida de respeito.' },
];

interface TrainingViewProps {
  state: CareerState;
  onUpdatePlan: (plan: TrainingPlan) => void;
}

export const TrainingView: React.FC<TrainingViewProps> = ({ state, onUpdatePlan }) => {
  const { player } = state;
  const club = state.clubs.find((c) => c.id === player.clubId)!;
  const plan = player.trainingPlan;

  const setField = <K extends keyof TrainingPlan>(key: K, val: TrainingPlan[K]) => {
    onUpdatePlan({ ...plan, [key]: val });
  };

  const injuryRiskLabel =
    plan.focus === 'Recuperação'
      ? 'Mínimo'
      : plan.intensity === 'Extra' || player.fatigue >= 68
        ? 'Alto'
        : plan.intensity === 'Alta' || player.fatigue >= 48
          ? 'Moderado'
          : 'Baixo';

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="relative rounded-xl overflow-hidden border border-white/10 min-h-[168px] flex items-end">
        <SafeImage
          src={TRAINING_IMG}
          alt="Relvado de treino ao amanhecer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b1117] via-[#0b1117]/75 to-[#0b1117]/30" />
        <div className="relative z-10 p-6 w-full flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs text-slate-300">Centro de Treino · {club.name}</div>
            <h2 className="font-display font-bold text-3xl text-slate-50 mt-0.5">
              Planeamento Semanal de Treino
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              Qualidade das instalações do clube: <strong className="font-mono tabular-nums text-emerald-300">{club.facilities}/100</strong> · O progresso é gradual e aplicado ao avançar cada semana.
            </p>
          </div>

          <div className="flex items-center gap-6 text-xs">
            <div>
              <div className="text-slate-400">Condição</div>
              <div className="font-mono text-xl font-semibold text-slate-50 tabular-nums">{Math.round(player.condition)}%</div>
            </div>
            <div>
              <div className="text-slate-400">Fadiga</div>
              <div className={`font-mono text-xl font-semibold tabular-nums ${player.fatigue >= 65 ? 'text-rose-400' : player.fatigue >= 40 ? 'text-amber-400' : 'text-slate-100'}`}>
                {Math.round(player.fatigue)}%
              </div>
            </div>
            <div>
              <div className="text-slate-400">Risco Lesão</div>
              <div className={`text-base font-semibold mt-0.5 ${injuryRiskLabel === 'Alto' ? 'text-rose-400' : injuryRiskLabel === 'Moderado' ? 'text-amber-400' : 'text-emerald-400'}`}>
                {injuryRiskLabel}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Focus Selector */}
      <div>
        <h3 className="font-display font-bold text-xl text-slate-100 mb-3">1. Foco Principal</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {FOCUS_OPTIONS.map((f) => {
            const active = plan.focus === f.id;
            return (
              <button
                key={f.id}
                onClick={() => setField('focus', f.id)}
                className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-500/12 border-emerald-500/60 text-slate-50'
                    : 'bg-[#111821] border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                <div className="font-semibold text-sm mb-1">{f.label}</div>
                <p className="text-xs text-slate-400 leading-relaxed">{f.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Intensity + Behavior */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <h3 className="font-display font-bold text-xl text-slate-100 mb-3">2. Intensidade Semanal</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {INTENSITY_OPTIONS.map((i) => {
              const active = plan.intensity === i.id;
              return (
                <button
                  key={i.id}
                  onClick={() => setField('intensity', i.id)}
                  className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-500/12 border-emerald-500/60 text-slate-50'
                      : 'bg-[#111821] border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <div className="font-semibold text-sm mb-1">{i.label}</div>
                  <div className="text-xs text-slate-400">{i.pace} · {i.risk}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <h3 className="font-display font-bold text-xl text-slate-100 mb-3">3. Comportamento no Treino</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {BEHAVIOR_OPTIONS.map((b) => {
              const active = plan.behavior === b.id;
              return (
                <button
                  key={b.id}
                  onClick={() => setField('behavior', b.id)}
                  className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-500/12 border-emerald-500/60 text-slate-50'
                      : 'bg-[#111821] border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <div className="font-semibold text-sm mb-1">{b.label}</div>
                  <div className="text-xs text-slate-400 leading-relaxed">{b.desc}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Note on realistic slow evolution */}
      <div className="rounded-xl border border-white/10 bg-[#111821] p-5 text-xs text-slate-400 leading-relaxed">
        As alterações ao plano são guardadas automaticamente. A evolução dos atributos é acumulada em frações semanais dependendo da idade ({player.age} anos), das instalações do {club.shortName}, do teu comportamento e da intensidade escolhida. Excesso de fadiga pode provocar lesões.
      </div>
    </div>
  );
};
