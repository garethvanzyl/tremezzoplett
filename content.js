(function () {
  const editableNodes = document.querySelectorAll("[data-content]");
  if (!editableNodes.length) return;

  function applyText(node, value) {
    node.textContent = value;
  }

  function applyList(node, value) {
    const items = String(value || "")
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean);
    if (!items.length) return;
    node.innerHTML = items.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
  }

  function applyMultiline(node, value) {
    const lines = String(value || "")
      .split(/\r?\n/)
      .map((line) => escapeHtml(line.trim()))
      .filter(Boolean);
    if (!lines.length) return;
    node.innerHTML = lines.join("<br />");
  }

  function applyAttribute(node, value) {
    const attribute = node.dataset.contentAttr;
    if (!attribute) return false;
    node.setAttribute(attribute, value);
    return true;
  }

  function applyHref(node, value) {
    const hrefType = node.dataset.contentHref;
    if (hrefType === "tel") {
      node.setAttribute("href", `tel:${String(value).replace(/[^\d+]/g, "")}`);
    }
    if (hrefType === "mailto") {
      node.setAttribute("href", `mailto:${String(value).trim()}`);
    }
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  async function loadContent() {
    try {
      const response = await fetch("/api/content", { cache: "no-store" });
      if (!response.ok) return;
      const data = await response.json();
      const content = data.content || {};
      editableNodes.forEach((node) => {
        const key = node.dataset.content;
        const entry = content[key];
        if (!entry || typeof entry.value !== "string") return;
        if (applyAttribute(node, entry.value)) {
          return;
        }
        applyHref(node, entry.value);
        if (node.dataset.contentType === "list") {
          applyList(node, entry.value);
        } else if (node.dataset.contentType === "multiline") {
          applyMultiline(node, entry.value);
        } else {
          applyText(node, entry.value);
        }
      });
    } catch {
      // Static page text remains the fallback if the CMS request fails.
    }
  }

  loadContent();
})();

/* Optional, privacy-conscious site analytics. No analytics request is made before opt-in. */
(function () {
  "use strict";
  const id = "G-K5JVM94RZ0";
  const german = document.documentElement.lang === "de";
  const consentKey = "tremezzoplett_analytics_choice_v1";
  const route = location.pathname.replace(/\.html$/, "").replace(/\/$/, "") || "/";
  if (!["tremezzoplett.co.za", "www.tremezzoplett.co.za"].includes(location.hostname) ||
      !["/", "/index", "/gallery", "/rates-bookings", "/reviews", "/de", "/de-galerie", "/de-buchungen", "/de-bewertungen"].includes(route)) return;
  let choice = "";
  let started = false;
  try { choice = localStorage.getItem(consentKey) || ""; } catch {}
  const cleanPath = route === "/index" ? "/" : route;
  const pageLocation = "https://www.tremezzoplett.co.za" + cleanPath;
  let referrer = "";
  try { if (document.referrer) referrer = new URL(document.referrer).origin + "/"; } catch {}
  function enable() {
    if (started || choice !== "yes") return;
    started = true;
    window["ga-disable-" + id] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
    window.gtag("js", new Date());
    window.gtag("config", id, {
      send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
      page_location: pageLocation, page_referrer: referrer, page_title: document.title
    });
    window.gtag("event", "page_view", { page_location: pageLocation, page_referrer: referrer, page_title: document.title });
    const tag = document.createElement("script");
    tag.async = true;
    tag.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(id);
    document.head.appendChild(tag);
  }
  function clearAnalyticsCookies() {
    document.cookie.split(";").forEach(function (part) {
      const name = part.split("=")[0].trim();
      if (!/^_ga(?:_|$)/.test(name)) return;
      ["", "; domain=" + location.hostname, "; domain=.tremezzoplett.co.za"].forEach(function (domain) {
        document.cookie = name + "=; Max-Age=0; path=/" + domain + "; SameSite=Lax; Secure";
      });
    });
  }
  function track(name, channel) {
    if (choice !== "yes" || !started || typeof window.gtag !== "function") return;
    if (name !== "generate_lead" && name !== "contact_click") return;
    const params = { page_location: pageLocation, page_referrer: referrer, page_title: document.title };
    if (channel === "whatsapp" || channel === "email") params.contact_channel = channel;
    window.gtag("event", name, params);
  }
  window.tremezzoAnalytics = { track: track };
  document.addEventListener("click", function (event) {
    const link = event.target.closest && event.target.closest("a[href]");
    if (!link) return;
    const href = link.getAttribute("href") || "";
    if (href.startsWith("https://wa.me/")) track("contact_click", "whatsapp");
    else if (href.startsWith("mailto:")) track("contact_click", "email");
  });
  function mount() {
    if (document.querySelector("#trem-analytics-choice")) return;
    const style = document.createElement("style");
    style.textContent = "#trem-analytics-choice{position:fixed;bottom:16px;left:16px;max-width:390px;width:calc(100% - 32px);box-sizing:border-box;background:#f8f6f0;color:#253d42;border:1px solid #d2cfc6;border-radius:9px;padding:16px;box-shadow:0 5px 25px #1a30352b;z-index:90;font:14px/1.5 system-ui,sans-serif} #trem-analytics-choice[hidden]{display:none!important} #trem-analytics-choice p{margin:8px 0 12px} #trem-analytics-choice div{display:flex;gap:8px;flex-wrap:wrap} #trem-analytics-choice button{font:inherit;cursor:pointer;border:1px solid #375f67;color:#253d42;background:transparent;border-radius:5px;padding:8px 12px} #trem-analytics-choice button:last-child{background:#375f67;color:#fff} .trem-analytics-preferences{font:inherit;cursor:pointer;text-decoration:underline;background:none;border:0;color:inherit;padding:6px 8px}";
    document.head.appendChild(style);
    const panel = document.createElement("section");
    panel.id = "trem-analytics-choice";
    panel.setAttribute("aria-label", german ? "Analyse-Einstellungen" : "Analytics preferences");
    panel.innerHTML = german ? "<strong>Website-Analyse</strong><p>Optionale Analyse-Cookies helfen uns zu verstehen, wie Besucher Tremezzo finden und nutzen. Wenn Sie zustimmen, erhält Google Analytics Besuchs- und Interaktionsdaten, jedoch keine Angaben aus Ihrer Buchungsanfrage. Sie können Ihre Auswahl jederzeit ändern.</p><div><button type=\"button\" data-analytics-choice=\"no\">Ablehnen</button><button type=\"button\" data-analytics-choice=\"yes\">Analyse akzeptieren</button></div>" : '<strong>Website analytics</strong><p>Optional analytics cookies help us understand how visitors find and use Tremezzo. If you accept, Google Analytics receives visit and interaction data, not your booking form details. You can change your choice at any time.</p><div><button type="button" data-analytics-choice="no">Decline</button><button type="button" data-analytics-choice="yes">Accept analytics</button></div>';
    document.body.appendChild(panel);
    panel.hidden = choice === "yes" || choice === "no";
    function select(value) {
      choice = value;
      try { localStorage.setItem(consentKey, value); } catch {}
      panel.hidden = true;
      if (value === "yes") {
        if (started) { window["ga-disable-" + id] = false; }
        else enable();
      } else {
        window["ga-disable-" + id] = true;
        clearAnalyticsCookies();
      }
    }
    panel.querySelectorAll("[data-analytics-choice]").forEach(function (button) {
      button.addEventListener("click", function () { select(button.dataset.analyticsChoice); });
    });
    const preferences = document.createElement("button");
    preferences.type = "button";
    preferences.className = "trem-analytics-preferences";
    preferences.textContent = german ? "Analyse-Einstellungen" : "Analytics preferences";
    preferences.addEventListener("click", function () {
      panel.hidden = false;
      panel.querySelector("button").focus();
    });
    (document.querySelector("footer") || document.body).appendChild(preferences);
    if (choice === "yes") enable();
    else window["ga-disable-" + id] = true;
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, { once: true });
  else mount();
})();

