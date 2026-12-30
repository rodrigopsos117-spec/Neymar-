import {
  CareerState,
  Club,
  DivisionId,
  Fixture,
  MarketTransferRecord,
  NewsItem,
  PendingDecision,
  PlayerAttributes,
  Position,
  StandingRow,
  TransferOffer,
  UserPlayer,
} from './types';
import { clamp, Rng, round1, round2 } from './rng';
import {
  calculateOverall,
  createInitialStandings,
  generateDivisionFixtures,
  generateManager,
  generateSquadPlayer,
  POSITION_GROUP,
  sortStandings,
  TACTICAL_SYSTEMS,
} from './data';
import {
  calculatePlayerMarketValue,
  estimateRealisticWage,
  evaluateSquadRole,
} from './economy';
import { simulateAutonomousMatch } from './matchEngine';

export function addDaysIso(iso: string, days: number): string {
  const d = new Date(iso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function getTransferWindow(isoDate: string): 'Verão' | 'Inverno' | 'Fechado' {
  const month = Number(isoDate.slice(5, 7)); // 1..12
  if (month === 7 || month === 8) return 'Verão';
  if (month === 1) return 'Inverno';
  return 'Fechado';
}

export function updateStandingForFixture(
  standings: Record<DivisionId, StandingRow[]>,
  fixture: Fixture
): Record<DivisionId, StandingRow[]> {
  if (!fixture.division || fixture.homeGoals === undefined || fixture.awayGoals === undefined) {
    return standings;
  }
  const div = fixture.division;
  const rows = standings[div].map((r) => ({ ...r, form: [...r.form] }));
  const home = rows.find((r) => r.clubId === fixture.homeClubId);
  const away = rows.find((r) => r.clubId === fixture.awayClubId);
  if (!home || !away) return standings;

  home.played += 1;
  away.played += 1;
  home.gf += fixture.homeGoals;
  home.ga += fixture.awayGoals;
  away.gf += fixture.awayGoals;
  away.ga += fixture.homeGoals;
  home.gd = home.gf - home.ga;
  away.gd = away.gf - away.ga;

  if (fixture.homeGoals > fixture.awayGoals) {
    home.won += 1;
    home.points += 3;
    home.form = (['V', ...home.form] as ('V' | 'E' | 'D')[]).slice(0, 5);
    away.lost += 1;
    away.form = (['D', ...away.form] as ('V' | 'E' | 'D')[]).slice(0, 5);
  } else if (fixture.homeGoals < fixture.awayGoals) {
    away.won += 1;
    away.points += 3;
    away.form = (['V', ...away.form] as ('V' | 'E' | 'D')[]).slice(0, 5);
    home.lost += 1;
    home.form = (['D', ...home.form] as ('V' | 'E' | 'D')[]).slice(0, 5);
  } else {
    home.drawn += 1;
    away.drawn += 1;
    home.points += 1;
    away.points += 1;
    home.form = (['E', ...home.form] as ('V' | 'E' | 'D')[]).slice(0, 5);
    away.form = (['E', ...away.form] as ('V' | 'E' | 'D')[]).slice(0, 5);
  }

  return {
    ...standings,
    [div]: sortStandings(rows),
  };
}

export function applyFixtureStatsToSquads(
  rng: Rng,
  clubs: Club[],
  fixture: Fixture
): Club[] {
  const homeGoals = fixture.homeGoals ?? 0;
  const awayGoals = fixture.awayGoals ?? 0;
  const events = fixture.events ?? [];

  return clubs.map((club) => {
    if (club.id !== fixture.homeClubId && club.id !== fixture.awayClubId) return club;
    const isHome = club.id === fixture.homeClubId;
    const result: 'V' | 'E' | 'D' =
      (isHome && homeGoals > awayGoals) || (!isHome && awayGoals > homeGoals)
        ? 'V'
        : homeGoals === awayGoals
          ? 'E'
          : 'D';

    const clubGoalsEvents = events.filter((e) => e.type === 'golo' && e.clubId === club.id);
    const updatedSquad = club.squad.map((p) => {
      const scored = clubGoalsEvents.filter((e) => e.playerName === p.name).length;
      const assisted = clubGoalsEvents.filter((e) => e.assistName === p.name).length;
      const playedThisMatch = p.injuredDays <= 0 && (p.role === 'Titular Indiscutível' || p.role === 'Titular' || rng.chance(0.45));
      const ratingDelta = result === 'V' ? rng.range(0.1, 0.7) : result === 'D' ? rng.range(-0.8, 0.1) : rng.range(-0.3, 0.3);
      return {
        ...p,
        goals: p.goals + scored,
        assists: p.assists + assisted,
        appearances: p.appearances + (playedThisMatch ? 1 : 0),
        ratingSum: p.ratingSum + (playedThisMatch ? round1(clamp(6.4 + ratingDelta + scored * 0.6 + assisted * 0.35, 4.8, 9.2)) : 0),
        form: clamp(Math.round(p.form + (result === 'V' ? rng.int(1, 3) : result === 'D' ? rng.int(-4, -1) : rng.int(-1, 1))), 28, 95),
        condition: clamp(p.condition - (playedThisMatch ? rng.int(6, 12) : 0), 62, 100),
      };
    });

    const jobDelta =
      result === 'V'
        ? club.objective === 'Título' ? 2 : 3.5
        : result === 'D'
          ? club.objective === 'Título' ? -7 : club.objective === 'Manutenção' ? -2.5 : -4.5
          : club.objective === 'Título' ? -2.5 : 0.5;

    return {
      ...club,
      squad: updatedSquad,
      form: [result, ...club.form].slice(0, 5),
      fanPatience: clamp(Math.round(club.fanPatience + jobDelta * 0.8), 12, 98),
      manager: {
        ...club.manager,
        jobSecurity: clamp(Math.round(club.manager.jobSecurity + jobDelta), 8, 98),
      },
    };
  });
}

export function applyWeeklyTrainingAndRecovery(
  rng: Rng,
  player: UserPlayer,
  club: Club
): { player: UserPlayer; note: string | null } {
  const next: UserPlayer = {
    ...player,
    attributes: { ...player.attributes },
    attributeProgress: { ...player.attributeProgress },
    relationships: { ...player.relationships },
  };

  // Recovery from fatigue and injuries
  const facilityBonus = 0.72 + (club.facilities / 100) * 0.55;
  const ageFactor =
    next.age <= 20 ? 1.35 : next.age <= 23 ? 1.15 : next.age <= 26 ? 0.92 : next.age <= 29 ? 0.55 : -0.25;

  const intensityMap = {
    Leve: { gain: 0.58, fatigue: 3, injRisk: 0.002 },
    Normal: { gain: 1.0, fatigue: 7, injRisk: 0.008 },
    Alta: { gain: 1.42, fatigue: 14, injRisk: 0.022 },
    Extra: { gain: 1.75, fatigue: 21, injRisk: 0.044 },
  };
  const ic = intensityMap[next.trainingPlan.intensity];

  // Behavior impacts relationships and tiny training effectiveness
  if (next.trainingPlan.behavior === 'Exemplar') {
    next.relationships.treinador = clamp(next.relationships.treinador + 0.9, 5, 100);
    next.relationships.plantel = clamp(next.relationships.plantel + 0.6, 5, 100);
  } else if (next.trainingPlan.behavior === 'Profissional') {
    next.relationships.treinador = clamp(next.relationships.treinador + 0.25, 5, 100);
  } else if (next.trainingPlan.behavior === 'Descontraído') {
    next.relationships.treinador = clamp(next.relationships.treinador - 0.8, 5, 100);
    next.fatigue = clamp(next.fatigue - 4, 0, 100);
  } else if (next.trainingPlan.behavior === 'Conflituoso') {
    next.relationships.treinador = clamp(next.relationships.treinador - 2.2, 5, 100);
    next.relationships.plantel = clamp(next.relationships.plantel - 1.2, 5, 100);
  }

  let note: string | null = null;

  // Recover if injured
  if (next.injury) {
    // Only gentle recovery
    next.fatigue = clamp(next.fatigue - 10, 0, 100);
    next.condition = clamp(next.condition + 6, 40, 100);
    return { player: next, note: null };
  }

  // Training injury check (realistic fatigue-linked)
  const effectiveInjRisk = ic.injRisk + (next.fatigue > 68 ? 0.032 : next.fatigue > 50 ? 0.012 : 0);
  if (next.trainingPlan.focus !== 'Recuperação' && rng.chance(effectiveInjRisk)) {
    const days = rng.chance(0.22) ? rng.int(16, 35) : rng.int(4, 12);
    const sev = days >= 16 ? 'Moderada' : 'Ligeira';
    const inj = {
      type: rng.pick(['Sobrecarga muscular no treino', 'Micro-rotura no gémeo', 'Entorse no tornozelo']),
      severity: sev as 'Ligeira' | 'Moderada',
      daysRemaining: days,
      totalDays: days,
      occurredOn: '',
    };
    next.injury = inj;
    next.injuryHistory = [inj, ...next.injuryHistory].slice(0, 12);
    return { player: next, note: `Lesionaste-te no treino (${inj.type} · ${days} dias).` };
  }

  // Select attribute targets by focus
  const focusAttrs: Record<string, (keyof PlayerAttributes)[]> = {
    Técnico: POSITION_GROUP[next.position] === 'GR' ? ['reflexos', 'jogoMaos', 'passe', 'controloBola'] : ['passe', 'controloBola', 'drible', 'finalizacao', 'cruzamento'],
    Físico: ['velocidade', 'aceleracao', 'resistencia', 'forca', 'agilidade'],
    Tático: ['posicionamento', 'visaoJogo', 'decisoes', 'trabalhoEquipa', 'marcacao'],
    Mental: ['compostura', 'decisoes', 'lideranca', 'trabalhoEquipa'],
    Especialização:
      POSITION_GROUP[next.position] === 'GR'
        ? ['reflexos', 'jogoMaos', 'posicionamento']
        : POSITION_GROUP[next.position] === 'DEF'
          ? ['desarme', 'marcacao', 'cabecamento', 'posicionamento']
          : POSITION_GROUP[next.position] === 'MED'
            ? ['passe', 'visaoJogo', 'resistencia', 'controloBola']
            : ['finalizacao', 'velocidade', 'drible', 'compostura'],
    Equilibrado: ['passe', 'controloBola', 'posicionamento', 'resistencia', 'decisoes'],
    Recuperação: [],
  };

  if (next.trainingPlan.focus === 'Recuperação') {
    next.fatigue = clamp(next.fatigue - 18, 0, 100);
    next.condition = clamp(next.condition + 16, 40, 100);
  } else {
    next.fatigue = clamp(next.fatigue + ic.fatigue - 7, 0, 100);
    next.condition = clamp(100 - Math.round(next.fatigue * 0.52), 45, 100);
    const targets = focusAttrs[next.trainingPlan.focus];
    const capGap = Math.max(0, next.potentialCap - next.overall);
    const capMult = capGap <= 0 ? 0.12 : clamp(capGap / 14, 0.25, 1.0);
    const behaviorMult =
      next.trainingPlan.behavior === 'Exemplar' ? 1.2 : next.trainingPlan.behavior === 'Profissional' ? 1.0 : next.trainingPlan.behavior === 'Descontraído' ? 0.72 : 0.6;

    const improvedAttrs: string[] = [];
    for (const attr of targets) {
      const baseGain = 0.11 * ic.gain * facilityBonus * behaviorMult * capMult * (ageFactor >= 0 ? ageFactor : 0.1);
      const prevProg = next.attributeProgress[attr] ?? 0;
      const sum = prevProg + baseGain * rng.range(0.65, 1.35);
      if (sum >= 1.0 && next.attributes[attr] < 96) {
        next.attributes[attr] += 1;
        next.attributeProgress[attr] = round2(sum - 1.0);
        improvedAttrs.push(attr);
      } else {
        next.attributeProgress[attr] = round2(sum);
      }
    }

    // Age decline after 30
    if (ageFactor < 0 && rng.chance(0.28)) {
      const physicalDecline = rng.pick(['velocidade', 'aceleracao', 'resistencia'] as (keyof PlayerAttributes)[]);
      if (next.attributes[physicalDecline] > 42) next.attributes[physicalDecline] -= 1;
    }

    const newOverall = calculateOverall(next.attributes, next.position);
    if (newOverall !== next.overall) {
      const delta = newOverall > next.overall ? 'subiu' : 'desceu';
      note = `A tua avaliação geral ${delta} para ${newOverall} com base no rendimento de treino.`;
      next.overall = newOverall;
    } else if (improvedAttrs.length > 0 && rng.chance(0.45)) {
      note = `Evoluíste um ponto em ${improvedAttrs[0]} graças à consistência semanal.`;
    }
  }

  next.currentRole = evaluateSquadRole(next, club);
  next.marketValue = calculatePlayerMarketValue(next);
  return { player: next, note };
}

export function runAutonomousWorldTick(
  rng: Rng,
  state: CareerState
): CareerState {
  let clubs = state.clubs.map((c) => ({ ...c, squad: [...c.squad], manager: { ...c.manager } }));
  const news: NewsItem[] = [...state.news];
  const transferHistory: MarketTransferRecord[] = [...state.transferHistory];
  const pendingDecisions: PendingDecision[] = [...state.pendingDecisions];
  const offers: TransferOffer[] = [...state.offers];
  let player = { ...state.player, relationships: { ...state.player.relationships } };

  const userClub = clubs.find((c) => c.id === player.clubId);

  // 1. Heal AI squad injuries slightly
  clubs = clubs.map((c) => ({
    ...c,
    squad: c.squad.map((p) => ({
      ...p,
      injuredDays: Math.max(0, p.injuredDays - 7),
      condition: clamp(p.condition + 6, 60, 100),
    })),
  }));

  // 2. Manager crisis & sackings (independent emergent world!)
  clubs = clubs.map((club) => {
    if (club.manager.jobSecurity <= 20 && rng.chance(0.45)) {
      const oldName = club.manager.name;
      const newManager = generateManager(rng, club.reputation);
      news.unshift({
        id: `news-sack-${Date.now()}-${rng.int(10, 9999)}`,
        date: state.currentDate,
        category: 'Crise',
        headline: `${club.name} dispensa ${oldName} e contrata ${newManager.name}`,
        body: `Após uma sequência de maus resultados, a direção do ${club.name} avançou para a chicotada psicológica. ${newManager.name} assume com sistema ${newManager.system} (${newManager.style}).`,
        clubId: club.id,
        importance: club.id === player.clubId ? 'alta' : 'media',
      });

      if (club.id === player.clubId) {
        player.relationships.treinador = rng.int(42, 62);
        player.milestones = [
          { date: state.currentDate, text: `Novo treinador no ${club.shortName}: ${newManager.name} (${newManager.system}).`, type: 'clube' },
          ...player.milestones,
        ];
        pendingDecisions.unshift({
          id: `dec-newmgr-${rng.int(1000, 99999)}`,
          type: 'treinador',
          title: 'Reunião inicial com o novo treinador',
          source: newManager.name,
          date: state.currentDate,
          context: `${newManager.name} assumiu o comando do ${club.name} e quer implementar o sistema ${newManager.system}. Como te posicionas nesta primeira conversa?`,
          urgent: true,
          options: [
            { id: 'opt-adapt', label: 'Mostrar total disponibilidade tática', description: 'Reforça confiança com o treinador e respeito no balneário.', tone: 'profissional' },
            { id: 'opt-claim', label: 'Reivindicar estatuto de titular', description: 'Pode impressionar se tiveres nível, ou gerar desconfiança.', tone: 'ambicioso' },
            { id: 'opt-quiet', label: 'Preferir falar apenas em campo', description: 'Postura neutra e discreta.', tone: 'cauteloso' },
          ],
        });
      }
      return { ...club, manager: newManager, fanPatience: clamp(club.fanPatience + 18, 40, 85) };
    }

    // Occasional tactical tweak mid-season if struggling
    if (club.manager.jobSecurity < 44 && rng.chance(0.14)) {
      const alt = rng.pick(TACTICAL_SYSTEMS.filter((s) => s !== club.manager.system));
      if (club.id === player.clubId) {
        news.unshift({
          id: `news-tac-${rng.int(1000, 99999)}`,
          date: state.currentDate,
          category: 'Clube',
          headline: `${club.manager.name} altera estrutura tática para ${alt}`,
          body: `Perante resultados irregulares, o treinador do ${club.name} testa um novo desenho tático que poderá mexer na hierarquia do plantel.`,
          clubId: club.id,
          importance: 'alta',
        });
      }
      return { ...club, manager: { ...club.manager, system: alt, jobSecurity: club.manager.jobSecurity + 5 } };
    }

    return club;
  });

  // 3. Autonomous transfer market during open windows
  const window = getTransferWindow(state.currentDate);
  if (window !== 'Fechado' && rng.chance(0.55)) {
    const buyer = rng.pick(clubs.filter((c) => c.budget >= 350000));
    const seller = rng.pick(clubs.filter((c) => c.id !== buyer.id && c.squad.length > 18));
    if (buyer && seller) {
      const candidates = seller.squad.filter((p) => p.marketValue <= buyer.budget * 0.5 && p.overall <= buyer.reputation + 4);
      if (candidates.length > 0) {
        const target = rng.pick(candidates);
        const fee = Math.round((target.marketValue * rng.range(0.85, 1.18)) / 10000) * 10000;
        if (fee <= buyer.budget) {
          buyer.budget -= fee;
          seller.budget += fee;
          seller.squad = seller.squad.filter((p) => p.id !== target.id);
          buyer.squad.push({ ...target, wage: estimateRealisticWage(target.overall, buyer.reputation), morale: 78, form: 66 });

          transferHistory.unshift({
            id: `tr-${rng.int(10000, 999999)}`,
            date: state.currentDate,
            playerName: target.name,
            position: target.position,
            age: target.age,
            fromClubName: seller.shortName,
            toClubName: buyer.shortName,
            fee,
            type: 'Definitiva',
          });

          // If user's club signed a direct competitor at their position -> real hierarchy shakeup!
          if (buyer.id === player.clubId && target.position === player.position) {
            news.unshift({
              id: `news-rival-${rng.int(1000, 99999)}`,
              date: state.currentDate,
              category: 'Mercado',
              headline: `${buyer.name} reforça posição de ${player.name} com ${target.name}`,
              body: `A chegada de ${target.name} (${target.age} anos, proveniente do ${seller.name}) aumenta a concorrência direta no plantel.`,
              clubId: buyer.id,
              importance: 'alta',
            });
          } else if (fee >= 1_500_000 || buyer.id === player.clubId || seller.id === player.clubId) {
            news.unshift({
              id: `news-tr-${rng.int(1000, 99999)}`,
              date: state.currentDate,
              category: 'Mercado',
              headline: `${target.name} troca o ${seller.shortName} pelo ${buyer.shortName}`,
              body: `Negócio concluído por cerca de ${Math.round(fee / 1000)} mil €. O clube comprador procura reforçar opções para a época.`,
              clubId: buyer.id,
              importance: 'media',
            });
          }
        }
      }
    }
  }

  // 4. Realistic independent transfer/loan interest in user player (NEVER forced!)
  if (window !== 'Fechado' && offers.filter((o) => o.status === 'Pendente').length < 2) {
    const avgRating = player.recentRatings.length
      ? player.recentRatings.reduce((a, b) => a + b, 0) / player.recentRatings.length
      : 6.3;
    const isBosman = player.contract.monthsRemaining <= 6;
    const interestChance =
      (player.transferListed || player.loanListed ? 0.16 : 0.04) +
      (avgRating >= 7.1 ? 0.1 : avgRating >= 6.8 ? 0.04 : -0.02) +
      (player.age <= 22 && player.overall >= 58 ? 0.05 : 0) +
      (isBosman ? 0.09 : 0);

    if (rng.chance(clamp(interestChance, 0.015, 0.34))) {
      const potentialClubs = clubs.filter(
        (c) =>
          c.id !== player.clubId &&
          c.reputation >= player.overall - 14 &&
          c.reputation <= player.overall + 18 &&
          c.budget >= player.marketValue * 0.5
      );
      if (potentialClubs.length > 0) {
        const bidder = rng.pick(potentialClubs);
        const isLoan = player.loanListed || (bidder.reputation <= player.overall + 2 && rng.chance(0.32) && player.age <= 22);
        const isPre = !isLoan && isBosman && rng.chance(0.55);
        const offerType: TransferOffer['type'] = isPre ? 'Pré-Contrato' : isLoan ? 'Empréstimo' : 'Transferência';
        const fee = offerType === 'Transferência' ? Math.round((player.marketValue * rng.range(0.85, 1.15)) / 5000) * 5000 : 0;
        const wage = Math.max(player.contract.weeklyWage * (offerType === 'Empréstimo' ? 1.0 : 1.12), estimateRealisticWage(player.overall, bidder.reputation));
        const promisedRole =
          player.overall >= bidder.reputation - 3 ? 'Titular' : player.overall >= bidder.reputation - 8 ? 'Rotação' : 'Banco / Suplente';

        const newOffer: TransferOffer = {
          id: `off-${rng.int(10000, 999999)}`,
          clubId: bidder.id,
          type: offerType,
          fee,
          weeklyWage: Math.round(wage / 50) * 50,
          goalBonus: Math.round(wage * 0.14),
          contractYears: offerType === 'Empréstimo' ? 1 : rng.int(2, 4),
          promisedRole,
          releaseClause: Math.round(player.marketValue * rng.range(2.2, 4.0) / 50000) * 50000,
          expiresInDays: 10,
          createdDate: state.currentDate,
          reason:
            offerType === 'Empréstimo'
              ? `O ${bidder.shortName} procura reforço imediato com garantia de minutos.`
              : offerType === 'Pré-Contrato'
                ? `Aproveita o fim de contrato para apresentar projeto a custo zero.`
                : avgRating >= 7.0
                  ? `Observadores impressionados com as tuas exibições recentes.`
                  : `Procura profundidade de plantel para a época em curso.`,
          status: 'Pendente',
        };
        offers.unshift(newOffer);
        pendingDecisions.unshift({
          id: `dec-off-${newOffer.id}`,
          type: 'transferencia',
          title: `Proposta de ${offerType}: ${bidder.name}`,
          source: 'Mercado de Transferências',
          date: state.currentDate,
          context: `O ${bidder.name} apresentou proposta formal (${Math.round(newOffer.weeklyWage)} €/semana · estatuto previsto: ${newOffer.promisedRole}). ${newOffer.reason}`,
          urgent: true,
          relatedOfferId: newOffer.id,
          options: [
            { id: 'accept', label: 'Aceitar proposta', description: `Transferência imediata para o ${bidder.shortName}.`, tone: 'ambicioso' },
            { id: 'reject', label: 'Recusar e permanecer', description: 'Manténs o contrato atual. Pode reforçar lealdade no clube.', tone: 'leal' },
          ],
        });
        news.unshift({
          id: `news-off-${rng.int(1000, 99999)}`,
          date: state.currentDate,
          category: 'Mercado',
          headline: `${bidder.name} avança com proposta por ${player.name}`,
          body: `Segundo apurado junto do mercado, o clube da ${bidder.division === 'primeira' ? 'Primeira' : 'Segunda'} Divisão apresentou oferta formal de ${offerType.toLowerCase()}.`,
          clubId: bidder.id,
          importance: 'alta',
        });
      }
    }
  }

  // 5. Emergent player decisions (media, teammates, coach) — never decided automatically!
  if (pendingDecisions.length < 3 && rng.chance(0.18) && userClub) {
    const avgRating = player.recentRatings.length
      ? player.recentRatings.reduce((a, b) => a + b, 0) / player.recentRatings.length
      : 6.5;

    if (player.currentRole === 'Banco / Suplente' && player.seasonStats.appearances >= 3 && rng.chance(0.5)) {
      pendingDecisions.unshift({
        id: `dec-bench-${rng.int(1000, 99999)}`,
        type: 'media',
        title: 'Questão da imprensa sobre falta de minutos',
        source: 'Jornal Desportivo',
        date: state.currentDate,
        context: `Após mais uma semana sem titularidade no ${userClub.name}, um jornalista pergunta se estás frustrado com as opções de ${userClub.manager.name}.`,
        urgent: false,
        options: [
          { id: 'calm', label: 'Respeitar decisões e trabalhar mais', description: 'Agrada ao treinador e protege o balneário.', tone: 'profissional' },
          { id: 'pressure', label: 'Admitir frustração e pedir minutos', description: 'Aumenta pressão no treinador; risco de desgaste.', tone: 'confronto' },
          { id: 'agent', label: 'Deixar futuro em aberto para o mercado', description: 'Atraí curiosidade de clubes, mas irrita direção.', tone: 'ambicioso' },
        ],
      });
    } else if (avgRating >= 7.1) {
      pendingDecisions.unshift({
        id: `dec-praise-${rng.int(1000, 99999)}`,
        type: 'media',
        title: 'Entrevista após boa sequência de jogos',
        source: 'Rádio Relvado',
        date: state.currentDate,
        context: `As tuas boas exibições colocam o teu nome em destaque no ${userClub.name}. Qual é a tua mensagem para os adeptos?`,
        urgent: false,
        options: [
          { id: 'humble', label: 'Valorizar o trabalho coletivo', description: 'Sobe respeito do plantel e treinador.', tone: 'leal' },
          { id: 'ambitious', label: 'Apontar a metas individuais mais altas', description: 'Aumenta reputação, mas exige consistência.', tone: 'ambicioso' },
          { id: 'skip', label: 'Recusar entrevista e focar no treino', description: 'Discrição total, leve melhoria de foco.', tone: 'cauteloso' },
        ],
      });
    } else {
      pendingDecisions.unshift({
        id: `dec-mate-${rng.int(1000, 99999)}`,
        type: 'colega',
        title: 'Dinâmica de balneário no treino',
        source: 'Plantel',
        date: state.currentDate,
        context: `Um colega veterano sugere uma sessão extra de finalização e análise de vídeo depois do treino de terça-feira.`,
        urgent: false,
        options: [
          { id: 'join', label: 'Participar na sessão extra', description: 'Pequeno ganho de confiança e relação, leve fadiga.', tone: 'profissional' },
          { id: 'rest', label: 'Priorizar recuperação física', description: 'Recupera energia, reação neutra do grupo.', tone: 'cauteloso' },
        ],
      });
    }
  }

  // Expire old offers
  const updatedOffers = offers.map((o) => {
    if (o.status !== 'Pendente') return o;
    const left = o.expiresInDays - 7;
    return left <= 0 ? { ...o, expiresInDays: 0, status: 'Expirada' as const } : { ...o, expiresInDays: left };
  });

  // Update player contract countdown (approx 1 month per 4 weeks)
  if (state.weekNumber % 4 === 0 && player.contract.monthsRemaining > 0) {
    player.contract = {
      ...player.contract,
      monthsRemaining: Math.max(0, player.contract.monthsRemaining - 1),
    };
  }

  // Weekly wage payment
  const agent = state.agents.find((a) => a.id === player.agentId);
  const netWage = Math.round(player.contract.weeklyWage * (1 - (agent?.commissionRate ?? 0.06)));
  player.bankBalance += netWage;
  player.totalCareerEarnings += netWage;

  return {
    ...state,
    clubs,
    player,
    news: news.slice(0, 60),
    transferHistory: transferHistory.slice(0, 60),
    pendingDecisions: pendingDecisions.slice(0, 8),
    offers: updatedOffers.slice(0, 20),
    transferWindow: window,
  };
}

export function simulatePendingFixturesUpTo(
  rng: Rng,
  state: CareerState,
  targetDate: string,
  skipUserFixtureId?: string
): CareerState {
  let fixtures = [...state.fixtures];
  let clubs = state.clubs;
  let standings = state.standings;

  for (let i = 0; i < fixtures.length; i++) {
    const f = fixtures[i];
    if (f.played || f.date > targetDate) continue;
    if (f.id === skipUserFixtureId) continue;
    if (f.homeClubId === state.player.clubId || f.awayClubId === state.player.clubId) {
      // Never silently skip user match unless explicitly asked
      continue;
    }

    const home = clubs.find((c) => c.id === f.homeClubId);
    const away = clubs.find((c) => c.id === f.awayClubId);
    if (!home || !away) continue;

    const playedFixture = simulateAutonomousMatch(rng, f, home, away);
    fixtures[i] = playedFixture;
    standings = updateStandingForFixture(standings, playedFixture);
    clubs = applyFixtureStatsToSquads(rng, clubs, playedFixture);
  }

  return {
    ...state,
    fixtures,
    clubs,
    standings,
  };
}

export function rolloverSeason(rng: Rng, state: CareerState): CareerState {
  const primeiraTable = sortStandings(state.standings.primeira);
  const segundaTable = sortStandings(state.standings.segunda);
  const pChamp = state.clubs.find((c) => c.id === primeiraTable[0]?.clubId);
  const sChamp = state.clubs.find((c) => c.id === segundaTable[0]?.clubId);
  const userClub = state.clubs.find((c) => c.id === state.player.clubId)!;

  // Find top scorer in Primeira Divisão
  let topScorer = { name: '—', clubName: '—', goals: 0 };
  for (const club of state.clubs) {
    for (const sp of club.squad) {
      if (sp.goals > topScorer.goals) {
        topScorer = { name: sp.name, clubName: club.shortName, goals: sp.goals };
      }
    }
  }
  if (state.player.seasonStats.goals > topScorer.goals) {
    topScorer = {
      name: state.player.name,
      clubName: userClub.shortName,
      goals: state.player.seasonStats.goals,
    };
  }

  const userDivTable = userClub.division === 'primeira' ? primeiraTable : segundaTable;
  const userFinish = userDivTable.findIndex((r) => r.clubId === userClub.id) + 1;
  const avgRating =
    state.player.seasonStats.ratedGames > 0
      ? round1(state.player.seasonStats.ratingSum / state.player.seasonStats.ratedGames)
      : 0;

  // Promotion & Relegation (bottom 2 of Primeira go down, top 2 of Segunda come up)
  const relegatedIds = primeiraTable.slice(-2).map((r) => r.clubId);
  const promotedIds = segundaTable.slice(0, 2).map((r) => r.clubId);

  const nextStartYear = state.seasonStartYear + 1;
  const nextSeasonLabel = `${nextStartYear}/${String(nextStartYear + 1).slice(-2)}`;
  const nextStartDate = `${nextStartYear}-08-08`;

  const updatedClubs = state.clubs.map((c) => {
    let div: DivisionId = c.division;
    if (relegatedIds.includes(c.id)) div = 'segunda';
    else if (promotedIds.includes(c.id)) div = 'primeira';

    // Age squads & regenerate retirees
    const agedSquad = c.squad.map((p) => {
      if (p.age >= 35 && rng.chance(0.55)) {
        return generateSquadPlayer(rng, c.id, rng.int(100, 999), p.position, c.reputation, -1);
      }
      const nextAge = p.age + 1;
      const delta = nextAge <= 22 ? rng.int(0, 3) : nextAge >= 31 ? rng.int(-2, 0) : rng.int(-1, 1);
      return {
        ...p,
        age: nextAge,
        overall: clamp(p.overall + delta, 38, p.potential),
        contractMonths: Math.max(6, p.contractMonths - 12),
        goals: 0,
        assists: 0,
        appearances: 0,
        ratingSum: 0,
      };
    });

    return {
      ...c,
      division: div,
      squad: agedSquad,
      form: [],
      objective: (
        div === 'segunda' && c.reputation >= 50
          ? 'Subida de Divisão'
          : div === 'primeira' && c.reputation >= 80
            ? 'Título'
            : div === 'primeira' && c.reputation >= 70
              ? 'Competições Europeias'
              : div === 'primeira' && c.reputation <= 58
                ? 'Manutenção'
                : 'Meio da Tabela'
      ) as Club['objective'],
    };
  });

  const trophies = [...state.player.trophies];
  if (pChamp?.id === userClub.id) {
    trophies.push({ season: state.seasonLabel, title: 'Campeão da Primeira Divisão', clubName: userClub.name });
  } else if (sChamp?.id === userClub.id) {
    trophies.push({ season: state.seasonLabel, title: 'Campeão da Segunda Divisão', clubName: userClub.name });
  }

  const nextUserClub = updatedClubs.find((c) => c.id === state.player.clubId)!;
  const archive = {
    season: state.seasonLabel,
    primeiraChampion: pChamp?.name ?? '—',
    segundaChampion: sChamp?.name ?? '—',
    cupWinner: pChamp?.name ?? '—',
    topScorer,
    userClubName: userClub.name,
    userPositionFinish: userFinish || 0,
    userAppearances: state.player.seasonStats.appearances,
    userGoals: state.player.seasonStats.goals,
    userAssists: state.player.seasonStats.assists,
    userAvgRating: avgRating,
  };

  // End loan if applicable
  let nextPlayerClubId = state.player.clubId;
  let nextContract = { ...state.player.contract };
  if (nextContract.isLoan && nextContract.parentClubId) {
    nextPlayerClubId = nextContract.parentClubId;
    nextContract = {
      ...nextContract,
      clubId: nextPlayerClubId,
      isLoan: false,
      parentClubId: undefined,
      monthsRemaining: Math.max(12, nextContract.monthsRemaining),
    };
  }

  const newClubObj = updatedClubs.find((c) => c.id === nextPlayerClubId) ?? nextUserClub;

  const updatedPlayer: UserPlayer = {
    ...state.player,
    clubId: nextPlayerClubId,
    age: state.player.age + 1,
    condition: 98,
    fatigue: 4,
    sharpness: 68,
    suspendedMatches: 0,
    yellowAccumulated: 0,
    trophies,
    contract: {
      ...nextContract,
      monthsRemaining: Math.max(0, nextContract.monthsRemaining - 1),
    },
    careerHistory: [state.player.seasonStats, ...state.player.careerHistory],
    seasonStats: {
      season: nextSeasonLabel,
      clubId: newClubObj.id,
      clubName: newClubObj.name,
      divisionName: newClubObj.division === 'primeira' ? 'Primeira Divisão' : 'Segunda Divisão',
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
    milestones: [
      {
        date: nextStartDate,
        text: `Início da época ${nextSeasonLabel} ao serviço do ${newClubObj.shortName} (${userFinish}º na época anterior).`,
        type: 'carreira',
      },
      ...state.player.milestones,
    ],
  };

  const primeiraIds = updatedClubs.filter((c) => c.division === 'primeira').map((c) => c.id);
  const segundaIds = updatedClubs.filter((c) => c.division === 'segunda').map((c) => c.id);
  const fixtures = [
    ...generateDivisionFixtures(primeiraIds, 'primeira', nextStartDate),
    ...generateDivisionFixtures(segundaIds, 'segunda', nextStartDate),
  ].sort((a, b) => a.date.localeCompare(b.date));

  const news: NewsItem[] = [
    {
      id: `news-season-${nextStartYear}`,
      date: nextStartDate,
      category: 'Liga',
      headline: `Arranca a época ${nextSeasonLabel}! ${pChamp?.shortName} defende o título`,
      body: `Depois de uma temporada intensa, o ${sChamp?.name} junta-se à Primeira Divisão. O mercado de verão está aberto e todos os plantéis arrancam do zero.`,
      importance: 'alta',
    },
    ...state.news,
  ];

  // Ensure contract renewal decision if running out
  const pendingDecisions = [...state.pendingDecisions];
  if (updatedPlayer.contract.monthsRemaining <= 10) {
    pendingDecisions.unshift({
      id: `dec-exp-${nextStartYear}`,
      type: 'contrato',
      title: 'Último ano de contrato',
      source: 'Direção Desportiva',
      date: nextStartDate,
      context: `Entras na fase decisiva do teu vínculo com o ${newClubObj.name}. Podes negociar renovação ou explorar o mercado em regime livre (regra Bosman).`,
      urgent: true,
      options: [
        { id: 'renew', label: 'Manifestar intenção de renovar', description: 'Mostra compromisso com o clube.', tone: 'leal' },
        { id: 'explore', label: 'Manter opções em aberto', description: 'Facilita abordagens externas.', tone: 'ambicioso' },
      ],
    });
  }

  return {
    ...state,
    seasonStartYear: nextStartYear,
    seasonLabel: nextSeasonLabel,
    currentDate: `${nextStartYear}-07-15`,
    weekNumber: 1,
    transferWindow: 'Verão',
    clubs: updatedClubs,
    player: updatedPlayer,
    fixtures,
    standings: createInitialStandings(updatedClubs),
    seasonArchives: [archive, ...state.seasonArchives],
    pendingDecisions,
    news: news.slice(0, 60),
    liveMatch: null,
  };
}

export function getNextUserFixture(state: CareerState): Fixture | null {
  return (
    state.fixtures.find(
      (f) =>
        !f.played &&
        (f.homeClubId === state.player.clubId || f.awayClubId === state.player.clubId)
    ) ?? null
  );
}

export function getDivisionLabel(div: DivisionId): string {
  return div === 'primeira' ? 'Primeira Divisão' : 'Segunda Divisão';
}

export function getPositionBadgeColor(pos: Position): string {
  const g = POSITION_GROUP[pos];
  if (g === 'GR') return 'text-amber-300';
  if (g === 'DEF') return 'text-sky-300';
  if (g === 'MED') return 'text-emerald-300';
  return 'text-rose-300';
}

export function addNews(state: CareerState, item: Omit<NewsItem, 'id'>): CareerState {
  return {
    ...state,
    news: [{ ...item, id: `news-${Date.now()}-${Math.floor(Math.random() * 9999)}` }, ...state.news].slice(0, 60),
  };
}
