/* ==========================================================================
   LOUD! OOH — "LOUD! IN MOTION" & Page Interaction Engine
   Zero external dependencies · Progressive enhancement · WCAG 2.2 AA
   ========================================================================== */
(() => {
  "use strict";

  const root = document.documentElement;
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  const isReduced = () => Boolean(reducedMotion && reducedMotion.matches);

  /* Privacy-conscious analytics (zero PII sent into dataLayer) */
  const track = (eventName, extra) => {
    if (!Array.isArray(window.dataLayer)) return;
    window.dataLayer.push(Object.assign({ event: eventName, page_path: location.pathname }, extra || {}));
  };

  /* Global CTA tracking */
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-lo-track]");
    if (!el) return;
    track("loud_cta_click", {
      cta_id: el.getAttribute("data-lo-track"),
      destination: el.getAttribute("href") || "",
    });
  });

  /* Toast helper */
  let toastEl = document.querySelector(".cv-toast");
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "cv-toast";
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-on"), 2600);
  }

  /* ========================================================================
     01 & 03 · Billboard Reveals & Kinetic Hero Entrance
     ======================================================================== */
  requestAnimationFrame(() => {
    document.body.classList.add("cv-hero-ready");
  });

  const revealTargets = Array.from(document.querySelectorAll("[data-cv-reveal], [data-cv-billboard]"));
  if (revealTargets.length) {
    if (isReduced() || !("IntersectionObserver" in window)) {
      revealTargets.forEach((el) => el.classList.add("is-in"));
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          });
        },
        { rootMargin: "0px 0px 120px 0px", threshold: 0.01 }
      );
      revealTargets.forEach((el) => io.observe(el));

      /* Ensure fast scrolls never leave passed or visible elements stuck hidden */
      const sweepVisible = () => {
        const cutoff = window.innerHeight + 140;
        revealTargets.forEach((el) => {
          if (el.classList.contains("is-in")) return;
          if (el.getBoundingClientRect().top < cutoff) {
            el.classList.add("is-in");
            io.unobserve(el);
          }
        });
      };
      window.addEventListener("scroll", sweepVisible, { passive: true });
      setTimeout(sweepVisible, 400);
      setTimeout(sweepVisible, 1600);
    }
  }

  /* ========================================================================
     02 · Digital Screen (DOOH) Photography Crossfade
     ======================================================================== */
  document.querySelectorAll("[data-cv-dooh]").forEach((stage) => {
    const slides = Array.from(stage.querySelectorAll(".cv-dooh-slide"));
    if (slides.length < 2 || isReduced()) return;
    let idx = 0;
    let timer = null;
    let visible = true;

    const advance = () => {
      slides[idx].classList.remove("is-on");
      idx = (idx + 1) % slides.length;
      slides[idx].classList.add("is-on");
    };

    const sync = () => {
      clearInterval(timer);
      if (visible && !document.hidden && !isReduced()) {
        timer = setInterval(advance, 5500);
      }
    };

    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        sync();
      }).observe(stage);
    }
    document.addEventListener("visibilitychange", sync);
    sync();
  });

  /* ========================================================================
     COPY TO CLIPBOARD (Contact Page direct channels & addresses)
     ======================================================================== */
  document.querySelectorAll("[data-cv-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const value = btn.getAttribute("data-cv-copy");
      const label = btn.getAttribute("data-cv-copy-label") || "Details";
      const original = btn.textContent;
      try {
        await navigator.clipboard.writeText(value);
        btn.classList.add("is-copied");
        btn.textContent = "Copied";
        showToast(label + " copied to clipboard.");
        track("loud_contact_copy", { item: label.toLowerCase() });
        setTimeout(() => {
          btn.classList.remove("is-copied");
          btn.textContent = original;
        }, 2000);
      } catch (_) {
        showToast(value);
      }
    });
  });

  /* ========================================================================
     PAGE 1 · CONTACT US — Intelligent Campaign Enquiry Form
     ======================================================================== */
  const briefForm = document.getElementById("brief");
  if (briefForm) {
    let started = false;
    briefForm.addEventListener(
      "focusin",
      () => {
        if (started) return;
        started = true;
        track("loud_form_start", { form: "contact_brief" });
      },
      { passive: true }
    );

    /* Progressive Disclosure: Optional campaign specifics */
    const specToggle = document.getElementById("cv-spec-toggle");
    const specPanel = document.getElementById("cv-spec-panel");
    const unsureBtn = document.getElementById("cv-unsure-btn");

    if (specToggle && specPanel) {
      specToggle.addEventListener("click", () => {
        const open = specToggle.getAttribute("aria-expanded") === "true";
        specToggle.setAttribute("aria-expanded", String(!open));
        specPanel.classList.toggle("is-open", !open);
        specPanel.setAttribute("aria-hidden", String(open));
      });
    }

    if (unsureBtn) {
      unsureBtn.addEventListener("click", () => {
        const pressed = unsureBtn.getAttribute("aria-pressed") === "true";
        const next = !pressed;
        unsureBtn.setAttribute("aria-pressed", String(next));
        const fmtUnsure = briefForm.querySelector('input[name="format"][value="Not sure yet - advise me"]');
        const objSelect = briefForm.querySelector("#f-objective");
        if (next) {
          if (fmtUnsure) fmtUnsure.checked = true;
          if (objSelect) objSelect.value = "Not sure yet - advise me";
          if (specToggle && specPanel && specToggle.getAttribute("aria-expanded") !== "true") {
            specToggle.setAttribute("aria-expanded", "true");
            specPanel.classList.add("is-open");
            specPanel.setAttribute("aria-hidden", "false");
          }
          showToast("No problem — tell us your goal and we'll recommend formats.");
        }
      });
    }

    /* Field Validation Helpers */
    const setFieldError = (input, msg) => {
      const wrap = input.closest(".cv-field");
      if (!wrap) return;
      wrap.classList.toggle("is-invalid", Boolean(msg));
      input.setAttribute("aria-invalid", msg ? "true" : "false");
      const errEl = wrap.querySelector(".cv-field-error");
      if (errEl) errEl.textContent = msg || "";
    };

    const validateField = (input) => {
      const val = (input.value || "").trim();
      if (input.id === "f-name") {
        if (!val) {
          setFieldError(input, "Please enter your name.");
          return false;
        }
      }
      if (input.id === "f-email") {
        if (!val) {
          setFieldError(input, "Please enter your email address.");
          return false;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
          setFieldError(input, "Please enter a valid email address.");
          return false;
        }
      }
      setFieldError(input, "");
      return true;
    };

    ["#f-name", "#f-email"].forEach((sel) => {
      const input = briefForm.querySelector(sel);
      if (!input) return;
      input.addEventListener("blur", () => validateField(input));
      input.addEventListener("input", () => {
        if (input.closest(".cv-field")?.classList.contains("is-invalid")) {
          validateField(input);
        }
      });
    });

    /* Submission with verified server receipt -> Billboard Confirmation */
    const submitBtn = document.getElementById("cv-submit-btn");
    const statusEl = document.getElementById("cv-form-status");
    const confirmBox = document.getElementById("cv-billboard-confirm");
    const resetFormBtn = document.getElementById("cv-send-another");

    briefForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const nameInput = briefForm.querySelector("#f-name");
      const emailInput = briefForm.querySelector("#f-email");
      const okName = validateField(nameInput);
      const okEmail = validateField(emailInput);

      if (!okName || !okEmail) {
        (okName ? emailInput : nameInput).focus();
        if (statusEl) statusEl.textContent = "Please check the highlighted fields before sending.";
        return;
      }

      const fd = new FormData(briefForm);
      const payload = {
        name: String(fd.get("name") || "").trim(),
        company: String(fd.get("company") || "").trim(),
        email: String(fd.get("email") || "").trim(),
        phone: String(fd.get("phone") || "").trim(),
        budget: String(fd.get("budget") || "").trim(),
        objective: String(fd.get("objective") || "").trim(),
        format: fd.getAll("format").join(", "),
        location: String(fd.get("location") || "").trim(),
        timeframe: String(fd.get("timeframe") || "").trim(),
        message: String(fd.get("message") || "").trim(),
      };

      const originalBtnHtml = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.textContent = "Sending your brief…";
      if (statusEl) statusEl.textContent = "";

      try {
        const res = await fetch("/api/contact-brief", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          throw new Error(data.error || "Server did not confirm receipt.");
        }

        /* Server confirmed receipt -> trigger Signature Interaction 06 */
        track("loud_form_submit_success", {
          form: "contact_brief",
          budget_band: payload.budget || "unspecified",
        });

        const refNode = document.getElementById("cv-confirm-ref");
        const budgetNode = document.getElementById("cv-confirm-budget");
        const locNode = document.getElementById("cv-confirm-loc");
        if (refNode) refNode.textContent = data.reference || "Confirmed";
        if (budgetNode) budgetNode.textContent = payload.budget || "Flexible";
        if (locNode) locNode.textContent = payload.location || "UK-wide";

        briefForm.hidden = true;
        if (confirmBox) {
          confirmBox.classList.add("is-live");
          confirmBox.setAttribute("tabindex", "-1");
          confirmBox.scrollIntoView({ behavior: isReduced() ? "auto" : "smooth", block: "center" });
          confirmBox.focus({ preventScroll: true });
        }
      } catch (err) {
        /* Never lose entered values; offer direct mailto fallback */
        track("loud_form_submit_error", { form: "contact_brief" });
        const subject = encodeURIComponent("Campaign brief from " + (payload.company || payload.name));
        const bodyLines = [
          "Name: " + payload.name,
          payload.company ? "Company: " + payload.company : "",
          "Email: " + payload.email,
          payload.phone ? "Phone: " + payload.phone : "",
          "Budget: " + payload.budget,
          payload.objective ? "Objective: " + payload.objective : "",
          payload.format ? "Preferred format: " + payload.format : "",
          payload.location ? "Target location: " + payload.location : "",
          payload.timeframe ? "Timeframe: " + payload.timeframe : "",
          "",
          "Brief:",
          payload.message || "(No additional notes)",
        ].filter(Boolean);
        const mailHref = "mailto:hello@loudooh.co.uk?subject=" + subject + "&body=" + encodeURIComponent(bodyLines.join("\n"));

        if (statusEl) {
          statusEl.innerHTML =
            'We couldn\u2019t reach the live brief inbox right now — your details are preserved above. You can try again, call <a href="tel:+442045149147">020 4514 9147</a>, or <a href="' +
            mailHref +
            '">send this pre-filled brief via email</a>.';
        }
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnHtml;
      }
    });

    if (resetFormBtn && confirmBox) {
      resetFormBtn.addEventListener("click", () => {
        briefForm.reset();
        briefForm.hidden = false;
        confirmBox.classList.remove("is-live");
        briefForm.querySelector("#f-name")?.focus();
      });
    }
  }

  /* ========================================================================
     PAGE 2 · WHY LOUD! — Signature 04: York Street Billboard Comparator
     ======================================================================== */
  const compare = document.getElementById("cv-york-compare");
  if (compare) {
    const handle = compare.querySelector(".cv-compare-handle");
    let pct = 50;
    let dragging = false;
    let tracked = false;

    const setSplit = (nextPct) => {
      pct = Math.max(10, Math.min(90, Math.round(nextPct * 10) / 10));
      compare.style.setProperty("--split", pct + "%");
      if (handle) handle.setAttribute("aria-valuenow", String(Math.round(pct)));
      if (!tracked && Math.abs(pct - 50) > 6) {
        tracked = true;
        track("loud_york_comparator_used", { component: "york_street_billboard" });
      }
    };

    const pctFromClientX = (clientX) => {
      const rect = compare.getBoundingClientRect();
      return ((clientX - rect.left) / rect.width) * 100;
    };

    compare.addEventListener("pointerdown", (e) => {
      dragging = true;
      if (handle && e.target === handle) handle.focus();
      setSplit(pctFromClientX(e.clientX));
      try {
        compare.setPointerCapture(e.pointerId);
      } catch (_) {}
    });

    compare.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      setSplit(pctFromClientX(e.clientX));
    });

    const stopDrag = () => {
      dragging = false;
    };
    compare.addEventListener("pointerup", stopDrag);
    compare.addEventListener("pointercancel", stopDrag);

    if (handle) {
      handle.addEventListener("keydown", (e) => {
        const step = e.shiftKey ? 15 : 5;
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          setSplit(pct - step);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          setSplit(pct + step);
        } else if (e.key === "Home") {
          e.preventDefault();
          setSplit(10);
        } else if (e.key === "End") {
          e.preventDefault();
          setSplit(90);
        }
      });
    }
  }

  /* ========================================================================
     PAGE 2 · WHY LOUD! — Scroll-Linked 4-Stage Process Track
     ======================================================================== */
  const processTrack = document.querySelector(".cv-process-track");
  if (processTrack) {
    const steps = Array.from(processTrack.querySelectorAll(".cv-process-step"));
    let rafPending = false;
    const updateProcess = () => {
      rafPending = false;
      const rect = processTrack.getBoundingClientRect();
      const raw = (window.innerHeight * 0.68 - rect.top) / Math.max(rect.height, 260);
      const p = Math.max(0.18, Math.min(1, raw));
      processTrack.style.setProperty("--progress", p.toFixed(3));
      steps.forEach((step, i) => {
        step.classList.toggle("is-active", p >= (i + 0.35) / steps.length);
      });
    };
    window.addEventListener(
      "scroll",
      () => {
        if (!rafPending) {
          rafPending = true;
          requestAnimationFrame(updateProcess);
        }
      },
      { passive: true }
    );
    updateProcess();
  }

  /* ========================================================================
     PAGE 2 · WHY LOUD! — Accessible Testimonial Focus Controls
     ======================================================================== */
  const quoteCards = Array.from(document.querySelectorAll("[data-cv-quote]"));
  const quotePrev = document.getElementById("cv-quote-prev");
  const quoteNext = document.getElementById("cv-quote-next");
  const quoteStatus = document.getElementById("cv-quote-status");
  if (quoteCards.length && quotePrev && quoteNext) {
    let qIdx = 0;
    const setQuote = (next) => {
      qIdx = (next + quoteCards.length) % quoteCards.length;
      quoteCards.forEach((c, i) => c.classList.toggle("is-highlighted", i === qIdx));
      if (quoteStatus) quoteStatus.textContent = "Highlighting review " + (qIdx + 1) + " of " + quoteCards.length;
    };
    quotePrev.addEventListener("click", () => setQuote(qIdx - 1));
    quoteNext.addEventListener("click", () => setQuote(qIdx + 1));
    setQuote(0);
  }

  /* ========================================================================
     PAGE 3 · INSIGHTS — Intelligent Content Discovery Engine
     ======================================================================== */
  const archiveGrid = document.getElementById("cv-article-grid");
  if (archiveGrid) {
    const cards = Array.from(archiveGrid.querySelectorAll(".cv-article"));
    const searchInput = document.getElementById("cv-insights-search");
    const sortSelect = document.getElementById("cv-insights-sort");
    const filterButtons = Array.from(document.querySelectorAll("[data-cv-filter]"));
    const resetBtn = document.getElementById("cv-filter-reset");
    const emptyResetBtn = document.getElementById("cv-empty-reset");
    const countNode = document.getElementById("cv-result-count");
    const emptyState = document.getElementById("cv-empty-state");
    const loadMoreBtn = document.getElementById("cv-load-more");
    const loadMoreNote = document.getElementById("cv-load-more-note");

    const INITIAL_VISIBLE = 8;
    let activeCat = "all";
    let query = "";
    let sortMode = "featured";
    let expanded = false;

    /* Read URL params if present */
    const params = new URLSearchParams(location.search);
    if (params.get("category")) activeCat = params.get("category");
    if (params.get("q")) {
      query = params.get("q");
      if (searchInput) searchInput.value = query;
    }

    const syncUrl = () => {
      try {
        const next = new URL(location.href);
        if (activeCat && activeCat !== "all") next.searchParams.set("category", activeCat);
        else next.searchParams.delete("category");
        if (query) next.searchParams.set("q", query);
        else next.searchParams.delete("q");
        history.replaceState(null, "", next.pathname + (next.search ? next.search : "") + next.hash);
      } catch (_) {}
    };

    const applyDiscovery = () => {
      const q = query.trim().toLowerCase();
      const filtered = cards.filter((card) => {
        const cat = card.getAttribute("data-cat") || "";
        const haystack = (card.getAttribute("data-search") || card.textContent || "").toLowerCase();
        const catMatch = activeCat === "all" || cat === activeCat;
        const qMatch = !q || haystack.indexOf(q) !== -1;
        return catMatch && qMatch;
      });

      /* Sort matching cards */
      const sorted = filtered.slice().sort((a, b) => {
        if (sortMode === "newest") {
          return (b.getAttribute("data-date") || "0000-00-00").localeCompare(a.getAttribute("data-date") || "0000-00-00");
        }
        if (sortMode === "oldest") {
          return (a.getAttribute("data-date") || "9999-99-99").localeCompare(b.getAttribute("data-date") || "9999-99-99");
        }
        return Number(a.getAttribute("data-order") || 0) - Number(b.getAttribute("data-order") || 0);
      });

      /* Hide all first, then reorder & show visible slice */
      const showAllNow = expanded || activeCat !== "all" || Boolean(q) || sortMode !== "featured";
      const visibleLimit = showAllNow ? sorted.length : INITIAL_VISIBLE;

      cards.forEach((c) => {
        c.hidden = true;
      });

      sorted.forEach((card, index) => {
        archiveGrid.appendChild(card);
        card.hidden = index >= visibleLimit;
      });

      const showing = Math.min(visibleLimit, sorted.length);
      if (countNode) {
        countNode.textContent =
          sorted.length === cards.length
            ? "Showing " + showing + " of " + cards.length + " insights"
            : sorted.length + (sorted.length === 1 ? " insight matches" : " insights match");
      }

      if (emptyState) emptyState.hidden = sorted.length > 0;

      const isFiltered = activeCat !== "all" || Boolean(q) || sortMode !== "featured";
      if (resetBtn) resetBtn.hidden = !isFiltered;

      if (loadMoreBtn && loadMoreNote) {
        const hasMore = !showAllNow && sorted.length > INITIAL_VISIBLE;
        loadMoreBtn.hidden = !hasMore && !expanded;
        if (hasMore) {
          loadMoreBtn.textContent = "Load more insights (" + (sorted.length - INITIAL_VISIBLE) + " remaining)";
          loadMoreNote.textContent = "Showing " + showing + " of " + sorted.length + " published guides & case studies.";
        } else if (expanded && !isFiltered) {
          loadMoreBtn.textContent = "Show fewer insights";
          loadMoreNote.textContent = "Showing all " + sorted.length + " published guides & case studies.";
        } else {
          loadMoreNote.textContent = sorted.length + " matching pieces displayed.";
        }
      }

      filterButtons.forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn.getAttribute("data-cv-filter") === activeCat));
      });

      syncUrl();
    };

    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeCat = btn.getAttribute("data-cv-filter") || "all";
        track("loud_insights_filter", { category: activeCat });
        applyDiscovery();
      });
    });

    if (searchInput) {
      let searchTimer;
      searchInput.addEventListener("input", () => {
        query = searchInput.value;
        applyDiscovery();
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
          if (query.trim().length > 1) track("loud_insights_search", { has_query: true });
        }, 700);
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener("change", () => {
        sortMode = sortSelect.value;
        track("loud_insights_sort", { sort: sortMode });
        applyDiscovery();
      });
    }

    const resetAll = () => {
      activeCat = "all";
      query = "";
      sortMode = "featured";
      expanded = false;
      if (searchInput) searchInput.value = "";
      if (sortSelect) sortSelect.value = "featured";
      applyDiscovery();
      searchInput?.focus();
    };

    resetBtn?.addEventListener("click", resetAll);
    emptyResetBtn?.addEventListener("click", resetAll);

    loadMoreBtn?.addEventListener("click", () => {
      expanded = !expanded;
      track("loud_insights_load_more", { expanded });
      applyDiscovery();
    });

    applyDiscovery();
  }
})();
