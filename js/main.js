const heroVideo = document.querySelector(".hero-media video");
if (heroVideo && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  heroVideo.removeAttribute("autoplay");
  heroVideo.pause();
}

const bar = document.querySelector(".bar");
const heroStage = document.querySelector(".hero-stage");
const brandMark = document.querySelector(".brand-mark");
const heroMedia = document.querySelector(".hero-media");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const lenis = new Lenis({
  autoRaf: true,
  anchors: true,
  allowNestedScroll: true,
  naiveDimensions: true,
  stopInertiaOnNavigate: true,
});

if (bar && document.body.classList.contains("home")) {
  if (heroStage && brandMark && heroMedia && !reduceMotion) {
    document.body.classList.add("has-hero-scroll");

    let fontSize = 1;
    let dockScale = 0.2;
    let headerMid = 40;
    let frame = 0;
    const iconButtons = [...bar.querySelectorAll(".icon-btn")];
    const menuButton = document.querySelector("[data-menu-open]");
    const lightMark = brandMark.querySelector(".brand-mark-light");
    const risePhrases = [...document.querySelectorAll(".hero-copy [data-rise]")];
    const videoBudgetRatio = 1.184;

    const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
    const lerp = (from, to, t) => from + (to - from) * t;
    const easeInOut = (t) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const measure = () => {
      fontSize = parseFloat(getComputedStyle(brandMark).fontSize) || 1;
      headerMid = bar.offsetHeight / 2;
      const root = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const side = parseFloat(getComputedStyle(bar).paddingLeft || 16) + 12;
      const available = Math.max(120, window.innerWidth - side * 2);
      const fitted = available / Math.max(brandMark.scrollWidth, 1);
      dockScale = Math.min((root * 1.7) / fontSize, fitted);
    };

    const render = () => {
      frame = 0;
      const scrollable = heroStage.offsetHeight - window.innerHeight;
      const scrolled = clamp(-heroStage.getBoundingClientRect().top, 0, Math.max(scrollable, 0));
      const videoBudget = window.innerHeight * videoBudgetRatio;
      const videoT = clamp(scrolled / videoBudget, 0, 1);
      const textBudget = Math.max(1, scrollable - videoBudget);
      const textT = clamp((scrolled - videoBudget) / textBudget, 0, 1);
      const secondIn = textT >= 0.46;
      risePhrases[0]?.classList.toggle("is-in", textT >= 0.04);
      risePhrases[0]?.classList.toggle("is-out", secondIn);
      risePhrases[1]?.classList.toggle("is-in", secondIn);
      let videoScale = 1;
      let videoY = 0;
      let videoRadius = 0;
      if (videoT < 0.28) {
        const t = easeInOut(videoT / 0.28);
        videoScale = lerp(1, 0.86, t);
        videoRadius = lerp(0, 2.75, t);
      } else {
        const t = easeInOut((videoT - 0.28) / 0.72);
        videoScale = lerp(0.86, 0.78, t);
        videoY = lerp(0, -108, t);
        videoRadius = 2.75;
      }
      const videoGone = videoY + videoScale * 100 <= 0;

      heroMedia.style.setProperty("--video-scale", videoScale.toFixed(4));
      heroMedia.style.setProperty("--video-y", `${videoY.toFixed(2)}vh`);
      heroMedia.style.setProperty("--video-opacity", videoGone ? "0" : "1");
      heroMedia.style.setProperty("--video-radius", `${videoRadius.toFixed(3)}rem`);

      // Follow the video upward, but lag so the video pulls ahead sooner.
      // The logo's fastest rate stays under the video's (0.62 * 1.35 < 1).
      const dockTarget = headerMid - window.innerHeight / 2;
      const riseAmount = videoY === 0 ? 0 : clamp(-videoY / 108, 0, 1);
      const follow = (-108 / 100) * window.innerHeight * Math.pow(riseAmount, 1.35) * 0.62;
      const arrived = dockTarget === 0 ? 1 : clamp(follow / dockTarget, 0, 1);
      const shift = dockTarget * arrived;
      const logoScaleT = easeInOut(arrived);
      brandMark.style.setProperty("--mark-y", `${shift.toFixed(2)}px`);
      brandMark.style.setProperty("--mark-scale", lerp(1, dockScale, logoScaleT).toFixed(4));

      if (lightMark) {
        const text = brandMark.getBoundingClientRect();
        const video = heroMedia.getBoundingClientRect();
        const scaleX = text.width / brandMark.offsetWidth || 1;
        const scaleY = text.height / brandMark.offsetHeight || 1;
        const overlaps =
          !videoGone &&
          video.bottom > text.top &&
          video.top < text.bottom &&
          video.right > text.left &&
          video.left < text.right;
        if (!overlaps) {
          lightMark.style.setProperty("--mark-clip", "100%");
        } else {
          const top = Math.max(0, (video.top - text.top) / scaleY);
          const right = Math.max(0, (text.right - video.right) / scaleX);
          const bottom = Math.max(0, (text.bottom - video.bottom) / scaleY);
          const left = Math.max(0, (video.left - text.left) / scaleX);
          lightMark.style.setProperty(
            "--mark-clip",
            `${top.toFixed(2)}px ${right.toFixed(2)}px ${bottom.toFixed(2)}px ${left.toFixed(2)}px`
          );
        }
      }

      const heroGone = heroStage.getBoundingClientRect().bottom <= bar.offsetHeight + 1;
      const videoRect = heroMedia.getBoundingClientRect();
      const covers = (button) => {
        const box = button.getBoundingClientRect();
        const x = box.left + box.width / 2;
        const y = box.top + box.height / 2;
        return x >= videoRect.left && x <= videoRect.right && y >= videoRect.top && y <= videoRect.bottom;
      };
      const buttonsOnVideo = !videoGone && iconButtons.every(covers);
      bar.classList.toggle("is-on-paper", !heroGone && !buttonsOnVideo);
      bar.classList.toggle("is-solid", heroGone);
      if (menuButton) menuButton.classList.toggle("is-on-paper", videoGone || !covers(menuButton));

      if (heroVideo) {
        if (videoGone) heroVideo.pause();
        else if (heroVideo.paused) heroVideo.play().catch(() => {});
      }
    };

    const requestRender = () => {
      if (frame) return;
      frame = requestAnimationFrame(render);
    };

    measure();
    render();
    document.fonts?.ready.then(() => {
      measure();
      render();
    });
    window.addEventListener("scroll", requestRender, { passive: true });
    window.addEventListener("resize", () => {
      measure();
      requestRender();
    });
  } else {
    const menuButton = document.querySelector("[data-menu-open]");
    const syncBar = () => {
      bar.classList.toggle("is-solid", window.scrollY > 24);
      if (!menuButton) return;
      const videoRect = heroMedia?.getBoundingClientRect();
      const box = menuButton.getBoundingClientRect();
      const x = box.left + box.width / 2;
      const y = box.top + box.height / 2;
      const onVideo =
        !!videoRect &&
        y >= videoRect.top &&
        y <= videoRect.bottom &&
        x >= videoRect.left &&
        x <= videoRect.right;
      menuButton.classList.toggle("is-on-paper", !onVideo);
    };
    syncBar();
    window.addEventListener("scroll", syncBar, { passive: true });
    window.addEventListener("resize", syncBar);
  }
}

