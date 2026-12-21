/* ==========================================================================
   Shared Visual Polish Layer (Ortak Görsel Cilalama Katmanı)
   Enhances all 7 pages with zero theme-specific coupling:
   1. Top scroll-progress bar colored by the active world's accent color.
   2. Accessible full-resolution Gallery Lightbox (arrows, Esc, backdrop).
   3. One-click Copy Email button beside mailto:gokmahmut11@gmail.com links.
   ========================================================================== */

(function () {
  "use strict";

  // Duplicate-initialization guard (çift çalışmayı engelle)
  if (window.__mgPolishInitialized) {
    return;
  }
  window.__mgPolishInitialized = true;

  const EMAIL_ADDRESS = "gokmahmut11@gmail.com";

  /**
   * Keep `--mg-accent` synchronized with the World Switcher's active world color.
   * (Etkin dünyanın vurgu rengini ilerleme çubuğu ve pencereyle eşitle)
   */
  function syncAccentColor() {
    const dock = document.getElementById("ws-dock");
    if (dock) {
      const wsAccent = dock.style.getPropertyValue("--ws-accent").trim();
      if (wsAccent) {
        document.documentElement.style.setProperty("--mg-accent", wsAccent);
      }
    }
  }

  /* ------------------------------------------------------------------------
     1. Top Scroll-Progress Bar (Üst Kaydırma İlerleme Çubuğu)
     ------------------------------------------------------------------------ */
  function initScrollProgress() {
    if (!document.body || document.querySelector(".mg-scroll-progress")) {
      return;
    }

    const track = document.createElement("div");
    track.className = "mg-scroll-progress";
    track.setAttribute("aria-hidden", "true");

    const bar = document.createElement("div");
    bar.className = "mg-scroll-progress-bar";
    track.appendChild(bar);
    document.body.appendChild(track);

    let rafPending = false;

    function updateBar() {
      rafPending = false;
      const docEl = document.documentElement;
      const scrollTop = window.scrollY || docEl.scrollTop || 0;
      const maxScroll = Math.max(0, docEl.scrollHeight - window.innerHeight);
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, scrollTop / maxScroll)) : 0;
      bar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
    }

    function scheduleUpdate() {
      if (!rafPending) {
        rafPending = true;
        window.requestAnimationFrame(updateBar);
      }
    }

    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    window.addEventListener("load", scheduleUpdate, { passive: true });
    scheduleUpdate();
  }

  /* ------------------------------------------------------------------------
     2. Floating Toast Notification (Bildirim Balonu)
     ------------------------------------------------------------------------ */
  let toastEl = null;
  let toastTimer = null;

  function showToast(message) {
    if (!document.body) {
      return;
    }

    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "mg-toast";
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(toastEl);
    }

    toastEl.textContent = message;
    if (toastTimer !== null) {
      window.clearTimeout(toastTimer);
    }

    window.requestAnimationFrame(function () {
      toastEl.classList.add("is-visible");
    });

    toastTimer = window.setTimeout(function () {
      if (toastEl) {
        toastEl.classList.remove("is-visible");
      }
      toastTimer = null;
    }, 2000);
  }

  /* ------------------------------------------------------------------------
     3. One-Click Copy Email Enhancement (Tek Tıkla E-posta Kopyalama)
     Preserves the original `mailto:` link completely intact.
     ------------------------------------------------------------------------ */
  function copyTextToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(text).catch(function () {
        return legacyCopyFallback(text);
      });
    }
    return legacyCopyFallback(text);
  }

  function legacyCopyFallback(text) {
    return new Promise(function (resolve, reject) {
      try {
        const helper = document.createElement("textarea");
        helper.value = text;
        helper.setAttribute("readonly", "");
        helper.style.position = "fixed";
        helper.style.top = "-9999px";
        helper.style.left = "-9999px";
        document.body.appendChild(helper);
        helper.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(helper);
        if (ok) {
          resolve();
        } else {
          reject(new Error("execCommand copy returned false"));
        }
      } catch (err) {
        reject(err);
      }
    });
  }

  function createIconSvg(isCheck) {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");

    if (isCheck) {
      const check = document.createElementNS(svgNS, "polyline");
      check.setAttribute("points", "20 6 9 17 4 12");
      svg.appendChild(check);
    } else {
      const rect = document.createElementNS(svgNS, "rect");
      rect.setAttribute("x", "9");
      rect.setAttribute("y", "9");
      rect.setAttribute("width", "13");
      rect.setAttribute("height", "13");
      rect.setAttribute("rx", "2");
      rect.setAttribute("ry", "2");
      const back = document.createElementNS(svgNS, "path");
      back.setAttribute("d", "M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1");
      svg.appendChild(rect);
      svg.appendChild(back);
    }
    return svg;
  }

  function initCopyEmailButtons() {
    const mailLinks = document.querySelectorAll('a[href^="mailto:' + EMAIL_ADDRESS + '" i]');

    mailLinks.forEach(function (link) {
      if (link.getAttribute("data-mg-copy-wired") === "true" || !link.parentNode) {
        return;
      }
      link.setAttribute("data-mg-copy-wired", "true");

      // Wrap mailto link + compact copy button together so layout stays tidy
      const group = document.createElement("span");
      group.className = "mg-mailto-group";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mg-copy-btn";
      btn.setAttribute("aria-label", "Copy email address " + EMAIL_ADDRESS);
      btn.setAttribute("title", "Copy " + EMAIL_ADDRESS);
      btn.appendChild(createIconSvg(false));

      let resetTimer = null;

      btn.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();

        copyTextToClipboard(EMAIL_ADDRESS)
          .then(function () {
            btn.classList.add("is-copied");
            btn.setAttribute("aria-label", "Email copied: " + EMAIL_ADDRESS);
            btn.textContent = "";
            btn.appendChild(createIconSvg(true));
            showToast("Email copied ✓");

            if (resetTimer !== null) {
              window.clearTimeout(resetTimer);
            }
            resetTimer = window.setTimeout(function () {
              btn.classList.remove("is-copied");
              btn.setAttribute("aria-label", "Copy email address " + EMAIL_ADDRESS);
              btn.textContent = "";
              btn.appendChild(createIconSvg(false));
              resetTimer = null;
            }, 1800);
          })
          .catch(function () {
            showToast(EMAIL_ADDRESS);
          });
      });

      link.parentNode.insertBefore(group, link);
      group.appendChild(link);
      group.appendChild(btn);
    });
  }

  /* ------------------------------------------------------------------------
     4. Interactive Gallery Lightbox (Tam Ekran Galeri Penceresi)
     Collects all gallery images across Hub and all 4 theme markups.
     ------------------------------------------------------------------------ */
  function initLightbox() {
    const selectors = [
      ".media-grid img",
      ".media-card img",
      ".media-viewport img",
      ".media-frame img",
      ".plate-media img",
      "figure.plate-fig img",
      "figure img",
      "[data-lightbox-img]",
    ].join(", ");

    const rawImages = Array.from(document.querySelectorAll(selectors));
    const seen = new Set();
    const gallery = [];

    rawImages.forEach(function (img) {
      if (seen.has(img)) {
        return;
      }
      // Skip tiny UI icons if any appear inside figures
      if (img.closest(".mg-lightbox")) {
        return;
      }
      seen.add(img);
      gallery.push(img);
    });

    if (!gallery.length || !document.body) {
      return;
    }

    // Build lightbox DOM safely via createElement
    const overlay = document.createElement("div");
    overlay.id = "mg-lightbox";
    overlay.className = "mg-lightbox";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Image preview");
    overlay.setAttribute("hidden", "");

    const dialog = document.createElement("div");
    dialog.className = "mg-lb-dialog";

    const topbar = document.createElement("div");
    topbar.className = "mg-lb-topbar";

    const counter = document.createElement("span");
    counter.className = "mg-lb-counter";

    const hint = document.createElement("span");
    hint.className = "mg-lb-hint";
    hint.textContent = "← / → navigate · Esc close";

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "mg-lb-close";
    closeBtn.setAttribute("aria-label", "Close image preview");
    closeBtn.textContent = "✕";

    topbar.appendChild(counter);
    topbar.appendChild(hint);
    topbar.appendChild(closeBtn);

    const stage = document.createElement("div");
    stage.className = "mg-lb-stage";

    const prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.className = "mg-lb-nav mg-lb-prev";
    prevBtn.setAttribute("aria-label", "Previous image");
    prevBtn.textContent = "←";

    const lbImg = document.createElement("img");
    lbImg.className = "mg-lb-img";
    lbImg.alt = "";

    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "mg-lb-nav mg-lb-next";
    nextBtn.setAttribute("aria-label", "Next image");
    nextBtn.textContent = "→";

    stage.appendChild(prevBtn);
    stage.appendChild(lbImg);
    stage.appendChild(nextBtn);

    const captionEl = document.createElement("p");
    captionEl.className = "mg-lb-caption";

    dialog.appendChild(topbar);
    dialog.appendChild(stage);
    dialog.appendChild(captionEl);
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);

    let activeIndex = 0;
    let isOpen = false;
    let hideTimer = null;
    let lastFocused = null;

    function getCaptionText(imgEl) {
      const fig = imgEl.closest("figure");
      const figcap = fig ? fig.querySelector("figcaption") : null;
      if (figcap) {
        return figcap.textContent.replace(/\s+/g, " ").trim();
      }
      return imgEl.getAttribute("alt") || "";
    }

    function renderSlide(index) {
      activeIndex = (index + gallery.length) % gallery.length;
      const target = gallery[activeIndex];
      lbImg.src = target.currentSrc || target.getAttribute("src") || "";
      lbImg.alt = target.getAttribute("alt") || "";
      counter.textContent = activeIndex + 1 + " / " + gallery.length;
      captionEl.textContent = getCaptionText(target);

      const single = gallery.length <= 1;
      prevBtn.hidden = single;
      nextBtn.hidden = single;
    }

    function openLightbox(index, opener) {
      lastFocused = opener || gallery[index];
      renderSlide(index);

      if (hideTimer !== null) {
        window.clearTimeout(hideTimer);
        hideTimer = null;
      }

      isOpen = true;
      overlay.removeAttribute("hidden");
      window.requestAnimationFrame(function () {
        overlay.classList.add("is-open");
        closeBtn.focus();
      });
    }

    function closeLightbox() {
      if (!isOpen) {
        return;
      }
      isOpen = false;
      overlay.classList.remove("is-open");
      hideTimer = window.setTimeout(function () {
        if (!isOpen) {
          overlay.setAttribute("hidden", "");
          lbImg.removeAttribute("src");
        }
        hideTimer = null;
      }, 190);

      if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus();
      }
    }

    gallery.forEach(function (img, idx) {
      img.classList.add("mg-zoomable");
      if (!img.hasAttribute("tabindex")) {
        img.setAttribute("tabindex", "0");
      }
      img.setAttribute("role", "button");
      const alt = img.getAttribute("alt") || "Gallery image";
      if (!img.hasAttribute("aria-label")) {
        img.setAttribute("aria-label", "Open full-size preview: " + alt);
      }

      img.addEventListener("click", function (event) {
        // Ignore clicks if image is wrapped in a navigation link
        if (img.closest("a")) {
          return;
        }
        event.preventDefault();
        openLightbox(idx, img);
      });

      img.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openLightbox(idx, img);
        }
      });
    });

    closeBtn.addEventListener("click", closeLightbox);
    prevBtn.addEventListener("click", function () {
      renderSlide(activeIndex - 1);
    });
    nextBtn.addEventListener("click", function () {
      renderSlide(activeIndex + 1);
    });

    // Backdrop click closes lightbox (arka plana tıklayınca kapat)
    overlay.addEventListener("click", function (event) {
      if (event.target === overlay) {
        closeLightbox();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (!isOpen) {
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        closeLightbox();
      } else if (event.key === "ArrowLeft" && gallery.length > 1) {
        event.preventDefault();
        renderSlide(activeIndex - 1);
      } else if (event.key === "ArrowRight" && gallery.length > 1) {
        event.preventDefault();
        renderSlide(activeIndex + 1);
      }
    });
  }

  function boot() {
    syncAccentColor();
    initScrollProgress();
    initCopyEmailButtons();
    initLightbox();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
