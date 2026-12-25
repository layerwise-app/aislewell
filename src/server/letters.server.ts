import { wedding } from '~/config/wedding';
import { clock, longDate, plainDate, weekday } from '~/lib/time';
import { coupleNames, eventById, mainEvent, mealById } from '~/lib/events';
import { guestName, listNames } from '~/lib/names';
import type { HouseholdRecord } from '~/lib/types';

type Letter = { subject: string; html: string; text: string };
type Block = { p: string } | { rows: [string, string][] } | { button: string; url: string } | { small: string };

const { colors, fonts } = wedding.theme;
const esc = (v: string) => v.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const serif = `'${fonts.display.family}',Georgia,'Times New Roman',serif`;
const sans = `'${fonts.text.family}','Helvetica Neue',Arial,sans-serif`;

// Tables and inline styles, because that is what mail apps agree on.
function letter(subject: string, preview: string, heading: string, blocks: Block[]): Letter {
  const body = blocks
    .map((b) => {
      if ('p' in b)
        return `<p style="margin:0 0 18px;font:400 16px/1.6 ${sans};color:${colors.ink}">${esc(b.p).replace(/\n/g, '<br>')}</p>`;
      if ('small' in b)
        return `<p style="margin:0 0 12px;font:400 13px/1.6 ${sans};color:${colors.moss};word-break:break-word">${esc(b.small)}</p>`;
      if ('button' in b)
        return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 26px"><tr><td style="background:${colors.ink}"><a href="${esc(b.url)}" style="display:inline-block;padding:14px 26px;font:600 16px/1.2 ${sans};color:${colors.sheet};text-decoration:none">${esc(b.button)}</a></td></tr></table>`;
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 24px;border-top:1px solid ${colors.ink}">${b.rows
        .map(
          ([k, v]) =>
            `<tr><td valign="top" style="padding:10px 14px 10px 0;border-bottom:1px solid ${colors.blush};font:italic 400 18px/1.4 ${serif};color:${colors.ink};width:38%">${esc(k)}</td><td valign="top" style="padding:11px 0;border-bottom:1px solid ${colors.blush};font:400 15px/1.5 ${sans};color:${colors.ink}">${esc(v).replace(/\n/g, '<br>')}</td></tr>`
        )
        .join('')}</table>`;
    })
    .join('');
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light only"><title>${esc(subject)}</title></head><body style="margin:0;background:${colors.paper}"><div style="display:none;max-height:0;overflow:hidden">${esc(preview)}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${colors.paper}"><tr><td align="center" style="padding:32px 14px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${colors.sheet};border:1px solid ${colors.ink}"><tr><td style="padding:12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${colors.persimmon}"><tr><td style="padding:34px 28px 22px"><p style="margin:0 0 20px;font:400 15px/1.4 ${sans};color:${colors.ember}">${esc(coupleNames)}, ${esc(plainDate(wedding.date))}</p><h1 style="margin:0 0 22px;font:italic 400 38px/1.08 ${serif};color:${colors.ink}">${esc(heading)}</h1>${body}</td></tr></table></td></tr></table></td></tr></table></body></html>`;
  const text = [
    heading,
    '',
    ...blocks.flatMap((b) =>
      'p' in b
        ? [b.p, '']
        : 'small' in b
          ? [b.small, '']
          : 'button' in b
            ? [`${b.button}: ${b.url}`, '']
            : [...b.rows.map(([k, v]) => `${k}: ${v.replace(/\n/g, '; ')}`), '']
    )
  ].join('\n');
  return { subject, html, text };
}

const when = () => `${longDate(mainEvent.date)}, ${clock(mainEvent.start)}`;
const deadline = () => plainDate(wedding.limits.replyDeadline);
const place = `${wedding.place.name}, ${wedding.place.region}`;
const questions = `Questions? Write to ${wedding.contactEmail}.`;

export const invitationLetter = (h: { name: string }, link: string): Letter =>
  letter(`An invitation from ${coupleNames}`, `${when()}, ${place}`, 'You’re invited', [
    { p: `Dear ${h.name.replace(/^the /i, '')},` },
    { p: `We’re getting married ${wedding.place.line}, and we’d love you to be there.` },
    {
      rows: [
        ['When', when()],
        ['Where', place],
        ['Reply by', deadline()]
      ]
    },
    { button: 'Open your invitation', url: link },
    { small: 'This link belongs to your household. It opens your reply card, so please don’t pass it on.' },
    { small: questions }
  ]);

export const reminderLetter = (h: { name: string }, link: string): Letter =>
  letter(
    `Will you be there? Please reply by ${deadline()}`,
    'Your reply card is still waiting',
    'Your card is still blank',
    [
      { p: `Dear ${h.name.replace(/^the /i, '')},` },
      {
        p: `We haven’t had your reply yet, and we’re counting chairs. Yes or no, it takes about a minute, and we need to know by ${deadline()}.`
      },
      { button: 'Fill in your reply card', url: link },
      { small: questions }
    ]
  );

export function replyRows(h: HouseholdRecord): [string, string][] {
  return [
    ...h.guests
      .filter((g) => !g.plusOne || g.first)
      .map((g): [string, string] => [
        guestName(g),
        [
          ...g.replies.map(
            (r) => `${eventById(r.eventId)?.name ?? r.eventId}: ${r.answer === 'yes' ? 'coming' : 'can’t come'}`
          ),
          ...g.replies.flatMap((r) => (r.meal ? [`Dinner: ${mealById(r.meal)?.name ?? r.meal}`] : [])),
          ...(g.dietary ? [`Dietary note: ${g.dietary}`] : [])
        ].join('\n')
      ]),
    ...(h.song ? [['Song', h.song] as [string, string]] : []),
    ...(h.message ? [['Message', h.message] as [string, string]] : [])
  ];
}

export function confirmationLetter(h: HouseholdRecord, link: string): Letter {
  const coming = h.guests.some((g) => g.replies.some((r) => r.answer === 'yes'));
  const attending = [
    ...new Set(h.guests.flatMap((g) => g.replies.filter((r) => r.answer === 'yes').map((r) => r.eventId)))
  ].flatMap((id) => eventById(id) ?? []);
  return letter(
    coming ? 'We have your reply. See you on the island' : 'We have your reply',
    'A copy of your reply card, and a link to change it',
    coming ? 'We can’t wait to see you' : 'We’ll miss you',
    [
      { p: `Dear ${h.name.replace(/^the /i, '')},` },
      {
        p: coming
          ? 'Thank you for your reply. This is what you told us:'
          : 'Thank you for telling us. This is what you wrote:'
      },
      { rows: replyRows(h) },
      ...(attending.length
        ? [{ rows: attending.map((e): [string, string] => [e.name, `${weekday(e.date)}, ${clock(e.start)}`]) }]
        : []),
      { p: `If anything changes, you can edit your card until ${deadline()}.` },
      { button: 'Change your reply', url: link },
      { small: 'This link belongs to your household, so please don’t pass it on.' }
    ]
  );
}

export function noticeLetter(h: HouseholdRecord, changed: boolean, link: string): Letter {
  const yes = h.guests.filter((g) => g.replies.some((r) => r.answer === 'yes')).map(guestName);
  const summary = yes.length ? `${listNames(yes)} ${yes.length === 1 ? 'is' : 'are'} coming.` : 'Nobody can come.';
  return letter(
    `${h.name}: ${changed ? 'changed reply' : 'new reply'}`,
    summary,
    `${h.name} ${changed ? 'changed their reply' : 'replied'}`,
    [
      { p: summary },
      { rows: replyRows(h) },
      { button: 'Open the guest list', url: link },
      { small: 'To stop these notices, set notifyCouple to false in src/config/wedding.ts.' }
    ]
  );
}
