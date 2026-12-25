import { type ReactNode, useEffect, useRef } from 'react';
import type { EventConfig } from '~/config/wedding';
import ferry from '~/illustrations/ferry.svg?raw';
import far from '~/illustrations/hill-far.svg?raw';
import near from '~/illustrations/hill-near.svg?raw';
import waves from '~/illustrations/waves.svg?raw';
import { Drawing } from './Drawing';

type Kind = EventConfig['sky'];
const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const ease = (t: number) => t * t * (3 - 2 * t);

// Each sky is flat bands of colour with cut edges, like paper laid in order.
const cuts = [
  'M0 0H1600V210C1300 236 1120 178 860 214S330 246 0 196Z',
  'M0 0H1600V372C1380 350 1180 404 900 380S300 350 0 392Z',
  'M0 0H1600V520C1240 546 1060 492 760 522S260 548 0 508Z',
  'M0 0H1600V900H0Z'
];

function Layer({ kind }: { kind: Kind }) {
  return (
    <div className={`sky-layer sky-${kind}`} data-sky={kind}>
      <svg viewBox='0 0 1600 900' preserveAspectRatio='none' aria-hidden='true' focusable='false'>
        {[3, 2, 1, 0].map((i) => (
          <path key={i} d={cuts[i]} className={`sky-band-${i}`} />
        ))}
      </svg>
      <span className='sky-sun' />
      <Drawing svg={far} className='sky-far' />
      <span className='sky-sea' />
      <Drawing svg={near} className='sky-near' />
      <Drawing svg={waves} className='sky-waves' />
    </div>
  );
}

/**
 * The sky behind the weekend. It stays put while the programmes scroll over
 * it, and changes as one gives way to the next. Text never sits on the sky:
 * the programmes are opaque paper.
 */
export function Sky({ kinds, children }: { kinds: Kind[]; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    const layers = [...el.querySelectorAll<HTMLElement>('.sky-layer')];
    const boat = el.querySelector<HTMLElement>('.sky-ferry')!;
    const programs = [...el.querySelectorAll<HTMLElement>('[data-program]')];
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let centers: number[] = [];
    let range = [0, 1];
    let frame = 0;

    const draw = () => {
      frame = 0;
      const y = window.scrollY + window.innerHeight / 2;
      // Which programme we are on: 1.5 is halfway from the second to the third.
      let at = 0;
      for (let i = 1; i < centers.length; i++)
        at += clamp((y - centers[i - 1]!) / (centers[i]! - centers[i - 1]! || 1));
      layers.forEach((layer, i) => {
        const shown = i === 0 ? 1 : still.matches ? Number(at > i - 0.5) : ease(clamp((at - (i - 0.68)) / 0.36));
        layer.style.opacity = String(shown);
        layer.style.visibility = shown ? 'visible' : 'hidden';
        layer.style.setProperty('--along', clamp(at - i + 0.5, 0, 1).toFixed(3));
      });
      const p = clamp((y - range[0]!) / (range[1]! - range[0]!));
      boat.style.setProperty(
        '--cross',
        still.matches ? String(Math.round(at) / Math.max(1, centers.length - 1)) : p.toFixed(4)
      );
    };
    const ask = () => {
      frame ||= requestAnimationFrame(draw);
    };
    const measure = () => {
      const top = window.scrollY;
      centers = programs.map((s) => {
        const box = s.getBoundingClientRect();
        return box.top + top + box.height / 2;
      });
      const box = el.getBoundingClientRect();
      range = [box.top + top + window.innerHeight * 0.2, box.bottom + top - window.innerHeight * 0.4];
      ask();
    };
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    measure();
    window.addEventListener('scroll', ask, { passive: true });
    return () => {
      watch.disconnect();
      window.removeEventListener('scroll', ask);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className='sky' ref={root}>
      <div className='sky-stage' aria-hidden='true'>
        {kinds.map((kind, i) => (
          <Layer key={i} kind={kind} />
        ))}
        <div className='sky-ferry'>
          <Drawing svg={ferry.replace('role="img" aria-label', 'data-label')} />
        </div>
      </div>
      <div className='sky-content'>{children}</div>
    </div>
  );
}
