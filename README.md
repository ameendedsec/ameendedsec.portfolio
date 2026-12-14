# Rahil Ameen S · Neovim Portfolio

A portfolio for a cybersecurity student at REVA University in Bengaluru. It opens like a terminal session and organizes projects, skills, certifications, and achievements as files in a Neovim inspired editor.

[Open the live portfolio](https://ameendedsec.github.io/ameendedsec.portfolio/)

![Photocopy theme with the whoami portrait and scroll wheel](docs/screenshots/editor.webp)

## Explore the portfolio

1. The portfolio opens with the original boot clip. Select the skip icon or press **Esc** to go straight to the code wall.
2. Move the pointer or drag across the code wall to disturb the ASCII waves. Hold **Enter** or press and hold the control on a touch screen to dive into the editor. Release early to rewind the eye and zoom.
3. Scroll or drag the project wheel to browse. Use **↑/↓** or **j/k** with the wheel focused, then press **Enter** to open a file. On mobile, tap **Browse files** to open the wheel. Back and Forward revisit files you open. The eye prints the text one character at a time and follows the caret. Scrolling manually takes control of the viewport.
4. In **whoami**, move or swipe across the portrait to reveal the hood. Click, tap, or press **Enter** with the portrait focused to switch the full image. The pause control stops the automatic reveal and moving contour lines.
5. Open **Professional Mode** for an illustrated, printable profile. In **lab/**, plot packet routes, mark findings in a sample response, and scrub a shipment timeline. **evidence.md** records the sources linked to the case files.
6. Open **themes/** or type `:theme` to browse palettes. Toggle **WORM** in the status bar or type `:intro` to replay the opening.

[Code wall](docs/screenshots/intro.webp) · [Project page](docs/screenshots/project.webp) · [Mobile layout](docs/screenshots/mobile.webp)

### Editor commands

Press **:** and type a command, then press **Enter**.

| Command | Opens or changes |
| --- | --- |
| `:e whoami` | Biography, portrait, links, and account summary |
| `:e contact.md` | Contact links for LinkedIn and GitHub |
| `:e chainshield-ai-2.0` | Team Stardust’s cold chain risk prototype |
| `:e explore-karnataka` | Karnataka travel guide project |
| `:e skills.md` | Skills profile |
| `:e certifications.md` | Certificate records |
| `:e achievements.md` | Achievements profile |
| `:e work` | Education and project timeline |
| `:e stack` | Languages and tools from the portfolio snapshot |
| `:e activity` | Contribution chart and activity notes |
| `:theme newsprint` | Applies a color scheme by name |
| `:professional` or `:recruiter` | Opens Professional Mode |
| `:e evidence` | Portfolio records and linked evidence |
| `:lab` | Route Trace, Web Response Inspector, and ChainShield Incident |
| `:entities` | WORM, EYE, and GHOST guide |
| `:help` | Navigation and commands |

These commands are part of the browser interface. They open portfolio views and apply settings.

## Color schemes

Photocopy is the default. Each scheme also colors the illustrated wheel cards, portrait contours, ASCII waves, and editor controls. The editor saves your selected scheme in browser storage.

| Scheme | Background | Text | Accent |
| --- | --- | --- | --- |
| Photocopy | `#10100F` | `#E7E3D8` | `#BBA478` |
| Blueprint | `#111A20` | `#D8E2E7` | `#8FB3C4` |
| Darkroom | `#191513` | `#E7DBCE` | `#CE957D` |
| Newsprint | `#E8E2D4` | `#262520` | `#854638` |

Blackmoney, Paper, Sora, Circuit, Amber, Indigo, Crimson, and Slate are also available.

## Run locally

Install **Node.js 24** and **Python 3**, then run these commands from the repository root.

```bash
npm run build
python3 -m http.server 8767 --directory dist
```

Open <http://localhost:8767/>. The build uses Node’s standard library and copies the production files into `dist/`. A static HTTP server lets the browser load the JavaScript modules and JSON data. You can also use another static server.

Run the browser tests after building.

```bash
npm ci
npx playwright install chromium
npm test
```

## Architecture and tech stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Interface | HTML, CSS, JavaScript modules | Boot dialog, editor layout, keyboard commands, and mobile navigation |
| Graphics | Canvas 2D and CSS | ASCII waves, tracking rays and dots, portrait compositing, and generated wheel illustrations |
| Data | JSON and optional GitHub CLI | Portfolio content and checked in snapshots of public repository activity |
| Build | Node.js | Validates data and assets and packages a static website |
| Deployment | GitHub Actions and GitHub Pages | Builds and publishes the site from `main` |

The site runs as static files in the browser. The ASCII waves and circuit background are original Canvas implementations. The build uses the checked in snapshots and runs without a GitHub token or React Bits license.

### Main files

| File or directory | Purpose |
| --- | --- |
| `index.html`, `code-wall.html` | Public entry point and pre-editor screen |
| `glimpse.js`, `glimpse.css` | Code wall rendering, theme picker, and Enter transition |
| `site/boot.js`, `site/boot.css` | Editor video, Professional Mode portrait intro, and Skip |
| `site/editor.js`, `site/terminal.js` | File navigation, routing, command handling, and rendered output |
| `site/wheel.js`, `site/wheel-art.js` | Scroll wheel interaction and theme aware illustrations |
| `site/portrait.js` | Interactive photo, hood reveal, and background playback |
| `site/lab.js`, `site/labs/` | Deterministic local investigations and learning feedback |
| `site/evidence.js`, `site/entities.js`, `site/system-state.js` | Evidence records, optional guides, and lab progress |
| `site/recruiter/`, `scripts/build-quicklook.mjs` | Generated, printable Professional Mode with no runtime JavaScript |
| `site/ascii-waves.js`, `site/circuit-background.js` | Separate backgrounds for the code wall and editor |
| `portfolio.config.json` | Source for the bio, projects, links, and profile records |
| `site/content.json`, `wall.json`, `themes.json` | Data the browser reads to render the editor and code wall |
| `github-snapshot.json`, `site/months.json`, `site/stack.json` | Public activity and technology snapshots used in the editor |
| `scripts/build-data.mjs`, `scripts/build-site.mjs` | Generate data and package the site |
| `.github/workflows/pages.yml` | Build and deploy workflow |

The site supports mouse, touch, and keyboard navigation. The system’s reduced motion preference keeps the backgrounds still, starts the portrait with playback paused, and shortens the code wall reveal and transition.

## Update content and deploy

- **Content.** Edit `portfolio.config.json` and run `node scripts/build-data.mjs` to regenerate static content using the offline defaults. Review the generated JSON before committing.
- **GitHub activity.** With an authenticated GitHub CLI, run `node scripts/build-data.mjs --fetch-github` to refresh public repository and contribution data as well as the code wall snippets. The browser reads the committed files.
- **Palettes.** Edit the theme definitions in `scripts/build-data.mjs` and run `node scripts/build-data.mjs --themes-only` to update the palettes and swatch artwork without refreshing the portfolio snapshot.
- **Deploy.** Run `npm run build` before pushing. The workflow on `main` uploads `dist/` as the production build and publishes it to Pages. The repository’s **Settings → Pages → Source** is set to **GitHub Actions**. The Actions run shows the deploy status and provides the production artifact.

[Upgrade audit and captures](docs/upgrade-audit.md) · [MIT license](LICENSE)
