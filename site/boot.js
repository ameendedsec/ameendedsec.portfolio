(() => {
  const intro = document.querySelector(".boot-intro");
  if (typeof intro.showModal !== "function") return;

  const video = intro.querySelector("video");
  const skip = intro.querySelector(".boot-skip");
  const replay = document.querySelector(".boot-replay");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const sessionKey = "ameendedsec.boot-video";
  let revealTimer;
  let loadingTimer;
  let playAttempt = 0;

  function closeIntro() {
    clearTimeout(revealTimer);
    intro.close();
    delete intro.dataset.revealing;
    document.body.classList.remove("is-boot-revealing");
  }

  function revealEditor() {
    if (!intro.open || "revealing" in intro.dataset) return;
    ++playAttempt;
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
    loadingTimer = setTimeout(revealEditor, 6500);
  }

  function playIntro() {
    if (intro.open) return;
    const attempt = ++playAttempt;
    intro.showModal();
    video.muted = true;
    if (video.error || !video.hasAttribute("src")) {
      video.src = "assets/boot-animation.mp4";
    } else {
      video.currentTime = 0;
    }
    waitForPlayback();
    video.play().catch(() => {
      if (attempt === playAttempt) revealEditor();
    });
  }

  video.addEventListener("ended", revealEditor);
  video.addEventListener("error", revealEditor);
  video.addEventListener("waiting", () => {
    if (intro.open && !video.paused) waitForPlayback();
  });
  video.addEventListener("playing", () => clearTimeout(loadingTimer));
  skip.addEventListener("click", revealEditor);
  intro.addEventListener("cancel", (event) => {
    event.preventDefault();
    revealEditor();
  });
  intro.addEventListener("animationend", (event) => {
    if (event.target === intro && event.animationName === "boot-fade") closeIntro();
  });
  replay.hidden = false;
  replay.addEventListener("click", playIntro);

  if (location.hash || reduced.matches) return;
  try {
    if (sessionStorage.getItem(sessionKey)) return;
    sessionStorage.setItem(sessionKey, "seen");
  } catch {
    // The intro still works when storage is disabled.
  }
  playIntro();
})();
