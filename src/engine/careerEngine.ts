import {
  CareerState,
  LiveMatchState,
  PlayerCreationInput,
  PersonalGoal,
  TrainingPlan,
  UserPlayer,
} from './types';
import { clamp, createRng, round1, round2 } from './rng';
import {
  AGENTS_DATA,
  calculateOverall,
  createInitialStandings,
  generateAttributesForPosition,
  generateDivisionFixtures,
  generateInitialClubs,
} from './data';
import {
  calculatePlayerMarketValue,
  estimateRealisticWage,
  evaluateSquadRole,
} from './economy';
import {
  createLiveMatchState,
  resolveMatchMoment,
  stepLiveMatch,
} from './matchEngine';
import {
  addDaysIso,
  addNews,
  applyFixtureStatsToSquads,
  applyWeeklyTrainingAndRecovery,
  getNextUserFixture,
  getTransferWindow,
  rolloverSeason,
  runAutonomousWorldTick,
  simulatePendingFixturesUpTo,
  updateStandingForFixture,
} from './worldEngine';
import { saveCareer } from './storage';

export function createNewCareer(input: PlayerCreationInput): CareerState {
  const seed = Math.floor(Date.now() % 2147483647) || 48271;
  const rng = createRng(seed);
  const clubs = generateInitialClubs(rng);

  // Pick a realistic starting club based on chosen entry path (never overpowered!)
  const targetClub = (() => {
    if (input.startingProfile === 'Formação Local') {
      return rng.pick(clubs.filter((c) => c.division === 'primeira' && c.reputation >= 58 && c.reputation <= 66));
    }
    if (input.startingProfile === 'Segunda Divisão') {
      return rng.pick(clubs.filter((c) => c.division === 'segunda' && c.reputation >= 45 && c.reputation <= 53));
    }
    return rng.pick(clubs.filter((c) => c.division === 'primeira' && c.reputation >= 55 && c.reputation <= 61));
  })();

  const baseOvr =
    input.startingProfile === 'Segunda Divisão'
      ? rng.int(49, 54)
      : input.startingProfile === 'Formação Local'
        ? rng.int(52, 57)
        : rng.int(54, 59);

  const attributes = generateAttributesForPosition(rng, input.position, baseOvr);
  const computedOvr = calculateOverall(attributes, input.position);
  const potentialCap = clamp(computedOvr + rng.int(12, 26), 65, 91);
  const startYear = 2026;
  const seasonLabel = `${startYear}/${String(startYear + 1).slice(-2)}`;
  const startDate = `${startYear}-07-20`;
  const firstLeagueDate = `${startYear}-08-08`;

  const initialWage = estimateRealisticWage(computedOvr, targetClub.reputation);
  const personalGoals: PersonalGoal[] = [
    { id: 'g-apps', label: 'Somar 10 jogos oficiais na época', target: 10, current: 0, category: 'Jogos', completed: false },
    { id: 'g-rating', label: 'Manter nota média acima de 6.7', target: 6.7, current: 0, category: 'Nota', completed: false },
    { id: 'g-ga', label: 'Contribuir com 4 golos ou assistências', target: 4, current: 0, category: 'Golos', completed: false },
  ];

  const player: UserPlayer = {
    id: 'user-player',
    name: input.name.trim() || 'Afonso Almeida',
    age: input.age,
    birthYear: startYear - input.age,
    nationality: input.nationality,
    position: input.position,
    preferredFoot: input.preferredFoot,
    heightCm: input.position === 'GR' ? rng.int(186, 195) : input.position === 'DC' ? rng.int(183, 192) : rng.int(172, 186),
    weightKg: rng.int(67, 83),
    personality: rng.pick(['Trabalhador', 'Ambicioso', 'Competitivo', 'Sereno']),
    clubId: targetClub.id,
    squadNumber: rng.int(19, 44),
    overall: computedOvr,
    potentialCap,
    attributes,
    attributeProgress: {},
    condition: 94,
    fatigue: 8,
    sharpness: 64,
    morale: 74,
    confidence: 62,
    reputation: input.startingProfile === 'Segunda Divisão' ? 14 : 22,
    currentRole: 'Jovem da Formação',
    marketValue: 0,
    injury: null,
    injuryHistory: [],
    yellowAccumulated: 0,
    suspendedMatches: 0,
    relationships: {
      treinador: rng.int(48, 60),
      plantel: rng.int(52, 65),
      direcao: rng.int(50, 62),
      adeptos: rng.int(46, 58),
      empresario: 62,
    },
    recentRatings: [],
    trainingPlan: {
      focus: 'Equilibrado',
      intensity: 'Normal',
      behavior: 'Profissional',
    },
    contract: {
      clubId: targetClub.id,
      weeklyWage: initialWage,
      goalBonus: Math.round(initialWage * 0.12),
      appearanceBonus: Math.round(initialWage * 0.08),
      releaseClause: Math.max(400000, Math.round((computedOvr * 25000) / 50000) * 50000),
      startSeason: seasonLabel,
      endSeasonYear: startYear + 2,
      monthsRemaining: 24,
      promisedRole: input.startingProfile === 'Segunda Divisão' ? 'Rotação' : 'Jovem da Formação',
      isLoan: false,
    },
    agentId: AGENTS_DATA[0].id,
    bankBalance: 12000,
    totalCareerEarnings: 0,
    transferListed: false,
    loanListed: false,
    personalGoals,
    seasonStats: {
      season: seasonLabel,
      clubId: targetClub.id,
      clubName: targetClub.name,
      divisionName: targetClub.division === 'primeira' ? 'Primeira Divisão' : 'Segunda Divisão',
      appearances: 0,
      starts: 0,
      benchUnused: 0,
      minutes: 0,
      goals: 0,
      assists: 0,
      xg: 0,
      shots: 0,
      shotsOnTarget: 0,
      passesAttempted: 0,
      passesCompleted: 0,
      tacklesWon: 0,
      tacklesAttempted: 0,
      yellowCards: 0,
      redCards: 0,
      cleanSheets: 0,
      ratingSum: 0,
      ratedGames: 0,
    },
    careerHistory: [],
    trophies: [],
    milestones: [
      {
        date: startDate,
        text: `Primeiro contrato sénior assinado com o ${targetClub.name} (${input.startingProfile}).`,
        type: 'carreira',
      },
    ],
  };

  player.marketValue = calculatePlayerMarketValue(player);
  player.currentRole = evaluateSquadRole(player, targetClub);

  const primeiraIds = clubs.filter((c) => c.division === 'primeira').map((c) => c.id);
  const segundaIds = clubs.filter((c) => c.division === 'segunda').map((c) => c.id);
  const fixtures = [
    ...generateDivisionFixtures(primeiraIds, 'primeira', firstLeagueDate),
    ...generateDivisionFixtures(segundaIds, 'segunda', firstLeagueDate),
  ].sort((a, b) => a.date.localeCompare(b.date));

  const state: CareerState = {
    version: 1,
    seed,
    rngState: rng.getState(),
    currentDate: startDate,
    seasonLabel,
    seasonStartYear: startYear,
    weekNumber: 1,
    transferWindow: getTransferWindow(startDate),
    player,
    clubs,
    agents: AGENTS_DATA.map((a) => ({ ...a })),
    fixtures,
    standings: createInitialStandings(clubs),
    pendingDecisions: [
      {
        id: 'dec-welcome',
        type: 'treinador',
        title: 'Primeiro dia no balneário principal',
        source: targetClub.manager.name,
        date: startDate,
        context: `O treinador ${targetClub.manager.name} (${targetClub.manager.system}) chamou-te ao gabinete para definir o ponto de partida da tua época no ${targetClub.name}. Ninguém tem lugar garantido.`,
        urgent: true,
        options: [
          { id: 'humble', label: 'Assumir papel de aprendizagem e trabalho', description: 'Ganha simpatia do treinador e plantel.', tone: 'profissional' },
          { id: 'bold', label: 'Dizer que estás pronto para ser titular já', description: 'Sobe ambição, mas o treinador exigirá resposta imediata.', tone: 'ambicioso' },
          { id: 'loan_hint', label: 'Perguntar se faz sentido um empréstimo', description: 'Pode abrir portas para rodar noutro clube mais cedo.', tone: 'cauteloso' },
        ],
      },
    ],
    offers: [],
    transferHistory: [],
    news: [
      {
        id: 'news-start',
        date: startDate,
        category: 'Clube',
        headline: `${targetClub.name} promove ${player.name} ao plantel principal`,
        body: `Com ${player.age} anos, o jovem ${player.position} integra o grupo orientado por ${targetClub.manager.name} para a época ${seasonLabel}. O arranque da liga está marcado para ${firstLeagueDate}.`,
        clubId: targetClub.id,
        importance: 'alta',
      },
      {
        id: 'news-league',
        date: startDate,
        category: 'Liga',
        headline: `Sorteio concluído: época ${seasonLabel} arranca a 8 de agosto`,
        body: `SC Tagus Lisboa, FC Douro Invicta e Atlético Verde Alvalade partem como principais candidatos ao título. O mercado de verão permanece aberto até 31 de agosto.`,
        importance: 'media',
      },
    ],
    seasonArchives: [],
    liveMatch: null,
    lastSavedAt: new Date().toISOString(),
    muted: false,
    totalDaysSimulated: 0,
  };

  saveCareer(state);
  return state;
}

