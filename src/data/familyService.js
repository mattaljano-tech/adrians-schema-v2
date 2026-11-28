// =============================================================================
// FAMILJ- OCH BARNTJÄNSTER
// -----------------------------------------------------------------------------
// Funktioner som föräldravyn och barnvyn anropar. All läsning/skrivning mot
// Firestore för familjer, barn och enhetskoppling samlas här, så att
// komponenterna inte behöver känna till sökvägarna.
// =============================================================================

import {
  addDoc, arrayUnion, deleteDoc, getDoc, serverTimestamp,
  setDoc, Timestamp, updateDoc, writeBatch, doc,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  childRef, childStateRef, childrenCol, deviceLinkRef, deviceRef,
  eventsCol, familiesCol, familyRef, parentInviteRef, userRef,
} from './paths';
import {
  cloneTemplate, suggestedStartLevel, TEMPLATE_SECTIONS, TEMPLATE_VERSION,
} from './defaultTemplate';

const LINK_CODE_MINUTES = 15;
// Inga lättförväxlade tecken (0/O, 1/I/L).
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function randomCode(length = 6) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('');
}

function expiresIn(minutes) {
  return Timestamp.fromMillis(Date.now() + minutes * 60 * 1000);
}

// -----------------------------------------------------------------------------
// Barnets startdata
// -----------------------------------------------------------------------------

