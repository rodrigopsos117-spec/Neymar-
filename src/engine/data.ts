import {
  Agent,
  Club,
  DivisionId,
  Fixture,
  Manager,
  PlayerAttributes,
  Position,
  PositionGroup,
  SquadPlayer,
  SquadRole,
  StandingRow,
  TacticalSystem,
} from './types';
import { clamp, Rng } from './rng';

export const POSITION_GROUP: Record<Position, PositionGroup> = {
  GR: 'GR',
  DC: 'DEF',
  LD: 'DEF',
  LE: 'DEF',
  MD: 'MED',
  MC: 'MED',
  MO: 'MED',
  ED: 'AVA',
  EE: 'AVA',
  PL: 'AVA',
};

export const POSITION_LABEL: Record<Position, string> = {
  GR: 'Guarda-Redes',
  DC: 'Defesa-Central',
  LD: 'Lateral-Direito',
  LE: 'Lateral-Esquerdo',
  MD: 'Médio-Defensivo',
  MC: 'Médio-Centro',
  MO: 'Médio-Ofensivo',
  ED: 'Extremo-Direito',
  EE: 'Extremo-Esquerdo',
  PL: 'Ponta-de-Lança',
};

export const FIRST_NAMES = [
  'Tiago', 'Diogo', 'Gonçalo', 'Rafael', 'Pedro', 'Miguel', 'André', 'Bruno',
  'Rui', 'Nuno', 'João', 'Filipe', 'Tomás', 'Vasco', 'Afonso', 'Duarte',
  'Henrique', 'Martim', 'Francisco', 'Rodrigo', 'Bernardo', 'Daniel', 'Sérgio',
  'Hugo', 'Fábio', 'Carlos', 'Mateus', 'Lucas', 'Gabriel', 'Marco', 'Ivan',
  'Simão', 'Ricardo', 'Paulo', 'Cláudio', 'Lourenço', 'Inácio', 'Alexandre',
];

export const LAST_NAMES = [
  'Silva', 'Ferreira', 'Costa', 'Oliveira', 'Santos', 'Pereira', 'Rodrigues',
  'Martins', 'Sousa', 'Fernandes', 'Almeida', 'Pinto', 'Ribeiro', 'Carvalho',
  'Teixeira', 'Mendes', 'Lopes', 'Nunes', 'Gomes', 'Marques', 'Vieira',
  'Monteiro', 'Moreira', 'Cardoso', 'Rocha', 'Correia', 'Dias', 'Azevedo',
  'Pacheco', 'Nogueira', 'Fonseca', 'Bastos', 'Tavares', 'Barros', 'Figueiredo',
  'Magalhães', 'Coutinho', 'Sampaio', 'Baptista', 'Valente', 'Neves',
];

export const MANAGER_FIRST = [
  'Álvaro', 'Joaquim', 'Manuel', 'Vítor', 'José', 'António', 'Fernando',
  'Jorge', 'Luís', 'César', 'Hélio', 'Abel', 'Sérgio', 'Rui', 'Nélson', 'Jaime',
];

export const FOREIGN_NAMES = [
  'Mateo Silva', 'Iker Navarro', 'Tomasz Kowalski', 'Luka Horvat', 'Jules Laurent',
  'Samuel Mensah', 'Moussa Diallo', 'Elias Berg', 'Nico Rossi', 'Dario Petrov',
  'Emiliano Cruz', 'Youssef Benali', 'Jonas Lind', 'Bastian Meyer', 'Kofi Boateng',
];

export const TACTICAL_SYSTEMS: TacticalSystem[] = [
  '4-3-3 Posicional',
  '4-2-3-1 Transição',
  '4-4-2 Bloco Médio',
  '3-5-2 Pressão Alta',
  '4-1-4-1 Equilibrado',
];