export function advanceToNextEventOrWeek(state: CareerState): { state: CareerState; reachedMatch: boolean } {
  const rng = createRng(state.rngState);
  let next = { ...state };
  const nextFix = getNextUserFixture(next);

  // If no fixtures left in season -> rollover season
  if (!nextFix) {
    const rolled = rolloverSeason(rng, next);
    const finalState = { ...rolled, rngState: rng.getState() };
    saveCareer(finalState);
    return { state: finalState, reachedMatch: false };
  }

  // Advance up to 7 days, stopping on matchday
  const maxDate = addDaysIso(next.currentDate, 7);
  const targetDate = nextFix.date <= maxDate ? nextFix.date : maxDate;
  const daysPassed = Math.max(
    1,
    Math.round((new Date(targetDate + 'T12:00:00Z').getTime() - new Date(next.currentDate + 'T12:00:00Z').getTime()) / 86400000)
  );

  // Recover player injury days
  let player = { ...next.player };
  if (player.injury) {
    const remaining = player.injury.daysRemaining - daysPassed;
    if (remaining <= 0) {
      player.injury = null;
      player.condition = Math.max(player.condition, 72);
      next = addNews(next, {
        date: targetDate,
        category: 'Jogador',
        headline: `${player.name} recebe alta médica`,
        body: `O departamento médico do clube deu luz verde para o regresso aos treinos sem limitações.`,
        clubId: player.clubId,
        importance: 'media',
      });
    } else {
      player.injury = { ...player.injury, daysRemaining: remaining };
    }
  }

  next.player = player;
  next.currentDate = targetDate;
  next.totalDaysSimulated += daysPassed;
  next.weekNumber += 1;

  // Simulate autonomous league matches up to target date (excluding user's match)
  next = simulatePendingFixturesUpTo(rng, next, targetDate, nextFix.id);

  // Apply weekly training + recovery + autonomous world tick
  const userClub = next.clubs.find((c) => c.id === next.player.clubId)!;
  const trResult = applyWeeklyTrainingAndRecovery(rng, next.player, userClub);
  next.player = trResult.player;
  if (trResult.note) {
    next = addNews(next, {
      date: targetDate,
      category: 'Jogador',
      headline: trResult.note.includes('Lesionaste') ? `Lesão no treino afasta ${next.player.name}` : `Evolução de ${next.player.name} nos treinos`,
      body: trResult.note,
      clubId: next.player.clubId,
      importance: trResult.note.includes('Lesionaste') ? 'alta' : 'baixa',
    });
  }

  next = runAutonomousWorldTick(rng, next);
  next.rngState = rng.getState();

  const reachedMatch = nextFix.date === targetDate;
  saveCareer(next);
  return { state: next, reachedMatch };
}

