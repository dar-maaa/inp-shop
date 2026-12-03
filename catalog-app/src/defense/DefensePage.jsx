import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ALGORITHMS,
  CONCLUSIONS,
  DEFENSE_META,
  INTERFACES,
  PRESENTATION_STEPS,
  SCENARIO_LABELS,
} from './defenseContent';
import { catalogUrl, navigate } from '../lib/nav';
import './DefensePage.css';

const VIEWPORTS = [
  { id: 'desktop', label: 'Комп’ютер', width: 1280, height: 720 },
  { id: 'tablet', label: 'Планшет', width: 768, height: 900 },
  { id: 'mobile', label: 'Телефон', width: 390, height: 844 },
  { id: 'small', label: 'Малий', width: 360, height: 740 },
];

function metricNoteUk(note) {
  if (!note || /laboratory interaction latency/i.test(note) || /not field INP/i.test(note)) {
    return 'Лабораторна затримка взаємодії; це не польовий INP.';
  }
  return note;
}

function buildLabelUk(build) {
  if (!build) return 'невідома збірка';
  if (/production preview/i.test(build)) return 'попередній перегляд зібраної версії (Vite)';
  return build;
}

function fmt(n, digits = 1) {
  if (n == null || Number.isNaN(n)) return '—';
  return Number(n).toFixed(digits);
}

function pct(n) {
  if (n == null || Number.isNaN(n)) return '—';
  return `${fmt(n, 1)} %`;
}

function readIframeStats(iframe) {
  try {
    const win = iframe?.contentWindow;
    const doc = iframe?.contentDocument;
    if (!win || !doc) return null;
    const last = win.__LAST_HANDLER_MS__ || null;
    const cards = doc.querySelectorAll('[data-product-id]').length;
    const resultText = doc.querySelector('[data-testid="result-count"]')?.textContent || '';
    const mode = win.__DEMO_MODE__ || doc.querySelector('[data-mode]')?.getAttribute('data-mode') || '—';
    return {
      mode,
      cards,
      filterRuns: win.__FILTER_RUNS__ ?? 0,
      lastLabel: last?.label || '—',
      lastMs: typeof last?.ms === 'number' ? last.ms : null,
      resultText,
      at: Date.now(),
    };
  } catch {
    return null;
  }
}