/* Give German-speaking visitors an obvious choice without redirecting crawlers or users. */
(function () {
  if (document.documentElement.lang !== "en" || !/^de(?:-|$)/i.test(navigator.language || "")) return;
  const switchLink = document.querySelector('.language-switch[hreflang="de"]');
  if (!switchLink) return;
  try { if (sessionStorage.getItem("tremezzoplett_language_choice") === "en") return; } catch {}
  const prompt = document.createElement("aside");
  prompt.className = "language-choice";
  prompt.lang = "de";
  prompt.setAttribute("aria-label", "Sprache auswählen");
  const link = document.createElement("a");
  link.href = switchLink.getAttribute("href");
  link.textContent = "Diese Website auf Deutsch ansehen";
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Auf Englisch bleiben";
  button.addEventListener("click", function () {
    try { sessionStorage.setItem("tremezzoplett_language_choice", "en"); } catch {}
    prompt.remove();
  });
  prompt.append(link, button);
  document.querySelector(".site-header")?.after(prompt);
})();
(function () {
  if (document.documentElement.lang !== "de") return;
  document.querySelector('.language-switch[hreflang="en"]')?.addEventListener("click", function () {
    try { sessionStorage.setItem("tremezzoplett_language_choice", "en"); } catch {}
  });
})();

/* Present both languages in one compact selector. The alternate remains a real crawlable link. */
(function () {
  const alternate = document.querySelector(".nav-links .language-switch[hreflang]");
  if (!alternate || alternate.closest(".language-selector")) return;
  const currentLang = document.documentElement.lang === "de" ? "de" : "en";
  const selector = document.createElement("span");
  selector.className = "language-selector";
  selector.setAttribute("role", "group");
  selector.setAttribute("aria-label", currentLang === "de" ? "Sprache" : "Language");
  const current = document.createElement("span");
  current.className = "language-current";
  current.lang = currentLang;
  current.setAttribute("aria-current", "true");
  current.setAttribute("aria-label", currentLang === "de" ? "Deutsch (aktuelle Sprache)" : "English (current language)");
  current.title = currentLang === "de" ? "Deutsch" : "English";
  current.textContent = currentLang.toUpperCase();
  alternate.title = alternate.hreflang === "de" ? "Deutsch" : "English";
  alternate.before(selector);
  if (currentLang === "de") selector.append(alternate, current);
  else selector.append(current, alternate);
})();

/* Place the existing language selector beside Book/Anfragen; keep its alternate link intact. */
(function () {
  const selector = document.querySelector('.nav-links .language-selector');
  const nav = selector?.closest('.nav');
  const book = nav?.querySelector('.nav-cta');
  if (!selector || !nav || !book) return;
  book.before(selector);
  nav.classList.add('has-language-selector');
})();
