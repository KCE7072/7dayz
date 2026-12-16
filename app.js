(() => {
  "use strict";
  const cfg = window.SEVENDAYZ_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const toastNode = $("toast");
  let toastTimer = null;

  function toast(message) {
    if (!toastNode) return;
    toastNode.textContent = message;
    toastNode.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastNode.classList.remove("show"), 3400);
  }

  // Keep the Lucide icons real and consistently stroked.
  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons({ attrs: { "stroke-width": 1.8 } });
    }
  }
  refreshIcons();

  // Responsive navigation.
  const menuButton = $("mobile-menu-button");
  const mobileNav = $("mobile-nav");
  if (menuButton && mobileNav) {
    menuButton.addEventListener("click", () => {
      const open = mobileNav.classList.toggle("open");
      menuButton.setAttribute("aria-expanded", String(open));
      menuButton.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      menuButton.innerHTML = open ? '<i data-lucide="x"></i>' : '<i data-lucide="menu"></i>';
      refreshIcons();
    });
    mobileNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mobileNav.classList.remove("open");
        menuButton.setAttribute("aria-expanded", "false");
        menuButton.setAttribute("aria-label", "Open menu");
        menuButton.innerHTML = '<i data-lucide="menu"></i>';
        refreshIcons();
      });
    });
  }

  const drawCopy = {
    tuesday: { title: "Tuesday Treasure Draw", copy: "The midweek chapter. Follow the official channel for draw announcements and results." },
    saturday: { title: "Saturday Treasure Draw", copy: "The weekend chapter. Follow the official channel for draw announcements and results." }
  };
  document.querySelectorAll("[data-draw]").forEach((button) => {
    button.addEventListener("click", () => {
      const selected = button.getAttribute("data-draw");
      document.querySelectorAll("[data-draw]").forEach((item) => {
        const active = item === button;
        item.classList.toggle("active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      const content = drawCopy[selected];
      if (content) {
        $("draw-info-title").textContent = content.title;
        $("draw-info-copy").textContent = content.copy;
      }
    });
  });

  // Raydium actions remain visually present but cannot misdirect users to an unverified market.
  const raydiumUrl = (() => {
    try {
      const url = new URL(cfg.raydiumUrl);
      return url.protocol === "https:" && ["raydium.io", "www.raydium.io"].includes(url.hostname) && !url.username && !url.password ? url.href : "";
    } catch { return ""; }
  })();
  document.querySelectorAll(".raydium-link").forEach((link) => {
    if (raydiumUrl) {
      link.href = raydiumUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.removeAttribute("aria-disabled");
      link.hidden = false;
    }
  });

  // Treasury explorer link only activates when a public treasury address is configured.
  const rawTreasury = String(cfg.treasuryAddress || "").trim();
  const treasuryAddress = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(rawTreasury) ? rawTreasury : "";
  const treasuryLink = document.querySelector(".explorer-link");
  if (treasuryAddress && treasuryLink) {
    treasuryLink.href = "https://solscan.io/account/" + encodeURIComponent(treasuryAddress);
    treasuryLink.target = "_blank";
    treasuryLink.rel = "noopener noreferrer";
    treasuryLink.hidden = false;
    if ($("treasury-state")) $("treasury-state").textContent = "PUBLIC TREASURY ADDRESS CONFIGURED";
  }

  document.querySelectorAll(".social-disabled").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      toast("This official social link has not been published yet.");
    });
  });

  // Reveal cards gently as the page scrolls.
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    document.querySelectorAll(".card, .dashboard-footer, .faq-strip").forEach((element) => observer.observe(element));
  }
})();
