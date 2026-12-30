import {
  Club,
  Position,
  ReputationLevel,
  SquadRole,
  TacticalSystem,
  UserPlayer,
} from './types';
import { clamp } from './rng';
import { POSITION_GROUP } from './data';

export function formatCurrency(amount: number, compact = false): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (compact) {
    if (abs >= 1_000_000) {
      return `${sign}${(abs / 1_000_000).toFixed(abs >= 10_000_000 ? 1 : 2)} M€`;
    }
    if (abs >= 1_000) {
      return `${sign}${Math.round(abs / 1_000)} mil €`;
    }
  }
  return `${sign}${Math.round(amount).toLocaleString('pt-PT')} €`;
}

export function formatDatePt(isoDate: string): string {
  const d = new Date(isoDate + 'T12:00:00Z');
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('pt-PT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatShortDatePt(isoDate: string): string {
  const d = new Date(isoDate + 'T12:00:00Z');
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('pt-PT', {
    day: '2-digit',
    month: '2-digit',
  });
}

export function getReputationLabel(rep: number): ReputationLevel {
  if (rep >= 82) return 'Referência Europeia';
  if (rep >= 66) return 'Internacional';
  if (rep >= 48) return 'Nacional';
  if (rep >= 28) return 'Regional';
  return 'Local';
}

export function calculatePlayerMarketValue(player: UserPlayer): number {
  const base = Math.pow(Math.max(1, player.overall - 36), 2.75) * 240;
  const ageFactor =
    player.age <= 19
      ? 1.55
      : player.age <= 22
        ? 1.42
        : player.age <= 25
          ? 1.2
          : player.age <= 28
            ? 1.0
            : player.age <= 31
              ? 0.72
              : 0.4;
  const formAvg =
    player.recentRatings.length > 0
      ? player.recentRatings.reduce((a, b) => a + b, 0) / player.recentRatings.length
      : 6.5;
  const formFactor = clamp(0.75 + (formAvg - 6.0) * 0.2, 0.65, 1.45);
  const contractFactor = clamp(0.65 + (player.contract.monthsRemaining / 36) * 0.45, 0.4, 1.15);
  const repFactor = 0.75 + (player.reputation / 100) * 0.65;
  return Math.max(25000, Math.round((base * ageFactor * formFactor * contractFactor * repFactor) / 5000) * 5000);
}

export function estimateRealisticWage(overall: number, clubRep: number): number {
  const raw = Math.pow(Math.max(0.8, overall - 32), 2.08) * (clubRep / 62) * 1.4;
  return Math.max(450, Math.round(raw / 50) * 50);
}

export function evaluateTacticalFit(position: Position, system: TacticalSystem): number {
  const map: Record<TacticalSystem, Position[]> = {
    '4-3-3 Posicional': ['GR', 'DC', 'LD', 'LE', 'MD', 'MC', 'ED', 'EE', 'PL'],
    '4-2-3-1 Transição': ['GR', 'DC', 'LD', 'LE', 'MD', 'MO', 'ED', 'EE', 'PL'],
    '4-4-2 Bloco Médio': ['GR', 'DC', 'LD', 'LE', 'MC', 'ED', 'EE', 'PL'],
    '3-5-2 Pressão Alta': ['GR', 'DC', 'MD', 'MC', 'MO', 'LD', 'LE', 'PL'],
    '4-1-4-1 Equilibrado': ['GR', 'DC', 'LD', 'LE', 'MD', 'MC', 'ED', 'EE', 'PL'],
  };
  if (map[system].includes(position)) return 1.0;
  const group = POSITION_GROUP[position];
  if (group === 'MED' || group === 'AVA') return 0.84;
  return 0.78;
}

export function evaluateSquadRole(player: UserPlayer, club: Club): SquadRole {
  const peers = club.squad.filter((p) => p.position === player.position && p.injuredDays <= 0);
  const bestPeer = peers.sort((a, b) => b.overall - a.overall)[0];
  const avgForm =
    player.recentRatings.length > 0
      ? player.recentRatings.reduce((a, b) => a + b, 0) / player.recentRatings.length
      : 6.4;

  const fit = evaluateTacticalFit(player.position, club.manager.system);
  const youthBonus =
    player.age <= 21 ? ((club.manager.youthPreference - 45) / 100) * 3.5 : 0;
  const effectiveScore =
    player.overall * fit +
    (player.relationships.treinador - 55) * 0.08 +
    (avgForm - 6.5) * 3.0 +
    (player.condition - 80) * 0.05 +
    youthBonus;

  const peerScore = bestPeer ? bestPeer.overall + (bestPeer.form - 60) * 0.08 : player.overall - 6;
  const delta = effectiveScore - peerScore;

  if (player.transferListed && player.relationships.treinador < 45) return 'Dispensável';
  if (delta >= 3.5 && player.relationships.treinador >= 50) return 'Titular Indiscutível';
  if (delta >= -1.0) return 'Titular';
  if (delta >= -4.8) return 'Rotação';
  if (player.age <= 20 && player.relationships.treinador >= 42) return 'Jovem da Formação';
  return 'Banco / Suplente';
}

export function getScoutPotentialRange(potentialCap: number, currentOverall: number): string {
  // Never reveal exact hidden ceiling — give realistic scout qualitative band
  const gap = potentialCap - currentOverall;
  if (gap >= 16) return 'Projeção muito elevada';
  if (gap >= 10) return 'Margem de crescimento forte';
  if (gap >= 5) return 'Evolução moderada possível';
  if (gap >= 2) return 'Próximo do teto competitivo';
  return 'Maturidade atingida';
}

export function getClubAverageOverall(club: Club): number {
  if (club.squad.length === 0) return 55;
  const sorted = [...club.squad].sort((a, b) => b.overall - a.overall).slice(0, 14);
  return Math.round(sorted.reduce((sum, p) => sum + p.overall, 0) / sorted.length);
}
