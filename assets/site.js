(() => {
  const panelSet = document.querySelector(".landing-panels");
  if (!panelSet) return;

  const panels = [...panelSet.querySelectorAll(".panel")];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const transitionDuration = 230;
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
      document.body.classList.add("is-leaving");
      window.setTimeout(() => {
        window.location.assign(panel.href);
      }, transitionDuration);
    });
  });
})();

