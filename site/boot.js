(() => {
  const url = new URL(location.href);
  const intro = document.querySelector(".boot-intro");
  const professional = intro?.dataset.mode === "professional";
  if (!professional && url.hash === "#recruiter") {
    location.replace(new URL(intro ? "./site/recruiter/" : "./recruiter/", url));
    return;
  }

  if (!intro) {
    const startIntro = () => {
      const wall = new URL("../code-wall.html", location.href);
      wall.search = location.search;
      wall.searchParams.set("startup", "1");
      wall.hash = location.hash;
      location.replace(wall);
    };

    if (!url.searchParams.has("from-wall")) {
      startIntro();
      return;
    }

    // Prevent a flash of the plain HTML fallback during the route change.
    document.documentElement.classList.add("editor-loading");
    const restoreSummary = () => document.documentElement.classList.remove("editor-loading");
    setTimeout(() => {
      if (!document.documentElement.classList.contains("editor-initializing")) restoreSummary();
    }, 2400);
    window.addEventListener("unhandledrejection", () => {
      if (document.documentElement.classList.contains("editor-loading")) restoreSummary();
    });
    window.addEventListener("error", (event) => {
      if (event.target?.matches?.('script[type="module"]') || event.filename?.includes("editor.js")) restoreSummary();
    }, true);
    url.searchParams.delete("from-wall");
    history.replaceState(history.state, "", url);
    document.addEventListener("replay-intro", () => {
      const wall = new URL("../code-wall.html?startup=1", location.href);
      wall.hash = location.hash;
      location.assign(wall);
    });
    return;
  }

  const entry = document.querySelector(".enter");
  if (entry) {
    entry.dataset.loading = "";
    document.addEventListener("error", (event) => {
      if (!event.target?.matches?.("script[data-code-wall]")) return;
      delete entry.dataset.loading;
      entry.setAttribute("aria-label", "Open portfolio");
      entry.querySelector(".hold-key").textContent = "Open portfolio";
      entry.querySelector(".hold-touch").textContent = "Open portfolio";
    }, true);
  }
  if (typeof intro.showModal !== "function") return;
  if (professional ? (url.hash || url.searchParams.get("intro") === "0") : !url.searchParams.has("startup")) return;

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const video = intro.querySelector("video");
  const photo = intro.querySelector("img[data-src]");
  const skip = intro.querySelector(".boot-skip");
  let timer;

  function closeIntro() {
    clearTimeout(timer);
    if (!intro.open) return;
    video?.pause();
    intro.close();
    document.querySelector(professional ? "#dossier" : ".enter")?.focus({ preventScroll: true });
  }

  function handoff(interactive = false) {
    if (intro.hasAttribute("data-revealing")) return;
    clearTimeout(timer);
    if (reduced.matches) {
      closeIntro();
      return;
    }
    intro.dataset.revealing = "";
    intro.dispatchEvent(new Event("boot-handoff"));
    timer = setTimeout(closeIntro, interactive === true ? 180 : 240);
  }

  skip.addEventListener("click", () => handoff(true));
  intro.addEventListener("cancel", (event) => {
    event.preventDefault();
    handoff(true);
  });
  if (video && reduced.matches) return;
  intro.showModal();
  // Keep the skip icon collapsed until the visitor hovers or tabs to it.
  intro.focus({ preventScroll: true });
  if (video) {
    function waitForPlayback() {
      if (intro.hasAttribute("data-revealing")) return;
      clearTimeout(timer);
      timer = setTimeout(handoff, 4500);
    }
    video.addEventListener("playing", () => {
      if (!intro.hasAttribute("data-revealing")) clearTimeout(timer);
    });
    video.addEventListener("waiting", waitForPlayback);
    video.addEventListener("ended", handoff, { once: true });
    video.addEventListener("error", handoff, { once: true });
    video.src = video.dataset.src;
    waitForPlayback();
    video.play().catch(() => handoff());
  } else if (photo) {
    photo.addEventListener("error", () => { intro.dataset.photoUnavailable = ""; }, { once: true });
    photo.src = photo.dataset.src;
    timer = setTimeout(handoff, reduced.matches ? 280 : 2300);
  }
})();
