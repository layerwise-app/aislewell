<a href="https://layerwise.app"><img src="https://layerwise.app/powered-by.png" alt="Powered by Layerwise" width="320"></a>

# Aislewell

A wedding website that works like a printed invitation suite. Guests open an envelope addressed to their household, read the plans, and answer for everyone on one reply card. The couple keeps the guest list, dinners and replies in a private dashboard.

The sample wedding is Maya Okonjo and Elliot Strand, Saturday, September 18, 2027, on Fennel Island. They, their guests, the island and the shops are invented.

**See the couple's side:** open [`/demo`](https://aislewell.layerwise.site/demo) on the site. It is the real dashboard with sample guests, and nothing there can be changed.

## Before you publish

1. In `src/config/wedding.ts`, put **your own email addresses in `ownerEmails`**, at the bottom of the file. Only these addresses can sign in. There is no sign-up page and no password: you get a six-digit code by email.
2. Change `contactEmail` in the same file. Guests see this one.
3. Change the names, date, events and words (see below), then run `pnpm images`.
4. Publish, open `/sign-in`, and add your first household. A new site starts with an empty guest list. The sample guests are only for `/demo` and your own computer.
5. In Layerwise, open the project's Email settings and choose where replies to the site's emails should go.

## Change the wedding

Almost everything is in one file, `src/config/wedding.ts`. Your editor explains each field and underlines anything missing.

| To change | Edit |
| --- | --- |
| Names, date, time zone, place | `couple`, `date`, `timeZone`, `place` |
| Events: time, place, schedule, what to wear and bring | `events` |
| Dinner choices | `meals` |
| Reply deadline and limits (guests, household size, note length, tries per hour, emails per day, days between reminders) | `limits` |
| `/demo`, search engines, emails to you about replies | `switches` |
| Colors and fonts | `theme` |
| The household in "See a sample invitation" | `sampleHousehold` |
| Who can sign in | `ownerEmails` |

Longer writing has a file each in `src/content/`:

| File | Holds |
| --- | --- |
| `story.ts` | Your story, part by part |
| `places.ts` | Places on the map, walking directions, and where to stay |
| `travel.ts` | Ferry timetable and how to get there |
| `questions.ts` | Questions and answers |
| `registry.ts` | Links to shops |
| `sample-guests.ts` | Sample guests for `/demo` |

Dates are written `2027-09-18` and times `15:30`, always as the clock at the wedding shows them. Visitors in other time zones see the same times, and calendar files convert them.

Page headlines such as "Will you come?" are in the matching file in `src/routes/`. The words on the envelope are in `src/components/Envelope.tsx`, and the emails are in `src/server/letters.server.ts`.

After changing names, the date, the place or colors, run `pnpm images`. It redraws the share image for each page.

### Events

Add, remove or reorder entries in `events`. The site, reply card, emails, calendar files, dashboard and spreadsheets all follow. Two rules:

- An event's `id` is saved with every reply. Choose it once and leave it alone after invitations go out.
- Set `meal: true` on the one event with a dinner choice.

`place` is an `id` from `src/content/places.ts`. `sky` is `dusk`, `afternoon` or `morning`.

### Colors and fonts

Colors are in `theme.colors`. `ink` is for text, `persimmon` only for large type, and `ember` is the darker version for small text. `pnpm test` fails if text becomes too hard to read. The drawings use the same colors, so they change too.

For another font, put four `.woff2` files in `public/fonts/`, named like the ones there (`<file>-latin-wght-normal.woff2`, `-italic`, and the same for `latin-ext`), then change `theme.fonts`. For share images, also put `.ttf` copies in `scripts/fonts/` and update the names in `scripts/images.mjs`. Sizes and spacing are in `src/styles/design-system.css`.

### The map

Places are in `src/content/places.ts`. `at` is a position on a drawing 1000 wide and 760 tall, counted from the top left. `route` lists the points a walk passes through, starting at the landing. `walk` is in minutes.

The island is drawn by `scenes.island` in `scripts/draw/index.mjs`. Change its outline and run `pnpm draw`, or replace `src/illustrations/island.svg` with your own drawing of the same size.

## Use your own photos

