# Neovim portfolio upgrade audit

## Baseline

Source was `40f0013`, matching GitHub `main` at the start of the review. The static Node build succeeded and all five existing Playwright checks passed before edits.

Chromium checks at 1440 × 900, 1280 × 800, 390 × 844 and 360 × 800 covered the root redirect, Skip and Escape, the code wall, manual Enter, the editor, command/theme navigation, project artwork and lightbox, intro replay, and the desktop or touch navigation appropriate to the viewport. Desktop checks also exercised j/k, arrow keys, Back and Forward, the portrait and WORM toggle. EYE and GHOST reported their existing status in the editor bar. The prior suite covered optional snapshot failure, contact tab order and the HTML fallback with JavaScript disabled. No same-origin HTTP errors or uncaught page exceptions appeared in the baseline sweep. The four viewport widths matched the measured document widths.

The desktop startup reached about 1.59 MB transferred by the first frame of playback in the local Chromium run. Editor pages transferred about 0.95 MB during the baseline exercises, including loaded artwork. Observed long tasks were 51–150 ms across the desktop runs and 55–85 ms across the two mobile runs. These local figures include initial render and interaction work.

The current intro MP4 has no source or permission documentation in the repository. The current public portfolio also lacks a direct recruiter route and a link to independent evidence for the listed certifications. The existing portrait is Rahil's photo and already has a lossless WebP plus a custom Canvas reveal. Preserve the old file URLs and commands, GitHub snapshot fallback, keyboard behavior, reduced motion, shared themes, static HTML summary, social metadata, and Pages subpath behavior.

Baseline captures are in the workspace audit directory `/workspace/work/ameen-os-audit/`. They include the editor and code wall at each of the four sizes.

## Revised private preview

The editor opens with the supplied boot clip, then displays the code wall with “Every system leaves clues.” Hold Enter on a keyboard or press and hold the touch control to enter the Neovim portfolio. Releasing early cancels the hold. The reduced-motion setting goes directly to the code wall.

Professional Mode opens with the portfolio’s portrait intro and offers Skip. The profile presents selected work with project visuals, then education, skills, credentials, and contact. The previous recruiter address and command open the same mode. The print layout and static HTML path provide the full profile.

The three labs use local sample data. Route Trace lets visitors select live nodes on the map, undo hops, and watch a packet and its hop log. The Web Response Inspector lets visitors mark evidence on individual lines and compare their review with the source. ChainShield gives visitors a scrubbable graph, replay, temperature readout, and a specific first crossing to log.

| View | Capture |
| --- | --- |
| Code wall and hold control | [Desktop](screenshots/revision-wall.webp) |
| Professional Mode | [Intro](screenshots/revision-professional-intro.webp) · [Desktop profile](screenshots/revision-professional.webp) · [Mobile profile](screenshots/revision-professional-mobile.webp) |
| Lab instruments | [Route map](screenshots/revision-route.webp) · [Response inspector](screenshots/revision-response.webp) · [Shipment timeline](screenshots/revision-shipment.webp) |

All 16 browser tests passed on the revised build. The visual sweep exercised the preview at 1440, 390, 360, and 320 px widths. The editor hold, lab deep links, and Professional Mode also passed under the production subpath. The preview server supports byte ranges for the boot video.

## First private preview

The first private build introduced Quicklook, evidence views, portrait treatments, and three local labs. Its editor startup used the portrait animation that now opens Professional Mode. The acceptance table and measurements below describe that first build.

### Acceptance