const menu = document.querySelector("[data-menu]");
const openButton = document.querySelector("[data-menu-open]");
const closeButton = document.querySelector("[data-menu-close]");
let menuHideTimer = 0;
let menuFrame = 0;

function revealClose() {
  if (!closeButton || openButton?.getAttribute("aria-expanded") !== "true") return;
  if (closeButton.classList.contains("is-visible")) return;
  closeButton.hidden = false;
  requestAnimationFrame(() => {
    if (openButton.getAttribute("aria-expanded") !== "true") return;
    closeButton.classList.add("is-visible");
    closeButton.focus({ preventScroll: true });
  });
}

function hideClose() {
  if (!closeButton) return;
  closeButton.classList.remove("is-visible");
}

function finishClose(restoreFocus) {
  if (!menu || !openButton) return;
  if (openButton.getAttribute("aria-expanded") === "true") return;
  menu.hidden = true;
  openButton.classList.remove("is-open");
  if (restoreFocus) openButton.focus({ preventScroll: true });
}

function setMenu(open, restoreFocus) {
  if (!menu || !openButton) return;
  window.clearTimeout(menuHideTimer);
  cancelAnimationFrame(menuFrame);
  const expanded = openButton.getAttribute("aria-expanded") === "true";
  if (open === expanded && menu.classList.contains("is-open") === open) return;

  openButton.setAttribute("aria-expanded", String(open));

  if (open) {
    hideClose();
    menu.hidden = false;
    if (reduceMotion) {
      openButton.classList.add("is-open");
      menu.classList.add("is-open");
      revealClose();
      return;
    }
    menu.classList.remove("is-open");
    menuFrame = requestAnimationFrame(() => {
      menuFrame = requestAnimationFrame(() => {
        if (openButton.getAttribute("aria-expanded") !== "true") return;
        openButton.classList.add("is-open");
        menu.classList.add("is-open");
      });
    });
    menuHideTimer = window.setTimeout(revealClose, 540);
    return;
  }

  const closeWasVisible = closeButton?.classList.contains("is-visible");
  hideClose();
  const shrink = () => {
    if (closeButton) closeButton.hidden = true;
    menu.classList.remove("is-open");
    if (reduceMotion) finishClose(restoreFocus);
    else menuHideTimer = window.setTimeout(() => finishClose(restoreFocus), 520);
  };
  if (closeWasVisible && !reduceMotion) menuHideTimer = window.setTimeout(shrink, 180);
  else shrink();
}

