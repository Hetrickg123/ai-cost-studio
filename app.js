"use strict";

const FALLBACK_DATA = {
  updated_at: "2026-12-28",
  monetization: {
    sponsor_slot: {
      title: "Feature Your AI API or Tool Here",
      description: "Reach developers comparing monthly LLM API costs before choosing a provider.",
      cta_label: "Sponsor this slot",
      cta_url: "https://github.com/Hetrickg123/ai-cost-studio/issues/new?title=Sponsor+Inquiry"
    },
    pro_pack_url: "https://hetrick.gumroad.com/l/vbdglu",
    affiliate_links: [
      {
        label: "OpenRouter (compare & route models)",
        description: "One API key across OpenAI, Anthropic, Google, DeepSeek, and Llama.",
        url: "https://openrouter.ai"
      },
      {
        label: "Cloudflare Workers AI / Pages",
        description: "Deploy zero-ops AI micro-apps on generous free tiers.",
        url: "https://developers.cloudflare.com"
      },
      {
        label: "Groq Cloud (ultra-fast Llama)",
        description: "Sub-second inference for high-volume chat and routing workloads.",
        url: "https://console.groq.com"
      }
    ]
  },
  models: [
    { id: "gpt-4o", provider: "OpenAI", name: "GPT-4o", input_per_1m: 2.5, output_per_1m: 10.0, cached_input_per_1m: 1.25, batch_discount_pct: 50, context_k: 128, category: "Flagship" },
    { id: "gpt-4o-mini", provider: "OpenAI", name: "GPT-4o mini", input_per_1m: 0.15, output_per_1m: 0.6, cached_input_per_1m: 0.075, batch_discount_pct: 50, context_k: 128, category: "Budget" },
    { id: "o3-mini", provider: "OpenAI", name: "o3-mini", input_per_1m: 1.1, output_per_1m: 4.4, cached_input_per_1m: 0.55, batch_discount_pct: 50, context_k: 200, category: "Reasoning" },
    { id: "claude-sonnet", provider: "Anthropic", name: "Claude Sonnet", input_per_1m: 3.0, output_per_1m: 15.0, cached_input_per_1m: 0.3, batch_discount_pct: 50, context_k: 200, category: "Flagship" },
    { id: "claude-haiku", provider: "Anthropic", name: "Claude Haiku", input_per_1m: 0.8, output_per_1m: 4.0, cached_input_per_1m: 0.08, batch_discount_pct: 50, context_k: 200, category: "Budget" },
    { id: "gemini-pro", provider: "Google", name: "Gemini Pro", input_per_1m: 1.25, output_per_1m: 10.0, cached_input_per_1m: 0.31, batch_discount_pct: 50, context_k: 1000, category: "Flagship" },
    { id: "gemini-flash", provider: "Google", name: "Gemini Flash", input_per_1m: 0.15, output_per_1m: 0.6, cached_input_per_1m: 0.0375, batch_discount_pct: 50, context_k: 1000, category: "Budget" },
    { id: "deepseek-chat", provider: "DeepSeek", name: "DeepSeek Chat", input_per_1m: 0.27, output_per_1m: 1.1, cached_input_per_1m: 0.07, batch_discount_pct: 0, context_k: 64, category: "Budget" },
    { id: "deepseek-reasoner", provider: "DeepSeek", name: "DeepSeek Reasoner", input_per_1m: 0.55, output_per_1m: 2.19, cached_input_per_1m: 0.14, batch_discount_pct: 0, context_k: 64, category: "Reasoning" },
    { id: "llama-3-3-70b-groq", provider: "Groq", name: "Llama 3.3 70B", input_per_1m: 0.59, output_per_1m: 0.79, cached_input_per_1m: 0.59, batch_discount_pct: 25, context_k: 128, category: "Open Weight" },
    { id: "llama-3-3-70b-together", provider: "Together", name: "Llama 3.3 70B Turbo", input_per_1m: 0.88, output_per_1m: 0.88, cached_input_per_1m: 0.88, batch_discount_pct: 0, context_k: 128, category: "Open Weight" }
  ]
};