// Bygger barnets inställningar från grundmallen + det föräldern fyllt i.
export function buildChildConfig({ name, birthYear = null, avatar } = {}) {
  const config = cloneTemplate();
  config.profile.childName = name || '';
  config.profile.birthYear = birthYear;
  if (avatar) config.profile.avatar = avatar;

  const start = suggestedStartLevel(birthYear);
  for (const mod of Object.values(config.learn.modules)) {
    mod.startLevel = Math.min(start, mod.maxLevel);
  }

  return {
    ...config,
    daily: { message: '', image: null },
    templateVersion: TEMPLATE_VERSION,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

export function buildInitialState(config) {
  const levels = {};
  for (const [key, mod] of Object.entries(config.learn.modules)) {
    levels[key] = { unlockedLevel: mod.startLevel, totalPlayTime: 0 };
  }
  return {
    balance: 0,
    streak: 0,
    claimedQuests: {},
    trainingStreak: 0,
    lastTrainingDate: 0,
    levels,
  };
}

// -----------------------------------------------------------------------------
// Familj
// -----------------------------------------------------------------------------

// Skapar en ny familj med den inloggade föräldern som ägare.
export async function createFamily(uid, { name }) {
  const ref = await addDoc(familiesCol(), {
    name: name || 'Min familj',
    ownerUid: uid,
    parentUids: [uid],
    createdAt: serverTimestamp(),
  });
  await setDoc(userRef(uid), { familyIds: arrayUnion(ref.id) }, { merge: true });
  return ref.id;
}

export async function getMyFamilyIds(uid) {
  const snap = await getDoc(userRef(uid));
  return snap.exists() ? snap.data().familyIds || [] : [];
}

// Engångskod så att en till förälder (t.ex. sambo) kan gå med i familjen.
export async function createParentInvite(uid, familyId) {
  const code = randomCode(8);
  await setDoc(parentInviteRef(code), {
    familyId,
    createdBy: uid,
    expiresAt: expiresIn(60 * 24), // giltig ett dygn
  });
  return code;
}

export async function joinFamilyWithInvite(uid, code) {
  const invite = await getDoc(parentInviteRef(code.toUpperCase()));
  if (!invite.exists()) throw new Error('Koden finns inte.');
  const { familyId, expiresAt } = invite.data();
  if (expiresAt.toMillis() < Date.now()) throw new Error('Koden har gått ut.');

  // Reglerna kontrollerar att joinCode pekar på en giltig inbjudan för familjen.
  await updateDoc(familyRef(familyId), {
    parentUids: arrayUnion(uid),
    joinCode: code.toUpperCase(),
  });
  await setDoc(userRef(uid), { familyIds: arrayUnion(familyId) }, { merge: true });
  await deleteDoc(parentInviteRef(code.toUpperCase()));
  return familyId;
}

// -----------------------------------------------------------------------------
// Barn
// -----------------------------------------------------------------------------

export async function addChild(familyId, childInput) {
  const config = buildChildConfig(childInput);
  const ref = doc(childrenCol(familyId));
  const batch = writeBatch(db);
  batch.set(ref, config);
  batch.set(childStateRef(familyId, ref.id), buildInitialState(config));
  await batch.commit();
  return ref.id;
}

// Ändrar valfria delar av barnets inställningar.
// Exempel: updateChildConfig(f, c, { 'profile.bedtime': '19:30' })
export async function updateChildConfig(familyId, childId, patch) {
  await updateDoc(childRef(familyId, childId), { ...patch, updatedAt: serverTimestamp() });
}

// "Återställ till grund" för en sektion, t.ex. 'shop' eller 'quests'.
export async function resetSectionToTemplate(familyId, childId, section) {
  if (!TEMPLATE_SECTIONS.includes(section)) throw new Error(`Okänd sektion: ${section}`);
  const fresh = cloneTemplate(section);

  if (section === 'profile') {
    // Behåll namn, ålder och avatar – det är inte "mall", det är barnet.
    const snap = await getDoc(childRef(familyId, childId));
    const current = snap.data()?.profile || {};
    fresh.childName = current.childName || '';
    fresh.birthYear = current.birthYear ?? null;
    fresh.avatar = current.avatar || fresh.avatar;
  }

  await updateChildConfig(familyId, childId, { [section]: fresh });
}

// -----------------------------------------------------------------------------
// Koppla barnets enhet
// -----------------------------------------------------------------------------
// 1. Föräldern trycker "Koppla enhet" → createDeviceLinkCode → visar kod/QR.
// 2. På barnets enhet loggas man in anonymt och skriver in koden →
//    claimDeviceLinkCode. Barnet behöver alltså inget konto eller lösenord.

export async function createDeviceLinkCode(uid, familyId, childId) {
  const code = randomCode(6);
  await setDoc(deviceLinkRef(code), {
    familyId,
    childId,
    createdBy: uid,
    expiresAt: expiresIn(LINK_CODE_MINUTES),
    usedBy: null,
  });
  return code;
}

const LINK_STORAGE_KEY = 'familjeschema.childLink';

export async function claimDeviceLinkCode(deviceUid, rawCode, deviceName = '') {
  const code = rawCode.trim().toUpperCase();
  const link = await getDoc(deviceLinkRef(code));
  if (!link.exists()) throw new Error('Koden finns inte.');
  const { familyId, childId, expiresAt, usedBy } = link.data();
  if (usedBy) throw new Error('Koden är redan använd.');
  if (expiresAt.toMillis() < Date.now()) throw new Error('Koden har gått ut. Be om en ny.');

  await setDoc(deviceRef(familyId, childId, deviceUid), {
    linkCode: code,
    name: deviceName || 'Barnets enhet',
    fcmTokens: [],
    linkedAt: serverTimestamp(),
  });
  await updateDoc(deviceLinkRef(code), { usedBy: deviceUid });

  const linkInfo = { familyId, childId };
  try { localStorage.setItem(LINK_STORAGE_KEY, JSON.stringify(linkInfo)); } catch { /* ignore */ }
  return linkInfo;
}

export function getStoredChildLink() {
  try {
    const raw = localStorage.getItem(LINK_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearStoredChildLink() {
  try { localStorage.removeItem(LINK_STORAGE_KEY); } catch { /* ignore */ }
}

export async function saveDeviceToken(familyId, childId, deviceUid, token) {
  await updateDoc(deviceRef(familyId, childId, deviceUid), { fcmTokens: arrayUnion(token) });
}

// -----------------------------------------------------------------------------
// Logg till föräldern
// -----------------------------------------------------------------------------

export async function logEvent(familyId, childId, event) {
  await addDoc(eventsCol(familyId, childId), { ...event, at: serverTimestamp() });
}
