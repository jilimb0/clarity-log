# Conventions: ClarityLog

- Crypto (`src/crypto/*.ts`) and domain modules (`src/domain/*.ts`) must have zero React dependencies and full Vitest coverage.
- Never log decrypted journal text, passphrases, or keys.
- Use Biome (`pnpm lint`) and strict TypeScript (`pnpm typecheck`).
