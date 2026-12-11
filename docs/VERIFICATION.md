# Portfolio verification

Checks use the built site at the GitHub Pages subpath. Chromium ran with a software WebGL renderer in the development environment.

| Feature | Implementation | Check | Result | Scope |
| --- | --- | --- | --- | --- |
| Rooftop, original stencil, contextual profiler | `src/world.js`, `src/world-model.js`, `src/experience.js` | Rendered the scene, selected the router through raycasting, inspected its linked content, and captured the rooftop | Implemented and tested | Procedural neighborhood and objects |
| Depth-aware portrait | `src/portrait.js`, `assets/portrait-depth.webp` | Loaded the portrait renderer and compared output across pointer positions | Implemented and tested | Hand-authored depth map from one supplied photo |
| Six-face cube | `cube.js` | Selected all six faces, dragged with a mouse, rotated with touch, and checked fallback links | Implemented and tested | Software WebGL and emulated touch |
| NetHack and virtual cameras | `src/world.js`, `src/experience.js` | Toggled NetHack with V and the phone, checked object markers, and selected all five viewpoints | Implemented and tested | Virtual views of the portfolio rooftop |
| Network bypass puzzles | `src/puzzle.js`, `src/puzzle-model.js` | Ran five unit tests and solved, reset, and requested hints on all three layouts in Chromium | Implemented and tested | Local tile-rotation logic |
| Phone, topology, and quick actions | `src/experience.js` | Opened all nine apps, selected a topology node, and opened the terminal through the command palette | Implemented and tested | Keyboard and mobile layouts |
| Terminal and case studies | `app.js`, `src/content.js` | Checked command parsing, history, camera control, clearing, project links, and ChainShield’s architecture controls | Implemented and tested | ChainShield uses the supplied design and a diagram |
| Modes, archive, and optional audio | `src/state.js`, `src/experience.js` | Checked persisted mode, archive navigation, and audio creation after opt-in | Implemented and tested | Verified archive entries only |
| Responsive and WebGL fallback | `style.css`, `src/experience.css`, `tests/browser.cjs` | Checked eight viewport sizes from 320px to 1920px and browsed content with WebGL disabled | Implemented and tested | Chromium desktop and mobile emulation |
| Production build and Pages workflow | `vite.config.js`, `.github/workflows/pages.yml` | Ran ESLint, unit tests, and Vite build and loaded production assets at the GitHub Pages subpath | Implemented and tested locally | GitHub Pages requires the repository’s Pages source enabled |

Screenshots: [desktop](screenshots/desktop.webp) · [mobile](screenshots/mobile.webp) · [NetHack rooftop](screenshots/rooftop.webp) · [professional mode](screenshots/professional.webp).
