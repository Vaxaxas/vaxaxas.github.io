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
  const shareEl = document.getElementById("share");
  const BASE_DIV = 12;

  const COPY = {
    "zh-tw": {
      shareBtn: "複製結果分享",
      copiedBtn: "已複製 ✓",
      manualBtn: "請手動複製",
      sharePrompt: "請手動複製以下估算結果：",
      rec6m: "Google AI Pro 5TB｜6 個月質保 NT$500（不質保 NT$250）",
      rec1y: "Google AI Pro 5TB｜1 年質保 NT$799（不質保 NT$399）",
      recMulti: "Google AI Pro 5TB｜1 年質保 NT$799（建議多組帳號分流）",
      whyLight: (u) =>
        `你的每週用量強度約 ${u} 單位，適合先入手 Google AI Pro 5TB 6 個月方案（質保 NT$500 / 不質保 NT$250，均含 5TB Google One 空間）。質保版按未使用天數比例退款；代充值需提供帳號密碼（建議使用臨時密碼並於開通後立即更改）。`,
      whyMid: (u) =>
        `你的每週用量強度約 ${u} 單位，最推薦直接選「Google AI Pro 5TB 1 年質保版 NT$799」（平均每月約 NT$67，含 365 天按未使用天數比例退款）；若追求最低入手價可選 1 年不質保 NT$399（僅保首次開通）。代充值需提供臨時密碼。`,
      whyHeavy: (u) =>
        `你的每週用量強度約 ${u} 單位（高頻多 Agent／大量雲端專案需求），推薦訂購「Google AI Pro 5TB 1 年質保版 NT$799」並視專案數量搭配 2 組以上帳號分流，兼顧 5TB 獨立空間與全期按未使用天數比例退款保障。`,
      shareTpl: (u, name, url) =>
        `我的 Google AI / Antigravity 每週用量強度是 ${u} 單位，推薦方案：${name}\n免費試算 👉 ${url}`,
    },
    "zh-cn": {
      shareBtn: "复制结果分享",
      copiedBtn: "已复制 ✓",
      manualBtn: "请手动复制",
      sharePrompt: "请手动复制以下估算结果：",
      rec6m: "Google AI Pro 5TB｜6 个月质保 NT$500（不质保 NT$250）",
      rec1y: "Google AI Pro 5TB｜1 年质保 NT$799（不质保 NT$399）",
      recMulti: "Google AI Pro 5TB｜1 年质保 NT$799（建议多账号分流）",
      whyLight: (u) =>
        `你的每周用量强度约 ${u} 单位，适合先入手 Google AI Pro 5TB 6 个月套餐（质保 NT$500 / 不质保 NT$250，均含 5TB Google One 空间）。质保版按未使用天数比例退款；代充值需提供账号密码（建议使用临时密码并在开通后立即修改）。`,
      whyMid: (u) =>
        `你的每周用量强度约 ${u} 单位，最推荐直接选「Google AI Pro 5TB 1 年质保版 NT$799」（约 ¥178 RMB，含 365 天按未使用天数比例退款）；预算优先可选 1 年不质保 NT$399（仅保首次开通）。代充值需提供临时密码。`,
      whyHeavy: (u) =>
        `你的每周用量强度约 ${u} 单位（高频多 Agent／大文件项目需求），推荐订购「Google AI Pro 5TB 1 年质保版 NT$799」并按需搭配 2 个以上账号分流，兼顾 5TB 独立云端空间与全期按未使用天数比例退款保障。`,
      shareTpl: (u, name, url) =>
        `我的 Google AI / Antigravity 每周用量强度是 ${u} 单位，推荐方案：${name}\n免费测算 👉 ${url}`,
    },
    en: {
      shareBtn: "Copy result to share",
      copiedBtn: "Copied ✓",
      manualBtn: "Copy from prompt",
      sharePrompt: "Copy your quota estimate below:",
      rec6m: "Google AI Pro 5TB — 6M Warranty NT$500 (No Warranty NT$250)",
      rec1y: "Google AI Pro 5TB — 1Y Warranty NT$799 (No Warranty NT$399)",
      recMulti: "Google AI Pro 5TB — 1Y Warranty NT$799 (2+ seats recommended)",
      whyLight: (u) =>
        `Estimated weekly intensity: ~${u} units. Start with Google AI Pro 5TB 6-Month plan (Warranty NT$500 ≈ $16 USD / No Warranty NT$250 ≈ $8 USD, includes 5TB Google One). Warranty plans include pro-rata unused-day refunds. Top-up requires a temporary password (change right after activation).`,
      whyMid: (u) =>
        `Estimated weekly intensity: ~${u} units. Best value: Google AI Pro 5TB 1-Year Warranty at NT$799 (~$25 USD, ~NT$67/mo with 365-day pro-rata unused-day refund), or No Warranty at NT$399 (~$12.5 USD, activation only). Temporary password required for top-up.`,
      whyHeavy: (u) =>
        `Estimated weekly intensity: ~${u} units (heavy multi-agent or large-storage workflow). We recommend Google AI Pro 5TB 1-Year Warranty (NT$799 ≈ $25 USD/seat) with 2+ accounts to split workloads, each with 5TB Google One and pro-rata unused-day refund coverage.`,
      shareTpl: (u, name, url) =>
        `My Google AI / Antigravity weekly usage intensity is ${u} units — recommended plan: ${name}\nEstimate yours 👉 ${url}`,
    },
  }[loc] || {};

  let resetTimer;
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

    let planId = "pro-5tb-1y-warranty";
    let title = COPY.rec1y;
    let why = COPY.whyMid(uStr);
    if (rounded <= 1.5) {
      planId = "pro-5tb-6m-warranty";
      title = COPY.rec6m;
      why = COPY.whyLight(uStr);
    } else if (rounded > 5) {
      planId = "pro-5tb-1y-warranty";
      title = COPY.recMulti;
      why = COPY.whyHeavy(uStr);
    }

    recEl.textContent = title;
    whyEl.textContent = why;
    barEl.style.width = Math.min(100, Math.max(2, (raw / 20) * 100)) + "%";
    goEl.href = `/order/?plan=${planId}&lang=${loc}`;
    return { uStr, name: title };
  }

  update();
  form.addEventListener("submit", (e) => e.preventDefault());
  form.addEventListener("input", update);
  form.addEventListener("change", update);
  window.addEventListener("qp:promo", update);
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