export const AGENTS_DATA: Agent[] = [
  {
    id: 'ag-mendonca',
    name: 'Duarte Mendonça',
    agency: 'Atlântico Sports Gestão',
    style: 'Desportivo',
    commissionRate: 0.06,
    network: 54,
    trust: 62,
    description: 'Foca-se em clubes onde o atleta possa jogar regularmente e evoluir.',
  },
  {
    id: 'ag-vasques',
    name: 'Carla Vasques',
    agency: 'Norte & Associados',
    style: 'Financeiro',
    commissionRate: 0.09,
    network: 72,
    trust: 50,
    description: 'Especialista em renegociar salários e cláusulas de rescisão elevadas.',
  },
  {
    id: 'ag-branco',
    name: 'Hélder Branco',
    agency: 'Vértice Pro',
    style: 'Influente',
    commissionRate: 0.11,
    network: 86,
    trust: 44,
    description: 'Forte rede de contactos em clubes de topo, mas exige comissões altas e gosta de forçar saídas.',
  },
  {
    id: 'ag-tavares',
    name: 'Marta Tavares',
    agency: 'Equilíbrio Desportivo',
    style: 'Discreto',
    commissionRate: 0.05,
    network: 46,
    trust: 78,
    description: 'Relação próxima com direções e treinadores; raramente gera ruído na imprensa.',
  },
];

interface ClubTemplate {
  id: string;
  name: string;
  shortName: string;
  city: string;
  division: DivisionId;
  stadium: string;
  capacity: number;
  primaryColor: string;
  secondaryColor: string;
  reputation: number;
  objective: Club['objective'];
  budget: number;
  wageBudgetWeekly: number;
  facilities: number;
  crestStyle: Club['crestStyle'];
}

