# ClarityLog — Roadmap

> **Linear Project:** `ClarityLog` (`P-MAK-20`)  
> **Strategy Alignment:** Zero-backend Viral B2C (replaces heavyweight Life OS; privacy-first anti-gaslighting journal).

## Phase 1 — Local-First Encrypted Vault MVP (Done — 2026-12-30)
- [x] Web Crypto `PBKDF2-SHA256` (310,000 iterations) + `AES-256-GCM` vault with unique salt & IV per save (`src/crypto/vault.ts`)
- [x] Reality Log with Green/Yellow/Red pattern taxonomy and 30-day repetition alerts (`src/domain/patterns.ts`)
- [x] CBT Toolkit: Fact vs. Distortion Check, DEAR MAN boundary script builder, Reality Anchor checklist (`src/domain/cbt-exercises.ts`)
- [x] Quick Exit (`Esc ×2`) decoy screen and encrypted `.json` backup export/import (`src/App.tsx`)
- [x] Strict validation & tests (`pnpm validate`: 4/4 test files, 9/9 tests; `BROWSERSLIST="defaults" pnpm build`)

## Phase 2 — Zero-Backend Launch & Privacy Audit (`MAK-128`)
- [ ] Create remote GitHub repository and push `f22483a` + `ROADMAP.md`
- [ ] Deploy static bundle to Cloudflare Pages / Netlify with strict CSP and zero external fonts/trackers
- [ ] Verify `AES-256-GCM` backup export/import and `Esc ×2` Quick Exit on mobile Safari & Chrome

## Phase 3 — Viral GTM & Retention Gate (`MAK-129`)
- [ ] Publish 3 short-form Reels/TikTok demos (encrypted reality log, Quick Exit decoy, 30-day Green/Yellow/Red patterns)
- [ ] Measure 14-day landing → vault creation conversion
- [ ] Decide on optional Pro encrypted sync/backup tier only if organic shares validate demand
