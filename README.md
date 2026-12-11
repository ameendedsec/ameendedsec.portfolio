# AMEEN_S — The Digital Underground

Rahil Ameen S’s cybersecurity portfolio. The immersive mode opens an original Bengaluru-inspired rooftop with eight portfolio devices and a hidden stencil. Professional mode presents the same projects, education, archive, and contact information in a conventional reading layout.

## Run locally

Use Node 22.12 or later.

```bash
npm ci
npm run dev
```

Open the URL printed by Vite. Use **Phone → Settings** to change the experience mode, graphics quality, sound, volume, or motion preference. Use **V** to toggle NetHack, **Ctrl/Cmd + K** to open quick actions, and **Esc** to dismiss a dialog.

## Build and test

```bash
npm run lint
npm test
npm run build
npm run preview
```

The production path is `/ameendedsec.portfolio/`. To run the browser checks against a running preview:

```bash
npx playwright install chromium
npm run test:browser
```

Set `CHROMIUM_PATH` to use an installed Chromium executable, or `PORTFOLIO_URL` to check another deployment. Browser screenshots are written to `test-results/`.

## Source

- `index.html` provides the primary content and layout. `src/content.js` contains editable facts, project cases, camera views, and scene object descriptions used by the interactive surfaces.
- `src/experience.js` connects the phone, object profiler, archive, topology, and keyboard controls. `src/state.js` stores experience preferences and generates opt-in audio.
- `src/world.js` handles the Three.js camera, raycasting, and NetHack. `src/world-model.js` defines the rooftop geometry and artwork.
- `src/portrait.js` displaces a subdivided mesh with a hand-authored depth texture from the supplied photo. The result supports small depth-dependent shifts from a single viewpoint.
- `cube.js` renders the six-face WebGL navigator. `src/puzzle-model.js` holds the puzzle layouts and connection traversal.
- `app.js` presents case studies and the simulated terminal. The rooftop, cameras, network map, and terminal run locally in the browser.
- `assets/` holds the supplied portrait, optimized imagery, and project screenshots. Font licenses are in `public/licenses/`. The Karnataka outline is adapted from geoBoundaries under CC BY 2.5 IN.

The case studies link to the available project repositories. ChainShield’s architecture is documented using the supplied prototype description. Its case study uses an interactive architecture diagram because prototype screenshots were unavailable. The learning archive includes entries supported by the supplied portfolio. Add verified credential links or resume assets when available.

## GitHub Pages

Set the repository’s Pages source to **GitHub Actions**. The workflow builds and publishes `dist/` on pushes to `main`. For a fork with a different repository name, update the base in `vite.config.js`.

[Feature verification and screenshots](docs/VERIFICATION.md)
