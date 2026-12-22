"use client";

import { useState } from "react";

export function PartnerForm() {
  const [kind, setKind] = useState<"featured" | "sponsor">("featured");
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [notes, setNotes] = useState("");
  const [trap, setTrap] = useState("");
  const [status, setStatus] = useState("");
  const [bad, setBad] = useState(false);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setBad(false);
    setStatus("");
    try {
      const response = await fetch("/api/partner", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind, name, company, email, website, notes, company_fax: trap }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setBad(true);
        setStatus(payload?.error || "Could not send. Your inquiry is still here. Try again.");
        return;
      }
      setNotes("");
      setStatus("Received. We will reply by email.");
    } catch {
      setBad(true);
      setStatus("Could not send. Your inquiry is still here. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="stack-form" onSubmit={submit}>
      <fieldset>
        <legend>What are you asking for?</legend>
        <label className="check">
          <input type="radio" name="partner-kind" checked={kind === "featured"} onChange={() => setKind("featured")} />
          <span>Featured listing</span>
        </label>
        <label className="check">
          <input type="radio" name="partner-kind" checked={kind === "sponsor"} onChange={() => setKind("sponsor")} />
          <span>Dispatch sponsorship</span>
        </label>
      </fieldset>
      <label>
        Name
        <input required value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <label>
        Company
        <input required value={company} onChange={(event) => setCompany(event.target.value)} />
      </label>
      <label>
        Email
        <input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} />
      </label>
      <label>
        Website <span className="optional">optional</span>
        <input type="url" placeholder="https://" value={website} onChange={(event) => setWebsite(event.target.value)} />
      </label>
      <label>
        Note
        <textarea required value={notes} onChange={(event) => setNotes(event.target.value)} rows={4} />
      </label>
      <label className="hp">
        Leave blank
        <input tabIndex={-1} autoComplete="off" value={trap} onChange={(event) => setTrap(event.target.value)} />
      </label>
      <button className="btn btn-signal" type="submit" disabled={pending}>
        {pending ? "Sending" : "Request rates and availability"}
      </button>
      {status ? (
        <p className={bad ? "status bad" : "status"} role="status">
          {status}
        </p>
      ) : null}
    </form>
  );
}