1. Pick a name from `src/config/photos.ts`, for example `couple-embrace`.
2. Save your picture as `photos/couple-embrace.jpg`. PNG, WebP and AVIF work too.
3. Run `pnpm photos couple-embrace`. This crops it, gives it the same tone as the others, and saves four sizes. Add `--plain` to keep its own colors.
4. In `src/config/photos.ts`, rewrite its `alt` (what the picture shows, for people who can't see it), its `caption`, and its `credit`.

If the crop is off, change `focus` (the point to keep in the middle, from `[0, 0]` at the top left to `[1, 1]` at the bottom right) or `zoom`, and run the command again. `late: true` warms the light of a picture taken around noon. Your originals stay on your computer; Git ignores them.

**A photo instead of a drawing.** Drawings appear in the pages as `<Drawing svg={boathouse} />`. Replace one with `<Photo name='boathouse' sizes='28rem' />`, importing `Photo` from `~/components/Photo`. For the drawings above the weekend's three programs, that line is in `src/routes/weekend.tsx`. To add a photo rather than replace one, add an entry to `src/config/photos.ts` first.

## Guests and replies

- **Personal links.** Each household has a private link with a random code. Anyone with the link can see and change that household's reply, so send each one only to its own household. "Replace the link" in a household's drawer makes a new one, and the old one stops working.
- **Finding an invitation by name.** The full first and last name opens a blank card. It never shows a saved reply, an email address or a note, and it can't change a reply that is already in.
- **Importing.** One row for each guest, with the columns Household, First name and Last name. Email, Side, Child, Events and Plus-ones are optional. You see every row first, and a household with a mistake is left out until you fix it.
- **Emails.** Invitations, reminders, reply confirmations and notices to you. A reply is saved even if an email fails, and the dashboard shows which ones didn't arrive and why. The site sends at most 200 a day; your Layerwise plan may allow fewer (20 on Free), so on a small plan send invitations over several days or share the links yourself.
- **Privacy.** The site keeps no IP addresses. Limits on tries use a scrambled code that is deleted after a day.

## Work on it

```bash
pnpm dev                 # run the site (Layerwise does this for you)
pnpm test                # build, then test the rules and the built site
pnpm lint
pnpm check-types
pnpm db:migrate          # prepare the database on this computer
pnpm db:seed             # add the sample guests on this computer
pnpm db:seed --clear     # empty the guest list on this computer
pnpm draw                # redraw the illustrations
pnpm photos              # prepare the pictures in photos/
pnpm images              # redraw share images, and icons from public/logo.svg
```

`db:seed` and `db:seed --clear` only touch the database on your computer, never a published site.

On your computer, emails and sign-in codes are not really sent. Find them in Layerwise under Email → Local.

Built with TanStack Start, React, Tailwind CSS, Better Auth, and a D1 database through Drizzle, running on Cloudflare Workers. Changes to `src/db/schema.ts` need `pnpm db:generate --name <what_changed>` and then `pnpm db:migrate`. Every dashboard function in `src/server/dashboard.functions.ts` checks on the server that an owner is signed in, and the tests call each one as a stranger.

## Credits

**Fonts.** [Libre Caslon Condensed](https://github.com/ertekinno/libre-caslon-condensed) and [Libre Franklin](https://github.com/googlefonts/Libre-Franklin), both under the SIL Open Font License 1.1. The fonts and their licenses are in `public/fonts/`.

**Drawings and logo.** Made for this project with the code in `scripts/draw/`.

**Photographs.** Each was cropped, resized and toned to match the others. "Maya" and "Elliot" are models; the names and story are invented. Keep the credit for any CC BY picture you go on using.

| Photo | Author | Source | License |
| --- | --- | --- | --- |
| `couple-ivy` | Alyssa Sieb | [Nappy](https://nappy.co/photo/Akon5hHeox22VM0KcS-Gc) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `couple-walk` | Alyssa Sieb | [Nappy](https://nappy.co/photo/3DE166KZxs-u0fc5EPEBN) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `couple-embrace` | Alyssa Sieb | [Nappy](https://nappy.co/photo/id8wIl-sOr4Ti7GrOiOR3) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `couple-steps` | Alyssa Sieb | [Nappy](https://nappy.co/photo/KzIRLDitGhbsV3dYYyXuy) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `couple-laugh` | Alyssa Sieb | [Nappy](https://nappy.co/photo/DaFYsz4-zicV-C-lMed2_) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `couple-doorway` | Alyssa Sieb | [Nappy](https://nappy.co/photo/3o69tSmrx3mGZ_8Hg3-Vu) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `couple-smile` | Alyssa Sieb | [Nappy](https://nappy.co/photo/1syCb3iMEJw0RiqDVAJcn) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `harbor-dusk` | Justin Pauley | [Burst](https://burst.shopify.com/photos/sunset-over-fishing-village) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `island-shore` | David Lekeš | [Burst](https://burst.shopify.com/photos/red-and-white-fishing-village) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `landing` | Jp Valery | [Burst](https://burst.shopify.com/photos/fishing-wharf-lobster-traps-and-loader) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `ferry-1949` | Sture David Lundström | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Kusttrafik_Turisten_1949.jpg) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `boathouse` | W.carter | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Holma_Boat_Club_by_the_light_of_the_moon.jpg) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `orchard-rows` | Alexkom000 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:2026-07-19_Pear_orchards_in_Bombarral.jpg) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `orchard-tree` | Alexkom000 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:2026-07-19_Pear_orchards_in_Bombarral.jpg) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `pears` | Hugh Nelson | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:500px_photo_%2855877858%29.jpeg) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| `sheds` | David Castor | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Sj%C3%B6bodar_i_Barsta_11_juli_2024.jpg) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `food-mussels` | Michele Krozser | [Burst](https://burst.shopify.com/photos/shellfish-pasta-pizza-and-italian-food) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `food-tart` | Stacy | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Roasted_pear_creme_brulee_tart_from_above.jpg) | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| `food-eggs` | Sheila Pedraza Burk | [Burst](https://burst.shopify.com/photos/colorful-bunch-of-fresh-organic-eggs-in-burlap) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `stay-inn` | Shopify Photos | [Burst](https://burst.shopify.com/photos/grey-brick-building-with-green-door) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `stay-cabins` | Kurth Brekke | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Boat_Houses_-_panoramio_%281%29.jpg) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| `stay-saltgrass` | Fernanda Publio | [Burst](https://burst.shopify.com/photos/stone-walls-beside-gravel-road-and-rural-buildings) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