// Clubes originais inspirados na estrutura e geografia do futebol português (100% livres de marcas registadas)
export const CLUB_TEMPLATES: ClubTemplate[] = [
  // Primeira Divisão (16 clubes)
  { id: 'tagus', name: 'SC Tagus Lisboa', shortName: 'TAG', city: 'Lisboa', division: 'primeira', stadium: 'Estádio do Estuário', capacity: 58000, primaryColor: '#C81E1E', secondaryColor: '#FFFFFF', reputation: 86, objective: 'Título', budget: 42000000, wageBudgetWeekly: 580000, facilities: 92, crestStyle: 'shield' },
  { id: 'douro', name: 'FC Douro Invicta', shortName: 'DOU', city: 'Porto', division: 'primeira', stadium: 'Estádio da Ribeira', capacity: 50500, primaryColor: '#1D4ED8', secondaryColor: '#F8FAFC', reputation: 85, objective: 'Título', budget: 36000000, wageBudgetWeekly: 520000, facilities: 90, crestStyle: 'circle' },
  { id: 'verde-lisboa', name: 'Atlético Verde Alvalade', shortName: 'AVA', city: 'Lisboa', division: 'primeira', stadium: 'Estádio das Oliveiras', capacity: 49200, primaryColor: '#059669', secondaryColor: '#F8FAFC', reputation: 84, objective: 'Título', budget: 34000000, wageBudgetWeekly: 500000, facilities: 91, crestStyle: 'diamond' },
  { id: 'minho', name: 'SC Minho Real', shortName: 'MIN', city: 'Braga', division: 'primeira', stadium: 'Estádio da Encosta', capacity: 30000, primaryColor: '#B91C1C', secondaryColor: '#E2E8F0', reputation: 76, objective: 'Competições Europeias', budget: 18000000, wageBudgetWeekly: 280000, facilities: 84, crestStyle: 'shield' },
  { id: 'berco', name: 'Vitória do Berço', shortName: 'VBE', city: 'Guimarães', division: 'primeira', stadium: 'Estádio do Castelo', capacity: 29500, primaryColor: '#1E293B', secondaryColor: '#FFFFFF', reputation: 72, objective: 'Competições Europeias', budget: 12000000, wageBudgetWeekly: 210000, facilities: 79, crestStyle: 'banner' },
  { id: 'aveiro', name: 'Estrela de Aveiro', shortName: 'EAV', city: 'Aveiro', division: 'primeira', stadium: 'Estádio da Ria', capacity: 22000, primaryColor: '#D97706', secondaryColor: '#0F172A', reputation: 66, objective: 'Meio da Tabela', budget: 7500000, wageBudgetWeekly: 145000, facilities: 73, crestStyle: 'circle' },
  { id: 'setubal', name: 'União do Sado', shortName: 'SAD', city: 'Setúbal', division: 'primeira', stadium: 'Estádio do Bonfim Sul', capacity: 16500, primaryColor: '#047857', secondaryColor: '#FDE68A', reputation: 63, objective: 'Meio da Tabela', budget: 5400000, wageBudgetWeekly: 118000, facilities: 68, crestStyle: 'shield' },
  { id: 'faro', name: 'SC Costa Algarvia', shortName: 'CAL', city: 'Faro', division: 'primeira', stadium: 'Estádio das Dunas', capacity: 14200, primaryColor: '#0F172A', secondaryColor: '#F59E0B', reputation: 62, objective: 'Meio da Tabela', budget: 4900000, wageBudgetWeekly: 110000, facilities: 67, crestStyle: 'diamond' },
  { id: 'barcelos', name: 'GD Galo do Cávado', shortName: 'CAV', city: 'Barcelos', division: 'primeira', stadium: 'Estádio do Cávado', capacity: 12500, primaryColor: '#DC2626', secondaryColor: '#1E3A8A', reputation: 61, objective: 'Meio da Tabela', budget: 4600000, wageBudgetWeekly: 105000, facilities: 69, crestStyle: 'shield' },
  { id: 'vila-conde', name: 'Rio Atlântico FC', shortName: 'RAT', city: 'Vila do Conde', division: 'primeira', stadium: 'Estádio dos Arcos do Mar', capacity: 12000, primaryColor: '#065F46', secondaryColor: '#FFFFFF', reputation: 62, objective: 'Meio da Tabela', budget: 4800000, wageBudgetWeekly: 112000, facilities: 70, crestStyle: 'circle' },
  { id: 'estoril', name: 'CD Cascais Mar', shortName: 'CAS', city: 'Cascais', division: 'primeira', stadium: 'Estádio da Baía', capacity: 9000, primaryColor: '#EAB308', secondaryColor: '#1E3A8A', reputation: 60, objective: 'Meio da Tabela', budget: 4200000, wageBudgetWeekly: 98000, facilities: 71, crestStyle: 'banner' },
  { id: 'famalicao', name: 'FC Terras do Ave', shortName: 'AVE', city: 'V.N. Famalicão', division: 'primeira', stadium: 'Estádio Municipal do Ave', capacity: 8500, primaryColor: '#1E40AF', secondaryColor: '#F8FAFC', reputation: 63, objective: 'Meio da Tabela', budget: 6100000, wageBudgetWeekly: 122000, facilities: 74, crestStyle: 'diamond' },
  { id: 'madeira', name: 'CS Ilha Atlântica', shortName: 'ILA', city: 'Funchal', division: 'primeira', stadium: 'Estádio dos Barreiros Altos', capacity: 11200, primaryColor: '#991B1B', secondaryColor: '#15803D', reputation: 59, objective: 'Manutenção', budget: 3500000, wageBudgetWeekly: 85000, facilities: 66, crestStyle: 'shield' },
  { id: 'acores', name: 'CD Ponta Verde', shortName: 'PVE', city: 'Ponta Delgada', division: 'primeira', stadium: 'Estádio de São Miguel', capacity: 10800, primaryColor: '#B91C1C', secondaryColor: '#FFFFFF', reputation: 58, objective: 'Manutenção', budget: 3300000, wageBudgetWeekly: 82000, facilities: 64, crestStyle: 'circle' },
  { id: 'belem', name: 'CF Belém Restelo', shortName: 'BEL', city: 'Lisboa', division: 'primeira', stadium: 'Estádio do Cruzeiro', capacity: 19800, primaryColor: '#2563EB', secondaryColor: '#FFFFFF', reputation: 57, objective: 'Manutenção', budget: 2900000, wageBudgetWeekly: 76000, facilities: 63, crestStyle: 'shield' },
  { id: 'vizela', name: 'UD Vale do Tâmega', shortName: 'TAM', city: 'Amarante', division: 'primeira', stadium: 'Estádio das Termas', capacity: 7600, primaryColor: '#0284C7', secondaryColor: '#0F172A', reputation: 55, objective: 'Manutenção', budget: 2600000, wageBudgetWeekly: 70000, facilities: 60, crestStyle: 'banner' },

  // Segunda Divisão (12 clubes)
  { id: 'coimbra', name: 'Académico do Mondego', shortName: 'MON', city: 'Coimbra', division: 'segunda', stadium: 'Estádio dos Estudantes', capacity: 25000, primaryColor: '#1E293B', secondaryColor: '#E2E8F0', reputation: 54, objective: 'Subida de Divisão', budget: 1900000, wageBudgetWeekly: 58000, facilities: 66, crestStyle: 'shield' },
  { id: 'leiria', name: 'União do Lis', shortName: 'LIS', city: 'Leiria', division: 'segunda', stadium: 'Estádio da Muralha', capacity: 23800, primaryColor: '#DC2626', secondaryColor: '#FFFFFF', reputation: 53, objective: 'Subida de Divisão', budget: 1750000, wageBudgetWeekly: 54000, facilities: 65, crestStyle: 'diamond' },
  { id: 'viseu', name: 'CD Viriato Beira', shortName: 'VIR', city: 'Viseu', division: 'segunda', stadium: 'Estádio do Planalto', capacity: 9000, primaryColor: '#0F172A', secondaryColor: '#F59E0B', reputation: 51, objective: 'Subida de Divisão', budget: 1450000, wageBudgetWeekly: 46000, facilities: 61, crestStyle: 'shield' },
  { id: 'feirense', name: 'CD Castelo da Feira', shortName: 'FEI', city: 'Sta. Maria da Feira', division: 'segunda', stadium: 'Estádio das Torres', capacity: 7200, primaryColor: '#1D4ED8', secondaryColor: '#FFFFFF', reputation: 49, objective: 'Meio da Tabela', budget: 1100000, wageBudgetWeekly: 38000, facilities: 58, crestStyle: 'circle' },
  { id: 'chaves', name: 'GD Transmontano', shortName: 'TRM', city: 'Chaves', division: 'segunda', stadium: 'Estádio Municipal Norte', capacity: 8400, primaryColor: '#991B1B', secondaryColor: '#1D4ED8', reputation: 50, objective: 'Subida de Divisão', budget: 1250000, wageBudgetWeekly: 42000, facilities: 59, crestStyle: 'banner' },
  { id: 'tondela', name: 'CD Serra do Caramulo', shortName: 'CAR', city: 'Tondela', division: 'segunda', stadium: 'Estádio do Pinhal', capacity: 5500, primaryColor: '#15803D', secondaryColor: '#EAB308', reputation: 48, objective: 'Meio da Tabela', budget: 980000, wageBudgetWeekly: 35000, facilities: 57, crestStyle: 'shield' },
  { id: 'mafra', name: 'CD Convento Oeste', shortName: 'OES', city: 'Mafra', division: 'segunda', stadium: 'Estádio do Oeste', capacity: 4500, primaryColor: '#CA8A04', secondaryColor: '#15803D', reputation: 46, objective: 'Meio da Tabela', budget: 880000, wageBudgetWeekly: 31000, facilities: 56, crestStyle: 'circle' },
  { id: 'penafiel', name: 'FC Encosta do Sousa', shortName: 'SOU', city: 'Penafiel', division: 'segunda', stadium: 'Estádio do Vale', capacity: 5800, primaryColor: '#B91C1C', secondaryColor: '#0F172A', reputation: 47, objective: 'Meio da Tabela', budget: 910000, wageBudgetWeekly: 32000, facilities: 55, crestStyle: 'diamond' },
  { id: 'leixoes', name: 'SC Porto de Mar', shortName: 'PDM', city: 'Matosinhos', division: 'segunda', stadium: 'Estádio dos Pescadores', capacity: 9700, primaryColor: '#DC2626', secondaryColor: '#F8FAFC', reputation: 48, objective: 'Meio da Tabela', budget: 950000, wageBudgetWeekly: 34000, facilities: 56, crestStyle: 'banner' },
  { id: 'covilha', name: 'SC Serra da Estrela', shortName: 'SER', city: 'Covilhã', division: 'segunda', stadium: 'Estádio da Neve', capacity: 6100, primaryColor: '#166534', secondaryColor: '#FFFFFF', reputation: 44, objective: 'Manutenção', budget: 720000, wageBudgetWeekly: 27000, facilities: 52, crestStyle: 'shield' },
  { id: 'oliveirense', name: 'UD Oliveira Azul', shortName: 'OLV', city: 'Oliveira de Azeméis', division: 'segunda', stadium: 'Estádio Carlos Norte', capacity: 4000, primaryColor: '#1D4ED8', secondaryColor: '#DC2626', reputation: 43, objective: 'Manutenção', budget: 660000, wageBudgetWeekly: 25000, facilities: 50, crestStyle: 'circle' },
  { id: 'alverca', name: 'FC Ribatejo Tejo', shortName: 'RIB', city: 'Vila Franca', division: 'segunda', stadium: 'Estádio das Lezírias', capacity: 6800, primaryColor: '#B91C1C', secondaryColor: '#1E40AF', reputation: 46, objective: 'Meio da Tabela', budget: 890000, wageBudgetWeekly: 33000, facilities: 58, crestStyle: 'diamond' },
];

