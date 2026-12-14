(() => {
  const panelSet = document.querySelector(".landing-panels");
  if (!panelSet) return;

  const panels = [...panelSet.querySelectorAll(".panel")];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
      panel.classList.add("is-selected");
      panelSet.classList.add("is-turning");

      window.setTimeout(() => {
        panelSet.classList.add("is-expanding");
      }, 520);

      window.setTimeout(() => {
        window.location.assign(panel.href);
      }, 1060);
    });
  });
})();

