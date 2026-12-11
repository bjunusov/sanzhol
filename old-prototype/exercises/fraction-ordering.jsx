import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/* ================================================================
   Бөлшектерді реттеу — StudyPoint IXL plugin (drag-drop)
   Тема карточки: Синяя (из гайдлайна) #0076DE → #00325D, кнопка #002241
   ================================================================ */

const THEME = {
  // Исходные значения гайдлайна
  gradStart: '#0076DE',
  gradEnd: '#00325D',
  button: '#002241',
  text: '#FFFFFF',
  link: '#FFCE7A',
  glow: 'rgba(140, 120, 255, 0.35)',
  success: '#34A853',
  error: '#D93025',
  // Параметры реализации (в гайдлайне не заданы)
  categoryAccent: '#9FD3FF',
  footerTint: '#B9DCFF',
};

const LEVEL_NAMES = { 1: 'Бастапқы', 2: 'Оңай', 3: 'Орташа', 4: 'Күрделі', 5: 'Жоғары' };

// type: 'den' — бөлімдері бірдей, 'num' — алымдары бірдей
const LEVEL_CONFIG = {
  1: { types: ['den'], dirs: ['asc'], count: [3, 3], den: [4, 10] },
  2: { types: ['den'], dirs: ['asc', 'desc'], count: [4, 4], den: [5, 12] },
  3: { types: ['num'], dirs: ['asc', 'desc'], count: [4, 4], num: [1, 5], maxDen: 12 },
  4: { types: ['den', 'num'], dirs: ['asc', 'desc'], count: [5, 5], den: [6, 20], num: [1, 9], maxDen: 20 },
  5: { types: ['den', 'num'], dirs: ['asc', 'desc'], count: [5, 6], den: [7, 30], num: [2, 15], maxDen: 30 },
};

