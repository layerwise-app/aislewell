// Draws the share image for each public page (public/share/*.png) with the
// names, date, place and colors from src/config/wedding.ts, and makes every
// icon from public/logo.svg. Run it after changing any of those.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { load } from './lib/local.mjs';

const { wedding } = await load('./src/config/wedding.ts');
const { plainDate } = await load('./src/lib/time.ts');
const { colors } = wedding.theme;
const { first, second } = wedding.couple;
const font = {
  fontFiles: ['LibreCaslonCondensed', 'LibreCaslonCondensed-Italic', 'LibreFranklin'].map(
    (f) => `scripts/fonts/${f}.ttf`
  ),
  loadSystemFonts: false,
  defaultFontFamily: 'Libre Franklin'
};
const escape = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const render = (svg, width) =>
  new Resvg(svg, { font, ...(width ? { fitTo: { mode: 'width', value: width } } : {}) }).render().asPng();

function drawing(name, x, y, width) {
  const svg = readFileSync(`src/illustrations/${name}.svg`, 'utf8')
    .replace(/var\(--([\w-]+)(?:,[^)]*)?\)/g, (_, key) => colors[key] ?? colors.ink)
    .replaceAll('currentColor', colors.ink);
  const [, w, h] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/).map(Number);
  return svg.replace(
    '<svg ',
    `<svg x="${x}" y="${y}" width="${width}" height="${(width * h) / w}" overflow="visible" `
  );
}

const line = (text, x, y, size, { italic = false, fill = colors.ink } = {}) =>
  `<text x="${x}" y="${y}" font-family="Libre Caslon Condensed" font-size="${size}" ${italic ? 'font-style="italic"' : ''} letter-spacing="${-size * 0.02}" fill="${fill}">${escape(text)}</text>`;

const card = (content) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${colors.paper}"/>
  <rect x="34.5" y="34.5" width="1131" height="561" fill="${colors.sheet}" stroke="${colors.ink}"/>
  <rect x="48.5" y="48.5" width="1103" height="533" fill="none" stroke="${colors.persimmon}"/>
  ${content}
  <text x="96" y="528" font-family="Libre Franklin" font-size="28" fill="${colors.ink}">${escape(`${plainDate(wedding.date)}, ${wedding.place.name}`)}</text>
</svg>`;

// Two lines of display type on the left and one drawing on the right.
const names = [`${first.name} ${first.surname}`, `& ${second.name} ${second.surname}`];
const fit = (a, b, room) => Math.min(150, Math.floor(room / (Math.max(a.length, b.length) * 0.4)));
const page = (a, b, art) => {
  const size = fit(a, b, 660);
  return card(
    `${art}${line(a, 92, 250, size)}${line(b, 92, 250 + size * 0.98, size, { italic: true, fill: colors.persimmon })}`
  );
};
const pages = {
  home: page(...names, drawing('pear-branch', 760, 52, 430)),
  weekend: page('One long day,', 'in three parts', drawing('orchard', 690, 200, 400)),
  story: page('Our', 'story', drawing('pear-branch', 640, 90, 500)),
  travel: page('Get to', 'the boat', drawing('ferry', 620, 190, 480)),
  questions: page('Ask us', 'anything', drawing('pear-half', 790, 130, 250)),
  registry: page('Just bring', 'yourselves', drawing('pear', 800, 120, 250)),
  rsvp: page('Will you', 'come?', drawing('postage', 780, 110, 290))
};
mkdirSync('public/share', { recursive: true });
for (const [name, svg] of Object.entries(pages)) writeFileSync(`public/share/${name}.png`, render(svg));
console.log(`Drew ${Object.keys(pages).length} share images in public/share.`);

const manifest = {
  name: `${first.name} & ${second.name}`,
  short_name: `${first.name} & ${second.name}`,
  icons: [192, 512].map((size) => ({
    src: `/android-chrome-${size}x${size}.png`,
    sizes: `${size}x${size}`,
    type: 'image/png'
  })),
  theme_color: colors.paper,
  background_color: colors.paper,
  display: 'standalone'
};
writeFileSync('public/site.webmanifest', `${JSON.stringify(manifest, null, 2)}\n`);

if (existsSync('public/logo.svg')) {
  const logo = readFileSync('public/logo.svg', 'utf8');
  const icons = {
    'logo.png': 1024,
    'favicon.png': 48,
    'favicon-16x16.png': 16,
    'favicon-32x32.png': 32,
    'apple-touch-icon.png': 180,
    'android-chrome-192x192.png': 192,
    'android-chrome-512x512.png': 512
  };
  for (const [file, size] of Object.entries(icons)) writeFileSync(`public/${file}`, render(logo, size));
  // An .ico file is a short table followed by the PNGs themselves.
  const sizes = [16, 32, 48].map((size) => ({ size, png: render(logo, size) }));
  const head = Buffer.alloc(6 + 16 * sizes.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(sizes.length, 4);
  let offset = head.length;
  sizes.forEach(({ size, png }, i) => {
    const at = 6 + 16 * i;
    head.writeUInt8(size, at);
    head.writeUInt8(size, at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(png.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += png.length;
  });
  writeFileSync('public/favicon.ico', Buffer.concat([head, ...sizes.map((s) => s.png)]));
  console.log(`Made ${Object.keys(icons).length + 1} icons from public/logo.svg.`);
}
