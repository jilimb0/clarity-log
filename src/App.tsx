import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  decryptVault,
  type EncryptedVaultBlob,
  encryptVault,
  isEncryptedVaultBlob,
} from "./crypto/vault.js";
import {
  buildDearManScript,
  evaluateFactVsDistortion,
  REALITY_ANCHOR_STEPS,
} from "./domain/cbt-exercises.js";
import {
  analyzeCommunicationPatterns,
  PATTERN_CATALOG,
  type RealityEntry,
} from "./domain/patterns.js";

const VAULT_STORAGE_KEY = "clarity_log_encrypted_vault_v1";

type ActiveTab = "log" | "insights" | "cbt";

interface VaultPayload {
  entries: RealityEntry[];
}

function loadStoredVault(): EncryptedVaultBlob | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(VAULT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as EncryptedVaultBlob) : null;
  } catch {
    return null;
  }
}

export function App() {
  const [storedBlob, setStoredBlob] = useState<EncryptedVaultBlob | null>(loadStoredVault);
  const [unlocked, setUnlocked] = useState(false);
  const [decoyMode, setDecoyMode] = useState(false);
  const [passphrase, setPassphrase] = useState("");
  const [entries, setEntries] = useState<RealityEntry[]>([]);
  const [activeTab, setActiveTab] = useState<ActiveTab>("log");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Reality Log form
  const [facts, setFacts] = useState("");
  const [feeling, setFeeling] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [intensity, setIntensity] = useState<1 | 2 | 3 | 4 | 5>(3);

  // CBT toolkit state
  const [factInput, setFactInput] = useState("");
  const [doubtInput, setDoubtInput] = useState("");
  const [dearFact, setDearFact] = useState("");
  const [dearFeeling, setDearFeeling] = useState("");
  const [dearNeed, setDearNeed] = useState("");
  const [dearOutcome, setDearOutcome] = useState("");

  const lastEscTimeRef = useRef<number>(0);

  const triggerQuickExit = useCallback(() => {
    setUnlocked(false);
    setPassphrase("");
    setEntries([]);
    setFacts("");
    setFeeling("");
    setErrorMsg(null);
    setDecoyMode(true);
  }, []);

  // Escape double-tap panic lock
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const now = Date.now();
      if (now - lastEscTimeRef.current < 600) {
        triggerQuickExit();
      }
      lastEscTimeRef.current = now;
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [triggerQuickExit]);

  const insights = useMemo(() => analyzeCommunicationPatterns(entries), [entries]);
  const catalogById = useMemo(() => new Map(PATTERN_CATALOG.map((p) => [p.id, p])), []);

  const handleUnlockOrCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);
    if (passphrase.length < 4) {
      setErrorMsg("Passphrase must be at least 4 characters.");
      return;
    }

    setBusy(true);
    try {
      if (storedBlob) {
        const data = await decryptVault<VaultPayload>(storedBlob, passphrase);
        setEntries(Array.isArray(data.entries) ? data.entries : []);
        setUnlocked(true);
      } else {
        const initial: VaultPayload = { entries: [] };
        const blob = await encryptVault(initial, passphrase);
        if (typeof localStorage !== "undefined") {
          localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(blob));
        }
        setStoredBlob(blob);
        setEntries([]);
        setUnlocked(true);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Unable to unlock vault.");
    } finally {
      setBusy(false);
    }
  };

  const handleAddEntry = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);
    if (!facts.trim()) {
      setErrorMsg("Describe the objective facts of what was said or done.");
      return;
    }

    const nextEntry: RealityEntry = {
      id: `entry-${Date.now()}`,
      createdAt: new Date().toISOString(),
      facts: facts.trim(),
      feeling: feeling.trim() || "Not specified",
      tags: selectedTags,
      intensity,
    };

    const nextEntries = [nextEntry, ...entries];
    setBusy(true);
    try {
      const blob = await encryptVault<VaultPayload>({ entries: nextEntries }, passphrase);
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(blob));
      }
      setStoredBlob(blob);
      setEntries(nextEntries);
      setFacts("");
      setFeeling("");
      setSelectedTags([]);
      setIntensity(3);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to encrypt entry.");
    } finally {
      setBusy(false);
    }
  };

  const toggleTag = (tagId: string) => {
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId],
    );
  };

  const handleWipeVault = () => {
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(VAULT_STORAGE_KEY);
    }
    setStoredBlob(null);
    setUnlocked(false);
    setPassphrase("");
    setEntries([]);
    setErrorMsg(null);
  };

  const handleExportEncryptedBackup = () => {
    if (!storedBlob || typeof document === "undefined") return;
    const json = JSON.stringify(storedBlob, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `clarity-log-encrypted-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportEncryptedBackup = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const parsed: unknown = JSON.parse(await file.text());
      if (!isEncryptedVaultBlob(parsed)) {
        setErrorMsg("Invalid encrypted backup file. Expected an AES-256-GCM ClarityLog blob.");
        return;
      }
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(parsed));
      }
      setStoredBlob(parsed);
      setUnlocked(false);
      setPassphrase("");
      setEntries([]);
    } catch {
      setErrorMsg("Could not parse encrypted backup JSON.");
    }
  };

  if (decoyMode) {
    return (
      <main className="shell">
        <header className="topbar">
          <div>
            <h1>Daily Reading Notes</h1>
            <p className="subtitle">Personal study bookmarks &amp; typography checklist</p>
          </div>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setDecoyMode(false);
            }}
          >
            Return to Vault
          </button>
        </header>
        <section className="panel">
          <h2>Typography &amp; Grid Notes</h2>
          <p className="subtitle">
            1. Keep body line-length between 55 and 72 characters for comfortable long-form reading.
          </p>
          <p className="subtitle">
            2. Prefer system-ui font stacks to eliminate third-party font latency.
          </p>
        </section>
      </main>
    );
  }

  return (
    <div className="shell">
      <header className="topbar">
        <div>
          <h1>ClarityLog</h1>
          <p className="subtitle">Local-first AES-256-GCM encrypted reality &amp; boundary log</p>
        </div>
        <div className="row">
          <button
            type="button"
            className="btn btn-panic"
            onClick={triggerQuickExit}
            aria-label="Quick Exit"
          >
            Quick Exit (Esc ×2)
          </button>
        </div>
      </header>

      {errorMsg && (
        <div className="banner-error" role="alert">
          {errorMsg}
        </div>
      )}

      {!unlocked ? (
        <section className="panel" aria-label="Vault authentication">
          <h2>{storedBlob ? "Unlock Encrypted Vault" : "Create Encrypted Vault"}</h2>
          <p className="subtitle">
            All entries are encrypted locally on your device using PBKDF2-SHA256 and AES-256-GCM.
            Nothing leaves your browser.
          </p>
          <form onSubmit={handleUnlockOrCreate} className="stack">
            <label>
              <span className="subtitle">Vault Passphrase (min 4 characters)</span>
              <input
                type="password"
                className="input"
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                placeholder="Enter passphrase…"
                autoComplete="off"
              />
            </label>
            <div className="row">
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? "Deriving key…" : storedBlob ? "Unlock Vault" : "Create & Encrypt Vault"}
              </button>
              {storedBlob && (
                <button type="button" className="btn" onClick={handleWipeVault}>
                  Wipe Local Vault
                </button>
              )}
            </div>
          </form>
          <label className="row" style={{ marginTop: "0.25rem" }}>
            <span className="subtitle">Restore Encrypted Backup (.json):</span>
            <input
              type="file"
              accept=".json,application/json"
              className="input"
              onChange={handleImportEncryptedBackup}
            />
          </label>
          <p className="disclaimer">
            Educational self-reflection &amp; CBT boundary tool. Not a medical or psychological
            diagnosis.
          </p>
        </section>
      ) : (
        <>
          <nav className="row" aria-label="Journal sections">
            <button
              type="button"
              className={`btn ${activeTab === "log" ? "btn-primary" : ""}`}
              onClick={() => setActiveTab("log")}
            >
              Reality Log ({entries.length})
            </button>
            <button
              type="button"
              className={`btn ${activeTab === "insights" ? "btn-primary" : ""}`}
              onClick={() => setActiveTab("insights")}
            >
              Pattern Insights
            </button>
            <button
              type="button"
              className={`btn ${activeTab === "cbt" ? "btn-primary" : ""}`}
              onClick={() => setActiveTab("cbt")}
            >
              CBT &amp; Boundaries
            </button>
            <button type="button" className="btn" onClick={handleExportEncryptedBackup}>
              Export Encrypted Backup
            </button>
          </nav>

          {activeTab === "log" && (
            <>
              <section className="panel" aria-label="New reality entry">
                <h2>Log Observable Facts</h2>
                <form onSubmit={handleAddEntry} className="stack">
                  <label>
                    <span className="subtitle">
                      What was literally said or done? (Objective facts)
                    </span>
                    <textarea
                      className="textarea"
                      value={facts}
                      onChange={(e) => setFacts(e.target.value)}
                      placeholder="Write exact quotes, timestamps, or actions…"
                    />
                  </label>
                  <label>
                    <span className="subtitle">How did it make you feel?</span>
                    <input
                      className="input"
                      value={feeling}
                      onChange={(e) => setFeeling(e.target.value)}
                      placeholder="e.g. Confused, pressured, calm, heard…"
                    />
                  </label>
                  <div>
                    <p className="subtitle" style={{ marginBottom: "0.4rem" }}>
                      Communication Pattern Tags (Green / Yellow / Red)
                    </p>
                    <div className="row">
                      {PATTERN_CATALOG.map((pattern) => {
                        const selected = selectedTags.includes(pattern.id);
                        return (
                          <button
                            key={pattern.id}
                            type="button"
                            className={`tag-btn ${selected ? `active-${pattern.tier}` : ""}`}
                            onClick={() => toggleTag(pattern.id)}
                          >
                            {pattern.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <label>
                    <span className="subtitle">Impact Intensity: {intensity}/5</span>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      value={intensity}
                      onChange={(e) => setIntensity(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
                    />
                  </label>
                  <button type="submit" className="btn btn-primary" disabled={busy}>
                    {busy ? "Encrypting…" : "Save Encrypted Entry"}
                  </button>
                </form>
              </section>

              <section className="panel" aria-label="Timeline">
                <h2>Timeline</h2>
                {entries.length === 0 ? (
                  <p className="subtitle">No entries yet. Log your first observation above.</p>
                ) : (
                  entries.map((entry) => (
                    <article key={entry.id} className="entry-card">
                      <div className="row-between">
                        <small className="subtitle">
                          {new Date(entry.createdAt).toLocaleString()}
                        </small>
                        <small className="subtitle">Impact {entry.intensity}/5</small>
                      </div>
                      <p>{entry.facts}</p>
                      <p className="subtitle">Feeling: {entry.feeling}</p>
                      {entry.tags.length > 0 && (
                        <div className="row">
                          {entry.tags.map((tagId) => {
                            const pattern = catalogById.get(tagId);
                            if (!pattern) return null;
                            return (
                              <span key={tagId} className={`badge badge-${pattern.tier}`}>
                                {pattern.label}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </article>
                  ))
                )}
              </section>
            </>
          )}

          {activeTab === "insights" && (
            <section className="panel" aria-label="30-day pattern insights">
              <h2>30-Day Communication Patterns</h2>
              <div className="row">
                <span className="badge badge-green">Green: {insights.tierCounts.green}</span>
                <span className="badge badge-yellow">Yellow: {insights.tierCounts.yellow}</span>
                <span className="badge badge-red">Red: {insights.tierCounts.red}</span>
              </div>
              {insights.repetitionAlerts.length === 0 ? (
                <p className="subtitle">
                  No repeated concerning patterns flagged in the last 30 days (threshold: 3+ logs).
                </p>
              ) : (
                <div className="stack">
                  {insights.repetitionAlerts.map((alert) => (
                    <div key={alert.patternId} className="entry-card">
                      <strong>{alert.label}</strong>
                      <p className="subtitle">{alert.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === "cbt" && (
            <section className="panel" aria-label="CBT and boundary toolkit">
              <h2>Fact vs. Self-Doubt Check</h2>
              <div className="stack">
                <input
                  className="input"
                  value={factInput}
                  onChange={(e) => setFactInput(e.target.value)}
                  placeholder="Observable fact (what a camera recorded)…"
                />
                <input
                  className="input"
                  value={doubtInput}
                  onChange={(e) => setDoubtInput(e.target.value)}
                  placeholder="Self-doubt thought (e.g. 'Maybe I am too sensitive')…"
                />
                {factInput.trim() && (
                  <div className="entry-card">
                    <strong>
                      {
                        evaluateFactVsDistortion({
                          whatHappened: factInput,
                          selfDoubtThought: doubtInput,
                        }).groundingPrompt
                      }
                    </strong>
                    <p className="subtitle">
                      {
                        evaluateFactVsDistortion({
                          whatHappened: factInput,
                          selfDoubtThought: doubtInput,
                        }).reframe
                      }
                    </p>
                  </div>
                )}
              </div>

              <h2>DEAR MAN Boundary Script Builder</h2>
              <div className="stack">
                <input
                  className="input"
                  value={dearFact}
                  onChange={(e) => setDearFact(e.target.value)}
                  placeholder="Describe fact (e.g. plans changed last minute)"
                />
                <input
                  className="input"
                  value={dearFeeling}
                  onChange={(e) => setDearFeeling(e.target.value)}
                  placeholder="Express feeling (e.g. stressed and sidelined)"
                />
                <input
                  className="input"
                  value={dearNeed}
                  onChange={(e) => setDearNeed(e.target.value)}
                  placeholder="Assert need (e.g. 24h notice before rescheduling)"
                />
                <input
                  className="input"
                  value={dearOutcome}
                  onChange={(e) => setDearOutcome(e.target.value)}
                  placeholder="Reinforce outcome (e.g. we both enjoy our time)"
                />
                {dearFact && dearNeed && (
                  <div className="entry-card">
                    <strong>Your Boundary Script:</strong>
                    <p>
                      {buildDearManScript({
                        describeFact: dearFact,
                        expressFeeling: dearFeeling || "unsettled",
                        assertNeed: dearNeed,
                        reinforceOutcome: dearOutcome || "communication stays respectful",
                      })}
                    </p>
                  </div>
                )}
              </div>

              <h2>Reality Anchor Checklist</h2>
              <ul style={{ marginLeft: "1.2rem" }}>
                {REALITY_ANCHOR_STEPS.map((step) => (
                  <li key={step} className="subtitle">
                    {step}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <p className="disclaimer">
            Educational self-reflection &amp; CBT boundary tool. Not a medical or psychological
            diagnosis.
          </p>
        </>
      )}
    </div>
  );
}
