# Intermynd Instruments

The Intermynd Instruments catalog features DS-8 Drumstream, Trackspace, Polydeck, and a preview of
EMS (Electro Music System) for Mac. The site also hosts five versions of the DS-8 manual.

Served from GitHub Pages behind Cloudflare at
[https://intermynd-instruments.com](https://intermynd-instruments.com).

## Architecture

Static site built at deploy time with [Eleventy](https://www.11ty.dev/) and
[Tailwind CSS](https://tailwindcss.com/). Eleventy renders HTML from Nunjucks templates (shared
chrome in `src/_includes/`), Tailwind compiles the stylesheet from the utility classes used across
templates, and a few build transforms finish the job:

- `vita-buttons` replaces `<code>CROSS</code>`/`<code>SQUARE</code>`/... in manuals with the
  CSS-drawn PS Vita button icons that used to be injected by client-side JS — no script, no layout
  shift.
- `minify-html` minifies output with `conservativeCollapse` so inline whitespace-sensitive layouts
  keep working.
- The manual version `<select>` is rendered server-side from `src/_data/manuals.json`, replacing the
  old `manual-versions.js`.
- The Cloudflare Web Analytics beacon is injected into every page by
  `src/_includes/partials/beacon.njk` when `cloudflareBeaconToken` is set in `src/_data/site.json`.

The stylesheet is content-hashed to `/css/intermynd.<hash>.css` by `scripts/hash-css.js`; the hash
also lands in `src/_data/css.json` for templates to reference. The site serves Intermynd Display and
JetBrains Mono locally as WOFF2. Headings use Intermynd Display, labels and code use JetBrains Mono,
and longer passages use the system sans-serif stack.

Only files listed as passthrough copies reach the published site (CNAME, logos, fonts, the five root
images, and selected media), so `.DS_Store`, unused fonts, and the 23 MB of unreferenced brand
wallpapers never get published. The homepage and DS-8 covers share one WebP export of the unlettered
desktop halftone from Intermynd Instruments Wallpaper 4. Local builds and CI use the files in this
repository without accessing iCloud.

The catalog renders all four products on the server. The software and hardware filters use each
article's `data-type`. Following a link to a hidden product clears the filter. Polydeck's finish and
close-up buttons control the same pair of product images.

The hero and EMS card share the intro dialog, which stays available when filters hide EMS. The card
links to the full workspace in `img/ems.png`. The dedicated section at `/#ems` uses
`img/ems-idea-to-groove.jpg` as the poster for a separate walkthrough. Both videos load on demand
and link directly to YouTube without JavaScript. Both Mac download buttons use `links.emsRelease` in
`src/_data/site.json` to open the latest public GitHub release.

The DS-8 page uses a silent local preview. The catalog image and preview share the console outline
in `assets/ds8-shell.svg`. Keep the console aligned in both 16:9 frames when replacing the media.
The `walkthrough` data in `src/ds8.njk` stores the YouTube ID and chapters as
`[minute, second, title]`. Each chapter links directly to its timestamp and loads the embedded
player only on request.

## Layout

```
src/
  _data/            site.json (site-wide config, beacon token), manuals.json (manual versions)
  _includes/
    layouts/        base.njk (page chrome), manual.njk (manual page layout)
    partials/       head, nav, footers, scripts, beacon, page-specific scripts
  manuals/          one .njk per version, with the newest also rendering the latest URL
  index.njk         homepage
  ds8.njk           DS-8 product page
  css/intermynd.css Tailwind entry point and shared styles
  css/home.css      homepage and product catalog
  css/ds8.css       DS-8 product page and manual styles
```

## Local development

Requires Node.js 20.19+ (Node 22 is used in CI and the development container).

```sh
npm ci
npm run dev      # Tailwind watch + Eleventy dev server on http://localhost:8080
npm run validate # formatting, lint, types, tests, coverage, and production build
npm run build    # full production build into _site/
```

`npm run build` cleans `_site/` and `_tmp/`, compiles + hashes the CSS, and renders the site. The
result is a fully static site; open `_site/index.html` directly with a local server (e.g.
`npx serve _site`).

### Development container

The checked-in [development container](.devcontainer/devcontainer.json) uses the same Node.js 22
release as CI. Open the repository in a dev-container-aware editor and choose **Reopen in
Container**. The container runs `npm ci` after it is created and forwards the Eleventy server on
port 8080. Start development with:

```sh
npm run dev
```

## Adding a manual version

1. Prepend the release to `src/_data/manuals.json`. The version selector lists the newest first.
2. Copy the current manual to `src/manuals/vX.Y.njk`. Set the new template's `editions` to
   `["X.Y", "latest"]` and remove `"latest"` from the previous template's `editions` array. Eleventy
   renders the same article at `/ds8-manual-vX.Y.html` and `/ds8/manual.html`.
3. Update the title, descriptions, cover, contents, footer and article. Keep the article inside
   `{% raw %}...{% endraw %}` so Nunjucks leaves the markup alone.

`src/manuals/manuals.11tydata.js` supplies the shared nav/footer/CTA front matter and the computed
`displayVersion`.

## Releasing

Pushing to `main` triggers [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which:

1. installs dependencies and runs `npm run validate`,
2. deploys `_site/` to GitHub Pages,
3. **purges the Cloudflare cache** afterward so visitors don't keep getting the previous build.

Two one-time setup steps (user-side, in the GitHub dashboard):

- **Pages source**: repo Settings → Pages → Build and deployment → Source → _GitHub Actions_.
  (Required once; before this workflow the site deployed from the branch.)
- **Cache purge token**: add `CLOUDFLARE_API_TOKEN` as a repository secret. Create a Custom API
  token at <https://dash.cloudflare.com/profile/api-tokens> with Zone → Cache Purge → Purge, scoped
  to intermynd-instruments.com. Zones the workflow already uses the purge endpoint directly with the
  zone ID in `deploy.yml`. Without the secret the deploy still succeeds; the purge step skips with a
  warning.

`./release.sh` handles the local side: it warns about uncommitted changes and pushes to
`origin/main`. It intentionally does **not** purge locally — the cache purge is CI's job and only
makes sense after the deploy completes. For emergencies, `./release.sh --purge-now` reads
`CLOUDFLARE_API_TOKEN` from `./.env` (git-ignored) or the environment and purges immediately.

## Analytics

Cloudflare Web Analytics (RUM) runs through the beacon in `src/_includes/partials/beacon.njk`,
served from `https://static.cloudflareinsights.com/beacon.min.js`. Metrics are viewable in the
Cloudflare dashboard under **Web Analytics**. Zone-level HTTP analytics are separate and are queried
through the Cloudflare GraphQL API.

Datadog RUM also runs on every page via `src/_includes/partials/datadog-rum.njk`, included once from
`src/_includes/partials/head.njk`. The pinned async CDN loader
(`https://www.datadoghq-browser-agent.com/ap1/v7/datadog-rum.js`) initializes with the public
browser configuration in `src/_data/site.json` under `datadog` (application ID and `pub…` client
token are public by design). The snippet renders only in production builds (`npm run build`) —
`npm run dev` emits none of it — and a missing or invalid `datadog` block fails the build. The
`version` tag comes from `package.json` through `src/_data/appVersion.js`. Session replay samples
20% of sessions and starts automatically; `defaultPrivacyLevel` is explicitly `mask`, so page text
and inputs never leave the browser. Metrics are viewable in Datadog under **UX Monitoring → RUM**.
