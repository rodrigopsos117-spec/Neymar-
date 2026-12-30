import React, { useEffect, useState } from 'react';
import { ArrowRight, Cloud, Play, RotateCcw, Shield } from 'lucide-react';
import { PlayerCreationInput, Position, PreferredFoot } from '../engine/types';
import { POSITION_LABEL } from '../engine/data';
import { SaveSummary } from '../engine/storage';
import { CloudCareerMeta } from '../engine/cloudSync';
import { SafeImage } from './ClubCrest';

const HERO_IMG = '/src/assets/images/title_stadium_dusk_1798632474313.jpg';

const POSITIONS: Position[] = ['PL', 'ED', 'EE', 'MO', 'MC', 'MD', 'LD', 'LE', 'DC', 'GR'];
const FEET: PreferredFoot[] = ['Direito', 'Esquerdo', 'Ambidestro'];
const STARTING_PATHS: {
  id: PlayerCreationInput['startingProfile'];
  title: string;
  desc: string;
}[] = [
  {
    id: 'Segunda Divisão',
    title: 'Segunda Divisão',
    desc: 'Maior probabilidade de somar minutos cedo num clube de menor dimensão e orçamento curto.',
  },
  {
    id: 'Formação Local',
    title: 'Promovido da Formação',
    desc: 'Entras no plantel principal de um clube da Primeira Divisão como jovem aposta com forte concorrência.',
  },
  {
    id: 'Aposta de Meio de Tabela',
    title: 'Aposta de Meio de Tabela',
    desc: 'Salário ligeiramente superior, mas paciência mais curta e pressão imediata para render.',
  },
];

