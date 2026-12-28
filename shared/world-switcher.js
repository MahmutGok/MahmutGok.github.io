/* ==========================================================================
   Shared Floating World Switcher (Ortak Yüzen Dünya Değiştirici)
   Dynamically resolves ROOT_URL so navigation and lazy-loaded DOMCrawler
   assets work identically across:
   - file:/// protocol
   - http://127.0.0.1:8090/ local server
   - https://mahmutgok.github.io/ GitHub Pages
   ========================================================================== */

(function () {
  "use strict";

  // Prevent duplicate mounts if the script is somehow evaluated twice
  // (Betik iki kez çalışırsa çift menü oluşmasını engelle)
  if (document.getElementById("ws-dock")) {
    return;
  }

  /**
   * Derive the site's base URL (kök dizin URL'si) from this script's own src.
   * Stripping query/hash and `shared/world-switcher.js` keeps relative depth safe
   * regardless of whether we are on index.html or nested in themes/* / projects/*.
   */
  function getRootUrl() {
    const scriptEl =
      document.currentScript ||
      document.querySelector('script[src*="world-switcher.js"]');

    if (scriptEl && scriptEl.src) {
      const cleanSrc = scriptEl.src.split("#")[0].split("?")[0];
      const stripped = cleanSrc.replace(/shared\/world-switcher\.js$/i, "");
      if (stripped !== cleanSrc) {
        return stripped.endsWith("/") ? stripped : stripped + "/";
      }
    }

    // Safe fallback if script tag could not be located
    return new URL("./", window.location.href).href;
  }

  /**
   * Normalize a URL's pathname (dosya yolunu standartlaştır) so directory URLs
   * like `/themes/scuba/` match `/themes/scuba/index.html` cleanly.
   */
  function normalizePath(urlString) {
    try {
      const parsed = new URL(urlString, window.location.href);
      let path = decodeURIComponent(parsed.pathname).replace(/\\/g, "/").toLowerCase();
      if (path.endsWith("/")) {
        path += "index.html";
      }
      return path;
    } catch (_err) {
      return "";
    }
  }

  /**
   * Check whether focus is inside an editable form field so shortcuts
   * never hijack typing (form alanlarında kısayolları devre dışı bırak).
   */
  function isTypingContext(target) {
    if (!target || !(target instanceof Element)) {
      return false;
    }
    const tag = target.tagName.toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select") {
      return true;
    }
    return Boolean(target.isContentEditable);
  }

  const ROOT_URL = getRootUrl();

  // Destination registry (hedef listesi) — index maps to Alt+0 .. Alt+9
  const WORLDS = [
    {
      key: "0",
      label: "00 · Hub & Classic",
      shortLabel: "Hub & Classic",
      url: ROOT_URL + "index.html",
      color: "#e08e45",
    },
    {
      key: "1",
      label: "01 · Abyssal Dive",
      shortLabel: "Abyssal Dive",
      url: ROOT_URL + "themes/scuba/index.html",
      color: "#2dd4bf",
    },
    {
      key: "2",
      label: "02 · Tactical Hangar",
      shortLabel: "Tactical Hangar",
      url: ROOT_URL + "themes/bunker/index.html",
      color: "#f59e0b",
    },
    {
      key: "3",
      label: "03 · Voyager Flight Deck",
      shortLabel: "Voyager Deck",
      url: ROOT_URL + "themes/orbital/index.html",
      color: "#a78bfa",
    },
    {
      key: "4",
      label: "04 · Drafting Blueprint",
      shortLabel: "Blueprint",
      url: ROOT_URL + "themes/architect/index.html",
      color: "#60a5fa",
    },
    {
      key: "5",
      label: "★ DOMCrawler IK Lab",
      shortLabel: "DOMCrawler Lab",
      url: ROOT_URL + "projects/dom-crawler/index.html",
      color: "#f43f5e",
    },
    {
      key: "6",
      label: "AlgoLab Studio",
      shortLabel: "AlgoLab Studio",
      url: ROOT_URL + "projects/algolab/index.html",
      color: "#34d399",
    },
    {
      key: "7",
      label: "V2 · Kinetic Scroll",
      shortLabel: "V2 · Kinetic",
      url: ROOT_URL + "v2/index.html",
      color: "#ff6b4a",
    },
    {
      key: "8",
      label: "★ QuantDesk Lab",
      shortLabel: "QuantDesk",
      url: ROOT_URL + "projects/quantdesk/index.html",
      color: "#e08e45",
    },
    {
      key: "9",
      label: "★ PacketPulse Lab",
      shortLabel: "PacketPulse",
      url: ROOT_URL + "projects/packetpulse/index.html",
      color: "#38bdf8",
    },
  ];

  // Determine active route (aktif sayfa tespiti)
  const currentPath = normalizePath(window.location.href);
  const isDomCrawlerLab = currentPath.indexOf("/projects/dom-crawler/") !== -1;
  let activeWorld = WORLDS[0];

  for (let i = 0; i < WORLDS.length; i += 1) {
    if (normalizePath(WORLDS[i].url) === currentPath) {
      activeWorld = WORLDS[i];
      break;
    }
  }

  // Expose active world accent globally for shared/polish.css progress bar & UI
  document.documentElement.style.setProperty("--mg-accent", activeWorld.color);

  /**
   * Auto-inject shared visual polish assets (`favicon.svg`, `polish.css`,
   * `polish.js`) once across all 7 pages so no individual page needs manual wiring.
   */
  function ensurePolishAssets() {
    if (document.head) {
      if (!document.querySelector('link[rel~="icon"]')) {
        const iconLink = document.createElement("link");
        iconLink.rel = "icon";
        iconLink.type = "image/svg+xml";
        iconLink.href = ROOT_URL + "shared/favicon.svg";
        document.head.appendChild(iconLink);
      }

      if (!document.querySelector('link[href*="polish.css"]')) {
        const polishCss = document.createElement("link");
        polishCss.rel = "stylesheet";
        polishCss.href = ROOT_URL + "shared/polish.css";
        document.head.appendChild(polishCss);
      }

      if (!document.querySelector('script[src*="polish.js"]')) {
        const polishScript = document.createElement("script");
        polishScript.src = ROOT_URL + "shared/polish.js";
        polishScript.defer = true;
        document.head.appendChild(polishScript);
      }

      if (!document.querySelector('link[href*="command-hub.css"]')) {
        const cmdCss = document.createElement("link");
        cmdCss.rel = "stylesheet";
        cmdCss.href = ROOT_URL + "shared/command-hub.css?v=2.5";
        document.head.appendChild(cmdCss);
      }

      if (!document.querySelector('script[src*="command-hub.js"]')) {
        const cmdScript = document.createElement("script");
        cmdScript.src = ROOT_URL + "shared/command-hub.js?v=2.5";
        cmdScript.defer = true;
        document.head.appendChild(cmdScript);
      }
    }
  }

  ensurePolishAssets();

  /* ------------------------------------------------------------------------
     DOMCrawler Lazy Loader & State Sync (Tembel Yükleme ve Durum Eşitleme)
     Only loads shared/dom-crawler.{css,js} on demand when a user clicks a
     [data-release-crawler] button or presses Alt+C on a portfolio page.
     ------------------------------------------------------------------------ */
  let crawlerLoadPromise = null;

  function syncCrawlerButtons(active) {
    const isActive = Boolean(active);
    const buttons = document.querySelectorAll("[data-release-crawler]");

    buttons.forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(isActive));
      btn.classList.toggle("is-crawler-active", isActive);
      btn.classList.remove("is-loading");

      const idleLabel = btn.getAttribute("data-idle-label");
      const activeLabel = btn.getAttribute("data-active-label");
      const nextText = isActive ? activeLabel : idleLabel;

      if (nextText) {
        // Keep nested <kbd> shortcut badge intact on the switcher button
        const labelSpan = btn.querySelector(".ws-crawler-label");
        if (labelSpan) {
          labelSpan.textContent = nextText;
        } else {
          btn.textContent = nextText;
        }
      }
    });
  }

  function ensureCrawlerAssets() {
    if (window.DOMCrawler && typeof window.DOMCrawler.toggleOverlay === "function") {
      return Promise.resolve(window.DOMCrawler);
    }

    if (crawlerLoadPromise) {
      return crawlerLoadPromise;
    }

    crawlerLoadPromise = new Promise(function (resolve, reject) {
      const cssUrl = ROOT_URL + "shared/dom-crawler.css";
      const jsUrl = ROOT_URL + "shared/dom-crawler.js";

      // Load stylesheet once if not already present in the document
      if (!document.querySelector('link[href*="dom-crawler.css"]')) {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = cssUrl;
        document.head.appendChild(link);
      }

      // If script tag already exists, wait for it to finish loading
      const existingScript = document.querySelector('script[src*="dom-crawler.js"]');
      if (existingScript) {
        if (window.DOMCrawler && typeof window.DOMCrawler.toggleOverlay === "function") {
          resolve(window.DOMCrawler);
          return;
        }
        existingScript.addEventListener(
          "load",
          function () {
            resolve(window.DOMCrawler);
          },
          { once: true }
        );
        existingScript.addEventListener(
          "error",
          function () {
            crawlerLoadPromise = null;
            reject(new Error("Failed to load shared/dom-crawler.js"));
          },
          { once: true }
        );
        return;
      }

      // Dynamically append dom-crawler.js (dinamik betik yükleme)
      const script = document.createElement("script");
      script.src = jsUrl;
      script.async = true;
      script.addEventListener("load", function () {
        resolve(window.DOMCrawler);
      });
      script.addEventListener("error", function () {
        crawlerLoadPromise = null;
        reject(new Error("Failed to load shared/dom-crawler.js"));
      });
      document.head.appendChild(script);
    });

    return crawlerLoadPromise;
  }

  function triggerCrawlerToggle(onDone) {
    if (isDomCrawlerLab) {
      return;
    }

    if (window.DOMCrawler && typeof window.DOMCrawler.toggleOverlay === "function") {
      const nextActive = window.DOMCrawler.toggleOverlay();
      syncCrawlerButtons(nextActive);
      if (typeof onDone === "function") {
        onDone();
      }
      return;
    }

    // Visual loading state while fetching dom-crawler assets for the first time
    document.querySelectorAll("[data-release-crawler]").forEach(function (btn) {
      btn.classList.add("is-loading");
    });

    ensureCrawlerAssets()
      .then(function (api) {
        if (api && typeof api.toggleOverlay === "function") {
          const nextActive = api.toggleOverlay();
          syncCrawlerButtons(nextActive);
        }
        if (typeof onDone === "function") {
          onDone();
        }
      })
      .catch(function (err) {
        document.querySelectorAll("[data-release-crawler]").forEach(function (btn) {
          btn.classList.remove("is-loading");
        });
        console.error("[WorldSwitcher] DOMCrawler lazy-load error:", err);
      });
  }

  // Keep every Release/Dock button in sync with engine state events
  window.addEventListener("domcrawler:state", function (event) {
    const active = Boolean(event && event.detail && event.detail.active);
    syncCrawlerButtons(active);
  });

  /**
   * Build the floating dock DOM (DOM ağacını oluştur) safely using createElement
   * instead of injecting untrusted HTML strings.
   */
  function mountSwitcher() {
    if (!document.body || document.getElementById("ws-dock")) {
      return;
    }

    const nav = document.createElement("nav");
    nav.id = "ws-dock";
    nav.className = "ws-dock";
    nav.setAttribute("aria-label", "Portfolio World Switcher");
    nav.style.setProperty("--ws-accent", activeWorld.color);

    // Collapsible menu panel
    const panel = document.createElement("div");
    panel.id = "ws-menu-panel";
    panel.className = "ws-panel";
    panel.setAttribute("hidden", "");

    const header = document.createElement("div");
    header.className = "ws-panel-header";

    const title = document.createElement("p");
    title.className = "ws-panel-title";
    title.textContent = "World Switcher";

    const hint = document.createElement("span");
    hint.className = "ws-panel-hint";
    hint.textContent = "Alt + 0–9";

    header.appendChild(title);
    header.appendChild(hint);

    const list = document.createElement("ul");
    list.className = "ws-list";

    WORLDS.forEach(function (world) {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.className = "ws-link";
      link.href = world.url;
      link.style.setProperty("--ws-item-color", world.color);

      const isActive = normalizePath(world.url) === currentPath;
      if (isActive) {
        link.setAttribute("aria-current", "page");
      }

      const swatch = document.createElement("span");
      swatch.className = "ws-swatch";
      swatch.setAttribute("aria-hidden", "true");

      const label = document.createElement("span");
      label.className = "ws-link-label";
      label.textContent = world.label;

      link.appendChild(swatch);
      link.appendChild(label);

      if (isActive) {
        const activeBadge = document.createElement("span");
        activeBadge.className = "ws-active-dot";
        activeBadge.textContent = "Here";
        link.appendChild(activeBadge);
      }

      const kbd = document.createElement("kbd");
      kbd.className = "ws-kbd";
      kbd.textContent = "Alt+" + world.key;
      link.appendChild(kbd);

      item.appendChild(link);
      list.appendChild(item);
    });

    panel.appendChild(header);
    panel.appendChild(list);

    // Optional Release Crawler control inside switcher panel (hidden inside dedicated lab)
    if (!isDomCrawlerLab) {
      const crawlerSection = document.createElement("div");
      crawlerSection.className = "ws-crawler-section";

      const crawlerBtn = document.createElement("button");
      crawlerBtn.type = "button";
      crawlerBtn.className = "ws-crawler-btn";
      crawlerBtn.setAttribute("data-release-crawler", "");
      crawlerBtn.setAttribute("data-idle-label", "🕷 Release Crawler");
      crawlerBtn.setAttribute("data-active-label", "✕ Dock Crawler");
      crawlerBtn.setAttribute("aria-pressed", "false");

      const crawlerLabel = document.createElement("span");
      crawlerLabel.className = "ws-crawler-label";
      crawlerLabel.textContent = "🕷 Release Crawler";

      const crawlerKbd = document.createElement("kbd");
      crawlerKbd.className = "ws-kbd";
      crawlerKbd.textContent = "Alt+C";

      crawlerBtn.appendChild(crawlerLabel);
      crawlerBtn.appendChild(crawlerKbd);
      crawlerSection.appendChild(crawlerBtn);
      panel.appendChild(crawlerSection);
    }

    const footer = document.createElement("div");
    footer.className = "ws-panel-footer";

    const footerLeft = document.createElement("span");
    footerLeft.textContent = "Mahmut Gök · Theme Lab";

    const footerRight = document.createElement("span");
    footerRight.textContent = "Esc to close";

    footer.appendChild(footerLeft);
    footer.appendChild(footerRight);
    panel.appendChild(footer);

    // Floating trigger pill
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "ws-trigger";
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-controls", "ws-menu-panel");
    trigger.setAttribute("aria-haspopup", "true");
    trigger.setAttribute(
      "aria-label",
      "Switch portfolio world. Current: " + activeWorld.label
    );

    const dot = document.createElement("span");
    dot.className = "ws-trigger-dot";
    dot.setAttribute("aria-hidden", "true");

    const prefix = document.createElement("span");
    prefix.className = "ws-trigger-prefix";
    prefix.textContent = "World";

    const currentLabel = document.createElement("span");
    currentLabel.className = "ws-trigger-current";
    currentLabel.textContent = activeWorld.shortLabel;

    // Inline SVG chevron icon (harici ikon bağımlılığı olmadan)
    const svgNS = "http://www.w3.org/2000/svg";
    const chevron = document.createElementNS(svgNS, "svg");
    chevron.setAttribute("class", "ws-chevron");
    chevron.setAttribute("viewBox", "0 0 16 16");
    chevron.setAttribute("fill", "none");
    chevron.setAttribute("aria-hidden", "true");

    const path = document.createElementNS(svgNS, "path");
    path.setAttribute("d", "M4 10L8 6L12 10");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "1.75");
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-linejoin", "round");
    chevron.appendChild(path);

    trigger.appendChild(dot);
    trigger.appendChild(prefix);
    trigger.appendChild(currentLabel);
    trigger.appendChild(chevron);

    nav.appendChild(panel);
    nav.appendChild(trigger);
    document.body.appendChild(nav);

    // State helpers (açma / kapama durumu)
    let isOpen = false;
    let hideTimer = null;

    function setOpen(nextState, restoreFocus) {
      if (isOpen === nextState) {
        return;
      }
      isOpen = nextState;
      trigger.setAttribute("aria-expanded", String(isOpen));

      if (hideTimer !== null) {
        window.clearTimeout(hideTimer);
        hideTimer = null;
      }

      if (isOpen) {
        panel.removeAttribute("hidden");
        // Next animation frame allows CSS opacity/transform transition to run
        window.requestAnimationFrame(function () {
          panel.classList.add("ws-open");
        });
      } else {
        panel.classList.remove("ws-open");
        hideTimer = window.setTimeout(function () {
          if (!isOpen) {
            panel.setAttribute("hidden", "");
          }
        }, 170);
        if (restoreFocus) {
          trigger.focus();
        }
      }
    }

    trigger.addEventListener("click", function () {
      setOpen(!isOpen, false);
    });

    // Single delegated click listener for ANY [data-release-crawler] button on the page
    // (Tekil olay delegasyonu ile sayfadaki tüm Release Crawler düğmelerini yönet)
    document.addEventListener("click", function (event) {
      const crawlerButton =
        event.target instanceof Element
          ? event.target.closest("[data-release-crawler]")
          : null;

      if (crawlerButton) {
        event.preventDefault();
        const fromInsidePanel = panel.contains(crawlerButton);
        triggerCrawlerToggle(function () {
          if (fromInsidePanel && isOpen) {
            setOpen(false, false);
          }
        });
        return;
      }

      // Close on click outside the dock (dışarı tıklanınca kapat)
      if (isOpen && !nav.contains(event.target)) {
        setOpen(false, false);
      }
    });

    // Global keyboard handlers: Escape to close, Alt+0..Alt+9 to switch, Alt+C for crawler
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && isOpen) {
        event.preventDefault();
        setOpen(false, true);
        return;
      }

      if (
        !event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        isTypingContext(event.target)
      ) {
        return;
      }

      // Alt+C toggles DOMCrawler overlay on portfolio pages
      if (
        !isDomCrawlerLab &&
        (event.key.toLowerCase() === "c" || event.code === "KeyC")
      ) {
        event.preventDefault();
        triggerCrawlerToggle(function () {
          if (isOpen) {
            setOpen(false, false);
          }
        });
        return;
      }

      let digit = null;
      if (event.key >= "0" && event.key <= "9") {
        digit = event.key;
      } else if (/^Digit[0-9]$/.test(event.code)) {
        digit = event.code.replace("Digit", "");
      }

      if (digit === null) {
        return;
      }

      const targetWorld = WORLDS.find(function (world) {
        return world.key === digit;
      });

      if (targetWorld) {
        event.preventDefault();
        if (typeof window.__mgNavigateWithVeil === "function") {
          window.__mgNavigateWithVeil(
            targetWorld.url,
            targetWorld.label,
            targetWorld.color
          );
        } else {
          window.location.href = targetWorld.url;
        }
      }
    });

    // Sync initial button state if DOMCrawler was already active before mount
    if (window.DOMCrawler && typeof window.DOMCrawler.isOverlayActive === "function") {
      syncCrawlerButtons(window.DOMCrawler.isOverlayActive());
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountSwitcher);
  } else {
    mountSwitcher();
  }
})();
