'use client';

import SpinPanel, { useGameState } from './SpinPanel';

export default function Home() {
  const { state, error, load } = useGameState();
  if (!state) return <main className="wrap"><p className="toon" style={{ fontSize: 32, textAlign: 'center' }}>{error || 'Cargando…'}</p></main>;
  const featured = state.prizes.find((p) => p.featured);

  return (
    <main className="wrap">
      <div className="window">
        <div className="window-head">
          <h1 className="toon">Ruleta de Premios</h1>
        </div>
        <div className="window-body">
          <div className="ribbon toon">— DESTACADO —</div>

          {featured && (
            <section className="featured">
              <div className="featured-img">{featured.image ? <img src={featured.image} alt={featured.name} /> : '🎁'}</div>
              <div>
                <h2 className="toon">{featured.name}</h2>
                <p>{state.headline}</p>
                <p className="toon left">{featured.stock == null ? '¡SIN LÍMITE!' : `${featured.stock.toLocaleString('es')} RESTANTES`}</p>
              </div>
            </section>
          )}

          <SpinPanel state={state} onSpun={load} />

          {state.winners.length > 0 && (
            <section className="card" style={{ marginTop: 18 }}>
              <h3 className="toon">🏆 Últimos ganadores</h3>
              <ul className="winners">
                {state.winners.map((w, i) => (
                  <li key={i}><span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {w.avatar && <img src={w.avatar} alt="" width="32" height="32" style={{ borderRadius: 8, border: '2px solid var(--ink)', background: '#fff' }} />}
                    {w.username}</span><span style={{ color: 'var(--yellow)' }}>{w.prize_name}</span></li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
