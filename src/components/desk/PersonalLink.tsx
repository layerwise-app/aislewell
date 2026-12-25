import { useMemo, useState } from 'react';
import { encode } from 'uqr';
import { personalUrl } from '~/lib/site';
import { nameKey } from '~/lib/names';
import type { HouseholdRecord } from '~/lib/types';
import { download, Panel } from './desk';

export function CopyLink({ household, short = false }: { household: HouseholdRecord; short?: boolean }) {
  const [state, setState] = useState<'' | 'copied' | 'failed'>('');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(personalUrl(household.token));
      setState('copied');
      setTimeout(() => setState(''), 2500);
    } catch {
      setState('failed');
    }
  };
  if (state === 'failed')
    return (
      <input
        className='input'
        readOnly
        value={personalUrl(household.token)}
        aria-label={`Personal link for ${household.name}`}
        onFocus={(e) => e.target.select()}
        autoFocus
      />
    );
  return (
    <button
      type='button'
      className='link'
      onClick={copy}
      aria-label={state ? undefined : `Copy the personal link for ${household.name}`}
    >
      <span aria-live='polite'>{state === 'copied' ? 'Copied' : short ? 'Copy link' : 'Copy personal link'}</span>
    </button>
  );
}

/** One path for the whole code, with the quiet border scanners need. */
function qrPath(text: string) {
  const { data, size } = encode(text, { ecc: 'M', border: 4 });
  let d = '';
  data.forEach((row, y) =>
    row.forEach((on, x) => {
      if (on) d += `M${x} ${y}h1v1h-1z`;
    })
  );
  return { d, size };
}

export function QrPanel({ household, onClose }: { household: HouseholdRecord; onClose: () => void }) {
  const url = personalUrl(household.token);
  const { d, size } = useMemo(() => qrPath(url), [url]);
  const file = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="1200" height="1200" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${size}v${size}H0z"/><path d="${d}"/></svg>`;
  return (
    <Panel title={household.name} onClose={onClose}>
      <div className='qr'>
        <svg
          viewBox={`0 0 ${size} ${size}`}
          shapeRendering='crispEdges'
          role='img'
          aria-label={`QR code that opens the invitation for ${household.name}`}
        >
          <path fill='#fff' d={`M0 0h${size}v${size}H0z`} />
          <path d={d} />
        </svg>
        <div>
          <p>
            Print this on their invitation. It opens their envelope and their reply card, so keep each code with its own
            household.
          </p>
          <p className='qr-url'>{url}</p>
          <button
            type='button'
            className='btn btn-small mt-5'
            onClick={() =>
              download(`qr-${nameKey(household.name).replace(/[^a-z0-9]+/g, '-')}.svg`, file, 'image/svg+xml')
            }
          >
            Download for printing
          </button>
        </div>
      </div>
    </Panel>
  );
}
