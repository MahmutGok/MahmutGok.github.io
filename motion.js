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

  function boot() {
    initScrollChoreography();
    initNavIndicator();
    initPointerEffects();
    initArchiveTabs();
    initRevealFallback();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
