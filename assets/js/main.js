(() => {
  "use strict";

  const pageOpenedAt = Date.now();
  const configEl = document.getElementById("vipat-config");
  const config = configEl ? JSON.parse(configEl.textContent || "{}") : {};

  /* ------------------------------------------------------------------------
     1. Header Products Dropdown & Mobile Drawer
     ------------------------------------------------------------------------ */
  const dropdownTrigger = document.querySelector(".nav-dropdown-trigger");
  const dropdownMenu = document.getElementById("products-dropdown-menu");

  function closeDropdown() {
    if (!dropdownTrigger || !dropdownMenu) return;
    dropdownTrigger.setAttribute("aria-expanded", "false");
    dropdownMenu.hidden = true;
  }

  if (dropdownTrigger && dropdownMenu) {
    dropdownTrigger.addEventListener("click", (event) => {
      event.preventDefault();
      const isOpen = dropdownTrigger.getAttribute("aria-expanded") === "true";
      dropdownTrigger.setAttribute("aria-expanded", String(!isOpen));
      dropdownMenu.hidden = isOpen;
    });

    document.addEventListener("click", (event) => {
      if (!dropdownMenu.hidden && !event.target.closest(".nav-dropdown-wrap")) {
        closeDropdown();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeDropdown();
    });
  }

  const mobileToggle = document.querySelector(".mobile-menu-toggle");
  const mobileDrawer = document.getElementById("mobile-nav-drawer");
  const mobileProductsToggle = document.querySelector(".mobile-products-toggle");
  const mobileProductsList = document.querySelector(".mobile-products-list");

  if (mobileToggle && mobileDrawer) {
    mobileToggle.addEventListener("click", () => {
      const open = mobileToggle.getAttribute("aria-expanded") === "true";
      mobileToggle.setAttribute("aria-expanded", String(!open));
      mobileDrawer.hidden = open;
    });

    mobileDrawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mobileToggle.setAttribute("aria-expanded", "false");
        mobileDrawer.hidden = true;
      });
    });
  }

  if (mobileProductsToggle && mobileProductsList) {
    mobileProductsToggle.addEventListener("click", () => {
      const open = mobileProductsToggle.getAttribute("aria-expanded") === "true";
      mobileProductsToggle.setAttribute("aria-expanded", String(!open));
      mobileProductsList.hidden = open;
    });
  }

  /* ------------------------------------------------------------------------
     2. Scroll-Parting Words + 12-Photo Half-Circle Arc Strip (Scroll-Driven)
     ------------------------------------------------------------------------ */
  const splitSection = document.querySelector("[data-split-strip]");
  const splitLeft = document.querySelector("[data-split-left]");
  const splitRight = document.querySelector("[data-split-right]");
  const arcStage = document.querySelector("[data-arc-stage]");
  const arcCards = arcStage ? Array.from(arcStage.querySelectorAll("[data-arc-card]")) : [];
  const arcPrevBtn = document.querySelector("[data-arc-prev]");
  const arcNextBtn = document.querySelector("[data-arc-next]");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (splitSection && arcStage && arcCards.length > 0) {
    const stepDeg = 360 / arcCards.length; // 30deg spacing across 12 cards
    let manualOffsetDeg = 0;
    let autoAngleDeg = 0;
    let scrollAngleDeg = 0;
    let currentAngleDeg = 0;
    let lastTs = performance.now();

    function computeScrollProgress() {
      const rect = splitSection.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const totalTravel = vh + rect.height;
      return Math.min(1, Math.max(0, (vh - rect.top) / totalTravel));
    }

    function updateSplitWords(progress) {
      if (!splitLeft || !splitRight) return;
      const scrollFactor = Math.min(1, window.scrollY / 260);
      const shift = Math.max(0, (progress - 0.28) * 320) * scrollFactor;
      const alpha = Math.max(0.22, 1 - Math.max(0, progress - 0.35) * 0.9 * scrollFactor);
      splitLeft.style.transform = `translate3d(${-shift.toFixed(1)}px, 0, 0)`;
      splitRight.style.transform = `translate3d(${shift.toFixed(1)}px, 0, 0)`;
      splitLeft.style.opacity = alpha.toFixed(2);
      splitRight.style.opacity = alpha.toFixed(2);
    }

    function renderArc(baseDeg) {
      const cardW = arcCards[0].offsetWidth || 200;
      const cardH = arcCards[0].offsetHeight || 150;
      const minSpacing = Math.max(cardW * 1.18, cardH * 1.2) + 22;
      // Compute true circular radius from chord = 2 * R * sin(15deg) so adjacent cards never overlap
      const radius = minSpacing / (2 * Math.sin((stepDeg * Math.PI) / 360));
      const minCos = window.innerWidth < 700 ? 0.42 : 0.2;

      arcCards.forEach((card, idx) => {
        const deg = ((idx * stepDeg + baseDeg) % 360 + 540) % 360 - 180; // wrap circularly to [-180, 180]
        const rad = (deg * Math.PI) / 180;
        const cosA = Math.cos(rad);
        const sinA = Math.sin(rad);

        const x = sinA * radius;
        const y = (1 - cosA) * radius;
        const tilt = sinA * 24;
        const scale = 0.86 + 0.14 * Math.max(0, cosA);
        const visible = cosA > minCos;

        card.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${tilt.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
        card.style.opacity = visible ? (cosA > minCos + 0.16 ? "1" : ((cosA - minCos) / 0.16).toFixed(2)) : "0";
        card.style.zIndex = String(Math.round(10 + cosA * 10));
        card.style.pointerEvents = visible ? "auto" : "none";
      });
    }

    function tickArc(now) {
      const dt = Math.min(50, Math.max(0, now - lastTs));
      lastTs = now;
      autoAngleDeg -= dt * 0.01; // constant smooth rotation (~10 deg/sec)
      const targetAngleDeg = autoAngleDeg + scrollAngleDeg + manualOffsetDeg;
      currentAngleDeg += (targetAngleDeg - currentAngleDeg) * 0.16;
      renderArc(currentAngleDeg);
      requestAnimationFrame(tickArc);
    }

    function syncFromScroll() {
      const progress = computeScrollProgress();
      updateSplitWords(progress);
      const scrollY = window.scrollY || window.pageYOffset || 0;
      scrollAngleDeg = -(scrollY * 0.22);
    }

    window.addEventListener("scroll", syncFromScroll, { passive: true });
    window.addEventListener("resize", () => renderArc(currentAngleDeg));

    if (arcPrevBtn) {
      arcPrevBtn.addEventListener("click", () => {
        manualOffsetDeg += 30;
      });
    }
    if (arcNextBtn) {
      arcNextBtn.addEventListener("click", () => {
        manualOffsetDeg -= 30;
      });
    }

    syncFromScroll();
    currentAngleDeg = scrollAngleDeg;
    renderArc(currentAngleDeg);
    requestAnimationFrame(tickArc);
  }

  /* ------------------------------------------------------------------------
     3. Category Gallery Rotators (Upward Slide & Auto-Advance)
     ------------------------------------------------------------------------ */
  document.querySelectorAll("[data-rotator]").forEach((rotator) => {
    const slides = Array.from(rotator.querySelectorAll("[data-rotator-slide]"));
    const dots = Array.from(rotator.querySelectorAll("[data-rotator-dot]"));
    const counter = rotator.querySelector("[data-rotator-counter]");
    const prevBtn = rotator.querySelector("[data-rotator-prev]");
    const nextBtn = rotator.querySelector("[data-rotator-next]");

    if (slides.length <= 1) return;

    let activeIndex = 0;
    let timer = null;

    function showSlide(index) {
      activeIndex = (index + slides.length) % slides.length;
      slides.forEach((slide, idx) => slide.classList.toggle("is-active", idx === activeIndex));
      dots.forEach((dot, idx) => dot.classList.toggle("is-active", idx === activeIndex));
      if (counter) counter.textContent = `${activeIndex + 1} / ${slides.length}`;
    }

    function startTimer() {
      stopTimer();
      timer = setInterval(() => showSlide(activeIndex + 1), 4800);
    }

    function stopTimer() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    }

    if (prevBtn) prevBtn.addEventListener("click", () => { showSlide(activeIndex - 1); startTimer(); });
    if (nextBtn) nextBtn.addEventListener("click", () => { showSlide(activeIndex + 1); startTimer(); });
    dots.forEach((dot) => {
      dot.addEventListener("click", () => {
        showSlide(Number(dot.dataset.rotatorDot || 0));
        startTimer();
      });
    });

    rotator.addEventListener("mouseenter", stopTimer);
    rotator.addEventListener("mouseleave", startTimer);
    startTimer();
  });

  /* ------------------------------------------------------------------------
     4. Pre-fill Enquiry Form from Dropdown Items & Category Enquire Links
     ------------------------------------------------------------------------ */
  const interestSelect = document.getElementById("lead-interest");
  const messageField = document.getElementById("lead-message");

  function prefillEnquiry(interest, itemName) {
    if (interestSelect && interest) {
      const match = Array.from(interestSelect.options).find(
        (opt) => opt.value.toLowerCase() === interest.toLowerCase()
      );
      if (match) interestSelect.value = match.value;
    }
    if (messageField && itemName && !messageField.value.trim()) {
      messageField.value = `Interested in: ${itemName}`;
    }
  }

  document.querySelectorAll("[data-prefill-interest]").forEach((el) => {
    el.addEventListener("click", () => {
      const interest = el.dataset.prefillInterest || "";
      const itemName = el.dataset.productItem || "";
      prefillEnquiry(interest, itemName);
      closeDropdown();
    });
  });

  /* ------------------------------------------------------------------------
     5. Quick / Detailed Enquiry Tabs & Secure Lead Submission
     ------------------------------------------------------------------------ */
  const form = document.getElementById("enquiry-form");
  const modeInput = document.getElementById("enquiry-mode");
  const detailedBox = document.getElementById("detailed-fields");
  const tabButtons = Array.from(document.querySelectorAll("[data-form-tab]"));
  const submitBtn = document.getElementById("enquiry-submit-btn");
  const statusBox = document.getElementById("enquiry-status");

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const tab = btn.dataset.formTab || "quick";
      if (modeInput) modeInput.value = tab;
      if (detailedBox) detailedBox.hidden = tab !== "detailed";
      tabButtons.forEach((other) => {
        const active = other === btn;
        other.classList.toggle("is-active", active);
        other.setAttribute("aria-selected", String(active));
      });
    });
  });

  function showStatus(message, isError) {
    if (!statusBox) return;
    statusBox.hidden = false;
    statusBox.textContent = message;
    statusBox.classList.toggle("is-error", Boolean(isError));
    statusBox.classList.toggle("is-success", !isError);
  }

  function openFallbackChannel(payload) {
    const lines = [
      `Name: ${payload.name}`,
      `Phone/WhatsApp: ${payload.country_code} ${payload.phone}`.trim(),
      `Address/City: ${payload.address}`,
      `Looking for: ${payload.interest}`
    ];
    if (payload.email) lines.push(`Email: ${payload.email}`);
    if (payload.budget) lines.push(`Budget: ${payload.budget}`);
    if (payload.quantity) lines.push(`Quantity: ${payload.quantity}`);
    if (payload.message) lines.push(`Requirements: ${payload.message}`);

    const summary = lines.join("\n");
    if (config.whatsappNumber) {
      const waUrl = `https://wa.me/${encodeURIComponent(config.whatsappNumber)}?text=${encodeURIComponent(summary)}`;
      window.open(waUrl, "_blank", "noopener,noreferrer");
    } else if (config.email) {
      const subject = `Vipat Industries Enquiry - ${payload.interest}`;
      window.location.href = `mailto:${config.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(summary)}`;
    }
  }

  if (form) {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();

      const hp = (form.querySelector("#hp-website")?.value || "").trim();
      if (hp) {
        showStatus(config.successLive || "Thank you.", false);
        form.reset();
        return;
      }

      const payload = {
        token: config.clientToken || "",
        mode: modeInput ? modeInput.value : "quick",
        name: (form.querySelector("#lead-name")?.value || "").trim(),
        country_code: (form.querySelector("#lead-country-code")?.value || "").trim(),
        phone: (form.querySelector("#lead-phone")?.value || "").trim(),
        address: (form.querySelector("#lead-address")?.value || "").trim(),
        interest: (form.querySelector("#lead-interest")?.value || "").trim(),
        email: (form.querySelector("#lead-email")?.value || "").trim(),
        budget: (form.querySelector("#lead-budget")?.value || "").trim(),
        quantity: (form.querySelector("#lead-quantity")?.value || "").trim(),
        message: (form.querySelector("#lead-message")?.value || "").trim(),
        source_url: window.location.href,
        elapsed_ms: Date.now() - pageOpenedAt
      };

      if (!payload.name || !payload.phone || !payload.address || !payload.interest) {
        showStatus("Please fill in your name, phone number, address, and what you are looking for.", true);
        return;
      }

      const digitsCount = payload.phone.replace(/\D/g, "").length;
      if (digitsCount < 7 || digitsCount > 16) {
        showStatus("Please enter a valid phone or WhatsApp number.", true);
        return;
      }

      const gasUrl = (config.gasWebAppUrl || "").trim();
      if (!gasUrl) {
        openFallbackChannel(payload);
        showStatus(config.successFallback || "Enquiry prepared.", false);
        return;
      }

      const originalLabel = submitBtn ? submitBtn.textContent : "Send Enquiry";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending...";
      }

      try {
        const res = await fetch(gasUrl, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload)
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.ok === false) {
          throw new Error(data.error || "Submission failed");
        }

        showStatus(config.successLive || "Thank you — your enquiry has been submitted.", false);
        form.reset();
        if (modeInput) modeInput.value = "quick";
        if (detailedBox) detailedBox.hidden = true;
        tabButtons.forEach((b, idx) => {
          b.classList.toggle("is-active", idx === 0);
          b.setAttribute("aria-selected", String(idx === 0));
        });
      } catch (_err) {
        openFallbackChannel(payload);
        showStatus(config.successFallback || "Enquiry prepared via direct channel.", false);
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalLabel;
        }
      }
    });
  }
})();
