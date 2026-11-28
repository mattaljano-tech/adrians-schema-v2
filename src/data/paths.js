// =============================================================================
// SÖKVÄGAR I FIRESTORE
// -----------------------------------------------------------------------------
// Allt som rör ett barn ligger under dess familj, så att säkerhetsreglerna
// enkelt kan säga "bara den här familjen får se det här".
//
// users/{uid}                                   – vilka familjer en förälder tillhör
// families/{familyId}                           – familjen (namn, föräldrar)
// families/{familyId}/children/{childId}        – barnets INSTÄLLNINGAR (kopia av grundmallen)
//   .../state/main                              – saldo, streaks, nivåer (ändras när barnet använder appen)
//   .../schedule/{itemId}                       – schemats aktiviteter
//   .../devices/{deviceUid}                     – barnets kopplade enheter + notis-tokens
//   .../events/{eventId}                        – logg: köp, klarade uppdrag (för föräldern)
// deviceLinks/{code}                            – engångskod för att koppla barnets enhet
// parentInvites/{code}                          – engångskod för att bjuda in en till förälder
// =============================================================================

import { doc, collection } from 'firebase/firestore';
import { db } from '../firebase';

export const userRef = (uid) => doc(db, 'users', uid);

export const familyRef = (familyId) => doc(db, 'families', familyId);
export const familiesCol = () => collection(db, 'families');

export const childrenCol = (familyId) => collection(db, 'families', familyId, 'children');
export const childRef = (familyId, childId) => doc(db, 'families', familyId, 'children', childId);

export const childStateRef = (familyId, childId) =>
  doc(db, 'families', familyId, 'children', childId, 'state', 'main');

export const scheduleCol = (familyId, childId) =>
  collection(db, 'families', familyId, 'children', childId, 'schedule');
export const scheduleItemRef = (familyId, childId, itemId) =>
  doc(db, 'families', familyId, 'children', childId, 'schedule', itemId);

export const devicesCol = (familyId, childId) =>
  collection(db, 'families', familyId, 'children', childId, 'devices');
export const deviceRef = (familyId, childId, deviceUid) =>
  doc(db, 'families', familyId, 'children', childId, 'devices', deviceUid);

export const eventsCol = (familyId, childId) =>
  collection(db, 'families', familyId, 'children', childId, 'events');

export const deviceLinkRef = (code) => doc(db, 'deviceLinks', code);
export const parentInviteRef = (code) => doc(db, 'parentInvites', code);
