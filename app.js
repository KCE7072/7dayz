(() => {
  "use strict";
  const cfg = window.SEVENDAYZ_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const toastNode = $("toast");
  let toastTimer = null;
  let provider = null;
  let publicKey = null;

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

  // A date-only countdown is shown because the launch time has not been confirmed.
  function parseLaunchDate() {
    const raw = String(cfg.launchDate || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
    const [year, month, day] = raw.split("-").map(Number);
    const target = new Date(year, month - 1, day, 0, 0, 0, 0);
    return Number.isNaN(target.getTime()) ? null : target;
  }

  const launchTarget = parseLaunchDate();
  function countdown() {
    const note = $("countdown-note");
    if (!launchTarget) {
      ["days", "hours", "minutes", "seconds", "phone-days", "phone-hours", "phone-minutes", "phone-seconds"]
        .forEach((id) => { if ($(id)) $(id).textContent = "—"; });
      if (note) note.textContent = "LAUNCH DATE TO BE CONFIRMED";
      return;
    }
    const distance = launchTarget.getTime() - Date.now();
    const remaining = Math.max(0, distance);
    const values = [
      Math.floor(remaining / 86400000),
      Math.floor((remaining % 86400000) / 3600000),
      Math.floor((remaining % 3600000) / 60000),
      Math.floor((remaining % 60000) / 1000)
    ];
    const ids = ["days", "hours", "minutes", "seconds"];
    const phoneIds = ["phone-days", "phone-hours", "phone-minutes", "phone-seconds"];
    values.forEach((value, index) => {
      const formatted = String(value).padStart(2, "0");
      if ($(ids[index])) $(ids[index]).textContent = formatted;
      if ($(phoneIds[index])) $(phoneIds[index]).textContent = formatted;
    });
    if (distance <= 0) {
      if ($("launch-title")) $("launch-title").textContent = "LAUNCH DAY";
      if (note) note.textContent = "LAUNCH DATE REACHED · CHECK OFFICIAL ANNOUNCEMENTS";
    } else if (note) {
      note.textContent = "DATE COUNTDOWN · EXACT LAUNCH TIME TBA";
    }
  }
  countdown();
  window.setInterval(countdown, 1000);

  // Upcoming draw dates are informational; no draw is represented as live.
  function nextWeekday(day) {
    const now = new Date();
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const offset = (day - date.getDay() + 7) % 7 || 7;
    date.setDate(date.getDate() + offset);
    return date;
  }
  function formatDrawDate(day) {
    const date = nextWeekday(day);
    return new Intl.DateTimeFormat(undefined, { weekday: "long", month: "short", day: "numeric" }).format(date);
  }
  const drawCopy = {
    tuesday: {
      title: "Tuesday Treasure Draw",
      copy: "The midweek treasure draw is planned for " + formatDrawDate(2) + ". Official time, eligibility snapshot and selection rules are pending publication."
    },
    saturday: {
      title: "Saturday Treasure Draw",
      copy: "The weekend treasure draw is planned for " + formatDrawDate(6) + ". Official time, eligibility snapshot and selection rules are pending publication."
    }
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
  const raydiumUrl = String(cfg.raydiumUrl || "").trim();
  document.querySelectorAll(".raydium-link").forEach((link) => {
    if (raydiumUrl) {
      link.href = raydiumUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.removeAttribute("aria-disabled");
      link.removeAttribute("data-pending");
    } else {
      link.setAttribute("aria-disabled", "true");
      link.setAttribute("data-pending", "true");
      link.addEventListener("click", (event) => {
        event.preventDefault();
        toast("The official Raydium market link has not been published yet. Follow the official Telegram for the verified link.");
      });
    }
  });

  // Treasury explorer link only activates when a public treasury address is configured.
  const treasuryAddress = String(cfg.treasuryAddress || "").trim();
  const treasuryLink = document.querySelector(".explorer-link");
  if (treasuryAddress && treasuryLink) {
    if ($("treasury-state")) $("treasury-state").textContent = "PUBLIC TREASURY ADDRESS CONFIGURED";
    treasuryLink.href = "https://solscan.io/account/" + encodeURIComponent(treasuryAddress);
    treasuryLink.target = "_blank";
    treasuryLink.rel = "noopener noreferrer";
    treasuryLink.removeAttribute("aria-disabled");
    $("treasury-state").textContent = "PUBLIC TREASURY ADDRESS CONFIGURED";
  } else if (treasuryLink) {
    treasuryLink.addEventListener("click", (event) => {
      event.preventDefault();
      toast("The public development treasury address has not been published yet.");
    });
  }

  // Phantom public-address connection only. No signatures or transactions are requested.
  function findPhantom() {
    if (window.phantom && window.phantom.solana && window.phantom.solana.isPhantom) return window.phantom.solana;
    if (window.solana && window.solana.isPhantom) return window.solana;
    return null;
  }
  function shortAddress(value) {
    return value && value.length > 14 ? value.slice(0, 5) + "…" + value.slice(-5) : (value || "");
  }
  function renderWallet() {
    const button = $("wallet-connect");
    if (button) {
      button.innerHTML = publicKey ? '<i data-lucide="wallet"></i> ' + shortAddress(publicKey) + ' · Disconnect' : '<i data-lucide="wallet"></i> Connect Phantom';
      button.setAttribute("aria-label", publicKey ? "Disconnect Phantom wallet" : "Connect Phantom wallet");
    }
    const status = $("treasury-state");
    if (status && publicKey && !treasuryAddress) status.textContent = "WALLET CONNECTED · TREASURY ADDRESS PENDING";
    refreshIcons();
  }
  async function connectWallet() {
    provider = findPhantom();
    if (!provider) {
      toast("Phantom was not detected. Open this page in Phantom or install the wallet.");
      window.open("https://phantom.app/", "_blank", "noopener,noreferrer");
      return;
    }
    try {
      const result = await provider.connect();
      publicKey = result && result.publicKey ? result.publicKey.toString() : (provider.publicKey ? provider.publicKey.toString() : "");
      renderWallet();
      toast("Wallet connected. No transaction or signature was requested.");
    } catch (error) {
      toast(error && error.code === 4001 ? "Wallet connection was cancelled." : "Could not connect Phantom. Please try again.");
    }
  }
  async function disconnectWallet() {
    try { if (provider && typeof provider.disconnect === "function") await provider.disconnect(); } catch (_) {}
    publicKey = null;
    renderWallet();
    toast("Wallet disconnected.");
  }
  const walletButton = $("wallet-connect");
  if (walletButton) walletButton.addEventListener("click", () => publicKey ? disconnectWallet() : connectWallet());
  provider = findPhantom();
  if (provider && typeof provider.on === "function") {
    provider.on("connect", (key) => {
      publicKey = key ? key.toString() : (provider.publicKey ? provider.publicKey.toString() : "");
      renderWallet();
    });
    provider.on("disconnect", () => {
      publicKey = null;
      renderWallet();
    });
    if (provider.publicKey) {
      publicKey = provider.publicKey.toString();
      renderWallet();
    }
  }

  document.querySelectorAll(".social-disabled").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      toast("This official social link has not been published yet.");
    });
  });

  // Reveal cards gently as the right-hand dashboard scrolls.
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const root = document.querySelector(".dashboard-column");
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { root, threshold: 0.08 });
    document.querySelectorAll(".card, .dashboard-footer, .faq-strip").forEach((element) => {
      element.classList.add("reveal");
      observer.observe(element);
    });
  }
})();
