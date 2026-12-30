import {
  Club,
  Fixture,
  Injury,
  LiveMatchState,
  MatchEvent,
  MatchKeyMoment,
  MatchStats,
  Position,
  UserPlayer,
} from './types';
import { clamp, Rng, round1, round2 } from './rng';
import { POSITION_GROUP } from './data';
import { evaluateTacticalFit, getClubAverageOverall } from './economy';

function getClubAttackDefense(club: Club, isHome: boolean): { attack: number; defense: number; mid: number } {
  const top = [...club.squad].filter((p) => p.injuredDays <= 0);
  const avgGroup = (groups: ('GR' | 'DEF' | 'MED' | 'AVA')[]) => {
    const filtered = top.filter((p) => groups.includes(POSITION_GROUP[p.position]));
    if (filtered.length === 0) return getClubAverageOverall(club);
    const best = filtered.sort((a, b) => b.overall - a.overall).slice(0, 4);
    const avg = best.reduce((s, p) => s + p.overall + (p.form - 60) * 0.06, 0) / best.length;
    return avg;
  };
  const homeBonus = isHome ? 2.6 : 0;
  return {
    attack: avgGroup(['AVA']) + homeBonus,
    mid: avgGroup(['MED']) + homeBonus * 0.7,
    defense: avgGroup(['GR', 'DEF']) + homeBonus * 0.8,
  };
}

function pickScorerName(rng: Rng, club: Club): { name: string; assist?: string } {
  const fit = club.squad.filter((p) => p.injuredDays <= 0);
  const attackers = fit.filter((p) => POSITION_GROUP[p.position] === 'AVA');
  const mids = fit.filter((p) => POSITION_GROUP[p.position] === 'MED');
  const defs = fit.filter((p) => POSITION_GROUP[p.position] === 'DEF');

  let scorerPool = attackers.length ? attackers : fit;
  const roll = rng.next();
  if (roll > 0.56 && mids.length) scorerPool = mids;
  else if (roll > 0.86 && defs.length) scorerPool = defs;

  const scorer = rng.pick(scorerPool);
  const assistCandidates = fit.filter((p) => p.id !== scorer.id && POSITION_GROUP[p.position] !== 'GR');
  const assist = assistCandidates.length && rng.chance(0.68) ? rng.pick(assistCandidates).name : undefined;
  return { name: scorer.name, assist };
}

function createEmptyStats(): MatchStats {
  return {
    possessionHome: 50,
    shotsHome: 0,
    shotsAway: 0,
    onTargetHome: 0,
    onTargetAway: 0,
    xgHome: 0,
    xgAway: 0,
    foulsHome: 0,
    foulsAway: 0,
    yellowHome: 0,
    yellowAway: 0,
    redHome: 0,
    redAway: 0,
    cornersHome: 0,
    cornersAway: 0,
  };
}

// Fast realistic simulation for autonomous league fixtures (zero bias toward user club)
export function simulateAutonomousMatch(
  rng: Rng,
  fixture: Fixture,
  home: Club,
  away: Club
): Fixture {
  const hStrength = getClubAttackDefense(home, true);
  const aStrength = getClubAttackDefense(away, false);

  const midDiff = hStrength.mid - aStrength.mid;
  const possessionHome = clamp(Math.round(50 + midDiff * 0.9 + rng.range(-5, 5)), 32, 68);

  const hExpected = clamp(1.38 + (hStrength.attack - aStrength.defense) * 0.055 + (midDiff * 0.015), 0.35, 3.6);
  const aExpected = clamp(1.08 + (aStrength.attack - hStrength.defense) * 0.055 - (midDiff * 0.015), 0.25, 3.2);

  // Sample goals via Poisson approximation
  const samplePoisson = (lambda: number) => {
    const L = Math.exp(-lambda);
    let k = 0;
    let p = 1;
    do {
      k++;
      p *= rng.next();
    } while (p > L && k < 8);
    return Math.min(7, k - 1);
  };

  const homeGoals = samplePoisson(hExpected);
  const awayGoals = samplePoisson(aExpected);

  const stats = createEmptyStats();
  stats.possessionHome = possessionHome;
  stats.shotsHome = clamp(Math.round(homeGoals * 2.5 + hExpected * 4.8 + rng.range(-2, 4)), homeGoals + 2, 26);
  stats.shotsAway = clamp(Math.round(awayGoals * 2.5 + aExpected * 4.8 + rng.range(-2, 4)), awayGoals + 2, 24);
  stats.onTargetHome = clamp(Math.round(homeGoals + (stats.shotsHome - homeGoals) * rng.range(0.25, 0.45)), homeGoals, stats.shotsHome);
  stats.onTargetAway = clamp(Math.round(awayGoals + (stats.shotsAway - awayGoals) * rng.range(0.25, 0.45)), awayGoals, stats.shotsAway);
  stats.xgHome = round2(clamp(hExpected + rng.range(-0.35, 0.45), 0.15, 4.2));
  stats.xgAway = round2(clamp(aExpected + rng.range(-0.35, 0.45), 0.15, 3.8));
  stats.foulsHome = rng.int(8, 17);
  stats.foulsAway = rng.int(8, 18);
  stats.yellowHome = rng.int(0, 4);
  stats.yellowAway = rng.int(0, 4);
  stats.redHome = rng.chance(0.05) ? 1 : 0;
  stats.redAway = rng.chance(0.06) ? 1 : 0;
  stats.cornersHome = rng.int(2, 10);
  stats.cornersAway = rng.int(1, 9);

  const events: MatchEvent[] = [
    { minute: 1, type: 'inicio', clubId: home.id, playerName: '', description: `Início do encontro no ${home.stadium}.` },
  ];

  const goalMinutes: { min: number; side: 'home' | 'away' }[] = [];
  for (let i = 0; i < homeGoals; i++) goalMinutes.push({ min: rng.int(4, 90), side: 'home' });
  for (let i = 0; i < awayGoals; i++) goalMinutes.push({ min: rng.int(4, 90), side: 'away' });
  goalMinutes.sort((a, b) => a.min - b.min);

  for (const gm of goalMinutes) {
    const club = gm.side === 'home' ? home : away;
    const { name, assist } = pickScorerName(rng, club);
    events.push({
      minute: gm.min,
      type: 'golo',
      clubId: club.id,
      playerName: name,
      assistName: assist,
      description: assist
        ? `Golo de ${name} (${club.shortName}), com assistência de ${assist}.`
        : `Golo de ${name} (${club.shortName}).`,
    });
  }

  for (let i = 0; i < stats.yellowHome; i++) {
    const p = rng.pick(home.squad);
    events.push({ minute: rng.int(12, 88), type: 'amarelo', clubId: home.id, playerName: p.name, description: `Cartão amarelo para ${p.name} (${home.shortName}).` });
  }
  for (let i = 0; i < stats.yellowAway; i++) {
    const p = rng.pick(away.squad);
    events.push({ minute: rng.int(12, 88), type: 'amarelo', clubId: away.id, playerName: p.name, description: `Cartão amarelo para ${p.name} (${away.shortName}).` });
  }
  events.push({ minute: 90, type: 'fim', clubId: home.id, playerName: '', description: `Final da partida: ${home.name} ${homeGoals}–${awayGoals} ${away.name}.` });
  events.sort((a, b) => a.minute - b.minute);

  return {
    ...fixture,
    played: true,
    homeGoals,
    awayGoals,
    events,
    stats,
  };
}

