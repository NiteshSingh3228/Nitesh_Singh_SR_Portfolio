# Nitesh Singh’s portfolio

A one-page Next.js 16 portfolio with a mint contour landscape, scroll-driven project illustrations and an optional compact reading mode.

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
- Keep private records outside the public directory. The ignored local folder `private-originals/` contains the preserved originals in this workspace. Back it up privately before cleaning ignored files or replacing this checkout. It is excluded from Vercel uploads. All files under `public/` can be addressed directly by URL.
- Styling lives in `app/globals.css`, `app/sections.css`, `components/about.css`, `components/flight.css` and `components/certificates.css`. The variable fonts ship through Fontsource. Third-party license texts are in `THIRD-PARTY-NOTICES.txt`.

## Rendering and fallbacks

The page serves readable HTML immediately. The client reads the explicit `ns:motion` preference, otherwise it follows reduced motion. Skills use a single searchable list with group filters in both modes. Quick View keeps project details in ordinary flow, opens credentials in a grid and skips importing Three.js. On short viewports the project index replaces the sticky sequence.

Certificates rotate in a loop in the full presentation. Hover over the cards, move keyboard focus to a card or open a preview to read at your own pace. Use the pause button to stop automatic rotation, the arrow keys to browse, or swipe on a touch screen. The carousel suspends off screen and in background tabs.

`SceneProvider` coordinates motion controls. `scenes.ts` observes visibility, moves the canvas to the active section and runs a single frame scheduler. The hero and quieter landscape use the starter kit’s elevation function in Canvas 2D. `renderFlight.ts` generates a seeded cloud and interpolates its camera and positions from native scroll. On capable devices, `webgl.ts` uses Three.js with a perspective camera and point shader. Smaller or low-core devices, failed WebGL contexts and failed chunk loads use the Canvas projection. With no Canvas support the HTML project index and all essential copy still work. No motion blocks navigation.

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
