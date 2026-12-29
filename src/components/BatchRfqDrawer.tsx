"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { OutboundLink } from "@/components/OutboundLink";
import { trackRfqMailto } from "@/components/RfqMailto";
import { shops } from "@/data/shops";
import {
  EMPTY_BATCH_DRAFT,
  FILE_KINDS,
  buildBatchRfqEmail,
  buildShortlistMarkdown,
  checkShopConstraints,
  formatBatchEmail,
  inferBatchProcess,
  isFileKind,
  runBatchPreflight,
  type BatchRfqDraft,
  type FileKindId,
} from "@/lib/batch-rfq";
import { readBatchDraft, writeBatchDraft } from "@/lib/batch-select";
import { PROCESSES, processFromSlug, processMeta, type ProcessId, type Shop } from "@/lib/catalog";

function restoreDraft(raw: unknown): BatchRfqDraft {
  if (!raw || typeof raw !== "object") return EMPTY_BATCH_DRAFT;
  const record = raw as Partial<BatchRfqDraft>;
  const files = Array.isArray(record.files) ? record.files.filter((item): item is FileKindId => typeof item === "string" && isFileKind(item)) : [];
  return {
    process: typeof record.process === "string" ? record.process : "",
    quantity: typeof record.quantity === "string" ? record.quantity : "",
    material: typeof record.material === "string" ? record.material : "",
    files,
    tightCallouts: record.tightCallouts === true,
    leadTime: typeof record.leadTime === "string" ? record.leadTime : "",
    notes: typeof record.notes === "string" ? record.notes : "",
  };
}

function processFromPath(pathname: string): string {
  const match = pathname.match(/^\/process\/([^/]+)$/);
  if (!match) return "";
  return processFromSlug(match[1] ?? "") ?? "";
}

