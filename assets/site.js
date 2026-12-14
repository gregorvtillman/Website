(() => {
  const landingScene = document.querySelector(".landing-scene");
  const panelSet = document.querySelector(".landing-panels");
  if (!landingScene || !panelSet) return;

  const panels = [...panelSet.querySelectorAll(".panel")];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rotationDuration = 500;
  const expansionDuration = 420;
  const transitionDuration = rotationDuration + expansionDuration + 40;
  let navigating = false;

  panels.forEach((panel) => {
    panel.addEventListener("click", (event) => {
      if (
        navigating ||
        reducedMotion ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      event.preventDefault();
      navigating = true;
      const image = panel.querySelector(".panel__image");
      if (image) {
        landingScene.style.setProperty("--transition-image", `url("${image.getAttribute("src")}")`);
      }
      panel.classList.add("is-selected");
      panelSet.classList.add("is-turning");
      document.body.classList.add("is-turning");
      window.setTimeout(() => {
        panelSet.classList.add("is-expanding");
        document.body.classList.add("is-leaving");
      }, rotationDuration);
      window.setTimeout(() => {
        window.location.assign(panel.href);
      }, transitionDuration);
    });
  });
})();