export function createLiveMatchState(
  rng: Rng,
  fixture: Fixture,
  home: Club,
  away: Club,
  player: UserPlayer
): LiveMatchState {
  const isHome = fixture.homeClubId === player.clubId;
  const userClub = isHome ? home : away;
  const fit = evaluateTacticalFit(player.position, userClub.manager.system);

  // Determine honestly if player starts, is on bench, or isn't called up
  let userStatus: LiveMatchState['userStatus'] = 'Banco / Suplente' as unknown as LiveMatchState['userStatus'];
  if (player.injury) {
    userStatus = 'Lesionado';
  } else if (player.suspendedMatches > 0) {
    userStatus = 'Não Convocado';
  } else {
    const startChance = (() => {
      let base = 0.2;
      if (player.currentRole === 'Titular Indiscutível') base = 0.92;
      else if (player.currentRole === 'Titular') base = 0.72;
      else if (player.currentRole === 'Rotação') base = 0.42;
      else if (player.currentRole === 'Jovem da Formação') base = 0.18;
      else if (player.currentRole === 'Banco / Suplente') base = 0.1;
      else base = 0.04;

      if (player.condition < 62) base -= 0.35;
      else if (player.condition < 74) base -= 0.15;
      base += (player.relationships.treinador - 55) * 0.004;
      base += (fit - 0.9) * 0.5;
      return clamp(base, 0.02, 0.96);
    })();

    const benchChance = (() => {
      if (player.currentRole === 'Dispensável') return 0.25;
      if (player.condition < 50) return 0.15;
      return 0.88;
    })();

    if (rng.chance(startChance)) userStatus = 'Titular';
    else if (rng.chance(benchChance)) userStatus = 'Suplente';
    else userStatus = 'Não Convocado';
  }

  const hStr = getClubAttackDefense(home, true);
  const aStr = getClubAttackDefense(away, false);
  const midDiff = hStr.mid - aStr.mid;

  const initialMessage =
    userStatus === 'Titular'
      ? `${userClub.manager.name} escolheu-te para o onze inicial.`
      : userStatus === 'Suplente'
        ? `Começas no banco de suplentes. Prepara-te caso o treinador chame por ti.`
        : userStatus === 'Lesionado'
          ? `Estás entregue ao departamento médico e acompanhas o jogo da bancada.`
          : `Ficaste fora da convocatória para este encontro.`;

  return {
    fixtureId: fixture.id,
    competition: fixture.competition,
    round: fixture.round,
    homeClubId: home.id,
    awayClubId: away.id,
    userClubId: player.clubId,
    isHome,
    minute: 0,
    phase: 'pre_jogo',
    homeGoals: 0,
    awayGoals: 0,
    ballZone: 50,
    momentum: clamp(Math.round(midDiff * 0.7), -20, 20),
    events: [
      {
        minute: 0,
        type: 'inicio',
        clubId: home.id,
        playerName: '',
        description: `${home.name} vs ${away.name} · ${home.stadium}. ${initialMessage}`,
      },
    ],
    stats: {
      ...createEmptyStats(),
      possessionHome: clamp(Math.round(50 + midDiff * 0.8), 35, 65),
    },
    userStatus,
    userEnergy: clamp(Math.round(player.condition), 45, 100),
    userMinutesPlayed: 0,
    userRating: 6.4,
    userGoals: 0,
    userAssists: 0,
    userShots: 0,
    userOnTarget: 0,
    userXg: 0,
    userPassesAttempted: 0,
    userPassesCompleted: 0,
    userTacklesWon: 0,
    userTacklesAttempted: 0,
    userYellows: 0,
    userRed: false,
    userInjured: null,
    pendingMoment: null,
    lastActionFeedback: null,
    speed: 2,
    autoPausedForHalfTime: false,
    tacticalPosture: 'Equilibrada',
  };
}