export function startUserMatch(state: CareerState): CareerState {
  const rng = createRng(state.rngState);
  const fixture = getNextUserFixture(state);
  if (!fixture) return state;

  const home = state.clubs.find((c) => c.id === fixture.homeClubId)!;
  const away = state.clubs.find((c) => c.id === fixture.awayClubId)!;
  const live = createLiveMatchState(rng, fixture, home, away, state.player);

  const next: CareerState = {
    ...state,
    rngState: rng.getState(),
    liveMatch: live,
  };
  saveCareer(next);
  return next;
}

export function tickLiveMatchState(state: CareerState): {
  state: CareerState;
  triggerSound?: 'whistle_half' | 'whistle_full' | 'goal_us' | 'goal_them' | 'moment' | 'card';
} {
  if (!state.liveMatch) return { state };
  const rng = createRng(state.rngState);
  const home = state.clubs.find((c) => c.id === state.liveMatch!.homeClubId)!;
  const away = state.clubs.find((c) => c.id === state.liveMatch!.awayClubId)!;

  const res = stepLiveMatch(rng, state.liveMatch, home, away, state.player, state.currentDate);
  return {
    state: {
      ...state,
      rngState: rng.getState(),
      liveMatch: res.state,
    },
    triggerSound: res.triggerSound,
  };
}

