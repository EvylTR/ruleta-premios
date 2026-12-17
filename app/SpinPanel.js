'use client';

import { useEffect, useState } from 'react';
import Wheel, { targetRotation } from './Wheel';

const SPIN_MS = 5600;

function Confetti() {
  const colors = ['#ff595e', '#ffd23f', '#5fe03a', '#2fa8ff', '#c86bff', '#fff'];
  return (
    <div className="confetti" aria-hidden>
      {Array.from({ length: 80 }, (_, i) => (
        <i key={i} style={{ left: `${Math.random() * 100}%`, background: colors[i % colors.length],
          animationDuration: `${2 + Math.random() * 2.5}s`, animationDelay: `${Math.random() * 0.6}s` }} />
      ))}
    </div>
  );
}

// Busca el perfil real en Roblox mientras se escribe (con pausa para no saturar).
function useRobloxProfile(username) {
  const [p, setP] = useState({ status: 'idle' });
  useEffect(() => {
    const u = username.trim();
    if (!/^[A-Za-z0-9_]{3,20}$/.test(u)) { setP({ status: u ? 'invalid' : 'idle' }); return; }
    setP({ status: 'loading' });
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch('/api/roblox?u=' + encodeURIComponent(u), { signal: ctl.signal })
        .then((r) => r.json())
        .then((d) => setP(d.error ? { status: 'error' } : d.user ? { status: 'found', user: d.user } : { status: 'notfound' }))
        .catch((e) => e.name !== 'AbortError' && setP({ status: 'error' }));
    }, 500);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [username]);
  return p;
}

function ProfileCard({ p }) {
  if (p.status === 'idle') return null;
  const msg = { invalid: 'Solo letras, números y _ (3 a 20).', loading: '🔎 Buscando en Roblox…', notfound: '❌ Ese usuario no existe en Roblox.', error: '⚠️ Roblox no responde, intenta otra vez.' }[p.status];
  if (msg) return <div className="profile muted" aria-live="polite">{msg}</div>;
  const u = p.user;
  return (
    <div className="profile" aria-live="polite">
      <div className="avatar">{u.avatar ? <img src={u.avatar} alt="" /> : '🙂'}</div>
      <div>
        <div className="toon" style={{ fontSize: 24 }}>{u.displayName} {u.verified && <span title="Verificado">✅</span>}</div>
        <div style={{ fontWeight: 700, opacity: 0.85 }}>@{u.name}</div>
        <div className="tag ok" style={{ marginTop: 4 }}>¿Eres tú? ¡Gira!</div>
      </div>
    </div>
  );
}

export function ResultModal({ result, already, test, onClose }) {
  const won = !result.is_blank;
  return (
    <div className="modal-bg" role="dialog" aria-modal="true" onClick={onClose}>
      {won && !already && <Confetti />}
      <div className="window modal" onClick={(e) => e.stopPropagation()}>
        <div className="window-head" style={won ? undefined : { background: 'linear-gradient(180deg,#c9c9d6,#8d8da5)' }}>
          <h1 className="toon">{already ? '¡Ya giraste!' : won ? '¡GANASTE!' : '¡Oh no!'}</h1>
        </div>
        <div className="window-body">
          {result.avatar && <div className="avatar" style={{ margin: '0 auto 10px' }}><img src={result.avatar} alt="" /></div>}
          {won ? (
            <>
              <p className="toon" style={{ fontSize: 32, margin: 0, color: 'var(--yellow)' }}>{result.prize_name}</p>
              <div className="code">{result.code}</div>
              <p style={{ fontWeight: 700 }}>📸 ¡Toma captura! Guarda tu código para reclamar tu premio.</p>
              {test && <p className="tag test">Giro de prueba: no gastó premio (código de ejemplo)</p>}
            </>
          ) : (
            <>
              <p className="toon" style={{ fontSize: 34, margin: '6px 0' }}>{result.prize_name}</p>
              {!already && <p style={{ fontWeight: 700 }}>🍀 ¡No siempre se gana, pero sigue participando!</p>}
            </>
          )}
          <button className="btn" onClick={onClose} autoFocus>OK</button>
        </div>
      </div>
    </div>
  );
}

export function useGameState() {
  const [state, setState] = useState(null);
  const [error, setError] = useState('');
  const load = () => fetch('/api/state', { cache: 'no-store' })
    .then((r) => { if (!r.ok) throw r; return r.json(); })
    .then(setState)
    .catch(() => setError('No se pudo cargar. Recarga la página.'));
  useEffect(() => { load(); }, []);
  return { state, error, load };
}

// Ruleta + formulario. `state.infinite`: el admin activó giros infinitos en Ajustes.
export default function SpinPanel({ state, onSpun }) {
  const [username, setUsername] = useState('');
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null);
  const profile = useRobloxProfile(username);
  const admin = state.infinite;
  const blocked = !admin && (state.paused || state.mine);

  async function spin(e) {
    e.preventDefault();
    if (spinning) return;
    setError('');
    setSpinning(true);
    try {
      const res = await fetch('/api/spin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username }) });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Algo salió mal.');
        if (data.previous) setModal({ result: data.previous, already: true });
        setSpinning(false);
        return;
      }
      const r = data.result;
      let idx = state.prizes.findIndex((p) => p.id === r.prize_id);
      if (idx < 0) idx = state.prizes.findIndex((p) => p.is_blank);
      setRotation((cur) => targetRotation(cur, Math.max(idx, 0), state.prizes.length));
      setTimeout(() => { setModal({ result: r, test: data.test }); setSpinning(false); onSpun?.(); }, SPIN_MS);
    } catch {
      setError('Sin conexión. Inténtalo otra vez.');
      setSpinning(false);
    }
  }

  return (
    <div className="game">
      <Wheel prizes={state.prizes} rotation={rotation} />

      <div className="card">
        {state.paused && !admin ? (
          <h3 className="toon">⏸️ La ruleta está en pausa. ¡Vuelve pronto!</h3>
        ) : state.mine && !admin ? (
          <>
            <h3 className="toon">¡Ya usaste tu giro!</h3>
            <p style={{ fontWeight: 700 }}>Resultado: {state.mine.prize_name}{state.mine.is_blank ? ' 🍀' : ' 🎁'}</p>
            {!state.mine.is_blank && <div className="code">{state.mine.code}</div>}
          </>
        ) : (
          <form onSubmit={spin}>
            <h3 className="toon">¡Tu turno!</h3>
            <label htmlFor="user" style={{ fontWeight: 700 }}>Usuario de Roblox</label>
            <input id="user" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Ej: SuperGamer123"
              maxLength={20} autoComplete="off" required disabled={spinning} />
            <ProfileCard p={profile} />
            <button className="btn big" disabled={spinning || blocked || profile.status !== 'found'}>{spinning ? 'Girando…' : '¡GIRAR!'}</button>
            <p className="hint">⭐ Solo 1 giro por persona. ¡Escribe bien tu usuario!</p>
          </form>
        )}
        {error && <div className="error" role="alert">{error}</div>}

        <div className="chips" aria-label="Premios en la ruleta">
          {state.prizes.filter((p) => !p.is_blank).map((p) => (
            <span key={p.id} className="chip" style={{ background: p.color }}>{p.name}{p.stock != null && ` ×${p.stock}`}</span>
          ))}
        </div>
      </div>
      {modal && <ResultModal {...modal} onClose={() => setModal(null)} />}
    </div>
  );
}
