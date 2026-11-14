document.addEventListener("DOMContentLoaded", () => {
  initVideoAutoplay();
  initMobileMenu();
  initStatsCountUp();
});

/* ── Video Autoplay Guarantee ── */
function initVideoAutoplay() {
  const video = document.querySelector(".bg-video");
  if (!video) return;
  video.muted = true;
  const playPromise = video.play();
  if (playPromise !== undefined) {
    playPromise.catch(() => {
      const resume = () => {
        video.play().catch(() => {});
        window.removeEventListener("click", resume);
        window.removeEventListener("touchstart", resume);
      };
      window.addEventListener("click", resume);
      window.addEventListener("touchstart", resume);
    });
  }
}

/* ── Mobile Menu (<=720px) ── */
function initMobileMenu() {
  const btn = document.querySelector(".mobile-menu-btn");
  const overlay = document.getElementById("mobile-overlay");
  const sheet = document.getElementById("mobile-menu");
  if (!btn || !overlay) return;

  function openMenu() {
    btn.classList.add("open");
    btn.setAttribute("aria-expanded", "true");
    overlay.removeAttribute("hidden");
    document.body.classList.add("menu-open");
  }

  function closeMenu() {
    btn.classList.remove("open");
    btn.setAttribute("aria-expanded", "false");
    overlay.setAttribute("hidden", "");
    document.body.classList.remove("menu-open");
  }

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = btn.getAttribute("aria-expanded") === "true";
    isOpen ? closeMenu() : openMenu();
  });

  overlay.addEventListener("click", (e) => {
    if (sheet && !sheet.contains(e.target)) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") {
      closeMenu();
    }
  });

  overlay.querySelectorAll("a, button").forEach((item) => {
    item.addEventListener("click", () => {
      closeMenu();
    });
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 720 && btn.getAttribute("aria-expanded") === "true") {
      closeMenu();
    }
  });
}

/* ── Stats Count-Up Animation (easeOutCubic) ── */
function initStatsCountUp() {
  const cards = document.querySelectorAll(".stat-card");
  if (!cards.length) return;

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function formatNumber(val, decimals) {
    return decimals === 0 ? Math.round(val).toString() : val.toFixed(decimals);
  }

  function runCountUp() {
    cards.forEach((card, index) => {
      const target = parseFloat(card.getAttribute("data-target") || "0");
      const decimals = parseInt(card.getAttribute("data-decimals") || "0", 10);
      const suffix = card.getAttribute("data-suffix") || "";
      const valEl = card.querySelector(".stat-value");
      if (!valEl) return;

      if (prefersReduced) {
        valEl.textContent = formatNumber(target, decimals) + suffix;
        return;
      }

      const duration = 1500 + index * 80;
      const delay = 480 + index * 90;

      setTimeout(() => {
        let startTime = null;
        function step(timestamp) {
          startTime ||= timestamp;
          const elapsed = timestamp - startTime;
          const progress = Math.min(elapsed / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
          const current = eased * target;
          valEl.textContent = formatNumber(current, decimals) + suffix;

          if (progress < 1) {
            requestAnimationFrame(step);
          } else {
            valEl.textContent = formatNumber(target, decimals) + suffix;
          }
        }
        requestAnimationFrame(step);
      }, delay);
    });
  }

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            obs.disconnect();
            runCountUp();
          }
        });
      },
      { threshold: 0.25 }
    );
    const footer = document.querySelector(".stats-footer");
    footer ? observer.observe(footer) : runCountUp();
  } else {
    runCountUp();
  }
}