export function chooseLiveMatchAction(state: CareerState, choiceId: string): {
  state: CareerState;
  triggerSound?: 'goal_us' | 'goal_them' | 'card';
} {
  if (!state.liveMatch || !state.liveMatch.pendingMoment) return { state };
  const rng = createRng(state.rngState);
  const home = state.clubs.find((c) => c.id === state.liveMatch!.homeClubId)!;
  const away = state.clubs.find((c) => c.id === state.liveMatch!.awayClubId)!;

  const res = resolveMatchMoment(rng, state.liveMatch, choiceId, home, away, state.player);
  return {
    state: {
      ...state,
      rngState: rng.getState(),
      liveMatch: res.state,
    },
    triggerSound: res.triggerSound,
  };
}

export function finalizeLiveMatch(state: CareerState): CareerState {
  if (!state.liveMatch) return state;
  const live = state.liveMatch;
  const rng = createRng(state.rngState);

  const fixtureIdx = state.fixtures.findIndex((f) => f.id === live.fixtureId);
  if (fixtureIdx === -1) return { ...state, liveMatch: null };

  const playedFixture = {
    ...state.fixtures[fixtureIdx],
    played: true,
    homeGoals: live.homeGoals,
    awayGoals: live.awayGoals,
    events: live.events,
    stats: live.stats,
    userRating: live.userMinutesPlayed > 0 ? live.userRating : undefined,
    userMinutes: live.userMinutesPlayed,
    userGoals: live.userGoals,
    userAssists: live.userAssists,
    userStarted: live.userStatus === 'Titular' || live.userStatus === 'Substituído',
  };

  const fixtures = [...state.fixtures];
  fixtures[fixtureIdx] = playedFixture;

  const standings = updateStandingForFixture(state.standings, playedFixture);
  const clubs = applyFixtureStatsToSquads(rng, state.clubs, playedFixture);

  // Update player stats, fatigue, confidence, reputation, goals, relationships
  const p = { ...state.player, seasonStats: { ...state.player.seasonStats }, relationships: { ...state.player.relationships } };
  const played = live.userMinutesPlayed > 0;
  const isCleanSheet = (live.isHome ? live.awayGoals === 0 : live.homeGoals === 0) && live.userMinutesPlayed >= 45;

  if (played) {
    p.seasonStats.appearances += 1;
    if (playedFixture.userStarted) p.seasonStats.starts += 1;
    p.seasonStats.minutes += live.userMinutesPlayed;
    p.seasonStats.goals += live.userGoals;
    p.seasonStats.assists += live.userAssists;
    p.seasonStats.xg = round2(p.seasonStats.xg + live.userXg);
    p.seasonStats.shots += live.userShots;
    p.seasonStats.shotsOnTarget += live.userOnTarget;
    p.seasonStats.passesAttempted += live.userPassesAttempted;
    p.seasonStats.passesCompleted += live.userPassesCompleted;
    p.seasonStats.tacklesWon += live.userTacklesWon;
    p.seasonStats.tacklesAttempted += live.userTacklesAttempted;
    p.seasonStats.yellowCards += live.userYellows;
    if (live.userRed) p.seasonStats.redCards += 1;
    if (isCleanSheet) p.seasonStats.cleanSheets += 1;
    p.seasonStats.ratingSum = round2(p.seasonStats.ratingSum + live.userRating);
    p.seasonStats.ratedGames += 1;

    p.recentRatings = [live.userRating, ...p.recentRatings].slice(0, 5);
    p.condition = clamp(Math.round(live.userEnergy), 35, 100);
    p.fatigue = clamp(p.fatigue + Math.round(live.userMinutesPlayed * 0.24), 0, 100);
    p.sharpness = clamp(p.sharpness + 7, 30, 100);

    // Match bonus earned honestly
    const bonus = p.contract.appearanceBonus + live.userGoals * p.contract.goalBonus;
    p.bankBalance += bonus;
    p.totalCareerEarnings += bonus;

    // Suspension tracking (red card or 5 yellows)
    if (live.userRed) p.suspendedMatches = 1;
    p.yellowAccumulated += live.userYellows;
    if (p.yellowAccumulated >= 5) {
      p.suspendedMatches += 1;
      p.yellowAccumulated = 0;
    }

    // Performance consequences (honest!)
    if (live.userRating >= 7.5) {
      p.confidence = clamp(p.confidence + 7, 10, 100);
      p.morale = clamp(p.morale + 6, 10, 100);
      p.relationships.treinador = clamp(p.relationships.treinador + 3.5, 5, 100);
      p.relationships.adeptos = clamp(p.relationships.adeptos + 3, 5, 100);
      p.reputation = clamp(p.reputation + 1.5, 5, 100);
    } else if (live.userRating >= 6.6) {
      p.confidence = clamp(p.confidence + 2, 10, 100);
      p.relationships.treinador = clamp(p.relationships.treinador + 1, 5, 100);
      p.reputation = clamp(p.reputation + 0.4, 5, 100);
    } else if (live.userRating < 5.9) {
      p.confidence = clamp(p.confidence - 6, 10, 100);
      p.morale = clamp(p.morale - 4, 10, 100);
      p.relationships.treinador = clamp(p.relationships.treinador - 3, 5, 100);
      p.relationships.adeptos = clamp(p.relationships.adeptos - 2, 5, 100);
    }

    // Tiny match experience attribute nudge
    if (p.age <= 24 && live.userRating >= 7.0 && rng.chance(0.45)) {
      const targetAttr = rng.pick(['decisoes', 'compostura', 'posicionamento'] as const);
      const prog = (p.attributeProgress[targetAttr] ?? 0) + 0.25;
      if (prog >= 1 && p.attributes[targetAttr] < 95) {
        p.attributes = { ...p.attributes, [targetAttr]: p.attributes[targetAttr] + 1 };
        p.attributeProgress = { ...p.attributeProgress, [targetAttr]: round2(prog - 1) };
      } else {
        p.attributeProgress = { ...p.attributeProgress, [targetAttr]: round2(prog) };
      }
    }
  } else {
    if (live.userStatus === 'Suplente') p.seasonStats.benchUnused += 1;
    if (p.suspendedMatches > 0) p.suspendedMatches -= 1;
    p.morale = clamp(p.morale - 2, 10, 100);
  }

  if (live.userInjured) {
    p.injury = live.userInjured;
    p.injuryHistory = [live.userInjured, ...p.injuryHistory].slice(0, 12);
    p.milestones = [
      { date: state.currentDate, text: `Lesão em jogo: ${live.userInjured.type} (${live.userInjured.daysRemaining} dias).`, type: 'lesao' },
      ...p.milestones,
    ];
  }

  // Update personal goals
  const avgR = p.seasonStats.ratedGames > 0 ? round1(p.seasonStats.ratingSum / p.seasonStats.ratedGames) : 0;
  p.personalGoals = p.personalGoals.map((g) => {
    const current = g.category === 'Jogos' ? p.seasonStats.appearances : g.category === 'Nota' ? avgR : p.seasonStats.goals + p.seasonStats.assists;
    return {
      ...g,
      current,
      completed: g.completed || (g.category === 'Nota' ? p.seasonStats.ratedGames >= 5 && current >= g.target : current >= g.target),
    };
  });

  const userClub = clubs.find((c) => c.id === p.clubId)!;
  p.currentRole = evaluateSquadRole(p, userClub);
  p.marketValue = calculatePlayerMarketValue(p);

  let next: CareerState = {
    ...state,
    rngState: rng.getState(),
    fixtures,
    standings,
    clubs,
    player: p,
    liveMatch: null,
  };

  if (live.mediaHeadline) {
    next = addNews(next, {
      date: state.currentDate,
      category: 'Jogador',
      headline: live.mediaHeadline,
      body: live.managerNote ?? '',
      clubId: p.clubId,
      importance: live.userGoals >= 1 || live.userRating < 5.6 ? 'alta' : 'media',
    });
  }

  saveCareer(next);
  return next;
}

