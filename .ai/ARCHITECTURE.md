# Architecture: ClarityLog

## 1. Identity & Domain
ClarityLog — Local-first AES-256-GCM encrypted reality log, communication pattern tracker, and CBT boundary-setting toolkit.
- **Status:** active
- **Core Domain:** `vault_blob`, `reality_entry`, `pattern_insight`, `cbt_exercise`

## 2. Stack & Runtime
- **Runtime:** TypeScript (`strict: true`), React 19, Vite 8, Web Crypto API (`PBKDF2-SHA256` + `AES-256-GCM`), Vitest, Biome.
- **Directories:** `src/crypto`, `src/domain`, `src`

## 3. Structural Invariants
- Zero plaintext persistence: all entries are encrypted with PBKDF2-SHA256 (310,000 iterations) + AES-256-GCM with fresh random salt & IV per save before touching `localStorage` (`ADR-0001`).
- Instant Quick Exit (`Escape` double-tap or header panic button) clears decrypted memory immediately and switches to a neutral decoy screen (`ADR-0001`).
- Non-clinical educational framing: ClarityLog tracks communication patterns and CBT scripts without issuing medical or psychological diagnoses.
- Zero external analytics, trackers, or Google Fonts/CDN leaks.

## 4. Active ADRs
- **[ADR-0001](.ai/adr/0001-local-first-aes-gcm-vault-and-safety-ux.md)** (`src/**`): Local-first AES-256-GCM encrypted vault, Quick Exit safety UX, and non-clinical CBT pattern framing.
