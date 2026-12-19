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

  const accountEl = document.getElementById("accountType");
  const modelEl = document.getElementById("modelNeed");
  const daysEl = document.getElementById("days");
  const hoursEl = document.getElementById("hours");
  const agentsEl = document.getElementById("agents");
  const sizeEl = document.getElementById("size");
  const daysOut = document.getElementById("daysOut");
  const hoursOut = document.getElementById("hoursOut");
  const recEl = document.getElementById("rec");
  const badgeEl = document.getElementById("rec-badge");
  const unitsEl = document.getElementById("rec-units");
  const whyEl = document.getElementById("why");
  const barEl = document.getElementById("bar");
  const goEl = document.getElementById("go");
  const goAltEl = document.getElementById("go-alt");
  const shareEl = document.getElementById("share");

  const ROW_IDS = [
    "free",
    "ai-plus",
    "pro-5tb",
    "ultra-5x",
    "ultra-20x",
    "team-standard",
    "team-premium",
    "payg-api",
    "enterprise",
  ];
  const tierRows = Object.fromEntries(ROW_IDS.map((k) => [k, document.getElementById(`row-tier-${k}`)]));

  const BASE_DIV = 12;
  const supportPath = loc === "zh-tw" ? "/support/" : `/${loc}/support/`;
  const proOrderPath = `/order/?plan=pro-5tb-1y-warranty&lang=${loc}`;

  const OFFICIAL_LINKS = {
    googleAiPlans: "https://one.google.com/about/google-ai-plans/",
    antigravityTeams: "https://antigravity.google/docs/teams",
    antigravityEnterprise: "https://antigravity.google/docs/enterprise",
    antigravityApi: "https://antigravity.google/docs/gemini-api",
  };

  const COPY = {
    "zh-tw": {
      shareBtn: "複製結果分享",
      copiedBtn: "已複製 ✓",
      manualBtn: "請手動複製",
      sharePrompt: "請手動複製以下估算結果：",
      unitsLabel: (u) => `每週強度約 ${u} 單位`,
      badges: {
        free: "官方免費方案（免購買）",
        official: "Google 官方方案（本站未販售）",
        inStock: "QuotaPulse 現貨代充",
        inquire: "洽客服確認現貨／亦可官方訂閱",
      },
      ctaAltPro: "查看本站現貨 Pro 5TB（NT$250 起）",
      ctaAltProShort: "改訂現貨 Pro 5TB（NT$250 起）",
      plans: {
        free: {
          title: "Google AI Free｜官方免費版（$0 / 月・15 GB）",
          cta: "前往 Google AI 官方方案頁",
          href: OFFICIAL_LINKS.googleAiPlans,
          external: true,
          badge: "free",
          row: "free",
          showAlt: true,
          why: (u) =>
            `你的每週用量強度約 ${u} 單位且只需基礎模型（Gemini Hydrogen / Helium 與無限 Tab 補全），Google 官方免費版（$0 / 月、每週刷新額度）即可應付。若日後需要 Gemini Neon / Carbon、Claude 模型或 5TB 空間，再考慮升級 Google AI Pro 5TB。`,
        },
        "ai-plus": {
          title: "Google AI Plus｜官方 $4.99 USD / 月（約 NT$165・400 GB）",
          cta: "前往 Google One 官方訂閱",
          href: OFFICIAL_LINKS.googleAiPlans,
          external: true,
          badge: "official",
          row: "ai-plus",
          showAlt: true,
          why: (u) =>
            `你的每週用量強度約 ${u} 單位且僅需基礎模型，Google AI Plus（官方 $4.99 / NT$165 月費，含 400 GB 與 Gemini 2 倍額度）可滿足輕度需求。提醒：AI Plus 在 Antigravity 仍屬每週刷新與基礎模型；若想一次解鎖 5TB 空間與 Neon / Carbon / Claude 前沿模型，本站現貨 Pro 5TB 一年質保 NT$799（平均約 NT$67/月）反而比官方 Plus 更划算。`,
        },
        "pro-5tb": {
          title: "Google AI Pro 5TB｜官方 $19.99/月・本站現貨 NT$250–NT$799",
          cta: "立即訂購現貨 Pro 5TB",
          href: proOrderPath,
          external: false,
          badge: "inStock",
          row: "pro-5tb",
          showAlt: false,
          why: (u, needFrontier) =>
            `你的每週用量強度約 ${u} 單位${needFrontier ? "，且需要前沿模型（Gemini Neon / Carbon、Claude Sonnet/Opus 與 Orchestrator）" : ""}。Google AI Pro（1x 基準、每 5 小時滾動刷新＋5TB 空間）是門檻最低且性價比最高的選擇：官方月費 $19.99（約 NT$650/月），本站現貨代充提供 1 年質保 NT$799 / 不質保 NT$399、6 個月質保 NT$500 / 不質保 NT$250（質保按未用天數比例退款）。`,
        },
        "ultra-5x": {
          title: "Google AI Ultra 5x｜5 倍額度（官方 $99.99 / 約 NT$3,300 月・20 TB）",
          cta: "洽客服詢問 Ultra 5x 現貨",
          href: supportPath,
          external: false,
          drawer: true,
          badge: "inquire",
          row: "ultra-5x",
          showAlt: true,
          why: (u) =>
            `你的每週用量強度約 ${u} 單位（約 Pro 的 ${u} 倍），Google AI Ultra 5x（官方 $99.99 / 約 NT$3,300 月、含 20 TB 與 YouTube Premium）提供 5 倍額度與每 5 小時高配額刷新，剛好涵蓋中重度多 Agent 開發。可點下方洽客服確認現貨／補貨進度，或先入手現貨 Pro 5TB（NT$799/年）搭配 AI Credits／多帳號分流。`,
        },
        "ultra-20x": {
          title: "Google AI Ultra 20x｜20 倍額度（官方 $199.99 / 約 NT$6,500 月・30 TB）",
          cta: "洽客服詢問 Ultra 20x 現貨",
          href: supportPath,
          external: false,
          drawer: true,
          badge: "inquire",
          row: "ultra-20x",
          showAlt: true,
          why: (u) =>
            `你的每週用量強度約 ${u} 單位，已超過 Ultra 5x（5 倍）負荷。Google AI Ultra 20x（官方 $199.99 / 約 NT$6,500 月、含 30 TB 與 YouTube Premium 家庭方案）提供 20 倍額度（5x 的 4 倍），是個人全職多 Agent 併發最高檔方案。點擊下方可開工單詢問 Ultra 20x 限量現貨與最新報價。`,
        },
        "ultra-20x-multi": {
          title: "Google AI Ultra 20x ＋ AI Credits 超額／多席位配置（> 20x）",
          cta: "洽客服規劃 Ultra 20x／多席位",
          href: supportPath,
          external: false,
          drawer: true,
          badge: "inquire",
          row: "ultra-20x",
          showAlt: true,
          why: (u) =>
            `你的每週用量強度約 ${u} 單位，已突破單一 Google AI Ultra 20x（20 倍額度）基準上限。建議以 Ultra 20x 為主並於設定開啟 Google One AI Credits 超額加購，或搭配 Gemini API（按 Token 計費）／多組帳號分流；可透過下方線上工單由客服協助評估配置。`,
        },
        "payg-api": {
          title: "Gemini API（AI Studio / Vertex AI）或 Workspace PAYG（$0 席位費・按量計費）",
          cta: "查看官方 Gemini API / PAYG 說明",
          href: OFFICIAL_LINKS.antigravityApi,
          external: true,
          badge: "official",
          row: "payg-api",
          showAlt: true,
          why: (u) =>
            `你的估算強度約 ${u} 單位，且需求偏向尖峰暴衝、不定期專案或 CI/CD／SDK 自動化。建議使用官方按量計費（$0 固定月費、純依 Token 或預付 AI Credits 扣款，支援 Google AI Studio API Key、Google Cloud Vertex AI 或 Workspace PAYG），避免空轉浪費固定月費。`,
        },
        "team-standard": {
          title: "Gemini Team Standard｜官方 $20–$25 / 席 / 月（1–200 席・資料不訓練）",
          cta: "查看官方 Gemini Team 方案",
          href: OFFICIAL_LINKS.antigravityTeams,
          external: true,
          badge: "official",
          row: "team-standard",
          showAlt: true,
          why: (u) =>
            `每人每週強度約 ${u} 單位，適合 Google 官方 Gemini Team Standard（年繳 $20／月繳 $25 每席，無需 GCP、有無 Workspace 皆可訂閱）。每人享有約 1x Pro 獨立額度且預設不將公司資料用於模型訓練；如需使用 Claude 或超額用量，由管理員於 Gemini Admin Console 啟用預付 AI Credits 即可。`,
        },
        "team-premium": {
          title: "Gemini Team Premium｜官方 $100–$125 / 席 / 月（5x 額度・1–200 席）",
          cta: "查看官方 Gemini Team 方案",
          href: OFFICIAL_LINKS.antigravityTeams,
          external: true,
          badge: "official",
          row: "team-premium",
          showAlt: true,
          why: (u) =>
            `每人每週強度約 ${u} 單位，高於一般團隊基準，建議採用 Google 官方 Gemini Team Premium（年繳 $100／月繳 $125 每席），提供 Team Standard 的 5 倍獨立額度且可與 Standard 席位混搭（上限 200 席），企業資料預設不用於訓練；若單人超過 5x 強度可疊加預付 AI Credits。`,
        },
        enterprise: {
          title: "Gemini Enterprise（Standard $30 / Plus $50 / 席 / 月・7 天共享額度池）",
          cta: "查看官方 Gemini Enterprise 文件",
          href: OFFICIAL_LINKS.antigravityEnterprise,
          external: true,
          badge: "official",
          row: "enterprise",
          showAlt: false,
          why: (u) =>
            `你的組織具備大型團隊或合規需求（單人強度約 ${u} 單位），應評估 Google Cloud 官方 Gemini Enterprise（Standard 約 $30／Plus 約 $50 每席月費，或 PAYG 企業版，無席位上限）：支援跨席位 7 天滾動共享額度池、資料駐留（DRZ）、VPC-SC、稽核日誌（Audit Logs）、CMEK 與 HIPAA 合規。`,
        },
      },
      inquiryTpl: (u, planName) =>
        `你好，我在網站用量估算器測出每週強度約 ${u} 單位（建議方案：${planName}），想詢問目前 Ultra 方案是否有現貨與最新報價，謝謝！`,
      shareTpl: (u, name, url) =>
        `我的 Google AI / Antigravity 每週用量強度是 ${u} 單位，全方案比對推薦：${name}\n免費試算 👉 ${url}`,
    },
    "zh-cn": {
      shareBtn: "复制结果分享",
      copiedBtn: "已复制 ✓",
      manualBtn: "请手动复制",
      sharePrompt: "请手动复制以下测算结果：",
      unitsLabel: (u) => `每周强度约 ${u} 单位`,
      badges: {
        free: "官方免费方案（免购买）",
        official: "Google 官方方案（本站未售）",
        inStock: "QuotaPulse 现货代充",
        inquire: "联系客服确认现货／也可官方订阅",
      },
      ctaAltPro: "查看本站现货 Pro 5TB（NT$250 起）",
      ctaAltProShort: "改订现货 Pro 5TB（NT$250 起）",
      plans: {
        free: {
          title: "Google AI Free｜官方免费版（$0 / 月・15 GB）",
          cta: "前往 Google AI 官方方案页",
          href: OFFICIAL_LINKS.googleAiPlans,
          external: true,
          badge: "free",
          row: "free",
          showAlt: true,
          why: (u) =>
            `你的每周用量强度约 ${u} 单位且只需基础模型（Gemini Hydrogen / Helium 与无限 Tab 补全），Google 官方免费版（$0 / 月、每周刷新额度）即可满足。若日后需要 Gemini Neon / Carbon、Claude 模型或 5TB 空间，再升级 Google AI Pro 5TB。`,
        },
        "ai-plus": {
          title: "Google AI Plus｜官方 $4.99 USD / 月（约 NT$165・400 GB）",
          cta: "前往 Google One 官方订阅",
          href: OFFICIAL_LINKS.googleAiPlans,
          external: true,
          badge: "official",
          row: "ai-plus",
          showAlt: true,
          why: (u) =>
            `你的每周用量强度约 ${u} 单位且仅需基础模型，Google AI Plus（官方 $4.99 / 约 NT$165 月费，含 400 GB 与 Gemini 2 倍额度）可满足轻度使用。提醒：AI Plus 在 Antigravity 仍为每周刷新与基础模型；若想一步解锁 5TB 空间与 Neon / Carbon / Claude 前沿模型，本站现货 Pro 5TB 一年质保 NT$799（月均约 NT$67）性价比更高。`,
        },
        "pro-5tb": {
          title: "Google AI Pro 5TB｜官方 $19.99/月・本站现货 NT$250–NT$799",
          cta: "立即订购现货 Pro 5TB",
          href: proOrderPath,
          external: false,
          badge: "inStock",
          row: "pro-5tb",
          showAlt: false,
          why: (u, needFrontier) =>
            `你的每周用量强度约 ${u} 单位${needFrontier ? "，且需要前沿模型（Gemini Neon / Carbon、Claude Sonnet/Opus 与 Orchestrator）" : ""}。Google AI Pro（1x 基准、每 5 小时滚动刷新＋5TB 空间）是门槛最低且最划算的选择：官方月费 $19.99（约 NT$650/月），本站现货代充提供 1 年质保 NT$799 / 不质保 NT$399、6 个月质保 NT$500 / 不质保 NT$250（质保按未用天数比例退款）。`,
        },
        "ultra-5x": {
          title: "Google AI Ultra 5x｜5 倍额度（官方 $99.99 / 约 NT$3,300 月・20 TB）",
          cta: "联系客服咨询 Ultra 5x 现货",
          href: supportPath,
          external: false,
          drawer: true,
          badge: "inquire",
          row: "ultra-5x",
          showAlt: true,
          why: (u) =>
            `你的每周用量强度约 ${u} 单位（约 Pro 的 ${u} 倍），Google AI Ultra 5x（官方 $99.99 / 约 NT$3,300 月、含 20 TB 与 YouTube Premium）提供 5 倍额度与每 5 小时高配额刷新，刚好覆盖中重度多 Agent 开发。可点击下方联系客服确认现货／补货进度，或先选现货 Pro 5TB（NT$799/年）搭配 AI Credits／多账号分流。`,
        },
        "ultra-20x": {
          title: "Google AI Ultra 20x｜20 倍额度（官方 $199.99 / 约 NT$6,500 月・30 TB）",
          cta: "联系客服咨询 Ultra 20x 现货",
          href: supportPath,
          external: false,
          drawer: true,
          badge: "inquire",
          row: "ultra-20x",
          showAlt: true,
          why: (u) =>
            `你的每周用量强度约 ${u} 单位，已超过 Ultra 5x（5 倍）负荷。Google AI Ultra 20x（官方 $199.99 / 约 NT$6,500 月、含 30 TB 与 YouTube Premium 家庭方案）提供 20 倍额度（5x 的 4 倍），是个人全职多 Agent 并行最高档方案。点击下方可立即开工单咨询 Ultra 20x 限量现货与最新报价。`,
        },
        "ultra-20x-multi": {
          title: "Google AI Ultra 20x ＋ AI Credits 超额／多席位配置（> 20x）",
          cta: "联系客服规划 Ultra 20x／多席位",
          href: supportPath,
          external: false,
          drawer: true,
          badge: "inquire",
          row: "ultra-20x",
          showAlt: true,
          why: (u) =>
            `你的每周用量强度约 ${u} 单位，已突破单个 Google AI Ultra 20x（20 倍额度）基准上限。建议以 Ultra 20x 为主并在设置中开启 Google One AI Credits 超额加购，或搭配 Gemini API（按 Token 计费）／多账号分流；可通过下方在线工单由客服协助评估。`,
        },
        "payg-api": {
          title: "Gemini API（AI Studio / Vertex AI）或 Workspace PAYG（$0 席位费・按量计费）",
          cta: "查看官方 Gemini API / PAYG 说明",
          href: OFFICIAL_LINKS.antigravityApi,
          external: true,
          badge: "official",
          row: "payg-api",
          showAlt: true,
          why: (u) =>
            `你的测算强度约 ${u} 单位，且需求偏向突发峰值、间歇性项目或 CI/CD／SDK 自动化。建议使用官方按量计费（$0 固定月费、纯按 Token 或预付 AI Credits 扣款，支持 Google AI Studio API Key、Google Cloud Vertex AI 或 Workspace PAYG），避免闲置浪费月费。`,
        },
        "team-standard": {
          title: "Gemini Team Standard｜官方 $20–$25 / 席 / 月（1–200 席・数据不训练）",
          cta: "查看官方 Gemini Team 方案",
          href: OFFICIAL_LINKS.antigravityTeams,
          external: true,
          badge: "official",
          row: "team-standard",
          showAlt: true,
          why: (u) =>
            `每人每周强度约 ${u} 单位，适合 Google 官方 Gemini Team Standard（年付 $20／月付 $25 每席，无需 GCP、有无 Workspace 均可订阅）。每人享有约 1x Pro 独立额度且默认不将公司数据用于训练；如需使用 Claude 或超额用量，由管理员在 Gemini Admin Console 开启预付 AI Credits 即可。`,
        },
        "team-premium": {
          title: "Gemini Team Premium｜官方 $100–$125 / 席 / 月（5x 额度・1–200 席）",
          cta: "查看官方 Gemini Team 方案",
          href: OFFICIAL_LINKS.antigravityTeams,
          external: true,
          badge: "official",
          row: "team-premium",
          showAlt: true,
          why: (u) =>
            `每人每周强度约 ${u} 单位，高于一般团队基准，建议选用 Google 官方 Gemini Team Premium（年付 $100／月付 $125 每席），提供 Team Standard 的 5 倍独立额度且可与 Standard 混搭（上限 200 席），公司数据默认不用于训练；单人超 5x 强度可叠加预付 AI Credits。`,
        },
        enterprise: {
          title: "Gemini Enterprise（Standard $30 / Plus $50 / 席 / 月・7 天共享额度池）",
          cta: "查看官方 Gemini Enterprise 文档",
          href: OFFICIAL_LINKS.antigravityEnterprise,
          external: true,
          badge: "official",
          row: "enterprise",
          showAlt: false,
          why: (u) =>
            `你的组织具备大型团队或合规需求（单人强度约 ${u} 单位），建议评估 Google Cloud 官方 Gemini Enterprise（Standard 约 $30／Plus 约 $50 每席月费，或 PAYG 企业版，无席位上限）：支持跨席位 7 天滚动共享额度池、数据驻留（DRZ）、VPC-SC、审计日志（Audit Logs）、CMEK 与 HIPAA 合规。`,
        },
      },
      inquiryTpl: (u, planName) =>
        `你好，我在网站用量估算器测出每周强度约 ${u} 单位（推荐方案：${planName}），想咨询目前 Ultra 套餐是否有现货与最新报价，谢谢！`,
      shareTpl: (u, name, url) =>
        `我的 Google AI / Antigravity 每周用量强度是 ${u} 单位，全方案对比推荐：${name}\n免费测算 👉 ${url}`,
    },
    en: {
      shareBtn: "Copy result to share",
      copiedBtn: "Copied ✓",
      manualBtn: "Copy from prompt",
      sharePrompt: "Copy your quota estimate below:",
      unitsLabel: (u) => `~${u} units / week`,
      badges: {
        free: "Official Free Tier ($0)",
        official: "Official Google Plan (Not Sold Here)",
        inStock: "In Stock at QuotaPulse",
        inquire: "Inquire via Support or Subscribe Direct",
      },
      ctaAltPro: "View In-Stock Pro 5TB (from NT$250)",
      ctaAltProShort: "Order In-Stock Pro 5TB (from NT$250)",
      plans: {
        free: {
          title: "Google AI Free — $0 / mo (15 GB · Weekly Reset)",
          cta: "View Official Google AI Plans",
          href: OFFICIAL_LINKS.googleAiPlans,
          external: true,
          badge: "free",
          row: "free",
          showAlt: true,
          why: (u) =>
            `Estimated weekly intensity: ~${u} units using baseline models (Gemini Hydrogen / Helium + unlimited Tab completions). Google's official Free tier ($0/mo, weekly quota reset) is enough to start. Upgrade to Google AI Pro 5TB whenever you need Gemini Neon / Carbon, Claude models, 5-hour refills, or 5TB storage.`,
        },
        "ai-plus": {
          title: "Google AI Plus — Official $4.99 / mo (400 GB)",
          cta: "View Official Google AI Plus",
          href: OFFICIAL_LINKS.googleAiPlans,
          external: true,
          badge: "official",
          row: "ai-plus",
          showAlt: true,
          why: (u) =>
            `Estimated weekly intensity: ~${u} units on baseline models. Official Google AI Plus ($4.99/mo, 400 GB, 2x Gemini App limits) fits casual usage, though Antigravity stays on weekly resets and Hydrogen/Helium models. Tip: QuotaPulse's in-stock Google AI Pro 5TB 1Y Warranty (NT$799 ≈ $25/yr, ~$2.1/mo) costs less than official Plus while unlocking 5TB + frontier models.`,
        },
        "pro-5tb": {
          title: "Google AI Pro 5TB — Official $19.99/mo · QuotaPulse NT$250–NT$799 TWD",
          cta: "Order In-Stock Pro 5TB Now",
          href: proOrderPath,
          external: false,
          badge: "inStock",
          row: "pro-5tb",
          showAlt: false,
          why: (u, needFrontier) =>
            `Estimated weekly intensity: ~${u} units${needFrontier ? " with frontier model requirements (Gemini Neon / Carbon, Claude Sonnet/Opus, Orchestrator)" : ""}. Paid Google AI Pro (1x baseline, 5-hour rolling refills + 5TB storage + AI Credit overages) is the best entry point: $19.99/mo official, or NT$799/yr Warranty (~$25 USD, pro-rata unused-day refund) / NT$500 6M Warranty in stock at QuotaPulse.`,
        },
        "ultra-5x": {
          title: "Google AI Ultra 5x — 5x Quota (Official $99.99 / mo · 20 TB)",
          cta: "Ask Support for Ultra 5x",
          href: supportPath,
          external: false,
          drawer: true,
          badge: "inquire",
          row: "ultra-5x",
          showAlt: true,
          why: (u) =>
            `Estimated weekly intensity: ~${u} units (~${u}x Pro baseline). Google AI Ultra 5x (official $99.99/mo, 20 TB + YouTube Premium) provides 5x Pro quota with 5-hour rolling refills for steady multi-agent workflows. Message support below to check Ultra 5x availability, subscribe direct via Google One, or start with in-stock Pro 5TB + AI Credits.`,
        },
        "ultra-20x": {
          title: "Google AI Ultra 20x — 20x Quota (Official $199.99 / mo · 30 TB)",
          cta: "Ask Support for Ultra 20x",
          href: supportPath,
          external: false,
          drawer: true,
          badge: "inquire",
          row: "ultra-20x",
          showAlt: true,
          why: (u) =>
            `Estimated weekly intensity: ~${u} units, exceeding Ultra 5x (5x) capacity. Google AI Ultra 20x (official $199.99/mo, 30 TB + YouTube Premium Family) delivers 20x Pro quota (4x Ultra 5x) for full-time parallel multi-agent development. Click below to check limited Ultra 20x stock & latest quote with support.`,
        },
        "ultra-20x-multi": {
          title: "Google AI Ultra 20x + AI Credit Overages / Multi-Seat (> 20x)",
          cta: "Plan Ultra 20x / Multi-Seat via Support",
          href: supportPath,
          external: false,
          drawer: true,
          badge: "inquire",
          row: "ultra-20x",
          showAlt: true,
          why: (u) =>
            `Estimated weekly intensity: ~${u} units, above a single Ultra 20x (20x) seat ceiling. Start with Google AI Ultra 20x and enable Google One AI Credit overages, or pair with Gemini API (pay-as-you-go) / multiple seats. Contact support below to plan your multi-seat setup.`,
        },
        "payg-api": {
          title: "Gemini API (AI Studio / Vertex AI) or Workspace PAYG ($0 Seat Fee)",
          cta: "View Official Gemini API / PAYG Docs",
          href: OFFICIAL_LINKS.antigravityApi,
          external: true,
          badge: "official",
          row: "payg-api",
          showAlt: true,
          why: (u) =>
            `Estimated intensity: ~${u} units with bursty, intermittent, or CI/CD & SDK workloads. Official pay-as-you-go ($0 fixed seat fee, billed purely per token or via prepaid Workspace AI Credits through Google AI Studio, Vertex AI, or Workspace PAYG) avoids paying for idle subscription capacity.`,
        },
        "team-standard": {
          title: "Gemini Team Standard — Official $20–$25 / seat / mo (1–200 Seats)",
          cta: "View Official Gemini Team Plans",
          href: OFFICIAL_LINKS.antigravityTeams,
          external: true,
          badge: "official",
          row: "team-standard",
          showAlt: true,
          why: (u) =>
            `Estimated intensity: ~${u} units/user/week. Official Gemini Team Standard ($20/seat/mo annual or $25 monthly, up to 200 seats, zero GCP setup) includes ~1x Pro per-seat quota with company data excluded from model training by default; admins can enable prepaid AI Credits for Claude or overages.`,
        },
        "team-premium": {
          title: "Gemini Team Premium — Official $100–$125 / seat / mo (5x · 1–200 Seats)",
          cta: "View Official Gemini Team Plans",
          href: OFFICIAL_LINKS.antigravityTeams,
          external: true,
          badge: "official",
          row: "team-premium",
          showAlt: true,
          why: (u) =>
            `Estimated intensity: ~${u} units/user/week. Official Gemini Team Premium ($100/seat/mo annual or $125 monthly, mix-and-match up to 200 seats) delivers 5x Team Standard per-seat quota with no training on company data by default, plus optional prepaid AI Credit overages for heavy sprints.`,
        },
        enterprise: {
          title: "Gemini Enterprise (Standard $30 / Plus $50 / seat / mo · Pooled 7-Day Quota)",
          cta: "View Official Gemini Enterprise Docs",
          href: OFFICIAL_LINKS.antigravityEnterprise,
          external: true,
          badge: "official",
          row: "enterprise",
          showAlt: false,
          why: (u) =>
            `Enterprise / regulated organization profile (~${u} units/user/week). Evaluate official Google Cloud Gemini Enterprise (Standard ~$30 / Plus ~$50 per user/mo annual, or PAYG edition, unlimited seats) for pooled 7-day org quotas, data residency (DRZ), VPC-SC, Cloud Audit Logs, CMEK, and HIPAA compliance.`,
        },
      },
      inquiryTpl: (u, planName) =>
        `Hi! My QuotaPulse calculator estimate is ~${u} units/week (${planName}). Could you share current Ultra availability and pricing? Thanks!`,
      shareTpl: (u, name, url) =>
        `My Google AI / Antigravity weekly usage intensity is ${u} units — recommended across all Google AI plans: ${name}\nEstimate yours 👉 ${url}`,
    },
  }[loc] || {};

  let resetTimer;
  let lastAutoInquiry = "";
  let lastState = { tier: "ultra-5x", uStr: "1.6", name: "", drawer: true };

  function resolvePlan(accountType, modelNeed, rounded) {
    if (accountType === "enterprise") return "enterprise";
    if (modelNeed === "burst") return "payg-api";
    if (accountType === "team") {
      if (rounded <= 0.25) return "payg-api";
      if (rounded <= 1.5) return "team-standard";
      return "team-premium";
    }
    // Personal Google Account: Free -> AI Plus -> AI Pro 5TB -> Ultra 5x -> Ultra 20x -> Ultra 20x + Credits/Multi
    // Only skip Free & AI Plus when the user explicitly locks "frontier" (Neon/Carbon/Claude required).
    if (modelNeed !== "frontier") {
      if (rounded <= 0.2) return "free";
      if (rounded <= 0.5) return "ai-plus";
    }
    if (rounded <= 1.0) return "pro-5tb";
    if (rounded <= 5.0) return "ultra-5x";
    if (rounded <= 20.0) return "ultra-20x";
    return "ultra-20x-multi";
  }

  function update() {
    const accountType = accountEl ? accountEl.value : "personal";
    const modelNeed = modelEl ? modelEl.value : "auto";
    const d = Number(daysEl.value);
    const h = Number(hoursEl.value);
    const a = Number(agentsEl.value);
    const sz = Number(sizeEl.value);
    daysOut.value = String(d);
    hoursOut.value = String(h);

    const raw = (d * h * a * sz) / BASE_DIV;
    const rounded = Math.round(raw * 10) / 10;
    const uStr = rounded.toFixed(1);

    const tier = resolvePlan(accountType, modelNeed, rounded);
    const spec = COPY.plans[tier] || COPY.plans["pro-5tb"];
    const why = spec.why(uStr, modelNeed === "frontier");

    recEl.textContent = spec.title;
    whyEl.textContent = why;
    if (badgeEl) {
      badgeEl.textContent = COPY.badges[spec.badge] || "";
      badgeEl.dataset.avail = spec.badge || "";
    }
    if (unitsEl && COPY.unitsLabel) {
      unitsEl.textContent = COPY.unitsLabel(uStr);
    }
    barEl.style.width = Math.min(100, Math.max(2, (raw / 20) * 100)) + "%";

    goEl.href = spec.href;
    goEl.textContent = spec.cta;
    goEl.dataset.calcTier = tier;
    if (spec.external) {
      goEl.setAttribute("target", "_blank");
      goEl.setAttribute("rel", "noopener noreferrer");
    } else {
      goEl.removeAttribute("target");
      goEl.removeAttribute("rel");
    }

    if (goAltEl) {
      goAltEl.hidden = !spec.showAlt;
      goAltEl.href = proOrderPath;
      goAltEl.textContent = spec.badge === "inquire" ? COPY.ctaAltProShort : COPY.ctaAltPro;
    }

    Object.entries(tierRows).forEach(([k, row]) => {
      if (row) row.classList.toggle("hl", k === spec.row);
    });

    lastState = { tier, uStr, name: spec.title, drawer: Boolean(spec.drawer) };
    return lastState;
  }

  update();
  form.addEventListener("submit", (e) => e.preventDefault());
  form.addEventListener("input", update);
  form.addEventListener("change", update);
  window.addEventListener("qp:promo", update);

  goEl.addEventListener("click", (e) => {
    if (!lastState.drawer) return;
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
      if (accountEl && btn.dataset.acc) accountEl.value = btn.dataset.acc;
      if (modelEl && btn.dataset.m) modelEl.value = btn.dataset.m;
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
