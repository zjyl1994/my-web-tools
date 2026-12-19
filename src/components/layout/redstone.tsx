import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import './redstone.css';

const reducedMotion = '(prefers-reduced-motion: reduce)';

export function RedstoneBackground() {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const surface = layer.current!;
    const motion = window.matchMedia(reducedMotion);
    const spacing = parseFloat(getComputedStyle(surface).getPropertyValue('--dot-spacing'));
    const trailLimit = 96;
    let active: { x: number; y: number; dot: HTMLElement } | null = null;
    let lastSpark = 0;

    let sparkTimer: number | undefined;

    function scheduleSpark() {
      sparkTimer = window.setTimeout(() => {
        if (!active || motion.matches) return;
        active.dot.classList.add('has-spark');
        lastSpark = performance.now();
        scheduleSpark();
      }, 5000 + Math.random() * 5000);
    }

    function release() {
      if (!active) return;
      window.clearTimeout(sparkTimer);
      active.dot.classList.add('is-fading');
      active = null;
    }

    function backgroundPoint(event: MouseEvent) {
      if (!(event.target instanceof Element) || !event.target.matches(
        'body, #root, .app-layout, .app-shell-content, .page-shell, .page-workspace, .page-heading, .page-heading__title-row, .directory, .directory-heading, .directory-group, .directory-grid, .directory-list, .favorites, .favorites-inline'
      )) return null;

      const snap = (value: number) => (Math.floor(value / spacing) + 0.5) * spacing;
      return { x: snap(event.pageX), y: snap(event.pageY) };
    }

    function ripple(event: MouseEvent) {
      if (motion.matches || !event.detail || event.button !== 0) return;
      const point = backgroundPoint(event);
      if (!point) return;

      // Each diamond is one element with shadows at equal grid distances.
      for (let radius = 1; radius <= 3; radius++) {
        const shadows = [];
        for (let dx = -radius; dx <= radius; dx++) {
          const dy = radius - Math.abs(dx);
          shadows.push(`${dx * spacing}px ${dy * spacing}px`);
          if (dy) shadows.push(`${dx * spacing}px ${-dy * spacing}px`);
        }
        const ring = document.createElement('span');
        ring.className = 'redstone-ring';
        ring.style.left = `${point.x}px`;
        ring.style.top = `${point.y}px`;
        ring.style.boxShadow = shadows.join(', ');
        ring.style.animationDelay = `${(radius - 1) * 85}ms`;
        ring.onanimationend = () => ring.remove();
        surface.append(ring);
      }
    }

    function addDot(x: number, y: number) {
      const dot = document.createElement('i');
      dot.style.left = `${x}px`;
      dot.style.top = `${y}px`;
      dot.onanimationend = (e) => {
        if (e.animationName === 'stone-spark') dot.classList.remove('has-spark');
        if (e.animationName === 'dot-fade') dot.remove();
      };
      if (surface.childElementCount >= trailLimit) surface.querySelector('i.is-fading')?.remove();
      surface.append(dot);
      return dot;
    }

    function move(event: PointerEvent) {
      if (event.pointerType !== 'mouse' || motion.matches) return;
      const point = backgroundPoint(event);
      if (event.buttons || !point) return release();
      const { x, y } = point;
      const previous = active;
      if (previous?.x === x && previous.y === y) return;
      release();

      // Fill skipped cells along the longer axis, staying on the dot grid.
      if (previous) {
        const dx = (x - previous.x) / spacing;
        const dy = (y - previous.y) / spacing;
        const steps = Math.max(Math.abs(dx), Math.abs(dy));
        for (let i = Math.max(1, steps - trailLimit + 1); i < steps; i++) {
          const px = previous.x + Math.round(dx * i / steps) * spacing;
          const py = previous.y + Math.round(dy * i / steps) * spacing;
          addDot(px, py).classList.add('is-fading');
        }
      }

      const dot = addDot(x, y);
      if (event.timeStamp - lastSpark > 450 && Math.random() < .25) {
        dot.className = 'has-spark';
        lastSpark = event.timeStamp;
      }
      active = { x, y, dot };
      scheduleSpark();
    }

    const clear = () => {
      release();
      surface.replaceChildren();
    };
    document.addEventListener('click', ripple);
    document.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerleave', release);
    window.addEventListener('blur', release);
    window.addEventListener('scroll', release, { passive: true });
    motion.addEventListener('change', clear);
    return () => {
      document.removeEventListener('click', ripple);
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerleave', release);
      window.removeEventListener('blur', release);
      window.removeEventListener('scroll', release);
      motion.removeEventListener('change', clear);
      clear();
    };
  }, []);

  return <div ref={layer} className="redstone-background" aria-hidden="true" />;
}

export function RedstoneLogo() {
  const pulse = useRef<HTMLSpanElement>(null);
  function activate() {
    if (window.matchMedia(reducedMotion).matches) return;
    pulse.current?.animate([
      { transform: 'scale(.55)', opacity: .9 },
      { transform: 'scale(1.8)', opacity: 0 },
    ], { duration: 420, easing: 'ease-out' });
  }

  return (
    <Link className="app-brand" to="/" onClick={activate}>
      <span className="brand-stone">
        <img src={__SITE__.icon} width="34" height="34" alt="" />
        <span ref={pulse} className="brand-pulse" aria-hidden="true" />
      </span>
      <span className="brand-title" title={__SITE__.name}>{__SITE__.name}</span>
    </Link>
  );
}
