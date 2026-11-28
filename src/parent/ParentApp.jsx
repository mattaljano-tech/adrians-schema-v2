import React, { useEffect, useState } from 'react';
import { onSnapshot } from 'firebase/firestore';
import { checkRedirectResult, isParentAccount, logOut, useAuthUser } from '../auth';
import { childrenCol, devicesCol, familyRef } from '../data/paths';
import {
  addChild, createDeviceLinkCode, createFamily, createParentInvite,
  getMyFamilyIds, joinFamilyWithInvite,
} from '../data/familyService';
import { migrateLegacyAdrian } from '../data/migrateLegacy';
import LoginScreen from './LoginScreen';
import { Button, Card, CodeDisplay, Field, Notice, Screen } from './ui';

const AVATARS = ['🙂', '🦊', '🐼', '🐯', '🦄', '🐸', '🚀', '⚽', '🎮', '🌟'];

// -----------------------------------------------------------------------------
// Ingång: inloggning → familj → familjens startsida
// -----------------------------------------------------------------------------
const ParentApp = () => {
  const user = useAuthUser();
  const [redirectError, setRedirectError] = useState(null);
  const [familyIds, setFamilyIds] = useState(null);

  useEffect(() => { checkRedirectResult().then(setRedirectError); }, []);

  useEffect(() => {
    if (!isParentAccount(user)) { setFamilyIds(null); return; }
    getMyFamilyIds(user.uid).then(setFamilyIds).catch(() => setFamilyIds([]));
  }, [user]);

  if (user === undefined) return <Screen><p className="text-center text-slate-400">Laddar…</p></Screen>;
  if (!isParentAccount(user)) return <LoginScreen initialError={redirectError} />;
  if (familyIds === null) return <Screen><p className="text-center text-slate-400">Hämtar din familj…</p></Screen>;

  if (familyIds.length === 0) {
    return <FamilySetup user={user} onDone={(id) => setFamilyIds([id])} />;
  }
  return <FamilyHome user={user} familyId={familyIds[0]} />;
};

// -----------------------------------------------------------------------------
// Första gången: skapa familj eller gå med via inbjudningskod
// -----------------------------------------------------------------------------
const FamilySetup = ({ user, onDone }) => {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const run = async (fn) => {
    setBusy(true); setError(null);
    try { onDone(await fn()); } catch (err) { setError(err.message || 'Något gick fel.'); }
    setBusy(false);
  };

  return (
    <Screen>
      <h1 className="text-2xl font-black text-white mb-1">Välkommen{user.displayName ? `, ${user.displayName}` : ''}!</h1>
      <p className="text-slate-400 mb-6">Skapa din familj, eller gå med i en som redan finns.</p>

      <Card className="mb-4">
        <h2 className="font-bold text-white mb-3">Skapa en ny familj</h2>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); run(() => createFamily(user.uid, { name })); }}>
          <Field label="Familjens namn" value={name} onChange={setName} placeholder="Familjen Andersson" required />
          <Button type="submit" disabled={busy}>Skapa familj</Button>
        </form>
      </Card>

      <Card>
        <h2 className="font-bold text-white mb-1">Har du fått en inbjudan?</h2>
        <p className="text-sm text-slate-400 mb-3">Skriv koden som den andra föräldern har gett dig.</p>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); run(() => joinFamilyWithInvite(user.uid, code)); }}>
          <Field label="Inbjudningskod" value={code} onChange={(v) => setCode(v.toUpperCase())} placeholder="ABCD2345" required />
          <Button type="submit" variant="ghost" disabled={busy}>Gå med</Button>
        </form>
      </Card>

      {error && <div className="mt-4"><Notice tone="error">{error}</Notice></div>}
      <div className="mt-6"><Button variant="ghost" onClick={logOut}>Logga ut</Button></div>
    </Screen>
  );
};

// -----------------------------------------------------------------------------
// Familjens startsida
// -----------------------------------------------------------------------------
const FamilyHome = ({ user, familyId }) => {
  const [family, setFamily] = useState(null);
  const [children, setChildren] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [invite, setInvite] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => onSnapshot(familyRef(familyId), (d) => setFamily(d.data() || null)), [familyId]);
  useEffect(() => onSnapshot(childrenCol(familyId), (snap) => {
    setChildren(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  }), [familyId]);

  const hasMigrated = children.some((c) => c.migratedFrom);

  const handleInvite = async () => {
    setNotice(null);
    try {
      const code = await createParentInvite(user.uid, familyId);
      setInvite({ code, expiresAt: Date.now() + 24 * 60 * 60 * 1000 });
    } catch (err) { setNotice({ tone: 'error', text: err.message }); }
  };

  const handleMigrate = async () => {
    if (!window.confirm('Flytta över Adrians saldo, streaks, nivåer och schema till den nya familjen? Den gamla datan ligger kvar orörd.')) return;
    setBusy(true); setNotice(null);
    try {
      const res = await migrateLegacyAdrian(familyId);
      setNotice({ tone: 'success', text: `Klart! Adrian är tillagd med ${res.scheduleItems} aktiviteter i schemat.` });
    } catch (err) { setNotice({ tone: 'error', text: `Kunde inte flytta datan: ${err.message}` }); }
    setBusy(false);
  };

  return (
    <Screen>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-black text-white">{family?.name || 'Min familj'}</h1>
          <p className="text-sm text-slate-400">{user.displayName || user.email}</p>
        </div>
        <button className="text-sm text-slate-400" onClick={logOut}>Logga ut</button>
      </div>

      <div className="space-y-3 mb-4">
        {children.length === 0 && (
          <Card><p className="text-slate-300">Lägg till ditt första barn för att komma igång.</p></Card>
        )}
        {children.map((child) => (
          <ChildCard key={child.id} user={user} familyId={familyId} child={child} />
        ))}
      </div>

      {showAdd
        ? <AddChildForm familyId={familyId} onClose={() => setShowAdd(false)} />
        : (
          <div className="grid grid-cols-2 gap-3">
            <Button variant="ghost" onClick={() => setShowAdd(true)}>➕ Lägg till barn</Button>
            <Button variant="ghost" onClick={handleInvite}>👥 Bjud in förälder</Button>
          </div>
        )}

      {invite && (
        <Card className="mt-4">
          <h2 className="font-bold text-white mb-1">Inbjudan till en förälder</h2>
          <p className="text-sm text-slate-400 mb-3">Den andra föräldern skapar ett konto och skriver in koden.</p>
          <CodeDisplay code={invite.code} expiresAt={invite.expiresAt} />
        </Card>
      )}

      {!hasMigrated && (
        <div className="mt-6">
          <Button variant="ghost" className="border border-dashed border-slate-600" disabled={busy} onClick={handleMigrate}>
            Flytta över Adrians gamla data
          </Button>
        </div>
      )}

      {notice && <div className="mt-4"><Notice tone={notice.tone}>{notice.text}</Notice></div>}

      <p className="text-xs text-slate-500 text-center mt-8">
        Redigering av schema, uppdrag och butik kommer i nästa steg.
      </p>
    </Screen>
  );
};

