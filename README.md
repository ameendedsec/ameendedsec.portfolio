# AMEEN_S — The Digital Underground

Rahil Ameen S’s portfolio opens with a monochrome photocopy transmission that tears into an interactive WebGL rooftop. The Neovim editor holds the profile, projects, education, activity, and themes. It is based on Pavan Joshi’s MIT-licensed portfolio template. [Upstream template](https://github.com/pavanjoshi914/dev-portfolio-template) · [License](LICENSE)

## Run locally

With Node 24 installed, run:

```sh
npm ci
npm run build
python3 -m http.server 8767 --directory dist
```

Open `http://localhost:8767/` for the rooftop and intro, `/site/` for the Neovim editor, or `/code-wall.html` for the code wall. In the editor, use **j/k** or the arrow keys to browse, **Enter** to open an item, and **:theme** to choose a color scheme.

The intro plays once per browser session. Use **Settings → Replay intro** to watch it again and **Settings → Intro sound** to enable the synthesized cues. The progress meter tracks artwork, portrait, renderer, and rooftop readiness. Reduced-motion visitors go straight to the rooftop and can replay a static version. A static rooftop and the portfolio links are available without WebGL.

## Content and deployment

Edit `portfolio.config.json`, then run `node scripts/build-data.mjs --fetch-github` with an authenticated GitHub CLI to refresh the editor’s public data. Visitors use the committed snapshot.

`npm run build` validates the data and packages the static site with the bundled intro and rooftop. GitHub Actions uploads a production ZIP and publishes when **GitHub Actions** is selected as the Pages source. Assets are relative to the repository subpath.

## Screenshots

[Transmission](docs/screenshots/transmission.webp) · [Ink handoff](docs/screenshots/ink-handoff.webp) · [Rooftop](docs/screenshots/rooftop.webp) · [Mobile sequence](docs/screenshots/transmission-mobile.webp) · [Neovim editor](docs/screenshots/editor.webp)
