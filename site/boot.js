(() => {
  const url = new URL(location.href);
  const intro = document.querySelector(".boot-intro");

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

    url.searchParams.delete("from-wall");
    history.replaceState(history.state, "", url);
    const replay = document.querySelector(".boot-replay");
    replay.hidden = false;
    replay.addEventListener("click", startIntro);
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) startIntro();
    });
    return;
  }

  if (!url.searchParams.has("startup") || typeof intro.showModal !== "function") return;

  const video = intro.querySelector("video");
  const skip = intro.querySelector(".boot-skip");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let revealTimer;
  let loadingTimer;

  function closeIntro() {
    clearTimeout(revealTimer);
    intro.close();
    delete intro.dataset.revealing;
    document.body.classList.remove("is-boot-revealing");
  }

  function revealCodeWall() {
    if (!intro.open || "revealing" in intro.dataset) return;
    clearTimeout(loadingTimer);
    video.pause();
    if (reduced.matches) {
      closeIntro();
      return;
    }
    intro.dataset.revealing = "";
    document.body.classList.add("is-boot-revealing");
    revealTimer = setTimeout(closeIntro, 650);
  }

  function waitForPlayback() {
    clearTimeout(loadingTimer);
    loadingTimer = setTimeout(revealCodeWall, 6500);
  }

  video.addEventListener("ended", revealCodeWall);
  video.addEventListener("error", revealCodeWall);
  video.addEventListener("waiting", () => {
    if (intro.open && !video.paused) waitForPlayback();
  });
  video.addEventListener("playing", () => clearTimeout(loadingTimer));
  skip.addEventListener("click", revealCodeWall);
  intro.addEventListener("cancel", (event) => {
    event.preventDefault();
    revealCodeWall();
  });
  intro.addEventListener("animationend", (event) => {
    if (event.target === intro && event.animationName === "boot-fade") closeIntro();
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) location.reload();
  });

  intro.showModal();
  video.muted = true;
  video.src = video.dataset.src;
  waitForPlayback();
  video.play().catch(revealCodeWall);
})();
