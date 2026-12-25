import { useMemo, useState } from 'react';
import { ownerSides, wedding } from '~/lib/couple';
import { importColumns, readGuestList, toCsv } from '~/lib/csv';
import { events } from '~/lib/events';
import { demoNote, downloadCsv, Panel, useDesk } from './desk';

const example = () =>
  toCsv([
    importColumns,
    ['The Marlowe family', 'June', 'Marlowe', 'june@example.com', ownerSides.first, 'no', 'all', '1'],
    ['The Marlowe family', 'Wren', 'Marlowe', '', ownerSides.first, 'yes', 'all', ''],
    [
      'Tobias Finch',
      'Tobias',
      'Finch',
      '',
      ownerSides.second,
      'no',
      events
        .slice(1)
        .map((e) => e.short)
        .join('; '),
      ''
    ]
  ]);

export function ImportPanel({ onClose }: { onClose: () => void }) {
  const { book, actions } = useDesk();
  const [file, setFile] = useState<{ name: string; text: string } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState('');

  const preview = useMemo(
    () =>
      file
        ? readGuestList(file.text, {
            households: book.households.map((h) => h.name),
            guests: book.households.reduce((n, h) => n + h.guests.length, 0)
          })
        : null,
    [file, book]
  );
  const bad = preview?.rows.filter((r) => r.problems.length).length ?? 0;
  const ready = preview?.households.length ?? 0;

  const choose = async (chosen: File | undefined) => {
    setError('');
    setDone('');
    if (!chosen) return;
    if (/\.(xlsx?|numbers)$/i.test(chosen.name))
      return setError('That’s a spreadsheet file. Save it as CSV first, then choose it here.');
    if (chosen.size > 400_000) return setError('That file is too large. Split it and import it in parts.');
    setFile({ name: chosen.name, text: await chosen.text() });
  };
  const run = async () => {
    if (!actions) return setError(demoNote);
    setBusy(true);
    setError('');
    try {
      const result = await actions.importList(file!.text);
      if (result.error) return setError(result.error);
      await actions.refresh();
      setDone(
        `Added ${result.guests} guests in ${result.households} ${result.households === 1 ? 'household' : 'households'}.`
      );
      setFile(null);
    } catch {
      setError('The import didn’t go through, and nothing was added. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title='Import a guest list' onClose={onClose}>
      {done ? (
        <div role='status'>
          <p className='lead'>{done}</p>
          <button type='button' className='btn btn-small mt-6' onClick={onClose}>
            See your guests
          </button>
        </div>
      ) : (
        <>
          <p>
            One row for each guest. Rows with the same household share one invitation. The file needs the columns
            Household, First name and Last name; {importColumns.slice(3).join(', ')} are optional.{' '}
            <button type='button' className='link' onClick={() => downloadCsv('guest-list-example.csv', example())}>
              Download an example
            </button>
          </p>
          <label className='file mt-6'>
            <input type='file' accept='.csv,text/csv,text/plain' onChange={(e) => choose(e.target.files?.[0])} />
            <span className='btn btn-small btn-line'>{file ? 'Choose another file' : 'Choose a CSV file'}</span>
            <span>{file?.name ?? 'Nothing is saved until you’ve seen every row.'}</span>
          </label>
          {preview?.error ? (
            <p className='error mt-5' role='alert'>
              {preview.error}
            </p>
          ) : null}
          {preview && !preview.error ? (
            <>
              <p className='mt-6' role='status'>
                <strong>
                  {ready} {ready === 1 ? 'household' : 'households'} ready.
                </strong>{' '}
                {bad
                  ? `${bad} ${bad === 1 ? 'row needs' : 'rows need'} fixing. Those households will be left out.`
                  : 'Every row looks right.'}
              </p>
              <div className='import-rows' tabIndex={0} role='region' aria-label='Rows in the file'>
                <table className='grid-table'>
                  <thead>
                    <tr>
                      <th scope='col'>Row</th>
                      <th scope='col'>Household</th>
                      <th scope='col'>Guest</th>
                      <th scope='col'>Events</th>
                      <th scope='col'>Check</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...preview.rows]
                      .sort((a, b) => Number(!a.problems.length) - Number(!b.problems.length))
                      .map((r) => (
                        <tr key={r.line} className={r.problems.length ? 'is-bad' : ''}>
                          <td>{r.line}</td>
                          <td>{r.household || '–'}</td>
                          <td>{r.name || '–'}</td>
                          <td>{r.events}</td>
                          <td>{r.problems.length ? r.problems.join('. ') : 'Ready'}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}
          <p className='error mt-5' role='alert'>
            {error}
          </p>
          {ready ? (
            <button type='button' className='btn btn-small mt-3' disabled={busy} onClick={run}>
              {busy ? 'Adding…' : `Add ${ready} ${ready === 1 ? 'household' : 'households'}`}
            </button>
          ) : null}
          <p className='small soft mt-5'>Up to {wedding.limits.guests} guests in all.</p>
        </>
      )}
    </Panel>
  );
}
