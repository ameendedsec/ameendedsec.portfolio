# Rahil Ameen S’s Neovim portfolio

A video boot sequence opens into a Neovim-style editor with a profile, projects, education, GitHub activity, and eight color schemes. Based on Pavan Joshi’s MIT-licensed portfolio template. [Upstream template](https://github.com/pavanjoshi914/dev-portfolio-template) · [License](LICENSE)

## Run locally

With Node 24 installed, build and serve the site.

```sh
npm run build
python3 -m http.server 8767 --directory dist
```

Open `http://localhost:8767/`. The intro plays muted every time you open or reload the portfolio. The editor opens automatically when the video ends. Direct project links open the selected project after the intro. If reduced motion is enabled, the editor appears without the reveal animation. Use **Skip intro** or **Esc** to continue early. Click **intro** in the header or run **:intro** in the editor to replay.

Use **j/k** or the arrow keys to browse, **Enter** to open an item, and **:theme** to choose a color scheme.

## Content and deployment

Edit `portfolio.config.json`, then run `node scripts/build-data.mjs --fetch-github` with an authenticated GitHub CLI to refresh the editor’s public data. Visitors use the committed snapshot.

`npm run build` validates the data and packages the static site in `dist/`. GitHub Actions uploads a production ZIP and publishes when **GitHub Actions** is selected as the Pages source.

[Neovim editor](docs/screenshots/editor.webp) · [Project view](docs/screenshots/project.webp) · [Mobile](docs/screenshots/mobile.webp)