export function generatePersonName(rng: Rng, allowForeign = true): { name: string; nationality: string } {
  if (allowForeign && rng.chance(0.24)) {
    return { name: rng.pick(FOREIGN_NAMES), nationality: rng.pick(['Espanha', 'Brasil', 'França', 'Polónia', 'Croácia', 'Suécia', 'Senegal', 'Gana']) };
  }
  return { name: `${rng.pick(FIRST_NAMES)} ${rng.pick(LAST_NAMES)}`, nationality: 'Portugal' };
}

export function generateManager(rng: Rng, clubRep: number): Manager {
  const styles: Manager['style'][] = [
    'Posse e Construção',
    'Transição Rápida',
    'Pressão Alta',
    'Solidez Defensiva',
    'Valorização da Formação',
  ];
  return {
    id: `mgr-${rng.int(10000, 99999)}`,
    name: `${rng.pick(MANAGER_FIRST)} ${rng.pick(LAST_NAMES)}`,
    nationality: rng.chance(0.85) ? 'Portugal' : rng.pick(['Espanha', 'Itália', 'Argentina']),
    age: rng.int(36, 62),
    system: rng.pick(TACTICAL_SYSTEMS),
    style: rng.pick(styles),
    youthPreference: rng.int(25, 88),
    patience: rng.int(28, 85),
    strictness: rng.int(30, 90),
    jobSecurity: clamp(rng.int(62, 86), 40, 95),
    reputation: clamp(clubRep + rng.int(-6, 6), 30, 94),
  };
}