interface TitleScreenProps {
  saveSummary: SaveSummary;
  cloudUserEmail: string | null;
  cloudMeta: CloudCareerMeta;
  cloudBusy: boolean;
  cloudMessage: string | null;
  onContinue: () => void;
  onStartNew: (input: PlayerCreationInput) => void;
  onSignInGoogle: () => void;
  onLoadCloud: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  saveSummary,
  cloudUserEmail,
  cloudMeta,
  cloudBusy,
  cloudMessage,
  onContinue,
  onStartNew,
  onSignInGoogle,
  onLoadCloud,
}) => {
  const [mode, setMode] = useState<'title' | 'create'>('title');
  const [name, setName] = useState('Afonso Almeida');
  const [age, setAge] = useState(18);
  const [nationality, setNationality] = useState('Portugal');
  const [position, setPosition] = useState<Position>('MC');
  const [preferredFoot, setPreferredFoot] = useState<PreferredFoot>('Direito');
  const [startingProfile, setStartingProfile] =
    useState<PlayerCreationInput['startingProfile']>('Formação Local');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (mode !== 'title') return;
      if (e.key === 'Enter' || e.key === ' ') {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'BUTTON' || tag === 'SELECT') return;
        e.preventDefault();
        if (saveSummary.exists) onContinue();
        else setMode('create');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, saveSummary.exists, onContinue]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartNew({
      name: name.trim() || 'Afonso Almeida',
      age,
      nationality: nationality.trim() || 'Portugal',
      position,
      preferredFoot,
      startingProfile,
    });
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#080d12] flex flex-col">
      {/* Full-viewport atmospheric backdrop */}
      <div className="absolute inset-0">
        <SafeImage
          src={HERO_IMG}
          alt="Estádio europeu ao anoitecer com holofotes ligados"
          className="h-full w-full object-cover object-center opacity-70 scale-[1.02]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#080d12] via-[#080d12]/88 to-[#080d12]/35" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080d12] via-transparent to-[#080d12]/50" />
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex-1 flex flex-col justify-center px-6 md:px-14 lg:px-20 py-12 max-w-[1380px] w-full mx-auto">
        {mode === 'title' ? (
          <div className="max-w-xl">
            {/* Bespoke inline SVG Title Lockup */}
            <div className="mb-7">
              <svg
                viewBox="0 0 420 112"
                className="w-full max-w-[420px] h-auto"
                role="img"
                aria-label="Real Football Career"
              >
                <rect x="0" y="6" width="38" height="3" fill="#10B981" />
                <text
                  x="0"
                  y="54"
                  fill="#F8FAFC"
                  fontFamily="Barlow Condensed, sans-serif"
                  fontSize="56"
                  fontWeight="700"
                  letterSpacing="1.5"
                >
                  REAL FOOTBALL
                </text>
                <text
                  x="0"
                  y="98"
                  fill="#10B981"
                  fontFamily="Barlow Condensed, sans-serif"
                  fontSize="50"
                  fontWeight="600"
                  letterSpacing="6"
                >
                  CAREER
                </text>
              </svg>
            </div>

            <p className="text-[16px] leading-relaxed text-slate-300 max-w-[50ch] mb-8">
              Um mundo de futebol autónomo, exigente e imprevisível. Sem vitórias garantidas, sem atalhos pagos — apenas treino, concorrência real no plantel, decisões difíceis e as consequências de cada época.
            </p>

            <div className="flex flex-wrap items-center gap-3 mb-7">
              {saveSummary.exists ? (
                <>
                  <button
                    onClick={onContinue}
                    className="inline-flex items-center gap-2.5 px-6 py-3 rounded-md bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Continuar Carreira
                  </button>
                  <button
                    onClick={() => setMode('create')}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-md border border-white/15 bg-white/5 text-slate-100 font-medium text-sm hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Nova Carreira
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setMode('create')}
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-md bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Iniciar Carreira
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
              {!cloudUserEmail ? (
                <button
                  onClick={onSignInGoogle}
                  disabled={cloudBusy}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-md border border-white/15 bg-white/5 text-slate-200 font-medium text-sm hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Cloud className="w-4 h-4 text-emerald-400" />
                  {cloudBusy ? 'A ligar...' : 'Conta Google'}
                </button>
              ) : cloudMeta.exists ? (
                <button
                  onClick={onLoadCloud}
                  disabled={cloudBusy}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-md border border-emerald-500/45 bg-emerald-500/12 text-emerald-200 font-medium text-sm hover:bg-emerald-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Cloud className="w-4 h-4" />
                  {cloudBusy ? 'A carregar...' : 'Carregar da Nuvem'}
                </button>
              ) : null}
            </div>

            {cloudMessage && (
              <div className="text-xs text-amber-300 mb-4">{cloudMessage}</div>
            )}

            {(saveSummary.exists || (cloudUserEmail && cloudMeta.exists)) && (
              <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2 mb-6">
                {saveSummary.exists && (
                  <>
                    <span>Local:</span>
                    <span className="text-slate-200 font-medium">{saveSummary.playerName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{saveSummary.seasonLabel}</span>
                  </>
                )}
                {cloudUserEmail && cloudMeta.exists && (
                  <>
                    {saveSummary.exists && <span aria-hidden="true">|</span>}
                    <span className="text-emerald-400">Nuvem ({cloudUserEmail}):</span>
                    <span className="text-slate-200 font-medium">{cloudMeta.playerName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{cloudMeta.seasonLabel}</span>
                  </>
                )}
              </div>
            )}

            <div className="pt-6 border-t border-white/10 text-xs text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>Enter Iniciar</span>
              <span aria-hidden="true">·</span>
              <span>Clique nos menus para gerir treino, mercado e decisões</span>
              <span aria-hidden="true">·</span>
              <span>Salvaguarda automática local</span>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-3xl bg-[#0e151d]/92 border border-white/10 rounded-xl p-6 md:p-8 shadow-2xl">
            <div className="flex items-start justify-between gap-4 pb-5 mb-6 border-b border-white/10">
              <div>
                <h2 className="text-3xl font-display font-bold tracking-wide text-slate-100">
                  Ficha Inicial do Futebolista
                </h2>
                <p className="text-sm text-slate-400 mt-1">
                  Começas como profissional em início de carreira. O lugar no onze e a evolução conquistam-se em campo e nos treinos.
                </p>
              </div>
              <button
                onClick={() => setMode('title')}
                className="text-xs text-slate-400 hover:text-slate-100 px-3 py-1.5 rounded border border-white/10 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Voltar
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Nome completo
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={32}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Tomás Ribeiro"
                    className="w-full rounded-md bg-[#090f15] border border-white/12 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Idade inicial
                  </label>
                  <select
                    value={age}
                    onChange={(e) => setAge(Number(e.target.value))}
                    className="w-full rounded-md bg-[#090f15] border border-white/12 px-3.5 py-2.5 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none font-mono tabular-nums"
                  >
                    <option value={17}>17 anos</option>
                    <option value={18}>18 anos</option>
                    <option value={19}>19 anos</option>
                    <option value={20}>20 anos</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Nacionalidade
                  </label>
                  <input
                    type="text"
                    maxLength={24}
                    value={nationality}
                    onChange={(e) => setNationality(e.target.value)}
                    className="w-full rounded-md bg-[#090f15] border border-white/12 px-3.5 py-2.5 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Posição principal
                  </label>
                  <select
                    value={position}
                    onChange={(e) => setPosition(e.target.value as Position)}
                    className="w-full rounded-md bg-[#090f15] border border-white/12 px-3.5 py-2.5 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
                  >
                    {POSITIONS.map((p) => (
                      <option key={p} value={p}>
                        {p} — {POSITION_LABEL[p]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Pé preferido
                  </label>
                  <select
                    value={preferredFoot}
                    onChange={(e) => setPreferredFoot(e.target.value as PreferredFoot)}
                    className="w-full rounded-md bg-[#090f15] border border-white/12 px-3.5 py-2.5 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
                  >
                    {FEET.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-300 mb-2">
                  Ponto de partida da carreira
                </span>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {STARTING_PATHS.map((sp) => {
                    const active = startingProfile === sp.id;
                    return (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => setStartingProfile(sp.id)}
                        className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-500/12 border-emerald-500/70 text-slate-100'
                            : 'bg-[#090f15] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div className="font-semibold text-sm mb-1">{sp.title}</div>
                        <p className="text-xs text-slate-400 leading-relaxed">{sp.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-white/10">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Shield className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Clubes e emblemas originais inspirados na pirâmide competitiva portuguesa · Zero pay-to-win</span>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-md bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Assinar Primeiro Contrato
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