openButton?.addEventListener("click", () => {
  setMenu(openButton.getAttribute("aria-expanded") !== "true", false);
});

closeButton?.addEventListener("click", () => setMenu(false, true));

menu?.addEventListener("transitionend", (event) => {
  if (event.target !== menu || event.propertyName !== "height") return;
  if (openButton?.getAttribute("aria-expanded") === "true" && menu.classList.contains("is-open")) {
    window.clearTimeout(menuHideTimer);
    revealClose();
  }
});

menu?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => setMenu(false, false));
});

document.addEventListener("click", (event) => {
  if (!menu || !openButton || openButton.getAttribute("aria-expanded") !== "true") return;
  if (!(event.target instanceof Element)) return;
  if (openButton.contains(event.target) || menu.contains(event.target) || closeButton?.contains(event.target)) return;
  setMenu(false, false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && openButton?.getAttribute("aria-expanded") === "true") setMenu(false, true);
  if (event.key === "Escape") {
    document.querySelectorAll(".footer-credits-trigger[aria-expanded='true']").forEach((trigger) => {
      trigger.setAttribute("aria-expanded", "false");
      const panel = document.getElementById(trigger.getAttribute("aria-controls"));
      if (panel) panel.hidden = true;
    });
  }
});

document.querySelectorAll('.site-footer a[href="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
  });
});

document.querySelectorAll(".footer-credits-trigger").forEach((trigger) => {
  const panel = document.getElementById(trigger.getAttribute("aria-controls"));
  if (!panel) return;
  trigger.addEventListener("click", () => {
    const open = trigger.getAttribute("aria-expanded") !== "true";
    trigger.setAttribute("aria-expanded", String(open));
    panel.hidden = !open;
  });
});

document.querySelectorAll("[data-form]").forEach((form) => {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const note = form.querySelector("[data-form-note]");
    if (!note) return;
    note.hidden = false;
    note.textContent =
      form.dataset.success ||
      "Noted in the browser only. Wire this form to your inbox when the studio is ready.";
    form.reset();
  });
});

const filters = document.querySelector("[data-filters]");
if (filters) {
  const cards = [...document.querySelectorAll("[data-kind]")];
  filters.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    filters.querySelectorAll("button").forEach((item) => {
      item.setAttribute("aria-pressed", String(item === button));
    });
    const kind = button.dataset.filter;
    cards.forEach((card) => {
      card.hidden = kind !== "all" && card.dataset.kind !== kind;
    });
  });
}
