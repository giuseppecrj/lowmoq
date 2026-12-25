#!/usr/bin/env python3
"""Build dry-run LOWMOQ RFQ bundles. Never sends email or submits forms."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import shutil
import subprocess
import sys
import urllib.error
import urllib.request
import zipfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

import lowmoq_preflight as preflight  # noqa: E402

API_SHOP = "https://lowmoq.org/api/shops/{slug}"
SHOP_PAGE = "https://lowmoq.org/shop/{slug}"
USER_AGENT = "lowmoq-skill/1.0"

FORMAT_CANON = {
    "stp": "step",
    "step": "step",
    "igs": "iges",
    "iges": "iges",
    "x_t": "parasolid",
    "xt": "parasolid",
    "x-t": "parasolid",
    "x_b": "parasolid",
    "parasolid": "parasolid",
    "sldprt": "sldprt",
    "stl": "stl",
    "obj": "obj",
    "3mf": "3mf",
    "dxf": "dxf",
    "dwg": "dwg",
    "pdf": "pdf",
    "ai": "ai",
    "sat": "sat",
    "gerber": "gerber",
    "gbr": "gerber",
    "gtl": "gerber",
    "gbl": "gerber",
    "drl": "gerber",
    "bom": "bom",
    "cpl": "cpl",
}

PROCESS_SUBSYSTEMS = {
    "cnc-machining": ("cnc-machining", "drawings"),
    "3d-printing": ("3d-printing", "drawings"),
    "sheet-metal": ("sheet-metal", "drawings"),
    "laser-cutting": ("sheet-metal", "drawings"),
    "waterjet": ("sheet-metal", "drawings"),
    "stamping": ("sheet-metal", "drawings"),
    "photochemical": ("sheet-metal", "drawings"),
    "metal-fabrication": ("sheet-metal", "cnc-machining", "drawings"),
    "pcb": ("pcb", "drawings"),
    "anodizing": ("cnc-machining", "sheet-metal", "drawings"),
    "injection-molding": ("cnc-machining", "drawings"),
    "casting": ("cnc-machining", "drawings"),
}


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(65536), b""):
            digest.update(chunk)
    return digest.hexdigest()


def git_head(repo: Path) -> str:
    try:
        result = subprocess.run(
            ["git", "-C", str(repo), "rev-parse", "HEAD"],
            check=False,
            capture_output=True,
            text=True,
        )
    except OSError:
        return ""
    if result.returncode != 0:
        return ""
    return result.stdout.strip()


def canon_format(value: str) -> str:
    key = value.strip().lower().lstrip(".").replace(" ", "")
    return FORMAT_CANON.get(key, key)


def file_format(rel: str) -> str:
    path = Path(rel)
    name = path.name
    if preflight.is_bom(name):
        return "bom"
    if preflight.is_cpl(name):
        return "cpl"
    parts = {part.lower() for part in path.parts[:-1]}
    if "gerbers" in parts:
        return "gerber"
    return canon_format(path.suffix)


def parse_quantity(value: str | None) -> int | None:
    if not value:
        return None
    numbers = [int(float(match)) for match in re.findall(r"\d+(?:\.\d+)?", value)]
    positives = [item for item in numbers if item > 0]
    return min(positives) if positives else None


def load_shop_json(path: Path) -> dict[str, Any]:
    data = json.loads(path.read_text(encoding="utf-8"))
    if isinstance(data, dict) and isinstance(data.get("shop"), dict):
        return data["shop"]
    if isinstance(data, dict):
        return data
    raise ValueError("shop JSON must be an object")


def fetch_shop(slug: str) -> dict[str, Any]:
    url = API_SHOP.format(slug=slug)
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        raise RuntimeError(f"Shop fetch failed for {slug}: HTTP {exc.code}") from exc
    except urllib.error.URLError as exc:
        raise RuntimeError(f"Shop fetch failed for {slug}: {exc.reason}") from exc
    if isinstance(payload, dict) and isinstance(payload.get("shop"), dict):
        return payload["shop"]
    if isinstance(payload, dict) and payload.get("slug"):
        return payload
    raise RuntimeError(f"Shop fetch for {slug} did not return a shop object.")


def shop_slug(shop: dict[str, Any]) -> str:
    slug = shop.get("slug") or shop.get("id")
    if not isinstance(slug, str) or not slug.strip():
        raise ValueError("Shop record is missing slug.")
    return slug.strip()


def select_files(
    repo: Path,
    report: dict[str, Any],
    shop: dict[str, Any],
    process: str | None,
) -> tuple[str, list[str]]:
    files = report["files"]
    shop_processes = [preflight.canon_process(str(item)) for item in shop.get("processes") or []]
    requested = preflight.canon_process(process) if process else ""
    detected = list((report.get("subsystems") or {}).keys())

    if requested:
        matched_process = requested
    else:
        overlap = [item for item in shop_processes if item in detected or item in PROCESS_SUBSYSTEMS]
        if overlap:
            matched_process = overlap[0]
        elif detected:
            matched_process = detected[0]
        elif shop_processes:
            matched_process = shop_processes[0]
        else:
            matched_process = "cnc-machining"

    keys = PROCESS_SUBSYSTEMS.get(matched_process, (matched_process, "drawings"))
    selected: list[str] = []
    for key in keys:
        if key == "drawings":
            selected.extend(files.get("drawings") or [])
        elif key == "cnc-machining":
            selected.extend(files.get("cnc") or [])
        elif key == "3d-printing":
            selected.extend(files.get("mesh") or [])
        elif key == "sheet-metal":
            selected.extend(files.get("sheet") or [])
        elif key == "pcb":
            selected.extend(files.get("pcb") or [])
    selected = sorted(set(selected))

    accepted = [str(item) for item in (shop.get("acceptedFormats") or []) if str(item).strip()]
    if accepted:
        allowed = {canon_format(item) for item in accepted}
        # CPL is required for assembly even when a shop lists BOM/Gerber only.
        if "bom" in allowed:
            allowed.add("cpl")
        selected = [rel for rel in selected if file_format(rel) in allowed]
    return matched_process, selected


def constraint_issues(
    shop: dict[str, Any],
    selected: list[str],
    quantity: str | None,
) -> tuple[list[str], list[str]]:
    failures: list[str] = []
    warnings: list[str] = []
    accepted = [str(item) for item in (shop.get("acceptedFormats") or []) if str(item).strip()]
    if accepted and not selected:
        failures.append(
            "No repo files match this shop's acceptedFormats: " + ", ".join(accepted) + "."
        )
    elif not accepted:
        warnings.append("Shop acceptedFormats are unpublished. Confirm file types before sending.")

    qty = parse_quantity(quantity)
    published = shop.get("publishedMoq")
    if published is None:
        warnings.append("publishedMoq is null. The shop did not print a piece floor; ask before sending.")
    elif qty is None:
        warnings.append("Quantity is missing, so the published minimum cannot be checked.")
    elif isinstance(published, int) and qty < published:
        failures.append(f"Quantity {qty} is below the shop published minimum of {published}.")

    quote_method = shop.get("quoteMethod")
    rfq_email = shop.get("rfqEmail")
    website = shop.get("websiteUrl")
    if quote_method in {"email-only", "email-and-form"} and not rfq_email:
        failures.append("Shop quoteMethod expects email, but rfqEmail is missing.")
    if quote_method in {"web-form", "instant-quote"} and not website:
        failures.append("Shop quoteMethod expects a web quote path, but websiteUrl is missing.")
    if not quote_method and not rfq_email and not website:
        failures.append("Shop has no quoteMethod, rfqEmail, or websiteUrl.")
    elif not quote_method:
        warnings.append("quoteMethod is unpublished. Confirm how the shop takes RFQs.")
    if shop.get("kind") == "network":
        warnings.append("This listing is a network, not a direct floor.")
    return failures, warnings


def idempotency_key(
    repo: Path,
    selected: list[str],
    slug: str,
    quantity: str,
    material: str,
    finish: str,
) -> str:
    lines = [git_head(repo)]
    for rel in selected:
        lines.append(rel)
        lines.append(sha256_file(repo / rel))
    lines.extend([slug, quantity, material, finish])
    return sha256_bytes("\n".join(lines).encode("utf-8"))


def write_zip(zip_path: Path, repo: Path, selected: list[str]) -> None:
    if zip_path.exists():
        zip_path.unlink()
    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for rel in selected:
            archive.write(repo / rel, arcname=rel)


def email_markdown(
    shop: dict[str, Any],
    process: str,
    quantity: str,
    material: str,
    finish: str,
    lead_time: str,
    selected: list[str],
) -> str:
    name = str(shop.get("name") or shop_slug(shop))
    rfq_email = shop.get("rfqEmail") or ""
    quote_method = shop.get("quoteMethod") or "unpublished"
    website = shop.get("websiteUrl") or ""
    to_line = rfq_email if rfq_email else "(no verified rfqEmail)"
    subject_bits = ["RFQ", name, process, f"{quantity} pcs" if quantity else ""]
    subject = " · ".join(bit for bit in subject_bits if bit)
    file_line = ", ".join(selected) if selected else "(no matching files)"
    intake = []
    if rfq_email:
        intake.append(f"Email {rfq_email}.")
    if quote_method in {"web-form", "instant-quote", "email-and-form"} and website:
        intake.append(f"Quote path: {website}")
    if not intake:
        intake.append("Confirm the shop quote path on the listing before sending.")
    body = [
        f"To: {to_line}",
        f"Subject: {subject}",
        "",
        f"Please quote this job for {name}.",
        "",
        f"Process: {process}",
        f"Quantity: {quantity}",
        f"Material / finish: {' / '.join(part for part in (material, finish) if part)}",
        f"Target lead time: {lead_time}",
        f"Files: {file_line}",
        "",
        "Quote intake:",
        *intake,
        "",
        "Found via lowmoq.org",
        "",
        "DRY RUN. A human must review and send this RFQ. Do not submit automatically.",
        "",
    ]
    return "\n".join(body)


def existing_key(manifest_path: Path) -> str | None:
    if not manifest_path.is_file():
        return None
    try:
        data = json.loads(manifest_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return None
    key = data.get("idempotency_key")
    return key if isinstance(key, str) else None


def build_one(
    repo: Path,
    shop: dict[str, Any],
    report: dict[str, Any],
    *,
    process: str | None,
    quantity: str,
    material: str,
    finish: str,
    lead_time: str,
    allow_warnings: bool,
    out_root: Path,
) -> dict[str, Any]:
    slug = shop_slug(shop)
    matched_process, selected = select_files(repo, report, shop, process)
    failures, warnings = constraint_issues(shop, selected, quantity)
    warnings.extend(
        row["message"] for row in report.get("checks") or [] if row.get("status") == "WARN"
    )
    if failures and not allow_warnings:
        return {
            "slug": slug,
            "status": "FAIL",
            "failures": failures,
            "warnings": warnings,
            "bundle": None,
            "unchanged": False,
        }
    if failures and allow_warnings:
        warnings.extend(failures)
        failures = []

    key = idempotency_key(repo, selected, slug, quantity, material, finish)
    bundle = out_root / slug
    manifest_path = bundle / "manifest.json"
    if existing_key(manifest_path) == key:
        return {
            "slug": slug,
            "status": "UNCHANGED",
            "failures": [],
            "warnings": warnings,
            "bundle": str(bundle),
            "unchanged": True,
            "idempotency_key": key,
            "process": matched_process,
        }

    if bundle.exists():
        shutil.rmtree(bundle)
    attachments = bundle / "attachments"
    attachments.mkdir(parents=True)

    file_rows = []
    for rel in selected:
        source = repo / rel
        target = attachments / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, target)
        file_rows.append({"path": rel, "sha256": sha256_file(source), "bytes": source.stat().st_size})

    zip_name = f"{slug}-rfq-files.zip"
    write_zip(bundle / zip_name, repo, selected)

    manifest = {
        "dry_run": True,
        "idempotency_key": key,
        "shop": {
            "slug": slug,
            "name": shop.get("name"),
            "kind": shop.get("kind"),
            "processes": shop.get("processes") or [],
            "publishedMoq": shop.get("publishedMoq"),
            "rfqEmail": shop.get("rfqEmail"),
            "acceptedFormats": shop.get("acceptedFormats") or [],
            "quoteMethod": shop.get("quoteMethod"),
            "websiteUrl": shop.get("websiteUrl"),
            "lowmoqUrl": shop.get("lowmoqUrl") or SHOP_PAGE.format(slug=slug),
        },
        "matchedProcess": matched_process,
        "quantity": quantity or None,
        "material": material or None,
        "finish": finish or None,
        "leadTime": lead_time or None,
        "files": file_rows,
        "warnings": warnings,
        "timestamp": datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z"),
        "lowmoqUrl": SHOP_PAGE.format(slug=slug),
        "zip": zip_name,
    }
    manifest_path.write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    (bundle / "email.md").write_text(
        email_markdown(shop, matched_process, quantity, material, finish, lead_time, selected),
        encoding="utf-8",
    )
    return {
        "slug": slug,
        "status": "WROTE",
        "failures": [],
        "warnings": warnings,
        "bundle": str(bundle),
        "unchanged": False,
        "idempotency_key": key,
        "process": matched_process,
        "files": selected,
    }


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Write dry-run LOWMOQ RFQ bundles. Never sends.")
    parser.add_argument("--repo", default=".", help="Hardware repo directory (default: .)")
    parser.add_argument("--shop", action="append", dest="shops", required=True, help="Shop slug (repeatable)")
    parser.add_argument("--shop-json", help="Offline shop JSON for a single --shop")
    parser.add_argument("--preflight", help="Path to lowmoq_preflight.py --json output")
    parser.add_argument("--process", help="Process id for this bundle")
    parser.add_argument("--quantity", help="Requested quantity")
    parser.add_argument("--material", help="Material or alloy")
    parser.add_argument("--finish", help="Finish")
    parser.add_argument("--lead-time", dest="lead_time", help="Target lead time")
    parser.add_argument("--out", help="Output directory (default: <repo>/rfq)")
    parser.add_argument("--allow-warnings", action="store_true", help="Write bundles even if shop constraints fail")
    parser.add_argument("--dry-run", action="store_true", default=True, help="Required. Bundles are never sent.")
    parser.add_argument("--json", action="store_true", help="Emit machine-readable JSON")
    parser.add_argument("--send", action="store_true", help=argparse.SUPPRESS)
    return parser.parse_args(argv)


def load_report(args: argparse.Namespace, repo: Path) -> dict[str, Any]:
    if args.preflight:
        data = json.loads(Path(args.preflight).read_text(encoding="utf-8"))
        if not isinstance(data, dict):
            raise ValueError("preflight JSON must be an object")
        return data
    return preflight.run_preflight(
        repo,
        process=args.process,
        material=args.material,
        finish=args.finish,
        quantity=args.quantity,
        lead_time=args.lead_time,
    )


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    if args.send:
        sys.stderr.write("Refusing to send. This skill only writes dry-run bundles for a human to review.\n")
        return 1
    repo = Path(args.repo).resolve()
    if not repo.is_dir():
        sys.stderr.write(f"Repo directory not found: {repo}\n")
        return 1
    if args.shop_json and len(args.shops) != 1:
        sys.stderr.write("--shop-json requires exactly one --shop.\n")
        return 1

    try:
        report = load_report(args, repo)
    except (OSError, ValueError, json.JSONDecodeError) as exc:
        sys.stderr.write(f"Could not read pre-flight output: {exc}\n")
        return 1

    if report.get("status") == "FAIL":
        sys.stderr.write("Pre-flight status is FAIL. Fix the repo before building RFQ bundles.\n")
        return 1

    config = report.get("config") or {}
    quantity = (args.quantity or config.get("quantity") or "") or ""
    material = (args.material or config.get("material") or "") or ""
    finish = (args.finish or config.get("finish") or "") or ""
    lead_time = (args.lead_time or config.get("leadTime") or "") or ""
    out_root = Path(args.out).resolve() if args.out else repo / "rfq"

    results = []
    failed = False
    for slug in args.shops:
        try:
            shop = load_shop_json(Path(args.shop_json)) if args.shop_json else fetch_shop(slug)
        except (OSError, ValueError, RuntimeError, json.JSONDecodeError) as exc:
            sys.stderr.write(f"{exc}\n")
            failed = True
            results.append({"slug": slug, "status": "FAIL", "failures": [str(exc)], "warnings": [], "bundle": None})
            continue
        result = build_one(
            repo,
            shop,
            report,
            process=args.process,
            quantity=str(quantity),
            material=str(material),
            finish=str(finish),
            lead_time=str(lead_time),
            allow_warnings=args.allow_warnings,
            out_root=out_root,
        )
        results.append(result)
        if result["status"] == "FAIL":
            failed = True

    payload = {"dry_run": True, "results": results}
    if args.json:
        sys.stdout.write(json.dumps(payload, indent=2, sort_keys=True) + "\n")
    else:
        sys.stdout.write("LOWMOQ RFQ bundles (dry_run). Do not send automatically.\n")
        sys.stdout.write(f"{'shop':<24} {'status':<10} bundle\n")
        for result in results:
            sys.stdout.write(
                f"{result['slug']:<24} {result['status']:<10} {result.get('bundle') or '-'}\n"
            )
            for item in result.get("failures") or []:
                sys.stdout.write(f"  FAIL  {item}\n")
            for item in result.get("warnings") or []:
                sys.stdout.write(f"  WARN  {item}\n")
        sys.stdout.write("Stop here. A human reviews the comparison and sends any RFQ.\n")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