export function calculateOverall(attrs: PlayerAttributes, pos: Position): number {
  const weights: Record<PositionGroup, Partial<Record<keyof PlayerAttributes, number>>> = {
    GR: { reflexos: 0.30, jogoMaos: 0.25, posicionamento: 0.16, compostura: 0.10, passe: 0.08, agilidade: 0.11 },
    DEF: { desarme: 0.18, marcacao: 0.18, cabecamento: 0.11, posicionamento: 0.15, forca: 0.12, velocidade: 0.09, passe: 0.09, decisoes: 0.08 },
    MED: { passe: 0.18, visaoJogo: 0.15, controloBola: 0.14, decisoes: 0.12, resistencia: 0.11, trabalhoEquipa: 0.10, posicionamento: 0.10, desarme: 0.10 },
    AVA: { finalizacao: 0.20, velocidade: 0.14, aceleracao: 0.11, drible: 0.14, controloBola: 0.12, posicionamento: 0.11, compostura: 0.10, cabecamento: 0.08 },
  };
  const group = POSITION_GROUP[pos];
  const w = weights[group];
  let sum = 0;
  let totalW = 0;
  for (const [k, weight] of Object.entries(w) as [keyof PlayerAttributes, number][]) {
    sum += attrs[k] * weight;
    totalW += weight;
  }
  return clamp(Math.round(sum / (totalW || 1)), 35, 97);
}