// -----------------------------------------------------------------------------
// Ett barn: visa info och koppla barnets enhet
// -----------------------------------------------------------------------------
const ChildCard = ({ user, familyId, child }) => {
  const [deviceCount, setDeviceCount] = useState(0);
  const [link, setLink] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => onSnapshot(
    devicesCol(familyId, child.id),
    (snap) => setDeviceCount(snap.size),
    () => setDeviceCount(0),
  ), [familyId, child.id]);

  // Göm koden när en ny enhet har kopplats.
  const [countAtLink, setCountAtLink] = useState(null);
  useEffect(() => {
    if (link && countAtLink !== null && deviceCount > countAtLink) setLink(null);
  }, [deviceCount, countAtLink, link]);

  const handleLink = async () => {
    setError(null);
    try {
      const code = await createDeviceLinkCode(user.uid, familyId, child.id);
      setCountAtLink(deviceCount);
      setLink({ code, expiresAt: Date.now() + 15 * 60 * 1000 });
    } catch (err) { setError(err.message); }
  };

  const p = child.profile || {};
  const age = p.birthYear ? new Date().getFullYear() - p.birthYear : null;

  return (
    <Card>
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-slate-900 flex items-center justify-center text-2xl">{p.avatar || '🙂'}</div>
        <div className="flex-1 min-w-0">
          <div className="font-bold text-white truncate">{p.childName || 'Namnlöst barn'}</div>
          <div className="text-sm text-slate-400">
            {age !== null ? `ca ${age} år · ` : ''}
            {deviceCount === 0 ? 'ingen enhet kopplad' : `${deviceCount} kopplad${deviceCount > 1 ? 'e' : ''} enhet${deviceCount > 1 ? 'er' : ''}`}
          </div>
        </div>
        <button className="text-sm font-bold text-sky-400 px-3 py-2 rounded-xl bg-sky-500/10" onClick={handleLink}>
          Koppla enhet
        </button>
      </div>

      {link && (
        <div className="mt-4">
          <CodeDisplay
            code={link.code}
            expiresAt={link.expiresAt}
            hint={`Öppna appen på barnets enhet, välj "Koppla enhet" och skriv koden.`}
          />
        </div>
      )}
      {error && <div className="mt-3"><Notice tone="error">{error}</Notice></div>}
    </Card>
  );
};

// -----------------------------------------------------------------------------
// Lägg till barn – startar från grundmallen
// -----------------------------------------------------------------------------
const AddChildForm = ({ familyId, onClose }) => {
  const [name, setName] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const thisYear = new Date().getFullYear();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const year = birthYear ? Number(birthYear) : null;
    if (year && (year < thisYear - 20 || year > thisYear)) {
      setError('Kontrollera födelseåret.');
      return;
    }
    setBusy(true); setError(null);
    try {
      await addChild(familyId, { name: name.trim(), birthYear: year, avatar });
      onClose();
    } catch (err) { setError(err.message); setBusy(false); }
  };

  return (
    <Card>
      <h2 className="font-bold text-white mb-3">Lägg till barn</h2>
      <form className="space-y-3" onSubmit={handleSubmit}>
        <Field label="Namn" value={name} onChange={setName} required placeholder="Adrian" />
        <Field
          label="Födelseår (valfritt – styr startnivån i lärspelen)"
          type="number" inputMode="numeric" value={birthYear} onChange={setBirthYear}
          placeholder={String(thisYear - 8)}
        />
        <div>
          <span className="block text-sm text-slate-400 mb-2">Välj en figur</span>
          <div className="grid grid-cols-5 gap-2">
            {AVATARS.map((a) => (
              <button
                key={a} type="button" onClick={() => setAvatar(a)}
                className={`text-2xl rounded-xl py-2 ${a === avatar ? 'bg-sky-500/30 ring-2 ring-sky-400' : 'bg-slate-900'}`}
              >{a}</button>
            ))}
          </div>
        </div>
        <p className="text-xs text-slate-500">Barnet får grundmallens schema, uppdrag och butik. Allt kan ändras efteråt.</p>
        {error && <Notice tone="error">{error}</Notice>}
        <div className="grid grid-cols-2 gap-3">
          <Button variant="ghost" onClick={onClose}>Avbryt</Button>
          <Button type="submit" disabled={busy}>Lägg till</Button>
        </div>
      </form>
    </Card>
  );
};

export default ParentApp;
