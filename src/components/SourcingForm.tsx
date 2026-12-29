"use client";

import { useState } from "react";

export function SourcingForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [part, setPart] = useState("");
  const [process, setProcess] = useState("");
  const [quantity, setQuantity] = useState("");
  const [materialFinish, setMaterialFinish] = useState("");
  const [locationCerts, setLocationCerts] = useState("");
  const [cadUrl, setCadUrl] = useState("");
  const [trap, setTrap] = useState("");
  const [status, setStatus] = useState("");
  const [bad, setBad] = useState(false);
  const [pending, setPending] = useState(false);
  const [received, setReceived] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setBad(false);
    setStatus("");
    try {
      const response = await fetch("/api/sourcing", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          part,
          process,
          quantity,
          materialFinish,
          locationCerts,
          cadUrl,
          company_fax: trap,
        }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setBad(true);
        setStatus(payload?.error || "Could not send. Your request is still here. Try again.");
        return;
      }
      setReceived(true);
      setStatus("Request received. Nothing was charged. We will reply by email.");
    } catch {
      setBad(true);
      setStatus("Could not send. Your request is still here. Try again.");
    } finally {
      setPending(false);
    }
  }

  if (received) {
    return (
      <p className="sourcing-confirm" role="status">
        {status}
      </p>
    );
  }

  return (
    <form className="stack-form" onSubmit={submit}>
      <label>
        Name
        <input required autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <label>
        Email
        <input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} />
      </label>
      <label>
        What the part is
        <textarea required value={part} onChange={(event) => setPart(event.target.value)} rows={4} />
      </label>
      <label>
        Process <span className="optional">if known</span>
        <input value={process} onChange={(event) => setProcess(event.target.value)} />
      </label>
      <label>
        Quantity
        <input required value={quantity} onChange={(event) => setQuantity(event.target.value)} />
      </label>
      <label>
        Material and finish <span className="optional">optional</span>
        <input value={materialFinish} onChange={(event) => setMaterialFinish(event.target.value)} />
      </label>
      <label>
        Location or certification needs <span className="optional">optional</span>
        <input value={locationCerts} onChange={(event) => setLocationCerts(event.target.value)} />
      </label>
      <label>
        Link to CAD or drawings <span className="optional">optional</span>
        <input type="url" placeholder="https://" value={cadUrl} onChange={(event) => setCadUrl(event.target.value)} />
      </label>
      <p className="fine">No file upload. Files can be shared by email after we reply.</p>
      <label className="hp">
        Leave blank
        <input tabIndex={-1} autoComplete="off" value={trap} onChange={(event) => setTrap(event.target.value)} />
      </label>
      <button className="btn btn-signal" type="submit" disabled={pending}>
        {pending ? "Sending" : "Send request"}
      </button>
      {status ? (
        <p className={bad ? "status bad" : "status"} role="status">
          {status}
        </p>
      ) : null}
    </form>
  );
}
