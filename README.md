# Nitesh Singh’s portfolio

A one-page Next.js 16 portfolio with a polar bear made of snow particles that transforms into an ice crystal, three scroll-driven project illustrations and an optional compact reading mode.

## Local development

Use Node 24 and npm. Install the locked dependencies with `npm ci --ignore-scripts`. Run `npm run dev -- --hostname 127.0.0.1` and open the local address printed by Next.js, normally [127.0.0.1:3000](http://127.0.0.1:3000). The dev script uses webpack. Stop the server with Ctrl+C before building.

| Command | Purpose |
| --- | --- |
| `npm run lint` | ESLint with the Next.js flat config |
| `npx tsc --noEmit --incremental false` | Check types without updating the incremental cache |
| `npm test` | Node tests for the route with mocked mail and for GitHub responses |
| `npm run build` | Production build used by the PR workflow |
| `npm start -- --hostname 127.0.0.1` | Serve an existing production build |
| `npm run test:browser` | Playwright against an already running site, using installed Chrome |

Set `PORTFOLIO_URL` to override the test URL. To use Playwright’s bundled browser, run `npx playwright install chromium` and set `BROWSER_CHANNEL=chromium`. The contact browser test intercepts the request locally. Keep real credentials out of test fixtures.

## Editing

- Edit the owner, links, timelines, credentials, skill groups, evidence mapping and project details in `lib/portfolio-data.ts`. Keep project IDs stable. Check both the full presentation and the linked details in the project index after editing.
- Work Experience reads project links from each internship’s `links` array. The document links use `public/experience/<id>-certificate.pdf` and `public/experience/<id>-offer-letter.pdf`. These are flattened, redacted excerpts. Review replacement copies for identifiers, contact details, financial terms, signatures, QR codes and hidden content.
- The reading order lives in `app/page.tsx`. The main links and full section index share the original anchors. Add an anchor and its navigation entry together. The research chapter is intentionally omitted.
- Update the portrait in `public/portrait.png`. The About frame follows the outline of this specific portrait. When changing the photo, adjust the clip path in `components/AboutSection.tsx` or remove the clipping rule in `components/about.css`. A public résumé update requires both the reviewed PDF at `public/Nitesh_Singh.pdf` and its matching rendered image at `public/resume-preview.png`. Check the selectable text, embedded links, metadata, phone numbers and signatures first. Update the HTML summary in `ResumeSection` as needed. The psychology certificate is a redacted excerpt. A credential can be text-only when its source is private.
- Keep private records outside the public directory. The ignored local folder `private-originals/` contains the preserved originals in this workspace. Back it up privately before cleaning ignored files or replacing this checkout. It is excluded from Vercel uploads. All files under `public/` can be addressed directly by URL. The production build verifies this directory against `scripts/public-assets.json`. For each approved replacement, review its contents and metadata first, then use `shasum -a 256 public/path-to-file` and update only its entry. Check with `node scripts/verify-public.mjs`. The campus illustration uses two lossless WebP sources and keeps the original PNG as fallback.
- Start with `app/alpine.css` for the landing scene and palette, and `components/flight.css` for the project sequence. Shared styles live in `app/globals.css` and `app/sections.css`. The variable fonts ship through Fontsource. Third-party license texts are in `THIRD-PARTY-NOTICES.txt`.

## Rendering and fallbacks

The page serves readable HTML immediately. The client reads the explicit `ns:motion` preference, otherwise it follows reduced motion. Skills use a single searchable list with group filters in both modes. Quick View keeps project details in ordinary flow, opens credentials in a grid and skips importing Three.js. On short viewports the project index replaces the sticky sequence.

Certificates rotate in a loop in the full presentation. Hover over the cards, move keyboard focus to a card or open a preview to read at your own pace. Use the pause button to stop automatic rotation, the arrow keys to browse, or swipe on a touch screen. The carousel suspends off screen and in background tabs.

`SceneProvider` coordinates motion controls. `scenes.ts` runs one frame scheduler for the active 2D illustration, the persistent WebGL scene and wheel inertia. `scrollMotion.ts` eases the document offset for vertical wheel input. Touch, pinch zoom, keyboard, nested scroll areas and navigation links keep native behavior. Drag to rotate the polar bear or ice crystal. Click, tap or press Enter to scatter the particles and switch shapes. Hover over the hero social links or focus them with a keyboard to form the corresponding marks. The sound button controls an original ambient score and the wind effect during transformations. Sound defaults to off. A saved choice in `ns:sound` takes effect on the next user gesture. The contact confirmation bell has its own checkbox.

`components/ambience.ts` synthesizes all background audio locally from sine waves, slow gain modulation and filtered noise. The original composition and wind synthesis are part of this project, with no third-party music, samples, streams or attribution requirements. The existing `public/bell.wav` is separate. The custom pointer uses real coordinates for the dot and an independent, demand-driven animation for the ring. Native controls remain available in dialogs, forms and reduced motion.

`components/polarBear.ts` samples the cub and the social icons. `components/glass.ts` builds the crystal, and `components/arctic.ts` handles transitions, lighting and snow. In full view, moving across the cub sweeps a band of grains in the direction of the pointer. `dust.ts` integrates each grain’s velocity and offset in a pair of alternating GPU render targets. The simulation rests after recovery. A fixed point count keeps the coat and spring textures in sync. Only the size of the backing surface is budgeted by pixel area. `journey.ts` interpolates between shapes anchored to the remaining sections, including the footer. Quick View and browsers without WebGL 2 can switch between still renderings from [polar-bear.webp](public/images/polar-bear.webp) and [ice-crystal.webp](public/images/ice-crystal.webp).

`renderFlight.ts` generates the project particles and moves the camera with native scrolling. `webgl.ts` renders the models with Three.js and falls back to Canvas 2D when WebGL is unavailable. The project models share a separate interaction layer in `projectMotion.ts`. It measures the projected points in CSS pixels and applies temporary spring offsets. Structure, scan marks, traffic lights and cars keep their original animation timelines. Open a model or select Open case study beside Project details, then press Escape to return. The project index remains available without a canvas. `particleStudies.ts` draws the Skills and Contact illustrations.

<details>
<summary>Glacier background and generation prompt</summary>

The built-in image generation tool created the landscape. The optimized [glacier.webp](public/images/glacier.webp) also supplies the glass shader’s environment.

> Use case: photorealistic-natural. Asset for a full bleed, cinematic, 3D web portfolio. Make a widescreen 16:9 photographic background plate of an empty frozen alpine landscape at blue hour, viewed low over a windswept glacier. No typography or objects will be in this plate. A dramatic, very restrained nearly monochrome desaturated cold slate steel-blue palette. A dark moody gradient blue-grey cloudy sky taking up the upper 48% of the composition, dim overcast milky silver glow coming through icy fog on the upper right, darker negative space on the left. Distinct rugged snow-covered mountains rise from the left edge, smaller distant serrated ridges are half shrouded in low cloud and spindrift crossing the middle distance, deep atmospheric perspective, airy empty mist toward the middle-right. Near camera, an open, flat, vast sheet of textured dark blue ice fills the lower 32% of the frame with thin natural fractures, skiffs of wind-blown snow, a subtle silvery reflection on the right, crisp and photoreal at the bottom edge. Leave a natural open empty stage at 72 percent across for a sculpture to be added by a 3D engine. Shot on a full-frame cinema camera, fine subtle film grain, premium art direction for a winter expedition, tonal depth. Calm. No sun disk, no stars, no aurora, no purple, no warm tones, no sky beams, no object, no people, no icicles, no buildings, no platforms, no text, no graphics, no logos, no borders. Landscape orientation.

</details>

The GitHub section uses a reviewed repository list. A public GitHub request enriches those links with languages and is cached for an hour. Timeouts and rate limits leave the links intact. No GitHub token is necessary.

## Contact

Copy `.env.example` to `.env.local` only on a fresh checkout and restrict it to the owner. The server reads `SMTP_EMAIL` and `SMTP_PASSWORD` for Gmail SMTP. Keep these private and out of preview builds. The optional `NEXT_PUBLIC_SITE_URL` sets the HTTPS origin for the canonical link, Open Graph, sitemap and robots file. No database or inbox is included.

The POST handler accepts same-origin JSON up to 40 KiB, validates fields and rejects the honeypot. Each process keeps up to 500 one-minute buckets with three attempts per bucket. It temporarily stores a fingerprint of pending and accepted messages to suppress repeats. There is no shared state across instances or cold starts.

On Vercel or with `TRUST_PROXY=1`, the handler uses a single valid `X-Real-IP` address. Verify that the edge replaces this header, preserves the original Host and protocol, and prevents direct access to the backend. Elsewhere leave `TRUST_PROXY` unset. Without a trusted address all visitors share one bucket. Missing SMTP returns HTTP 503. Success means the SMTP transport accepted a recipient. Inbox delivery is a separate check. A failure preserves the form and shows an email link. The confirmation bell is checked by default. Visitors can turn it off under Optional details.

## Owner release checklist

1. Review `git status --short`, `git diff` and all new files. Check release assets and repository history for sensitive material. Review external certificate and Drive sharing settings.
2. Verify the résumé and certificate excerpt, project scores, dates and availability. Check mobile and desktop links, keyboard access, Quick View and the contact fallback. Run all commands in the checks table.
3. With approval, stage only reviewed source, lockfile, public assets, asset removals, workflow, documentation and tests. Keep private originals, environment files, generated Next.js files and screenshots out. Review the staged diff and use a dedicated branch for changes.
4. With approval, push the branch and open a pull request to `main`. The read-only workflow installs from the lockfile and checks lint, types, mocks and the webpack production build.
5. In Vercel, confirm the Git connection, Node version, build command, preview environment and intended production branch. Review the preview URL on phone and desktop. Verify the old sensitive paths return 404. Use mocks unless a separate mailbox test has been authorized.
6. Approve the release before merging. Check the production site, PDF downloads, sitemap, cache and contact configuration after deployment.
