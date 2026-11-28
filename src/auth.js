// =============================================================================
// INLOGGNING
// -----------------------------------------------------------------------------
// Föräldrar: Google eller e-post + lösenord (alla har inte Google).
// Barnets enhet: anonym inloggning + engångskod (se familyService.js).
// =============================================================================

import { useEffect, useState } from 'react';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth } from './firebase';

auth.languageCode = 'sv';

// Håller koll på inloggad användare. user === undefined betyder "laddar".
export function useAuthUser() {
  const [user, setUser] = useState(undefined);
  useEffect(() => onAuthStateChanged(auth, (u) => setUser(u)), []);
  return user;
}

export const isParentAccount = (user) => !!user && !user.isAnonymous;

export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    return await signInWithPopup(auth, provider);
  } catch (err) {
    // Mobilwebbläsare blockerar ibland popup – gå via omdirigering i stället.
    if (err.code === 'auth/popup-blocked' || err.code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(auth, provider);
      return null;
    }
    throw err;
  }
}

// Fångar fel efter en omdirigering (anropas en gång när föräldravyn laddas).
export async function checkRedirectResult() {
  try {
    await getRedirectResult(auth);
    return null;
  } catch (err) {
    return authErrorMessage(err);
  }
}

export async function registerWithEmail({ name, email, password }) {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (name) await updateProfile(cred.user, { displayName: name.trim() });
  try { await sendEmailVerification(cred.user); } catch { /* inte kritiskt */ }
  return cred;
}

export function signInWithEmail({ email, password }) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export function resetPassword(email) {
  return sendPasswordResetEmail(auth, email.trim());
}

export function signInChildDevice() {
  return signInAnonymously(auth);
}

export function logOut() {
  return signOut(auth);
}

// Gör Firebase-felkoder begripliga på svenska.
export function authErrorMessage(err) {
  const map = {
    'auth/invalid-email': 'E-postadressen ser inte rätt ut.',
    'auth/missing-password': 'Skriv ett lösenord.',
    'auth/weak-password': 'Lösenordet måste vara minst 6 tecken.',
    'auth/email-already-in-use': 'Det finns redan ett konto med den e-postadressen. Logga in i stället.',
    'auth/invalid-credential': 'Fel e-post eller lösenord.',
    'auth/wrong-password': 'Fel e-post eller lösenord.',
    'auth/user-not-found': 'Det finns inget konto med den e-postadressen.',
    'auth/too-many-requests': 'För många försök. Vänta en stund och försök igen.',
    'auth/popup-closed-by-user': 'Inloggningen avbröts.',
    'auth/cancelled-popup-request': 'Inloggningen avbröts.',
    'auth/network-request-failed': 'Ingen internetanslutning.',
    'auth/unauthorized-domain': 'Den här adressen är inte godkänd för inloggning i Firebase.',
    'auth/operation-not-allowed': 'Inloggningssättet är inte aktiverat i Firebase.',
  };
  return map[err?.code] || err?.message || 'Något gick fel.';
}
