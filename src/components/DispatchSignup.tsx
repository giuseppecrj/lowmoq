"use client";

import { useState } from "react";

export function DispatchSignup({ sourcePath, kicker = "Weekly LOWMOQ Dispatch" }: { sourcePath: string; kicker?: string }) {
  const [email, setEmail] = useState("");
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
      const response = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, sourcePath, company_fax: trap }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setBad(true);
        setStatus(payload?.error || "Could not subscribe. Your email is still here. Try again.");
        return;
      }
      setEmail("");
      setStatus("Listed. Tuesdays.");
    } catch {
      setBad(true);
      setStatus("Could not subscribe. Your email is still here. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="dispatch" onSubmit={submit}>
      <p className="kicker">{kicker}</p>
      <p>Find new shops every week. Newly listed manufacturers, sourcing advice, and practical RFQ examples.</p>
      <div className="row-form" style={{ marginTop: 10 }}>
        <label className="sr-only" htmlFor={`dispatch-${sourcePath.replace(/[^a-z0-9]+/gi, "-")}`}>
          Email
        </label>
        <input
          id={`dispatch-${sourcePath.replace(/[^a-z0-9]+/gi, "-")}`}
          type="email"
          required
          autoComplete="email"
          placeholder="Email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <button className="btn btn-signal" type="submit" disabled={pending}>
          {pending ? "Saving" : "Get the weekly dispatch"}
        </button>
      </div>
      <label className="hp">
        Leave blank
        <input tabIndex={-1} autoComplete="off" value={trap} onChange={(event) => setTrap(event.target.value)} />
      </label>
      {status ? (
        <p className={bad ? "status bad" : "status"} role="status">
          {status}
        </p>
      ) : null}
    </form>
  );
}
