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
      whyLight: (u) =>
        `你的每週用量強度約 ${u} 單位，適合先入手 Google AI Pro 5TB（6 個月質保 NT$500 / 不質保 NT$250，或 1 年質保 NT$799）。⚠️ 代充值需提供帳號密碼（建議使用臨時密碼並於開通後立即更改）；質保版按未使用天數比例退款。`,
      whyMid: (u) =>
        `你的每週用量強度約 ${u} 單位（約 Pro 的 ${u} 倍）。目前 Ultra 5x／20x 暫時停售，推薦改選現貨 Google AI Pro 5TB（1 年質保 NT$799 最划算，按未使用天數比例退款；另提供不質保 NT$399）。⚠️ 代充值需提供帳號密碼。`,
      whyHeavy: (u) =>
        `你的每週用量強度約 ${u} 單位，原本對應 Ultra 5x／20x，但 Ultra 系列目前暫時停售。建議先訂購 Google AI Pro 5TB（1 年質保 NT$799 / 6 個月質保 NT$500，代充值需密碼）或多帳號分流，並加入 Telegram／Discord 等待 Ultra 補貨通知。`,
      shareTpl: (u, name, url) =>
        `我的 Google AI / Antigravity 每週用量強度是 ${u} 單位，目前可選方案：${name}\n免費試算 👉 ${url}`,
    },
    "zh-cn": {
      shareBtn: "复制结果分享",
      copiedBtn: "已复制 ✓",
      manualBtn: "请手动复制",
      sharePrompt: "请手动复制以下估算结果：",
      rec6m: "Google AI Pro 5TB｜6 个月质保 NT$500（不质保 NT$250）",
      rec1y: "Google AI Pro 5TB｜1 年质保 NT$799（不质保 NT$399）",
      whyLight: (u) =>
        `你的每周用量强度约 ${u} 单位，适合先入手 Google AI Pro 5TB（6 个月质保 NT$500 / 不质保 NT$250，或 1 年质保 NT$799）。⚠️ 代充值需提供账号密码（建议使用临时密码并在开通后立即修改）；质保版按未使用天数比例退款。`,
      whyMid: (u) =>
        `你的每周用量强度约 ${u} 单位（约 Pro 的 ${u} 倍）。目前 Ultra 5x／20x 暂时停售，推荐改选现货 Google AI Pro 5TB（1 年质保 NT$799 最划算，按未使用天数比例退款；另提供不质保 NT$399）。⚠️ 代充值需提供账号密码。`,
      whyHeavy: (u) =>
        `你的每周用量强度约 ${u} 单位，原本对应 Ultra 5x／20x，但 Ultra 系列目前暂时停售。建议先订购 Google AI Pro 5TB（1 年质保 NT$799 / 6 个月质保 NT$500，代充值需密码）或多账号分流，并加入 Telegram／Discord 等待 Ultra 补货通知。`,
      shareTpl: (u, name, url) =>
        `我的 Google AI / Antigravity 每周用量强度是 ${u} 单位，目前可选方案：${name}\n免费测算 👉 ${url}`,
    },
    en: {
      shareBtn: "Copy result to share",
      copiedBtn: "Copied ✓",
      manualBtn: "Copy from prompt",
      sharePrompt: "Copy your quota estimate below:",
      rec6m: "Google AI Pro 5TB — 6M Warranty NT$500 (No Warranty NT$250)",
      rec1y: "Google AI Pro 5TB — 1Y Warranty NT$799 (No Warranty NT$399)",
      whyLight: (u) =>
        `Estimated weekly intensity: ~${u} units. Start with Google AI Pro 5TB (6M Warranty NT$500 ≈ $16 USD / No Warranty NT$250 ≈ $8 USD, or 1Y Warranty NT$799 ≈ $25 USD). Note: Top-up requires account password (use a temporary password and change it after activation). Warranty plans include pro-rata unused-day refunds.`,
      whyMid: (u) =>
        `Estimated weekly intensity: ~${u} units (~${u}x Pro). Ultra 5x & 20x are temporarily sold out — choose in-stock Google AI Pro 5TB (1Y Warranty NT$799 ≈ $25 USD with pro-rata unused-day refund, or No Warranty NT$399 ≈ $12.5 USD). Note: Top-up requires account password.`,
      whyHeavy: (u) =>
        `Estimated weekly intensity: ~${u} units (normally Ultra tier, which is temporarily sold out). We recommend in-stock Google AI Pro 5TB (1Y Warranty NT$799 / 6M NT$500 TWD; password required for top-up) or multiple seats, and join Telegram/Discord for Ultra restock alerts.`,
      shareTpl: (u, name, url) =>
        `My Google AI / Antigravity weekly usage intensity is ${u} units — available plan: ${name}\nEstimate yours 👉 ${url}`,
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
      title = COPY.rec1y;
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