const PRESETS = {
  indie: { dailyRequests: 1500, inputTokens: 1200, outputTokens: 350, cacheRate: 25, batch: false },
  saas: { dailyRequests: 25000, inputTokens: 2000, outputTokens: 450, cacheRate: 45, batch: false },
  agent: { dailyRequests: 8000, inputTokens: 6500, outputTokens: 900, cacheRate: 70, batch: false },
  batch: { dailyRequests: 100000, inputTokens: 1500, outputTokens: 250, cacheRate: 30, batch: true }
};

let allModels = [];
let latestRows = [];

const el = (id) => document.getElementById(id);

function fmtUsd(value) {
  if (!Number.isFinite(value)) return "$0.00";
  if (value >= 1000) return "$" + value.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  if (value >= 10) return "$" + value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return "$" + value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 3 });
}

function fmtCompact(num) {
  if (num >= 1e9) return (num / 1e9).toFixed(2) + "B";
  if (num >= 1e6) return (num / 1e6).toFixed(1) + "M";
  if (num >= 1e3) return (num / 1e3).toFixed(1) + "K";
  return String(num);
}

function showToast(msg) {
  const toast = el("toast");
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2200);
}

function getWorkload() {
  const dailyRequests = Math.max(1, Number(el("dailyRequests").value) || 1);
  const inputTokens = Math.max(1, Number(el("inputTokens").value) || 1);
  const outputTokens = Math.max(1, Number(el("outputTokens").value) || 1);
  const cacheRate = Math.min(95, Math.max(0, Number(el("cacheRate").value) || 0)) / 100;
  const batchEnabled = Boolean(el("batchToggle").checked);
  const monthlyRequests = dailyRequests * 30;
  const monthlyInputTokens = monthlyRequests * inputTokens;
  const monthlyOutputTokens = monthlyRequests * outputTokens;
  return { dailyRequests, inputTokens, outputTokens, cacheRate, batchEnabled, monthlyRequests, monthlyInputTokens, monthlyOutputTokens };
}

function calcModelCost(model, workload) {
  const uncachedIn = workload.monthlyInputTokens * (1 - workload.cacheRate);
  const cachedIn = workload.monthlyInputTokens * workload.cacheRate;
  const cachedRate = model.cached_input_per_1m != null ? model.cached_input_per_1m : model.input_per_1m;

  let monthly =
    (uncachedIn / 1e6) * model.input_per_1m +
    (cachedIn / 1e6) * cachedRate +
    (workload.monthlyOutputTokens / 1e6) * model.output_per_1m;

  const batchPct = Number(model.batch_discount_pct || 0);
  const appliedBatch = workload.batchEnabled && batchPct > 0;
  if (appliedBatch) {
    monthly *= 1 - batchPct / 100;
  }
  return { monthly, annual: monthly * 12, appliedBatch, batchPct };
}

