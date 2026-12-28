# AI Cost Studio (Micro-Tool — Lane #2)

Zero-dependency static web app for comparing LLM API monthly and annual costs with prompt caching, batch API discounts, custom/self-hosted model comparisons, and Markdown/CSV exports. Works both locally (`open index.html` via `file://`) and deployed on any static host.

## Preview Locally

```bash
open /Users/granthetrick/.gemini/antigravity/scratch/ai-cost-studio/index.html
```

Or run a quick local static server:

```bash
cd /Users/granthetrick/.gemini/antigravity/scratch/ai-cost-studio
python3 -m http.server 8080
```

## Deploy in 60 Seconds (Free Tier)

- **Cloudflare Pages:** Drag-and-drop this folder in the Cloudflare Pages dashboard (no build command needed, output directory `/`).
- **Vercel:** `npx vercel --prod` from this directory.
- **GitHub Pages:** Push this folder to a public repo and enable **Settings → Pages → Deploy from branch (`main` / root)**.

## Monetization Checklist

All monetization slots live in `models.json` under `monetization`:
1. **Affiliate links:** Replace `YOUR_AFFILIATE_ID` with your OpenRouter, Groq, or hosting referral links.
2. **Sponsor slot:** Update `sponsor_slot.cta_url` to a booking/Stripe/email link (`mailto:` or Cal.com) and charge a flat monthly fee once you have steady search traffic.
3. **Pro Cost-Model Pack:** Update `pro_pack_url` to a Gumroad/Lemon Squeezy link selling an extended benchmark spreadsheet, Terraform/router templates, or team ROI deck (\$9–\$29).
4. **Keep pricing fresh:** Edit `models.json` whenever providers update rates (the UI updates automatically).
