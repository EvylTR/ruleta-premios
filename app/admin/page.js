'use client';

import { useEffect, useState } from 'react';

const api = async (body) => {
  const r = await fetch('/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Error');
  return d;
};
const EMPTY = { name: '', image: '', color: '#ff9f1c', weight: 1, stock: '', active: true, featured: false, is_blank: false, codes_left: 0, codes_used: 0 };

function Login({ onOk }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  return (
    <form className="card" style={{ maxWidth: 420, margin: '0 auto' }}
      onSubmit={async (e) => { e.preventDefault(); setErr(''); try { await api({ action: 'login', password: pw }); onOk(); } catch (x) { setErr(x.message); } }}>
      <h3 className="toon">🔒 Entrar como admin</h3>
      <label htmlFor="pw" style={{ fontWeight: 700 }}>Contraseña</label>
      <input id="pw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus required />
      <button className="btn big">Entrar</button>
      {err && <div className="error" role="alert">{err}</div>}
    </form>
  );
}

function PrizeForm({ initial, onSave, onCancel }) {
  const [p, setP] = useState({ ...initial, stock: initial.stock ?? '', newCodes: '' });
  const hasCodes = initial.codes_left + initial.codes_used > 0 || p.newCodes.trim() !== '';
  const newCount = new Set(p.newCodes.split('\n').map((c) => c.trim()).filter(Boolean)).size;
  const set = (k) => (e) => setP({ ...p, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const isPrize = !p.is_blank;
  return (
    <form className="card" style={{ marginBottom: 14 }} onSubmit={(e) => { e.preventDefault(); onSave(p); }}>
      <h3 className="toon">{p.id ? 'Editar casilla' : 'Nueva casilla'}</h3>
      <label className={`kind ${isPrize ? 'win' : 'lose'}`}>
        <input type="checkbox" checked={isPrize} onChange={(e) => setP({ ...p, is_blank: !e.target.checked })} />
        <span>{isPrize ? '🎁 Es un premio: quien caiga aquí GANA' : '🍀 No es premio: quien caiga aquí pierde y ve este mensaje'}</span>
      </label>
      <div className="grid-form">
        <label>{isPrize ? 'Nombre del premio' : 'Mensaje (ej. ¡Inténtalo de nuevo!)'}<input value={p.name} onChange={set('name')} maxLength={60} required
          placeholder={isPrize ? 'Peluche dragón' : '¡Inténtalo de nuevo más tarde!'} /></label>
        <label>Imagen (enlace)<input value={p.image} onChange={set('image')} placeholder="https://…" /></label>
        <label>Color<input type="color" value={p.color} onChange={set('color')} style={{ height: 52, padding: 4 }} /></label>
        <label>Probabilidad (peso)<input type="number" min="0" max="1000" value={p.weight} onChange={set('weight')} required /></label>
        {!p.is_blank && !hasCodes && <label>Cantidad (vacío = sin límite)<input type="number" min="0" value={p.stock} onChange={set('stock')} /></label>}
        <label className="check"><input type="checkbox" checked={p.active} onChange={set('active')} /> Activo</label>
        {!p.is_blank && <label className="check"><input type="checkbox" checked={p.featured} onChange={set('featured')} /> Destacado</label>}
      </div>
      {!p.is_blank && (
        <label style={{ display: 'grid', gap: 4, fontWeight: 700, marginTop: 12 }}>
          🔑 Códigos del premio (uno por línea)
          <textarea rows={5} value={p.newCodes} onChange={set('newCodes')} placeholder={'ABCD-1234-EFGH\nIJKL-5678-MNOP'} style={{ fontFamily: 'monospace' }} />
          <span className="hint" style={{ margin: 0 }}>
            {p.id && hasCodes ? `Disponibles: ${initial.codes_left} · Entregados: ${initial.codes_used}. ` : ''}
            {newCount ? `Vas a agregar ${newCount}. ` : ''}
            Cada ganador recibe uno distinto y la cantidad se cuenta sola. Sin códigos, la app genera uno automático.
          </span>
        </label>
      )}
      <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
        <button className="btn small">Guardar</button>
        <button type="button" className="btn small gray" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}

export default function Admin() {
  const [data, setData] = useState(null);
  const [authed, setAuthed] = useState(null);
  const [tab, setTab] = useState('spins');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState('');

  const load = async (term = search) => {
    const r = await fetch('/api/admin?q=' + encodeURIComponent(term), { cache: 'no-store' });
    if (r.ok) setData(await r.json());
    setAuthed(r.ok);
  };
  useEffect(() => { load(); }, []);

  const act = async (body, confirmText) => {
    if (confirmText && !confirm(confirmText)) return;
    setMsg('');
    try { await api(body); await load(); } catch (e) { setMsg(e.message); }
  };

  if (authed === null) return <main className="wrap"><p className="toon" style={{ fontSize: 32, textAlign: 'center' }}>Cargando…</p></main>;

  const totalWeight = data?.prizes.filter((p) => p.active && (p.stock == null || p.stock > 0)).reduce((s, p) => s + p.weight, 0) || 0;
  const pct = (p) => (!p.active || p.stock === 0 || !totalWeight ? 0 : Math.round((p.weight / totalWeight) * 1000) / 10);
  const real = data?.spins.filter((s) => !s.is_test) || [];

  return (
    <main className="wrap">
      <div className="window">
        <div className="window-head">
          <h1 className="toon">Panel Admin</h1>
          <div style={{ display: 'flex', gap: 8 }}>
            <a className="btn small blue" href="/">Ver ruleta</a>
            {authed && <button className="btn small red" onClick={async () => { await api({ action: 'logout' }); setAuthed(false); }}>Salir</button>}
          </div>
        </div>
        <div className="window-body">
          {!authed ? <Login onOk={load} /> : (
            <>
              <div className="tabs">
                {[['spins', `🎟️ Giros (${real.length})`], ['prizes', '🎁 Premios'], ['settings', '⚙️ Ajustes']].map(([k, l]) => (
                  <button key={k} className={`btn small ${tab === k ? '' : 'gray'}`} onClick={() => setTab(k)}>{l}</button>
                ))}
              </div>
              {msg && <div className="error" role="alert" style={{ marginBottom: 12 }}>{msg}</div>}

              {tab === 'spins' && (
                <div className="card">
                  <form onSubmit={(e) => { e.preventDefault(); load(search); }} style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
                    <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar usuario o código…" aria-label="Buscar" />
                    <button className="btn small">Buscar</button>
                  </form>
                  <div className="scroll">
                    <table>
                      <thead><tr><th>Usuario</th><th>Resultado</th><th>Código</th><th>Fecha</th><th>Estado</th><th></th></tr></thead>
                      <tbody>
                        {data.spins.map((s) => (
                          <tr key={s.id} style={{ opacity: s.is_test ? 0.55 : 1 }}>
                            <td>{s.username} {s.by_admin && <span className="tag test">admin</span>}</td>
                            <td>{s.prize_name}</td>
                            <td style={{ fontFamily: 'monospace' }}>{s.code || '—'}</td>
                            <td>{new Date(s.created_at).toLocaleString('es')}</td>
                            <td>
                              {s.is_test ? <span className="tag test">prueba</span>
                                : s.is_blank ? '—'
                                : <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                                    <input type="checkbox" style={{ width: 20, height: 20 }} checked={s.delivered}
                                      onChange={(e) => act({ action: 'setDelivered', id: s.id, delivered: e.target.checked })} />
                                    {s.delivered ? <span className="tag ok">entregado</span> : 'pendiente'}
                                  </label>}
                            </td>
                            <td><button className="btn small red" title="Borrar: esta persona podrá volver a girar"
                              onClick={() => act({ action: 'deleteSpin', id: s.id }, `¿Borrar el giro de ${s.username}? Podrá volver a girar.`)}>🗑</button></td>
                          </tr>
                        ))}
                        {!data.spins.length && <tr><td colSpan={6}>Todavía no hay giros.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {tab === 'prizes' && (
                <>
                  {editing ? (
                    <PrizeForm key={editing.id || 'new'} initial={editing} onCancel={() => setEditing(null)}
                      onSave={async (p) => { setMsg(''); try { await api({ action: 'savePrize', prize: p }); setEditing(null); await load(); } catch (e) { setMsg(e.message); } }} />
                  ) : (
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
                      <button className="btn small" onClick={() => setEditing(EMPTY)}>+ Nuevo premio</button>
                      <button className="btn small gray" onClick={() => setEditing({ ...EMPTY, is_blank: true, name: '¡Inténtalo de nuevo!', color: '#8d99ae', stock: '' })}>+ Casilla de perder</button>
                    </div>
                  )}
                  <div className="card scroll">
                    <table>
                      <thead><tr><th></th><th>Premio</th><th>Prob.</th><th>Quedan</th><th>Estado</th><th></th></tr></thead>
                      <tbody>
                        {data.prizes.map((p) => (
                          <tr key={p.id}>
                            <td><span className="chip" style={{ background: p.color, display: 'inline-block', width: 26, height: 26, padding: 0 }} /></td>
                            <td>{p.name} {p.is_blank ? <span className="tag">🍀 perder</span> : <span className="tag ok">🎁 premio</span>} {p.featured && <span className="tag test">destacado</span>}</td>
                            <td>{pct(p)}%</td>
                            <td>{p.is_blank ? '—' : p.stock == null ? '∞' : p.stock}{p.codes_left + p.codes_used > 0 && <div className="tag" style={{ marginLeft: 4 }}>🔑 códigos</div>}</td>
                            <td>{p.active ? <span className="tag ok">activo</span> : <span className="tag">oculto</span>}</td>
                            <td style={{ display: 'flex', gap: 6 }}>
                              <button className="btn small blue" onClick={() => setEditing(p)}>✏️</button>
                              {p.codes_left > 0 && <button className="btn small gray" title="Borrar códigos no usados" onClick={() => act({ action: 'deleteCodes', id: p.id }, `¿Borrar los ${p.codes_left} códigos sin usar de "${p.name}"?`)}>🔑✖</button>}
                              {<button className="btn small red" onClick={() => act({ action: 'deletePrize', id: p.id }, `¿Borrar "${p.name}"?`)}>🗑</button>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <p className="hint">La probabilidad se calcula con el peso de cada casilla frente al total. Debe quedar al menos una casilla de perder activa.</p>
                  </div>
                </>
              )}

              {tab === 'settings' && (
                <form className="card" onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  act({ action: 'saveSettings', settings: { paused: f.has('paused'), ip_lock: f.has('ip_lock'), admin_infinite: f.has('admin_infinite'), admin_luck: f.get('admin_luck'), headline: f.get('headline') } });
                  setMsg('');
                }}>
                  <div className="grid-form" style={{ gridTemplateColumns: '1fr' }}>
                    <label>Texto del destacado<input name="headline" defaultValue={data.settings.headline} maxLength={120} /></label>
                    <label className="check"><input type="checkbox" name="paused" defaultChecked={data.settings.paused === '1'} /> ⏸️ Pausar la ruleta (nadie puede girar)</label>
                    <label className="check"><input type="checkbox" name="ip_lock" defaultChecked={data.settings.ip_lock === '1'} /> 🌐 Bloquear también por conexión (un giro por casa/red)</label>
                  </div>
                  <div className="card" style={{ marginTop: 16, background: '#ffd23f22' }}>
                    <h3 className="toon">👑 Solo para ti (admin)</h3>
                    <div className="grid-form" style={{ gridTemplateColumns: '1fr' }}>
                      <label className="check"><input type="checkbox" name="admin_infinite" defaultChecked={data.settings.admin_infinite === '1'} /> ♾️ Giros infinitos en la ruleta real (con esta sesión iniciada)</label>
                      <label>🍀 Mi suerte
                        <select name="admin_luck" defaultValue={data.settings.admin_luck}>
                          <option value="0">Normal (al azar, como todos)</option>
                          {[100, 80, 70, 60, 50, 40, 30, 20, 10].map((p) => {
                            const n = Math.max(1, Math.round((100 - p) / 10));
                            return <option key={p} value={p}>{p}% → gano en el giro {n}{n === 1 ? ' (siempre)' : ''}</option>;
                          })}
                        </select>
                      </label>
                    </div>
                    <p className="hint">La suerte solo funciona con giros infinitos activados. Los giros anteriores al número elegido salen "Sin premio"; al ganar, la cuenta vuelve a empezar. Tus giros gastan premios reales pero no salen en "Últimos ganadores".</p>
                  </div>
                  <button className="btn small" style={{ marginTop: 14 }}>Guardar ajustes</button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
