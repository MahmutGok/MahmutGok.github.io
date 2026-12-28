/* ==========================================================================
   Shared Global Command Palette (Ctrl+K) & 30s Recruiter Summary Modal
   Zero-dependency overlay shared across V1 Hub, V2 Kinetic, 4 themes,
   DOMCrawler Lab, AlgoLab Studio, QuantDesk Lab, and PacketPulse Lab.
   ========================================================================== */

(function () {
  "use strict";

  if (window.__mgCommandHubInitialized) {
    return;
  }
  window.__mgCommandHubInitialized = true;

  const EMAIL = "gokmahmut11@gmail.com";

  function getRootUrl() {
    const scriptEl =
      document.currentScript ||
      document.querySelector('script[src*="command-hub.js"]') ||
      document.querySelector('script[src*="world-switcher.js"]');

    if (scriptEl && scriptEl.src) {
      const cleanSrc = scriptEl.src.split("#")[0].split("?")[0];
      const stripped = cleanSrc.replace(/shared\/(command-hub|world-switcher)\.js$/i, "");
      if (stripped !== cleanSrc) {
        return stripped.endsWith("/") ? stripped : stripped + "/";
      }
    }
    return new URL("./", window.location.href).href;
  }

  function isHubPage() {
    const path = decodeURIComponent(window.location.pathname).replace(/\\/g, "/").toLowerCase();
    const rootPath = decodeURIComponent(new URL(ROOT_URL).pathname).replace(/\\/g, "/").toLowerCase();
    return path === rootPath || path === rootPath + "index.html";
  }

  function getLang() {
    try {
      return window.localStorage.getItem("mg-lang") === "tr" ? "tr" : "en";
    } catch (_err) {
      return "en";
    }
  }

  const ROOT_URL = getRootUrl();

  const COPY = {
    en: {
      searchPlaceholder: "Jump to a world, section, or action...",
      empty: "No matching command found.",
      footerLeft: "↑↓ Navigate · Enter Open",
      footerRight: "Esc Close",
      groupWorlds: "Worlds & Labs",
      groupSections: "Hub Sections",
      groupActions: "Quick Actions",
      recKicker: "30-Second Overview",
      recTitle: "Mahmut Gök",
      recSubtitle: "1st-year Computer Engineering Student · CS Basics & AI-Assisted Web Builds",
      recSummaryLabel: "Profile",
      recSummary:
        "Studying Java, Python, algorithms, and security basics. I prototype interactive web projects with AI assistance while testing, reviewing, and learning how the underlying code works, alongside running reproducible LLM benchmarks.",
      recBuildsLabel: "Live Highlights",
      recBuilds: [
        { title: "PacketPulse", desc: "TCP/TLS handshakes, SYN flood defense, CIDR firewall rules, SHA-256 avalanche & Diffie-Hellman lab.", meta: "Open Lab →", href: "projects/packetpulse/index.html" },
        { title: "QuantDesk", desc: "FIFO order book, market-making bot, Monte Carlo GBM & Black-Scholes Greeks with EN/TR notes.", meta: "Open Lab →", href: "projects/quantdesk/index.html" },
        { title: "DOMCrawler", desc: "2.5D analytical IK spider walking real DOM words via 120×120px Spatial Hash Grid.", meta: "Open Lab →", href: "projects/dom-crawler/index.html" },
        { title: "AlgoLab", desc: "A*, Dijkstra, BFS, DFS & 5 sorting algorithms with Step+1 and EN/TR notes.", meta: "Open Studio →", href: "projects/algolab/index.html" },
      ],
      recStackLabel: "Core Stack",
      recEvalPrefix: "Dec 2026 Benchmark: ",
      recEvalText: "CS-TR-10 Turkish debugging eval (10/10 in 4s on Helium Low vs 69s on Carbon High; 429 limits logged openly).",
      recEvalLink: "Raw JSON →",
      recCopyEmail: "Copy Email",
      recCopied: "Copied ✓",
      recOpenV2: "Open V2 Kinetic →",
      actSummary: "Open 30s Recruiter Summary",
      actSummarySub: "One-screen overview of profile, projects, and contact",
      actCrawler: "Release / Dock DOMCrawler Spider",
      actCrawlerSub: "Deploy the 2.5D IK spider-bot onto this page",
      actCopyEmail: "Copy Email Address",
      actLang: "Switch Language (EN → TR)",
      actLangSub: "Toggle Hub & modal copy between English and Turkish",
      secThemes: "Themes (Interactive Worlds)",
      secProjects: "Projects",
      secNotes: "Engineering Notes",
      secLabs: "Labs & Research Archive",
      secSkills: "Skills & Learning",
      secActivity: "GitHub Activity",
      secContact: "Contact",
    },
    tr: {
      searchPlaceholder: "Dünya, bölüm veya eylem ara...",
      empty: "Eşleşen komut bulunamadı.",
      footerLeft: "↑↓ Gezin · Enter Aç",
      footerRight: "Esc Kapat",
      groupWorlds: "Dünyalar ve Lablar",
      groupSections: "Hub Bölümleri",
      groupActions: "Hızlı Eylemler",
      recKicker: "30 Saniyelik Özet",
      recTitle: "Mahmut Gök",
      recSubtitle: "1. Sınıf Bilgisayar Mühendisliği Öğrencisi · CS Temelleri & AI Destekli Web",
      recSummaryLabel: "Profil",
      recSummary:
        "Java, Python, algoritmalar ve güvenlik temelleri üzerine çalışıyorum. Etkileşimli web projelerini yapay zekâ desteğiyle geliştirip test ediyor, arka planındaki kodu inceleyerek öğreniyor ve tekrarlanabilir LLM değerlendirmeleri yapıyorum.",
      recBuildsLabel: "Öne Çıkan Canlı Projeler",
      recBuilds: [
        { title: "PacketPulse", desc: "TCP/TLS el sıkışma, SYN flood savunması, CIDR güvenlik duvarı, SHA-256 ve Diffie-Hellman laboratuvarı.", meta: "Lab'ı Aç →", href: "projects/packetpulse/index.html" },
        { title: "QuantDesk", desc: "FIFO emir defteri, piyasa yapıcı bot, Monte Carlo GBM ve Black-Scholes Greeks (EN/TR notlarla).", meta: "Lab'ı Aç →", href: "projects/quantdesk/index.html" },
        { title: "DOMCrawler", desc: "120×120px Spatial Hash Grid ile DOM kelimeleri üstünde yürüyen 2.5D IK örümcek.", meta: "Lab'ı Aç →", href: "projects/dom-crawler/index.html" },
        { title: "AlgoLab", desc: "A*, Dijkstra, BFS, DFS ve 5 sıralama algoritması (Adım+1 ve EN/TR notlarla).", meta: "Stüdyoyu Aç →", href: "projects/algolab/index.html" },
      ],
      recStackLabel: "Temel Araçlar",
      recEvalPrefix: "Ara 2026 Testi: ",
      recEvalText: "CS-TR-10 Türkçe hata ayıklama testi (Helium Low 4 sn 10/10 vs Carbon High 69 sn; 429 sınırları açıkça kayıtlı).",
      recEvalLink: "Ham JSON →",
      recCopyEmail: "E-postayı Kopyala",
      recCopied: "Kopyalandı ✓",
      recOpenV2: "V2 Kinetik Aç →",
      actSummary: "30 Saniyelik Özeti Aç",
      actSummarySub: "Profil, projeler ve iletişimin tek ekranlık özeti",
      actCrawler: "DOMCrawler Örümceğini Bırak / Topla",
      actCrawlerSub: "2.5D IK örümceğini bu sayfada çalıştır",
      actCopyEmail: "E-posta Adresini Kopyala",
      actLang: "Dili Değiştir (TR → EN)",
      actLangSub: "Hub ve pencere metinlerini Türkçe / İngilizce değiştir",
      secThemes: "Temalar (Etkileşimli Dünyalar)",
      secProjects: "Projeler",
      secNotes: "Mühendislik Notları",
      secLabs: "Lablar ve Araştırma Arşivi",
      secSkills: "Yetenekler ve Öğrenme",
      secActivity: "GitHub Aktivitesi",
      secContact: "İletişim",
    },
  };

  function navigateTo(url, label, color) {
    if (typeof window.__mgNavigateWithVeil === "function") {
      window.__mgNavigateWithVeil(url, label, color);
    } else {
      window.location.href = url;
    }
  }

  function jumpToHubSection(hash) {
    if (isHubPage()) {
      const target = document.getElementById(hash.replace(/^#/, ""));
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }
    window.location.href = ROOT_URL + "index.html" + hash;
  }

  function copyEmailFallback() {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(EMAIL);
    }
    return new Promise(function (resolve, reject) {
      try {
        const helper = document.createElement("textarea");
        helper.value = EMAIL;
        helper.setAttribute("readonly", "");
        helper.style.position = "fixed";
        helper.style.top = "-9999px";
        document.body.appendChild(helper);
        helper.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(helper);
        if (ok) resolve();
        else reject(new Error("copy failed"));
      } catch (err) {
        reject(err);
      }
    });
  }

  function getCommands() {
    const t = COPY[getLang()];
    const inCrawlerLab = window.location.pathname.toLowerCase().indexOf("/projects/dom-crawler/") !== -1;

    const list = [
      // Worlds & Labs
      { group: t.groupWorlds, title: "00 · Hub & Classic", sub: "Warm Matte Dark portfolio hub", keywords: "home v1 main classic ana sayfa", kbd: "Alt+0", color: "#e08e45", run: function () { navigateTo(ROOT_URL + "index.html", "00 · Hub & Classic", "#e08e45"); } },
      { group: t.groupWorlds, title: "V2 · Kinetic Scroll Showcase", sub: "7 scroll-choreographed interactive acts", keywords: "v2 kinetic scroll animasyon", kbd: "Alt+7", color: "#ff6b4a", run: function () { navigateTo(ROOT_URL + "v2/index.html", "V2 · Kinetic Scroll", "#ff6b4a"); } },
      { group: t.groupWorlds, title: "01 · Abyssal Dive", sub: "0–4,000m ocean dive HUD & sonar", keywords: "scuba dive ocean sea deniz dalis sonar", kbd: "Alt+1", color: "#2dd4bf", run: function () { navigateTo(ROOT_URL + "themes/scuba/index.html", "01 · Abyssal Dive", "#2dd4bf"); } },
      { group: t.groupWorlds, title: "02 · Tactical Hangar", sub: "Wayne Bunker ↔ Stark Penthouse HUD", keywords: "bunker penthouse batman ironman wayne stark hangar", kbd: "Alt+2", color: "#f59e0b", run: function () { navigateTo(ROOT_URL + "themes/bunker/index.html", "02 · Tactical Hangar", "#f59e0b"); } },
      { group: t.groupWorlds, title: "03 · Voyager Flight Deck", sub: "Starfield canvas & orbital telemetry", keywords: "orbital space starfield voyager uzay", kbd: "Alt+3", color: "#a78bfa", run: function () { navigateTo(ROOT_URL + "themes/orbital/index.html", "03 · Voyager Flight Deck", "#a78bfa"); } },
      { group: t.groupWorlds, title: "04 · Drafting Blueprint", sub: "Vellum drafting sheet & CRT oscilloscope", keywords: "architect blueprint vellum crt oscilloscope cizim", kbd: "Alt+4", color: "#60a5fa", run: function () { navigateTo(ROOT_URL + "themes/architect/index.html", "04 · Drafting Blueprint", "#60a5fa"); } },
      { group: t.groupWorlds, title: "★ DOMCrawler IK Lab", sub: "2.5D two-bone IK spider engine", keywords: "domcrawler spider ik kinematics orumcek", kbd: "Alt+5", color: "#f43f5e", run: function () { navigateTo(ROOT_URL + "projects/dom-crawler/index.html", "★ DOMCrawler IK Lab", "#f43f5e"); } },
      { group: t.groupWorlds, title: "AlgoLab Studio", sub: "A*, Dijkstra, BFS, DFS & 5 sorts", keywords: "algolab astar dijkstra bfs dfs sort algorithm", kbd: "Alt+6", color: "#34d399", run: function () { navigateTo(ROOT_URL + "projects/algolab/index.html", "AlgoLab Studio", "#34d399"); } },
      { group: t.groupWorlds, title: "★ QuantDesk Lab", sub: "FIFO Order Book, Market-Making Bot, Monte Carlo GBM & Black-Scholes Greeks", keywords: "quant citadel goldman orderbook market maker black scholes monte carlo options finance", kbd: "Alt+8", color: "#e08e45", run: function () { navigateTo(ROOT_URL + "projects/quantdesk/index.html", "★ QuantDesk Lab", "#e08e45"); } },
      { group: t.groupWorlds, title: "★ PacketPulse Lab", sub: "TCP/TLS Handshakes, SYN Flood, CIDR Firewall, SHA-256 Avalanche & Diffie-Hellman", keywords: "packet network cyber security firewall tcp tls ddos syn flood cidr sha256 crypto diffie hellman ag guvenlik", kbd: "Alt+9", color: "#38bdf8", run: function () { navigateTo(ROOT_URL + "projects/packetpulse/index.html", "★ PacketPulse Lab", "#38bdf8"); } },

      // Hub Sections
      { group: t.groupSections, title: t.secThemes, sub: "#worlds", keywords: "themes temalar worlds dunyalar", kbd: "", color: "#e08e45", run: function () { jumpToHubSection("#worlds"); } },
      { group: t.groupSections, title: t.secProjects, sub: "#projects", keywords: "projects projeler", kbd: "", color: "#e08e45", run: function () { jumpToHubSection("#projects"); } },
      { group: t.groupSections, title: t.secNotes, sub: "#notes", keywords: "notes notlar blog rss writing", kbd: "", color: "#e08e45", run: function () { jumpToHubSection("#notes"); } },
      { group: t.groupSections, title: t.secLabs, sub: "#labs", keywords: "labs archive benchmark cs-tr-10 mihenk", kbd: "", color: "#e08e45", run: function () { jumpToHubSection("#labs"); } },
      { group: t.groupSections, title: t.secSkills, sub: "#skills", keywords: "skills yetenekler stack java python", kbd: "", color: "#e08e45", run: function () { jumpToHubSection("#skills"); } },
      { group: t.groupSections, title: t.secActivity, sub: "#activity", keywords: "github activity heatmap commits katki", kbd: "", color: "#e08e45", run: function () { jumpToHubSection("#activity"); } },
      { group: t.groupSections, title: t.secContact, sub: "#contact", keywords: "contact iletisim email linkedin", kbd: "", color: "#e08e45", run: function () { jumpToHubSection("#contact"); } },

      // Quick Actions
      { group: t.groupActions, title: t.actSummary, sub: t.actSummarySub, keywords: "30s recruiter summary ozet cv", kbd: "", color: "#e08e45", run: function () { openRecruiter(); } },
      { group: t.groupActions, title: t.actCopyEmail, sub: EMAIL, keywords: "email mail copy kopyala", kbd: "", color: "#34d399", run: function () { copyEmailFallback(); } },
      {
        group: t.groupActions,
        title: t.actLang,
        sub: t.actLangSub,
        keywords: "language turkish english tr en dil",
        kbd: "",
        color: "#a78bfa",
        run: function () {
          const next = getLang() === "en" ? "tr" : "en";
          try {
            window.localStorage.setItem("mg-lang", next);
          } catch (_err) {
            // ignore storage errors
          }
          window.dispatchEvent(new CustomEvent("mg:lang-change", { detail: { lang: next } }));
        },
      },
    ];

    if (!inCrawlerLab) {
      list.splice(list.length - 2, 0, {
        group: t.groupActions,
        title: t.actCrawler,
        sub: t.actCrawlerSub,
        keywords: "spider bot overlay crawler orumcek",
        kbd: "Alt+C",
        color: "#f43f5e",
        run: function () {
          const btn = document.querySelector("[data-release-crawler]");
          if (btn) btn.click();
        },
      });
    }

    return list;
  }

  let cmdBackdrop = null;
  let cmdInput = null;
  let cmdList = null;
  let cmdFooterLeft = null;
  let cmdFooterRight = null;
  let recBackdrop = null;
  let recNodes = {};

  let filteredCommands = [];
  let selectedIndex = 0;
  let lastFocus = null;
  let activeModal = null; // "cmd" | "rec" | null

  function renderCommandList() {
    if (!cmdList) return;
    const t = COPY[getLang()];
    const query = cmdInput ? cmdInput.value.trim().toLowerCase() : "";
    const all = getCommands();

    filteredCommands = query
      ? all.filter(function (c) {
          return (
            c.title.toLowerCase().indexOf(query) !== -1 ||
            c.sub.toLowerCase().indexOf(query) !== -1 ||
            c.group.toLowerCase().indexOf(query) !== -1 ||
            (c.keywords && c.keywords.toLowerCase().indexOf(query) !== -1)
          );
        })
      : all;

    if (selectedIndex >= filteredCommands.length) {
      selectedIndex = 0;
    }

    cmdList.textContent = "";

    if (!filteredCommands.length) {
      const empty = document.createElement("p");
      empty.className = "mg-cmd-empty";
      empty.textContent = t.empty;
      cmdList.appendChild(empty);
      return;
    }

    let lastGroup = "";
    filteredCommands.forEach(function (cmd, idx) {
      if (cmd.group !== lastGroup) {
        lastGroup = cmd.group;
        const g = document.createElement("p");
        g.className = "mg-cmd-group-label";
        g.textContent = cmd.group;
        cmdList.appendChild(g);
      }

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mg-cmd-item" + (idx === selectedIndex ? " is-selected" : "");
      btn.setAttribute("role", "option");
      btn.setAttribute("aria-selected", String(idx === selectedIndex));
      btn.style.setProperty("--cmd-color", cmd.color || "#e08e45");

      const dot = document.createElement("span");
      dot.className = "mg-cmd-dot";
      dot.setAttribute("aria-hidden", "true");

      const main = document.createElement("span");
      main.className = "mg-cmd-item-main";

      const title = document.createElement("span");
      title.className = "mg-cmd-item-title";
      title.textContent = cmd.title;

      const sub = document.createElement("span");
      sub.className = "mg-cmd-item-sub";
      sub.textContent = cmd.sub;

      main.appendChild(title);
      main.appendChild(sub);
      btn.appendChild(dot);
      btn.appendChild(main);

      if (cmd.kbd) {
        const kbd = document.createElement("kbd");
        kbd.className = "mg-cmd-kbd";
        kbd.textContent = cmd.kbd;
        btn.appendChild(kbd);
      }

      btn.addEventListener("mouseenter", function () {
        selectedIndex = idx;
        updateSelectedRow();
      });

      btn.addEventListener("click", function () {
        executeCommand(idx);
      });

      cmdList.appendChild(btn);
    });
  }

  function updateSelectedRow() {
    if (!cmdList) return;
    const rows = cmdList.querySelectorAll(".mg-cmd-item");
    rows.forEach(function (row, idx) {
      const isSel = idx === selectedIndex;
      row.classList.toggle("is-selected", isSel);
      row.setAttribute("aria-selected", String(isSel));
      if (isSel && typeof row.scrollIntoView === "function") {
        row.scrollIntoView({ block: "nearest" });
      }
    });
  }

  function executeCommand(idx) {
    const cmd = filteredCommands[idx];
    if (!cmd) return;
    closeAll(false);
    cmd.run();
  }

  function buildCommandModal() {
    if (cmdBackdrop || !document.body) return;

    cmdBackdrop = document.createElement("div");
    cmdBackdrop.className = "mg-cmd-backdrop";
    cmdBackdrop.setAttribute("role", "dialog");
    cmdBackdrop.setAttribute("aria-modal", "true");
    cmdBackdrop.setAttribute("aria-label", "Command palette");
    cmdBackdrop.setAttribute("hidden", "");

    const dialog = document.createElement("div");
    dialog.className = "mg-cmd-dialog";

    const row = document.createElement("div");
    row.className = "mg-cmd-search-row";

    const icon = document.createElement("span");
    icon.className = "mg-cmd-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = ">_";

    cmdInput = document.createElement("input");
    cmdInput.type = "search";
    cmdInput.className = "mg-cmd-input";
    cmdInput.setAttribute("autocomplete", "off");
    cmdInput.setAttribute("spellcheck", "false");

    const escBtn = document.createElement("button");
    escBtn.type = "button";
    escBtn.className = "mg-cmd-esc";
    escBtn.textContent = "Esc";
    escBtn.addEventListener("click", function () {
      closeAll(true);
    });

    row.appendChild(icon);
    row.appendChild(cmdInput);
    row.appendChild(escBtn);

    cmdList = document.createElement("div");
    cmdList.className = "mg-cmd-list";
    cmdList.setAttribute("role", "listbox");

    const footer = document.createElement("div");
    footer.className = "mg-cmd-footer";
    cmdFooterLeft = document.createElement("span");
    cmdFooterRight = document.createElement("span");
    footer.appendChild(cmdFooterLeft);
    footer.appendChild(cmdFooterRight);

    dialog.appendChild(row);
    dialog.appendChild(cmdList);
    dialog.appendChild(footer);
    cmdBackdrop.appendChild(dialog);
    document.body.appendChild(cmdBackdrop);

    cmdBackdrop.addEventListener("click", function (event) {
      if (event.target === cmdBackdrop) {
        closeAll(true);
      }
    });

    cmdInput.addEventListener("input", function () {
      selectedIndex = 0;
      renderCommandList();
    });

    cmdInput.addEventListener("keydown", function (event) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        if (filteredCommands.length) {
          selectedIndex = (selectedIndex + 1) % filteredCommands.length;
          updateSelectedRow();
        }
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        if (filteredCommands.length) {
          selectedIndex = (selectedIndex - 1 + filteredCommands.length) % filteredCommands.length;
          updateSelectedRow();
        }
      } else if (event.key === "Enter") {
        event.preventDefault();
        executeCommand(selectedIndex);
      }
    });

    syncModalCopy();
  }

  function buildRecruiterModal() {
    if (recBackdrop || !document.body) return;

    recBackdrop = document.createElement("div");
    recBackdrop.className = "mg-rec-backdrop";
    recBackdrop.setAttribute("role", "dialog");
    recBackdrop.setAttribute("aria-modal", "true");
    recBackdrop.setAttribute("aria-labelledby", "mg-rec-title");
    recBackdrop.setAttribute("hidden", "");

    const dialog = document.createElement("div");
    dialog.className = "mg-rec-dialog";

    // Header
    const head = document.createElement("div");
    head.className = "mg-rec-head";
    const headText = document.createElement("div");

    recNodes.kicker = document.createElement("span");
    recNodes.kicker.className = "mg-rec-kicker";
    recNodes.title = document.createElement("h2");
    recNodes.title.id = "mg-rec-title";
    recNodes.title.className = "mg-rec-title";
    recNodes.subtitle = document.createElement("p");
    recNodes.subtitle.className = "mg-rec-subtitle";

    headText.appendChild(recNodes.kicker);
    headText.appendChild(recNodes.title);
    headText.appendChild(recNodes.subtitle);

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "mg-rec-close";
    closeBtn.setAttribute("aria-label", "Close summary modal");
    closeBtn.textContent = "✕";
    closeBtn.addEventListener("click", function () {
      closeAll(true);
    });

    head.appendChild(headText);
    head.appendChild(closeBtn);

    // Summary
    const secSummary = document.createElement("div");
    secSummary.className = "mg-rec-section";
    recNodes.summaryLabel = document.createElement("p");
    recNodes.summaryLabel.className = "mg-rec-label";
    recNodes.summary = document.createElement("p");
    recNodes.summary.className = "mg-rec-summary";
    secSummary.appendChild(recNodes.summaryLabel);
    secSummary.appendChild(recNodes.summary);

    // Live Builds (2x2 symmetrical grid on desktop, 1-column on mobile)
    const secBuilds = document.createElement("div");
    secBuilds.className = "mg-rec-section";
    recNodes.buildsLabel = document.createElement("p");
    recNodes.buildsLabel.className = "mg-rec-label";
    recNodes.buildsGrid = document.createElement("div");
    recNodes.buildsGrid.className = "mg-rec-builds";
    recNodes.buildsGrid.style.gridTemplateColumns = "repeat(auto-fit, minmax(min(100%, 220px), 1fr))";

    secBuilds.appendChild(recNodes.buildsLabel);
    secBuilds.appendChild(recNodes.buildsGrid);

    // Core Stack
    const secStack = document.createElement("div");
    secStack.className = "mg-rec-section";
    recNodes.stackLabel = document.createElement("p");
    recNodes.stackLabel.className = "mg-rec-label";
    const stackRow = document.createElement("div");
    stackRow.className = "mg-rec-stack";
    ["Java", "Python", "JavaScript (ES6+)", "HTML5 / CSS3", "Algorithms", "Git & GitHub", "Linux", "LLM Evals"].forEach(function (label) {
      const chip = document.createElement("span");
      chip.className = "mg-rec-chip";
      chip.textContent = label;
      stackRow.appendChild(chip);
    });
    secStack.appendChild(recNodes.stackLabel);
    secStack.appendChild(stackRow);

    // Benchmark Note
    const note = document.createElement("p");
    note.className = "mg-rec-note";
    recNodes.evalPrefix = document.createElement("strong");
    recNodes.evalText = document.createTextNode("");
    recNodes.evalLink = document.createElement("a");
    recNodes.evalLink.href = ROOT_URL + "assets/week3/cs-tr-10-dec2026.json";
    recNodes.evalLink.target = "_blank";
    recNodes.evalLink.rel = "noopener noreferrer";
    note.appendChild(recNodes.evalPrefix);
    note.appendChild(recNodes.evalText);
    note.appendChild(document.createTextNode(" "));
    note.appendChild(recNodes.evalLink);

    // Actions
    const actions = document.createElement("div");
    actions.className = "mg-rec-actions";

    recNodes.copyBtn = document.createElement("button");
    recNodes.copyBtn.type = "button";
    recNodes.copyBtn.className = "mg-rec-btn is-primary";
    recNodes.copyBtn.addEventListener("click", function () {
      copyEmailFallback().then(function () {
        const t = COPY[getLang()];
        recNodes.copyBtn.textContent = t.recCopied;
        window.setTimeout(function () {
          recNodes.copyBtn.textContent = COPY[getLang()].recCopyEmail;
        }, 1800);
      }).catch(function () {
        recNodes.copyBtn.textContent = EMAIL;
      });
    });

    const ghLink = document.createElement("a");
    ghLink.className = "mg-rec-btn";
    ghLink.href = "https://github.com/MahmutGok";
    ghLink.target = "_blank";
    ghLink.rel = "noopener noreferrer";
    ghLink.textContent = "GitHub ↗";

    const liLink = document.createElement("a");
    liLink.className = "mg-rec-btn";
    liLink.href = "https://www.linkedin.com/in/mahmut-gok";
    liLink.target = "_blank";
    liLink.rel = "noopener noreferrer";
    liLink.textContent = "LinkedIn ↗";

    const hfLink = document.createElement("a");
    hfLink.className = "mg-rec-btn";
    hfLink.href = "https://huggingface.co/GokMahm0t";
    hfLink.target = "_blank";
    hfLink.rel = "noopener noreferrer";
    hfLink.textContent = "Hugging Face ↗";

    recNodes.v2Link = document.createElement("a");
    recNodes.v2Link.className = "mg-rec-btn";
    recNodes.v2Link.href = ROOT_URL + "v2/index.html";

    actions.appendChild(recNodes.copyBtn);
    actions.appendChild(ghLink);
    actions.appendChild(liLink);
    actions.appendChild(hfLink);
    actions.appendChild(recNodes.v2Link);

    dialog.appendChild(head);
    dialog.appendChild(secSummary);
    dialog.appendChild(secBuilds);
    dialog.appendChild(secStack);
    dialog.appendChild(note);
    dialog.appendChild(actions);
    recBackdrop.appendChild(dialog);
    document.body.appendChild(recBackdrop);

    recBackdrop.addEventListener("click", function (event) {
      if (event.target === recBackdrop) {
        closeAll(true);
      }
    });

    syncModalCopy();
  }

  function syncModalCopy() {
    const t = COPY[getLang()];
    if (cmdInput) {
      cmdInput.placeholder = t.searchPlaceholder;
      cmdInput.setAttribute("aria-label", t.searchPlaceholder);
    }
    if (cmdFooterLeft) cmdFooterLeft.textContent = t.footerLeft;
    if (cmdFooterRight) cmdFooterRight.textContent = t.footerRight;
    if (activeModal === "cmd") renderCommandList();

    if (recNodes.kicker) {
      recNodes.kicker.textContent = t.recKicker;
      recNodes.title.textContent = t.recTitle;
      recNodes.subtitle.textContent = t.recSubtitle;
      recNodes.summaryLabel.textContent = t.recSummaryLabel;
      recNodes.summary.textContent = t.recSummary;
      recNodes.buildsLabel.textContent = t.recBuildsLabel;
      if (recNodes.buildsGrid) {
        recNodes.buildsGrid.textContent = "";
        t.recBuilds.forEach(function (b) {
          const a = document.createElement("a");
          a.className = "mg-rec-build";
          a.href = ROOT_URL + b.href;
          const st = document.createElement("strong");
          st.textContent = b.title;
          const sp = document.createElement("span");
          sp.textContent = b.desc;
          const em = document.createElement("em");
          em.textContent = b.meta;
          a.appendChild(st);
          a.appendChild(sp);
          a.appendChild(em);
          recNodes.buildsGrid.appendChild(a);
        });
      }
      recNodes.stackLabel.textContent = t.recStackLabel;
      recNodes.evalPrefix.textContent = t.recEvalPrefix;
      recNodes.evalText.nodeValue = t.recEvalText;
      recNodes.evalLink.textContent = t.recEvalLink;
      recNodes.copyBtn.textContent = t.recCopyEmail;
      recNodes.v2Link.textContent = t.recOpenV2;
    }
  }

  function openCommand() {
    buildCommandModal();
    if (!cmdBackdrop) return;
    if (activeModal === "rec") {
      closeAll(false);
    }
    lastFocus = document.activeElement;
    activeModal = "cmd";
    cmdInput.value = "";
    selectedIndex = 0;
    syncModalCopy();
    renderCommandList();
    cmdBackdrop.removeAttribute("hidden");
    window.requestAnimationFrame(function () {
      cmdBackdrop.classList.add("is-open");
      cmdInput.focus();
    });
  }

  function openRecruiter() {
    buildRecruiterModal();
    if (!recBackdrop) return;
    if (activeModal === "cmd") {
      closeAll(false);
    }
    lastFocus = document.activeElement;
    activeModal = "rec";
    syncModalCopy();
    recBackdrop.removeAttribute("hidden");
    window.requestAnimationFrame(function () {
      recBackdrop.classList.add("is-open");
      const btn = recBackdrop.querySelector(".mg-rec-close");
      if (btn) btn.focus();
    });
  }

  function closeAll(restoreFocus) {
    if (cmdBackdrop && !cmdBackdrop.hasAttribute("hidden")) {
      cmdBackdrop.classList.remove("is-open");
      window.setTimeout(function () {
        if (activeModal !== "cmd") cmdBackdrop.setAttribute("hidden", "");
      }, 170);
    }
    if (recBackdrop && !recBackdrop.hasAttribute("hidden")) {
      recBackdrop.classList.remove("is-open");
      window.setTimeout(function () {
        if (activeModal !== "rec") recBackdrop.setAttribute("hidden", "");
      }, 170);
    }
    activeModal = null;
    if (restoreFocus && lastFocus && typeof lastFocus.focus === "function") {
      lastFocus.focus();
    }
  }

  // Global keyboard shortcuts: Ctrl/Cmd+K & Escape
  document.addEventListener("keydown", function (event) {
    if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey) {
      if (event.key.toLowerCase() === "k" || event.code === "KeyK") {
        event.preventDefault();
        if (activeModal === "cmd") {
          closeAll(true);
        } else {
          openCommand();
        }
        return;
      }
    }

    if (event.key === "Escape" && activeModal) {
      event.preventDefault();
      closeAll(true);
    }
  });

  // Delegated triggers across any page
  document.addEventListener("click", function (event) {
    if (!(event.target instanceof Element)) return;
    if (event.target.closest("[data-open-command]")) {
      event.preventDefault();
      openCommand();
      return;
    }
    if (event.target.closest("[data-open-recruiter]")) {
      event.preventDefault();
      openRecruiter();
    }
  });

  // Sync modal language whenever EN/TR toggle fires
  window.addEventListener("mg:lang-change", syncModalCopy);

  window.MGCommandHub = {
    openCommand: openCommand,
    openRecruiter: openRecruiter,
    closeAll: function () {
      closeAll(true);
    },
  };
})();
