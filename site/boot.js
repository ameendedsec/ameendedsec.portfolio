(() => {
  const url = new URL(location.href);
  const intro = document.querySelector(".boot-intro");
  if (url.hash === "#recruiter") {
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

  const photo = intro.querySelector("img[data-src]");
  const skip = intro.querySelector(".boot-skip");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let timer;

  function closeIntro() {
    clearTimeout(timer);
    if (!intro.open) return;
    intro.close();
    document.querySelector(".enter")?.focus({ preventScroll: true });
  }

  function handoff() {
    if (reduced.matches) {
      closeIntro();
      return;
    }
    intro.dataset.revealing = "";
    timer = setTimeout(closeIntro, 220);
  }

  skip.addEventListener("click", closeIntro);
  intro.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeIntro();
  });
  intro.showModal();
  if (photo) {
    photo.addEventListener("error", () => { intro.dataset.photoUnavailable = ""; }, { once: true });
    photo.src = photo.dataset.src;
  }
  timer = setTimeout(handoff, reduced.matches ? 580 : 2380);
})();