export function generateAttributesForPosition(
  rng: Rng,
  pos: Position,
  targetOvr: number
): PlayerAttributes {
  const base = () => clamp(Math.round(targetOvr + rng.range(-9, 9)), 28, 94);
  const group = POSITION_GROUP[pos];
  const attrs: PlayerAttributes = {
    finalizacao: base(),
    passe: base(),
    controloBola: base(),
    drible: base(),
    cruzamento: base(),
    desarme: base(),
    marcacao: base(),
    cabecamento: base(),
    velocidade: base(),
    aceleracao: base(),
    resistencia: base(),
    forca: base(),
    agilidade: base(),
    posicionamento: base(),
    visaoJogo: base(),
    decisoes: base(),
    compostura: base(),
    trabalhoEquipa: base(),
    lideranca: clamp(Math.round(targetOvr - 6 + rng.range(-10, 12)), 25, 90),
    reflexos: group === 'GR' ? clamp(Math.round(targetOvr + rng.range(-3, 5)), 35, 95) : rng.int(12, 32),
    jogoMaos: group === 'GR' ? clamp(Math.round(targetOvr + rng.range(-4, 4)), 35, 95) : rng.int(12, 30),
  };

  if (group === 'AVA') {
    attrs.finalizacao = clamp(attrs.finalizacao + rng.int(4, 10), 30, 95);
    attrs.velocidade = clamp(attrs.velocidade + rng.int(2, 7), 30, 95);
    attrs.desarme = clamp(attrs.desarme - rng.int(10, 18), 20, 70);
    attrs.marcacao = clamp(attrs.marcacao - rng.int(10, 18), 20, 68);
  } else if (group === 'MED') {
    attrs.passe = clamp(attrs.passe + rng.int(4, 9), 35, 95);
    attrs.visaoJogo = clamp(attrs.visaoJogo + rng.int(3, 8), 35, 95);
    attrs.resistencia = clamp(attrs.resistencia + rng.int(3, 7), 35, 95);
  } else if (group === 'DEF') {
    attrs.desarme = clamp(attrs.desarme + rng.int(4, 10), 35, 95);
    attrs.marcacao = clamp(attrs.marcacao + rng.int(4, 10), 35, 95);
    attrs.forca = clamp(attrs.forca + rng.int(2, 7), 35, 95);
    attrs.finalizacao = clamp(attrs.finalizacao - rng.int(12, 22), 18, 65);
  } else {
    attrs.finalizacao = rng.int(14, 30);
    attrs.desarme = rng.int(16, 36);
    attrs.marcacao = rng.int(16, 34);
    attrs.drible = rng.int(18, 42);
  }
  return attrs;
}

const SQUAD_POSITIONS: Position[] = [
  'GR', 'GR',
  'DC', 'DC', 'DC', 'DC',
  'LD', 'LD', 'LE', 'LE',
  'MD', 'MD', 'MC', 'MC', 'MC', 'MO',
  'ED', 'EE', 'PL', 'PL', 'PL',
];

export function generateSquadPlayer(
  rng: Rng,
  clubId: string,
  idx: number,
  pos: Position,
  clubRep: number,
  tierOffset: number
): SquadPlayer {
  const { name, nationality } = generatePersonName(rng, clubRep >= 60);
  const age = rng.int(18, 34);
  const overall = clamp(Math.round(clubRep - 4 + tierOffset + rng.range(-5, 6)), 40, 88);
  const potBoost = age <= 21 ? rng.int(5, 16) : age <= 24 ? rng.int(2, 8) : rng.int(0, 2);
  const potential = clamp(overall + potBoost, overall, 93);
  const baseWage = Math.round(Math.pow(Math.max(0.5, overall - 30), 2.15) * (clubRep / 60) * 1.45);
  const value = Math.round(
    Math.pow(Math.max(1, overall - 35), 2.65) * 260 * (age <= 23 ? 1.45 : age >= 31 ? 0.55 : 1)
  );
  const role: SquadRole =
    tierOffset >= 2 ? 'Titular Indiscutível' : tierOffset >= 0 ? 'Titular' : tierOffset >= -3 ? 'Rotação' : 'Banco / Suplente';
  return {
    id: `${clubId}-p-${idx}-${rng.int(100, 999)}`,
    name,
    age,
    nationality,
    position: pos,
    overall,
    potential,
    form: rng.int(52, 76),
    condition: rng.int(86, 100),
    morale: rng.int(60, 84),
    role,
    wage: Math.max(450, Math.round(baseWage / 50) * 50),
    marketValue: Math.max(25000, Math.round(value / 10000) * 10000),
    contractMonths: rng.int(8, 42),
    goals: 0,
    assists: 0,
    appearances: 0,
    ratingSum: 0,
    injuredDays: 0,
  };
}