function buildKeyMoment(rng: Rng, position: Position, minute: number, opponentShort: string, isTrailing: boolean): MatchKeyMoment {
  const group = POSITION_GROUP[position];

  if (group === 'GR') {
    return {
      id: `mom-${minute}-${rng.int(100, 999)}`,
      minute,
      zone: 'defesa',
      title: `Ameaça direta na grande área (${opponentShort})`,
      description: `O avançado do ${opponentShort} rompe a linha defensiva e surge isolado. Tens uma fração de segundo para decidir.`,
      choices: [
        { id: 'c1', label: 'Sair rápido aos pés', riskLabel: 'Alto', attributeHint: 'Reflexos · Decisões', energyCost: 6, kind: 'entrada_decisiva' },
        { id: 'c2', label: 'Manter posição e fechar ângulo', riskLabel: 'Baixo', attributeHint: 'Posicionamento · Compostura', energyCost: 3, kind: 'conter' },
        { id: 'c3', label: 'Após defesa, lançar contra-ataque', riskLabel: 'Médio', attributeHint: 'Passe · Visão de Jogo', energyCost: 4, kind: 'reposicao_rapida' },
      ],
    };
  }

  if (group === 'DEF') {
    return rng.chance(0.55)
      ? {
          id: `mom-${minute}-${rng.int(100, 999)}`,
          minute,
          zone: 'defesa',
          title: `Transição perigosa do ${opponentShort}`,
          description: `Um extremo adversário recebe em velocidade no teu corredor com apoio por dentro.`,
          choices: [
            { id: 'c1', label: 'Tentar desarme imediato', riskLabel: 'Alto', attributeHint: 'Desarme · Aceleração', energyCost: 6, kind: 'entrada_decisiva' },
            { id: 'c2', label: 'Conter e empurrar para a linha', riskLabel: 'Baixo', attributeHint: 'Marcação · Posicionamento', energyCost: 4, kind: 'conter' },
            { id: 'c3', label: 'Fazer falta tática e travar jogada', riskLabel: 'Alto', attributeHint: 'Decisões · Risco de cartão', energyCost: 3, kind: 'falta_tatica' },
          ],
        }
      : {
          id: `mom-${minute}-${rng.int(100, 999)}`,
          minute,
          zone: 'meio',
          title: 'Saída de bola sob pressão',
          description: `Dois adversários pressionam a tua linha defensiva. O médio-defensivo oferece apoio curto e o extremo pede em profundidade.`,
          choices: [
            { id: 'c1', label: 'Passe seguro para o apoio', riskLabel: 'Baixo', attributeHint: 'Passe · Trabalho Equipa', energyCost: 2, kind: 'passe_seguro' },
            { id: 'c2', label: 'Bola longa em rutura', riskLabel: 'Médio', attributeHint: 'Passe · Visão de Jogo', energyCost: 4, kind: 'passe_rutura' },
            { id: 'c3', label: 'Alívio direto para longe', riskLabel: 'Baixo', attributeHint: 'Força · Segurança', energyCost: 3, kind: 'despejo' },
          ],
        };
  }

  if (group === 'MED') {
    return rng.chance(0.52)
      ? {
          id: `mom-${minute}-${rng.int(100, 999)}`,
          minute,
          zone: 'meio',
          title: isTrailing ? 'Espaço aberto no último terço' : 'Controlo de ritmo no meio-campo',
          description: `Recebes de frente para a baliza do ${opponentShort} a 30 metros. Há uma janela rápida entre os centrais adversários.`,
          choices: [
            { id: 'c1', label: 'Passe de rutura para o avançado', riskLabel: 'Médio', attributeHint: 'Visão de Jogo · Passe', energyCost: 4, kind: 'passe_rutura' },
            { id: 'c2', label: 'Circulação segura e manter posse', riskLabel: 'Baixo', attributeHint: 'Controlo Bola · Compostura', energyCost: 2, kind: 'passe_seguro' },
            { id: 'c3', label: 'Avançar em drible e arriscar remate', riskLabel: 'Alto', attributeHint: 'Drible · Finalização', energyCost: 7, kind: 'remate_forca' },
          ],
        }
      : {
          id: `mom-${minute}-${rng.int(100, 999)}`,
          minute,
          zone: 'meio',
          title: `Pressão sobre o portador (${opponentShort})`,
          description: `A equipa adversária tenta construir por dentro. O treinador pede intensidade, mas o desgaste começa a pesar.`,
          choices: [
            { id: 'c1', label: 'Pressionar alto em sprint', riskLabel: 'Médio', attributeHint: 'Resistência · Trabalho Equipa', energyCost: 8, kind: 'pressao' },
            { id: 'c2', label: 'Fechar linhas e gerir energia', riskLabel: 'Baixo', attributeHint: 'Posicionamento · Poupa fadiga', energyCost: 2, kind: 'gerir_energia' },
            { id: 'c3', label: 'Cortar linha com falta tática', riskLabel: 'Alto', attributeHint: 'Decisões · Risco de cartão', energyCost: 3, kind: 'falta_tatica' },
          ],
        };
  }

  // Avançado / Extremo
  return rng.chance(0.6)
    ? {
        id: `mom-${minute}-${rng.int(100, 999)}`,
        minute,
        zone: 'area',
        title: 'Oportunidade clara na área adversária',
        description: `Ficas com a bola controlada à entrada da área do ${opponentShort}. Um central fecha o lado esquerdo enquanto o colega entra ao segundo poste.`,
        choices: [
          { id: 'c1', label: 'Remate colocado ao poste mais distante', riskLabel: 'Médio', attributeHint: 'Finalização · Compostura', energyCost: 4, kind: 'remate_colocado' },
          { id: 'c2', label: 'Encarar o defesa em drible', riskLabel: 'Alto', attributeHint: 'Drible · Aceleração', energyCost: 6, kind: 'drible' },
          { id: 'c3', label: 'Assistir colega ao segundo poste', riskLabel: 'Baixo', attributeHint: 'Visão de Jogo · Passe', energyCost: 3, kind: 'cruzamento' },
        ],
      }
    : {
        id: `mom-${minute}-${rng.int(100, 999)}`,
        minute,
        zone: 'ataque',
        title: 'Contra-ataque em superioridade numérica',
        description: `Arrancas com espaço pelo corredor contra um bloco do ${opponentShort} desorganizado.`,
        choices: [
          { id: 'c1', label: 'Remate forte em velocidade', riskLabel: 'Alto', attributeHint: 'Força · Finalização', energyCost: 6, kind: 'remate_forca' },
          { id: 'c2', label: 'Procurar passe de rutura', riskLabel: 'Médio', attributeHint: 'Passe · Decisões', energyCost: 4, kind: 'passe_rutura' },
          { id: 'c3', label: 'Pressionar e segurar bola alta', riskLabel: 'Baixo', attributeHint: 'Controlo Bola · Compostura', energyCost: 3, kind: 'passe_seguro' },
        ],
      };
}

