/* ==========================================================================
   THE HANGAR // SECTOR 01 — Interactive Tactical HUD Script
   Zero-dependency Vanilla ES6+ JavaScript (bağımlılıksız saf JavaScript).
   Modules (modüller):
     1. Dual-mode switcher persisted in localStorage (çift mod + kalıcı depolama)
     2. Freight Elevator scroll-tracking rail (dikey asansör kaydırma göstergesi)
     3. Encrypted Archive accordion drawers & Decrypt All toggle (şifreli arşiv panelleri)
     4. Quick-Jump Command Palette triggered by "/" or button (komut paleti)
   ========================================================================== */

(function () {
  "use strict";

  const MODE_STORAGE_KEY = "bunker_sector_mode";
  const VALID_MODES = new Set(["wayne", "stark"]);

  /* ------------------------------------------------------------------------
     1. Dual-Mode Live Switcher (Wayne // Bunker ↔ Stark // Penthouse)
     ------------------------------------------------------------------------ */
  const htmlEl = document.documentElement;
  const modeButtons = Array.from(document.querySelectorAll("[data-mode-btn]"));
  const telModeLabel = document.getElementById("tel-mode-label");

  function getSavedMode() {
    try {
      const saved = window.localStorage.getItem(MODE_STORAGE_KEY);
      if (saved && VALID_MODES.has(saved)) {
        return saved;
      }
    } catch (_err) {
      // Ignore storage errors in restricted private browsing (gizli sekme)
    }
    return "wayne";
  }

  function applyMode(mode) {
    const safeMode = VALID_MODES.has(mode) ? mode : "wayne";
    htmlEl.setAttribute("data-mode", safeMode);

    modeButtons.forEach((btn) => {
      const isActive = btn.getAttribute("data-mode-btn") === safeMode;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    if (telModeLabel) {
      telModeLabel.textContent =
        safeMode === "stark" ? "STARK // PENTHOUSE" : "WAYNE // BUNKER";
    }

    try {
      window.localStorage.setItem(MODE_STORAGE_KEY, safeMode);
    } catch (_err) {
      // Non-fatal fallback if localStorage is unavailable
    }
  }

  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      applyMode(btn.getAttribute("data-mode-btn"));
    });
  });

  // Initialize from saved preference on page load (açılışta kayıtlı modu yükle)
  applyMode(getSavedMode());

  /* ------------------------------------------------------------------------
     2. Freight Elevator Scroll-Position Indicator
     Tracks vertical scroll ratio and highlights the active floor section.
     ------------------------------------------------------------------------ */
  const sections = Array.from(document.querySelectorAll("[data-floor]"));
  const railStops = Array.from(document.querySelectorAll("[data-floor-target]"));
  const railProgress = document.getElementById("rail-progress");
  const railCarriage = document.getElementById("rail-carriage");
  const railFloorReadout = document.getElementById("rail-floor-readout");
  const telFloorLabel = document.getElementById("tel-floor-label");

  let scrollTickQueued = false;

  function setActiveFloor(sectionId, floorCode) {
    railStops.forEach((link) => {
      const active = link.getAttribute("data-floor-target") === sectionId;
      link.classList.toggle("is-active", active);
      if (active) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });

    if (railFloorReadout) {
      railFloorReadout.textContent = floorCode;
    }
    if (telFloorLabel) {
      telFloorLabel.textContent = floorCode;
    }
  }

  function updateElevator() {
    scrollTickQueued = false;

    const scrollTop = window.scrollY || window.pageYOffset;
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight
    );
    const ratio = Math.min(1, Math.max(0, scrollTop / maxScroll));
    const percent = (ratio * 100).toFixed(2) + "%";

    const isCompactViewport = window.matchMedia("(max-width: 900px)").matches;
    if (railProgress) {
      if (isCompactViewport) {
        railProgress.style.width = percent;
        railProgress.style.height = "100%";
      } else {
        railProgress.style.height = percent;
        railProgress.style.width = "100%";
      }
    }
    if (railCarriage && !isCompactViewport) {
      railCarriage.style.top = percent;
    }

    // Choose the floor whose top edge has passed the reading threshold (okuma eşiği)
    const readingLine = scrollTop + window.innerHeight * 0.34;
    let activeSection = sections[0];

    for (let i = 0; i < sections.length; i += 1) {
      if (sections[i].offsetTop <= readingLine) {
        activeSection = sections[i];
      }
    }

    // Near bottom of document, snap to the last floor (LVL B4)
    if (scrollTop + window.innerHeight >= document.documentElement.scrollHeight - 24) {
      activeSection = sections[sections.length - 1];
    }

    if (activeSection) {
      setActiveFloor(
        activeSection.id,
        activeSection.getAttribute("data-floor") || "LVL PH"
      );
    }
  }

  function requestElevatorUpdate() {
    if (!scrollTickQueued) {
      scrollTickQueued = true;
      window.requestAnimationFrame(updateElevator);
    }
  }

  window.addEventListener("scroll", requestElevatorUpdate, { passive: true });
  window.addEventListener("resize", requestElevatorUpdate, { passive: true });
  updateElevator();

  /* ------------------------------------------------------------------------
     3. Encrypted Archive Drawers (Accordion / Akordiyon Paneller)
     Each panel toggles individually, or all toggle via "Decrypt All".
     ------------------------------------------------------------------------ */
  const drawers = Array.from(document.querySelectorAll("[data-drawer]"));
  const archiveCounter = document.getElementById("archive-counter");
  const telArchiveStatus = document.getElementById("tel-archive-status");
  const decryptAllBtn = document.getElementById("decrypt-all-btn");

  function setDrawerOpen(drawerEl, isOpen) {
    const trigger = drawerEl.querySelector(".drawer-trigger");
    const body = drawerEl.querySelector(".drawer-body");
    const stateLabel = drawerEl.querySelector(".drawer-state");

    drawerEl.classList.toggle("is-open", isOpen);
    if (trigger) {
      trigger.setAttribute("aria-expanded", String(isOpen));
    }
    if (body) {
      body.hidden = !isOpen;
    }
    if (stateLabel) {
      stateLabel.textContent = isOpen ? "DECRYPTED" : "ENCRYPTED";
    }
  }

  function syncArchiveStatus() {
    const openCount = drawers.filter((d) => d.classList.contains("is-open")).length;
    const total = drawers.length;
    const statusText = `${openCount} / ${total} DECRYPTED`;

    if (archiveCounter) {
      archiveCounter.textContent = statusText;
    }
    if (telArchiveStatus) {
      telArchiveStatus.textContent = statusText;
    }
    if (decryptAllBtn) {
      decryptAllBtn.textContent = openCount === total ? "Lock All" : "Decrypt All";
    }
  }

  drawers.forEach((drawerEl) => {
    const trigger = drawerEl.querySelector(".drawer-trigger");
    if (!trigger) {
      return;
    }
    trigger.addEventListener("click", () => {
      const nextState = !drawerEl.classList.contains("is-open");
      setDrawerOpen(drawerEl, nextState);
      syncArchiveStatus();
      requestElevatorUpdate();
    });
  });

  if (decryptAllBtn) {
    decryptAllBtn.addEventListener("click", () => {
      const allOpen = drawers.every((d) => d.classList.contains("is-open"));
      drawers.forEach((drawerEl) => setDrawerOpen(drawerEl, !allOpen));
      syncArchiveStatus();
      requestElevatorUpdate();
    });
  }

  syncArchiveStatus();

  /* ------------------------------------------------------------------------
     4. Quick-Jump Command Palette (Klavye Komut Paleti)
     Opens with "/" key (outside form fields) or button; closes with Esc.
     ------------------------------------------------------------------------ */
  const paletteBackdrop = document.getElementById("command-palette");
  const paletteInput = document.getElementById("palette-input");
  const paletteResults = document.getElementById("palette-results");
  const cmdOpenBtn = document.getElementById("cmd-open-btn");
  const paletteCloseBtn = document.getElementById("palette-close-btn");
  const extraPaletteOpeners = Array.from(document.querySelectorAll("[data-open-palette]"));

  let lastFocusedEl = null;
  let selectedIndex = 0;
  let filteredCommands = [];

  function jumpToFloor(id) {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function openDrawerAndJump(drawerId) {
    const drawerEl = document.getElementById(drawerId);
    if (drawerEl) {
      setDrawerOpen(drawerEl, true);
      syncArchiveStatus();
      drawerEl.scrollIntoView({ behavior: "smooth", block: "start" });
      requestElevatorUpdate();
    }
  }

  function openUrl(url, external) {
    if (external) {
      window.open(url, "_blank", "noopener,noreferrer");
    } else {
      window.location.href = url;
    }
  }

  // Command registry (komut dizini)
  const COMMANDS = [
    {
      group: "FLOOR",
      label: "LVL PH — Identity & Hero",
      hint: "#lvl-ph",
      keywords: "hero identity top surface mahmut",
      run: () => jumpToFloor("lvl-ph"),
    },
    {
      group: "FLOOR",
      label: "LVL B1 — About & Dossier",
      hint: "#lvl-b1",
      keywords: "about dossier bio background",
      run: () => jumpToFloor("lvl-b1"),
    },
    {
      group: "FLOOR",
      label: "LVL B2 — Active Projects",
      hint: "#lvl-b2",
      keywords: "projects bays domcrawler crawler algolab studysprint nashi",
      run: () => jumpToFloor("lvl-b2"),
    },
    {
      group: "FLOOR",
      label: "LVL B3 — Labs & Research Archive",
      hint: "#lvl-b3",
      keywords: "archive labs research week3 encrypted",
      run: () => jumpToFloor("lvl-b3"),
    },
    {
      group: "FLOOR",
      label: "LVL B4 — Skills Matrix & Comms Uplink",
      hint: "#lvl-b4",
      keywords: "skills contact comms uplink email github linkedin",
      run: () => jumpToFloor("lvl-b4"),
    },
    {
      group: "MODE",
      label: "Switch to WAYNE // BUNKER Mode",
      hint: "Amber / Carbon",
      keywords: "wayne bunker amber dark batman obsidian",
      run: () => applyMode("wayne"),
    },
    {
      group: "MODE",
      label: "Switch to STARK // PENTHOUSE Mode",
      hint: "Cyan / Slate",
      keywords: "stark penthouse cyan titanium ironman",
      run: () => applyMode("stark"),
    },
    {
      group: "ARCHIVE",
      label: "Decrypt All Research Drawers",
      hint: "LVL B3",
      keywords: "decrypt open all expand archive",
      run: () => {
        drawers.forEach((d) => setDrawerOpen(d, true));
        syncArchiveStatus();
        jumpToFloor("lvl-b3");
      },
    },
    {
      group: "ARCHIVE",
      label: "Lock All Research Drawers",
      hint: "LVL B3",
      keywords: "lock close collapse all archive",
      run: () => {
        drawers.forEach((d) => setDrawerOpen(d, false));
        syncArchiveStatus();
        jumpToFloor("lvl-b3");
      },
    },
    {
      group: "ARCHIVE",
      label: "Open ARC-01 · MIHENK 5-Model Table",
      hint: "Turkish LLM",
      keywords: "mihenk benchmark llm gemini gpt oss turkish",
      run: () => openDrawerAndJump("drawer-mihenk"),
    },
    {
      group: "ARCHIVE",
      label: "Open ARC-02 · Multimodal 16:9 Gallery",
      hint: "Images + Video",
      keywords: "multimodal gallery imagen banana flux sd35 sana ltx video",
      run: () => openDrawerAndJump("drawer-multimodal"),
    },
    {
      group: "ARCHIVE",
      label: "Open ARC-03 · 1 in 8 Billion Analysis",
      hint: "1in8b.life",
      keywords: "1in8b billion game mechanics analysis",
      run: () => openDrawerAndJump("drawer-1in8b"),
    },
    {
      group: "ARCHIVE",
      label: "Open ARC-04 · TurkishMMLU & GSM8K Datasets",
      hint: "Hugging Face",
      keywords: "dataset turkishmmlu gsm8k huggingface",
      run: () => openDrawerAndJump("drawer-datasets"),
    },
    {
      group: "PROJECT",
      label: "DOMCrawler IK Lab",
      hint: "Flagship App",
      keywords: "domcrawler crawler spider ik inverse kinematics lab prototype",
      run: () => openUrl("../../projects/dom-crawler/index.html", false),
    },
    {
      group: "CRAWLER",
      label: "Release / Dock DOMCrawler",
      hint: "Alt+C",
      keywords: "release dock toggle spider crawler overlay bot",
      run: () => {
        const trigger = document.querySelector("[data-release-crawler]");
        if (trigger) {
          trigger.click();
        }
      },
    },
    {
      group: "PROJECT",
      label: "Launch AlgoLab (Pathfinding & Sorting)",
      hint: "Local App",
      keywords: "algolab pathfinding sorting astar dijkstra bfs dfs",
      run: () => openUrl("../../projects/algolab/index.html", false),
    },
    {
      group: "LINK",
      label: "StudySprint — Live Demo",
      hint: "Vercel ↗",
      keywords: "studysprint pomodoro timer vercel live",
      run: () => openUrl("https://study-sprint-tan.vercel.app", true),
    },
    {
      group: "LINK",
      label: "StudySprint — GitHub Repo",
      hint: "GitHub ↗",
      keywords: "studysprint source github",
      run: () => openUrl("https://github.com/MahmutGok/study-sprint", true),
    },
    {
      group: "LINK",
      label: "Nashi App — My Fork",
      hint: "GitHub ↗",
      keywords: "nashi fork audit desktop",
      run: () => openUrl("https://github.com/MahmutGok/nashi-app", true),
    },
    {
      group: "LINK",
      label: "GitHub Profile — @MahmutGok",
      hint: "External ↗",
      keywords: "github profile contact",
      run: () => openUrl("https://github.com/MahmutGok", true),
    },
    {
      group: "LINK",
      label: "LinkedIn Profile — Mahmut Gök",
      hint: "External ↗",
      keywords: "linkedin profile contact",
      run: () => openUrl("https://www.linkedin.com/in/mahmut-gok", true),
    },
    {
      group: "LINK",
      label: "Hugging Face Profile — GokMahm0t",
      hint: "External ↗",
      keywords: "huggingface profile hf contact",
      run: () => openUrl("https://huggingface.co/GokMahm0t", true),
    },
    {
      group: "LINK",
      label: "Send Email — gokmahmut11@gmail.com",
      hint: "mailto",
      keywords: "email mail contact gokmahmut11",
      run: () => openUrl("mailto:gokmahmut11@gmail.com", false),
    },
    {
      group: "NAV",
      label: "Return to Portfolio Hub",
      hint: "../../index.html",
      keywords: "hub home worlds main",
      run: () => openUrl("../../index.html", false),
    },
  ];

  function renderPaletteList() {
    if (!paletteResults) {
      return;
    }

    paletteResults.innerHTML = "";

    if (filteredCommands.length === 0) {
      const emptyLi = document.createElement("li");
      emptyLi.className = "palette-empty";
      emptyLi.textContent = "No matching commands.";
      paletteResults.appendChild(emptyLi);
      return;
    }

    filteredCommands.forEach((cmd, idx) => {
      const li = document.createElement("li");
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(idx === selectedIndex));

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "palette-item" + (idx === selectedIndex ? " is-selected" : "");

      const left = document.createElement("span");
      left.className = "palette-item-left";

      const group = document.createElement("span");
      group.className = "palette-item-group";
      group.textContent = cmd.group;

      const label = document.createElement("span");
      label.textContent = cmd.label;

      const hint = document.createElement("span");
      hint.className = "palette-item-hint";
      hint.textContent = cmd.hint;

      left.appendChild(group);
      left.appendChild(label);
      btn.appendChild(left);
      btn.appendChild(hint);

      btn.addEventListener("mouseenter", () => {
        selectedIndex = idx;
        updateSelectedRow();
      });

      btn.addEventListener("click", () => {
        executeCommand(cmd);
      });

      li.appendChild(btn);
      paletteResults.appendChild(li);
    });
  }

  function updateSelectedRow() {
    if (!paletteResults) {
      return;
    }
    const items = Array.from(paletteResults.querySelectorAll(".palette-item"));
    items.forEach((btn, idx) => {
      const active = idx === selectedIndex;
      btn.classList.toggle("is-selected", active);
      const option = btn.parentElement;
      if (option) {
        option.setAttribute("aria-selected", String(active));
      }
      if (active) {
        btn.scrollIntoView({ block: "nearest" });
      }
    });
  }

  function filterCommands(query) {
    const q = query.trim().toLowerCase();
    if (!q) {
      filteredCommands = COMMANDS.slice();
    } else {
      filteredCommands = COMMANDS.filter((cmd) => {
        const haystack = `${cmd.group} ${cmd.label} ${cmd.hint} ${cmd.keywords}`.toLowerCase();
        return haystack.includes(q);
      });
    }
    selectedIndex = 0;
    renderPaletteList();
  }

  function openPalette() {
    if (!paletteBackdrop || !paletteInput) {
      return;
    }
    lastFocusedEl = document.activeElement;
    paletteBackdrop.hidden = false;
    paletteInput.value = "";
    filterCommands("");
    paletteInput.focus();
  }

  function closePalette() {
    if (!paletteBackdrop) {
      return;
    }
    paletteBackdrop.hidden = true;
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
    }
  }

  function executeCommand(cmd) {
    closePalette();
    if (cmd && typeof cmd.run === "function") {
      cmd.run();
    }
  }

  if (cmdOpenBtn) {
    cmdOpenBtn.addEventListener("click", openPalette);
  }

  extraPaletteOpeners.forEach((btn) => {
    btn.addEventListener("click", openPalette);
  });

  if (paletteCloseBtn) {
    paletteCloseBtn.addEventListener("click", closePalette);
  }

  if (paletteBackdrop) {
    paletteBackdrop.addEventListener("click", (event) => {
      if (event.target === paletteBackdrop) {
        closePalette();
      }
    });
  }

  if (paletteInput) {
    paletteInput.addEventListener("input", () => {
      filterCommands(paletteInput.value);
    });

    paletteInput.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        if (filteredCommands.length > 0) {
          selectedIndex = (selectedIndex + 1) % filteredCommands.length;
          updateSelectedRow();
        }
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        if (filteredCommands.length > 0) {
          selectedIndex =
            (selectedIndex - 1 + filteredCommands.length) % filteredCommands.length;
          updateSelectedRow();
        }
      } else if (event.key === "Enter") {
        event.preventDefault();
        if (filteredCommands[selectedIndex]) {
          executeCommand(filteredCommands[selectedIndex]);
        }
      }
    });
  }

  // Global keyboard shortcuts: "/" opens palette, "Esc" closes it
  document.addEventListener("keydown", (event) => {
    const isPaletteOpen = paletteBackdrop && !paletteBackdrop.hidden;

    if (event.key === "Escape" && isPaletteOpen) {
      event.preventDefault();
      closePalette();
      return;
    }

    if (event.key === "/" && !isPaletteOpen && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const target = event.target;
      const tag = target && target.tagName ? target.tagName.toLowerCase() : "";
      const isEditable =
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        (target && target.isContentEditable);

      if (!isEditable) {
        event.preventDefault();
        openPalette();
      }
    }
  });
})();
