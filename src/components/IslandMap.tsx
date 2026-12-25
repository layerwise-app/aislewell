import { type Place, places } from '~/content/places';
import island from '~/illustrations/island.svg?raw';
import { Drawing } from './Drawing';

const kinds: Record<Place['kind'], string> = { arrive: 'Arriving', wedding: 'The wedding', stay: 'Places to stay' };

// Through the points, but as a path somebody walked rather than a ruler line.
function walkingPath(points: [number, number][]) {
  return points
    .map(([x, y], i) => {
      if (!i) return `M${x} ${y}`;
      const [px, py] = points[i - 1]!;
      const bend = i % 2 ? 10 : -10;
      return `Q${(px + x) / 2 + bend} ${(py + y) / 2 + bend} ${x} ${y}`;
    })
    .join('');
}

/** Choosing a place on the map or in the list marks both. */
export function IslandMap({ selected, onSelect }: { selected: string; onSelect: (id: string) => void }) {
  const place = places.find((p) => p.id === selected) ?? places[0]!;
  const numbered = places.map((p, i) => ({ ...p, n: i + 1 }));
  return (
    <div className='map'>
      <div className='map-sheet'>
        <div className='map-paper'>
          <Drawing svg={island} />
          <svg viewBox='0 0 1000 760' className='map-route' aria-hidden='true' focusable='false'>
            {/* The ferry's own line, coming in from the west. */}
            <path d='M0 372C90 352 160 452 250 420' className='map-crossing' />
            {place.route.length ? (
              <path key={place.id} d={walkingPath(place.route)} pathLength={1} className='map-walk' />
            ) : null}
          </svg>
          {numbered.map((p) => (
            <button
              key={p.id}
              type='button'
              className={`map-pin is-${p.kind}`}
              style={{ left: `${p.at[0] / 10}%`, top: `${p.at[1] / 7.6}%` }}
              aria-pressed={p.id === place.id}
              aria-label={`${p.name}, on the map`}
              onClick={() => onSelect(p.id)}
            >
              <span>{p.n}</span>
            </button>
          ))}
        </div>
      </div>
      <div className='map-side'>
        <div className='map-detail' aria-live='polite'>
          <p className='h3'>{place.name}</p>
          <p className='map-walktime'>
            {place.walk ? `${place.walk} minutes on foot from the landing` : 'Where the ferry comes in'}
          </p>
          <p className='mt-2'>{place.directions}</p>
        </div>
        {(Object.keys(kinds) as Place['kind'][]).map((kind) => (
          <div key={kind} className='map-group'>
            <h3>{kinds[kind]}</h3>
            <ul>
              {numbered
                .filter((p) => p.kind === kind)
                .map((p) => (
                  <li key={p.id}>
                    <button type='button' aria-pressed={p.id === place.id} onClick={() => onSelect(p.id)}>
                      <span className='map-number'>{p.n}</span>
                      <span>{p.name}</span>
                      <span className='map-min'>{p.walk ? `${p.walk} min` : ''}</span>
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
