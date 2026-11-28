// =============================================================================
// FLYTTA ÖVER ADRIANS GAMLA DATA
// -----------------------------------------------------------------------------
// Körs EN gång av föräldern (från föräldravyn i steg 3). Läser de gamla
// sökvägarna under artifacts/test-schema-v2/... och skapar Adrian som första
// barn i den nya familjen – med hans saldo, streaks, nivåer, schema och de
// uppdrag/butiksvaror han har i dag. De gamla dokumenten lämnas orörda.
// =============================================================================

import { collection, doc, getDoc, getDocs, writeBatch } from 'firebase/firestore';
import { db } from '../firebase';
import { childRef, childStateRef, childrenCol, scheduleCol } from './paths';
import { buildChildConfig } from './familyService';

const LEGACY_APP_ID = 'test-schema-v2';
const legacyBase = ['artifacts', LEGACY_APP_ID, 'public', 'data'];

// Adrians egna uppdrag och butik, så som de är hårdkodade i dag.
const adrianQuests = [
  { id: 'q1', title: 'Hjälpa till med disken', reward: 15, icon: '🍽️', type: 'simple' },
  { id: 'q4', title: 'Duka bordet', reward: 10, icon: '🥣', type: 'simple' },
  { id: 'q2', title: 'Städa ditt rum', icon: '🧹', type: 'checklist', tasks: [
    { id: 'c1', text: 'Plocka upp kläder', reward: 5 },
    { id: 'c2', text: 'Bädda sängen', reward: 5 },
  ] },
  { id: 'q5', title: 'Skol-Fix', icon: '🎒', type: 'checklist', tasks: [
    { id: 'h1', text: 'Gör läxa / Träna hjärnan 15 min', reward: 10 },
    { id: 'h2', text: 'Packa skolväskan', reward: 5 },
  ] },
  { id: 'q3', title: 'Ta ut sopor & Återvinning', reward: 10, icon: '🗑️', type: 'simple' },
  { id: 'q10', title: 'Hjärngympa & Lärande', icon: '🧠', type: 'checklist', tasks: [
    { id: 'l1', text: 'Träna på klockan', reward: 5 },
    { id: 'l2', text: 'Träna på veckodagarna', reward: 5 },
    { id: 'l3', text: 'Träna på månaderna', reward: 5 },
    { id: 'l4', text: 'Lärande dokumentär (10 min)', reward: 15 },
  ] },
  { id: 'q9', title: 'Egen Fysisk Utmaning', icon: '🏃‍♂️', type: 'checklist', tasks: [
    { id: 'p1', text: 'Armhävningar (3x5)', reward: 10 },
    { id: 'p2', text: 'Squats / Benböj (20 st)', reward: 10 },
    { id: 'p3', text: 'Plankan (30 sekunder)', reward: 10 },
  ] },
  { id: 'q7', title: 'Gymmet med Mamma', reward: 30, icon: '🏋️‍♀️', type: 'simple' },
  { id: 'q8', title: 'Spela fotboll med Mathias', reward: 30, icon: '⚽', type: 'simple' },
  { id: 'q12', title: 'Lyssna på musik (10 min)', reward: 10, icon: '🎧', type: 'simple' },
].map((q) => ({ repeat: 'daily', enabled: true, ...q }));

const adrianShop = {
  bigGoal: { id: 's8', title: 'Nytt PS5-spel', cost: 1500, icon: '📀', enabled: true },
  items: [
    { id: 's1', title: '100 Robux', cost: 165, icon: '💎', color: 'from-cyan-400 to-blue-500' },
    { id: 's2', title: '1 timme PS5', cost: 100, icon: '🎮', color: 'from-indigo-400 to-purple-600' },
    { id: 's4', title: 'Filmmys', cost: 150, icon: '🍿', color: 'from-rose-400 to-red-500' },
    { id: 's7', title: 'Välj Helgsnacks', cost: 120, icon: '🍪', color: 'from-amber-400 to-orange-500' },
    { id: 's5', title: 'Lyxmiddag', cost: 200, icon: '🌮', color: 'from-emerald-400 to-teal-500' },
    { id: 's9', title: 'Teardown tid', cost: 100, icon: '🔨', color: 'from-slate-400 to-slate-600' },
  ].map((i) => ({ enabled: true, ...i })),
};

export async function migrateLegacyAdrian(familyId) {
  const bankSnap = await getDoc(doc(db, ...legacyBase, 'bank', 'adrian'));
  const bank = bankSnap.exists() ? bankSnap.data() : {};
  const favSnap = await getDoc(doc(db, ...legacyBase, 'settings', 'favorites'));
  const scheduleSnap = await getDocs(collection(db, ...legacyBase, 'schedule_items'));

  const config = buildChildConfig({ name: bank.childName || 'Adrian' });
  config.profile.parentDisplayName = bank.adminName || config.profile.parentDisplayName;
  config.profile.bedtime = bank.bedtime || config.profile.bedtime;
  config.migratedFrom = LEGACY_APP_ID;
  config.quests = adrianQuests;
  config.shop = adrianShop;
  config.daily = { message: bank.dailyMessage || '', image: bank.dailyImage || null };
  if (favSnap.exists() && Array.isArray(favSnap.data().list)) {
    config.favorites = favSnap.data().list;
  }

  const lvl = (n) => Math.max(1, n || 1);
  const state = {
    balance: bank.balance || 0,
    streak: bank.streak || 0,
    claimedQuests: bank.claimedQuests || {},
    trainingStreak: bank.trainingStreak || 0,
    lastTrainingDate: bank.lastTrainingDate || 0,
    levels: {
      clock:   { unlockedLevel: lvl(bank.unlockedLevel),        totalPlayTime: bank.totalPlayTime || 0 },
      months:  { unlockedLevel: lvl(bank.unlockedMonthLevel),   totalPlayTime: bank.totalMonthPlayTime || 0 },
      words:   { unlockedLevel: lvl(bank.unlockedWordLevel),    totalPlayTime: bank.totalWordPlayTime || 0 },
      grammar: { unlockedLevel: lvl(bank.unlockedGrammarLevel), totalPlayTime: bank.totalGrammarPlayTime || 0 },
    },
  };

  const newChild = doc(childrenCol(familyId));
  const first = writeBatch(db);
  first.set(childRef(familyId, newChild.id), config);
  first.set(childStateRef(familyId, newChild.id), state);
  await first.commit();

  // En batch klarar max 500 skrivningar, så schemat skrivs i omgångar.
  const docs = scheduleSnap.docs;
  for (let i = 0; i < docs.length; i += 400) {
    const batch = writeBatch(db);
    docs.slice(i, i + 400).forEach((d) => {
      batch.set(doc(scheduleCol(familyId, newChild.id), d.id), d.data());
    });
    await batch.commit();
  }

  return { childId: newChild.id, scheduleItems: scheduleSnap.size };
}
