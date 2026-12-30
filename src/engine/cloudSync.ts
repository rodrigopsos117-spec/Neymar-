import {
  User,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { CareerState, Club, Fixture } from './types';
import {
  auth,
  db,
  getQuotaUpgradeUrl,
  googleProvider,
  handleFirestoreError,
  isQuotaExceededError,
  OperationType,
} from './firebase';

const CAREER_DOC_ID = 'active';
const SCHEMA_VERSION = 1;

export interface CloudCareerMeta {
  exists: boolean;
  playerName?: string;
  clubName?: string;
  seasonLabel?: string;
  currentDate?: string;
  overall?: number;
  position?: string;
  updatedAtIso?: string;
}

// Firestore rejects undefined values anywhere inside nested maps/arrays
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

function compactFixtureForCloud(f: Fixture, userClubId: string): Fixture {
  const isUserFixture = f.homeClubId === userClubId || f.awayClubId === userClubId;
  // Keep full events for user matches (capped at 40); trim commentary on AI-only matches to preserve free-tier quota
  const events = f.events
    ? isUserFixture
      ? f.events.slice(-40)
      : f.events.filter((e) => e.type === 'golo' || e.type === 'vermelho').slice(0, 12)
    : undefined;
  return {
    ...f,
    events,
  };
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  const user = result.user;
  await ensureUserProfile(user);
  return user;
}

export async function signOutCloud(): Promise<void> {
  await signOut(auth);
}

export async function ensureUserProfile(user: User): Promise<void> {
  if (!user.emailVerified) {
    throw new Error('A conta Google tem de ter e-mail verificado para sincronizar na nuvem.');
  }
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const displayName = (user.displayName || user.email?.split('@')[0] || 'Utilizador').slice(0, 80);
  const email = (user.email || '').slice(0, 120);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: user.uid,
        displayName,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName,
        email,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    if (isQuotaExceededError(error)) {
      throw new Error(`Quota diária gratuita do Firestore atingida. Repõe amanhã. Ver: ${getQuotaUpgradeUrl()}`);
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getCloudCareerMeta(uid: string): Promise<CloudCareerMeta> {
  const path = `users/${uid}/careers/${CAREER_DOC_ID}`;
  const ref = doc(db, 'users', uid, 'careers', CAREER_DOC_ID);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return { exists: false };
    const data = snap.data();
    const updated = data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : undefined;
    return {
      exists: true,
      playerName: data.playerName,
      clubName: data.clubName,
      seasonLabel: data.seasonLabel,
      currentDate: data.currentDate,
      overall: data.overall,
      position: data.position,
      updatedAtIso: updated,
    };
  } catch (error) {
    if (isQuotaExceededError(error)) {
      throw new Error(`Quota diária gratuita do Firestore atingida. Repõe amanhã. Ver: ${getQuotaUpgradeUrl()}`);
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCareerToCloud(
  uid: string,
  state: CareerState
): Promise<{ savedAt: string }> {
  const userClub = state.clubs.find((c) => c.id === state.player.clubId);
  const careerPath = `users/${uid}/careers/${CAREER_DOC_ID}`;
  const careerRef = doc(db, 'users', uid, 'careers', CAREER_DOC_ID);
  const clubsRef = doc(db, 'users', uid, 'careers', CAREER_DOC_ID, 'worldData', 'clubs');
  const fixturesRef = doc(db, 'users', uid, 'careers', CAREER_DOC_ID, 'worldData', 'fixtures');

  // Strict defensive sanitization adhering to firebase-blueprint.json & firestore.rules bounds
  const coreUpdatePayload = stripUndefined({
    playerName: (state.player.name || 'Futebolista').slice(0, 60),
    clubName: (userClub?.name || 'Sem clube').slice(0, 80),
    seasonLabel: state.seasonLabel.slice(0, 16),
    currentDate: state.currentDate.slice(0, 10),
    overall: Math.max(1, Math.min(99, Math.round(state.player.overall))),
    position: state.player.position,
    schemaVersion: SCHEMA_VERSION,
    seed: Number(state.seed) || 1,
    rngState: Number(state.rngState) || 1,
    seasonStartYear: Math.max(2000, Math.min(2150, Math.round(state.seasonStartYear))),
    weekNumber: Math.max(1, Math.min(120, Math.round(state.weekNumber))),
    totalDaysSimulated: Math.max(0, Math.min(20000, Math.round(state.totalDaysSimulated))),
    transferWindow: state.transferWindow,
    muted: Boolean(state.muted),
    player: {
      ...state.player,
      milestones: state.player.milestones.slice(0, 50),
      careerHistory: state.player.careerHistory.slice(0, 25),
      injuryHistory: state.player.injuryHistory.slice(0, 12),
    },
    agents: state.agents.slice(0, 12),
    standings: state.standings,
    pendingDecisions: state.pendingDecisions.slice(0, 20),
    offers: state.offers.slice(0, 30),
    transferHistory: state.transferHistory.slice(0, 60),
    news: state.news.slice(0, 60),
    seasonArchives: state.seasonArchives.slice(0, 40),
  });

  const clubsItems = stripUndefined(state.clubs.slice(0, 40));
  const fixturesItems = stripUndefined(
    state.fixtures.slice(0, 500).map((f) => compactFixtureForCloud(f, state.player.clubId))
  );

  try {
    const existingSnap = await getDoc(careerRef);
    const batch = writeBatch(db);

    if (!existingSnap.exists()) {
      batch.set(careerRef, {
        ownerId: uid,
        ...coreUpdatePayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(clubsRef, {
        ownerId: uid,
        chunkType: 'clubs',
        items: clubsItems,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(fixturesRef, {
        ownerId: uid,
        chunkType: 'fixtures',
        items: fixturesItems,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(careerRef, {
        ...coreUpdatePayload,
        updatedAt: serverTimestamp(),
      });
      batch.update(clubsRef, {
        items: clubsItems,
        updatedAt: serverTimestamp(),
      });
      batch.update(fixturesRef, {
        items: fixturesItems,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return { savedAt: new Date().toISOString() };
  } catch (error) {
    if (isQuotaExceededError(error)) {
      throw new Error(`Quota diária gratuita do Firestore atingida. Repõe amanhã. Ver: ${getQuotaUpgradeUrl()}`);
    }
    handleFirestoreError(error, OperationType.WRITE, careerPath);
  }
}

export async function loadCareerFromCloud(uid: string): Promise<CareerState | null> {
  const careerPath = `users/${uid}/careers/${CAREER_DOC_ID}`;
  const careerRef = doc(db, 'users', uid, 'careers', CAREER_DOC_ID);
  const clubsRef = doc(db, 'users', uid, 'careers', CAREER_DOC_ID, 'worldData', 'clubs');
  const fixturesRef = doc(db, 'users', uid, 'careers', CAREER_DOC_ID, 'worldData', 'fixtures');

  try {
    const [coreSnap, clubsSnap, fixturesSnap] = await Promise.all([
      getDoc(careerRef),
      getDoc(clubsRef),
      getDoc(fixturesRef),
    ]);

    if (!coreSnap.exists() || !clubsSnap.exists() || !fixturesSnap.exists()) {
      return null;
    }

    const core = coreSnap.data();
    const clubs = (clubsSnap.data().items ?? []) as Club[];
    const fixtures = (fixturesSnap.data().items ?? []) as Fixture[];
    const updatedIso = core.updatedAt?.toDate ? core.updatedAt.toDate().toISOString() : new Date().toISOString();

    return {
      version: core.schemaVersion ?? SCHEMA_VERSION,
      seed: core.seed,
      rngState: core.rngState,
      currentDate: core.currentDate,
      seasonLabel: core.seasonLabel,
      seasonStartYear: core.seasonStartYear,
      weekNumber: core.weekNumber,
      transferWindow: core.transferWindow,
      player: core.player,
      clubs,
      agents: core.agents,
      fixtures,
      standings: core.standings,
      pendingDecisions: core.pendingDecisions ?? [],
      offers: core.offers ?? [],
      transferHistory: core.transferHistory ?? [],
      news: core.news ?? [],
      seasonArchives: core.seasonArchives ?? [],
      liveMatch: null,
      lastSavedAt: updatedIso,
      muted: Boolean(core.muted),
      totalDaysSimulated: core.totalDaysSimulated ?? 0,
    };
  } catch (error) {
    if (isQuotaExceededError(error)) {
      throw new Error(`Quota diária gratuita do Firestore atingida. Repõe amanhã. Ver: ${getQuotaUpgradeUrl()}`);
    }
    handleFirestoreError(error, OperationType.GET, careerPath);
  }
}

export async function deleteCloudCareer(uid: string): Promise<void> {
  const careerPath = `users/${uid}/careers/${CAREER_DOC_ID}`;
  const clubsRef = doc(db, 'users', uid, 'careers', CAREER_DOC_ID, 'worldData', 'clubs');
  const fixturesRef = doc(db, 'users', uid, 'careers', CAREER_DOC_ID, 'worldData', 'fixtures');
  const careerRef = doc(db, 'users', uid, 'careers', CAREER_DOC_ID);

  try {
    await deleteDoc(clubsRef);
    await deleteDoc(fixturesRef);
    await deleteDoc(careerRef);
  } catch (error) {
    if (isQuotaExceededError(error)) {
      throw new Error(`Quota diária gratuita do Firestore atingida. Repõe amanhã. Ver: ${getQuotaUpgradeUrl()}`);
    }
    handleFirestoreError(error, OperationType.DELETE, careerPath);
  }
}