| Feature | Implemented | Tested | Evidence |
| --- | --- | --- | --- |
| Intro and editor handoff | Original portrait sequence, Skip, Escape, replay, and manual Enter | Normal and reduced motion, a missing photo, and keyboard entry | [Desktop intro](screenshots/upgrade-desktop-intro.webp) · [Code wall](screenshots/upgrade-desktop-wall.webp) |
| Whoami and editor navigation | Photo, Contour, Halftone, and Trace in the existing editor | Treatment selection, WebGL unavailable, touch navigation, keyboard contact links, file history, saved theme | [Desktop editor](screenshots/upgrade-desktop-editor.webp) · [Mobile editor](screenshots/upgrade-mobile-editor.webp) |
| Case files and evidence | Named contributions and outcomes in case files, EYE evidence register, and status for listed or linked records | Verified EYE state and source links. Checked that listed Oracle record has no invented link | `:e evidence` and the EYE control in Explore Karnataka |
| System guides | WORM hints, EYE inspection, and the opt-in GHOST guide | Checked the WORM toggle, EYE state, and guide triggered by the visitor | `:entities` and `:help` |
| Local investigation lab | Route Trace, Web Response Inspector, and ChainShield Incident, with hints, resets, and progress | Completed all three, checked resets, tested actual keyboard controls and a touch workflow, asserted no outbound requests, and opened the unlocked note | [Desktop lab](screenshots/upgrade-desktop-lab.webp) · [Route Trace](screenshots/upgrade-desktop-route.webp) · [Mobile lab](screenshots/upgrade-mobile-lab.webp) |
| Recruiter Quicklook | Semantic printable page generated from portfolio data. Available from the header, command, direct route, and hash alias | Exercised all entry points, both contact links, mobile layout, print CSS, and JavaScript disabled | [Desktop Quicklook](screenshots/upgrade-desktop-recruiter.webp) · [Mobile Quicklook](screenshots/upgrade-mobile-recruiter.webp) |
| Reduced motion | Static intro, paused portrait, usable guides and labs with immediate results | Playwright defaults to reduced motion. A separate test checks normal motion | [Reduced editor](screenshots/upgrade-reduced-1440-editor.webp) · [Reduced lab](screenshots/upgrade-reduced-1440-lab.webp) · [Reduced Quicklook](screenshots/upgrade-reduced-1440-recruiter.webp) |

### Files

| File | Change |
| --- | --- |
| `index.html` | Neovim portfolio title and direct recruiter hash routing |
| `code-wall.html`, `glimpse.css`, `glimpse.js` | Neovim portfolio mark, Quicklook access, and handoff from the original portrait overlay |
| `site/index.html`, `site/editor.js`, `site/editor.css` | Header shortcuts, new editor files and commands, case mounts, navigation integration, and portrait controls |
| `site/boot.js`, `site/boot.css` | Playback replaced by an original portrait composition and reduced-motion presentation |
| `site/portrait.js` | Existing Canvas layers plus treatments and a photo fallback when the hood layer fails |
| `site/wheel-art.js`, `site/bar.js`, `site/terminal.js` | Artwork for the new files, contextual entity states, and instant mount support for system views |
| `site/system-state.js`, `site/entities.js` | Shared mode and entity states, local lab progress, help, guide, and unlocked note |
| `site/evidence.js` | Normalized evidence records, genuine source links, and EYE inspection |
| `site/lab.js`, `site/lab.css`, `site/labs/*.json` | Three deterministic simulations and their sample data, with HTML controls and text equivalents |
| `site/recruiter/index.html`, `site/recruiter/quicklook.css`, `site/recruiter/portrait.webp`, `assets/fonts/archivo-quicklook.woff` | Static Quicklook layout, small portrait derivative, and a subset of the existing licensed Archivo font |
| `scripts/build-quicklook.mjs`, `scripts/build-site.mjs`, `scripts/build-data.mjs` | Generate Quicklook, validate lab files, version changed assets, and preserve the identity metadata |
| `tests/editor.spec.mjs`, `tests/navigation.spec.mjs`, `playwright.config.mjs` | Feature coverage, updated intro regression, and explicit reduced-motion browser configuration |
| `README.md`, `docs/content-review.md`, `docs/screenshots/upgrade-*` | Navigation, pending evidence, and review captures |

### Build, content, and performance

- The Node static build and all 15 Playwright tests pass. The tests verify the generated `dist` files. The preview viewport sweep covered 1440 × 900, 390 × 844, 360 × 800, 412 × 915, and 844 × 390 landscape.
- The existing portfolio biography, work, and credentials retain their factual claims. The [content review](content-review.md) lists the records awaiting evidence. Lab readings and web responses are clearly marked as samples.
- There are no added runtime or development dependencies. The lab implementation loads when a lab opens. Quicklook runs without JavaScript. Canvas remains the portrait renderer.
- In comparable cold local Chromium runs at 1440 × 900, startup transferred 1,586,550 bytes before and 1,419,025 bytes after. The editor transferred 1,604,913 bytes before and about 1,632,300 bytes after. Initial editor JS grew by about 14.8 KB before HTTP compression. Quicklook transferred about 116 KB and loaded zero bytes of JavaScript.
- The largest startup assets in the preview are the existing 659 KB Archivo font and the 417 KB portrait. Quicklook uses approximately 101 KB of font and 11 KB of portrait data. The replaced boot video was 586 KB.
- One comparable local run observed a 75 ms baseline startup task and a 59 ms preview startup task. Both editors recorded longer tasks during initial render. The preview’s longest recorded editor task in that run was 207 ms. These are single-run observations. Frame rates and real-device Core Web Vitals were not measured.

The next iteration can add approved evidence to the listed credentials and compare editor startup on physical mobile devices.