export function resolvePendingDecision(state: CareerState, decisionId: string, optionId: string): CareerState {
  const decision = state.pendingDecisions.find((d) => d.id === decisionId);
  if (!decision) return state;
  const opt = decision.options.find((o) => o.id === optionId);
  if (!opt) return state;

  let next: CareerState = {
    ...state,
    pendingDecisions: state.pendingDecisions.filter((d) => d.id !== decisionId),
    player: {
      ...state.player,
      relationships: { ...state.player.relationships },
    },
  };

  // Transfer offer shortcut decision
  if (decision.relatedOfferId) {
    return respondToTransferOffer(next, decision.relatedOfferId, optionId === 'accept');
  }

  const p = next.player;
  if (opt.tone === 'profissional') {
    p.relationships.treinador = clamp(p.relationships.treinador + 5, 5, 100);
    p.relationships.plantel = clamp(p.relationships.plantel + 3, 5, 100);
    p.morale = clamp(p.morale + 2, 10, 100);
  } else if (opt.tone === 'leal') {
    p.relationships.direcao = clamp(p.relationships.direcao + 5, 5, 100);
    p.relationships.adeptos = clamp(p.relationships.adeptos + 4, 5, 100);
    p.relationships.treinador = clamp(p.relationships.treinador + 3, 5, 100);
  } else if (opt.tone === 'ambicioso') {
    p.reputation = clamp(p.reputation + 2, 5, 100);
    p.confidence = clamp(p.confidence + 3, 10, 100);
    p.relationships.treinador = clamp(p.relationships.treinador - (optionId === 'agent' ? 6 : 1), 5, 100);
    if (optionId === 'loan_hint') p.loanListed = true;
  } else if (opt.tone === 'confronto') {
    p.relationships.treinador = clamp(p.relationships.treinador - 10, 5, 100);
    p.relationships.direcao = clamp(p.relationships.direcao - 4, 5, 100);
    p.relationships.adeptos = clamp(p.relationships.adeptos - 2, 5, 100);
    p.confidence = clamp(p.confidence + 2, 10, 100);
  } else {
    p.fatigue = clamp(p.fatigue - 3, 0, 100);
    p.condition = clamp(p.condition + 2, 40, 100);
  }

  const userClub = next.clubs.find((c) => c.id === p.clubId)!;
  p.currentRole = evaluateSquadRole(p, userClub);

  next = addNews(next, {
    date: next.currentDate,
    category: 'Jogador',
    headline: `Decisão de ${p.name}: "${opt.label}"`,
    body: `${decision.title} — ${opt.description}`,
    clubId: p.clubId,
    importance: 'baixa',
  });

  saveCareer(next);
  return next;
}

