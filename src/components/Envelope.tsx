import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { wedding } from '~/config/wedding';
import lining from '~/illustrations/lining.svg?raw';
import postage from '~/illustrations/postage.svg?raw';
import postmark from '~/illustrations/postmark.svg?raw';
import { weekday } from '~/lib/time';
import { Drawing } from './Drawing';

const DURATION = 1650;
const RISE = 560;
const cookie = 'aw_opened';

/** Remembers this envelope for a year. The value is a short hash, not the link. */
function remember(envelope: string) {
  const seen = document.cookie.match(/(?:^|; )aw_opened=([^;]*)/)?.[1]?.split('.') ?? [];
  const list = [envelope, ...seen.filter((s) => s && s !== envelope)].slice(0, 12).join('.');
  document.cookie = `${cookie}=${list}; path=/; max-age=31536000; samesite=lax${location.protocol === 'https:' ? '; secure' : ''}`;
}

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * Covers the page until it is opened. `card` is a copy of the hero's card: the
 * envelope lifts it out and lands it exactly on the real one, found by
 * `target`, then removes itself.
 */
export function Envelope({
  household,
  envelope,
  card,
  target
}: {
  household: string;
  envelope: string;
  card: ReactNode;
  target: string;
}) {
  const [state, setState] = useState<'closed' | 'opening' | 'gone'>('closed');
  const root = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ width: number; scale: number } | null>(null);

  // The copy is laid out at the real card's width and scaled to fit inside.
  useIsoLayoutEffect(() => {
    const measure = () => {
      const hero = document.querySelector<HTMLElement>(target);
      const body = root.current?.querySelector<HTMLElement>('.env-body');
      if (hero && body) setSize({ width: hero.offsetWidth, scale: (body.offsetWidth * 0.9) / hero.offsetWidth });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [target]);

  useEffect(() => {
    if (state === 'gone') return;
    const page = document.getElementById('invitation-page');
    page?.setAttribute('inert', '');
    document.documentElement.classList.add('env-lock');
    window.scrollTo(0, 0);
    // The hero stays blank while its copy is on the way to cover it.
    document.documentElement.classList.toggle('env-landing', state === 'opening');
    if (state === 'closed') root.current?.focus({ preventScroll: true });
    return () => {
      page?.removeAttribute('inert');
      document.documentElement.classList.remove('env-lock', 'env-landing');
    };
  }, [state]);

  const finish = () => {
    remember(envelope);
    setState('gone');
    requestAnimationFrame(() => document.querySelector<HTMLElement>(target)?.focus({ preventScroll: true }));
  };

  const open = () => {
    if (state !== 'closed') return;
    const el = root.current!;
    const hero = document.querySelector<HTMLElement>(target);
    if (!hero || !size || matchMedia('(prefers-reduced-motion: reduce)').matches) return finish();
    remember(envelope);
    setState('opening');

    const q = <T extends Element>(s: string) => el.querySelector<T>(s)!;
    const s = size.scale;
    const body = q<HTMLElement>('.env-body');
    const copy = q<HTMLElement>('.env-card');
    const group = body.getBoundingClientRect();
    const left = group.left + (group.width - size.width * s) / 2;
    const top = group.top + copy.offsetTop;
    const end = hero.getBoundingClientRect();
    // The envelope falls out of view while the card holds its place. The card
    // rides inside the envelope, so its own move is the difference of the two.
    const fall = window.innerHeight - group.top + 80;
    const [dx, dy] = [end.left - left, end.top - top];
    const lift = Math.min(copy.offsetHeight * s * 0.4, top - 12);
    const ease = 'cubic-bezier(0.45, 0.02, 0.2, 1)';
    const run = (sel: string, frames: Keyframe[], delay: number, duration: number, easing = ease) =>
      q(sel).animate(frames, { delay, duration, easing, fill: 'both' });

    // Turn it over, lift the flap, then draw the card out.
    run('.env-hint', [{ opacity: 1 }, { opacity: 0 }], 0, 150);
    run(
      '.env-face',
      [{ transform: 'scaleX(1)' }, { transform: 'scaleX(0) skewY(-3deg)' }],
      0,
      150,
      'cubic-bezier(0.5, 0, 1, 0.6)'
    );
    run(
      '.env-body',
      [{ transform: 'scaleX(0) skewY(3deg)' }, { transform: 'scaleX(1)' }],
      150,
      170,
      'cubic-bezier(0, 0.5, 0.4, 1)'
    );
    run(
      '.env-flap',
      [{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(180deg)' }],
      320,
      320,
      'cubic-bezier(0.4, 0, 0.5, 1)'
    );
    // The pear branch overhangs the card, so the card stays out of sight until the flap lifts.
    run('.env-card', [{ opacity: 0 }, { opacity: 1 }], 400, 1);
    // Halfway round, the flap is behind the card.
    q('.env-flap').animate([{ zIndex: 5 }, { zIndex: 1 }], { duration: 1, delay: 480, fill: 'both' });
    const last = run(
      '.env-card',
      [
        { transform: `translate(0, 0) scale(${s})`, easing: 'cubic-bezier(0.3, 0, 0.5, 0.7)' },
        { transform: `translate(0, ${-lift}px) scale(${s})`, offset: 0.36, easing: 'cubic-bezier(0.3, 0.3, 0.2, 1)' },
        { transform: `translate(${dx}px, ${dy - fall}px) scale(1)` }
      ],
      RISE,
      DURATION - RISE,
      'linear'
    );
    run(
      '.env-group',
      [
        { transform: 'translate(0, 0)', easing: 'cubic-bezier(0.3, 0, 0.5, 0.7)' },
        { transform: 'translate(0, 0)', offset: 0.36, easing: 'cubic-bezier(0.3, 0.3, 0.2, 1)' },
        { transform: `translate(0, ${fall}px)` }
      ],
      RISE,
      DURATION - RISE,
      'linear'
    );
    run('.env-ground', [{ opacity: 1 }, { opacity: 0 }], DURATION - 520, 480);
    last.finished.then(finish, finish);
  };

  if (state === 'gone') return null;
  return (
    <div
      ref={root}
      tabIndex={-1}
      className='env'
      data-state={state}
      role='dialog'
      aria-modal='true'
      aria-label={`An envelope for ${household}`}
      onKeyDown={(e) => {
        if (e.key === 'Escape') finish();
        else if (e.target === root.current && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          open();
        }
      }}
    >
      <noscript>
        <style>{'.env{display:none!important}'}</style>
      </noscript>
      <div className='env-ground' />
      <button type='button' className='env-skip link' onClick={finish}>
        Skip to the invitation
      </button>
      <div className='env-stage'>
        <div className='env-group'>
          <button
            type='button'
            className='env-button'
            onClick={open}
            aria-label={`Open the envelope addressed to ${household}`}
          />
          <div className='env-body'>
            <div className='env-back'>
              <div className='env-lining' style={{ backgroundImage: tile }} />
            </div>
            <div className='env-slot'>
              <div
                className='env-card'
                aria-hidden='true'
                inert
                style={
                  size
                    ? {
                        width: size.width,
                        transform: `scale(${size.scale})`,
                        left: `calc(50% - ${(size.width * size.scale) / 2}px)`
                      }
                    : { visibility: 'hidden' }
                }
              >
                {card}
              </div>
            </div>
            <div className='env-front' />
            <div className='env-flap'>
              <div className='env-flap-out' />
              <div className='env-flap-in' style={{ backgroundImage: tile }} />
            </div>
          </div>
          <div className='env-face'>
            <p className='env-address'>
              <em>{household}</em>
              <span>
                {wedding.place.name}, by the {weekday(wedding.date)} boat
              </span>
            </p>
            <Drawing svg={postage} className='env-postage' />
            <Drawing svg={postmark} className='env-postmark' />
          </div>
        </div>
        <p className='env-hint'>Tap to open</p>
      </div>
    </div>
  );
}

// The lining is a repeating drawing. As a background it can't read the page's
// colours, so they are filled in here.
const tile = `url("data:image/svg+xml,${encodeURIComponent(
  lining
    .trim()
    .replace(
      /var\(--(\w+)\)/g,
      (_, name: string) => wedding.theme.colors[name as keyof typeof wedding.theme.colors] ?? name
    )
)}")`;
