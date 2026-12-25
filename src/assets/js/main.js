(function () {
  const THEME_KEY = "theme";
  const LANG_KEY = "preferred-lang";
  const BANNER_DISMISSED_KEY = "de-banner-dismissed";

  const themeColors = {
    light: "#f8fafc",
    dark: "#0b1120",
  };

  function safeGet(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function safeSet(key, val) {
    try {
      localStorage.setItem(key, val);
    } catch {
      // Storage blocked; ignore gracefully
    }
  }

  function safeRemove(key) {
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore
    }
  }

  function getSystemScheme() {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function getActiveScheme() {
    const stored = safeGet(THEME_KEY);
    if (stored === "dark" || stored === "light") return stored;
    return getSystemScheme();
  }

  function applyTheme(stored) {
    const metaScheme = document.querySelector('meta[name="color-scheme"]');
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (stored === "dark" || stored === "light") {
      document.documentElement.setAttribute("data-theme", stored);
      if (metaScheme) metaScheme.content = stored;
      if (metaThemeColor) metaThemeColor.content = themeColors[stored];
    } else {
      document.documentElement.removeAttribute("data-theme");
      if (metaScheme) metaScheme.content = "light dark";
      if (metaThemeColor) metaThemeColor.content = themeColors[getSystemScheme()];
    }
  }

  // Two-state theme toggle (Modern Web Guidance: reverting to system removes stored override)
  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const current = getActiveScheme();
      const target = current === "dark" ? "light" : "dark";
      const system = getSystemScheme();
      if (target === system) {
        safeRemove(THEME_KEY);
        applyTheme(null);
      } else {
        safeSet(THEME_KEY, target);
        applyTheme(target);
      }
    });
  });

  // Keep tabs in sync
  window.addEventListener("storage", (e) => {
    if (e.key === THEME_KEY) {
      applyTheme(e.newValue);
    }
  });

  // Update theme-color if system preference changes while following system
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if (!safeGet(THEME_KEY)) {
      applyTheme(null);
    }
  });

  // Language switcher persistence (no forced redirects)
  document.querySelectorAll("[data-lang-choice]").forEach((link) => {
    link.addEventListener("click", () => {
      const choice = link.getAttribute("data-lang-choice");
      if (choice) safeSet(LANG_KEY, choice);
    });
  });

  // Dismissible German suggestion banner on English pages for German browsers
  const deBanner = document.getElementById("de-banner");
  if (deBanner) {
    const dismissed = safeGet(BANNER_DISMISSED_KEY) === "1";
    const preferred = safeGet(LANG_KEY);
    const langs = navigator.languages && navigator.languages.length
      ? navigator.languages
      : [navigator.language || ""];
    const isGermanBrowser = langs.some((l) => /^de\b/i.test(l));

    if (!dismissed && preferred !== "en" && isGermanBrowser) {
      deBanner.hidden = false;
    }

    const dismissBtn = deBanner.querySelector("[data-dismiss-banner]");
    if (dismissBtn) {
      dismissBtn.addEventListener("click", () => {
        deBanner.hidden = true;
        safeSet(BANNER_DISMISSED_KEY, "1");
      });
    }
  }

  // Mobile menu fallback for browsers without native Popover API
  const menuBtn = document.getElementById("mobile-menu-btn");
  const mobileMenu = document.getElementById("mobile-menu");
  if (menuBtn && mobileMenu) {
    const supportsPopover = Object.hasOwn(HTMLElement.prototype, "popover");
    if (!supportsPopover) {
      menuBtn.addEventListener("click", () => {
        const open = mobileMenu.classList.toggle("is-open");
        menuBtn.setAttribute("aria-expanded", String(open));
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && mobileMenu.classList.contains("is-open")) {
          mobileMenu.classList.remove("is-open");
          menuBtn.setAttribute("aria-expanded", "false");
          menuBtn.focus();
        }
      });
    } else {
      mobileMenu.addEventListener("toggle", (e) => {
        menuBtn.setAttribute("aria-expanded", String(e.newState === "open"));
      });
    }

    // Close menu when clicking an internal link
    mobileMenu.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => {
        if (supportsPopover && mobileMenu.matches(":popover-open")) {
          mobileMenu.hidePopover();
        } else {
          mobileMenu.classList.remove("is-open");
          menuBtn.setAttribute("aria-expanded", "false");
        }
      });
    });
  }

  // Lightly obfuscated email hydration (supports optional prefilled subject & body)
  document.querySelectorAll("[data-email-link]").forEach((el) => {
    const u = el.getAttribute("data-u");
    const d = el.getAttribute("data-d");
    if (u && d) {
      const addr = `${u}@${d}`;
      const subj = el.getAttribute("data-email-subject");
      const body = el.getAttribute("data-email-body");
      let href = `mailto:${addr}`;
      const q = [];
      if (subj) q.push(`subject=${encodeURIComponent(subj)}`);
      if (body) q.push(`body=${encodeURIComponent(body)}`);
      if (q.length) href += `?${q.join("&")}`;
      el.setAttribute("href", href);
      const label = el.querySelector("[data-email-text]");
      if (label) label.textContent = addr;
    }
  });

  // Print buttons (CSP-safe replacement for inline onclick)
  document.querySelectorAll("[data-print-btn]").forEach((btn) => {
    btn.addEventListener("click", () => window.print());
  });

  // Preserve legacy /resume.html?download=pdf auto-print behavior on /resume/
  const params = new URLSearchParams(window.location.search);
  if (params.get("download") === "pdf" && document.querySelector(".resume-sheet")) {
    window.addEventListener("load", () => {
      setTimeout(() => window.print(), 300);
    });
  }

  // ===== Projects Domain + Tool Filter & Legacy ?skill= Mapping =====
  const filterRoot = document.querySelector("[data-projects-filter]");
  if (filterRoot) {
    const domainBtns = Array.from(filterRoot.querySelectorAll("[data-filter-domain]"));
    const toolBtns = Array.from(filterRoot.querySelectorAll("[data-filter-tool]"));
    const items = Array.from(document.querySelectorAll("[data-filter-item]"));
    const countEl = filterRoot.querySelector("[data-filter-count]");
    const resetBtn = filterRoot.querySelector("[data-filter-reset]");
    const emptyEl = document.querySelector("[data-filter-empty]");
    const featuredSection = document.querySelector("[data-featured-section]");
    const moreSection = document.querySelector("[data-more-section]");

    // Map all legacy ?skill= query values to Domain / Tool filters
    const legacySkillMap = {
      "sql": { tool: "sql" },
      "mysql": { tool: "sql" },
      "postgresql": { tool: "sql" },
      "data modeling": { domain: "data engineering" },
      "etl processes": { domain: "data engineering" },
      "data pipeline": { domain: "data engineering" },
      "python": { tool: "python" },
      "scikit-learn": { tool: "python" },
      "pandas": { tool: "python" },
      "numpy": { tool: "python" },
      "matplotlib": { tool: "python" },
      "seaborn": { tool: "python" },
      "excel": { tool: "excel" },
      "power bi": { tool: "power bi" },
      "tableau": { tool: "tableau" },
      "csharp": { tool: "csharp" },
      "c#": { tool: "csharp" },
      "process automation": { domain: "automation" },
      "report automation": { domain: "automation" },
      "workflow optimization": { domain: "automation" },
      "dashboard design": { tool: "power bi" },
      "reporting": { tool: "excel" },
    };

    let activeDomain = "all";
    let activeTool = "all";
    let legacySkillFallback = "";

    function syncButtons() {
      domainBtns.forEach((b) => {
        b.setAttribute("aria-pressed", String(b.getAttribute("data-filter-domain") === activeDomain));
      });
      toolBtns.forEach((b) => {
        b.setAttribute("aria-pressed", String(b.getAttribute("data-filter-tool") === activeTool));
      });
    }

    function updateUrl() {
      const next = new URLSearchParams();
      if (activeDomain !== "all") next.set("domain", activeDomain);
      if (activeTool !== "all") next.set("tool", activeTool);
      const qs = next.toString();
      const target = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
      try {
        window.history.replaceState(null, "", target);
      } catch {
        // Ignore history restrictions
      }
    }

    function applyFilters(updateHistory) {
      let visibleTotal = 0;
      let visibleFeatured = 0;
      let visibleMore = 0;

      items.forEach((el) => {
        const d = (el.getAttribute("data-domain") || "").toLowerCase();
        const t = (el.getAttribute("data-tools") || "").toLowerCase().split(",").map((s) => s.trim());
        const s = (el.getAttribute("data-skills") || "").toLowerCase();

        const domainOk = activeDomain === "all" || d === activeDomain;
        const toolOk = activeTool === "all" || t.includes(activeTool);
        const skillOk = !legacySkillFallback || s.includes(legacySkillFallback);
        const show = domainOk && toolOk && skillOk;

        el.hidden = !show;
        if (show) {
          visibleTotal += 1;
          if (el.getAttribute("data-filter-item") === "featured") visibleFeatured += 1;
          else visibleMore += 1;
        }
      });

      if (featuredSection) featuredSection.hidden = visibleFeatured === 0;
      if (moreSection) moreSection.hidden = visibleMore === 0;
      if (emptyEl) emptyEl.hidden = visibleTotal > 0;

      const featuredGrid = featuredSection ? featuredSection.querySelector(".projects-grid") : null;
      if (featuredGrid) featuredGrid.setAttribute("data-count", String(visibleFeatured));

      if (countEl) {
        const unit = visibleTotal === 1
          ? countEl.getAttribute("data-unit-singular") || "project"
          : countEl.getAttribute("data-unit-plural") || "projects";
        countEl.textContent = `${visibleTotal} ${unit}`;
      }

      const isFiltered = activeDomain !== "all" || activeTool !== "all" || Boolean(legacySkillFallback);
      if (resetBtn) resetBtn.hidden = !isFiltered;

      syncButtons();
      if (updateHistory) updateUrl();
    }

    // Initialize from URL (?domain=, ?tool=, or legacy ?skill=)
    const dParam = (params.get("domain") || "").trim().toLowerCase();
    const tParam = (params.get("tool") || "").trim().toLowerCase();
    const sParam = (params.get("skill") || "").trim().toLowerCase();

    if (dParam && domainBtns.some((b) => b.getAttribute("data-filter-domain") === dParam)) {
      activeDomain = dParam;
    }
    if (tParam && toolBtns.some((b) => b.getAttribute("data-filter-tool") === tParam)) {
      activeTool = tParam;
    }
    if (!dParam && !tParam && sParam) {
      const mapped = legacySkillMap[sParam];
      if (mapped) {
        if (mapped.domain) activeDomain = mapped.domain;
        if (mapped.tool) activeTool = mapped.tool;
      } else {
        legacySkillFallback = sParam;
      }
    }

    domainBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        legacySkillFallback = "";
        activeDomain = btn.getAttribute("data-filter-domain") || "all";
        applyFilters(true);
      });
    });

    toolBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        legacySkillFallback = "";
        activeTool = btn.getAttribute("data-filter-tool") || "all";
        applyFilters(true);
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        activeDomain = "all";
        activeTool = "all";
        legacySkillFallback = "";
        applyFilters(true);
      });
    }

    applyFilters(false);
  }

  // ===== Native <dialog> Lightbox with Pointer Events Zoom / Pan / Pinch =====
  const dialog = document.getElementById("lightbox");
  if (dialog) {
    const imgEl = document.getElementById("lightbox-img");
    const viewportEl = document.getElementById("lightbox-viewport");
    const captionEl = document.getElementById("lightbox-caption");
    const counterEl = document.getElementById("lightbox-counter");
    const zoomLevelEl = document.getElementById("lightbox-zoom-level");
    const openOrigEl = document.getElementById("lightbox-open-orig");
    const prevBtn = document.getElementById("lightbox-prev");
    const nextBtn = document.getElementById("lightbox-next");
    const zoomInBtn = document.getElementById("lightbox-zoom-in");
    const zoomOutBtn = document.getElementById("lightbox-zoom-out");
    const zoomResetBtn = document.getElementById("lightbox-zoom-reset");

    const MIN_SCALE = 1;
    const MAX_SCALE = 4;
    const TOGGLE_SCALE = 2.5;

    let gallery = [];
    let currentIndex = 0;
    let scale = 1;
    let tx = 0;
    let ty = 0;
    let baseW = 0;
    let baseH = 0;

    // Pointer tracking state
    const activePointers = new Map();
    let dragStartX = 0;
    let dragStartY = 0;
    let dragOriginTx = 0;
    let dragOriginTy = 0;
    let movedDuringGesture = false;
    let prevPinchDist = 0;
    let prevPinchMidX = 0;
    let prevPinchMidY = 0;
    let lastToggleAt = 0;
    let lastTapAt = 0;
    let lastTapX = 0;
    let lastTapY = 0;

    function clamp(val, min, max) {
      return Math.max(min, Math.min(max, val));
    }

    function clampPan() {
      if (!viewportEl) return;
      const vpW = viewportEl.clientWidth;
      const vpH = viewportEl.clientHeight;
      const sw = baseW * scale;
      const sh = baseH * scale;

      if (sw <= vpW) tx = (vpW - sw) / 2;
      else tx = clamp(tx, vpW - sw, 0);

      if (sh <= vpH) ty = (vpH - sh) / 2;
      else ty = clamp(ty, vpH - sh, 0);
    }

    function applyTransform() {
      if (!imgEl || !viewportEl) return;
      clampPan();
      imgEl.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`;
      const pct = `${Math.round(scale * 100)}%`;
      if (zoomLevelEl) zoomLevelEl.textContent = pct;
      viewportEl.setAttribute("data-zoomed", String(scale > 1.01));
      if (zoomOutBtn) zoomOutBtn.disabled = scale <= MIN_SCALE + 0.01;
      if (zoomResetBtn) zoomResetBtn.disabled = scale <= MIN_SCALE + 0.01;
      if (zoomInBtn) zoomInBtn.disabled = scale >= MAX_SCALE - 0.01;
      // Keep keyboard focus inside dialog if the active button just became disabled
      if (dialog.open && document.activeElement && document.activeElement.disabled) {
        const closeBtn = document.getElementById("lightbox-close");
        if (closeBtn) closeBtn.focus();
      }
    }

    function fitImage() {
      if (!imgEl || !viewportEl) return;
      const vpW = viewportEl.clientWidth;
      const vpH = viewportEl.clientHeight;
      if (!vpW || !vpH) return;
      const nw = imgEl.naturalWidth || vpW;
      const nh = imgEl.naturalHeight || vpH;
      const ratio = Math.min(vpW / nw, vpH / nh, 1);
      // Fit to viewport cleanly (scale up small images only to viewport if needed, otherwise fit)
      const fitRatio = Math.min(vpW / nw, vpH / nh);
      const effectiveRatio = nw < vpW && nh < vpH ? Math.min(fitRatio, 1.5) : ratio;
      baseW = Math.round(nw * effectiveRatio);
      baseH = Math.round(nh * effectiveRatio);
      imgEl.style.width = `${baseW}px`;
      imgEl.style.height = `${baseH}px`;
      scale = 1;
      tx = (vpW - baseW) / 2;
      ty = (vpH - baseH) / 2;
      applyTransform();
    }

    function zoomAt(targetScale, cx, cy) {
      if (!viewportEl) return;
      const nextScale = clamp(targetScale, MIN_SCALE, MAX_SCALE);
      const vpW = viewportEl.clientWidth;
      const vpH = viewportEl.clientHeight;
      const anchorX = typeof cx === "number" ? cx : vpW / 2;
      const anchorY = typeof cy === "number" ? cy : vpH / 2;

      const ix = (anchorX - tx) / scale;
      const iy = (anchorY - ty) / scale;
      scale = nextScale;
      tx = anchorX - ix * scale;
      ty = anchorY - iy * scale;
      applyTransform();
    }

    function resetZoom() {
      scale = 1;
      if (viewportEl) {
        tx = (viewportEl.clientWidth - baseW) / 2;
        ty = (viewportEl.clientHeight - baseH) / 2;
      }
      applyTransform();
    }

    function renderSlide() {
      const item = gallery[currentIndex];
      if (!item || !imgEl) return;
      activePointers.clear();
      scale = 1;
      imgEl.src = item.src;
      imgEl.alt = item.alt;
      if (openOrigEl) openOrigEl.href = item.src;
      if (captionEl) captionEl.textContent = item.alt;
      if (counterEl) counterEl.textContent = `${currentIndex + 1} / ${gallery.length}`;
      const multi = gallery.length > 1;
      if (prevBtn) prevBtn.hidden = !multi;
      if (nextBtn) nextBtn.hidden = !multi;
      if (imgEl.complete && imgEl.naturalWidth > 0) {
        requestAnimationFrame(fitImage);
      }
    }

    if (imgEl) {
      imgEl.addEventListener("load", () => {
        if (dialog.open) fitImage();
      });
    }

    if (viewportEl && typeof ResizeObserver !== "undefined") {
      new ResizeObserver(() => {
        if (dialog.open && imgEl && imgEl.naturalWidth > 0) {
          fitImage();
        }
      }).observe(viewportEl);
    }

    function openLightbox(group, index) {
      const nodes = Array.from(document.querySelectorAll(`[data-lightbox-group="${CSS.escape(group)}"]`));
      gallery = nodes.map((n) => ({
        src: n.getAttribute("data-lightbox-src") || n.getAttribute("src") || "",
        alt: n.getAttribute("data-lightbox-alt") || n.getAttribute("alt") || "",
      })).filter((i) => i.src);
      if (!gallery.length) return;
      currentIndex = Math.max(0, Math.min(index, gallery.length - 1));
      dialog.showModal();
      renderSlide();
    }

    function step(delta) {
      if (gallery.length < 2) return;
      currentIndex = (currentIndex + delta + gallery.length) % gallery.length;
      renderSlide();
    }

    document.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-lightbox-open], img[data-lightbox-src]");
      if (!trigger) return;
      const group = trigger.getAttribute("data-lightbox-group") || "single";
      const nodes = Array.from(document.querySelectorAll(`[data-lightbox-group="${CSS.escape(group)}"]`));
      const idxAttr = trigger.getAttribute("data-lightbox-index");
      const idx = idxAttr !== null ? Number(idxAttr) : Math.max(0, nodes.indexOf(trigger));
      openLightbox(group, idx);
    });

    if (prevBtn) prevBtn.addEventListener("click", () => step(-1));
    if (nextBtn) nextBtn.addEventListener("click", () => step(1));
    if (zoomInBtn) zoomInBtn.addEventListener("click", () => zoomAt(scale * 1.4));
    if (zoomOutBtn) zoomOutBtn.addEventListener("click", () => zoomAt(scale / 1.4));
    if (zoomResetBtn) zoomResetBtn.addEventListener("click", resetZoom);

    // Keyboard shortcuts while lightbox is open (Esc handled natively by <dialog>)
    window.addEventListener("keydown", (e) => {
      if (!dialog.open) return;
      if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
      else if (e.key === "+" || e.key === "=") { e.preventDefault(); zoomAt(scale * 1.35); }
      else if (e.key === "-" || e.key === "_") { e.preventDefault(); zoomAt(scale / 1.35); }
      else if (e.key === "0") { e.preventDefault(); resetZoom(); }
    });

    // Non-passive mouse wheel zoom around pointer (scoped to lightbox viewport)
    if (viewportEl) {
      viewportEl.addEventListener("wheel", (e) => {
        e.preventDefault();
        const rect = viewportEl.getBoundingClientRect();
        const cx = e.clientX - rect.left;
        const cy = e.clientY - rect.top;
        const factor = e.deltaY < 0 ? 1.25 : 1 / 1.25;
        zoomAt(scale * factor, cx, cy);
      }, { passive: false });

      function getPinchMetrics() {
        const pts = Array.from(activePointers.values());
        const dx = pts[1].x - pts[0].x;
        const dy = pts[1].y - pts[0].y;
        const rect = viewportEl.getBoundingClientRect();
        return {
          dist: Math.hypot(dx, dy) || 1,
          midX: (pts[0].x + pts[1].x) / 2 - rect.left,
          midY: (pts[0].y + pts[1].y) / 2 - rect.top,
        };
      }

      viewportEl.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        viewportEl.setPointerCapture(e.pointerId);
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        movedDuringGesture = false;

        if (activePointers.size === 1) {
          dragStartX = e.clientX;
          dragStartY = e.clientY;
          dragOriginTx = tx;
          dragOriginTy = ty;
          if (scale > 1.01) viewportEl.setAttribute("data-dragging", "true");
        } else if (activePointers.size === 2) {
          viewportEl.removeAttribute("data-dragging");
          const m = getPinchMetrics();
          prevPinchDist = m.dist;
          prevPinchMidX = m.midX;
          prevPinchMidY = m.midY;
          movedDuringGesture = true;
        }
      });

      viewportEl.addEventListener("pointermove", (e) => {
        if (!activePointers.has(e.pointerId)) return;
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (activePointers.size === 2) {
          const m = getPinchMetrics();
          const factor = m.dist / prevPinchDist;
          tx += m.midX - prevPinchMidX;
          ty += m.midY - prevPinchMidY;
          zoomAt(scale * factor, m.midX, m.midY);
          prevPinchDist = m.dist;
          prevPinchMidX = m.midX;
          prevPinchMidY = m.midY;
          movedDuringGesture = true;
        } else if (activePointers.size === 1) {
          const dx = e.clientX - dragStartX;
          const dy = e.clientY - dragStartY;
          if (Math.hypot(dx, dy) > 6) movedDuringGesture = true;
          if (scale > 1.01) {
            tx = dragOriginTx + dx;
            ty = dragOriginTy + dy;
            applyTransform();
          }
        }
      });

      function endPointer(e) {
        if (!activePointers.has(e.pointerId)) return;
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        const wasSingle = activePointers.size === 1;
        activePointers.delete(e.pointerId);
        viewportEl.removeAttribute("data-dragging");

        if (activePointers.size === 1) {
          // Transitioning from 2 fingers down to 1 finger: re-anchor drag origin
          const remaining = Array.from(activePointers.values())[0];
          dragStartX = remaining.x;
          dragStartY = remaining.y;
          dragOriginTx = tx;
          dragOriginTy = ty;
          return;
        }

        if (!wasSingle) return;
        const rect = viewportEl.getBoundingClientRect();
        const cx = e.clientX - rect.left;
        const cy = e.clientY - rect.top;

        if (e.pointerType === "touch") {
          // Swipe left/right changes slide ONLY when scale === 1
          if (scale <= 1.01 && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
            step(dx < 0 ? 1 : -1);
            return;
          }
          // Double-tap toggles 1x <-> 2.5x around tap point
          if (!movedDuringGesture) {
            const now = Date.now();
            if (now - lastTapAt < 320 && Math.hypot(cx - lastTapX, cy - lastTapY) < 32) {
              zoomAt(scale <= 1.05 ? TOGGLE_SCALE : MIN_SCALE, cx, cy);
              lastTapAt = 0;
            } else {
              lastTapAt = now;
              lastTapX = cx;
              lastTapY = cy;
            }
          }
        } else if (e.pointerType === "mouse" && !movedDuringGesture) {
          // Click or double-click toggles 1x <-> 2.5x around pointer (debounced so dblclick doesn't undo click 1)
          const now = Date.now();
          if (now - lastToggleAt >= 320) {
            zoomAt(scale <= 1.05 ? TOGGLE_SCALE : MIN_SCALE, cx, cy);
            lastToggleAt = now;
          }
        }
      }

      viewportEl.addEventListener("pointerup", endPointer);
      viewportEl.addEventListener("pointercancel", endPointer);
    }

    // Safari fallback for closedby="any" (Modern Web Guidance)
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const outside = (e) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      dialog.addEventListener("pointerdown", (e) => { pressedOutside = outside(e); });
      dialog.addEventListener("pointerup", (e) => { if (pressedOutside && outside(e)) dialog.close(); });
    }
  }

  // ===== Subtle Scroll Reveal (disabled under prefers-reduced-motion) =====
  const revealEls = document.querySelectorAll("[data-reveal]");
  if (
    revealEls.length > 0 &&
    "IntersectionObserver" in window &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    document.documentElement.classList.add("has-reveal");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -40px 0px", threshold: 0.05 }
    );
    revealEls.forEach((el) => observer.observe(el));
  }

  // ===== Floating Quick-Action Dock (visible after scrolling > 320px) =====
  const quickDock = document.querySelector("[data-quick-dock]");
  if (quickDock) {
    const syncDock = () => {
      const visible = window.scrollY > 320 && !document.querySelector("dialog[open]");
      quickDock.classList.toggle("is-visible", visible);
      quickDock.setAttribute("aria-hidden", String(!visible));
      quickDock.querySelectorAll("a, button").forEach((el) => {
        el.tabIndex = visible ? 0 : -1;
      });
    };
    syncDock();
    window.addEventListener("scroll", syncDock, { passive: true });

    const backToTopBtn = quickDock.querySelector("[data-back-to-top]");
    if (backToTopBtn) {
      backToTopBtn.addEventListener("click", () => {
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
      });
    }
  }

  // ===== One-Click Copy Email Button =====
  document.querySelectorAll("[data-copy-email]").forEach((btn) => {
    const user = btn.getAttribute("data-u");
    const domain = btn.getAttribute("data-d");
    const defaultLabel = btn.getAttribute("data-label-default") || "Copy email";
    const copiedLabel = btn.getAttribute("data-label-copied") || "Copied!";
    const labelEl = btn.querySelector("[data-copy-label]");
    const statusEl = btn.parentElement ? btn.parentElement.querySelector("[data-copy-status]") : null;
    if (!user || !domain) return;
    const addr = `${user}@${domain}`;
    let resetTimer = null;

    btn.addEventListener("click", async () => {
      let ok = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(addr);
          ok = true;
        }
      } catch {}
      if (!ok) {
        try {
          const ta = document.createElement("textarea");
          ta.value = addr;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          ok = document.execCommand("copy");
          document.body.removeChild(ta);
        } catch {}
      }
      if (ok) {
        btn.classList.add("is-copied");
        if (labelEl) labelEl.textContent = copiedLabel;
        if (statusEl) statusEl.textContent = `${copiedLabel} ${addr}`;
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          btn.classList.remove("is-copied");
          if (labelEl) labelEl.textContent = defaultLabel;
          if (statusEl) statusEl.textContent = "";
        }, 2200);
      }
    });
  });
})();