export function respondToTransferOffer(state: CareerState, offerId: string, accept: boolean): CareerState {
  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer || offer.status !== 'Pendente') return state;

  const targetClub = state.clubs.find((c) => c.id === offer.clubId);
  const oldClub = state.clubs.find((c) => c.id === state.player.clubId);
  if (!targetClub || !oldClub) return state;

  let next: CareerState = {
    ...state,
    offers: state.offers.map((o) =>
      o.id === offerId ? { ...o, status: accept ? 'Aceite' : 'Recusada' } : o
    ),
    pendingDecisions: state.pendingDecisions.filter((d) => d.relatedOfferId !== offerId),
  };

  if (!accept) {
    next.player = {
      ...next.player,
      relationships: {
        ...next.player.relationships,
        direcao: clamp(next.player.relationships.direcao + 4, 5, 100),
        adeptos: clamp(next.player.relationships.adeptos + 4, 5, 100),
      },
    };
    next = addNews(next, {
      date: next.currentDate,
      category: 'Mercado',
      headline: `${next.player.name} recusa oferta do ${targetClub.shortName}`,
      body: `O futebolista decidiu manter o foco no ${oldClub.name}, gesto apreciado pela direção e adeptos.`,
      clubId: oldClub.id,
      importance: 'media',
    });
    saveCareer(next);
    return next;
  }

  // Execute transfer or loan realistically
  const updatedClubs = next.clubs.map((c) => {
    if (c.id === oldClub.id) return { ...c, budget: c.budget + offer.fee };
    if (c.id === targetClub.id) return { ...c, budget: Math.max(0, c.budget - offer.fee) };
    return c;
  });

  const p = { ...next.player };
  p.clubId = targetClub.id;
  p.transferListed = false;
  p.loanListed = false;
  p.relationships = {
    treinador: 56,
    plantel: 54,
    direcao: 65,
    adeptos: 55,
    empresario: clamp(p.relationships.empresario + 6, 10, 100),
  };
  p.contract = {
    clubId: targetClub.id,
    weeklyWage: offer.weeklyWage,
    goalBonus: offer.goalBonus,
    appearanceBonus: Math.round(offer.weeklyWage * 0.08),
    releaseClause: offer.releaseClause,
    startSeason: next.seasonLabel,
    endSeasonYear: next.seasonStartYear + offer.contractYears,
    monthsRemaining: offer.contractYears * 12,
    promisedRole: offer.promisedRole,
    isLoan: offer.type === 'Empréstimo',
    parentClubId: offer.type === 'Empréstimo' ? oldClub.id : undefined,
  };
  p.currentRole = evaluateSquadRole(p, targetClub);
  p.marketValue = calculatePlayerMarketValue(p);
  p.milestones = [
    {
      date: next.currentDate,
      text: `${offer.type}: ${oldClub.shortName} → ${targetClub.name} (${offer.fee > 0 ? `${Math.round(offer.fee / 1000)} mil €` : 'Sem verba'}).`,
      type: 'mercado',
    },
    ...p.milestones,
  ];

  // Archive partial season stats if switching clubs mid-season
  if (p.seasonStats.appearances > 0) {
    p.careerHistory = [{ ...p.seasonStats }, ...p.careerHistory];
    p.seasonStats = {
      ...p.seasonStats,
      clubId: targetClub.id,
      clubName: targetClub.name,
      divisionName: targetClub.division === 'primeira' ? 'Primeira Divisão' : 'Segunda Divisão',
      appearances: 0,
      starts: 0,
      benchUnused: 0,
      minutes: 0,
      goals: 0,
      assists: 0,
      xg: 0,
      shots: 0,
      shotsOnTarget: 0,
      passesAttempted: 0,
      passesCompleted: 0,
      tacklesWon: 0,
      tacklesAttempted: 0,
      yellowCards: 0,
      redCards: 0,
      cleanSheets: 0,
      ratingSum: 0,
      ratedGames: 0,
    };
  } else {
    p.seasonStats = {
      ...p.seasonStats,
      clubId: targetClub.id,
      clubName: targetClub.name,
      divisionName: targetClub.division === 'primeira' ? 'Primeira Divisão' : 'Segunda Divisão',
    };
  }

  next = {
    ...next,
    clubs: updatedClubs,
    player: p,
    transferHistory: [
      {
        id: `tr-user-${Date.now()}`,
        date: next.currentDate,
        playerName: p.name,
        position: p.position,
        age: p.age,
        fromClubName: oldClub.shortName,
        toClubName: targetClub.shortName,
        fee: offer.fee,
        type: offer.type === 'Empréstimo' ? 'Empréstimo' : offer.type === 'Pré-Contrato' ? 'Livre' : 'Definitiva',
      },
      ...next.transferHistory,
    ],
  };

  next = addNews(next, {
    date: next.currentDate,
    category: 'Mercado',
    headline: `OFICIAL: ${p.name} reforça o ${targetClub.name}`,
    body: `Transferência por ${offer.type.toLowerCase()} concluída. O jogador inicia novo capítulo sob o comando de ${targetClub.manager.name}.`,
    clubId: targetClub.id,
    importance: 'alta',
  });

  saveCareer(next);
  return next;
}

