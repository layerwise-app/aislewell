// Crops, tones and resizes the pictures in photos/ into public/photos/.
//   pnpm photos              every picture found in photos/
//   pnpm photos couple-ivy   just that one
// Add --plain to keep the original colours.
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { parse } from 'node:path';
import sharp from 'sharp';
import { photos, photoWidths } from '../src/config/photos.ts';

const args = process.argv.slice(2);
const plain = args.includes('--plain');
const only = args.filter((a) => !a.startsWith('--'));
mkdirSync('public/photos', { recursive: true });
const files = existsSync('photos')
  ? readdirSync('photos').filter((f) => /\.(jpe?g|png|webp|avif|tiff?)$/i.test(f))
  : [];
const jobs = files.filter((f) => !only.length || only.includes(parse(f).name));
if (!jobs.length)
  console.log('No pictures to prepare. Save one as photos/<name>.jpg; the names are in src/config/photos.ts.');

for (const file of jobs) {
  const { name } = parse(file);
  const spec = photos[name];
  if (!spec) {
    console.warn(`Skipped ${file}: there is no "${name}" in src/config/photos.ts.`);
    continue;
  }
  const upright = await sharp(`photos/${file}`).rotate().toBuffer();
  const { width, height } = await sharp(upright).metadata();
  const ratio = spec.ratio[0] / spec.ratio[1];
  const [fx, fy] = spec.focus ?? [0.5, 0.5];
  const fit = Math.min(width, height * ratio) / (spec.zoom ?? 1);
  const [w, h] = [Math.floor(fit), Math.floor(fit / ratio)];
  const clamp = (n, max) => Math.round(Math.max(0, Math.min(max, n)));
  let image = sharp(upright).extract({
    left: clamp(fx * width - w / 2, width - w),
    top: clamp(fy * height - h / 2, height - h),
    width: w,
    height: h
  });
  if (spec.mono) {
    // One ink on pink paper: shadows are bottle green, highlights are paper.
    image = sharp(await image.greyscale().normalise().toBuffer())
      .toColourspace('srgb')
      .linear([0.9, 0.7, 0.72], [24, 66, 52]);
  } else if (!plain) {
    // Quieter, warmer, with shadows lifted toward green, so pictures from
    // different cameras sit together on the same paper.
    image = image
      .modulate({ saturation: 0.86 })
      .recomb([
        [0.95, 0.05, 0],
        [0.02, 0.95, 0.03],
        [0.02, 0.1, 0.86]
      ])
      .linear([0.95, 0.925, 0.89], [12, 18, 17]);
    if (spec.late) image = sharp(await image.toBuffer()).linear([1.14, 1.04, 0.8], [2, 0, 4]);
  }
  const flat = await image.png().toBuffer();
  for (const size of photoWidths) {
    await sharp(flat)
      .resize({ width: size, withoutEnlargement: true })
      .webp({ quality: 74, effort: 5 })
      .toFile(`public/photos/${name}-${size}.webp`);
  }
  console.log(`${name}: ${w}×${h}`);
}
