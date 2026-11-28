import React, { useState } from 'react';
import {
  authErrorMessage, registerWithEmail, resetPassword,
  signInWithEmail, signInWithGoogle,
} from '../auth';
import { Button, Card, Field, Notice, Screen } from './ui';

const LoginScreen = ({ initialError = null }) => {
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'reset'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);
  const [info, setInfo] = useState(null);

  const run = async (fn) => {
    setBusy(true); setError(null); setInfo(null);
    try { await fn(); } catch (err) { setError(authErrorMessage(err)); }
    setBusy(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (mode === 'login') run(() => signInWithEmail({ email, password }));
    if (mode === 'register') run(() => registerWithEmail({ name, email, password }));
    if (mode === 'reset') run(async () => {
      await resetPassword(email);
      setInfo('Vi har skickat ett mejl med en länk för att välja nytt lösenord.');
      setMode('login');
    });
  };

  const titles = { login: 'Logga in', register: 'Skapa konto', reset: 'Glömt lösenord' };

  return (
    <Screen>
      <div className="text-center mb-8">
        <div className="text-5xl mb-3">🗓️</div>
        <h1 className="text-2xl font-black text-white">Familjeschema</h1>
        <p className="text-slate-400 mt-1">För föräldrar</p>
      </div>

      <Card>
        <h2 className="text-lg font-bold text-white mb-4">{titles[mode]}</h2>

        {mode !== 'reset' && (
          <>
            <Button variant="light" disabled={busy} onClick={() => run(signInWithGoogle)}>
              <span className="font-black text-blue-600">G</span>&nbsp; Fortsätt med Google
            </Button>
            <div className="flex items-center gap-3 my-5 text-slate-500 text-sm">
              <div className="flex-1 h-px bg-slate-700" /> eller med e-post <div className="flex-1 h-px bg-slate-700" />
            </div>
          </>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'register' && (
            <Field label="Ditt namn" value={name} onChange={setName} autoComplete="name" placeholder="T.ex. Mathias" />
          )}
          <Field label="E-post" type="email" value={email} onChange={setEmail} autoComplete="email" required />
          {mode !== 'reset' && (
            <Field
              label="Lösenord" type="password" value={password} onChange={setPassword} required
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              placeholder={mode === 'register' ? 'Minst 6 tecken' : ''}
            />
          )}

          {error && <Notice tone="error">{error}</Notice>}
          {info && <Notice tone="success">{info}</Notice>}

          <Button type="submit" disabled={busy}>
            {busy ? 'Vänta…' : mode === 'reset' ? 'Skicka länk' : titles[mode]}
          </Button>
        </form>

        <div className="mt-5 flex flex-col gap-2 text-sm text-center">
          {mode === 'login' && (
            <>
              <button className="text-sky-400" onClick={() => setMode('register')}>Inget konto? Skapa ett</button>
              <button className="text-slate-400" onClick={() => setMode('reset')}>Glömt lösenordet?</button>
            </>
          )}
          {mode !== 'login' && (
            <button className="text-sky-400" onClick={() => setMode('login')}>Tillbaka till inloggning</button>
          )}
        </div>
      </Card>

      <p className="text-center text-slate-500 text-sm mt-6">
        Ska du koppla barnets enhet? <a href="#/koppla" className="text-sky-400">Gå hit</a>
      </p>
    </Screen>
  );
};

export default LoginScreen;