export function updateTrainingPlan(state: CareerState, plan: TrainingPlan): CareerState {
  const next: CareerState = {
    ...state,
    player: {
      ...state.player,
      trainingPlan: plan,
    },
  };
  saveCareer(next);
  return next;
}

export function requestContractRenewal(state: CareerState): { state: CareerState; message: string; accepted: boolean } {
  const club = state.clubs.find((c) => c.id === state.player.clubId)!;
  const p = state.player;
  const avgR = p.recentRatings.length ? p.recentRatings.reduce((a, b) => a + b, 0) / p.recentRatings.length : 6.4;

  const willing =
    p.contract.monthsRemaining <= 18 ||
    (avgR >= 6.8 && p.relationships.treinador >= 50) ||
    p.relationships.direcao >= 68;

  if (!willing) {
    const next: CareerState = {
      ...state,
      player: {
        ...p,
        relationships: { ...p.relationships, direcao: clamp(p.relationships.direcao - 3, 5, 100) },
      },
    };
    saveCareer(next);
    return {
      state: next,
      accepted: false,
      message: `A direção do ${club.shortName} recusou renovar neste momento: considera que ainda é cedo ou exige maior rendimento em campo.`,
    };
  }

  const newWage = Math.max(
    Math.round(p.contract.weeklyWage * 1.15 / 50) * 50,
    estimateRealisticWage(p.overall, club.reputation)
  );
  const next: CareerState = {
    ...state,
    player: {
      ...p,
      contract: {
        ...p.contract,
        weeklyWage: Math.min(newWage, Math.round(club.wageBudgetWeekly * 0.14)),
        monthsRemaining: 36,
        endSeasonYear: state.seasonStartYear + 3,
      },
      relationships: {
        ...p.relationships,
        direcao: clamp(p.relationships.direcao + 6, 5, 100),
        adeptos: clamp(p.relationships.adeptos + 4, 5, 100),
      },
      milestones: [
        { date: state.currentDate, text: `Renovação de contrato com o ${club.shortName} por 3 épocas.`, type: 'clube' },
        ...p.milestones,
      ],
    },
  };
  saveCareer(next);
  return {
    state: next,
    accepted: true,
    message: `Renovação acordada! Novo salário de ${next.player.contract.weeklyWage.toLocaleString('pt-PT')} €/semana por mais 3 temporadas.`,
  };
}

