import React, { useEffect, useState } from 'react';
import { isParentAccount, logOut, signInChildDevice, useAuthUser, authErrorMessage } from '../auth';
import { claimDeviceLinkCode, getStoredChildLink } from '../data/familyService';
import { getDoc } from 'firebase/firestore';
import { childRef } from '../data/paths';
import { Button, Card, Field, Notice, Screen } from '../parent/ui';

// Barnets enhet: skriv in koden från förälderns telefon.
// Enheten loggas in anonymt – barnet behöver inget konto.
const LinkDeviceScreen = () => {
  const user = useAuthUser();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [linkedName, setLinkedName] = useState(null);

  // Visa om enheten redan är kopplad.
  useEffect(() => {
    if (!user || isParentAccount(user)) return;
    const stored = getStoredChildLink();
    if (!stored) return;
    getDoc(childRef(stored.familyId, stored.childId))
      .then((d) => d.exists() && setLinkedName(d.data().profile?.childName || 'barnet'))
      .catch(() => {});
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      const deviceUser = user && !isParentAccount(user) ? user : (await signInChildDevice()).user;
      const { familyId, childId } = await claimDeviceLinkCode(deviceUser.uid, code, navigator.userAgent.slice(0, 60));
      const child = await getDoc(childRef(familyId, childId));
      setLinkedName(child.data()?.profile?.childName || 'barnet');
      setCode('');
    } catch (err) {
      setError(err.code ? authErrorMessage(err) : err.message);
    }
    setBusy(false);
  };

  if (user === undefined) return <Screen><p className="text-center text-slate-400">Laddar…</p></Screen>;

  if (isParentAccount(user)) {
    return (
      <Screen>
        <Card>
          <h1 className="text-xl font-bold text-white mb-2">Du är inloggad som förälder</h1>
          <p className="text-slate-400 mb-4">
            Den här skärmen är till för barnets enhet. Logga ut först om det här är barnets telefon eller surfplatta.
          </p>
          <div className="space-y-3">
            <Button onClick={logOut}>Logga ut och koppla som barnets enhet</Button>
            <Button variant="ghost" onClick={() => { window.location.hash = '#/foralder'; }}>Till föräldravyn</Button>
          </div>
        </Card>
      </Screen>
    );
  }

  return (
    <Screen>
      <div className="text-center mb-8">
        <div className="text-5xl mb-3">📱</div>
        <h1 className="text-2xl font-black text-white">Koppla enheten</h1>
        <p className="text-slate-400 mt-1">Skriv koden som visas på förälderns telefon.</p>
      </div>

      <Card>
        <form className="space-y-3" onSubmit={handleSubmit}>
          <Field
            label="Kod" value={code} onChange={(v) => setCode(v.toUpperCase().replace(/\s/g, ''))}
            placeholder="K7MQ2X" maxLength={6} autoCapitalize="characters" autoComplete="off" required
            className="w-full rounded-2xl bg-slate-900 border border-slate-700 px-4 py-4 text-white text-center text-2xl font-black tracking-[0.3em] outline-none focus:border-sky-500"
          />
          {error && <Notice tone="error">{error}</Notice>}
          <Button type="submit" disabled={busy || code.length < 6}>{busy ? 'Kopplar…' : 'Koppla'}</Button>
        </form>

        {linkedName && (
          <div className="mt-4 space-y-3">
            <Notice tone="success">✅ Den här enheten är kopplad till {linkedName}.</Notice>
            <Button variant="ghost" onClick={() => { window.location.hash = ''; }}>Öppna appen</Button>
          </div>
        )}
      </Card>
    </Screen>
  );
};

export default LinkDeviceScreen;
