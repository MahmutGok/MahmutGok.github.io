/* ==========================================================================
   Portfolio Hub Motion Controller (motion.js)
   Zero-dependency, progressive-enhancement interactions for index.html:
   1. Sticky header scroll state, subtle hero parallax, and scroll % readout.
   2. Sliding active-section indicator in the top navigation bar.
   3. Pointer-tracked warm copper sheen ([data-spotlight]) & subtle stage tilt.
   4. Gliding archive filter pill with View Transitions API support.
   5. IntersectionObserver reveal fallback when CSS animation-timeline: view()
      is unsupported.
   All animations gracefully respect prefers-reduced-motion: reduce.
   ========================================================================== */

(function () {
  "use strict";

  // Duplicate-initialization guard (çift çalışmayı engelle)
  if (window.__mgHubMotionInitialized) {
    return;
  }
  window.__mgHubMotionInitialized = true;

  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;
  const finePointerQuery = window.matchMedia
    ? window.matchMedia("(hover: hover) and (pointer: fine)")
    : null;

  function prefersReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  /* ------------------------------------------------------------------------
     1. Sticky Header State, Hero Parallax & Scroll Telemetry Readout
     Batched through requestAnimationFrame on a single passive scroll listener.
     ------------------------------------------------------------------------ */
  function initScrollChoreography() {
    const header = document.querySelector(".site-header");
    const heroImg = document.querySelector(".hero-stage-media img");
    const readout = document.querySelector("[data-scroll-readout]");

    let rafPending = false;

    function updateScrollFrame() {
      rafPending = false;
      const docEl = document.documentElement;
      const scrollY = window.scrollY || docEl.scrollTop || 0;
      const maxScroll = Math.max(0, docEl.scrollHeight - window.innerHeight);
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, scrollY / maxScroll)) : 0;

      if (header) {
        header.classList.toggle("is-scrolled", scrollY > 18);
      }

      if (readout) {
        const pct = Math.round(ratio * 100);
        readout.textContent = (pct < 10 ? "0" : "") + pct + "%";
      }

      if (heroImg && !prefersReducedMotion()) {
        // Gentle parallax drift limited to 0..22px so image framing stays clean
        const shift = Math.min(22, Math.max(0, scrollY * 0.055));
        heroImg.style.setProperty("--hero-parallax", shift.toFixed(1) + "px");
      }
    }

    function onScroll() {
      if (!rafPending) {
        rafPending = true;
        window.requestAnimationFrame(updateScrollFrame);
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    window.addEventListener("load", onScroll, { passive: true });
    updateScrollFrame();
  }

  /* ------------------------------------------------------------------------
     2. Sliding Active-Section Indicator (Kaydırmalı Üst Menü Çizgisi)
     ------------------------------------------------------------------------ */
  function initNavIndicator() {
    const navList = document.querySelector(".nav-links");
    const indicator = navList ? navList.querySelector(".nav-indicator") : null;
    if (!navList || !indicator) {
      return;
    }

    const links = Array.from(navList.querySelectorAll('a[href^="#"]'));
    if (!links.length) {
      return;
    }

    const sections = links
      .map(function (link) {
        const id = link.getAttribute("href").slice(1);
        const section = id ? document.getElementById(id) : null;
        return section ? { id: id, link: link, section: section } : null;
      })
      .filter(Boolean);

    if (!sections.length) {
      return;
    }

    let activeLink = null;

    function positionIndicator(linkEl) {
      if (!linkEl) {
        indicator.classList.remove("is-visible");
        return;
      }
      const listRect = navList.getBoundingClientRect();
      const linkRect = linkEl.getBoundingClientRect();
      const offsetX = linkRect.left - listRect.left;
      indicator.style.width = linkRect.width.toFixed(1) + "px";
      indicator.style.transform = "translateX(" + offsetX.toFixed(1) + "px)";
      indicator.classList.add("is-visible");
    }

    function setActive(linkEl) {
      if (activeLink === linkEl) {
        positionIndicator(linkEl);
        return;
      }
      activeLink = linkEl;
      links.forEach(function (item) {
        item.classList.toggle("is-active", item === linkEl);
      });
      positionIndicator(linkEl);
    }

    if ("IntersectionObserver" in window) {
      const visibleMap = new Map();
      const observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              visibleMap.set(entry.target.id, entry.intersectionRatio);
            } else {
              visibleMap.delete(entry.target.id);
            }
          });

          if (!visibleMap.size) {
            return;
          }

          let bestId = null;
          let bestRatio = -1;
          sections.forEach(function (item) {
            if (visibleMap.has(item.id)) {
              const r = visibleMap.get(item.id);
              if (r > bestRatio) {
                bestRatio = r;
                bestId = item.id;
              }
            }
          });

          const match = sections.find(function (item) {
            return item.id === bestId;
          });
          if (match) {
            setActive(match.link);
          }
        },
        {
          rootMargin: "-18% 0px -55% 0px",
          threshold: [0.05, 0.2, 0.45, 0.7],
        }
      );

      sections.forEach(function (item) {
        observer.observe(item.section);
      });
    }

    // Immediate feedback on nav link click
    links.forEach(function (link) {
      link.addEventListener("click", function () {
        setActive(link);
      });
    });

    // Reposition cleanly on resize & font load
    window.addEventListener(
      "resize",
      function () {
        positionIndicator(activeLink);
      },
      { passive: true }
    );

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        positionIndicator(activeLink || sections[0].link);
      });
    }

    window.addEventListener(
      "scroll",
      function () {
        if ((window.scrollY || document.documentElement.scrollTop || 0) < 140) {
          setActive(sections[0].link);
        }
      },
      { passive: true }
    );

    setActive(sections[0].link);
  }

  /* ------------------------------------------------------------------------
     3. Pointer-Tracked Copper Sheen & Subtle Hero Stage Tilt
     Active only on fine pointers (mouse/trackpad) and non-reduced motion.
     ------------------------------------------------------------------------ */
  function initPointerEffects() {
    if (!finePointerQuery || !finePointerQuery.matches || prefersReducedMotion()) {
      return;
    }

    // Delegated spotlight sheen coordinates on [data-spotlight] cards
    const spotlightCards = document.querySelectorAll("[data-spotlight]");
    spotlightCards.forEach(function (card) {
      card.addEventListener("pointermove", function (event) {
        const rect = card.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        card.style.setProperty("--mx", x.toFixed(1) + "px");
        card.style.setProperty("--my", y.toFixed(1) + "px");
      });
    });

    // Gentle ±3deg perspective tilt on the Hero artifact card
    const stageCard = document.querySelector("[data-tilt-stage]");
    if (stageCard) {
      stageCard.addEventListener("pointermove", function (event) {
        const rect = stageCard.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width - 0.5;
        const py = (event.clientY - rect.top) / rect.height - 0.5;
        const rotateY = px * 6;
        const rotateX = -py * 6;
        stageCard.style.setProperty("--tilt-x", rotateX.toFixed(2) + "deg");
        stageCard.style.setProperty("--tilt-y", rotateY.toFixed(2) + "deg");
      });

      stageCard.addEventListener("pointerleave", function () {
        stageCard.style.setProperty("--tilt-x", "0deg");
        stageCard.style.setProperty("--tilt-y", "0deg");
      });
    }
  }

  /* ------------------------------------------------------------------------
     4. Gliding Archive Filter Pill & View-Transition Tab Filtering
     ------------------------------------------------------------------------ */
  function initArchiveTabs() {
    const tabBar = document.querySelector(".tab-bar");
    const glider = tabBar ? tabBar.querySelector(".tab-glider") : null;
    const tabs = Array.from(document.querySelectorAll(".tab-btn[data-filter]"));
    const groups = Array.from(document.querySelectorAll("[data-lab-group]"));

    if (!tabs.length || !groups.length) {
      return;
    }

    function moveGlider(activeBtn) {
      if (!tabBar || !glider || !activeBtn) {
        return;
      }
      const barRect = tabBar.getBoundingClientRect();
      const btnRect = activeBtn.getBoundingClientRect();
      const x = btnRect.left - barRect.left;
      const y = btnRect.top - barRect.top;
      glider.style.width = btnRect.width.toFixed(1) + "px";
      glider.style.height = btnRect.height.toFixed(1) + "px";
      glider.style.top = y.toFixed(1) + "px";
      glider.style.transform = "translateX(" + x.toFixed(1) + "px)";
      glider.classList.add("is-ready");
    }

    function applyFilterDom(filterKey) {
      let activeBtn = null;
      tabs.forEach(function (btn) {
        const isMatch = btn.getAttribute("data-filter") === filterKey;
        btn.classList.toggle("is-active", isMatch);
        btn.setAttribute("aria-selected", String(isMatch));
        if (isMatch) {
          activeBtn = btn;
        }
      });

      groups.forEach(function (group) {
        const groupKey = group.getAttribute("data-lab-group");
        const show = filterKey === "all" || groupKey === filterKey;
        if (show) {
          group.removeAttribute("hidden");
        } else {
          group.setAttribute("hidden", "");
        }
      });

      moveGlider(activeBtn);
    }

    function switchFilter(filterKey) {
      if (
        !prefersReducedMotion() &&
        typeof document.startViewTransition === "function"
      ) {
        document.startViewTransition(function () {
          applyFilterDom(filterKey);
        });
      } else {
        applyFilterDom(filterKey);
      }
    }

    tabs.forEach(function (btn, index) {
      btn.addEventListener("click", function () {
        switchFilter(btn.getAttribute("data-filter"));
      });

      // Arrow-key navigation between tabs (Klavye ile sekme geçişi)
      btn.addEventListener("keydown", function (event) {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") {
          return;
        }
        event.preventDefault();
        const step = event.key === "ArrowRight" ? 1 : -1;
        const nextIndex = (index + step + tabs.length) % tabs.length;
        tabs[nextIndex].focus();
        switchFilter(tabs[nextIndex].getAttribute("data-filter"));
      });
    });

    const initialActive =
      tabs.find(function (btn) {
        return btn.classList.contains("is-active");
      }) || tabs[0];

    moveGlider(initialActive);

    window.addEventListener(
      "resize",
      function () {
        const current = tabs.find(function (btn) {
          return btn.classList.contains("is-active");
        });
        moveGlider(current);
      },
      { passive: true }
    );

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        const current = tabs.find(function (btn) {
          return btn.classList.contains("is-active");
        });
        moveGlider(current);
      });
    }
  }

  /* ------------------------------------------------------------------------
     5. Scroll Reveal Fallback (Yalnızca view() desteği olmayan tarayıcılar)
     Leaves all elements visible on Chromium where CSS Scroll-Driven Animations
     run natively on the compositor.
     ------------------------------------------------------------------------ */
  function initRevealFallback() {
    if (prefersReducedMotion()) {
      return;
    }

    const supportsViewTimeline =
      window.CSS &&
      typeof window.CSS.supports === "function" &&
      window.CSS.supports("animation-timeline", "view()");

    if (supportsViewTimeline || !("IntersectionObserver" in window)) {
      return;
    }

    const targets = Array.from(document.querySelectorAll("[data-reveal]"));
    if (!targets.length) {
      return;
    }

    const foldLine = window.innerHeight * 0.92;
    const pending = [];

    targets.forEach(function (el) {
      const rect = el.getBoundingClientRect();
      if (rect.top > foldLine) {
        el.classList.add("mg-reveal-pending");
        pending.push(el);
      }
    });

    if (!pending.length) {
      return;
    }

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.remove("mg-reveal-pending");
            entry.target.classList.add("mg-reveal-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }
    );

    pending.forEach(function (el) {
      observer.observe(el);
    });

    // Safety timer: never leave any content faded if browser skips callbacks
    window.setTimeout(function () {
      pending.forEach(function (el) {
        el.classList.remove("mg-reveal-pending");
        el.classList.add("mg-reveal-visible");
      });
    }, 3200);
  }

  /* ------------------------------------------------------------------------
     6. Engineering Notes Tag Filter (Mühendislik Notları Etiket Filtresi)
     ------------------------------------------------------------------------ */
  function initNotesFilter() {
    const filterBtns = Array.from(document.querySelectorAll(".note-filter-btn[data-note-filter]"));
    const cards = Array.from(document.querySelectorAll(".note-card[data-note-tag]"));
    if (!filterBtns.length || !cards.length) {
      return;
    }

    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const key = btn.getAttribute("data-note-filter");
        filterBtns.forEach(function (b) {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        cards.forEach(function (card) {
          const match = key === "all" || card.getAttribute("data-note-tag") === key;
          if (match) card.removeAttribute("hidden");
          else card.setAttribute("hidden", "");
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     7. Live GitHub Activity & 26-Week Copper Contribution Heatmap
     Caches responses in sessionStorage for 15 minutes with safe fallback.
     ------------------------------------------------------------------------ */
  function initGitHubActivity() {
    const gridEl = document.getElementById("gh-heatmap-grid");
    const statusEl = document.getElementById("gh-status-note");
    if (!gridEl) {
      return;
    }

    const reposEl = document.getElementById("gh-stat-repos");
    const totalEl = document.getElementById("gh-stat-total");
    const activeDaysEl = document.getElementById("gh-stat-days");
    const streakEl = document.getElementById("gh-stat-streak");
    const CACHE_KEY = "mg-gh-activity-v1";
    const TTL_MS = 15 * 60 * 1000;

    function computeStats(contributions) {
      let activeDays = 0;
      let longest = 0;
      let run = 0;
      contributions.forEach(function (day) {
        if (day && day.count > 0) {
          activeDays += 1;
          run += 1;
          if (run > longest) longest = run;
        } else {
          run = 0;
        }
      });
      return { activeDays: activeDays, longest: longest };
    }

    function renderActivity(userData, contribData) {
      if (reposEl && userData && typeof userData.public_repos === "number") {
        reposEl.textContent = String(userData.public_repos);
      }

      const list = contribData && Array.isArray(contribData.contributions)
        ? contribData.contributions
        : [];

      if (totalEl && contribData && contribData.total && typeof contribData.total.lastYear === "number") {
        totalEl.textContent = String(contribData.total.lastYear);
      }

      if (list.length) {
        const stats = computeStats(list);
        if (activeDaysEl) activeDaysEl.textContent = String(stats.activeDays);
        if (streakEl) streakEl.textContent = stats.longest + "d";

        const recent = list.slice(-182);
        gridEl.textContent = "";
        recent.forEach(function (day) {
          const cell = document.createElement("span");
          cell.className = "gh-cell";
          const lvl = Math.min(4, Math.max(0, Number(day.level) || 0));
          cell.setAttribute("data-level", String(lvl));
          const label = (day.date || "") + ": " + (Number(day.count) || 0) + " contribution(s)";
          cell.setAttribute("title", label);
          cell.setAttribute("aria-label", label);
          gridEl.appendChild(cell);
        });
      }

      if (statusEl) {
        statusEl.textContent = "Live data loaded from GitHub API & contributions feed (cached 15 min).";
      }
    }

    try {
      const raw = window.sessionStorage.getItem(CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Date.now() - parsed.ts < TTL_MS) {
          renderActivity(parsed.user, parsed.contrib);
          return;
        }
      }
    } catch (_err) {
      // ignore storage errors
    }

    Promise.all([
      fetch("https://api.github.com/users/MahmutGok").then(function (r) {
        if (!r.ok) throw new Error("user HTTP " + r.status);
        return r.json();
      }),
      fetch("https://github-contributions-api.jogruber.de/v4/MahmutGok?y=last").then(function (r) {
        if (!r.ok) throw new Error("contrib HTTP " + r.status);
        return r.json();
      }),
    ])
      .then(function (results) {
        const user = results[0];
        const contrib = results[1];
        try {
          window.sessionStorage.setItem(
            CACHE_KEY,
            JSON.stringify({ ts: Date.now(), user: user, contrib: contrib })
          );
        } catch (_err) {
          // ignore quota errors
        }
        renderActivity(user, contrib);
      })
      .catch(function () {
        if (statusEl) {
          statusEl.textContent = "Live stats temporarily unavailable (rate limit or offline). View profile directly on github.com/MahmutGok.";
        }
      });
  }

  /* ------------------------------------------------------------------------
     8. Live Istanbul Footer Clock (Canlı İstanbul Saati)
     ------------------------------------------------------------------------ */
  function initIstanbulClock() {
    const el = document.querySelector("[data-istanbul-clock]");
    if (!el || typeof Intl === "undefined" || !Intl.DateTimeFormat) {
      return;
    }

    const fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Istanbul",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });

    function tick() {
      el.textContent = "Istanbul " + fmt.format(new Date()) + " TRT";
    }

    tick();
    window.setInterval(tick, 30000);
  }

  /* ------------------------------------------------------------------------
     9. Bilingual EN / TR Toggle (Çift Dil Geçişi)
     Persists choice in localStorage ("mg-lang") and broadcasts mg:lang-change
     so shared/command-hub.js updates its modals immediately in sync.
     ------------------------------------------------------------------------ */
  const I18N = {
    en: {
      "nav.themes": "Themes",
      "nav.projects": "Projects",
      "nav.notes": "Notes",
      "nav.labs": "Labs",
      "nav.skills": "Skills",
      "nav.contact": "Contact",
      "nav.summary": "30s Summary",
      "hero.eyebrow": "Portfolio Hub · Warm Matte",
      "hero.subtitle":
        "1st-year Computer Engineering student studying Java, Python, algorithms, and cybersecurity fundamentals, building clean, zero-dependency web applications.",
      "hero.ctaWorlds": "Explore Theme Lab ↓",
      "hero.ctaV2": "V2 · Kinetic Scroll →",
      "hero.ctaCrawler": "Open DOMCrawler Lab →",
      "worlds.title": "Theme Lab — Interactive Worlds",
      "worlds.intro":
        "The same portfolio facts reimagined as four distinct, zero-dependency front-end worlds. Pick any card to launch it directly.",
      "projects.title": "Projects",
      "projects.intro":
        "Zero-dependency web applications and open-source analysis notes built with plain HTML, CSS, and JavaScript.",
      "about.title": "About",
      "notes.title": "Engineering Notes",
      "notes.intro":
        "Short, inspectable write-ups from actual code and benchmarks in this repository.",
      "labs.title": "Labs & Research Archive",
      "skills.title": "Skills & Learning",
      "skills.cat1": "Core Languages",
      "skills.cat2": "CS & Systems",
      "skills.cat3": "Engineering Workflow",
      "skills.cat4": "AI Evals & Research",
      "activity.title": "GitHub Activity — @MahmutGok",
      "activity.intro": "Live repository stats and the last 26 weeks of daily contributions.",
      "activity.repos": "Public Repos",
      "activity.total": "Last-Year Contributions",
      "activity.days": "Active Days",
      "activity.streak": "Longest Streak",
      "contact.title": "Contact",
      "contact.intro": "You can reach me through any of the links below:",
    },
    tr: {
      "nav.themes": "Temalar",
      "nav.projects": "Projeler",
      "nav.notes": "Notlar",
      "nav.labs": "Lablar",
      "nav.skills": "Yetenekler",
      "nav.contact": "İletişim",
      "nav.summary": "30 sn Özet",
      "hero.eyebrow": "Portföy Hub · Sıcak Mat Koyu",
      "hero.subtitle":
        "Java, Python, algoritmalar ve siber güvenlik temelleri üzerine çalışan, sıfır bağımlılıklı temiz web uygulamaları geliştiren 1. sınıf Bilgisayar Mühendisliği öğrencisi.",
      "hero.ctaWorlds": "Tema Labını Keşfet ↓",
      "hero.ctaV2": "V2 · Kinetik Kaydırma →",
      "hero.ctaCrawler": "DOMCrawler Labını Aç →",
      "worlds.title": "Tema Labı — Etkileşimli Dünyalar",
      "worlds.intro":
        "Aynı portföy verilerinin sıfır bağımlılıkla dört farklı ön yüz dünyasına dönüştürülmüş hali. Başlatmak için herhangi bir kartı seç.",
      "projects.title": "Projeler",
      "projects.intro":
        "Saf HTML, CSS ve JavaScript ile geliştirilmiş bağımlılıksız web uygulamaları ve açık kaynak analiz notları.",
      "about.title": "Hakkımda",
      "notes.title": "Mühendislik Notları",
      "notes.intro":
        "Bu repodaki gerçek kodlardan ve test sonuçlarından çıkan kısa, incelenebilir teknik notlar.",
      "labs.title": "Lablar ve Araştırma Arşivi",
      "skills.title": "Yetenekler ve Öğrenme",
      "skills.cat1": "Temel Diller",
      "skills.cat2": "Bilgisayar Bilimi & Sistem",
      "skills.cat3": "Mühendislik Süreci",
      "skills.cat4": "AI Değerlendirme & Araştırma",
      "activity.title": "GitHub Aktivitesi — @MahmutGok",
      "activity.intro": "Canlı depo istatistikleri ve son 26 haftanın günlük katkı grafiği.",
      "activity.repos": "Açık Repo",
      "activity.total": "Son Yıl Katkı",
      "activity.days": "Aktif Gün",
      "activity.streak": "En Uzun Seri",
      "contact.title": "İletişim",
      "contact.intro": "Aşağıdaki bağlantılardan bana ulaşabilirsin:",
    },
  };

  function applyLang(lang) {
    const safeLang = lang === "tr" ? "tr" : "en";
    const dict = I18N[safeLang];
    document.documentElement.lang = safeLang;

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      const key = el.getAttribute("data-i18n");
      if (dict[key]) {
        el.textContent = dict[key];
      }
    });

    document.querySelectorAll("[data-lang-toggle]").forEach(function (btn) {
      btn.textContent = safeLang === "en" ? "TR" : "EN";
      btn.setAttribute(
        "aria-label",
        safeLang === "en" ? "Switch language to Turkish" : "Dili İngilizceye çevir"
      );
    });
  }

  function initLanguageToggle() {
    let current = "en";
    try {
      if (window.localStorage.getItem("mg-lang") === "tr") {
        current = "tr";
      }
    } catch (_err) {
      current = "en";
    }

    applyLang(current);

    document.querySelectorAll("[data-lang-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        current = current === "en" ? "tr" : "en";
        try {
          window.localStorage.setItem("mg-lang", current);
        } catch (_err) {
          // ignore
        }
        applyLang(current);
        window.dispatchEvent(new CustomEvent("mg:lang-change", { detail: { lang: current } }));
      });
    });

    window.addEventListener("mg:lang-change", function (event) {
      const next = event && event.detail && event.detail.lang === "tr" ? "tr" : "en";
      current = next;
      applyLang(next);
    });
  }

  function boot() {
    initScrollChoreography();
    initNavIndicator();
    initPointerEffects();
    initArchiveTabs();
    initNotesFilter();
    initGitHubActivity();
    initIstanbulClock();
    initLanguageToggle();
    initRevealFallback();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
