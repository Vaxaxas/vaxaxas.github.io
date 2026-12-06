(() => {
  const bootEl = document.getElementById("qp-boot-cfg");
  if (!bootEl) return;
  let boot;
  try {
    boot = JSON.parse(bootEl.textContent || "{}");
  } catch {
    return;
  }

  const { initialPromo, defaultLocale = "zh-tw", chromeDict, promoUi, isLangAwareSubpage, pagePath } = boot;
  const subs = [];
  let loc = defaultLocale;
  if (isLangAwareSubpage) {
    try {
      const q = (new URLSearchParams(location.search).get("lang") || "").toLowerCase();
      if (q === "zh-tw" || q === "zh-cn" || q === "en") loc = q;
    } catch {}
  }

  const dict = (chromeDict && (chromeDict[loc] || chromeDict[defaultLocale])) || promoUi || {};
  if (isLangAwareSubpage && dict && dict.htmlLang && document.documentElement.lang !== dict.htmlLang) {
    document.documentElement.lang = dict.htmlLang;
  }

  const DEFAULT_PRO = {
    "pro-5tb-1y-warranty": { id: "pro-5tb-1y-warranty", name: "Google AI Pro 5TB（一年質保）", nameZhCn: "Google AI Pro 5TB（一年质保）", nameEn: "Google AI Pro 5TB (1Y · Warranty)", durationMonths: 12, durationDays: 365, warranty: true, requiresPassword: true, availability: "InStock", currency: "TWD", price: 799, approxUsd: 25, approxCny: 178, approxHkd: 195 },
    "pro-5tb-1y-nowarranty": { id: "pro-5tb-1y-nowarranty", name: "Google AI Pro 5TB（一年不質保）", nameZhCn: "Google AI Pro 5TB（一年不质保）", nameEn: "Google AI Pro 5TB (1Y · No Warranty)", durationMonths: 12, durationDays: 365, warranty: false, requiresPassword: true, availability: "InStock", currency: "TWD", price: 399, approxUsd: 12.5, approxCny: 89, approxHkd: 98 },
    "pro-5tb-6m-warranty": { id: "pro-5tb-6m-warranty", name: "Google AI Pro 5TB（六個月質保）", nameZhCn: "Google AI Pro 5TB（六个月质保）", nameEn: "Google AI Pro 5TB (6M · Warranty)", durationMonths: 6, durationDays: 180, warranty: true, requiresPassword: true, availability: "InStock", currency: "TWD", price: 500, approxUsd: 16, approxCny: 112, approxHkd: 122 },
    "pro-5tb-6m-nowarranty": { id: "pro-5tb-6m-nowarranty", name: "Google AI Pro 5TB（六個月不質保）", nameZhCn: "Google AI Pro 5TB（六个月不质保）", nameEn: "Google AI Pro 5TB (6M · No Warranty)", durationMonths: 6, durationDays: 180, warranty: false, requiresPassword: true, availability: "InStock", currency: "TWD", price: 250, approxUsd: 8, approxCny: 56, approxHkd: 62 },
  };

  const PAUSED_LABEL =
    loc === "en" ? "Temporarily Sold Out" : loc === "zh-cn" ? "暂时停售" : "暫時停售";
  const MOBILE_CTA_TEXT =
    loc === "en"
      ? "Order Pro 5TB · NT$250+"
      : loc === "zh-cn"
        ? "订购 Pro 5TB · NT$250 起"
        : "訂購 Pro 5TB · NT$250 起";

  const fmtAmt = (n) => (Number.isInteger(n) ? String(n) : Number(n).toFixed(2));
  const fmtTwd = (n) => "NT$" + fmtAmt(n);
  const fmtUsd = (n) => "$" + fmtAmt(n) + " USD";

  const buildState = (raw) => {
    const src = raw || initialPromo || {};
    const proPlans = src.proPlans || DEFAULT_PRO;
    const proList = Object.values(proPlans);
    const ultraPaused = src.ultraPaused !== false;
    const rawUltra = (src && src.plans) || (initialPromo && initialPromo.plans) || {};
    const plans = {};
    ["ultra-5x", "ultra-20x"].forEach((id) => {
      const u = rawUltra[id] || { id, name: id === "ultra-5x" ? "Ultra 5x" : "Ultra 20x", multiplier: id === "ultra-5x" ? 5 : 20, regularPrice: id === "ultra-5x" ? 99 : 199 };
      plans[id] = {
        ...u,
        currency: "USD",
        price: u.regularPrice,
        onSale: false,
        paused: ultraPaused || Boolean(u.paused),
        availability: ultraPaused || u.paused ? "OutOfStock" : "InStock",
      };
    });
    const labels = src.label || { "zh-tw": "NEW 新上架", "zh-cn": "NEW 新上架", en: "NEW LIVE" };
    return {
      active: true,
      mode: "pro-5tb-live",
      ultraPaused,
      locale: loc,
      currency: "TWD",
      label: labels[loc] || labels["zh-tw"] || "NEW",
      proPlans,
      proList,
      plans,
      planList: Object.values(plans),
      minTwdPrice: Math.min(...proList.map((p) => Number(p.price) || 250)),
      endsAt: null,
      endMs: NaN,
      deadlineText: "",
    };
  };

  let state = buildState(initialPromo);

  // Never hide the announcement bar due to legacy promo-expired script
  document.documentElement.classList.remove("promo-expired");

  const applyChrome = () => {
    if (!isLangAwareSubpage || !chromeDict) return;
    const prefix = loc === "zh-tw" ? "" : "/" + loc;
    document.querySelectorAll("[data-chrome-lang]").forEach((el) => {
      const code = el.getAttribute("data-chrome-lang");
      const active = code === loc;
      el.classList.toggle("active", active);
      if (active) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
      try {
        const u = new URL(location.href);
        if (code === "zh-tw") u.searchParams.delete("lang");
        else if (code) u.searchParams.set("lang", code);
        el.setAttribute("href", u.pathname + u.search + u.hash);
      } catch {
        el.setAttribute("href", code === "zh-tw" ? pagePath : pagePath + "?lang=" + code);
      }
    });
    if (loc === defaultLocale) return;
    const setTxt = (sel, val) => { const n = document.querySelector(sel); if (n && val) n.textContent = val; };
    const setAria = (sel, val) => { const n = document.querySelector(sel); if (n && val) n.setAttribute("aria-label", val); };
    if (dict.a11y) {
      setTxt("[data-chrome-skip]", dict.a11y.skip);
      setAria("[data-chrome-main-nav]", dict.a11y.mainNav);
      setAria("[data-chrome-lang-nav]", dict.a11y.langNav);
      setAria("[data-chrome-menu-btn]", dict.a11y.menu);
      setAria("[data-chrome-fab]", dict.a11y.contact);
      setAria("[data-chrome-footer-nav]", dict.a11y.footerNav);
    }
    const home = document.querySelector("[data-chrome-home]");
    if (home) home.setAttribute("href", prefix + "/");
    document.querySelectorAll("[data-chrome-link]").forEach((a) => {
      const k = a.getAttribute("data-chrome-link");
      if (k === "plans" && dict.nav) { a.setAttribute("href", prefix + "/#plans"); a.textContent = dict.nav.plans; }
      else if (k === "pro5tb") { a.setAttribute("href", prefix + "/google-ai-pro-5tb/"); a.textContent = loc === "en" ? "Pro 5TB" : "Pro 5TB 代充"; }
      else if (k === "ultra" && dict.nav) { a.setAttribute("href", prefix + "/google-ultra-top-up/"); a.textContent = dict.nav.ultra; }
      else if (k === "member") { a.setAttribute("href", prefix + "/google-membership-top-up/"); a.textContent = loc === "en" ? "AI Membership" : loc === "zh-cn" ? "会员充值" : "會員儲值"; }
      else if (k === "vibe" && dict.nav) { a.setAttribute("href", prefix + "/vibe-coding/"); a.textContent = dict.nav.vibe; }
      else if (k === "calc" && dict.nav) { a.setAttribute("href", prefix + "/calculator/"); a.textContent = dict.nav.calc; }
      else if (k === "guides" && dict.nav) { a.setAttribute("href", prefix + "/guides/"); a.textContent = dict.nav.guides; }
      else if (k === "community" && dict.nav) { a.setAttribute("href", prefix + "/community/"); a.textContent = dict.nav.community; }
      else if (k === "support" && dict.nav) { a.setAttribute("href", prefix + "/support/"); a.textContent = dict.nav.support; }
      else if (k === "faq" && dict.nav) { a.setAttribute("href", prefix + "/faq/"); a.textContent = dict.nav.faq; }
      else if (k === "terms" && dict.nav) { a.setAttribute("href", prefix + "/terms/"); a.textContent = dict.nav.terms; }
      else if (k === "order" && dict.nav) { a.setAttribute("href", "/order/?lang=" + loc); a.textContent = dict.nav.order; }
    });
    const promoCta = document.querySelector("[data-chrome-promo-cta]");
    if (promoCta) {
      promoCta.setAttribute("href", "/order/?plan=pro-5tb-1y-warranty&lang=" + loc);
      promoCta.textContent = loc === "en" ? "Order Pro 5TB →" : loc === "zh-cn" ? "立即订购 Pro 5TB →" : "立即訂購 Pro 5TB →";
    }
    const mobCta = document.querySelector("[data-promo-mobile-cta]");
    if (mobCta) {
      mobCta.setAttribute("href", "/order/?plan=pro-5tb-1y-warranty&lang=" + loc);
      mobCta.textContent = MOBILE_CTA_TEXT;
    }
    setTxt("[data-chrome-footer-note]", dict.footerNote);
    setTxt("[data-chrome-legal]", dict.legalName);
  };

  const applyDom = (st) => {
    const bar = document.getElementById("promo-bar");
    if (bar) {
      bar.hidden = false;
      document.documentElement.classList.remove("promo-expired");
      bar.querySelectorAll("[data-promo-countdown]").forEach((el) => { el.hidden = true; });
    }
    if (isLangAwareSubpage) {
      const mob = document.querySelector("[data-promo-mobile-cta]");
      if (mob) mob.textContent = MOBILE_CTA_TEXT;
    }
    if (st.ultraPaused) {
      document.querySelectorAll('[data-inline-price="ultra-5x"], [data-inline-price="ultra-20x"]').forEach((el) => {
        el.classList.remove("inline-sale");
        if (!/停售|Sold Out|一時停止|일시 품절|Paused|Agotado|Esgotado|Pausiert|Suspendu|Tạm ngưng|หยุดจำหน่าย|Dihentikan/i.test(el.textContent || "")) {
          el.textContent = PAUSED_LABEL;
        }
      });
    }
    subs.forEach((fn) => { try { fn(st); } catch {} });
    window.dispatchEvent(new CustomEvent("qp:promo", { detail: st }));
  };

  window.__QP_PROMO__ = {
    getState: () => state,
    getLocale: () => loc,
    formatAmount: fmtAmt,
    formatTwd: fmtTwd,
    formatUsd: fmtUsd,
    subscribe: (fn) => {
      subs.push(fn);
      try { fn(state); } catch {}
    },
    _boot: () => {
      if (isLangAwareSubpage) applyChrome();
      applyDom(state);
      const refresh = () => {
        fetch("/api/promo.json", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (!data || typeof data !== "object") return;
            const next = buildState(data);
            if (JSON.stringify(next) !== JSON.stringify(state)) {
              state = next;
              applyDom(state);
            }
          })
          .catch(() => {});
      };
      if ("requestIdleCallback" in window) {
        window.setTimeout(() => window.requestIdleCallback(refresh, { timeout: 5e3 }), 3500);
      } else {
        window.setTimeout(refresh, 4e3);
      }
    },
  };

  window.__QP_PROMO__._boot();

  // Save non-sensitive UTM attribution for order analytics
  try {
    const sp = new URLSearchParams(location.search);
    const keys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "ref"];
    const attr = {};
    keys.forEach((k) => {
      const v = sp.get(k);
      if (v) {
        const clean = String(v).replace(/[\r\n\t]+/g, " ").trim().slice(0, 64);
        if (clean) attr[k] = clean;
      }
    });
    if (Object.keys(attr).length) {
      localStorage.setItem("qp_attr", JSON.stringify(Object.assign(attr, { t: Date.now() })));
    }
  } catch {}

  const reveals = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    reveals.forEach((el) => el.classList.add("in"));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            io.unobserve(en.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px" }
    );
    reveals.forEach((el) => io.observe(el));
  }

  const mnav = document.querySelector("details.mnav");
  if (mnav) {
    const sum = mnav.querySelector("summary");
    mnav.querySelectorAll(".mnav-panel a").forEach((a) => {
      a.addEventListener("click", () => mnav.removeAttribute("open"));
    });
    document.addEventListener("click", (e) => {
      if (mnav.hasAttribute("open") && e.target instanceof Node && !mnav.contains(e.target)) {
        mnav.removeAttribute("open");
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && mnav.hasAttribute("open")) {
        mnav.removeAttribute("open");
        if (sum) sum.focus();
      }
    });
  }
})();