export function generateInitialClubs(rng: Rng): Club[] {
  return CLUB_TEMPLATES.map((tpl) => {
    const squad: SquadPlayer[] = SQUAD_POSITIONS.map((pos, idx) => {
      // realistic depth chart: first at each slot is stronger than backup
      const isStarterSlot = idx === 0 || idx === 2 || idx === 3 || idx === 6 || idx === 8 || idx === 10 || idx === 12 || idx === 13 || idx === 16 || idx === 17 || idx === 18;
      const isBackup = idx === 1 || idx === 5 || idx === 7 || idx === 9 || idx === 11 || idx === 15 || idx === 20;
      const offset = isStarterSlot ? 3 : isBackup ? -3 : 0;
      return generateSquadPlayer(rng, tpl.id, idx, pos, tpl.reputation, offset);
    });

    return {
      ...tpl,
      manager: generateManager(rng, tpl.reputation),
      squad,
      form: [],
      fanPatience: rng.int(55, 82),
    };
  });
}

// Round-robin fixture generator (ida e volta)
export function generateDivisionFixtures(
  clubIds: string[],
  division: DivisionId,
  startDateIso: string
): Fixture[] {
  const teams = [...clubIds];
  const n = teams.length;
  const half = n - 1;
  const fixtures: Fixture[] = [];
  const startDate = new Date(startDateIso + 'T12:00:00Z');
  const competition = division === 'primeira' ? 'Primeira Divisão' : 'Segunda Divisão';

  const addDays = (base: Date, days: number) => {
    const d = new Date(base.getTime());
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
  };

  // First half
  for (let r = 0; r < half; r++) {
    const roundDate = addDays(startDate, r * 7 + (r >= 10 ? 7 : 0));
    for (let i = 0; i < n / 2; i++) {
      const home = teams[i];
      const away = teams[n - 1 - i];
      const flip = r % 2 === 1 && i === 0;
      fixtures.push({
        id: `${division}-r${r + 1}-${i}`,
        competition,
        division,
        round: r + 1,
        date: roundDate,
        homeClubId: flip ? away : home,
        awayClubId: flip ? home : away,
        played: false,
      });
    }
    // Rotate keeping index 0 fixed
    const last = teams.pop()!;
    teams.splice(1, 0, last);
  }

  // Second half (reversed venues)
  const firstHalfCount = fixtures.length;
  for (let idx = 0; idx < firstHalfCount; idx++) {
    const f = fixtures[idx];
    const round = f.round + half;
    const roundDate = addDays(startDate, (round - 1) * 7 + (round >= 11 ? 7 : 0) + (round >= 20 ? 14 : 0));
    fixtures.push({
      id: `${division}-r${round}-${idx}`,
      competition,
      division,
      round,
      date: roundDate,
      homeClubId: f.awayClubId,
      awayClubId: f.homeClubId,
      played: false,
    });
  }

  return fixtures.sort((a, b) => a.date.localeCompare(b.date));
}

export function createInitialStandings(clubs: Club[]): Record<DivisionId, StandingRow[]> {
  const build = (div: DivisionId): StandingRow[] =>
    clubs
      .filter((c) => c.division === div)
      .map((c) => ({
        clubId: c.id,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        gf: 0,
        ga: 0,
        gd: 0,
        points: 0,
        form: [],
      }));

  return {
    primeira: build('primeira'),
    segunda: build('segunda'),
  };
}

export function sortStandings(rows: StandingRow[]): StandingRow[] {
  return [...rows].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.gd !== a.gd) return b.gd - a.gd;
    if (b.gf !== a.gf) return b.gf - a.gf;
    return a.clubId.localeCompare(b.clubId);
  });
}
