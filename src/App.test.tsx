import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { App } from "./App.js";

describe("ClarityLog App", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("creates an encrypted vault, logs an entry, and wipes state on Quick Exit", async () => {
    render(<App />);
    expect(screen.getByText("Create Encrypted Vault")).toBeTruthy();

    fireEvent.change(screen.getByPlaceholderText(/Enter passphrase/i), {
      target: { value: "safe-vault-2026" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Create & Encrypt Vault/i }));

    await waitFor(() => {
      expect(screen.getByText("Log Observable Facts")).toBeTruthy();
    });

    fireEvent.change(screen.getByPlaceholderText(/Write exact quotes/i), {
      target: { value: "They denied promising to call at 18:00." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save Encrypted Entry/i }));

    await waitFor(() => {
      expect(screen.getByText("They denied promising to call at 18:00.")).toBeTruthy();
    });

    expect(screen.getByRole("button", { name: /Export Encrypted Backup/i })).toBeTruthy();

    // Quick Exit wipes decrypted UI immediately into neutral decoy screen
    fireEvent.click(screen.getByRole("button", { name: /Quick Exit/i }));
    expect(screen.getByText("Daily Reading Notes")).toBeTruthy();
    expect(screen.queryByText("They denied promising to call at 18:00.")).toBeNull();
  });
});