function generateInjuryForPlayer(rng: Rng, date: string, severeChance = 0.14): Injury {
  const roll = rng.next();
  if (roll < severeChance) {
    const days = rng.int(42, 110);
    return { type: rng.pick(['Entorse ligamentar do joelho', 'Rotura muscular na coxa', 'Fratura no metatarso']), severity: 'Grave', daysRemaining: days, totalDays: days, occurredOn: date };
  }
  if (roll < 0.5) {
    const days = rng.int(14, 32);
    return { type: rng.pick(['Estiramento dos isquiotibiais', 'Lesão no adutor', 'Entorse no tornozelo']), severity: 'Moderada', daysRemaining: days, totalDays: days, occurredOn: date };
  }
  const days = rng.int(4, 11);
  return { type: rng.pick(['Sobrecarga muscular', 'Contusão no gémeo', 'Toque ligeiro no tornozelo']), severity: 'Ligeira', daysRemaining: days, totalDays: days, occurredOn: date };
}

export function stepLiveMatch(
  rng: Rng,
  state: LiveMatchState,
  home: Club,
  away: Club,
  player: UserPlayer,
  currentDate: string
): { state: LiveMatchState; triggerSound?: 'whistle_half' | 'whistle_full' | 'goal_us' | 'goal_them' | 'moment' | 'card' } {
  if (state.phase === 'terminado' || state.phase === 'decisao' || state.phase === 'intervalo') {
    return { state };
  }

  const next: LiveMatchState = {
    ...state,
    events: [...state.events],
    stats: { ...state.stats },
    minute: state.minute + 1,
    phase: 'em_curso',
  };

  let triggerSound: 'whistle_half' | 'whistle_full' | 'goal_us' | 'goal_them' | 'moment' | 'card' | undefined;
  const userPlaying = next.userStatus === 'Titular' || next.userStatus === 'Entrou';
  const userClub = next.isHome ? home : away;
  const oppClub = next.isHome ? away : home;

  if (userPlaying && !next.userRed && !next.userInjured) {
    next.userMinutesPlayed += 1;
    // Realistic energy drain based on stamina & posture
    const staminaFactor = 1.25 - (player.attributes.resistencia / 140);
    const postureFactor = next.tacticalPosture === 'Ofensiva' ? 1.15 : next.tacticalPosture === 'Defensiva' ? 0.92 : 1.0;
    next.userEnergy = clamp(next.userEnergy - (0.34 * staminaFactor * postureFactor), 18, 100);
    // Tiny baseline pass accumulation
    if (rng.chance(0.18)) {
      next.userPassesAttempted += 1;
      const passProb = clamp(0.68 + (player.attributes.passe - 55) * 0.004 - (100 - next.userEnergy) * 0.001, 0.52, 0.92);
      if (rng.chance(passProb)) next.userPassesCompleted += 1;
    }
  }

  // Bench appearance logic (realistic substitution chance between 55' and 80')
  if (next.userStatus === 'Suplente' && next.minute >= 54 && next.minute <= 82) {
    const scoreDiff = next.isHome ? next.homeGoals - next.awayGoals : next.awayGoals - next.homeGoals;
    const subChance =
      (scoreDiff < 0 ? 0.055 : scoreDiff === 0 ? 0.032 : 0.025) *
      (player.relationships.treinador / 55) *
      (player.currentRole === 'Rotação' ? 1.3 : player.currentRole === 'Titular' ? 1.5 : 0.8);
    if (rng.chance(subChance)) {
      next.userStatus = 'Entrou';
      next.events.push({
        minute: next.minute,
        type: 'substituicao',
        clubId: userClub.id,
        playerName: player.name,
        description: `${player.name} entra em campo para ajudar o ${userClub.shortName} nos minutos finais.`,
        isUserInvolved: true,
      });
      next.lastActionFeedback = `O treinador chamou-te! Entraste aos ${next.minute}'.`;
      triggerSound = 'moment';
    }
  }

  // Substitution off if energy collapses or bad rating late in match
  if (next.userStatus === 'Titular' && next.minute >= 68 && next.minute <= 86 && !next.userInjured) {
    const tiredOut = next.userEnergy < 38 ? 0.09 : next.userEnergy < 50 ? 0.035 : 0.008;
    const poorFormOut = next.userRating < 5.7 ? 0.05 : 0;
    if (rng.chance(tiredOut + poorFormOut)) {
      next.userStatus = 'Substituído';
      next.events.push({
        minute: next.minute,
        type: 'substituicao',
        clubId: userClub.id,
        playerName: player.name,
        description: `${player.name} é substituído aos ${next.minute}' (${next.userEnergy < 48 ? 'gestão física' : 'opção tática'}).`,
        isUserInvolved: true,
      });
    }
  }

  // Rare injury risk when playing fatigued
  if (userPlaying && !next.userInjured && next.minute > 8) {
    const injChance = next.userEnergy < 42 ? 0.0022 : next.userEnergy < 58 ? 0.0009 : 0.0003;
    if (rng.chance(injChance)) {
      const inj = generateInjuryForPlayer(rng, currentDate);
      next.userInjured = inj;
      next.userStatus = 'Substituído';
      next.events.push({
        minute: next.minute,
        type: 'lesao',
        clubId: userClub.id,
        playerName: player.name,
        description: `${player.name} queixa-se e tem de abandonar o relvado: ${inj.type} (${inj.severity}).`,
        isUserInvolved: true,
      });
      triggerSound = 'card';
    }
  }

  // Half time pause
  if (next.minute === 45 && !next.autoPausedForHalfTime) {
    next.autoPausedForHalfTime = true;
    next.phase = 'intervalo';
    next.events.push({
      minute: 45,
      type: 'intervalo',
      clubId: home.id,
      playerName: '',
      description: `Intervalo: ${home.shortName} ${next.homeGoals}–${next.awayGoals} ${away.shortName}.`,
    });
    return { state: next, triggerSound: 'whistle_half' };
  }

  // Ball zone and momentum drift
  const hStr = getClubAttackDefense(home, true);
  const aStr = getClubAttackDefense(away, false);
  const postureShift = next.tacticalPosture === 'Ofensiva' ? (next.isHome ? 4 : -4) : next.tacticalPosture === 'Defensiva' ? (next.isHome ? -4 : 4) : 0;
  const strengthShift = (hStr.mid - aStr.mid) * 0.45 + postureShift;
  next.momentum = clamp(next.momentum * 0.88 + strengthShift * 0.14 + rng.range(-7, 7), -50, 50);
  next.ballZone = clamp(Math.round(50 + next.momentum * 0.85 + rng.range(-18, 18)), 5, 95);

  // Trigger interactive key moments (usually 3–5 per full match if player is on pitch)
  const existingMoments = next.events.filter((e) => e.type === 'momento_chave').length;
  if (
    userPlaying &&
    !next.userRed &&
    !next.userInjured &&
    existingMoments < 5 &&
    next.minute >= 6 &&
    next.minute <= 88 &&
    rng.chance(next.userStatus === 'Entrou' ? 0.09 : 0.055)
  ) {
    const isTrailing = next.isHome ? next.homeGoals < next.awayGoals : next.awayGoals < next.homeGoals;
    const moment = buildKeyMoment(rng, player.position, next.minute, oppClub.shortName, isTrailing);
    next.pendingMoment = moment;
    next.phase = 'decisao';
    next.events.push({
      minute: next.minute,
      type: 'momento_chave',
      clubId: userClub.id,
      playerName: player.name,
      description: `Momento decisivo: ${moment.title}.`,
      isUserInvolved: true,
    });
    return { state: next, triggerSound: 'moment' };
  }

  // Autonomous match background events (goals, shots, yellows)
  const hAttackProb = clamp(0.0145 + (hStr.attack - aStr.defense) * 0.00075 + (next.isHome ? (next.tacticalPosture === 'Ofensiva' ? 0.003 : next.tacticalPosture === 'Defensiva' ? -0.003 : 0) : 0), 0.005, 0.032);
  const aAttackProb = clamp(0.0115 + (aStr.attack - hStr.defense) * 0.00075 + (!next.isHome ? (next.tacticalPosture === 'Ofensiva' ? 0.003 : next.tacticalPosture === 'Defensiva' ? -0.003 : 0) : 0), 0.004, 0.028);

  if (rng.chance(0.11)) {
    const isHomeShot = rng.chance(clamp(0.52 + (hStr.mid - aStr.mid) * 0.012, 0.3, 0.72));
    if (isHomeShot) {
      next.stats.shotsHome += 1;
      next.stats.xgHome = round2(next.stats.xgHome + rng.range(0.04, 0.14));
      if (rng.chance(0.36)) next.stats.onTargetHome += 1;
    } else {
      next.stats.shotsAway += 1;
      next.stats.xgAway = round2(next.stats.xgAway + rng.range(0.04, 0.14));
      if (rng.chance(0.34)) next.stats.onTargetAway += 1;
    }
  }

  if (rng.chance(hAttackProb)) {
    next.homeGoals += 1;
    next.stats.shotsHome += 1;
    next.stats.onTargetHome += 1;
    next.stats.xgHome = round2(next.stats.xgHome + rng.range(0.18, 0.42));
    const { name, assist } = pickScorerName(rng, home);
    next.events.push({
      minute: next.minute,
      type: 'golo',
      clubId: home.id,
      playerName: name,
      assistName: assist,
      description: `GOLO! ${name} marca para o ${home.shortName}${assist ? ` (assist. ${assist})` : ''}.`,
    });
    next.ballZone = 96;
    if (next.isHome && userPlaying) next.userRating = round1(clamp(next.userRating + 0.15, 3, 10));
    if (!next.isHome && userPlaying && POSITION_GROUP[player.position] === 'DEF') next.userRating = round1(clamp(next.userRating - 0.18, 3, 10));
    triggerSound = next.isHome ? 'goal_us' : 'goal_them';
  } else if (rng.chance(aAttackProb)) {
    next.awayGoals += 1;
    next.stats.shotsAway += 1;
    next.stats.onTargetAway += 1;
    next.stats.xgAway = round2(next.stats.xgAway + rng.range(0.18, 0.42));
    const { name, assist } = pickScorerName(rng, away);
    next.events.push({
      minute: next.minute,
      type: 'golo',
      clubId: away.id,
      playerName: name,
      assistName: assist,
      description: `GOLO! ${name} marca para o ${away.shortName}${assist ? ` (assist. ${assist})` : ''}.`,
    });
    next.ballZone = 4;
    if (!next.isHome && userPlaying) next.userRating = round1(clamp(next.userRating + 0.15, 3, 10));
    if (next.isHome && userPlaying && POSITION_GROUP[player.position] === 'DEF') next.userRating = round1(clamp(next.userRating - 0.18, 3, 10));
    triggerSound = !next.isHome ? 'goal_us' : 'goal_them';
  } else if (rng.chance(0.036)) {
    const isHomeYellow = rng.chance(0.5);
    const club = isHomeYellow ? home : away;
    const p = rng.pick(club.squad);
    if (isHomeYellow) {
      next.stats.yellowHome += 1;
      next.stats.foulsHome += 1;
    } else {
      next.stats.yellowAway += 1;
      next.stats.foulsAway += 1;
    }
    next.events.push({
      minute: next.minute,
      type: 'amarelo',
      clubId: club.id,
      playerName: p.name,
      description: `Amarelo para ${p.name} (${club.shortName}).`,
    });
  } else if (rng.chance(0.09)) {
    if (rng.chance(0.5)) next.stats.foulsHome += 1;
    else next.stats.foulsAway += 1;
  }

  // Full time
  if (next.minute >= 90) {
    next.phase = 'terminado';
    next.events.push({
      minute: 90,
      type: 'fim',
      clubId: home.id,
      playerName: '',
      description: `Apito final! ${home.name} ${next.homeGoals}–${next.awayGoals} ${away.name}.`,
    });
    const resultForUser = next.isHome ? next.homeGoals - next.awayGoals : next.awayGoals - next.homeGoals;
    if (userPlaying || next.userMinutesPlayed > 0) {
      next.userRating = round1(clamp(next.userRating + (resultForUser > 0 ? 0.25 : resultForUser < 0 ? -0.2 : 0), 3.2, 9.9));
      next.managerNote =
        next.userRating >= 7.8
          ? `Exibição de grande nível. Mostraste personalidade e decidiste momentos chave.`
          : next.userRating >= 6.8
            ? `Bom jogo, cumpriste o plano tático com disciplina.`
            : next.userRating >= 5.8
              ? `Exibição irregular. Precisas de mais consistência nas decisões com e sem bola.`
              : `Noite difícil. Não conseguiste acompanhar o ritmo e o teu lugar pode ficar em causa.`;
      next.mediaHeadline =
        next.userGoals >= 2
          ? `${player.name} resolve encontro com exibição memorável`
          : next.userGoals === 1 && resultForUser > 0
            ? `${player.name} marca e ajuda o ${userClub.shortName} a somar três pontos`
            : next.userRating < 5.6
              ? `${player.name} abaixo das expectativas na jornada do ${userClub.shortName}`
              : `${userClub.shortName} fecha jornada com ${resultForUser > 0 ? 'triunfo' : resultForUser === 0 ? 'empate' : 'derrota'} frente ao ${oppClub.shortName}`;
    } else {
      next.managerNote = `Não somaste minutos neste jogo. Continua a trabalhar nos treinos para merecer oportunidade.`;
      next.mediaHeadline = `${userClub.shortName} ${resultForUser > 0 ? 'vence' : resultForUser === 0 ? 'empata com' : 'cai perante'} o ${oppClub.shortName} sem ${player.name} em campo`;
    }
    triggerSound = 'whistle_full';
  }

  return { state: next, triggerSound };
}

