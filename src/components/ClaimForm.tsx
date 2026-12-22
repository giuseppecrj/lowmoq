"use client";

import { useState } from "react";

export function ClaimForm({ shopId, shopName, quiet = false }: { shopId: string; shopName: string; quiet?: boolean }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("");
  const [bad, setBad] = useState(false);
  const [pending, setPending] = useState(false);
  const [trap, setTrap] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setBad(false);
    setStatus("");
    const formEl = event.currentTarget;
    try {
      const response = await fetch("/api/claims", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          shopId,
          name: form.get("name"),
          role: form.get("role"),
          email: form.get("email"),
          domainNote: form.get("domainNote"),
          specUpdate: form.get("specUpdate"),
          sweetSpot: form.get("sweetSpot"),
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
      setStatus("Filed. A person reviews it. Approval adds the Claimed & Verified mark. It does not overwrite the published spec.");
    } catch {
      setBad(true);
      setStatus("Could not file. Your details are still here. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="claim">
      <button type="button" className={quiet ? "text-link" : "btn"} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        Claim this shop
      </button>
      {open ? (
        <form className="stack-form" onSubmit={submit} style={{ marginTop: 12 }}>
          <p className="fine">
            For {shopName}. Use a work email on the shop domain, or say why it differs. You can claim the listing without requesting a spec change.
          </p>
          <label>
            <span>Your name</span>
            <input name="name" required minLength={2} maxLength={120} autoComplete="name" />
          </label>
          <label>
            <span>Role</span>
            <input name="role" required minLength={2} maxLength={80} placeholder="Owner, engineer, sales" />
          </label>
          <label>
            <span>Work email</span>
            <input name="email" type="email" required autoComplete="email" />
          </label>
          <label>
            <span>Domain note <span className="optional">optional if the email matches the shop</span></span>
            <input name="domainNote" maxLength={300} placeholder="Required if the email is not on the shop domain" />
          </label>
          <label>
            <span>Spec update <span className="optional">optional</span></span>
            <textarea name="specUpdate" maxLength={2000} rows={4} placeholder="Leave blank if the published spec is current" />
          </label>
          <label>
            <span>Sweet-spot job <span className="optional">optional</span></span>
            <input name="sweetSpot" maxLength={200} placeholder="6061 aluminum 3-axis parts, 10–100 pcs, 5-day turn" />
          </label>
          <label className="hp">
            Leave blank
            <input tabIndex={-1} autoComplete="off" value={trap} onChange={(event) => setTrap(event.target.value)} />
          </label>
          <button className="btn btn-signal" type="submit" disabled={pending}>
            {pending ? "Filing" : "File claim"}
          </button>
          {status ? (
            <p className={bad ? "status bad" : "status"} role="status">
              {status}
            </p>
          ) : null}
        </form>
      ) : null}
    </div>
  );
}
