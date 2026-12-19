(() => {
  const form = document.getElementById("calc");
  if (!form) return;
  const loc = form.dataset.locale || "zh-tw";
  try {
    const sp = new URLSearchParams(location.search);
    const q = (sp.get("lang") || "").toLowerCase();
    if ((q === "en" || q === "zh-cn") && loc === "zh-tw") {
      sp.delete("lang");
      const rest = sp.toString();
      location.replace(`/${q}/calculator/${rest ? `?${rest}` : ""}`);
    }
  } catch {}

  const daysEl = document.getElementById("days");
  const hoursEl = document.getElementById("hours");
  const agentsEl = document.getElementById("agents");
  const sizeEl = document.getElementById("size");
  const daysOut = document.getElementById("daysOut");
  const hoursOut = document.getElementById("hoursOut");
  const recEl = document.getElementById("rec");
  const whyEl = document.getElementById("why");
  const barEl = document.getElementById("bar");
  const goEl = document.getElementById("go");
  const goAltEl = document.getElementById("go-alt");
  const shareEl = document.getElementById("share");
  const tierRows = {
    "pro-5tb": document.getElementById("row-tier-1"),
    "ultra-5x": document.getElementById("row-tier-5"),
    "ultra-20x": document.getElementById("row-tier-20"),
    "ultra-20x-multi": document.getElementById("row-tier-max"),
  };
  const BASE_DIV = 12;
  const supportPath = loc === "zh-tw" ? "/support/" : `/${loc}/support/`;
  const proOrderPath = `/order/?plan=pro-5tb-1y-warranty&lang=${loc}`;

  const COPY = {
    "zh-tw": {
      shareBtn: "複製結果分享",
      copiedBtn: "已複製 ✓",
      manualBtn: "請手動複製",
      sharePrompt: "請手動複製以下估算結果：",
      recPro: "Google AI Pro 5TB｜現貨 NT$250–NT$799（1 倍基準額度）",
      rec5x: "Google AI Ultra 5x｜5 倍額度（洽客服確認現貨）",
      rec20x: "Google AI Ultra 20x｜20 倍額度（洽客服確認現貨）",
      recMax: "Google AI Ultra 20x｜超高強度（建議洽客服規劃多席位）",
      ctaPro: "立即訂購 Pro 5TB",
      cta5x: "洽客服詢問 Ultra 5x 現貨",
      cta20x: "洽客服詢問 Ultra 20x 現貨",
      ctaMax: "洽客服規劃 Ultra 20x／多席位",
      ctaAltPro: "改訂現貨 Pro 5TB（NT$250 起）",
      whyPro: (u) =>
        `你的每週用量強度約 ${u} 單位，屬輕度使用，現貨 Google AI Pro 5TB（1 倍基準額度＋5TB Google One 空間）即可輕鬆涵蓋：6 個月質保 NT$500 / 不質保 NT$250，或 1 年質保 NT$799 / 不質保 NT$399（質保版按未使用天數比例退款）。若日後常跑多 Agent，也可再往上評估 Ultra 5x。`,
      why5x: (u) =>
        `你的每週用量強度約 ${u} 單位（約為 Pro 基準的 ${u} 倍），Google AI Ultra 5x 的 5 倍額度剛好涵蓋。目前 Ultra 系列採客服詢價確認現貨與最新報價；你可點下方開啟工單詢問 Ultra 5x，或先選購現貨 Google AI Pro 5TB（1 年質保 NT$799 / 6 個月 NT$500）。`,
      why20x: (u) =>
        `你的每週用量強度約 ${u} 單位，已超過 Ultra 5x（5 倍）負荷。Google AI Ultra 20x 提供 20 倍額度（5x 的 4 倍），適合全職 Vibe Coding 與多 Agent 併發開發。點擊下方可立即開工單確認 Ultra 20x 現貨與報價，或以多組現貨 Pro 5TB 分流。`,
      whyMax: (u) =>
        `你的每週用量強度約 ${u} 單位，已超過單一 Ultra 20x（20 倍額度）基準負荷。建議優先採用 Google AI Ultra 20x，並透過下方線上工單由客服協助規劃多席位或搭配多組 Pro 5TB 分流配置。`,
      inquiryTpl: (u, planName) =>
        `你好，我在網站用量估算器測出每週強度約 ${u} 單位（建議方案：${planName}），想詢問目前 Ultra 方案是否有現貨與最新報價，謝謝！`,
      shareTpl: (u, name, url) =>
        `我的 Google AI / Antigravity 每週用量強度是 ${u} 單位，建議方案：${name}\n免費試算 👉 ${url}`,
    },
    "zh-cn": {
      shareBtn: "复制结果分享",
      copiedBtn: "已复制 ✓",
      manualBtn: "请手动复制",
      sharePrompt: "请手动复制以下测算结果：",
      recPro: "Google AI Pro 5TB｜现货 NT$250–NT$799（1 倍基准额度）",
      rec5x: "Google AI Ultra 5x｜5 倍额度（联系客服确认现货）",
      rec20x: "Google AI Ultra 20x｜20 倍额度（联系客服确认现货）",
      recMax: "Google AI Ultra 20x｜超高强度（建议联系客服规划多席位）",
      ctaPro: "立即订购 Pro 5TB",
      cta5x: "联系客服咨询 Ultra 5x 现货",
      cta20x: "联系客服咨询 Ultra 20x 现货",
      ctaMax: "联系客服规划 Ultra 20x／多席位",
      ctaAltPro: "改订现货 Pro 5TB（NT$250 起）",
      whyPro: (u) =>
        `你的每周用量强度约 ${u} 单位，属轻度使用，现货 Google AI Pro 5TB（1 倍基准额度＋5TB Google One 空间）即可轻松覆盖：6 个月质保 NT$500 / 不质保 NT$250，或 1 年质保 NT$799 / 不质保 NT$399（质保版按未使用天数比例退款）。若后续常跑多 Agent，可再评估 Ultra 5x。`,
      why5x: (u) =>
        `你的每周用量强度约 ${u} 单位（约为 Pro 基准的 ${u} 倍），Google AI Ultra 5x 的 5 倍额度刚好覆盖。目前 Ultra 系列由客服确认现货与最新报价；可点击下方发起工单咨询 Ultra 5x，或先选购现货 Google AI Pro 5TB（1 年质保 NT$799 / 6 个月 NT$500）。`,
      why20x: (u) =>
        `你的每周用量强度约 ${u} 单位，已超过 Ultra 5x（5 倍）负荷。Google AI Ultra 20x 提供 20 倍额度（5x 的 4 倍），适合全职 Vibe Coding 与多 Agent 并行开发。点击下方可立即开工单确认 Ultra 20x 现货与报价，或用多组现货 Pro 5TB 分流。`,
      whyMax: (u) =>
        `你的每周用量强度约 ${u} 单位，已超过单个 Ultra 20x（20 倍额度）基准负荷。建议优先选择 Google AI Ultra 20x，并通过下方在线工单由客服协助规划多席位或搭配多组 Pro 5TB 分流方案。`,
      inquiryTpl: (u, planName) =>
        `你好，我在网站用量估算器测出每周强度约 ${u} 单位（推荐方案：${planName}），想咨询目前 Ultra 套餐是否有现货与最新报价，谢谢！`,
      shareTpl: (u, name, url) =>
        `我的 Google AI / Antigravity 每周用量强度是 ${u} 单位，推荐方案：${name}\n免费测算 👉 ${url}`,
    },
    en: {
      shareBtn: "Copy result to share",
      copiedBtn: "Copied ✓",
      manualBtn: "Copy from prompt",
      sharePrompt: "Copy your quota estimate below:",
      recPro: "Google AI Pro 5TB — In Stock NT$250–NT$799 TWD (1x Baseline)",
      rec5x: "Google AI Ultra 5x — 5x Quota (Check Availability via Support)",
      rec20x: "Google AI Ultra 20x — 20x Quota (Check Stock via Support)",
      recMax: "Google AI Ultra 20x — Heavy Multi-Seat (Plan via Support)",
      ctaPro: "Order Pro 5TB Now",
      cta5x: "Ask Support for Ultra 5x",
      cta20x: "Ask Support for Ultra 20x",
      ctaMax: "Plan Ultra 20x / Multi-Seat",
      ctaAltPro: "Order In-Stock Pro 5TB (from NT$250)",
      whyPro: (u) =>
        `Estimated weekly intensity: ~${u} units (light workload). In-stock Google AI Pro 5TB (1x baseline + 5TB Google One) fits comfortably: 6M Warranty NT$500 / No-Warranty NT$250, or 1Y Warranty NT$799 / No-Warranty NT$399 (warranty plans include pro-rata unused-day refunds). Upgrade to Ultra 5x later if you scale up parallel agents.`,
      why5x: (u) =>
        `Estimated weekly intensity: ~${u} units (~${u}x Pro baseline), fitting comfortably within Google AI Ultra 5x (5x quota). Ultra plans are currently fulfilled on inquiry — click below to check Ultra 5x availability & quote with support, or start right away with in-stock Google AI Pro 5TB (1Y Warranty NT$799 / 6M NT$500 TWD).`,
      why20x: (u) =>
        `Estimated weekly intensity: ~${u} units, exceeding Ultra 5x (5x) capacity. Google AI Ultra 20x delivers 20x baseline quota (4x Ultra 5x) for daily Vibe Coding and multi-agent parallelism. Click below to confirm Ultra 20x stock & latest quote with support, or split workloads across multiple in-stock Pro 5TB seats.`,
      whyMax: (u) =>
        `Estimated weekly intensity: ~${u} units, exceeding a single Ultra 20x (20x baseline) seat. Start with Google AI Ultra 20x and message our support team below to plan multi-seat Ultra or multi-account Pro 5TB capacity.`,
      inquiryTpl: (u, planName) =>
        `Hi! My QuotaPulse calculator estimate is ~${u} units/week (${planName}). Could you share current Ultra availability and pricing? Thanks!`,
      shareTpl: (u, name, url) =>
        `My Google AI / Antigravity weekly usage intensity is ${u} units — recommended plan: ${name}\nEstimate yours 👉 ${url}`,
    },
  }[loc] || {};

  let resetTimer;
  let lastAutoInquiry = "";
  let lastState = { tier: "ultra-5x", uStr: "1.6", name: COPY.rec5x || "" };

  function update() {
    const d = Number(daysEl.value);
    const h = Number(hoursEl.value);
    const a = Number(agentsEl.value);
    const sz = Number(sizeEl.value);
    daysOut.value = String(d);
    hoursOut.value = String(h);
    const raw = (d * h * a * sz) / BASE_DIV;
    const rounded = Math.round(raw * 10) / 10;
    const uStr = rounded.toFixed(1);

    let tier = "ultra-5x";
    let title = COPY.rec5x;
    let why = COPY.why5x(uStr);
    let ctaText = COPY.cta5x;
    let ctaHref = supportPath;
    let showAlt = true;

    if (rounded <= 1.0) {
      tier = "pro-5tb";
      title = COPY.recPro;
      why = COPY.whyPro(uStr);
      ctaText = COPY.ctaPro;
      ctaHref = proOrderPath;
      showAlt = false;
    } else if (rounded <= 5.0) {
      tier = "ultra-5x";
      title = COPY.rec5x;
      why = COPY.why5x(uStr);
      ctaText = COPY.cta5x;
      ctaHref = supportPath;
      showAlt = true;
    } else if (rounded <= 20.0) {
      tier = "ultra-20x";
      title = COPY.rec20x;
      why = COPY.why20x(uStr);
      ctaText = COPY.cta20x;
      ctaHref = supportPath;
      showAlt = true;
    } else {
      tier = "ultra-20x-multi";
      title = COPY.recMax;
      why = COPY.whyMax(uStr);
      ctaText = COPY.ctaMax;
      ctaHref = supportPath;
      showAlt = true;
    }

    recEl.textContent = title;
    whyEl.textContent = why;
    barEl.style.width = Math.min(100, Math.max(2, (raw / 20) * 100)) + "%";
    goEl.href = ctaHref;
    goEl.textContent = ctaText;
    goEl.dataset.calcTier = tier;

    if (goAltEl) {
      goAltEl.hidden = !showAlt;
      goAltEl.href = proOrderPath;
      goAltEl.textContent = COPY.ctaAltPro;
    }

    Object.entries(tierRows).forEach(([k, row]) => {
      if (row) row.classList.toggle("hl", k === tier);
    });

    lastState = { tier, uStr, name: title };
    return lastState;
  }

  update();
  form.addEventListener("submit", (e) => e.preventDefault());
  form.addEventListener("input", update);
  form.addEventListener("change", update);
  window.addEventListener("qp:promo", update);

  goEl.addEventListener("click", (e) => {
    if (lastState.tier === "pro-5tb") return;
    if (window.__QP_SUPPORT__ && typeof window.__QP_SUPPORT__.openDrawer === "function") {
      e.preventDefault();
      const catEl = document.getElementById("qp-w-cat");
      const msgEl = document.getElementById("qp-w-msg");
      if (catEl) catEl.value = "presale";
      if (msgEl && (!msgEl.value.trim() || msgEl.value === lastAutoInquiry)) {
        lastAutoInquiry = COPY.inquiryTpl(lastState.uStr, lastState.name);
        msgEl.value = lastAutoInquiry;
      }
      window.__QP_SUPPORT__.openDrawer("new");
    }
  });

  document.querySelectorAll("[data-calc-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.d) daysEl.value = btn.dataset.d;
      if (btn.dataset.h) hoursEl.value = btn.dataset.h;
      if (btn.dataset.a) agentsEl.value = btn.dataset.a;
      if (btn.dataset.s) sizeEl.value = btn.dataset.s;
      update();
    });
  });

  if (shareEl) {
    shareEl.addEventListener("click", async () => {
      const cur = update();
      const p = loc === "zh-tw" ? "/calculator/" : `/${loc}/calculator/`;
      const txt = COPY.shareTpl(cur.uStr, cur.name, `${location.origin}${p}`);
      let ok = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(txt);
          ok = true;
        }
      } catch {}
      if (!ok) {
        try { window.prompt(COPY.sharePrompt, txt); } catch {}
      }
      shareEl.textContent = ok ? COPY.copiedBtn : COPY.manualBtn;
      if (resetTimer) clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        shareEl.textContent = COPY.shareBtn;
        resetTimer = undefined;
      }, 2e3);
    });
  }
})();
