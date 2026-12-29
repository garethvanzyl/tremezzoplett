(function () {
  const calendarEl = document.querySelector("[data-booking-calendar]");
  const statusEl = document.querySelector("[data-calendar-status]");
  const form = document.querySelector("[data-booking-form]");
  if (!calendarEl || !form) return;

  const arrivalInput = form.querySelector("[data-arrival-date]");
  const departureInput = form.querySelector("[data-departure-date]");
  const formStatus = form.querySelector("[data-form-status]");
  const turnstileEl = document.querySelector("[data-turnstile]");
  const spamStatus = form.querySelector("[data-spam-status]");
  const submitButton = form.querySelector('button[type="submit"]');
  const confirmation = document.querySelector("[data-booking-confirmation]");
  const countrySelect = form.querySelector("[data-country]");
  const countryCodes = "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET EU FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(" ");
  if (countrySelect) {
    const names = typeof Intl.DisplayNames === "function" ? new Intl.DisplayNames(["en-GB"], { type: "region" }) : null;
    const countries = countryCodes.filter(code => code !== "ZA").map(code => names ? names.of(code) : code).sort((a, b) => a.localeCompare(b, "en-GB"));
    for (const name of countries) countrySelect.add(new Option(name, name), countrySelect.options[countrySelect.options.length - 1]);
  }
  const monthNames = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" });
  const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const state = {
    monthOffset: 0,
    blockedRanges: [],
    blockedDates: new Set(),
    selectedStart: "",
    selectedEnd: "",
    backendReady: true,
    awaitingDeparture: false,
    submitting: false,
    spamReady: false,
    turnstileWidgetId: null,
  };

  function iso(date) {
    return date.toISOString().slice(0, 10);
  }

  function localIso(year, month, day) {
    return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  function eachDate(start, end, callback) {
    const current = new Date(`${start}T00:00:00Z`);
    const last = new Date(`${end}T00:00:00Z`);
    while (current <= last) {
      callback(iso(current));
      current.setUTCDate(current.getUTCDate() + 1);
    }
  }

  function buildBlockedSet(ranges) {
    const blocked = new Set();
    ranges.forEach((range) => eachDate(range.start_date, range.end_date, (date) => blocked.add(date)));
    return blocked;
  }

  function todayIso() {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
    const value = (type) => parts.find(part => part.type === type).value;
    return `${value("year")}-${value("month")}-${value("day")}`;
  }

  function nextDate(date) {
    const next = new Date(`${date}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    return iso(next);
  }

  function isPast(date) {
    return date < todayIso();
  }

  function selectionContainsBlocked(start, end) {
    let blocked = false;
    eachDate(start, end, (date) => {
      if (state.blockedDates.has(date)) blocked = true;
    });
    return blocked;
  }

  function setStatus(message, isError) {
    if (!formStatus) return;
    formStatus.textContent = message || "";
    formStatus.classList.toggle("is-error", Boolean(isError));
  }

  function setCalendarStatus(message) {
    if (statusEl) statusEl.textContent = message || "";
  }

  function setFormDisabled(disabled) {
    form.querySelectorAll("input, textarea, select").forEach((field) => {
      if (field.classList.contains("hidden-field")) return;
      field.disabled = disabled;
    });
    syncSubmit();
  }

  function syncSubmit() {
    submitButton.disabled = state.submitting || !state.backendReady || !state.spamReady;
  }

  function updateInputs() {
    arrivalInput.min = todayIso();
    departureInput.min = state.selectedStart ? nextDate(state.selectedStart) : nextDate(todayIso());
    arrivalInput.value = state.selectedStart || "";
    departureInput.value = state.selectedEnd || "";
  }

  function chooseArrival(date) {
    state.selectedStart = date;
    const tomorrow = nextDate(date);
    state.selectedEnd = selectionContainsBlocked(date, tomorrow) ? "" : tomorrow;
    state.awaitingDeparture = true;
    setStatus("");
  }

  function displaySelection() {
    updateInputs();
    setCalendarStatus(state.selectedEnd
      ? `Selected: ${state.selectedStart} to ${state.selectedEnd}. You can change the departure date.`
      : state.selectedStart ? "Arrival selected. Choose an available departure date." : "Choose your preferred arrival and departure dates.");
    renderCalendar();
  }

  function selectDate(date) {
    if (state.blockedDates.has(date) || isPast(date)) return;
    if (!state.selectedStart || !state.awaitingDeparture || date <= state.selectedStart) {
      chooseArrival(date);
    } else if (selectionContainsBlocked(state.selectedStart, date)) {
      setStatus("That stay crosses unavailable dates. Please choose a different range.", true);
      return;
    } else {
      state.selectedEnd = date;
      state.awaitingDeparture = false;
      setStatus("");
    }
    displaySelection();
  }

  function isSelected(date) {
    if (!state.selectedStart) return false;
    if (!state.selectedEnd) return date === state.selectedStart;
    return date >= state.selectedStart && date <= state.selectedEnd;
  }

  function renderMonth(offset) {
    const [y, m] = todayIso().split("-").map(Number);
    const display = new Date(y, m - 1 + offset, 1);
    const year = display.getFullYear();
    const month = display.getMonth();
    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const leading = (firstDay.getDay() + 6) % 7;

    let html = `<article class="calendar-month"><h3>${monthNames.format(display)}</h3><div class="calendar-grid">`;
    dayNames.forEach((day) => {
      html += `<span class="calendar-day-name">${day}</span>`;
    });
    for (let i = 0; i < leading; i += 1) {
      html += '<span class="calendar-empty"></span>';
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = localIso(year, month, day);
      const blocked = state.blockedDates.has(date);
      const disabled = blocked || isPast(date);
      const classes = ["calendar-day"];
      if (blocked) classes.push("is-blocked");
      if (isSelected(date)) classes.push("is-selected");
      if (disabled) classes.push("is-disabled");
      html += `<button type="button" class="${classes.join(" ")}" data-date="${date}" aria-label="${day} ${monthNames.format(display)}${blocked ? ", unavailable" : ""}" aria-pressed="${isSelected(date)}" ${disabled ? "disabled" : ""}>${day}</button>`;
    }
    html += "</div></article>";
    return html;
  }

  function renderCalendar() {
    const focusedDate = document.activeElement?.dataset.date;
    calendarEl.innerHTML = renderMonth(state.monthOffset) + renderMonth(state.monthOffset + 1);
    const [y, m] = todayIso().split("-").map(Number);
    const first = new Date(y, m - 1 + state.monthOffset, 1);
    const last = new Date(y, m + state.monthOffset, 1);
    document.querySelector("[data-calendar-range]").textContent = `${monthNames.format(first)} - ${monthNames.format(last)}`;
    document.querySelector("[data-calendar-prev]").disabled = state.monthOffset === 0;
    calendarEl.querySelectorAll("[data-date]").forEach((button) => {
      button.addEventListener("click", () => selectDate(button.dataset.date));
    });
    if (focusedDate) calendarEl.querySelector(`[data-date="${focusedDate}"]`)?.focus({ preventScroll: true });
  }

  document.querySelector("[data-calendar-prev]").addEventListener("click", () => {
    state.monthOffset = Math.max(0, state.monthOffset - 1);
    renderCalendar();
  });
  document.querySelector("[data-calendar-next]").addEventListener("click", () => {
    state.monthOffset += 1;
    renderCalendar();
  });

  async function loadAvailability() {
    try {
      const response = await fetch("/api/availability");
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 503) {
          state.backendReady = false;
          setFormDisabled(true);
          setCalendarStatus(
            "Online availability is being configured. Please email bookings@tremezzoplett.co.za for now."
          );
          setStatus("Online requests are being configured. Please email bookings@tremezzoplett.co.za.", true);
          renderCalendar();
          return;
        }
        throw new Error(data.error || "Availability failed");
      }
      state.blockedRanges = data.blockedDates || [];
      state.blockedDates = buildBlockedSet(state.blockedRanges);
      state.backendReady = true;
      setFormDisabled(false);
      setCalendarStatus("Choose your preferred arrival and departure dates.");
    } catch {
      setCalendarStatus("Availability could not be loaded. You can still send a request.");
    }
    renderCalendar();
  }

  function spamMessage(message, isError = false) {
    spamStatus.textContent = message;
    spamStatus.classList.toggle("is-error", isError);
    if (isError) {
      const link = document.createElement("a");
      link.href = "mailto:bookings@tremezzoplett.co.za";
      link.textContent = " Email us instead.";
      spamStatus.append(link);
    }
  }

  function resetSpam() {
    state.spamReady = false;
    syncSubmit();
    if (window.turnstile && state.turnstileWidgetId !== null) window.turnstile.reset(state.turnstileWidgetId);
  }

  async function loadTurnstile() {
    try {
      const response = await fetch("/api/config", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok || !data.turnstileSiteKey || !turnstileEl) throw new Error("Missing site key");
      spamMessage("Loading the anti-spam check…");
      const render = () => {
        if (!window.turnstile || state.turnstileWidgetId !== null) return;
        try {
          state.turnstileWidgetId = window.turnstile.render(turnstileEl, {
            sitekey: data.turnstileSiteKey,
            action: "booking",
            size: "flexible",
            "error-callback": () => {
              state.spamReady = false;
              syncSubmit();
              spamMessage("The anti-spam check could not load. Please refresh or contact us.", true);
            },
            "expired-callback": () => {
              spamMessage("Anti-spam check expired. Please complete it again.");
              resetSpam();
            },
            callback: () => {
              state.spamReady = true;
              spamMessage("");
              syncSubmit();
            },
          });
        } catch {
          spamMessage("The anti-spam check could not load. Please refresh or contact us.", true);
        }
      };
      if (window.turnstile) render();
      else {
        const deadline = Date.now() + 12000;
        const timer = setInterval(() => {
          if (window.turnstile || Date.now() >= deadline) {
            clearInterval(timer);
            if (window.turnstile) render();
            else spamMessage("The anti-spam check could not load. Please refresh or contact us.", true);
          }
        }, 200);
      }
    } catch {
      spamMessage("The anti-spam check is unavailable. Please refresh or contact us.", true);
    }
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!state.backendReady || state.submitting || !state.spamReady) return;
    if (!arrivalInput.value || !departureInput.value || arrivalInput.value < todayIso() || departureInput.value <= arrivalInput.value || selectionContainsBlocked(arrivalInput.value, departureInput.value)) {
      setStatus("Please choose available dates, with departure after arrival.", true);
      return;
    }
    state.submitting = true;
    syncSubmit();
    setStatus("Sending your request...");
    const payload = Object.fromEntries(new FormData(form).entries());
    payload.arrivalDate = arrivalInput.value;
    payload.departureDate = departureInput.value;
    payload.turnstileToken =
      window.turnstile && state.turnstileWidgetId !== null
        ? window.turnstile.getResponse(state.turnstileWidgetId)
        : "";

    try {
      const response = await fetch("/api/booking-request", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok || data.ok !== true) throw new Error(data.error || "Could not send request.");
      form.reset();
      state.selectedStart = "";
      state.selectedEnd = "";
      state.awaitingDeparture = false;
      displaySelection();
      resetSpam();
      setStatus("Thank you for your message! We will respond within 24 hours.");
      if (confirmation && typeof confirmation.showModal === "function") confirmation.showModal();
      try { window.tremezzoAnalytics?.track("generate_lead"); } catch {}
    } catch (error) {
      setStatus(error.message || "Could not send request. Please try again.", true);
      resetSpam();
    } finally {
      state.submitting = false;
      syncSubmit();
    }
  });

  arrivalInput.addEventListener("change", () => {
    const date = arrivalInput.value;
    if (!date || isPast(date) || state.blockedDates.has(date)) {
      state.selectedStart = state.selectedEnd = "";
      state.awaitingDeparture = false;
      setStatus("Please choose an available arrival date.", true);
    } else {
      chooseArrival(date);
    }
    displaySelection();
  });

  departureInput.addEventListener("change", () => {
    const date = departureInput.value;
    if (!state.selectedStart || !date || date <= state.selectedStart || selectionContainsBlocked(state.selectedStart, date)) {
      state.selectedEnd = "";
      state.awaitingDeparture = true;
      setStatus("Choose a departure date after arrival without crossing unavailable dates.", true);
    } else {
      state.selectedEnd = date;
      state.awaitingDeparture = false;
      setStatus("");
    }
    displaySelection();
  });

  updateInputs();
  syncSubmit();
  renderCalendar();
  loadAvailability();
  loadTurnstile();
})();

