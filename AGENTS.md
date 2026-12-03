# Repository Guidelines

## Project Structure & Module Organization

- `docs/` contains VitePress content and configuration. Home copy lives in `docs/home/*.md`; game wikis use `docs/games/<slug>/index.md`.
- `docs/.vitepress/` contains the custom theme and data loaders. Start with `theme/Layout.vue`, `theme/theme.css`, and `data/`.
- `docs/.vitepress/markdown/` owns Markdown-it image path and media-container extensions.
- `src/components/` contains Vue UI components: home sections in `components/home/`, game UI in `components/games/`, and site navigation in `components/navigation/`.
- `src/composables/` holds shared UI state and transitions, including `useSiteNavigation.js`, `useHomeScrollState.js`, `useIntroController.js`, `useSiteRouteTransitions.js`, `usePageSectionSnap.js`, `useSectionReveal.js`, and `useViewTransitionNavigation.js`.
- `src/layout/brandGeometry.js` contains pure responsive brand-position calculations.
- `src/three/` contains Three.js modules. `logoScene.js` owns the home render loop; `navigationScene.js` renders the detail-page navigation stars; `cosmicRuntime.js` shares renderer and camera settings.
- `src/intro/intro.js` drives the opening timeline and CSS intro variables.
- `docs/public/` holds shared static files served from the site root, including game covers.
- `docs/games/<slug>/images/` holds body images referenced relatively by that game's Markdown.
- `dist/`, `docs/.vitepress/cache/`, `.screenshots/`, and `tools/` are generated or debug output. Do not edit or commit them.

## Build, Test, and Development Commands

- `npm install` installs dependencies.
- `npm run dev` runs VitePress locally at `http://localhost:5173`.
- `npm run build` creates the static site in `dist/`.
- `npm run preview` serves the production build.
- `npm run test:unit` runs the Node.js unit contracts.
- `npm run test:e2e` runs the Playwright behavior suite used by CI.
- `npm run test:e2e:visual` runs the manual visual-snapshot suite.
- No separate lint or formatting script exists.
- Prefer the Codex built-in browser for UI debugging and browser automation unless the task explicitly requires another browser.

## Coding Style & Naming Conventions

- Use ES modules, Vue 3 `<script setup>`, two-space indentation, single quotes, and no semicolons.
- Components use PascalCase (`LogoHero.vue`); functions and variables use camelCase; CSS classes use kebab-case/BEM (`star-navigation__label`).
- Keep Three.js animation in the existing single render loop. Reuse geometry and materials, and dispose resources on unmount.
- Respect `prefers-reduced-motion`; never block native scrolling, keyboard navigation, or ordinary links.

## Testing Guidelines

No unit-test framework. For each change:

- Run `npm run build` and confirm it succeeds.
- Check opening, scrolling, and navigation on desktop and mobile.
- Verify the opening plays once per tab session, while `intro=on` and `intro=off` still work.
- Check game card entry, “游戏目录” return, browser back, active-card restoration, and scroll restoration.
- Verify responsive game covers, overlaid titles/status, mobile brand glass, and keyboard/touch navigation.
- Verify `media-block`, `media-flow`, `media-grid`, and `media-strip` at desktop and mobile widths.
- Verify body text size/color and the `h2`/`h3` hierarchy on desktop and mobile.
- Verify reduced motion, skipped intro, and the WebGL fallback.
- Check the browser console for errors. For visual changes, include before/after screenshots at desktop and mobile widths.
- CI behavior tests must use `/fixtures/media-layout/` instead of depending on concrete production game routes or content.

## Commit & Pull Request Guidelines

- Use `feat:`, `fix:`, or `chore:` with a concise Chinese summary, for example `fix: 修复降级星开场闪烁`.
- Keep commits focused; exclude generated/debug files.
- PRs should explain the change, link the issue, list verification steps, and include screenshots or recordings for visual changes. Note performance, accessibility, or WebGL-fallback impact.

## Architecture Notes

`Layout.vue` is the composition root for the hero, page chrome, game article header, and Markdown content. Intro lifecycle, home scroll state, route transitions, and brand geometry live in dedicated modules; avoid moving their listeners back into Layout.

`SiteHeader.vue` renders brand, glass, and navigation links, while `useSiteNavigation.js` provides one normalized position model for DOM labels and Three.js stars. `useHomeScrollState.js` owns the single home scroll/resize listener and its throttled rAF.

The home page uses the full `logoScene`; game detail pages use the navigation-only `navigationScene`. Both consume the same navigation-star factory, updater, renderer settings, camera settings, and Bloom. Keep at most one active Three.js render loop per page.

Game cards and detail heroes use frontmatter as the sole source for cover, title, and status. Game Markdown should contain body content only, not a duplicate top-level heading or status line. `gameCarouselState.js` restores the active card by URL, and `navigationCoordinator.js` with `useSiteRouteTransitions.js` coordinates forward, explicit return, and browser-back transitions with a fade fallback.

Game entry animations (burn, sunrise) are game features under `src/features/games/entry/`, not theme components. `Layout.vue` renders only `GameEntryOverlay.vue`; `entryConfig.js` owns the single frontmatter judgment, `registry.js` maps `entryAnimation` ids to components and defaults, and `animations/<id>/` holds the visuals. Entry components receive only `options`, emit `done`, and must not read storage or routes; session dedupe, defaults, and unmounting belong to the host. Add an animation by registering it, never by adding another boolean frontmatter flag or a `v-if` in Layout. Entering a page with an entry animation uses `TRANSITION_STRATEGIES.FADE` (no View Transition snapshot), decided at the card click from `hasEntryAnimation`, which `games.data.js` projects with the same predicate; other games keep the shared-element morph. Do not decide this after the route commits: snapshots are taken at commit time.

Markdown image groups use `media-block`, `media-flow`, `media-grid`, or `media-strip` containers registered in `markdown/mediaContainers.js`. Keep composite layout on the container, not on individual images or links. `media-flow` treats each paragraph as one row: images in the same paragraph share a row, while a blank line starts the next row. Containers contain images only; use `{.media-stop}` only when a non-heading paragraph must explicitly end text wrapping. Body paragraph alignment uses `text-left`, `text-center`, or `text-right` through Markdown attributes; do not add inline `text-align` styles.

`docs/fixtures/media-layout.md` is a test-only detail-page fixture. Playwright enables it through `SITE_INCLUDE_TEST_FIXTURES=true`; production builds exclude `fixtures/**`.

Browser scroll restoration is manual: wait for the destination DOM to mount, then restore the requested section and carousel card synchronously before the next paint.
