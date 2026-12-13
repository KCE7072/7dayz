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

  // A countdown requires a confirmed future time and an explicit UTC offset.
  const rawLaunch = String(cfg.launchAt || "");
  const launchTarget = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(Z|[+-]\d{2}:\d{2})$/.test(rawLaunch) ? Date.parse(rawLaunch) : NaN;
  const launchTitle = $("launch-title");
  const grids = document.querySelectorAll(".countdown-grid, .phone-countdown");
  function countdown() {
    const remaining = launchTarget - Date.now();
    const pending = !Number.isFinite(remaining) || remaining <= 0;
    grids.forEach(grid => { grid.hidden = pending; });
    if (launchTitle) launchTitle.textContent = pending ? "LAUNCH ANNOUNCEMENT" : "TREASURE AWAITS";
    const note = $("countdown-note");
    if (note) note.textContent = pending ? "CHECK OFFICIAL ANNOUNCEMENTS FOR LAUNCH DETAILS" : new Date(launchTarget).toUTCString();
    if (pending) return false;
    const units = [86400000, 3600000, 60000, 1000];
    let rest = remaining;
    ["days", "hours", "minutes", "seconds"].forEach((id, index) => {
      const value = String(Math.floor(rest / units[index])).padStart(2, "0");
      rest %= units[index];
      for (const name of [id, "phone-" + id]) if ($(name)) $(name).textContent = value;
    });
    return true;
  }
  if (countdown()) {
    const timer = setInterval(() => { if (!countdown()) clearInterval(timer); }, 1000);
  }
  const drawCopy = {
    tuesday: { title: "Tuesday Treasure Draw", copy: "Tuesday is the planned midweek slot. Exact date, eligibility and results have not been confirmed." },
    saturday: { title: "Saturday Treasure Draw", copy: "Saturday is the planned weekend slot. Exact date, eligibility and results have not been confirmed." }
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
  const rawTreasury = String(cfg.treasuryAddress || "").trim();
  const treasuryAddress = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(rawTreasury) ? rawTreasury : "";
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
      const icon = document.createElement("i");
      icon.setAttribute("data-lucide", "wallet");
      button.replaceChildren(icon, document.createTextNode(publicKey ? " " + shortAddress(publicKey) + " · Disconnect" : " Connect Phantom"));
      button.setAttribute("aria-label", publicKey ? "Disconnect Phantom wallet" : "Connect Phantom wallet");
    }
    const status = $("treasury-state");
    if (status && !treasuryAddress) status.textContent = publicKey ? "WALLET CONNECTED · TREASURY ADDRESS PENDING" : "PUBLIC TREASURY ADDRESS PENDING";
    refreshIcons();
  }
  async function connectWallet() {
    provider = findPhantom();
    if (!provider) {
      toast("Phantom was not detected. Open this page in Phantom or install the wallet.");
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
    provider.on("accountChanged", (key) => {
      publicKey = key ? key.toString() : null;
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
    const root = window.matchMedia("(min-width: 1101px)").matches ? document.querySelector(".dashboard-column") : null;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { root, threshold: 0.08 });
    document.querySelectorAll(".card, .dashboard-footer, .faq-strip").forEach((element) => observer.observe(element));
  }
})();