export function changeAgent(state: CareerState, agentId: string): CareerState {
  if (state.player.agentId === agentId) return state;
  const agent = state.agents.find((a) => a.id === agentId);
  if (!agent) return state;
  let next: CareerState = {
    ...state,
    player: {
      ...state.player,
      agentId,
      relationships: { ...state.player.relationships, empresario: agent.trust },
    },
  };
  next = addNews(next, {
    date: next.currentDate,
    category: 'Jogador',
    headline: `${next.player.name} muda de representação para ${agent.name}`,
    body: `Passa a ser representado pela ${agent.agency} (perfil ${agent.style.toLowerCase()}, comissão ${(agent.commissionRate * 100).toFixed(0)}%).`,
    clubId: next.player.clubId,
    importance: 'baixa',
  });
  saveCareer(next);
  return next;
}

export function askAgentToScoutMarket(state: CareerState): { state: CareerState; message: string } {
  const rng = createRng(state.rngState);
  const agent = state.agents.find((a) => a.id === state.player.agentId)!;
  const window = getTransferWindow(state.currentDate);
  if (window === 'Fechado') {
    return {
      state,
      message: `O mercado está fechado. ${agent.name} diz que sondagens formais só surtem efeito em janeiro ou no verão.`,
    };
  }

  const avgR = state.player.recentRatings.length
    ? state.player.recentRatings.reduce((a, b) => a + b, 0) / state.player.recentRatings.length
    : 6.3;
  const chance = clamp((agent.network / 100) * 0.45 + (avgR - 6.2) * 0.25 + (state.player.loanListed || state.player.transferListed ? 0.22 : 0), 0.08, 0.72);

  if (!rng.chance(chance)) {
    const next = { ...state, rngState: rng.getState() };
    saveCareer(next);
    return {
      state: next,
      message: `${agent.name} contactou vários clubes, mas não há propostas concretas de momento. A forma desportiva e o momento de mercado não abriram vaga.`,
    };
  }

  const bidder = rng.pick(state.clubs.filter((c) => c.id !== state.player.clubId && c.reputation <= state.player.overall + 18));
  const isLoan = state.player.loanListed || (rng.chance(0.4) && state.player.age <= 22);
  const newOffer = {
    id: `off-ag-${rng.int(10000, 999999)}`,
    clubId: bidder.id,
    type: isLoan ? 'Empréstimo' as const : 'Transferência' as const,
    fee: isLoan ? 0 : Math.round((state.player.marketValue * rng.range(0.85, 1.12)) / 5000) * 5000,
    weeklyWage: Math.max(state.player.contract.weeklyWage, estimateRealisticWage(state.player.overall, bidder.reputation)),
    goalBonus: Math.round(state.player.contract.weeklyWage * 0.12),
    contractYears: isLoan ? 1 : rng.int(2, 3),
    promisedRole: state.player.overall >= bidder.reputation - 3 ? 'Titular' as const : 'Rotação' as const,
    releaseClause: Math.round(state.player.marketValue * 2.5 / 50000) * 50000,
    expiresInDays: 10,
    createdDate: state.currentDate,
    reason: `Contacto aberto por ${agent.name} (${agent.agency}).`,
    status: 'Pendente' as const,
  };

  const next: CareerState = {
    ...state,
    rngState: rng.getState(),
    offers: [newOffer, ...state.offers],
  };
  saveCareer(next);
  return {
    state: next,
    message: `${agent.name} conseguiu abrir negociações com o ${bidder.name} (${newOffer.type}). Verifica a secção Mercado para decidir.`,
  };
}

export function toggleTransferOrLoanListing(state: CareerState, kind: 'transfer' | 'loan'): CareerState {
  const p = { ...state.player, relationships: { ...state.player.relationships } };
  if (kind === 'transfer') {
    p.transferListed = !p.transferListed;
    if (p.transferListed) p.relationships.treinador = clamp(p.relationships.treinador - 8, 5, 100);
  } else {
    p.loanListed = !p.loanListed;
    if (p.loanListed) p.relationships.treinador = clamp(p.relationships.treinador - 3, 5, 100);
  }
  const next = { ...state, player: p };
  saveCareer(next);
  return next;
}