/* ---------------------- Детерминированный PRNG ---------------------- */
function createSeededRandom(s) {
  let state = Math.floor(Math.abs(s)) % 2147483647;
  if (state <= 0) state += 2147483646;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

const randInt = (rng, min, max) => min + Math.floor(rng() * (max - min + 1));

function pickDistinct(rng, min, max, k) {
  const arr = [];
  for (let i = min; i <= max; i++) arr.push(i);
  for (let i = 0; i < k; i++) {
    const j = i + Math.floor(rng() * (arr.length - i));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.slice(0, k);
}

function shuffle(rng, list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const compareFrac = (a, b) => a.num * b.den - b.num * a.den;
const fracKey = (f) => `${f.num}/${f.den}`;

/* ---------------------- Чистый генератор задачи ---------------------- */
function generateProblem(level, seed, depth = 0) {
  const random = createSeededRandom(seed + depth * 10007);
  const cfg = LEVEL_CONFIG[level];
  const type = cfg.types[Math.floor(random() * cfg.types.length)];
  const ascending = cfg.dirs.length === 1 ? cfg.dirs[0] === 'asc' : random() < 0.5;
  const count = randInt(random, cfg.count[0], cfg.count[1]);

  let fractions;
  if (type === 'den') {
    const den = randInt(random, cfg.den[0], cfg.den[1]);
    fractions = pickDistinct(random, 1, den - 1, count).map((num) => ({ num, den }));
  } else {
    const num = randInt(random, cfg.num[0], cfg.num[1]);
    fractions = pickDistinct(random, num + 1, cfg.maxDen, count).map((den) => ({ num, den }));
  }

  const shuffled = shuffle(random, fractions);
  const sorted = [...fractions].sort((a, b) => (ascending ? compareFrac(a, b) : compareFrac(b, a)));
  const alreadySorted = shuffled.every((f, i) => fracKey(f) === fracKey(sorted[i]));
  if (alreadySorted && depth < 10) return generateProblem(level, seed, depth + 1);

  return { type, ascending, fractions: shuffled };
}

/* ---------------------- Разбор URL-параметров ---------------------- */
function parseQuestionData(qDataParam) {
  if (!qDataParam) return null;
  try {
    const parsed = JSON.parse(qDataParam);
    const q = parsed.questionData ?? parsed;
    if (!Array.isArray(q.fractions) || q.fractions.length < 2) return null;
    const fractions = q.fractions.map((f) => ({ num: parseInt(f.num, 10), den: parseInt(f.den, 10) }));
    if (fractions.some((f) => !(f.num > 0) || !(f.den > 0))) return null;
    const type = q.type ?? (fractions.every((f) => f.den === fractions[0].den) ? 'den' : 'num');
    return { type, ascending: q.ascending !== false, fractions };
  } catch (e) {
    console.warn('Failed to parse questionData:', e);
    return null;
  }
}

function parseStudentAnswer(param, fractions) {
  if (!param) return null;
  let parsedAnswer = param;
  try {
    if (param.startsWith('{') || param.startsWith('[')) {
      const parsed = JSON.parse(param);
      parsedAnswer = Array.isArray(parsed)
        ? parsed
        : parsed.userAnswer ?? parsed.studentAnswer ?? parsed.value ?? parsed.answer ?? parsed;
    }
  } catch (e) {
    console.warn(e);
  }
  let keys;
  if (Array.isArray(parsedAnswer)) {
    keys = parsedAnswer.map((x) =>
      x && typeof x === 'object' && x.num != null ? fracKey(x) : String(x).replace(/\s/g, '')
    );
  } else if (typeof parsedAnswer === 'string') {
    keys = parsedAnswer.split(/[,;|\s]+/).filter(Boolean);
  } else {
    return null;
  }
  const used = new Set();
  return fractions.map((_, i) => {
    const id = fractions.findIndex((f) => fracKey(f) === keys[i]);
    if (id < 0 || used.has(id)) return null;
    used.add(id);
    return id;
  });
}

/* ---------------------- Мелкие компоненты ---------------------- */
function InlineFrac({ f }) {
  return (
    <span className="ifrac">
      <span>{f.num}</span>
      <span className="b" />
      <span>{f.den}</span>
    </span>
  );
}

function FracChain({ list, ascending }) {
  return (
    <>
      {list.map((f, i) => (
        <React.Fragment key={fracKey(f)}>
          {i > 0 && <span className="ifrac-sign">{ascending ? '<' : '>'}</span>}
          <InlineFrac f={f} />
        </React.Fragment>
      ))}
    </>
  );
}

function FractionTile({ frac, className = '', style, ...rest }) {
  return (
    <div className={`fp-tile ${className}`} style={style} {...rest}>
      <span>{frac.num}</span>
      <span className="bar" />
      <span>{frac.den}</span>
    </div>
  );
}

function buildExplanation(problem, correctList) {
  const dirText = problem.ascending ? 'ең кішісінен ең үлкеніне қарай' : 'ең үлкенінен ең кішісіне қарай';
  if (problem.type === 'den') {
    const den = problem.fractions[0].den;
    const nums = [...correctList.map((f) => f.num)];
    return [
      <>Барлық бөлшектердің бөлімі бірдей — <b>{den}</b>. Яғни бүтін бірдей {den} бөлікке бөлінген.</>,
      <>Бөлімдері бірдей болғанда <b>алымы үлкен</b> бөлшек үлкен болады, өйткені бөліктер саны көп.</>,
      <>Алымдарды {dirText} реттейміз: {nums.join(problem.ascending ? ' < ' : ' > ')}.</>,
      <>Жауабы: <FracChain list={correctList} ascending={problem.ascending} /></>,
    ];
  }
  const num = problem.fractions[0].num;
  const byDen = [...problem.fractions].sort((a, b) => a.den - b.den);
  const small = byDen[0];
  const big = byDen[byDen.length - 1];
  return [
    <>Барлық бөлшектердің алымы бірдей — <b>{num}</b>. Әр бөлшекте {num} бөлік алынған.</>,
    <>Алымдары бірдей болғанда <b>бөлімі кіші</b> бөлшек үлкен болады: бүтін аз бөлікке бөлінсе, әр бөлік үлкен.</>,
    <>Мысалы, <InlineFrac f={small} /> {'>'} <InlineFrac f={big} />, өйткені {small.den} {'<'} {big.den}.</>,
    <>Бөлшектерді {dirText} орналастырамыз.</>,
    <>Жауабы: <FracChain list={correctList} ascending={problem.ascending} /></>,
  ];
}

/* ================================================================ */
export default function FractionOrdering() {
  const urlParams = new URLSearchParams(window.location.search);
  const levelParam = urlParams.get('level');
  const parsedLevel = levelParam ? parseInt(levelParam, 10) : 1;
  const level = Number.isFinite(parsedLevel) ? Math.min(5, Math.max(1, parsedLevel)) : 1;
  const seedParsed = parseInt(urlParams.get('seed') || '', 10);
  const seed = Number.isFinite(seedParsed) ? seedParsed : 12345;
  const qDataParam = urlParams.get('questionData');
  const studentAnsParam = urlParams.get('studentAnswer') || urlParams.get('userAnswer');
  const isReview = urlParams.get('mode') === 'review' || !!studentAnsParam;
  const isFrozen = urlParams.get('frozen') === '1';

  const problem = useMemo(
    () => parseQuestionData(qDataParam) ?? generateProblem(level, seed),
    [level, seed, qDataParam]
  );

  const correctOrder = useMemo(() => {
    const ids = problem.fractions.map((_, i) => i);
    return ids.sort((a, b) => {
      const c = compareFrac(problem.fractions[a], problem.fractions[b]);
      return problem.ascending ? c : -c;
    });
  }, [problem]);

  const correctList = correctOrder.map((id) => problem.fractions[id]);

  const decor = useMemo(() => {
    const r = createSeededRandom(seed + 424242);
    return { gx: 15 + r() * 70, gy: 10 + r() * 60 };
  }, [seed]);

  const initState = useCallback(() => {
    const n = problem.fractions.length;
    if (isReview) {
      const ids = parseStudentAnswer(studentAnsParam, problem.fractions) ?? Array(n).fill(null);
      const ok = ids.every((id, i) => id === correctOrder[i]);
      return { slots: ids, submitted: true, correct: ok };
    }
    return { slots: Array(n).fill(null), submitted: false, correct: false };
  }, [problem, isReview, studentAnsParam, correctOrder]);

  const [slots, setSlots] = useState(() => initState().slots);
  const [isSubmitted, setIsSubmitted] = useState(() => initState().submitted);
  const [isCorrect, setIsCorrect] = useState(() => initState().correct);
  const [hint, setHint] = useState('');
  const [dragView, setDragView] = useState(null);

  const resultSentRef = useRef(false);
  const answerDirtyRef = useRef(false); // true только после действия ученика
  const dragRef = useRef(null);
  const slotRefs = useRef([]);
  const poolRef = useRef(null);
  const cardRef = useRef(null);

  // Сброс состояния при смене условия
  useEffect(() => {
    const s = initState();
    setSlots(s.slots);
    setIsSubmitted(s.submitted);
    setIsCorrect(s.correct);
    setHint('');
    resultSentRef.current = false;
    answerDirtyRef.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level, seed, qDataParam]);

  /* ---------------------- STUDENT_ANSWER при каждом изменении ---------------------- */
  useEffect(() => {
    if (!answerDirtyRef.current || isReview || isFrozen) return;
    const currentAnswer = slots.map((id) => (id === null ? null : fracKey(problem.fractions[id])));
    window.parent.postMessage(
      {
        type: 'STUDENT_ANSWER',
        answer: { value: currentAnswer },
        isComplete: currentAnswer.every((v) => v !== null),
      },
      '*'
    );
  }, [slots, problem, isReview, isFrozen]);

  const locked = isFrozen || isReview || isSubmitted;
  const poolIds = problem.fractions.map((_, i) => i).filter((id) => !slots.includes(id));

  /* ---------------------- Перетаскивание ---------------------- */
  const tapTile = useCallback((id, from) => {
    setHint('');
    answerDirtyRef.current = true;
    if (from === 'pool') {
      setSlots((prev) => {
        const i = prev.indexOf(null);
        if (i < 0) return prev;
        const next = [...prev];
        next[i] = id;
        return next;
      });
    } else {
      setSlots((prev) => {
        const next = [...prev];
        next[from] = null;
        return next;
      });
    }
  }, []);

  const onTilePointerDown = (e, id, from) => {
    if (locked) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const d = {
      id,
      from,
      offX: e.clientX - rect.left,
      offY: e.clientY - rect.top,
      w: rect.width,
      h: rect.height,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      moved: false,
      hover: null,
    };
    dragRef.current = d;
    setDragView({ ...d });
  };

  const dragActive = dragView !== null;

  useEffect(() => {
    if (!dragActive) return undefined;

    const hit = (el, x, y) => {
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    };
    const findSlot = (x, y) => {
      for (let i = 0; i < slotRefs.current.length; i++) {
        if (hit(slotRefs.current[i], x, y)) return i;
      }
      return null;
    };

    const onMove = (e) => {
      const d = dragRef.current;
      if (!d) return;
      e.preventDefault();
      d.x = e.clientX;
      d.y = e.clientY;
      if (!d.moved && Math.hypot(d.x - d.startX, d.y - d.startY) > 4) d.moved = true;
      d.hover = d.moved ? findSlot(d.x, d.y) : null;
      setDragView({ ...d });
    };

    const onUp = (e) => {
      const d = dragRef.current;
      dragRef.current = null;
      setDragView(null);
      if (!d) return;
      if (!d.moved) {
        tapTile(d.id, d.from);
        return;
      }
      const target = findSlot(e.clientX, e.clientY);
      if (target !== null) {
        setHint('');
        answerDirtyRef.current = true;
        setSlots((prev) => {
          const next = [...prev];
          if (d.from === 'pool') {
            next[target] = d.id; // бывший жилец слота возвращается в пул
          } else {
            if (d.from === target) return prev;
            const occupant = next[target];
            next[target] = d.id;
            next[d.from] = occupant; // обмен местами
          }
          return next;
        });
      } else if (d.from !== 'pool' && hit(poolRef.current, e.clientX, e.clientY)) {
        answerDirtyRef.current = true;
        setSlots((prev) => {
          const next = [...prev];
          next[d.from] = null;
          return next;
        });
      }
    };

    const onCancel = () => {
      dragRef.current = null;
      setDragView(null);
    };

    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  }, [dragActive, tapTile]);

  const onTileKeyDown = (e, id, from) => {
    if (locked) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      tapTile(id, from);
    }
  };

  /* ---------------------- Проверка и переход ---------------------- */
  const handleCheck = () => {
    if (locked || resultSentRef.current) return;
    if (slots.some((s) => s === null)) {
      setHint('Барлық бөлшектерді орындарға қойыңыз.');
      return;
    }
    const ok = slots.every((id, i) => id === correctOrder[i]);
    setIsCorrect(ok);
    setIsSubmitted(true);
    resultSentRef.current = true;
    window.parent.postMessage(
      {
        type: 'exercise-result',
        isCorrect: ok,
        userAnswer: slots.map((id) => fracKey(problem.fractions[id])),
        correctAnswer: correctList.map(fracKey),
        questionData: {
          type: problem.type,
          ascending: problem.ascending,
          fractions: problem.fractions,
          level,
          seed,
        },
      },
      '*'
    );
  };

  const handleNext = () => {
    window.parent.postMessage({ type: 'NEXT_QUESTION' }, '*');
  };

  /* ---------------------- Высота iframe ---------------------- */
  useEffect(() => {
    const target = document.getElementById('root') || cardRef.current;
    if (!target) return undefined;
    const reportHeight = () => {
      const height = Math.ceil(target.getBoundingClientRect().height || 0);
      window.parent.postMessage({ type: 'HEIGHT_CHANGE', height }, '*');
    };
    const observer = new ResizeObserver(reportHeight);
    observer.observe(target);
    requestAnimationFrame(reportHeight);
    return () => observer.disconnect();
  }, [level, seed, qDataParam, isSubmitted]);

  /* ---------------------- Рендер ---------------------- */
  const sign = problem.ascending ? '<' : '>';
  const tileClass = (id, from) => {
    const classes = [];
    if (locked) classes.push('locked');
    if (dragView && dragView.moved && dragView.id === id && dragView.from === from) classes.push('ghost');
    if (isSubmitted && from !== 'pool') classes.push(id === correctOrder[from] ? 'ok' : 'bad');
    return classes.join(' ');
  };
  const hasAnswer = slots.some((s) => s !== null);
  const steps = buildExplanation(problem, correctList);

  return (
    <>
      <style>{CSS}</style>
      <div
        ref={cardRef}
        className={`fp-card${isFrozen ? ' fp-frozen' : ''}`}
        style={{
          background: `radial-gradient(circle at ${decor.gx}% ${decor.gy}%, ${THEME.glow} 0%, rgba(140,120,255,0) 60%), linear-gradient(90deg, ${THEME.gradStart}, ${THEME.gradEnd})`,
        }}
      >
        <div className="fp-tag">Бөлшектерді салыстыру</div>

        <p className="fp-question">
          Бөлшектерді{' '}
          {problem.ascending ? (
            <><b>ең кішісінен</b> <b>ең үлкеніне</b></>
          ) : (
            <><b>ең үлкенінен</b> <b>ең кішісіне</b></>
          )}{' '}
          қарай орналастырыңыз.
        </p>
        {!locked && <p className="fp-help">Бөлшекті сүйреп, төмендегі орынға қойыңыз немесе басыңыз.</p>}

        <div className="fp-pool" ref={poolRef}>
          {poolIds.map((id) => (
            <FractionTile
              key={id}
              frac={problem.fractions[id]}
              className={tileClass(id, 'pool')}
              role="button"
              tabIndex={locked ? -1 : 0}
              aria-label={`${problem.fractions[id].num}/${problem.fractions[id].den}`}
              onPointerDown={(e) => onTilePointerDown(e, id, 'pool')}
              onKeyDown={(e) => onTileKeyDown(e, id, 'pool')}
            />
          ))}
        </div>

        <div className="fp-zone">
          {slots.map((id, i) => (
            <React.Fragment key={i}>
              {i > 0 && <span className="fp-sign">{sign}</span>}
              <div
                ref={(el) => (slotRefs.current[i] = el)}
                className={`fp-slot${id !== null ? ' filled' : ''}${dragView && dragView.hover === i ? ' hover' : ''}`}
              >
                {id !== null ? (
                  <FractionTile
                    frac={problem.fractions[id]}
                    className={tileClass(id, i)}
                    role="button"
                    tabIndex={locked ? -1 : 0}
                    aria-label={`${problem.fractions[id].num}/${problem.fractions[id].den}`}
                    onPointerDown={(e) => onTilePointerDown(e, id, i)}
                    onKeyDown={(e) => onTileKeyDown(e, id, i)}
                  />
                ) : (
                  '?'
                )}
              </div>
            </React.Fragment>
          ))}
        </div>

        <div className="fp-actions">
          <button type="button" className="fp-btn" onClick={handleCheck} disabled={locked}>
            Тексеру
          </button>
          {isSubmitted && !isReview && !isFrozen && (
            <button type="button" className="fp-btn" data-studypoint-next onClick={handleNext}>
              Келесі сұрақ
            </button>
          )}
          {hint && <span className="fp-hint">{hint}</span>}
        </div>

        {isSubmitted && (
          <>
            <div className={`fp-verdict ${isCorrect ? 'ok' : 'bad'}`}>
              {isCorrect ? 'Дұрыс! 🎉' : hasAnswer ? 'Қате! ❌' : 'Жауап берілмеген'}
            </div>

            {!isCorrect && (
              <>
                {hasAnswer && (
                  <>
                    <div className="fp-row-label">Сіздің жауабыңыз:</div>
                    <div className="fp-row">
                      {slots.map((id, i) => (
                        <React.Fragment key={i}>
                          {i > 0 && <span className="fp-sign">{sign}</span>}
                          {id !== null ? (
                            <FractionTile frac={problem.fractions[id]} className="locked small bad" />
                          ) : (
                            <div className="fp-slot small">?</div>
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </>
                )}
                <div className="fp-row-label">Дұрыс жауап:</div>
                <div className="fp-row">
                  {correctList.map((f, i) => (
                    <React.Fragment key={fracKey(f)}>
                      {i > 0 && <span className="fp-sign">{sign}</span>}
                      <FractionTile frac={f} className="locked small ok" />
                    </React.Fragment>
                  ))}
                </div>
              </>
            )}

            <div className="fp-expl">
              <h3>Түсіндірме</h3>
              <ol>
                {steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </div>
          </>
        )}

        <div className="fp-footer">
          Деңгей: {level}-деңгей · {LEVEL_NAMES[level]}
        </div>
      </div>

      {dragView && dragView.moved && (
        <FractionTile
          frac={problem.fractions[dragView.id]}
          className="float"
          style={{
            left: dragView.x - dragView.offX,
            top: dragView.y - dragView.offY,
            width: dragView.w,
            height: dragView.h,
          }}
        />
      )}
    </>
  );
}

/* ---------------------- Стили ---------------------- */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Manrope:wght@600;800&family=Nunito:wght@500;800;900&display=swap');

html, body { margin: 0; padding: 0; background: transparent; }
#root { margin: 0; padding: 0; height: auto; }

.fp-card {
  position: relative; width: 100%; max-width: none; height: auto; margin: 0;
  box-sizing: border-box; border-radius: 28px; padding: 28px;
  color: ${THEME.text}; font-family: 'Nunito', sans-serif; box-shadow: none; overflow: hidden;
}
.fp-frozen { pointer-events: none; }

.fp-tag {
  display: inline-block; margin-bottom: 14px; padding: 6px 12px; border-radius: 12px;
  font: 800 13px 'Nunito', sans-serif; letter-spacing: 0.06em; text-transform: uppercase;
  color: ${THEME.categoryAccent};
  background: rgba(255, 255, 255, 0.10); border: 1px solid rgba(159, 211, 255, 0.45);
}
.fp-question { margin: 0 0 6px; font: 500 26px/1.3 'Nunito', sans-serif; }
.fp-question b { font-weight: 900; }
.fp-help { margin: 0 0 16px; font: 600 14px 'Manrope', sans-serif; color: rgba(255, 255, 255, 0.82); }

.fp-pool { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; min-height: 84px; padding: 4px 0; }

.fp-zone {
  display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
  margin-top: 12px; padding: 14px; border-radius: 18px;
  border: 2px dashed rgba(255, 255, 255, 0.35); background: rgba(255, 255, 255, 0.08);
}
.fp-slot {
  width: 68px; height: 84px; box-sizing: border-box; border-radius: 10px;
  border: 2px dashed rgba(255, 255, 255, 0.45);
  display: flex; align-items: center; justify-content: center;
  font: 900 22px 'Nunito', sans-serif; color: rgba(255, 255, 255, 0.5);
  transition: background 0.15s, border-color 0.15s;
}
.fp-slot.filled { border-color: transparent; }
.fp-slot.hover { border-style: solid; border-color: ${THEME.link}; background: rgba(255, 206, 122, 0.22); }
.fp-slot.small { width: 56px; height: 70px; font-size: 18px; }
.fp-sign { font: 900 22px 'Nunito', sans-serif; color: rgba(255, 255, 255, 0.75); }

.fp-tile {
  width: 64px; height: 80px; box-sizing: border-box; border-radius: 10px;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  font: 900 22px/1 'Nunito', sans-serif; color: #FFFFFF;
  background: rgba(255, 255, 255, 0.18); border: 1.5px solid rgba(255, 255, 255, 0.5);
  backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
  cursor: grab; user-select: none; -webkit-user-select: none; touch-action: none;
  transition: transform 0.12s, background 0.12s;
}
.fp-tile:hover { background: rgba(255, 255, 255, 0.26); transform: translateY(-2px); }
.fp-tile:focus-visible { outline: 3px solid ${THEME.link}; outline-offset: 2px; }
.fp-tile .bar { width: 60%; height: 2.5px; margin: 6px 0; border-radius: 2px; background: #FFFFFF; }
.fp-tile.ghost { opacity: 0.3; }
.fp-tile.locked { cursor: default; }
.fp-tile.locked:hover { transform: none; background: rgba(255, 255, 255, 0.18); }
.fp-tile.ok, .fp-tile.ok:hover { border-color: ${THEME.success}; background: rgba(52, 168, 83, 0.38); }
.fp-tile.bad, .fp-tile.bad:hover { border-color: ${THEME.error}; background: rgba(217, 48, 37, 0.38); }
.fp-tile.small { width: 56px; height: 70px; font-size: 19px; }
.fp-tile.float {
  position: fixed; z-index: 1000; pointer-events: none; cursor: grabbing;
  transform: scale(1.08) rotate(2deg);
  background: rgba(255, 255, 255, 0.32); box-shadow: 0 10px 24px rgba(0, 0, 0, 0.25);
  transition: none;
}

.fp-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: 20px; }
.fp-btn {
  width: 153px; height: 48px; border: none; border-radius: 14px;
  background: ${THEME.button}; color: #FFFFFF; font: 500 17px 'Nunito', sans-serif;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25); cursor: pointer;
  transition: transform 0.1s, filter 0.15s;
}
.fp-btn:hover:not(:disabled) { filter: brightness(1.3); }
.fp-btn:active:not(:disabled) { transform: translateY(1px) scale(0.98); }
.fp-btn:focus-visible { outline: 3px solid ${THEME.link}; outline-offset: 2px; }
.fp-btn:disabled { cursor: default; }
.fp-hint { font: 800 14px 'Manrope', sans-serif; color: ${THEME.link}; }

.fp-verdict { margin-top: 20px; padding: 12px 16px; border-radius: 14px; font: 800 19px 'Nunito', sans-serif; }
.fp-verdict.ok { background: ${THEME.success}; }
.fp-verdict.bad { background: ${THEME.error}; }
.fp-row-label { margin: 14px 0 8px; font: 800 14px 'Manrope', sans-serif; color: rgba(255, 255, 255, 0.88); }
.fp-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }

.fp-expl {
  margin-top: 16px; padding: 16px 18px; border-radius: 18px;
  background: rgba(255, 255, 255, 0.10); border: 1px solid rgba(255, 255, 255, 0.25);
}
.fp-expl h3 { margin: 0 0 10px; font: 800 19px 'Nunito', sans-serif; }
.fp-expl ol { margin: 0; padding-left: 22px; font: 500 16px/1.7 'Nunito', sans-serif; }
.ifrac {
  display: inline-flex; flex-direction: column; align-items: center; vertical-align: middle;
  margin: 0 2px; font-weight: 900; font-size: 14px; line-height: 1.05;
}
.ifrac .b { width: 100%; min-width: 14px; height: 1.5px; margin: 1px 0; background: currentColor; }
.ifrac-sign { margin: 0 5px; font-weight: 900; }

.fp-footer { margin-top: 18px; font: 600 12.5px 'Manrope', sans-serif; color: ${THEME.footerTint}; }

@media (max-width: 480px) {
  .fp-card { padding: 20px; }
  .fp-question { font-size: 22px; }
  .fp-tile { width: 56px; height: 72px; font-size: 20px; }
  .fp-slot { width: 60px; height: 76px; }
  .fp-zone { gap: 6px; padding: 10px; }
}
`;
