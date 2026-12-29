import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowLeft, Pause, Play, Rotate3D } from 'lucide-react';
import { DEFAULT_HERO_3D } from '../../../../../backend/src/constants/hero3dDefaults.js';
import { clamp, drawStage, makeStage, selectSlot } from './orbit';
import './showroom.css';

const Studio = lazy(() => import('./LeatherModels3D'));
const number = (n) => String(n).padStart(2, '0');
const safeLink = (url) => (/^\/(?![\/\\])|^https:\/\//i.test(url || '') ? url : '/shop');

function Piece({ slot, index, selected, choose, stage, onInteract }) {
  const { item } = slot;
  const photo = item.imageUrl;
  const [failed, setFailed] = useState(false);
  const [mode, setMode] = useState('still');
  const drag = useRef(null);
  useLayoutEffect(() => {
    slot.sync = () => {
      setMode(slot.object ? 'model' : 'still');
      stage.draw?.();
    };
    slot.sync();
    return () => {
      slot.sync = null;
    };
  }, [slot, stage]);
  const release = (e) => {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    onInteract(false);
  };
  return (
    <>
      <button
        type="button"
        className="atelier-piece"
        ref={(el) => {
          slot.hit = el;
        }}
        aria-pressed={selected}
        aria-label={
          selected && mode === 'model' ? 'Rotate ' + item.categoryName : 'View ' + item.categoryName
        }
        onClick={() => {
          if (!selected) choose(index);
        }}
        onKeyDown={(e) => {
          if (!selected || mode !== 'model' || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
          e.preventDefault();
          slot.dragX += e.key === 'ArrowLeft' ? -0.32 : 0.32;
          stage.draw?.();
        }}
        onPointerDown={(e) => {
          if (!selected || !slot.object || !e.isPrimary || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          onInteract(true);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (d?.id !== e.pointerId) return;
          slot.dragX += (e.clientX - d.x) * 0.016;
          slot.dragY = clamp(slot.dragY + (e.clientY - d.y) * 0.009, -0.75, 0.75);
          d.x = e.clientX;
          d.y = e.clientY;
          stage.draw?.();
        }}
        onLostPointerCapture={release}
        onPointerUp={release}
        onPointerCancel={release}
      >
        {mode === 'still' && (
          <img
            draggable="false"
            alt=""
            fetchPriority={selected ? 'high' : 'low'}
            src={
              !failed && photo
                ? photo
                : '/showroom/' +
                  (item.shapePreset || 'handbag') +
                  (selected ? '.png' : '-small.png')
            }
            onError={() => setFailed(true)}
          />
        )}
      </button>
      {selected && (
        <span className="atelier-mode">
          {mode === 'model' ? (
            <>
              <Rotate3D size={15} /> Drag to rotate
            </>
          ) : (
            'Studio image'
          )}
        </span>
      )}
    </>
  );
}

function Showroom({ items, config }) {
  const reduced = !!useReducedMotion();
  const area = useRef(null),
    rail = useRef(null);
  const stage = useMemo(() => makeStage(items), [items]);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [visible, setVisible] = useState(true);
  const [webgl, setWebgl] = useState(
    () => typeof window !== 'undefined' && !!window.WebGL2RenderingContext
  );
  const lost = useCallback(() => setWebgl(false), []);
  const index = active % items.length;
  const item = items[index];
  const choose = useCallback(
    (next) => {
      if (selectSlot(stage, (next + items.length) % items.length)) {
        setActive(stage.active);
        stage.draw?.();
      }
    },
    [items, stage]
  );
  useEffect(() => {
    const element = area.current;
    let near = true;
    const update = () => setVisible(near && !document.hidden);
    const observer =
      typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(([entry]) => {
            near = entry.isIntersecting;
            update();
          })
        : null;
    observer?.observe(element);
    document.addEventListener('visibilitychange', update);
    update();
    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  useLayoutEffect(() => {
    const el = area.current;
    const options = {
      reduced,
      playing: visible && !dragging && !paused && !reduced,
      speed: clamp(Number(config.rotationSpeed ?? 0.35), 0, 2),
      interval: clamp(Number(config.transitionDurationMs || 5000), 2500, 15000) / 1000,
      duration: clamp(Number(config.swapDurationMs || 1250), 300, 2200) / 1000,
    };
    let w = el.clientWidth,
      h = el.clientHeight,
      raf = 0,
      last = performance.now();
    const paint = (dt) => drawStage(stage, w, h, dt, options);
    function tick(now) {
      raf = 0;
      const dt = Math.max(0, (now - last) / 1000);
      last = now;
      paint(dt);
      if (options.playing && items.length > 1 && stage.elapsed >= options.interval)
        choose(stage.active + 1);
      if (visible && (options.playing || stage.progress < 1) && !raf)
        raf = requestAnimationFrame(tick);
    }
    const refresh = () => {
      paint(0);
      if (visible && !raf && (options.playing || stage.progress < 1)) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    stage.draw = refresh;
    const resize = new ResizeObserver(() => {
      w = el.clientWidth;
      h = el.clientHeight;
      refresh();
    });
    resize.observe(el);
    refresh();
    return () => {
      resize.disconnect();
      cancelAnimationFrame(raf);
      stage.draw = null;
    };
  }, [config, visible, stage, paused, dragging, reduced, choose, items.length]);
  useEffect(() => {
    const row = rail.current,
      btn = row?.children[index];
    if (btn)
      row.scrollTo({
        left: btn.offsetLeft - (row.clientWidth - btn.clientWidth) / 2,
        behavior: reduced ? 'instant' : 'smooth',
      });
  }, [index, reduced]);
  const title = item.headline || item.categoryName;
  const link = safeLink(item.ctaLink);
  const CTA = link.startsWith('/') ? Link : 'a';
  const linkProps = CTA === Link ? { to: link } : { href: link };
  const words = title.trim().split(/\s+/);
  const accent = words.pop();
  return (
    <section
      aria-label="Tummala leather collections"
      className="atelier"
      onPointerMove={(e) => {
        if (reduced || dragging || e.pointerType !== 'mouse') return;
        const r = e.currentTarget.getBoundingClientRect();
        stage.mx = (2 * (e.clientX - r.left)) / r.width - 1;
        stage.my = (2 * (e.clientY - r.top)) / r.height - 1;
      }}
      onPointerLeave={() => {
        stage.mx = 0;
        stage.my = 0;
      }}
    >
      <div className="atelier-top">
        <div className="atelier-counter">
          <b>{number(index + 1)}</b>
          <span>
            <i
              ref={(el) => {
                stage.meter = el;
              }}
            />
          </span>
          {number(items.length)}
        </div>
        <span className="atelier-label">
          Tummala <em>·</em> Atelier
        </span>
        {!reduced && (
          <button
            type="button"
            className="atelier-toggle"
            aria-label={paused ? 'Play animation' : 'Pause animation'}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play size={15} /> : <Pause size={15} />}
          </button>
        )}
      </div>
      <div ref={area} className="atelier-stage">
        <div className="atelier-path" aria-hidden="true" />
        <div
          className="atelier-shadow"
          ref={(el) => {
            stage.shadow = el;
          }}
        />
        {webgl && items.some((i) => i.modelUrl || !i.imageUrl) && (
          <div className="atelier-world" aria-hidden="true">
            <Suspense fallback={null}>
              <Studio slots={stage.slots} stage={stage} onLost={lost} />
            </Suspense>
          </div>
        )}
        {stage.slots.map((slot, i) => (
          <Piece
            key={slot.item.categorySlug + '-' + i}
            slot={slot}
            index={i}
            selected={i === index}
            stage={stage}
            choose={choose}
            onInteract={setDragging}
          />
        ))}
      </div>
      <div className="atelier-caption" aria-live={paused || reduced ? 'polite' : 'off'}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={index}
            initial={{ opacity: 0, y: reduced ? 0 : 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduced ? 0 : -8 }}
            transition={{ duration: reduced ? 0 : 0.25 }}
          >
            <p className="atelier-kicker">{item.categoryName}</p>
            <h1>
              {words.join(' ')} <em>{accent}</em>
            </h1>
            <p className="atelier-detail">{item.tagline}</p>
            <CTA {...linkProps} className="atelier-cta">
              {item.ctaLabel || 'Shop Collection'}
              <ArrowRight size={17} />
            </CTA>
          </motion.div>
        </AnimatePresence>
      </div>
      {items.length > 1 && (
        <nav className="atelier-select" aria-label="Featured collections">
          <button type="button" aria-label="Previous collection" onClick={() => choose(index - 1)}>
            <ArrowLeft size={20} />
          </button>
          <div className="atelier-rail" ref={rail}>
            {items.map((entry, i) => (
              <button key={i} type="button" aria-pressed={i === index} onClick={() => choose(i)}>
                {entry.categoryName.replace(/^Leather /i, '')}
              </button>
            ))}
          </div>
          <button type="button" aria-label="Next collection" onClick={() => choose(index + 1)}>
            <ArrowRight size={20} />
          </button>
        </nav>
      )}
    </section>
  );
}

export default function AntigravityHero3D({ hero3d }) {
  const config = hero3d ?? DEFAULT_HERO_3D;
  const items = useMemo(
    () =>
      (config.items || [])
        .filter((item) => item.isActive !== false)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [config]
  );
  if (config.enabled === false || !items.length) return null;
  return <Showroom key={JSON.stringify(config)} items={items} config={config} />;
}