function populateFilters() {
  const providerSel = el("providerFilter");
  const categorySel = el("categoryFilter");
  const baselineSel = el("baselineSelect");

  const prevProvider = providerSel.value || "all";
  const prevCategory = categorySel.value || "all";
  const prevBaseline = baselineSel.value || "gpt-4o";

  const providers = Array.from(new Set(allModels.map((m) => m.provider))).sort();
  const categories = Array.from(new Set(allModels.map((m) => m.category))).sort();

  providerSel.innerHTML = '<option value="all">All Providers</option>' + providers.map((p) => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join("");
  categorySel.innerHTML = '<option value="all">All Categories</option>' + categories.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
  baselineSel.innerHTML = allModels.map((m) => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.provider)} — ${escapeHtml(m.name)}</option>`).join("");

  if (providers.includes(prevProvider)) providerSel.value = prevProvider;
  if (categories.includes(prevCategory)) categorySel.value = prevCategory;
  if (allModels.some((m) => m.id === prevBaseline)) baselineSel.value = prevBaseline;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderMonetization(data) {
  const m = data.monetization || FALLBACK_DATA.monetization;
  if (m.sponsor_slot) {
    el("sponsorTitle").textContent = m.sponsor_slot.title || "Sponsor";
    el("sponsorDesc").textContent = m.sponsor_slot.description || "";
    const cta = el("sponsorCta");
    cta.textContent = m.sponsor_slot.cta_label || "Sponsor";
    cta.href = m.sponsor_slot.cta_url || "#";
  }
  if (m.pro_pack_url) {
    el("proPackCta").href = m.pro_pack_url;
  }
  const list = el("affiliateList");
  list.innerHTML = (m.affiliate_links || [])
    .map(
      (link) =>
        `<li><a href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.label)}</a><span class="affiliate-desc">${escapeHtml(link.description || "")}</span></li>`
    )
    .join("");
}

function render() {
  const workload = getWorkload();
  el("cacheRateLabel").textContent = Math.round(workload.cacheRate * 100) + "%";

  const query = el("searchInput").value.trim().toLowerCase();
  const provider = el("providerFilter").value;
  const category = el("categoryFilter").value;
  const baselineId = el("baselineSelect").value;

  const filtered = allModels.filter((m) => {
    if (provider !== "all" && m.provider !== provider) return false;
    if (category !== "all" && m.category !== category) return false;
    if (query && !(m.name.toLowerCase().includes(query) || m.provider.toLowerCase().includes(query))) return false;
    return true;
  });

  latestRows = filtered
    .map((m) => ({ model: m, ...calcModelCost(m, workload) }))
    .sort((a, b) => a.monthly - b.monthly);

  const baselineModel = allModels.find((m) => m.id === baselineId) || allModels[0];
  const baselineCost = baselineModel ? calcModelCost(baselineModel, workload) : { monthly: 0, annual: 0 };

  const totalTokens = workload.monthlyInputTokens + workload.monthlyOutputTokens;
  el("kpiVolume").textContent = fmtCompact(totalTokens) + " tok";
  el("kpiVolumeMeta").textContent = `${fmtCompact(workload.monthlyRequests)} req/mo (${fmtCompact(workload.monthlyInputTokens)} in / ${fmtCompact(workload.monthlyOutputTokens)} out)`;

  el("kpiBaselineCost").textContent = fmtUsd(baselineCost.monthly) + "/mo";
  el("kpiBaselineMeta").textContent = baselineModel ? `${baselineModel.provider} ${baselineModel.name} · ${fmtUsd(baselineCost.annual)}/yr` : "—";

  if (latestRows.length > 0) {
    const cheapest = latestRows[0];
    el("kpiCheapestName").textContent = cheapest.model.name;
    el("kpiCheapestMeta").textContent = `${cheapest.model.provider} · ${fmtUsd(cheapest.monthly)}/mo`;
    const savingsAnnual = Math.max(0, baselineCost.annual - cheapest.annual);
    const pct = baselineCost.annual > 0 ? Math.round((savingsAnnual / baselineCost.annual) * 100) : 0;
    el("kpiSavings").textContent = fmtUsd(savingsAnnual) + "/yr";
    el("kpiSavingsMeta").textContent = `${pct}% lower than ${baselineModel ? baselineModel.name : "baseline"}`;
  } else {
    el("kpiCheapestName").textContent = "No match";
    el("kpiCheapestMeta").textContent = "Adjust filters";
    el("kpiSavings").textContent = "$0";
    el("kpiSavingsMeta").textContent = "—";
  }

  const maxMonthly = latestRows.length > 0 ? Math.max(...latestRows.map((r) => r.monthly), 0.0001) : 1;
  const tbody = el("comparisonBody");
  tbody.innerHTML = latestRows
    .map((row, idx) => {
      const m = row.model;
      const pct = Math.max(2, (row.monthly / maxMonthly) * 100);
      const isBest = idx === 0;
      const batchBadge = row.appliedBatch ? `<span class="batch-pill">-${row.batchPct}% batch</span>` : "";
      const bestBadge = isBest ? '<span class="best-pill">Cheapest</span>' : "";
      const ctxLabel = m.context_k ? `${m.context_k}K` : "—";
      const cached = m.cached_input_per_1m != null ? fmtUsd(m.cached_input_per_1m) : "—";
      return `<tr>
        <td><span class="model-name">${escapeHtml(m.name)}</span>${bestBadge}${batchBadge}</td>
        <td>${escapeHtml(m.provider)}</td>
        <td><span class="cat-tag">${escapeHtml(m.category)}</span></td>
        <td class="num">${fmtUsd(m.input_per_1m)}</td>
        <td class="num">${fmtUsd(m.output_per_1m)}</td>
        <td class="num">${cached}</td>
        <td class="num">${ctxLabel}</td>
        <td class="num"><strong>${fmtUsd(row.monthly)}</strong></td>
        <td class="num">${fmtUsd(row.annual)}</td>
        <td class="bar-col"><div class="bar-track"><div class="bar-fill ${isBest ? "is-best" : ""}" style="width:${pct.toFixed(1)}%"></div></div></td>
      </tr>`;
    })
    .join("");
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function exportMarkdown() {
  const w = getWorkload();
  const lines = [
    "# AI Cost Studio Comparison",
    "",
    `- **Workload:** ${w.dailyRequests.toLocaleString()} req/day | ${w.inputTokens} in tok | ${w.outputTokens} out tok | ${Math.round(w.cacheRate * 100)}% cache | batch=${w.batchEnabled}`,
    "",
    "| Model | Provider | Category | In/1M | Out/1M | Monthly | Annual |",
    "| --- | --- | --- | ---: | ---: | ---: | ---: |"
  ];
  for (const r of latestRows) {
    lines.push(
      `| ${r.model.name} | ${r.model.provider} | ${r.model.category} | ${fmtUsd(r.model.input_per_1m)} | ${fmtUsd(r.model.output_per_1m)} | ${fmtUsd(r.monthly)} | ${fmtUsd(r.annual)} |`
    );
  }
  const md = lines.join("\n") + "\n";
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(md).catch(() => {});
  }
  downloadFile("ai-cost-comparison.md", md, "text/markdown");
  showToast("Exported ai-cost-comparison.md");
}

function exportCsv() {
  const header = "Model,Provider,Category,InputPer1M,OutputPer1M,CachedPer1M,MonthlyUSD,AnnualUSD";
  const body = latestRows.map((r) => {
    const m = r.model;
    const cached = m.cached_input_per_1m != null ? m.cached_input_per_1m : m.input_per_1m;
    return [m.name, m.provider, m.category, m.input_per_1m, m.output_per_1m, cached, r.monthly.toFixed(2), r.annual.toFixed(2)]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(",");
  });
  downloadFile("ai-cost-comparison.csv", [header, ...body].join("\n") + "\n", "text/csv");
  showToast("Exported ai-cost-comparison.csv");
}

async function init() {
  let data = FALLBACK_DATA;
  try {
    const resp = await fetch("models.json");
    if (resp.ok) {
      data = await resp.json();
    }
  } catch (_err) {
    // Fallback inline dataset keeps file:// mode working seamlessly.
  }

  allModels = (data.models || FALLBACK_DATA.models).slice();
  if (data.updated_at) {
    el("priceDateNote").textContent = `Reference pricing (${data.updated_at}) · editable in models.json`;
  }

  renderMonetization(data);
  populateFilters();
  render();

  ["dailyRequests", "inputTokens", "outputTokens", "cacheRate", "batchToggle", "baselineSelect", "searchInput", "providerFilter", "categoryFilter"].forEach((id) => {
    el(id).addEventListener("input", render);
    el(id).addEventListener("change", render);
  });

  document.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = PRESETS[btn.getAttribute("data-preset")];
      if (!p) return;
      el("dailyRequests").value = p.dailyRequests;
      el("inputTokens").value = p.inputTokens;
      el("outputTokens").value = p.outputTokens;
      el("cacheRate").value = p.cacheRate;
      el("batchToggle").checked = p.batch;
      render();
      showToast(`Applied ${btn.textContent} preset`);
    });
  });

  el("customModelForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const provider = el("customProvider").value.trim();
    const name = el("customName").value.trim();
    const inputRate = Number(el("customIn").value);
    const outputRate = Number(el("customOut").value);
    const cachedVal = el("customCached").value.trim();
    const cachedRate = cachedVal === "" ? inputRate : Number(cachedVal);
    if (!provider || !name || !Number.isFinite(inputRate) || !Number.isFinite(outputRate)) return;
    allModels.push({
      id: "custom-" + Date.now(),
      provider,
      name,
      input_per_1m: inputRate,
      output_per_1m: outputRate,
      cached_input_per_1m: Number.isFinite(cachedRate) ? cachedRate : inputRate,
      batch_discount_pct: 0,
      context_k: null,
      category: "Custom"
    });
    populateFilters();
    el("customModelForm").reset();
    render();
    showToast(`Added ${name}`);
  });

  el("exportMdBtn").addEventListener("click", exportMarkdown);
  el("exportCsvBtn").addEventListener("click", exportCsv);
}

init();