export function resolveMatchMoment(
  rng: Rng,
  state: LiveMatchState,
  choiceId: string,
  home: Club,
  away: Club,
  player: UserPlayer
): { state: LiveMatchState; triggerSound?: 'goal_us' | 'goal_them' | 'card' } {
  const moment = state.pendingMoment;
  if (!moment) return { state };
  const choice = moment.choices.find((c) => c.id === choiceId);
  if (!choice) return { state };

  const next: LiveMatchState = {
    ...state,
    events: [...state.events],
    stats: { ...state.stats },
    pendingMoment: null,
    phase: 'em_curso',
    userEnergy: clamp(state.userEnergy - choice.energyCost, 14, 100),
  };

  const userClub = next.isHome ? home : away;
  const oppClub = next.isHome ? away : home;
  const oppOverall = getClubAverageOverall(oppClub);
  const a = player.attributes;
  const energyPenalty = (100 - next.userEnergy) * 0.0022;
  const confBoost = (player.confidence - 60) * 0.0018;
  const diffMod = (player.overall - oppOverall) * 0.007;

  let feedback = '';
  let triggerSound: 'goal_us' | 'goal_them' | 'card' | undefined;

  const scoreForUser = (scorerName: string, assistName?: string, xgAdd = 0.28) => {
    if (next.isHome) {
      next.homeGoals += 1;
      next.stats.shotsHome += 1;
      next.stats.onTargetHome += 1;
      next.stats.xgHome = round2(next.stats.xgHome + xgAdd);
      next.ballZone = 97;
    } else {
      next.awayGoals += 1;
      next.stats.shotsAway += 1;
      next.stats.onTargetAway += 1;
      next.stats.xgAway = round2(next.stats.xgAway + xgAdd);
      next.ballZone = 3;
    }
    next.events.push({
      minute: next.minute,
      type: 'golo',
      clubId: userClub.id,
      playerName: scorerName,
      assistName,
      description: `GOLO! ${scorerName} fatura para o ${userClub.shortName}${assistName ? ` após assistência de ${assistName}` : ''}!`,
      isUserInvolved: true,
    });
    triggerSound = 'goal_us';
  };

  const scoreForOpp = () => {
    const { name } = pickScorerName(rng, oppClub);
    if (next.isHome) {
      next.awayGoals += 1;
      next.stats.shotsAway += 1;
      next.stats.onTargetAway += 1;
      next.stats.xgAway = round2(next.stats.xgAway + 0.34);
      next.ballZone = 3;
    } else {
      next.homeGoals += 1;
      next.stats.shotsHome += 1;
      next.stats.onTargetHome += 1;
      next.stats.xgHome = round2(next.stats.xgHome + 0.34);
      next.ballZone = 97;
    }
    next.events.push({
      minute: next.minute,
      type: 'golo',
      clubId: oppClub.id,
      playerName: name,
      description: `Golo do ${oppClub.shortName}! ${name} aproveita o erro e marca.`,
    });
    triggerSound = 'goal_them';
  };

  switch (choice.kind) {
    case 'remate_colocado':
    case 'remate_forca': {
      next.userShots += 1;
      const keyAttr = choice.kind === 'remate_colocado' ? (a.finalizacao * 0.65 + a.compostura * 0.35) : (a.finalizacao * 0.55 + a.forca * 0.45);
      const goalProb = clamp(0.16 + (keyAttr - 50) * 0.0045 + diffMod + confBoost - energyPenalty, 0.06, 0.52);
      const onTargetProb = clamp(0.45 + (keyAttr - 50) * 0.005, 0.28, 0.78);
      next.userXg = round2(next.userXg + (choice.kind === 'remate_colocado' ? 0.24 : 0.17));

      if (rng.chance(goalProb)) {
        next.userGoals += 1;
        next.userOnTarget += 1;
        next.userRating = round1(clamp(next.userRating + 0.95, 3, 10));
        scoreForUser(player.name, undefined, 0.3);
        feedback = choice.kind === 'remate_colocado' ? 'Finalização fria ao ângulo! Golo!' : 'Remate potente sem hipótese para o guarda-redes!';
      } else if (rng.chance(onTargetProb)) {
        next.userOnTarget += 1;
        if (next.isHome) { next.stats.shotsHome += 1; next.stats.onTargetHome += 1; } else { next.stats.shotsAway += 1; next.stats.onTargetAway += 1; }
        next.userRating = round1(clamp(next.userRating + 0.18, 3, 10));
        feedback = 'Bom remate enquadrado, mas grande defesa do guarda-redes adversário.';
      } else {
        if (next.isHome) next.stats.shotsHome += 1; else next.stats.shotsAway += 1;
        next.userRating = round1(clamp(next.userRating - 0.18, 3, 10));
        feedback = 'A bola sai por cima da barra. Oportunidade desperdiçada.';
      }
      break;
    }

    case 'passe_rutura':
    case 'cruzamento': {
      next.userPassesAttempted += 1;
      const skill = a.passe * 0.55 + a.visaoJogo * 0.45;
      const succProb = clamp(0.44 + (skill - 50) * 0.0065 + diffMod + confBoost - energyPenalty, 0.2, 0.84);
      if (rng.chance(succProb)) {
        next.userPassesCompleted += 1;
        if (rng.chance(clamp(0.32 + diffMod, 0.15, 0.52))) {
          const mate = rng.pick(userClub.squad.filter((s) => POSITION_GROUP[s.position] === 'AVA'));
          next.userAssists += 1;
          next.userRating = round1(clamp(next.userRating + 0.72, 3, 10));
          scoreForUser(mate.name, player.name, 0.28);
          feedback = `Passe milimétrico! Assistência para o golo de ${mate.name}.`;
        } else {
          next.userRating = round1(clamp(next.userRating + 0.25, 3, 10));
          feedback = 'Excelente passe a quebrar linhas, mas a finalização do colega saiu ao lado.';
        }
      } else {
        next.userRating = round1(clamp(next.userRating - 0.24, 3, 10));
        feedback = 'Passe intercetado pelo adversário, que lança transição rápida.';
        if (rng.chance(0.18)) scoreForOpp();
      }
      break;
    }

    case 'passe_seguro':
    case 'despejo':
    case 'reposicao_rapida': {
      next.userPassesAttempted += 1;
      const succProb = clamp(0.76 + (a.passe - 50) * 0.0035 - energyPenalty * 0.5, 0.55, 0.94);
      if (rng.chance(succProb)) {
        next.userPassesCompleted += 1;
        next.userRating = round1(clamp(next.userRating + 0.12, 3, 10));
        feedback = choice.kind === 'despejo' ? 'Alívio seguro que afasta o perigo.' : 'Decisão madura: posse mantida sob controlo.';
      } else {
        next.userRating = round1(clamp(next.userRating - 0.2, 3, 10));
        feedback = 'A execução falhou por pouco e deu posse ao adversário.';
      }
      break;
    }

    case 'drible': {
      const skill = a.drible * 0.6 + a.aceleracao * 0.4;
      const succProb = clamp(0.38 + (skill - 50) * 0.0065 + diffMod + confBoost - energyPenalty, 0.18, 0.78);
      if (rng.chance(succProb)) {
        next.userRating = round1(clamp(next.userRating + 0.36, 3, 10));
        if (rng.chance(0.28 + (a.finalizacao - 50) * 0.004)) {
          next.userGoals += 1;
          next.userShots += 1;
          next.userOnTarget += 1;
          next.userRating = round1(clamp(next.userRating + 0.65, 3, 10));
          scoreForUser(player.name, undefined, 0.32);
          feedback = 'Finta brilhante sobre o defesa e bola no fundo das redes!';
        } else {
          feedback = 'Ultrapassaste o marcador com classe e ganhaste espaço perigoso.';
        }
      } else {
        next.userRating = round1(clamp(next.userRating - 0.28, 3, 10));
        feedback = 'Ficaste preso no desarme do defesa adversário.';
      }
      break;
    }

    case 'entrada_decisiva': {
      next.userTacklesAttempted += 1;
      const isGk = POSITION_GROUP[player.position] === 'GR';
      const skill = isGk ? (a.reflexos * 0.6 + a.decisoes * 0.4) : (a.desarme * 0.6 + a.aceleracao * 0.4);
      const succProb = clamp(0.46 + (skill - 50) * 0.0065 + diffMod - energyPenalty, 0.22, 0.85);
      if (rng.chance(succProb)) {
        next.userTacklesWon += 1;
        next.userRating = round1(clamp(next.userRating + 0.42, 3, 10));
        feedback = isGk ? 'Mancha fantástica! Salvas o golo certo.' : 'Desarme limpo e decisivo a travar o contra-ataque!';
      } else {
        next.userRating = round1(clamp(next.userRating - 0.32, 3, 10));
        if (!isGk && rng.chance(0.32)) {
          next.userYellows += 1;
          if (next.isHome) next.stats.yellowHome += 1; else next.stats.yellowAway += 1;
          next.events.push({ minute: next.minute, type: 'amarelo', clubId: userClub.id, playerName: player.name, description: `Cartão amarelo para ${player.name} por entrada tardia.`, isUserInvolved: true });
          triggerSound = 'card';
          if (next.userYellows >= 2) {
            next.userRed = true;
            next.userStatus = 'Substituído';
            if (next.isHome) next.stats.redHome += 1; else next.stats.redAway += 1;
            next.events.push({ minute: next.minute, type: 'vermelho', clubId: userClub.id, playerName: player.name, description: `Segundo amarelo! ${player.name} é expulso!`, isUserInvolved: true });
            feedback = 'Entrada atrasada — segundo amarelo e expulsão!';
          } else {
            feedback = 'Chegaste tarde ao lance e viste cartão amarelo.';
          }
        } else {
          feedback = 'Batido no lance individual; o adversário ganha caminho livre.';
          if (rng.chance(isGk ? 0.5 : 0.26)) scoreForOpp();
        }
      }
      break;
    }

    case 'conter':
    case 'gerir_energia':
    case 'pressao': {
      next.userTacklesAttempted += choice.kind === 'pressao' ? 1 : 0;
      const skill = a.posicionamento * 0.5 + a.trabalhoEquipa * 0.5;
      if (rng.chance(clamp(0.58 + (skill - 50) * 0.005, 0.32, 0.85))) {
        if (choice.kind === 'pressao') next.userTacklesWon += 1;
        next.userRating = round1(clamp(next.userRating + (choice.kind === 'pressao' ? 0.24 : 0.12), 3, 10));
        feedback = choice.kind === 'gerir_energia' ? 'Poupaste fôlego sem comprometer a estrutura defensiva.' : 'Boa leitura tática; o adversário recuou a jogada.';
      } else {
        next.userRating = round1(clamp(next.userRating - 0.16, 3, 10));
        feedback = 'O adversário encontrou espaço nas tuas costas.';
        if (rng.chance(0.14)) scoreForOpp();
      }
      break;
    }

    case 'falta_tatica': {
      next.userRating = round1(clamp(next.userRating - 0.08, 3, 10));
      if (next.isHome) next.stats.foulsHome += 1; else next.stats.foulsAway += 1;
      if (rng.chance(0.68)) {
        next.userYellows += 1;
        if (next.isHome) next.stats.yellowHome += 1; else next.stats.yellowAway += 1;
        next.events.push({ minute: next.minute, type: 'amarelo', clubId: userClub.id, playerName: player.name, description: `Falta tática e amarelo para ${player.name}.`, isUserInvolved: true });
        triggerSound = 'card';
        if (next.userYellows >= 2) {
          next.userRed = true;
          next.userStatus = 'Substituído';
          if (next.isHome) next.stats.redHome += 1; else next.stats.redAway += 1;
          next.events.push({ minute: next.minute, type: 'vermelho', clubId: userClub.id, playerName: player.name, description: `Expulsão! ${player.name} vê o segundo amarelo.`, isUserInvolved: true });
          feedback = 'Falta tática perigosa com amarelo já visto — foste expulso.';
        } else {
          feedback = 'Travaste um contra-ataque perigoso, mas ficas condicionado por amarelo.';
        }
      } else {
        feedback = 'Cortaste a jogada no momento exato e o árbitro poupou o cartão.';
      }
      break;
    }
  }

  next.lastActionFeedback = feedback;
  next.events.push({
    minute: next.minute,
    type: 'oportunidade',
    clubId: userClub.id,
    playerName: player.name,
    description: feedback,
    isUserInvolved: true,
  });

  return { state: next, triggerSound };
}
