/* SogoApp landing — show the page in the visitor's language (4 Dec 2026).
 *
 * Which language:
 *   1. ?lang=xx in the URL (shareable, e.g. /?lang=ar)
 *   2. the language the visitor picked before in the switcher (localStorage)
 *   3. the phone/browser languages, in the visitor's own order (navigator.languages)
 *   4. none of those supported → the COUNTRY, guessed from the phone's time zone
 *      (GitHub Pages has no server, so there is no IP country here; Asia/Riyadh → ar,
 *      America/Sao_Paulo → pt, Asia/Karachi → ur …)
 *   5. English
 * English is the text already in the HTML (crawlers and no-JS visitors see it). Other
 * languages load one small file, assets/i18n/<lang>.js, built by tools/i18n/build.py.
 * Arabic and Urdu switch the page to right-to-left.
 *
 * Markup: data-i18n="key" (innerHTML), data-i18n-attr="alt:key;content:key",
 * data-i18n-src="assets/shots/ai/{lang}.jpg", class="i18n-only" (hidden in English),
 * <select data-i18n-switch> (filled with the languages).
 */
(function () {
  "use strict";
  var SUP = ["en", "ar", "ur", "hi", "de", "es", "fr", "pt", "ja", "zh", "tr", "pl", "ro", "uk", "nl", "it", "el", "sv"];
  var NAMES = { en: "English", ar: "العربية", ur: "اردو", hi: "हिन्दी", de: "Deutsch", es: "Español", fr: "Français",
    pt: "Português (Brasil)", ja: "日本語", zh: "简体中文", tr: "Türkçe", pl: "Polski", ro: "Română", uk: "Українська",
    nl: "Nederlands", it: "Italiano", el: "Ελληνικά", sv: "Svenska" };
  var RTL = { ar: 1, ur: 1 };
  var HTML_LANG = { pt: "pt-BR", zh: "zh-Hans" };
  // Country (by time zone) → language, used only when no phone language is supported.
  var TZ = {
    ar: "Asia/Riyadh Asia/Dubai Asia/Qatar Asia/Kuwait Asia/Bahrain Asia/Muscat Asia/Aden Asia/Baghdad Asia/Amman Asia/Beirut Asia/Damascus Asia/Gaza Asia/Hebron Africa/Cairo Africa/Khartoum Africa/Tripoli Africa/Tunis Africa/Algiers Africa/Casablanca Africa/El_Aaiun Africa/Nouakchott Africa/Djibouti Indian/Comoro",
    pt: "America/Sao_Paulo America/Bahia America/Fortaleza America/Recife America/Belem America/Manaus America/Cuiaba America/Campo_Grande America/Porto_Velho America/Boa_Vista America/Rio_Branco America/Maceio America/Araguaina America/Santarem America/Noronha America/Eirunepe Europe/Lisbon Atlantic/Azores Atlantic/Madeira Africa/Luanda Africa/Maputo",
    ur: "Asia/Karachi",
    hi: "Asia/Kolkata Asia/Calcutta",
    tr: "Europe/Istanbul Asia/Istanbul",
    de: "Europe/Berlin Europe/Vienna Europe/Zurich Europe/Busingen Europe/Vaduz",
    fr: "Europe/Paris Europe/Monaco Africa/Dakar Africa/Abidjan Africa/Douala Africa/Kinshasa America/Montreal",
    es: "Europe/Madrid Atlantic/Canary America/Mexico_City America/Monterrey America/Bogota America/Lima America/Santiago America/Argentina/Buenos_Aires America/Buenos_Aires America/Caracas America/Guayaquil America/La_Paz America/Asuncion America/Montevideo America/Guatemala America/Costa_Rica America/Panama America/Havana America/Santo_Domingo America/Tegucigalpa America/Managua America/El_Salvador",
    ja: "Asia/Tokyo",
    zh: "Asia/Shanghai Asia/Chongqing Asia/Harbin Asia/Urumqi Asia/Hong_Kong Asia/Macau Asia/Taipei",
    pl: "Europe/Warsaw",
    ro: "Europe/Bucharest Europe/Chisinau",
    uk: "Europe/Kyiv Europe/Kiev Europe/Uzhgorod Europe/Zaporozhye",
    nl: "Europe/Amsterdam Europe/Brussels",
    it: "Europe/Rome Europe/San_Marino Europe/Vatican",
    el: "Europe/Athens Asia/Nicosia Asia/Famagusta",
    sv: "Europe/Stockholm"
  };
  var KEY = "sogo_lang";
  var me = document.currentScript;
  var BASE = me && me.src ? me.src.replace(/assets\/i18n\.js.*$/, "") : "/";
  // data-mode="note": an English-only page (terms, privacy, FAQ…). Only the elements marked
  // data-i18n are translated; the page itself keeps lang="en" and left-to-right.
  var NOTE = !!(me && me.getAttribute("data-mode") === "note");
  var dicts = {}, waiting = {}, ready = false, current = "en";

  function norm(tag) {
    var b = String(tag || "").toLowerCase().split(/[-_]/)[0];
    return SUP.indexOf(b) >= 0 ? b : null;
  }
  function fromTimeZone() {
    try {
      var z = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      for (var l in TZ) if ((" " + TZ[l] + " ").indexOf(" " + z + " ") >= 0) return l;
    } catch (e) {}
    return null;
  }
  function stored() { try { return norm(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function pick() {
    var m = /[?&]lang=([A-Za-z-]+)/.exec(location.search);
    var l = m && norm(m[1]);
    if (l) return l;
    l = stored();
    if (l) return l;
    var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || navigator.userLanguage];
    for (var i = 0; i < list.length; i++) { l = norm(list[i]); if (l) return l; }
    return fromTimeZone() || "en";
  }
  function setDocLang(l) {
    if (NOTE) return;
    var h = document.documentElement;
    h.lang = HTML_LANG[l] || l;
    h.dir = RTL[l] ? "rtl" : "ltr";
    if (RTL[l] && !document.getElementById("i18n-font")) {
      var f = document.createElement("link");
      f.id = "i18n-font"; f.rel = "stylesheet";
      f.href = "https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@400;600;700&display=swap";
      document.head.appendChild(f);
    }
  }
  function load(l, cb) {
    if (l === "en" || dicts[l]) return cb();
    (waiting[l] = waiting[l] || []).push(cb);
    if (waiting[l].length > 1) return;
    var s = document.createElement("script");
    s.src = BASE + "assets/i18n/" + l + ".js?v=20261204";
    s.async = true;
    s.onerror = function () { flush(l); };
    document.head.appendChild(s);
  }
  function flush(l) { var q = waiting[l] || []; waiting[l] = []; for (var i = 0; i < q.length; i++) q[i](); }
  function each(sel, fn) { var n = document.querySelectorAll(sel); for (var i = 0; i < n.length; i++) fn(n[i]); }

  function apply(l) {
    var d = l === "en" ? null : dicts[l];
    if (!d) l = "en";
    current = l;
    setDocLang(l);
    each("[data-i18n]", function (el) {
      if (el.__en == null) el.__en = el.innerHTML;
      var v = d && d[el.getAttribute("data-i18n")];
      el.innerHTML = v != null ? v : el.__en;
      if (NOTE) { el.lang = v != null ? (HTML_LANG[l] || l) : "en"; el.dir = v != null && RTL[l] ? "rtl" : "ltr"; }
    });
    each("[data-i18n-attr]", function (el) {
      var parts = el.getAttribute("data-i18n-attr").split(";");
      el.__enAttr = el.__enAttr || {};
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i].split(":"); if (p.length < 2) continue;
        var a = p[0].trim(), k = p[1].trim();
        if (el.__enAttr[a] == null) el.__enAttr[a] = el.getAttribute(a) || "";
        el.setAttribute(a, d && d[k] != null ? d[k].replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ") : el.__enAttr[a]);
      }
    });
    each("[data-i18n-src]", function (el) { el.src = el.getAttribute("data-i18n-src").replace("{lang}", l); });
    each(".i18n-only", function (el) { el.hidden = l === "en"; });
    each("select[data-i18n-switch]", function (el) { el.value = l; });
    document.documentElement.classList.remove("i18n-wait");
  }
  function use(l, remember) {
    l = norm(l) || "en";
    if (remember) { try { localStorage.setItem(KEY, l); } catch (e) {} }
    load(l, function () { if (ready) apply(l); });
  }
  function fillSwitchers() {
    each("select[data-i18n-switch]", function (el) {
      if (el.options.length > 1) return;
      el.innerHTML = "";
      for (var i = 0; i < SUP.length; i++) {
        var o = document.createElement("option");
        o.value = SUP[i]; o.textContent = NAMES[SUP[i]];
        o.lang = HTML_LANG[SUP[i]] || SUP[i];
        el.appendChild(o);
      }
      el.value = current;
      el.addEventListener("change", function () { use(el.value, true); });
    });
  }

  window.SogoI18n = {
    supported: SUP,
    add: function (l, d) { dicts[l] = d; flush(l); },
    use: function (l) { use(l, true); },
    t: function (key, fallback) { var d = dicts[current]; return d && d[key] != null ? d[key] : fallback; },
    lang: function () { return current; },
    refresh: function () { if (ready) apply(current); },
    _pick: pick
  };

  var want = pick();
  current = want;
  setDocLang(want);
  if (want !== "en" && !NOTE) {
    // Hide the English text until the translation is in (max 2.5 s, then English shows).
    document.documentElement.classList.add("i18n-wait");
    var st = document.createElement("style");
    st.textContent = "html.i18n-wait body{visibility:hidden}";
    document.head.appendChild(st);
    setTimeout(function () { document.documentElement.classList.remove("i18n-wait"); }, 2500);
  }
  load(want, function () { if (ready) apply(want); });
  function onReady() {
    ready = true;
    fillSwitchers();
    // Apply now unless the translation file is still on its way (a failed load also lands here → English).
    if (!(waiting[want] && waiting[want].length)) apply(want);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", onReady);
  else onReady();
})();
