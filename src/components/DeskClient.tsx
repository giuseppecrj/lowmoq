"use client";

import { useState } from "react";

type Submission = {
  id: string;
  created_at: string;
  shop_name: string;
  website: string | null;
  city: string | null;
  region: string | null;
  state_code: string | null;
  processes: string | null;
  min_moq: number | null;
  lead_time: string | null;
  contact_email: string;
  note: string | null;
  status: string;
};

type Claim = {
  id: string;
  created_at: string;
  shop_id: string;
  claimant_name: string;
  role: string;
  email: string;
  domain_note: string | null;
  spec_update: string | null;
  sweet_spot: string | null;
  status: string;
};

type Subscriber = {
  id: string;
  created_at: string;
  email: string;
  source_path: string | null;
};

type Partner = {
  id: string;
  created_at: string;
  kind: string;
  name: string;
  company: string;
  email: string;
  website: string | null;
  notes: string | null;
};

type Payload = {
  error?: string;
  submissions?: Submission[];
  claims?: Claim[];
  subscribers?: Subscriber[];
  partners?: Partner[];
  clicks?: number;
  rfqs?: number;
  topClicks?: { shop_slug: string; n: number }[];
};

function when(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toISOString().slice(0, 16).replace("T", " ");
}

function safeHref(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") return url.toString();
  } catch {
    return null;
  }
  return null;
}

