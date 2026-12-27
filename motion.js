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
     7. Interactive GitHub Activity, Hover Tooltip, Range Tabs & Day Inspector
     Caches responses in sessionStorage for 15 minutes with safe fallback.
     ------------------------------------------------------------------------ */
  function initGitHubActivity() {
    const gridEl = document.getElementById("gh-heatmap-grid");
    const statusEl = document.getElementById("gh-status-note");
    if (!gridEl) {
      return;
    }

    const monthRowEl = document.getElementById("gh-month-row");
    const weekdayColEl = document.getElementById("gh-weekday-col");
    const tooltipEl = document.getElementById("gh-tooltip");
    const recentEl = document.getElementById("gh-recent-days");
    const detailEl = document.getElementById("gh-day-detail");
    const rangeBtns = Array.from(document.querySelectorAll(".gh-range-btn[data-gh-range]"));
    const lessEl = document.querySelector("[data-gh-less]");
    const moreEl = document.querySelector("[data-gh-more]");

    const reposEl = document.getElementById("gh-stat-repos");
    const totalEl = document.getElementById("gh-stat-total");
    const activeDaysEl = document.getElementById("gh-stat-days");
    const streakEl = document.getElementById("gh-stat-streak");

    const CACHE_KEY = "mg-gh-activity-v2";
    const TTL_MS = 15 * 60 * 1000;
    const COL_STEP_PX = 17; // 13px cell + 4px gap

    // Move tooltip to document.body so ancestor transforms never offset position:fixed
    if (tooltipEl && tooltipEl.parentNode !== document.body && document.body) {
      document.body.appendChild(tooltipEl);
    }

    let activeRange = 182;
    let selectedDate = null;
    let cachedUser = null;
    let cachedContribs = [];
    let cachedTotal = null;
    let commitsByDate = {};
    let dayMap = {};

    function getLang() {
      return document.documentElement.lang === "tr" ? "tr" : "en";
    }

    function getLocale() {
      return getLang() === "tr" ? "tr-TR" : "en-US";
    }

    function ghText() {
      if (getLang() === "tr") {
        return {
          less: "Az",
          more: "Çok",
          contrib: "katkı",
          noContrib: "Bu gün kayıtlı katkı yok.",
          noDetails: "Bu gün GitHub katkı sayacında görünüyor (özel depo veya başka bir repodan olabilir).",
          viewOnGh: "Bu günü GitHub'da aç →",
          loaded: "Canlı GitHub verisi yüklendi (15 dk önbellekli). Bir günün üzerine gel veya tıklayıp detayları gör.",
          offline: "Canlı istatistikler şu an alınamadı. Profili doğrudan github.com/MahmutGok üzerinden görebilirsin.",
          weekdays: ["", "Pzt", "", "Çar", "", "Cum", ""],
          selectHint: "Detay görmek için herhangi bir güne tıkla.",
        };
      }
      return {
        less: "Less",
        more: "More",
        contrib: "contribution(s)",
        noContrib: "No recorded contributions on this day.",
        noDetails: "Recorded on your GitHub contribution graph (may belong to another or private repository).",
        viewOnGh: "View this day on GitHub →",
        loaded: "Live data loaded from GitHub (cached 15 min). Hover or click any day to inspect counts and commits.",
        offline: "Live stats temporarily unavailable. View profile directly on github.com/MahmutGok.",
        weekdays: ["", "Mon", "", "Wed", "", "Fri", ""],
        selectHint: "Click any day square to inspect its commits.",
      };
    }

    function formatLongDate(iso) {
      try {
        const d = new Date(iso + "T12:00:00");
        return new Intl.DateTimeFormat(getLocale(), {
          weekday: "short",
          year: "numeric",
          month: "short",
          day: "numeric",
        }).format(d);
      } catch (_err) {
        return iso;
      }
    }

    function formatShortDate(iso) {
      try {
        const d = new Date(iso + "T12:00:00");
        return new Intl.DateTimeFormat(getLocale(), {
          month: "short",
          day: "numeric",
        }).format(d);
      } catch (_err) {
        return iso;
      }
    }

    function formatMonth(iso) {
      try {
        const d = new Date(iso + "T12:00:00");
        return new Intl.DateTimeFormat(getLocale(), { month: "short" }).format(d);
      } catch (_err) {
        return iso.slice(5, 7);
      }
    }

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

    function indexCommits(commitArray) {
      const map = {};
      if (!Array.isArray(commitArray)) return map;
      commitArray.forEach(function (item) {
        const dateStr =
          item && item.commit && item.commit.author && item.commit.author.date
            ? item.commit.author.date.slice(0, 10)
            : "";
        if (!dateStr) return;
        const msgRaw =
          item.commit && item.commit.message ? item.commit.message : "";
        const firstLine = msgRaw.split(/\r?\n/)[0].trim();
        const sha = typeof item.sha === "string" ? item.sha.slice(0, 7) : "";
        const url =
          typeof item.html_url === "string"
            ? item.html_url
            : "https://github.com/MahmutGok/MahmutGok.github.io/commits";
        if (!map[dateStr]) map[dateStr] = [];
        map[dateStr].push({ sha: sha, msg: firstLine, url: url });
      });
      return map;
    }

    function showTooltip(cell, day) {
      if (!tooltipEl || !cell || !day) return;
      const t = ghText();
      const dayCommits = commitsByDate[day.date] || [];
      const count = Math.max(Number(day.count) || 0, dayCommits.length);
      tooltipEl.textContent = "";
      const strong = document.createElement("strong");
      strong.textContent = count + " " + t.contrib;
      tooltipEl.appendChild(strong);
      tooltipEl.appendChild(document.createTextNode(" · " + formatLongDate(day.date)));
      tooltipEl.removeAttribute("hidden");

      const rect = cell.getBoundingClientRect();
      const left = Math.min(
        window.innerWidth - 120,
        Math.max(120, rect.left + rect.width / 2)
      );
      const top = Math.max(36, rect.top - 10);
      tooltipEl.style.left = left.toFixed(1) + "px";
      tooltipEl.style.top = top.toFixed(1) + "px";
    }

    function hideTooltip() {
      if (tooltipEl) tooltipEl.setAttribute("hidden", "");
    }

    function renderDayDetail() {
      if (!detailEl) return;
      const t = ghText();
      detailEl.textContent = "";

      if (!selectedDate || !dayMap[selectedDate]) {
        const p = document.createElement("p");
        p.className = "gh-day-empty";
        p.textContent = t.selectHint;
        detailEl.appendChild(p);
        return;
      }

      const day = dayMap[selectedDate];
      const commits = commitsByDate[selectedDate] || [];
      const count = Math.max(Number(day.count) || 0, commits.length);

      const head = document.createElement("div");
      head.className = "gh-day-head";

      const title = document.createElement("span");
      title.className = "gh-day-title";
      title.textContent = formatLongDate(selectedDate);

      const badge = document.createElement("span");
      badge.className = "gh-day-count" + (count === 0 ? " is-zero" : "");
      badge.textContent = count + " " + t.contrib;

      head.appendChild(title);
      head.appendChild(badge);
      detailEl.appendChild(head);

      if (commits.length) {
        const ul = document.createElement("ul");
        ul.className = "gh-commit-list";
        commits.forEach(function (c) {
          const li = document.createElement("li");
          li.className = "gh-commit-item";
          const shaLink = document.createElement("a");
          shaLink.className = "gh-commit-sha";
          shaLink.href = c.url;
          shaLink.target = "_blank";
          shaLink.rel = "noopener noreferrer";
          shaLink.textContent = c.sha || "commit";
          const msg = document.createElement("span");
          msg.className = "gh-commit-msg";
          msg.textContent = c.msg;
          li.appendChild(shaLink);
          li.appendChild(msg);
          ul.appendChild(li);
        });
        detailEl.appendChild(ul);
      } else {
        const empty = document.createElement("p");
        empty.className = "gh-day-empty";
        empty.textContent = count === 0 ? t.noContrib : t.noDetails;
        detailEl.appendChild(empty);
      }

      const ghLink = document.createElement("a");
      ghLink.className = "gh-day-ghlink";
      ghLink.href =
        "https://github.com/MahmutGok?tab=overview&from=" +
        selectedDate +
        "&to=" +
        selectedDate;
      ghLink.target = "_blank";
      ghLink.rel = "noopener noreferrer";
      ghLink.textContent = t.viewOnGh;
      detailEl.appendChild(ghLink);
    }

    function syncSelectedUI() {
      gridEl.querySelectorAll(".gh-cell[data-date]").forEach(function (btn) {
        const match = btn.getAttribute("data-date") === selectedDate;
        btn.classList.toggle("is-selected", match);
        btn.setAttribute("aria-pressed", String(match));
      });
      if (recentEl) {
        recentEl.querySelectorAll(".gh-day-chip[data-date]").forEach(function (chip) {
          const match = chip.getAttribute("data-date") === selectedDate;
          chip.classList.toggle("is-active", match);
          chip.setAttribute("aria-pressed", String(match));
        });
      }
    }

    function selectDate(iso) {
      selectedDate = iso;
      syncSelectedUI();
      renderDayDetail();
    }

    function renderRecentChips() {
      if (!recentEl) return;
      recentEl.textContent = "";
      const active = cachedContribs
        .filter(function (d) {
          return d && d.count > 0;
        })
        .slice(-6)
        .reverse();

      active.forEach(function (d) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "gh-day-chip" + (d.date === selectedDate ? " is-active" : "");
        chip.setAttribute("data-date", d.date);
        chip.setAttribute("aria-pressed", String(d.date === selectedDate));

        const dateSpan = document.createElement("span");
        dateSpan.textContent = formatShortDate(d.date);
        const dayCommits = commitsByDate[d.date] || [];
        const displayCount = Math.max(Number(d.count) || 0, dayCommits.length);
        const countStrong = document.createElement("strong");
        countStrong.textContent = String(displayCount);

        chip.appendChild(dateSpan);
        chip.appendChild(countStrong);
        chip.addEventListener("click", function () {
          selectDate(d.date);
        });
        recentEl.appendChild(chip);
      });
    }

    function renderCalendar() {
      const t = ghText();
      if (lessEl) lessEl.textContent = t.less;
      if (moreEl) moreEl.textContent = t.more;

      if (weekdayColEl) {
        weekdayColEl.textContent = "";
        t.weekdays.forEach(function (wd) {
          const span = document.createElement("span");
          span.textContent = wd;
          weekdayColEl.appendChild(span);
        });
      }

      if (!cachedContribs.length) return;

      const slice = cachedContribs.slice(-activeRange);
      const firstDate = new Date(slice[0].date + "T12:00:00");
      const leadingSpacers = isNaN(firstDate.getDay()) ? 0 : firstDate.getDay();

      gridEl.textContent = "";
      if (monthRowEl) monthRowEl.textContent = "";

      for (let i = 0; i < leadingSpacers; i += 1) {
        const sp = document.createElement("span");
        sp.className = "gh-cell-spacer";
        sp.setAttribute("aria-hidden", "true");
        gridEl.appendChild(sp);
      }

      let lastMonth = "";
      let lastLabelCol = -4;

      slice.forEach(function (day, idx) {
        const totalIdx = leadingSpacers + idx;
        const colIdx = Math.floor(totalIdx / 7);
        const monthKey = day.date.slice(0, 7);

        if (monthRowEl && monthKey !== lastMonth && colIdx - lastLabelCol >= 3) {
          lastMonth = monthKey;
          lastLabelCol = colIdx;
          const mLabel = document.createElement("span");
          mLabel.className = "gh-month-label";
          mLabel.style.left = (colIdx * COL_STEP_PX) + "px";
          mLabel.textContent = formatMonth(day.date);
          monthRowEl.appendChild(mLabel);
        }

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "gh-cell" + (day.date === selectedDate ? " is-selected" : "");
        const dayCommits = commitsByDate[day.date] || [];
        const effectiveCount = Math.max(Number(day.count) || 0, dayCommits.length);
        const lvl = Math.min(4, Math.max(0, Number(day.level) || 0));
        btn.setAttribute("data-level", String(lvl));
        btn.setAttribute("data-date", day.date);
        btn.setAttribute("data-count", String(effectiveCount));
        btn.setAttribute("aria-pressed", String(day.date === selectedDate));
        const label = formatLongDate(day.date) + ": " + effectiveCount + " " + t.contrib;
        btn.setAttribute("aria-label", label);

        btn.addEventListener("pointerenter", function () {
          showTooltip(btn, day);
        });
        btn.addEventListener("focus", function () {
          showTooltip(btn, day);
        });
        btn.addEventListener("pointerleave", hideTooltip);
        btn.addEventListener("blur", hideTooltip);
        btn.addEventListener("click", function () {
          selectDate(day.date);
        });

        gridEl.appendChild(btn);
      });

      renderRecentChips();
      renderDayDetail();
    }

    function applyData(userData, contribData, commitsArray) {
      cachedUser = userData;
      cachedContribs =
        contribData && Array.isArray(contribData.contributions)
          ? contribData.contributions
          : [];
      cachedTotal =
        contribData && contribData.total && typeof contribData.total.lastYear === "number"
          ? contribData.total.lastYear
          : null;
      commitsByDate = indexCommits(commitsArray);
      dayMap = {};
      cachedContribs.forEach(function (d) {
        if (d && d.date) dayMap[d.date] = d;
      });

      if (reposEl && cachedUser && typeof cachedUser.public_repos === "number") {
        reposEl.textContent = String(cachedUser.public_repos);
      }
      if (totalEl && cachedTotal !== null) {
        totalEl.textContent = String(cachedTotal);
      }
      if (cachedContribs.length) {
        const stats = computeStats(cachedContribs);
        if (activeDaysEl) activeDaysEl.textContent = String(stats.activeDays);
        if (streakEl) streakEl.textContent = stats.longest + (getLang() === "tr" ? "g" : "d");

        if (!selectedDate) {
          const latestActive = cachedContribs
            .slice()
            .reverse()
            .find(function (d) {
              return d && d.count > 0;
            });
          selectedDate = latestActive
            ? latestActive.date
            : cachedContribs[cachedContribs.length - 1].date;
        }
      }

      renderCalendar();
      if (statusEl) {
        statusEl.textContent = ghText().loaded;
      }
    }

    rangeBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const days = Number(btn.getAttribute("data-gh-range")) || 182;
        activeRange = days;
        rangeBtns.forEach(function (b) {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        hideTooltip();
        renderCalendar();
      });
    });

    window.addEventListener("scroll", hideTooltip, { passive: true });
    window.addEventListener("mg:lang-change", function () {
      if (cachedContribs.length) {
        const stats = computeStats(cachedContribs);
        if (streakEl) streakEl.textContent = stats.longest + (getLang() === "tr" ? "g" : "d");
        renderCalendar();
        if (statusEl) statusEl.textContent = ghText().loaded;
      }
    });

    try {
      const raw = window.sessionStorage.getItem(CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Date.now() - parsed.ts < TTL_MS) {
          applyData(parsed.user, parsed.contrib, parsed.commits);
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
      fetch("https://api.github.com/repos/MahmutGok/MahmutGok.github.io/commits?per_page=40")
        .then(function (r) {
          return r.ok ? r.json() : [];
        })
        .catch(function () {
          return [];
        }),
    ])
      .then(function (results) {
        const user = results[0];
        const contrib = results[1];
        const commits = results[2];
        try {
          window.sessionStorage.setItem(
            CACHE_KEY,
            JSON.stringify({ ts: Date.now(), user: user, contrib: contrib, commits: commits })
          );
        } catch (_err) {
          // ignore quota errors
        }
        applyData(user, contrib, commits);
      })
      .catch(function () {
        if (statusEl) {
          statusEl.textContent = ghText().offline;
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
        "1st-year Computer Engineering student studying Java, Python, algorithms, and cybersecurity fundamentals, prototyping interactive web experiments with AI assistance.",
      "hero.ctaWorlds": "Explore Theme Lab ↓",
      "hero.ctaV2": "V2 · Kinetic Scroll →",
      "hero.ctaCrawler": "Open DOMCrawler Lab →",
      "worlds.title": "Theme Lab — Interactive Worlds",
      "worlds.intro":
        "The same portfolio content presented as four plain HTML, CSS, and JavaScript themes prototyped with AI assistance. Pick any card to launch it directly.",
      "projects.title": "Projects",
      "projects.intro":
        "Plain HTML, CSS, and JavaScript prototypes built with AI assistance, alongside open-source analysis notes.",
      "about.title": "About",
      "notes.title": "Engineering Notes",
      "notes.intro":
        "Short study notes on how the code and benchmarks in this repository work.",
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
        "Java, Python, algoritmalar ve siber güvenlik temelleri üzerine çalışan, yapay zekâ desteğiyle etkileşimli web deneyleri geliştiren 1. sınıf Bilgisayar Mühendisliği öğrencisi.",
      "hero.ctaWorlds": "Tema Labını Keşfet ↓",
      "hero.ctaV2": "V2 · Kinetik Kaydırma →",
      "hero.ctaCrawler": "DOMCrawler Labını Aç →",
      "worlds.title": "Tema Labı — Etkileşimli Dünyalar",
      "worlds.intro":
        "Aynı portföy içeriğinin yapay zekâ desteğiyle saf HTML, CSS ve JavaScript kullanarak dört farklı tema olarak kurgulanmış hali. Başlatmak için bir kart seç.",
      "projects.title": "Projeler",
      "projects.intro":
        "Yapay zekâ desteğiyle oluşturulan sade HTML, CSS ve JavaScript prototipleri ile açık kaynak analiz notları.",
      "about.title": "Hakkımda",
      "notes.title": "Mühendislik Notları",
      "notes.intro":
        "Bu repodaki kodların ve testlerin nasıl çalıştığını anlatan kısa çalışma notları.",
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
