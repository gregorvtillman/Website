(() => {
  const landingScene = document.querySelector(".landing-scene");
  const panelSet = document.querySelector(".landing-panels");
  if (!landingScene || !panelSet) return;

  const panels = [...panelSet.querySelectorAll(".panel")];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rotationDuration = 500;
  const expansionDuration = 420;
  let navigating = false;

  const currentFrame = (panel) => {
    const style = window.getComputedStyle(panel);
    const percent = (property) => Number.parseFloat(style.getPropertyValue(property)) || 0;
    const top = percent("--clip-top");
    const right = percent("--clip-right");
    const bottom = percent("--clip-bottom");
    const left = percent("--clip-left");
    return [
      [left, top],
      [100 - right, top],
      [100 - right, 100 - bottom],
      [left, 100 - bottom],
    ];
  };

  const frameAtAngle = (frame, angle) => {
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    const points = frame.map(([x, y]) => {
      const dx = x - 50;
      const dy = y - 50;
      const rotatedX = Math.max(0, Math.min(100, 50 + dx * cosine + dy * sine));
      const rotatedY = Math.max(0, Math.min(100, 50 - dx * sine + dy * cosine));
      return `${rotatedX.toFixed(4)}% ${rotatedY.toFixed(4)}%`;
    });
    return `polygon(${points.join(", ")})`;
  };

  const easeInOut = (value) =>
    value < 0.5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2;

  const rotateAndNavigate = (selectedPanel) => {
    const frames = panels.map(currentFrame);
    const image = selectedPanel.querySelector(".panel__image");
    if (image) {
      landingScene.style.setProperty("--transition-image", `url("${image.getAttribute("src")}")`);
    }

    selectedPanel.classList.add("is-selected");
    panels.forEach((panel, index) => {
      panel.style.clipPath = frameAtAngle(frames[index], 0);
    });
    panelSet.classList.add("is-turning");
    document.body.classList.add("is-turning");

    const startTime = performance.now();
    const tick = (time) => {
      const progress = Math.min(1, (time - startTime) / rotationDuration);
      const angle = (Math.PI / 2) * easeInOut(progress);
      panels.forEach((panel, index) => {
        panel.style.clipPath = frameAtAngle(frames[index], angle);
      });

      if (progress < 1) {
        window.requestAnimationFrame(tick);
        return;
      }

      panels.forEach((panel, index) => {
        panel.style.clipPath = frameAtAngle(frames[index], Math.PI / 2);
      });
      panelSet.classList.add("is-expanding");
      document.body.classList.add("is-leaving");
      window.requestAnimationFrame(() => {
        selectedPanel.style.clipPath = "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)";
      });

      window.setTimeout(() => {
        window.location.assign(selectedPanel.href);
      }, expansionDuration + 60);
    };

    window.requestAnimationFrame(tick);
  };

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
      rotateAndNavigate(panel);
    });
  });
})();

