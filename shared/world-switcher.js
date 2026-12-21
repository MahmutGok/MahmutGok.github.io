/* ==========================================================================
   Shared Floating World Switcher (Ortak Yüzen Dünya Değiştirici)
   Dynamically resolves ROOT_URL so navigation works identically across:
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

  const ROOT_URL = getRootUrl();

  // Destination registry (hedef listesi) — index maps to Alt+0 .. Alt+5
  const WORLDS = [
    {
      key: "0",
      label: "00 · Hub & Classic",
      shortLabel: "Hub & Classic",
      url: ROOT_URL + "index.html",
      color: "#38bdf8",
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
      label: "★ AlgoLab Studio",
      shortLabel: "AlgoLab Studio",
      url: ROOT_URL + "projects/algolab/index.html",
      color: "#34d399",
    },
  ];

  // Determine active route (aktif sayfa tespiti)
  const currentPath = normalizePath(window.location.href);
  let activeWorld = WORLDS[0];

  for (let i = 0; i < WORLDS.length; i += 1) {
    if (normalizePath(WORLDS[i].url) === currentPath) {
      activeWorld = WORLDS[i];
      break;
    }
  }

  /**
   * Build the floating dock DOM (DOM ağacını oluştur) safely using createElement
   * instead of injecting untrusted HTML strings.
   */
  function mountSwitcher() {
    if (!document.body) {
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
    hint.textContent = "Alt + 0–5";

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

    const footer = document.createElement("div");
    footer.className = "ws-panel-footer";

    const footerLeft = document.createElement("span");
    footerLeft.textContent = "Mahmut Gök · Theme Lab";

    const footerRight = document.createElement("span");
    footerRight.textContent = "Esc to close";

    footer.appendChild(footerLeft);
    footer.appendChild(footerRight);

    panel.appendChild(header);
    panel.appendChild(list);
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

    // Close on click outside the dock (dışarı tıklanınca kapat)
    document.addEventListener("click", function (event) {
      if (isOpen && !nav.contains(event.target)) {
        setOpen(false, false);
      }
    });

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

    // Global keyboard handlers: Escape to close, Alt+0..Alt+5 to switch worlds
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

      let digit = null;
      if (event.key >= "0" && event.key <= "5") {
        digit = event.key;
      } else if (/^Digit[0-5]$/.test(event.code)) {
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
        window.location.href = targetWorld.url;
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountSwitcher);
  } else {
    mountSwitcher();
  }
})();
