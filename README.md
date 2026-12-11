# Rahil Ameen S · Neovim portfolio

A personalized copy of [Pavan Joshi’s developer portfolio template](https://github.com/pavanjoshi914/dev-portfolio-template) with an animated code wall, Neovim-style editor, eight color schemes, and a GitHub contribution calendar. The original template is available under the [MIT License](LICENSE).

## Preview

Run `python3 -m http.server 8767`. Open `http://localhost:8767/` for the intro or `http://localhost:8767/site/` to jump to the editor. Use **j/k** or the arrow keys to browse, **Enter** to open an item, and **:theme** for the color schemes.

## Content and deployment

Edit `portfolio.config.json`, then run `node scripts/build-data.mjs --fetch-github` with an authenticated GitHub CLI to refresh the public portfolio data. Site visitors use the committed snapshot and do not need API access.

Run `node scripts/build-site.mjs` to validate the JavaScript and package the static site in `dist/`. The GitHub Actions workflow uploads a ZIP and publishes to Pages when the repository’s Pages source is set to **GitHub Actions**.

[Previous WebGL portfolio source](https://github.com/ameendedsec/ameendedsec.portfolio/tree/43ef4d6)

## Screenshots

[Code wall](docs/screenshots/intro.webp) · [Editor](docs/screenshots/editor.webp) · [Project](docs/screenshots/project.webp) · [Mobile](docs/screenshots/mobile.webp)