export function DeskClient() {
  const [token, setToken] = useState("");
  const [status, setStatus] = useState("");
  const [bad, setBad] = useState(false);
  const [pending, setPending] = useState(false);
  const [submissions, setSubmissions] = useState<Submission[] | null>(null);
  const [claims, setClaims] = useState<Claim[] | null>(null);
  const [subscribers, setSubscribers] = useState<Subscriber[] | null>(null);
  const [partners, setPartners] = useState<Partner[] | null>(null);
  const [clicks, setClicks] = useState(0);
  const [rfqs, setRfqs] = useState(0);
  const [topClicks, setTopClicks] = useState<{ shop_slug: string; n: number }[]>([]);

  async function post(review?: { kind: "submission" | "claim"; id: string; status: "approved" | "rejected" }) {
    setPending(true);
    setBad(false);
    setStatus("");
    try {
      const response = await fetch("/api/desk", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(review ? { token, review } : { token }),
      });
      const payload = (await response.json().catch(() => null)) as Payload | null;
      if (!response.ok || !payload?.submissions || !payload.claims || !payload.subscribers || !payload.partners) {
        setBad(true);
        setStatus(payload?.error || "Could not open the ledger.");
        return;
      }
      setSubmissions(payload.submissions);
      setClaims(payload.claims);
      setSubscribers(payload.subscribers);
      setPartners(payload.partners);
      setClicks(payload.clicks ?? 0);
      setRfqs(payload.rfqs ?? 0);
      setTopClicks(payload.topClicks ?? []);
      const pendingShops = payload.submissions.filter((row) => row.status === "pending").length;
      const pendingClaims = payload.claims.filter((row) => row.status === "pending").length;
      setStatus(`${pendingShops} pending filings · ${pendingClaims} pending claims · ${payload.subscribers.length} dispatch rows · ${payload.partners.length} partner inquiries · ${payload.clicks ?? 0} outbound clicks · ${payload.rfqs ?? 0} RFQ packets`);
    } catch {
      setBad(true);
      setStatus("Could not open the ledger.");
    } finally {
      setPending(false);
    }
  }

  const pendingSubmissions = submissions?.filter((row) => row.status === "pending") ?? [];
  const pendingClaims = claims?.filter((row) => row.status === "pending") ?? [];
  const decided = [
    ...(submissions ?? []).filter((row) => row.status !== "pending").map((row) => ({ id: `s-${row.id}`, line: `${row.status} filing · ${row.shop_name}` })),
    ...(claims ?? []).filter((row) => row.status !== "pending").map((row) => ({ id: `c-${row.id}`, line: `${row.status} claim · ${row.shop_id}` })),
  ];

  return (
    <div className="desk">
      <header className="titleblock">
        <div>
          <span className="tb-k">Doc</span>
          <span className="tb-v">LQ-00</span>
        </div>
        <div className="tb-title">
          <h1>LEDGER</h1>
          <p className="lede">
            Pending filings and claims. Approving a filing marks the queue. It does not write a public shop row. Approving a claim shows Claimed & Verified and leaves the published spec alone.
          </p>
        </div>
        <div className="tb-meta">
          <div>
            <span className="tb-k">Rev</span>
            <span className="tb-v">18 DEC 2026</span>
          </div>
        </div>
      </header>
      <form
        className="token-row"
        onSubmit={(event) => {
          event.preventDefault();
          void post();
        }}
        style={{ marginTop: 16 }}
      >
        <label className="sr-only" htmlFor="desk-token">
          Desk token
        </label>
        <input
          id="desk-token"
          type="password"
          autoComplete="current-password"
          value={token}
          onChange={(event) => setToken(event.target.value)}
          placeholder="Desk token"
        />
        <button className="btn btn-signal" type="submit" disabled={pending}>
          {pending ? "Opening" : "Open"}
        </button>
      </form>
      <p className="fine" style={{ marginTop: 8 }}>
        The token is LOWMOQ_DESK_TOKEN, or SHORTRUN_DESK_TOKEN if that is the one set. Copy it from the app secrets card. It is not stored in the page.
      </p>
      {status ? (
        <p className={bad ? "status bad" : "status"} role="status">
          {status}
        </p>
      ) : null}

      {submissions ? (
        <section className="desk-block">
          <h2 className="kicker">Lead counts</h2>
          <p>
            {clicks} outbound clicks · {rfqs} RFQ packets
          </p>
          {topClicks.length ? (
            <ul>
              {topClicks.map((row) => (
                <li key={row.shop_slug}>
                  {row.shop_slug}: {row.n}
                </li>
              ))}
            </ul>
          ) : (
            <p className="fine">No outbound clicks logged yet.</p>
          )}
        </section>
      ) : null}

      {submissions ? (
        <section className="desk-block">
          <h2 className="kicker">Pending submissions</h2>
          {pendingSubmissions.length === 0 ? (
            <p>No pending filings.</p>
          ) : (
            <table className="desk-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Shop</th>
                  <th>Spec</th>
                  <th>Contact</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {pendingSubmissions.map((row) => {
                  const href = safeHref(row.website);
                  return (
                    <tr key={row.id}>
                      <td className="mono" data-label="When">{when(row.created_at)}</td>
                      <td data-label="Shop">
                        {row.shop_name}
                        {href ? (
                          <>
                            <br />
                            <a href={href} rel="noreferrer">
                              {href}
                            </a>
                          </>
                        ) : null}
                      </td>
                      <td data-label="Spec">
                        {[row.city, row.state_code || row.region].filter(Boolean).join(", ")}
                        {row.processes ? (
                          <>
                            <br />
                            {row.processes}
                          </>
                        ) : null}
                        {row.min_moq ? (
                          <>
                            <br />
                            MOQ {row.min_moq}
                          </>
                        ) : null}
                        {row.lead_time ? (
                          <>
                            <br />
                            {row.lead_time}
                          </>
                        ) : null}
                        {row.note ? (
                          <>
                            <br />
                            {row.note}
                          </>
                        ) : null}
                      </td>
                      <td data-label="Contact">{row.contact_email}</td>
                      <td className="desk-actions">
                        <button type="button" className="btn" disabled={pending} onClick={() => void post({ kind: "submission", id: row.id, status: "approved" })}>
                          Approve
                        </button>
                        <button type="button" className="btn" disabled={pending} onClick={() => void post({ kind: "submission", id: row.id, status: "rejected" })}>
                          Reject
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>
      ) : null}

      {claims ? (
        <section className="desk-block">
          <h2 className="kicker">Pending claims</h2>
          {pendingClaims.length === 0 ? (
            <p>No pending claims.</p>
          ) : (
            <table className="desk-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Shop</th>
                  <th>Claim</th>
                  <th>Contact</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {pendingClaims.map((row) => (
                  <tr key={row.id}>
                    <td className="mono" data-label="When">{when(row.created_at)}</td>
                    <td data-label="Shop">{row.shop_id}</td>
                    <td data-label="Claim">
                      {row.claimant_name} · {row.role}
                      {row.domain_note ? (
                        <>
                          <br />
                          {row.domain_note}
                        </>
                      ) : null}
                      {row.spec_update ? (
                        <>
                          <br />
                          {row.spec_update}
                        </>
                      ) : null}
                      {row.sweet_spot ? (
                        <>
                          <br />
                          {row.sweet_spot}
                        </>
                      ) : null}
                    </td>
                    <td data-label="Contact">{row.email}</td>
                    <td className="desk-actions">
                      <button type="button" className="btn" disabled={pending} onClick={() => void post({ kind: "claim", id: row.id, status: "approved" })}>
                        Approve
                      </button>
                      <button type="button" className="btn" disabled={pending} onClick={() => void post({ kind: "claim", id: row.id, status: "rejected" })}>
                        Reject
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      ) : null}

      {decided.length ? (
        <section className="desk-block">
          <h2 className="kicker">Decided</h2>
          <ul>
            {decided.slice(0, 40).map((row) => (
              <li key={row.id}>{row.line}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {subscribers ? (
        <section className="desk-block">
          <h2 className="kicker">Dispatch · {subscribers.length}</h2>
          {subscribers.length === 0 ? (
            <p>No signups yet.</p>
          ) : (
            <table className="desk-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Email</th>
                  <th>Page</th>
                </tr>
              </thead>
              <tbody>
                {subscribers.map((row) => (
                  <tr key={row.id}>
                    <td className="mono" data-label="When">{when(row.created_at)}</td>
                    <td data-label="Email">{row.email}</td>
                    <td data-label="Page">{row.source_path || "/"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      ) : null}

      {partners ? (
        <section className="desk-block">
          <h2 className="kicker">Partners · {partners.length}</h2>
          {partners.length === 0 ? (
            <p>No partner inquiries yet.</p>
          ) : (
            <table className="desk-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Kind</th>
                  <th>Company</th>
                  <th>Contact</th>
                </tr>
              </thead>
              <tbody>
                {partners.map((row) => (
                  <tr key={row.id}>
                    <td className="mono" data-label="When">{when(row.created_at)}</td>
                    <td data-label="Kind">{row.kind}</td>
                    <td data-label="Company">
                      {row.company}
                      <br />
                      {row.name}
                    </td>
                    <td data-label="Contact">
                      {row.email}
                      {row.website ? (
                        <>
                          <br />
                          {row.website}
                        </>
                      ) : null}
                      {row.notes ? (
                        <>
                          <br />
                          {row.notes}
                        </>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      ) : null}
    </div>
  );
}
