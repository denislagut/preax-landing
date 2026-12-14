(() => {
  "use strict";
  const raw = window.PREAX_ANALYTICS_CONFIG ?? {};
  const metrica = /^\d+$/.test(raw.metricaId ?? "") ? Number(raw.metricaId) : 0;
  const ga4 = /^G-[A-Z0-9]+$/.test(raw.ga4Id ?? "") ? raw.ga4Id : "";
  const vk = /^\d+$/.test(raw.vkPixelId ?? "") ? raw.vkPixelId : "";
  const vkGoals = {
    example_task_view: "exampletaskview",
    form_start: "formstart",
    generate_lead: "generatelead",
  };
  const preference = "preax.analytics.consent.v2";
  const events = [];
  let enabled = false;
  let loaded = false;
  let initialPreference = null;
  try {
    initialPreference = localStorage.getItem(preference);
    // Keep an earlier refusal. An earlier approval did not cover the new tags.
    if (initialPreference === null && localStorage.getItem("preax.analytics.consent.v1") === "deny") {
      initialPreference = "deny";
    }
  } catch {}

  function script(src) {
    const tag = document.createElement("script");
    tag.async = true;
    tag.src = src;
    document.head.append(tag);
  }

  function start() {
    enabled = true;
    if (loaded) return;
    loaded = true;
    if (metrica) {
      window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
      window.ym.l = Date.now();
      script("https://mc.yandex.ru/metrika/tag.js?id=" + metrica);
      window.ym(metrica, "init", { clickmap: false, trackLinks: false, webvisor: false });
    }
    if (ga4) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
      window.gtag("js", new Date());
      window.gtag("config", ga4, { allow_google_signals: false, allow_ad_personalization_signals: false });
      script("https://www.googletagmanager.com/gtag/js?id=" + ga4);
    }
    if (vk) {
      window._tmr = window._tmr || [];
      window._tmr.push({ id: vk, type: "pageView", start: Date.now() });
      script("https://top-fwz1.mail.ru/js/code.js");
    }
  }

  function track(event) {
    if (!Object.hasOwn(vkGoals, event) && event !== "page_view") return;
    // Test log lives in memory and never contains the values from the form.
    events.push({ event, at: new Date().toISOString() });
    if (!enabled || event === "page_view") return;
    if (metrica) window.ym(metrica, "reachGoal", event);
    if (ga4) window.gtag("event", event, { form_name: "preax_training" });
    if (vk) window._tmr.push({ id: vk, type: "reachGoal", goal: vkGoals[event] });
  }

  window.preaxAnalytics = Object.freeze({
    track,
    getEvents: () => events.map(entry => ({ ...entry })),
  });
  track("page_view");
  if (!(metrica || ga4 || vk)) return;
  const dialog = document.querySelector("#analytics-dialog");
  const settings = document.querySelector("#analytics-settings");
  if (initialPreference === "allow") start();
  settings.hidden = false;
  settings.addEventListener("click", () => { dialog.returnValue = ""; dialog.showModal(); });
  dialog.addEventListener("close", () => {
    const choice = dialog.returnValue;
    if (choice !== "allow" && choice !== "deny") return;
    try { localStorage.setItem(preference, choice); }
    catch {
      // If the preference cannot be retained, no external tag starts.
      enabled = false;
      if (loaded) location.reload();
      return;
    }
    if (choice === "allow") start();
    else {
      enabled = false;
      // Remove vendor code from the running page on revocation.
      if (loaded) location.reload();
    }
  });
  if (initialPreference !== "allow" && initialPreference !== "deny") dialog.showModal();
})();
