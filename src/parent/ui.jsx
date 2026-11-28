import React from 'react';

// Små gemensamma byggstenar för föräldravyn och kopplingsskärmen.

export const Screen = ({ children }) => (
  <div className="min-h-screen bg-[#0F172A] text-slate-100 px-4 py-10">
    <div className="max-w-md mx-auto">{children}</div>
  </div>
);

export const Card = ({ children, className = '' }) => (
  <div className={`bg-[#1E293B] border border-slate-700 rounded-3xl p-5 shadow-xl ${className}`}>
    {children}
  </div>
);

const variants = {
  primary: 'bg-sky-500 hover:bg-sky-400 text-white',
  light: 'bg-white hover:bg-slate-100 text-slate-900',
  ghost: 'bg-slate-700/60 hover:bg-slate-700 text-slate-100',
  danger: 'bg-rose-500/20 hover:bg-rose-500/30 text-rose-300',
};

export const Button = ({ children, variant = 'primary', className = '', type = 'button', ...rest }) => (
  <button
    type={type}
    className={`w-full flex items-center justify-center rounded-2xl px-4 py-3 font-bold transition disabled:opacity-50 ${variants[variant]} ${className}`}
    {...rest}
  >
    {children}
  </button>
);

export const Field = ({ label, value, onChange, type = 'text', ...rest }) => (
  <label className="block">
    <span className="block text-sm text-slate-400 mb-1">{label}</span>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-2xl bg-slate-900 border border-slate-700 px-4 py-3 text-white outline-none focus:border-sky-500"
      {...rest}
    />
  </label>
);

export const Notice = ({ tone = 'info', children }) => {
  const tones = {
    info: 'bg-sky-500/10 text-sky-300 border-sky-500/30',
    success: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
    error: 'bg-rose-500/10 text-rose-300 border-rose-500/30',
  };
  return <div className={`rounded-2xl border px-4 py-3 text-sm ${tones[tone]}`}>{children}</div>;
};

// Visar en engångskod stort, med nedräkning.
export const CodeDisplay = ({ code, expiresAt, hint }) => {
  const [now, setNow] = React.useState(Date.now());
  React.useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, Math.round((expiresAt - now) / 1000));
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');

  return (
    <div className="text-center bg-slate-900 rounded-2xl p-4 border border-slate-700">
      <div className="text-3xl font-black tracking-[0.3em] text-white select-all">{code}</div>
      <div className={`text-sm mt-2 ${left ? 'text-slate-400' : 'text-rose-300'}`}>
        {left ? `Giltig i ${mm}:${ss}` : 'Koden har gått ut'}
      </div>
      {hint && <div className="text-xs text-slate-500 mt-2">{hint}</div>}
    </div>
  );
};
