(() => {
  const landingScene = document.querySelector(".landing-scene");
  const panelSet = document.querySelector(".landing-panels");
  if (!landingScene || !panelSet) return;

  const panels = [...panelSet.querySelectorAll(".panel")];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const speedMultiplier = 1.375;
  const rotationDuration = Math.round(500 / speedMultiplier);
  const expansionDuration = Math.round(420 / speedMultiplier);
  const navigationBuffer = Math.round(60 / speedMultiplier);
  const totalTransitionDuration = rotationDuration + expansionDuration;
  const transitionOverlay = document.querySelector(".transition-overlay");
  const activeFadePreset = "none";
  const fadePresets = {
    none: { works: 0, arcadia: 0, professional: 0 },
    comparison: { works: 1, arcadia: 0.7, professional: 0 },
    "full-black": { works: 1, arcadia: 1, professional: 1 },
  };
  let navigating = false;

  const clipToDivider = (polygon, divider, keptSide) => {
    if (polygon.length === 0) return [];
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

  const smoothStep = (value) => value * value * (3 - 2 * value);

  const bezierPoint = ([start, control1, control2, end], progress) => {
    const inverse = 1 - progress;
    const a = inverse * inverse * inverse;
    const b = 3 * inverse * inverse * progress;
    const c = 3 * inverse * progress * progress;
    const d = progress * progress * progress;
    return [
      a * start[0] + b * control1[0] + c * control2[0] + d * end[0],
      a * start[1] + b * control1[1] + c * control2[1] + d * end[1],
    ];
  };

  const dividerLine = (center, angle) => {
    const halfLength = 150;
    const halfWidth = halfLength * Math.cos(angle);
    const halfHeight = halfLength * Math.sin(angle);
    return [
      [center[0] - halfWidth, center[1] + halfHeight],
      [center[0] + halfWidth, center[1] - halfHeight],
    ];
  };

  const sectionClipsForDividers = (first, second) => {
    const page = [[0, 0], [100, 0], [100, 100], [0, 100]];
    return [
      clipToDivider(page, first, -1),
      clipToDivider(clipToDivider(page, first, 1), second, -1),
      clipToDivider(page, second, 1),
    ];
  };

  const sectionClipsAtRotation = (boundaries, targets, progress) => {
    const eased = smoothStep(progress);
    const angle = (Math.PI / 2) * eased;
    const rotateDivider = (boundary, target) => {
      const start = [50, boundary];
      const end = [target, 50];
      const initialHandle = [50 + (target - 50) * 0.55, boundary];
      const center = bezierPoint([start, initialHandle, end, end], eased);
      return dividerLine(center, angle);
    };
    return sectionClipsForDividers(
      rotateDivider(boundaries[0], targets[0]),
      rotateDivider(boundaries[1], targets[1]),
    );
  };

  const sectionClipsAtSpread = (targets, destinations, progress) => {
    const eased = smoothStep(progress);
    const spreadDivider = (start, end) => {
      const distance = end - start;
      const handle = Math.abs(distance) * 0.28;
      const curve = [
        [start, 50],
        [start + Math.sign(distance) * handle, 50],
        [end - Math.sign(distance) * handle, 50],
        [end, 50],
      ];
      return dividerLine(bezierPoint(curve, eased), Math.PI / 2);
    };
    return sectionClipsForDividers(
      spreadDivider(targets[0], destinations[0]),
      spreadDivider(targets[1], destinations[1]),
    );
  };

  const sectionClipsAtMobileSpread = (boundaries, destinations, progress) => {
    const eased = smoothStep(progress);
    const horizontalDivider = (start, end) => {
      const distance = end - start;
      const handle = Math.abs(distance) * 0.28;
      const curve = [
        [50, start],
        [50, start + Math.sign(distance) * handle],
        [50, end - Math.sign(distance) * handle],
        [50, end],
      ];
      return dividerLine(bezierPoint(curve, eased), 0);
    };
    return sectionClipsForDividers(
      horizontalDivider(boundaries[0], destinations[0]),
      horizontalDivider(boundaries[1], destinations[1]),
    );
  };

  const resetLandingState = () => {
    document.body.classList.remove("is-turning", "is-leaving");
    panelSet.classList.remove("is-turning", "is-expanding", "is-mobile-expanding");
    panels.forEach((panel) => {
      panel.classList.remove("is-selected");
      panel.style.removeProperty("clip-path");
      panel.blur();
    });
    landingScene.style.removeProperty("--transition-image");
    landingScene.style.removeProperty("--transition-position");
    if (transitionOverlay) transitionOverlay.style.removeProperty("opacity");
    navigating = false;
  };

  window.addEventListener("pageshow", resetLandingState);

  const easeInOut = (value) =>
    value < 0.5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2;

  const updateTransitionFade = (elapsed, maximumOpacity = 1) => {
    if (!transitionOverlay) return;
    const progress = Math.max(0, Math.min(1, elapsed / totalTransitionDuration));
    transitionOverlay.style.opacity = String(maximumOpacity * easeInOut(progress));
  };

  const expandMobileAndNavigate = (selectedPanel, boundaries, destinations) => {
    selectedPanel.classList.add("is-selected");
    sectionClipsAtMobileSpread(boundaries, boundaries, 0).forEach((shape, index) => {
      panels[index].style.clipPath = polygonValue(shape);
    });
    panelSet.classList.add("is-turning", "is-mobile-expanding");
    document.body.classList.add("is-turning");

    const startTime = performance.now();
    const tick = (time) => {
      const progress = Math.min(1, (time - startTime) / expansionDuration);
      sectionClipsAtMobileSpread(boundaries, destinations, progress).forEach((shape, index) => {
        panels[index].style.clipPath = polygonValue(shape);
      });
      if (progress < 1) window.requestAnimationFrame(tick);
      else {
        window.setTimeout(() => {
          resetLandingState();
          window.location.assign(selectedPanel.href);
        }, navigationBuffer);
      }
    };
    window.requestAnimationFrame(tick);
  };

  const rotateAndNavigate = (selectedPanel) => {
    const firstStyle = window.getComputedStyle(panels[0]);
    const lastStyle = window.getComputedStyle(panels[2]);
    const firstBoundary = 100 - Number.parseFloat(firstStyle.getPropertyValue("--clip-bottom"));
    const secondBoundary = Number.parseFloat(lastStyle.getPropertyValue("--clip-top"));
    const boundaries = [firstBoundary, secondBoundary];
    const targets = [100 / 3, (100 * 2) / 3];
    const selectedIndex = panels.indexOf(selectedPanel);
    const destinations = selectedIndex === 0
      ? [125, 160]
      : selectedIndex === 1
        ? [-25, 125]
        : [-60, -25];
    const sectionNames = ["works", "arcadia", "professional"];
    const fadeMaximum = fadePresets[activeFadePreset][sectionNames[selectedIndex]];
    const image = selectedPanel.querySelector(".panel__image");
    if (image) {
      landingScene.style.setProperty("--transition-image", `url("${image.getAttribute("src")}")`);
      landingScene.style.setProperty(
        "--transition-position",
        window.getComputedStyle(image).objectPosition,
      );
    }

    if (transitionOverlay) transitionOverlay.style.opacity = "0";
    if (window.matchMedia("(max-width: 720px)").matches) {
      expandMobileAndNavigate(selectedPanel, boundaries, destinations);
      return;
    }

    selectedPanel.classList.add("is-selected");
    sectionClipsAtRotation(boundaries, targets, 0).forEach((shape, index) => {
      panels[index].style.clipPath = polygonValue(shape);
    });
    panelSet.classList.add("is-turning");
    document.body.classList.add("is-turning");

    const startTime = performance.now();
    const tick = (time) => {
      const elapsed = time - startTime;
      const progress = Math.min(1, elapsed / rotationDuration);
      updateTransitionFade(elapsed, fadeMaximum);
      sectionClipsAtRotation(boundaries, targets, progress).forEach((shape, index) => {
        panels[index].style.clipPath = polygonValue(shape);
      });

      if (progress < 1) {
        window.requestAnimationFrame(tick);
        return;
      }

      sectionClipsAtRotation(boundaries, targets, 1).forEach((shape, index) => {
        panels[index].style.clipPath = polygonValue(shape);
      });
      panelSet.classList.add("is-expanding");
      document.body.classList.add("is-leaving");
      const expansionStart = time;
      const fadeExpansion = (frameTime) => {
        const expansionProgress = Math.min(1, (frameTime - expansionStart) / expansionDuration);
        updateTransitionFade(rotationDuration + expansionProgress * expansionDuration, fadeMaximum);
        sectionClipsAtSpread(targets, destinations, expansionProgress).forEach((shape, index) => {
          panels[index].style.clipPath = polygonValue(shape);
        });
        if (expansionProgress < 1) window.requestAnimationFrame(fadeExpansion);
        else {
          window.setTimeout(() => {
            resetLandingState();
            window.location.assign(selectedPanel.href);
          }, navigationBuffer);
        }
      };
      window.requestAnimationFrame(fadeExpansion);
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
