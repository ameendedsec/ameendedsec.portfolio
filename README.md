# Rahil Ameen S’s Neovim portfolio

A video boot sequence opens into a Neovim-style editor with a profile, projects, education, GitHub activity, and eight color schemes. · [License](LICENSE)

## Run locally

With Node 24 installed, build and serve the site.

```sh
npm run build
python3 -m http.server 8767 --directory dist
```

Open `http://localhost:8767/`. The intro video plays muted every time you open or reload the portfolio. The original Neovim code wall boots after the video and waits for you to click **Enter** or press the Enter key. The original zoom animation then opens the editor. Direct project links open the selected project when you enter. **Skip** or **Esc** moves to the code wall early. Move the cursor or drag on the code wall to ripple the ASCII waves. Reduced motion skips the code-wall reveal and the zoom animation. Click **intro** in the header or run **:intro** in the editor to replay.

Use **j/k** or the arrow keys to browse, **Enter** to open an item, and **:theme** to choose a color scheme.

In **whoami**, move over the portrait or swipe across it to reveal the hood. Click, tap or press **Enter** on the portrait to switch the whole image. The lower-right control pauses and resumes the automatic reveal. Reduced motion starts on the photo with playback paused. The contribution chart is in **activity/**.

Waves move through the editor’s dot grid. Dots near the pointer grow and lift slightly, alongside tracking boxes, rays, and viewport coordinates. Tap to show the effect on touch screens. With reduced motion enabled, the grid stays static.

## Content and deployment

Edit `portfolio.config.json`, then run `node scripts/build-data.mjs --fetch-github` with an authenticated GitHub CLI to refresh the editor’s public data. Visitors use the committed snapshot.

`npm run build` validates the data and packages the static site in `dist/`. GitHub Actions uploads a production ZIP and publishes when **GitHub Actions** is selected as the Pages source.

[Neovim editor](docs/screenshots/editor.webp) · [Project view](docs/screenshots/project.webp) · [Mobile](docs/screenshots/mobile.webp)