export default function DefensePage() {
  const [summary, setSummary] = useState(null);
  const [env, setEnv] = useState(null);
  const [loadError, setLoadError] = useState(null);

  const [stepIndex, setStepIndex] = useState(0);
  const [hintsVisible, setHintsVisible] = useState(true);
  const [demoMode, setDemoMode] = useState('baseline');
  const [iframeKey, setIframeKey] = useState(0);
  const [viewport, setViewport] = useState(VIEWPORTS[2]);
  const [sideBySide, setSideBySide] = useState(false);
  const [algoId, setAlgoId] = useState(ALGORITHMS[0].id);
  const [live, setLive] = useState(null);
  const [liveB, setLiveB] = useState(null);
  const [liveO, setLiveO] = useState(null);

  const iframeRef = useRef(null);
  const iframeBRef = useRef(null);
  const iframeORef = useRef(null);

  const step = PRESENTATION_STEPS[stepIndex];
  const stage = step.stage;
  const activeAlgo = ALGORITHMS.find((a) => a.id === algoId) || ALGORITHMS[0];

  useEffect(() => {
    document.title = 'Демо — INP Shop';
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch('/defense-assets/summary.json').then((r) => {
        if (!r.ok) throw new Error('summary.json');
        return r.json();
      }),
      fetch('/defense-assets/environment.json').then((r) => {
        if (!r.ok) throw new Error('environment.json');
        return r.json();
      }),
    ])
      .then(([s, e]) => {
        if (!cancelled) {
          setSummary(s);
          setEnv(e);
        }
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message || 'Не вдалося завантажити результати');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Sync mode when entering a step that has a preferred mode.
  useEffect(() => {
    if (step.mode) {
      setDemoMode(step.mode);
      setIframeKey((k) => k + 1);
      setSideBySide(false);
    }
  }, [stepIndex, step.mode]);

  // Poll live metrics from iframe(s).
  useEffect(() => {
    if (stage !== 'demo' && stage !== 'algorithms') return undefined;
    const tick = () => {
      if (sideBySide) {
        setLiveB(readIframeStats(iframeBRef.current));
        setLiveO(readIframeStats(iframeORef.current));
      } else {
        setLive(readIframeStats(iframeRef.current));
      }
    };
    tick();
    const id = window.setInterval(tick, 400);
    return () => window.clearInterval(id);
  }, [stage, sideBySide, iframeKey, demoMode, viewport.id]);

  const resetDemo = useCallback(() => {
    setIframeKey((k) => k + 1);
    setLive(null);
    setLiveB(null);
    setLiveO(null);
  }, []);

  const openFullscreen = useCallback((mode = demoMode) => {
    navigate(catalogUrl(mode));
  }, [demoMode]);

  const goStep = useCallback((i) => {
    setStepIndex(Math.max(0, Math.min(PRESENTATION_STEPS.length - 1, i)));
  }, []);

  const resultRows = useMemo(() => {
    if (!summary?.summary) return [];
    return Object.entries(summary.summary).map(([key, block]) => {
      const b = block.baseline?.time_to_result;
      const o = block.optimized?.time_to_result;
      const bp = block.baseline?.processing;
      const op = block.optimized?.processing;
      return {
        key,
        label: SCENARIO_LABELS[key] || key,
        bMed: b?.median,
        bP75: b?.p75,
        oMed: o?.median,
        oP75: o?.p75,
        bpMed: bp?.median,
        opMed: op?.median,
        change: block.change_percent_median,
      };
    });
  }, [summary]);

  const frameWidth = Math.min(viewport.width, stage === 'adaptive' || viewport.id === 'desktop' ? 420 : viewport.width);
  const frameHeight = Math.min(viewport.height, 640);

  return (
    <div className="demo-shell">
      <header className="demo-top">
        <div className="demo-brand">
          <p className="demo-eyebrow">Демо · INP Shop</p>
          <h1>Демонстрація</h1>
        </div>
        <nav className="demo-steps" aria-label="Кроки демонстрації">
          {PRESENTATION_STEPS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              className={`demo-step-btn ${i === stepIndex ? 'active' : ''}`}
              onClick={() => goStep(i)}
            >
              <span className="n">{i + 1}</span>
              <span className="t">{s.title}</span>
            </button>
          ))}
        </nav>
        <div className="demo-top-actions">
          <button type="button" className="d-btn" onClick={() => setHintsVisible((v) => !v)}>
            {hintsVisible ? 'Сховати підказки' : 'Підказки'}
          </button>
          <button type="button" className="d-btn" onClick={() => openFullscreen('baseline')}>
            Каталог
          </button>
        </div>
      </header>

      <div className="demo-body">
        {hintsVisible && (
          <aside className="coach" data-testid="present-bar">
            <div className="coach-head">
              <span>
                Крок {stepIndex + 1} з {PRESENTATION_STEPS.length}
              </span>
              <strong>{step.title}</strong>
            </div>
            <p><span>Що показати.</span> {step.show}</p>
            <p><span>Що зробити.</span> {step.action}</p>
            <p><span>Що має статись.</span> {step.expect}</p>
            <p><span>Що сказати.</span> {step.explain}</p>
            <div className="coach-nav">
              <button type="button" className="d-btn" disabled={stepIndex === 0} onClick={() => goStep(stepIndex - 1)}>
                Назад
              </button>
              <button
                type="button"
                className="d-btn d-btn-primary"
                disabled={stepIndex >= PRESENTATION_STEPS.length - 1}
                onClick={() => goStep(stepIndex + 1)}
              >
                Далі
              </button>
            </div>
          </aside>
        )}

        <main className="demo-stage">
          {stage === 'overview' && (
            <section className="stage-card">
              <h2>{DEFENSE_META.title}</h2>
              <p>{DEFENSE_META.goal}</p>
              <p className="muted">{DEFENSE_META.inpBrief}</p>
              <div className="chip-row">
                {DEFENSE_META.scenarios.map((s) => (
                  <span key={s} className="chip">{s}</span>
                ))}
              </div>
              <p className="muted">
                Набір даних: {DEFENSE_META.dataset.size} товарів, зерно {DEFENSE_META.dataset.seed}. Вигляд базового й
                оптимізованого однаковий навмисно — різниця всередині.
              </p>
              <div className="iface-mini">
                {INTERFACES.map((iface) => (
                  <article key={iface.id}>
                    <h3>{iface.name}</h3>
                    <p>{iface.description}</p>
                    <button type="button" className="d-btn d-btn-primary" onClick={() => {
                      setDemoMode(iface.mode);
                      goStep(iface.mode === 'baseline' ? 2 : 3);
                    }}
                    >
                      Показати {iface.mode === 'baseline' ? 'базовий' : 'оптимізований'}
                    </button>
                  </article>
                ))}
              </div>
              <button type="button" className="d-btn d-btn-primary" onClick={() => goStep(1)}>
                Почати з адаптивності →
              </button>
            </section>
          )}

          {(stage === 'demo' || stage === 'algorithms') && (
            <section className="stage-demo">
              <div className="demo-toolbar">
                <div className="seg" role="group" aria-label="Режим">
                  <button
                    type="button"
                    className={!sideBySide && demoMode === 'baseline' ? 'active' : ''}
                    onClick={() => { setSideBySide(false); setDemoMode('baseline'); resetDemo(); }}
                  >
                    Базовий
                  </button>
                  <button
                    type="button"
                    className={!sideBySide && demoMode === 'optimized' ? 'active' : ''}
                    onClick={() => { setSideBySide(false); setDemoMode('optimized'); resetDemo(); }}
                  >
                    Оптимізований
                  </button>
                  <button
                    type="button"
                    className={sideBySide ? 'active' : ''}
                    onClick={() => { setSideBySide(true); resetDemo(); }}
                  >
                    Поруч
                  </button>
                </div>
                <div className="seg" role="group" aria-label="Ширина">
                  {VIEWPORTS.map((vp) => (
                    <button
                      key={vp.id}
                      type="button"
                      className={viewport.id === vp.id ? 'active' : ''}
                      onClick={() => setViewport(vp)}
                    >
                      {vp.label}
                    </button>
                  ))}
                </div>
                <button type="button" className="d-btn" onClick={resetDemo}>Скинути</button>
                <button type="button" className="d-btn" onClick={() => openFullscreen(demoMode)}>На весь екран</button>
              </div>

              {stage === 'algorithms' && (
                <div className="algo-rail">
                  {ALGORITHMS.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      className={`algo-pill ${algoId === a.id ? 'active' : ''} ${a.demoMode == null ? 'muted' : ''}`}
                      onClick={() => {
                        setAlgoId(a.id);
                        if (a.demoMode) {
                          setSideBySide(false);
                          setDemoMode(a.demoMode);
                          resetDemo();
                        }
                      }}
                    >
                      {a.name}
                    </button>
                  ))}
                </div>
              )}

              {stage === 'algorithms' && (
                <div className="algo-brief">
                  <strong>{activeAlgo.name}</strong>
                  <span className="status">{activeAlgo.status}</span>
                  <p>{activeAlgo.demoHint}</p>
                  <p className="muted">{activeAlgo.principle}</p>
                </div>
              )}

              <div className={`demo-frames ${sideBySide ? 'two' : 'one'}`}>
                {sideBySide ? (
                  <>
                    <PhoneFrame
                      title="Базовий"
                      mode="baseline"
                      iframeKey={iframeKey}
                      width={Math.min(frameWidth, 360)}
                      height={frameHeight}
                      iframeRef={iframeBRef}
                      stats={liveB}
                    />
                    <PhoneFrame
                      title="Оптимізований"
                      mode="optimized"
                      iframeKey={iframeKey}
                      width={Math.min(frameWidth, 360)}
                      height={frameHeight}
                      iframeRef={iframeORef}
                      stats={liveO}
                    />
                  </>
                ) : (
                  <PhoneFrame
                    title={demoMode === 'optimized' ? 'Оптимізований' : 'Базовий'}
                    mode={demoMode}
                    iframeKey={iframeKey}
                    width={frameWidth}
                    height={frameHeight}
                    iframeRef={iframeRef}
                    stats={live}
                    wideHint={viewport.label}
                  />
                )}
              </div>

              {!sideBySide && (
                <LivePanel stats={live} mode={demoMode} />
              )}
              {sideBySide && (
                <p className="muted center tip-note">
                  Режим «Поруч» зручний для ока. Для чесного порівняння показників краще перемикати один екран.
                </p>
              )}
            </section>
          )}

          {stage === 'results' && (
            <section className="stage-card">
              <h2>Результати вимірювань</h2>
              {loadError && (
                <p className="warn">Не вдалося показати результати ({loadError}). Вигадані числа не показую.</p>
              )}
              {!loadError && !summary && <p className="muted">Завантажую summary.json…</p>}
              {summary && (
                <>
                  <p><strong>Тип показників:</strong> {metricNoteUk(summary.note)}</p>
                  {env && (
                    <p className="muted">
                      Умови: {env.viewport?.width}×{env.viewport?.height}, CPU ×{env.cpu_throttling_rate},{' '}
                      {env.repeats_per_scenario_per_mode} повторів, {buildLabelUk(env.build)}.
                    </p>
                  )}
                  <div className="table-wrap">
                    <table className="results-table">
                      <thead>
                        <tr>
                          <th>Сценарій</th>
                          <th>Базовий медіана</th>
                          <th>Базовий p75</th>
                          <th>Опт. медіана</th>
                          <th>Опт. p75</th>
                          <th>Зміна</th>
                          <th>Обробка Б / О</th>
                        </tr>
                      </thead>
                      <tbody>
                        {resultRows.map((r) => (
                          <tr key={r.key}>
                            <td>{r.label}</td>
                            <td>{fmt(r.bMed, 0)}</td>
                            <td>{fmt(r.bP75, 0)}</td>
                            <td>{fmt(r.oMed, 0)}</td>
                            <td>{fmt(r.oP75, 0)}</td>
                            <td>−{pct(r.change)}</td>
                            <td>{fmt(r.bpMed, 2)} / {fmt(r.opMed, 2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="charts">
                    <figure>
                      <img src="/defense-assets/fig_2_10_median_comparison.png" alt="Порівняння медіан" />
                      <figcaption>Медіани часу до результату</figcaption>
                    </figure>
                    <figure>
                      <img src="/defense-assets/fig_2_11_relative_change.png" alt="Відносна зміна" />
                      <figcaption>Відносна зміна (покращення)</figcaption>
                    </figure>
                  </div>
                </>
              )}
            </section>
          )}

          {stage === 'conclusions' && (
            <section className="stage-card">
              <h2>Висновки</h2>
              <ul className="concl-list">
                {CONCLUSIONS.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
              <div className="coach-nav">
                <button type="button" className="d-btn" onClick={() => goStep(0)}>З початку</button>
                <button type="button" className="d-btn d-btn-primary" onClick={() => goStep(2)}>Ще раз базовий</button>
                <button type="button" className="d-btn d-btn-primary" onClick={() => goStep(3)}>Ще раз оптимізований</button>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}

function LivePanel({ stats, mode }) {
  return (
    <div className="live-panel" data-testid="live-panel">
      <h3>Показники з живого екрана</h3>
      <p className="muted">Не лабораторний INP — підказка під час демо: що відбувається зараз у каталозі.</p>
      <div className="live-grid">
        <div>
          <span>Режим</span>
          <strong>{mode === 'optimized' ? 'Оптимізований' : 'Базовий'}</strong>
        </div>
        <div>
          <span>Карток у DOM</span>
          <strong>{stats?.cards ?? '—'}</strong>
        </div>
        <div>
          <span>Прогонів filterAndSort</span>
          <strong>{stats?.filterRuns ?? '—'}</strong>
        </div>
        <div>
          <span>Остання дія</span>
          <strong>
            {stats?.lastLabel || '—'}
            {stats?.lastMs != null ? ` · ${fmt(stats.lastMs, 1)} мс` : ''}
          </strong>
        </div>
      </div>
      {stats?.resultText && <p className="muted">{stats.resultText}</p>}
      <p className="tip-note">
        Підказка: у базовому після пошуку «Карток у DOM» зазвичай сотні; в оптимізованому — лише видимі (десятки).
      </p>
    </div>
  );
}

function PhoneFrame({ title, mode, iframeKey, width, height, iframeRef, stats, wideHint }) {
  return (
    <div className="phone-wrap">
      <div className="phone-head">
        <strong>{title}</strong>
        {wideHint && <span className="muted">{wideHint}</span>}
        {stats?.cards != null && (
          <span className="dom-badge">{stats.cards} у DOM</span>
        )}
        <a
          href={catalogUrl(mode)}
          onClick={(e) => {
            e.preventDefault();
            navigate(catalogUrl(mode));
          }}
        >
          На весь екран
        </a>
      </div>
      <div className="phone-bezel" style={{ width }}>
        <iframe
          ref={iframeRef}
          key={`${mode}-${iframeKey}-${width}`}
          title={title}
          src={catalogUrl(mode, { embed: 1 })}
          width={width}
          height={height}
          className="phone-frame"
        />
      </div>
    </div>
  );
}
