(() => {
  "use strict";
  const cfg = window.SEVENDAYZ_CONFIG || {};
  const byId = (id) => document.getElementById(id);
  const toast = (message) => {
    const node = byId("toast");
    if (!node) return;
    node.textContent = message;
    node.classList.add("show");
    window.clearTimeout(toast.timer);
    toast.timer = window.setTimeout(() => node.classList.remove("show"), 3200);
  };

  const menuButton = document.querySelector(".nav-toggle");
  const nav = byId("main-nav");
  if (menuButton && nav) {
    menuButton.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      menuButton.setAttribute("aria-expanded", String(open));
      menuButton.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    });
    nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
      nav.classList.remove("open");
      menuButton.setAttribute("aria-expanded", "false");
    }));
  }

  function updateLaunchCountdown() {
    const dateParts = String(cfg.launchDate || "").split("-").map(Number);
    if (dateParts.length !== 3 || !dateParts.every(Number.isFinite)) return;
    const target = new Date(dateParts[0], dateParts[1] - 1, dateParts[2], 0, 0, 0, 0).getTime();
    const distance = Math.max(0, target - Date.now());
    const values = [
      Math.floor(distance / 86400000),
      Math.floor((distance % 86400000) / 3600000),
      Math.floor((distance % 3600000) / 60000),
      Math.floor((distance % 60000) / 1000)
    ];
    ["days", "hours", "minutes", "seconds"].forEach((id, index) => {
      const node = byId(id);
      if (node) node.textContent = String(values[index]).padStart(2, "0");
    });
    if (target <= Date.now()) {
      const label = document.querySelector(".countdown-head span:first-child");
      if (label) label.textContent = "LAUNCH DAY — CHECK OFFICIAL ANNOUNCEMENTS";
    }
  }
  updateLaunchCountdown();
  window.setInterval(updateLaunchCountdown, 1000);

  function nextWeekday(day) {
    const now = new Date();
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const delta = (day - date.getDay() + 7) % 7;
    date.setDate(date.getDate() + delta);
    return date;
  }
  function updateDrawDates() {
    const formatter = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
    const tue = byId("tuesday-date");
    const sat = byId("saturday-date");
    if (tue) tue.textContent = formatter.format(nextWeekday(2)) + " · Draw time TBA";
    if (sat) sat.textContent = formatter.format(nextWeekday(6)) + " · Draw time TBA";
  }
  updateDrawDates();

  const mint = String(cfg.tokenMint || "").trim();
  const mintDisplay = byId("mint-display");
  if (mint && mintDisplay) mintDisplay.textContent = mint.slice(0, 6) + "…" + mint.slice(-6);
  const poolDisplay = byId("pool-display");
  if (cfg.raydiumUrl && poolDisplay) poolDisplay.textContent = "Official market link available";
  const raydiumCta = byId("raydium-cta");
  if (cfg.raydiumUrl && raydiumCta) {
    raydiumCta.href = cfg.raydiumUrl;
    raydiumCta.target = "_blank";
    raydiumCta.rel = "noopener noreferrer";
    raydiumCta.removeAttribute("aria-disabled");
    raydiumCta.innerHTML = 'TRADE ON RAYDIUM <span>↗</span>';
  } else if (raydiumCta) {
    raydiumCta.addEventListener("click", (event) => {
      event.preventDefault();
      toast("The official Raydium market link will be added after the token launches.");
    });
  }

  let provider = null;
  let connectedPublicKey = null;
  function getProvider() {
    if (window.phantom && window.phantom.solana && window.phantom.solana.isPhantom) return window.phantom.solana;
    if (window.solana && window.solana.isPhantom) return window.solana;
    return null;
  }
  function shortAddress(value) {
    const text = String(value || "");
    return text.length > 12 ? text.slice(0, 4) + "…" + text.slice(-4) : text;
  }
  function updateWalletUI() {
    const label = connectedPublicKey ? shortAddress(connectedPublicKey) : "Connect Wallet";
    [byId("wallet-label"), byId("wallet-button-secondary")].forEach((node) => {
      if (!node) return;
      if (node.id === "wallet-label") node.textContent = label;
      else node.innerHTML = connectedPublicKey ? "WALLET CONNECTED <span>✓</span>" : 'CONNECT PHANTOM <span>↗</span>';
    });
    const status = byId("wallet-status");
    if (status) status.textContent = connectedPublicKey ? "Connected public address: " + connectedPublicKey : "Wallet not connected. No transaction or signature is requested by this website.";
  }
  async function connectWallet() {
    provider = getProvider();
    if (!provider) {
      toast("Phantom was not detected. Open this page in Phantom or install the Phantom wallet.");
      window.open("https://phantom.app/", "_blank", "noopener,noreferrer");
      return;
    }
    try {
      const response = await provider.connect();
      connectedPublicKey = response && response.publicKey ? response.publicKey.toString() : (provider.publicKey ? provider.publicKey.toString() : null);
      updateWalletUI();
      toast("Wallet connected. No transaction has been requested.");
    } catch (error) {
      if (error && error.code === 4001) toast("Wallet connection was cancelled.");
      else toast("Could not connect wallet. Please try again.");
    }
  }
  async function disconnectWallet() {
    try { if (provider && provider.disconnect) await provider.disconnect(); } catch (_) {}
    connectedPublicKey = null;
    updateWalletUI();
    toast("Wallet disconnected.");
  }
  function walletAction() {
    if (connectedPublicKey) disconnectWallet();
    else connectWallet();
  }
  [byId("wallet-button"), byId("wallet-button-secondary")].forEach((button) => {
    if (button) button.addEventListener("click", walletAction);
  });
  provider = getProvider();
  if (provider) {
    provider.on("connect", (publicKey) => {
      connectedPublicKey = publicKey ? publicKey.toString() : (provider.publicKey ? provider.publicKey.toString() : null);
      updateWalletUI();
    });
    provider.on("disconnect", () => {
      connectedPublicKey = null;
      updateWalletUI();
    });
    if (provider.publicKey) {
      connectedPublicKey = provider.publicKey.toString();
      updateWalletUI();
    }
  }

  const year = byId("year");
  if (year) year.textContent = String(new Date().getFullYear());
  const revealNodes = document.querySelectorAll(".join-card,.draw-card,.treasury-card,.proof-grid article,.roadmap-item");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealNodes.forEach((node) => {
      node.classList.add("reveal");
      observer.observe(node);
    });
  }
})();