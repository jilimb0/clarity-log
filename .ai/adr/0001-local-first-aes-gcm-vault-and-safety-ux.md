# ADR-0001: Local-First AES-256-GCM Vault & Safety UX

- **Status:** Accepted
- **Date:** 2026-12-30
- **Applies-To:** `src/**`

## Context
Users journaling about gaslighting, boundary violations, or unhealthy relationship dynamics face severe privacy risks if an abusive partner inspects their phone or if sensitive entries are sent to third-party servers.

## Decision
1. **Local-First AES-256-GCM Encryption:** All entries are encrypted client-side via Web Crypto API (`PBKDF2-SHA256`, 310,000 iterations, random 16-byte salt and 12-byte IV per save) before storing in `localStorage`. Zero server sync or telemetry.
2. **Quick Exit & Decoy Screen:** A persistent Quick Exit button and `Escape` double-tap immediately wipe decrypted state from React memory and display a neutral decoy reading notes screen.
3. **Non-Clinical Framing:** Pattern analysis describes observable communication behaviors (Green / Yellow / Red) and CBT boundary exercises rather than clinical diagnoses.

## Rejected Alternatives
- **Cloud-hosted accounts:** Creates a remote data breach and subpoena surface for highly sensitive personal logs.
