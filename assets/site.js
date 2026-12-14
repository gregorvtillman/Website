(() => {
  const landingScene = document.querySelector(".landing-scene");
  const panelSet = document.querySelector(".landing-panels");
  if (!landingScene || !panelSet) return;

  const panels = [...panelSet.querySelectorAll(".panel")];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const speedMultiplier = 1.75;
  const rotationDuration = Math.round(500 / speedMultiplier);
  const expansionDuration = Math.round(420 / speedMultiplier);
  const navigationBuffer = Math.round(60 / speedMultiplier);
  const totalTransitionDuration = rotationDuration + expansionDuration;
  const transitionOverlay = document.querySelector(".transition-overlay");
  let navigating = false;

  const clipToDivider = (polygon, divider, keptSide) => {
    const [start, end] = divider;
    const sideOfLine = ([x, y]) =>
      keptSide * ((end[0] - start[0]) * (y - start[1]) - (end[1] - start[1]) * (x - start[0]));
    const output = [];
    let previous = polygon[polygon.length - 1];
    let previousSide = sideOfLine(previous);

    polygon.forEach((current) => {
      const currentSide = sideOfLine(current);
      const previousInside = previousSide >= -1e-7;
      const currentInside = currentSide >= -1e-7;

      if (previousInside !== currentInside) {
        const ratio = previousSide / (previousSide - currentSide);
        output.push([
          previous[0] + (current[0] - previous[0]) * ratio,
          previous[1] + (current[1] - previous[1]) * ratio,
        ]);
      }
      if (currentInside) output.push(current);
      previous = current;
      previousSide = currentSide;
    });

    return output;
  };

  const polygonValue = (points) =>
    `polygon(${points.map(([x, y]) => `${x.toFixed(4)}% ${y.toFixed(4)}%`).join(", ")})`;

  const sectionClipsAtAngle = (boundaries, angle) => {
    const canonical = [100 / 3, (100 * 2) / 3];
    const turnProgress = angle / (Math.PI / 2);
    const rotateDivider = (y, finalPosition) => {
      const pivotX = 50 + (finalPosition - y) * turnProgress;
      const pivot = [pivotX, 50];
      const rotateAroundPivot = ([x, pointY]) => {
        const cosine = Math.cos(angle);
        const sine = Math.sin(angle);
        const dx = x - pivot[0];
        const dy = pointY - pivot[1];
        return [
          pivot[0] + dx * cosine + dy * sine,
          pivot[1] - dx * sine + dy * cosine,
        ];
      };
      return [rotateAroundPivot([0, y]), rotateAroundPivot([100, y])];
    };
    const first = rotateDivider(boundaries[0], canonical[0]);
    const second = rotateDivider(boundaries[1], canonical[1]);
    const page = [[0, 0], [100, 0], [100, 100], [0, 100]];
    return [
      clipToDivider(page, first, -1),
      clipToDivider(clipToDivider(page, first, 1), second, -1),
      clipToDivider(page, second, 1),
    ];
  };

  const easeInOut = (value) =>
    value < 0.5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2;

  const updateTransitionFade = (elapsed) => {
    if (!transitionOverlay) return;
    const progress = Math.max(0, Math.min(1, elapsed / totalTransitionDuration));
    transitionOverlay.style.opacity = String(easeInOut(progress));
  };

  const rotateAndNavigate = (selectedPanel) => {
    const firstStyle = window.getComputedStyle(panels[0]);
    const lastStyle = window.getComputedStyle(panels[2]);
    const firstBoundary = 100 - Number.parseFloat(firstStyle.getPropertyValue("--clip-bottom"));
    const secondBoundary = Number.parseFloat(lastStyle.getPropertyValue("--clip-top"));
    const boundaries = [firstBoundary, secondBoundary];
    const image = selectedPanel.querySelector(".panel__image");
    if (image) {
      landingScene.style.setProperty("--transition-image", `url("${image.getAttribute("src")}")`);
      landingScene.style.setProperty(
        "--transition-position",
        window.getComputedStyle(image).objectPosition,
      );
    }

    if (transitionOverlay) transitionOverlay.style.opacity = "0";
    selectedPanel.classList.add("is-selected");
    sectionClipsAtAngle(boundaries, 0).forEach((shape, index) => {
      panels[index].style.clipPath = polygonValue(shape);
    });
    panelSet.classList.add("is-turning");
    document.body.classList.add("is-turning");

    const startTime = performance.now();
    const tick = (time) => {
      const elapsed = time - startTime;
      const progress = Math.min(1, elapsed / rotationDuration);
      const angle = (Math.PI / 2) * easeInOut(progress);
      updateTransitionFade(elapsed);
      sectionClipsAtAngle(boundaries, angle).forEach((shape, index) => {
        panels[index].style.clipPath = polygonValue(shape);
      });

      if (progress < 1) {
        window.requestAnimationFrame(tick);
        return;
      }

      sectionClipsAtAngle(boundaries, Math.PI / 2).forEach((shape, index) => {
        panels[index].style.clipPath = polygonValue(shape);
      });
      panelSet.classList.add("is-expanding");
      document.body.classList.add("is-leaving");
      const expansionStart = time;
      const fadeExpansion = (frameTime) => {
        const expansionProgress = Math.min(1, (frameTime - expansionStart) / expansionDuration);
        updateTransitionFade(rotationDuration + expansionProgress * expansionDuration);
        if (expansionProgress < 1) window.requestAnimationFrame(fadeExpansion);
        else {
          window.setTimeout(() => {
            window.location.assign(selectedPanel.href);
          }, navigationBuffer);
        }
      };
      window.requestAnimationFrame(fadeExpansion);
      window.requestAnimationFrame(() => {
        selectedPanel.style.clipPath = "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)";
      });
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
