import { describe, expect, it } from "vitest";
import { decryptVault, encryptVault, VaultCryptoError } from "../vault.js";

describe("AES-256-GCM encrypted vault", () => {
  it("encrypts and decrypts structured journal data with unique salt and IV per save", async () => {
    const payload = {
      entries: [
        {
          id: "e1",
          createdAt: "2026-12-30T12:00:00.000Z",
          facts: "Partner denied saying what was in yesterday’s message.",
          feeling: "Confused and anxious",
          tags: ["gaslighting-denial"],
          intensity: 4,
        },
      ],
    };

    const blob1 = await encryptVault(payload, "correct-horse-battery");
    const blob2 = await encryptVault(payload, "correct-horse-battery");

    expect(blob1.salt).not.toBe(blob2.salt);
    expect(blob1.iv).not.toBe(blob2.iv);
    expect(blob1.ciphertext).not.toContain("Partner denied");

    const decrypted = await decryptVault<typeof payload>(blob1, "correct-horse-battery");
    expect(decrypted).toEqual(payload);
  });

  it("rejects wrong passphrase", async () => {
    const blob = await encryptVault({ secret: "journal" }, "right-passphrase");
    await expect(decryptVault(blob, "wrong-passphrase")).rejects.toThrow(VaultCryptoError);
  });

  it("detects tampered ciphertext via GCM authentication tag", async () => {
    const blob = await encryptVault({ secret: "journal" }, "right-passphrase");
    const tampered = {
      ...blob,
      ciphertext: `${blob.ciphertext.slice(0, -4)}AAAA`,
    };
    await expect(decryptVault(tampered, "right-passphrase")).rejects.toThrow(VaultCryptoError);
  });
});