export function BatchRfqDrawer({
  selected,
  pathname,
}: {
  selected: Shop[];
  pathname: string;
}) {
  const [draft, setDraft] = useState<BatchRfqDraft>(EMPTY_BATCH_DRAFT);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState("");
  const [bad, setBad] = useState(false);
  const [email, setEmail] = useState("");
  const [trap, setTrap] = useState("");
  const [saveStatus, setSaveStatus] = useState("");
  const [saveBad, setSaveBad] = useState(false);
  const [saving, setSaving] = useState(false);

  const selectedKey = selected.map((shop) => shop.id).join(",");

  useEffect(() => {
    const saved = restoreDraft(readBatchDraft());
    const preferred = processFromPath(pathname) || saved.process;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restore the saved batch RFQ draft
    setDraft({
      ...saved,
      process: inferBatchProcess(selected, preferred) || saved.process,
    });
    setReady(true);
    // selectedKey is the stable identity of the shop list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, selectedKey]);

  useEffect(() => {
    if (ready) writeBatchDraft(draft);
  }, [draft, ready]);

  const preflight = useMemo(() => runBatchPreflight(draft), [draft]);
  const shopChecks = useMemo(() => selected.map((shop) => ({ shop, check: checkShopConstraints(shop, draft), email: buildBatchRfqEmail(shop, draft) })), [selected, draft]);
  const processChoices = useMemo(() => {
    const ids = new Set<ProcessId>();
    for (const shop of selected) {
      for (const id of shop.processes) ids.add(id);
    }
    const listed = PROCESSES.filter((item) => ids.has(item.id));
    return listed.length ? listed : [...PROCESSES];
  }, [selected]);

  function patch(partial: Partial<BatchRfqDraft>) {
    setDraft((current) => ({ ...current, ...partial }));
  }

  function toggleFile(id: FileKindId) {
    setDraft((current) => ({
      ...current,
      files: current.files.includes(id) ? current.files.filter((item) => item !== id) : [...current.files, id],
    }));
  }

  async function copy(text: string, ok = "Copied.") {
    try {
      await navigator.clipboard.writeText(text);
      setStatus(ok);
      setBad(false);
    } catch {
      setStatus("Select the text and copy it.");
      setBad(true);
    }
  }

  function download() {
    const markdown = buildShortlistMarkdown(selected, draft);
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "lowmoq-batch-rfq.md";
    link.click();
    URL.revokeObjectURL(url);
    setStatus("Shortlist downloaded.");
    setBad(false);
  }

  async function saveEmail(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setSaveBad(false);
    setSaveStatus("");
    try {
      const response = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, sourcePath: pathname.slice(0, 200), company_fax: trap }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setSaveBad(true);
        setSaveStatus(payload?.error || "Could not save the email. It is still here. Try again.");
        return;
      }
      setEmail("");
      setSaveStatus("Saved for weekly US shop notes. This does not email the shortlist.");
    } catch {
      setSaveBad(true);
      setSaveStatus("Could not save the email. It is still here. Try again.");
    } finally {
      setSaving(false);
    }
  }

  const allText = shopChecks.map((row) => formatBatchEmail(row.email)).join("\n\n---\n\n");

  return (
    <div className="batch-rfq">
      <p className="fine">Enter the part once. LOWMOQ drafts a shop-ready note for each selected listing. Nothing is emailed for you.</p>
      <p className="fine">
        Rather have us find the shops? <Link href="/sourcing">Get a shortlist for $149</Link>.
      </p>

      <div className="rfq-grid">
        <label>
          <span>Process</span>
          <select value={draft.process} onChange={(event) => patch({ process: event.target.value })}>
            <option value="">Select</option>
            {processChoices.map((process) => (
              <option key={process.id} value={process.id}>
                {process.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Quantity</span>
          <input
            inputMode="numeric"
            value={draft.quantity}
            placeholder="e.g. 5"
            onChange={(event) => patch({ quantity: event.target.value })}
          />
        </label>
        <label>
          <span>Material / alloy</span>
          <input
            value={draft.material}
            placeholder="e.g. 6061-T6 aluminum"
            onChange={(event) => patch({ material: event.target.value })}
          />
        </label>
        <label>
          <span>Target lead time <span className="optional">optional</span></span>
          <input
            value={draft.leadTime}
            placeholder="2 weeks"
            onChange={(event) => patch({ leadTime: event.target.value })}
          />
        </label>
      </div>

      <fieldset className="batch-files">
        <legend>File types on hand</legend>
        <div className="batch-file-chips">
          {FILE_KINDS.map((kind) => (
            <button
              key={kind.id}
              type="button"
              className="chip"
              aria-pressed={draft.files.includes(kind.id)}
              onClick={() => toggleFile(kind.id)}
            >
              {kind.label}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="check batch-callouts">
        <input
          type="checkbox"
          checked={draft.tightCallouts}
          onChange={() => patch({ tightCallouts: !draft.tightCallouts })}
        />
        <span>Tight tolerances / anodizing / masking</span>
      </label>

      <label className="rfq-notes">
        <span>Notes <span className="optional">optional</span></span>
        <textarea value={draft.notes} onChange={(event) => patch({ notes: event.target.value })} rows={3} />
      </label>

      <section className="batch-checks" aria-live="polite">
        <p className="kicker">Pre-flight · {preflight.status}</p>
        <ul>
          {preflight.checks.map((row) => (
            <li key={row.id} className={row.status === "PASS" ? "batch-check pass" : row.status === "FAIL" ? "batch-check fail" : "batch-check warn"}>
              <span className="batch-check-status">{row.status}</span>
              <span>{row.message}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="batch-toolbar">
        <button type="button" className="btn" onClick={() => void copy(allText, "Copied all drafts.")}>
          Copy all
        </button>
        <button type="button" className="btn" onClick={download}>
          Download shortlist (.md)
        </button>
      </div>

      {shopChecks.map(({ shop, check, email: mail }) => (
        <article key={shop.id} className="batch-shop">
          <header className="batch-shop-head">
            <h3>{shop.name}</h3>
            <span className={check.badge === "Ready" ? "batch-badge" : check.badge === "Check warnings" ? "batch-badge warn" : "batch-badge fail"}>
              {check.badge}
            </span>
          </header>
          {check.failures.length || check.warnings.length ? (
            <ul className="batch-shop-issues">
              {check.failures.map((item) => (
                <li key={item}>{item}</li>
              ))}
              {check.warnings.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="fine">
              {shop.processes.map((id) => processMeta(id).label).join(" · ")}
              {check.publishedMoq != null ? ` · Published minimum ${check.publishedMoq}` : " · Minimum not published"}
            </p>
          )}
          <dl className="batch-mail">
            <div>
              <dt>To</dt>
              <dd>{mail.to || "No verified RFQ email"}</dd>
            </div>
            <div>
              <dt>Subject</dt>
              <dd>{mail.subject}</dd>
            </div>
          </dl>
          <pre className="checklist">{mail.body}</pre>
          <div className="shop-actions">
            <button type="button" className="btn" onClick={() => void copy(formatBatchEmail(mail))}>
              Copy email
            </button>
            {mail.mailtoUrl ? (
              <a className="btn" href={mail.mailtoUrl} onClick={() => trackRfqMailto(shop.id, mail.mailtoUrl)}>
                Open in mail app
              </a>
            ) : null}
            {mail.quoteUrl ? (
              <OutboundLink className="btn" shopSlug={shop.id} href={mail.quoteUrl}>
                Open quote portal
              </OutboundLink>
            ) : null}
          </div>
        </article>
      ))}

      {status ? (
        <p className={bad ? "status bad" : "status"} role="status">
          {status}
        </p>
      ) : null}

      <form className="batch-save" onSubmit={(event) => void saveEmail(event)}>
        <p className="kicker">Save my email for US small-batch shop updates</p>
        <p className="fine">Optional. Stores the address for the weekly notes. It does not send this shortlist.</p>
        <div className="row-form">
          <label className="sr-only" htmlFor="batch-rfq-email">
            Email
          </label>
          <input
            id="batch-rfq-email"
            type="email"
            autoComplete="email"
            placeholder="Email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <button className="btn" type="submit" disabled={saving || !email.trim()}>
            {saving ? "Saving" : "Save email"}
          </button>
        </div>
        <label className="hp">
          Leave blank
          <input tabIndex={-1} autoComplete="off" value={trap} onChange={(event) => setTrap(event.target.value)} />
        </label>
        {saveStatus ? (
          <p className={saveBad ? "status bad" : "status"} role="status">
            {saveStatus}
          </p>
        ) : null}
      </form>
    </div>
  );
}

export function shopsFromSelection(ids: string[]): Shop[] {
  return ids.map((id) => shops.find((shop) => shop.id === id)).filter((shop) => shop != null);
}
