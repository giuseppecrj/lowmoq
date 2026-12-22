"use client";

import { useState } from "react";
import { PROCESSES, STATE_NAMES } from "@/lib/catalog";

const STATES = Object.entries(STATE_NAMES).sort((a, b) => a[1].localeCompare(b[1]));

export function SubmitForm() {
  const [status, setStatus] = useState("");
  const [bad, setBad] = useState(false);
  const [pending, setPending] = useState(false);
  const [trap, setTrap] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    const processes = form.getAll("processes").map(String);
    setPending(true);
    setBad(false);
    setStatus("");
    try {
      const response = await fetch("/api/submissions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          shopName: form.get("shopName"),
          website: form.get("website"),
          city: form.get("city"),
          state: form.get("state"),
          processes,
          minMoq: form.get("minMoq"),
          leadTime: form.get("leadTime"),
          contactEmail: form.get("contactEmail"),
          note: form.get("note"),
          company_fax: trap,
        }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setBad(true);
        setStatus(payload?.error || "Could not file. Your details are still here. Try again.");
        return;
      }
      formEl.reset();
      setTrap("");
      setStatus("Filed. Held for review. It does not join the public list until a person checks the site and adds the row.");
    } catch {
      setBad(true);
      setStatus("Could not file. Your details are still here. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="stack-form" onSubmit={submit}>
      <label>
        <span>Shop website URL</span>
        <input name="website" type="url" required placeholder="https://" inputMode="url" autoComplete="url" />
      </label>
      <label>
        <span>Your email</span>
        <input name="contactEmail" type="email" required autoComplete="email" />
      </label>
      <details className="optional-specs">
        <summary>Add specs now (optional)</summary>
        <label>
          <span>Shop name</span>
          <input name="shopName" minLength={2} maxLength={120} autoComplete="organization" />
        </label>
        <div className="pair">
          <label>
            <span>City</span>
            <input name="city" minLength={2} maxLength={80} />
          </label>
          <label>
            <span>State</span>
            <select name="state" defaultValue="">
              <option value="">Select</option>
              {STATES.map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <fieldset>
          <legend>Processes</legend>
          {PROCESSES.map((process) => (
            <label key={process.id} className="check">
              <input type="checkbox" name="processes" value={process.id} />
              <span>{process.label}</span>
            </label>
          ))}
        </fieldset>
        <div className="pair">
          <label>
            <span>Published MOQ</span>
            <input name="minMoq" inputMode="numeric" min={1} max={100000} />
          </label>
          <label>
            <span>Typical lead time</span>
            <input name="leadTime" minLength={3} maxLength={400} />
          </label>
        </div>
        <label>
          <span>Notes</span>
          <textarea name="note" maxLength={2000} rows={5} />
        </label>
      </details>
      <label className="hp">
        Leave blank
        <input tabIndex={-1} autoComplete="off" value={trap} onChange={(event) => setTrap(event.target.value)} />
      </label>
      <button className="btn btn-signal" type="submit" disabled={pending}>
        {pending ? "Filing" : "Submit shop for review"}
      </button>
      {status ? (
        <p className={bad ? "status bad" : "status"} role="status">
          {status}
        </p>
      ) : null}
    </form>
  );
}
