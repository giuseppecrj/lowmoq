#!/usr/bin/env python3
"""Deterministic hardware-repo pre-flight for LOWMOQ quoting."""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from pathlib import Path
from typing import Any

SKIP_DIRS = {
    ".git",
    ".hg",
    ".svn",
    ".next",
    ".venv",
    ".wrangler",
    ".vinext",
    ".cloudflare",
    ".pglite",
    "__pycache__",
    "node_modules",
    "dist",
    "coverage",
    "rfq",
    "venv",
}

CNC_EXTS = {".step", ".stp", ".igs", ".iges", ".x_t", ".x_b"}
MESH_EXTS = {".stl", ".3mf", ".obj"}
SHEET_EXTS = {".dxf", ".dwg"}
PCB_EXTS = {".kicad_pcb", ".kicad_pro", ".kicad_sch", ".gbr", ".gtl", ".gbl", ".drl"}
CAD_ZERO_EXTS = CNC_EXTS | MESH_EXTS | SHEET_EXTS | PCB_EXTS | {".pdf"}

PROCESS_ALIASES = {
    "cnc": "cnc-machining",
    "cnc-machining": "cnc-machining",
    "machining": "cnc-machining",
    "3d-printing": "3d-printing",
    "3dprinting": "3d-printing",
    "additive": "3d-printing",
    "sheet-metal": "sheet-metal",
    "sheetmetal": "sheet-metal",
    "laser": "laser-cutting",
    "laser-cutting": "laser-cutting",
    "waterjet": "waterjet",
    "pcb": "pcb",
    "pcb-assembly": "pcb",
    "pcba": "pcb",
    "electronics": "pcb",
    "anodizing": "anodizing",
    "finishing": "anodizing",
}

TIGHT_RE = re.compile(
    r"""
    (?:±|\+/-|\+-)\s*0*\.001\s*(?:\"|in(?:ch(?:es)?)?)
    |(?:±|\+/-|\+-)\s*0*\.025\s*mm
    |\bgd\s*&\s*t\b
    |\bgdt\b
    |\bgeometric\s+dimension
    |\b(?:thread|threads|threaded|tapped|taps?)\b
    |\banodiz
    |\bmasking\b
    |\bmask(?:ed|s)?\b
    """,
    re.IGNORECASE | re.VERBOSE,
)


def canon_process(value: str) -> str:
    key = value.strip().lower().replace("_", "-").replace(" ", "-")
    return PROCESS_ALIASES.get(key, key)


def relposix(path: Path, root: Path) -> str:
    return path.relative_to(root).as_posix()


def is_bom(name: str) -> bool:
    lower = name.lower()
    return lower.endswith(".csv") and lower.startswith("bom")


def is_cpl(name: str) -> bool:
    lower = name.lower()
    if not lower.endswith(".csv"):
        return False
    stem = Path(lower).stem
    return (
        stem.startswith("cpl")
        or stem == "pos"
        or stem.startswith("pos")
        or stem.endswith("pos")
        or "position" in stem
        or "-pos" in stem
        or "_pos" in stem
    )


def is_readme(name: str) -> bool:
    return name.lower().startswith("readme")


def load_config(repo: Path) -> tuple[dict[str, Any] | None, Path | None, str | None]:
    path = repo / "lowmoq.json"
    if not path.is_file():
        return None, None, None
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        return None, path, f"lowmoq.json could not be read: {exc}"
    if not isinstance(data, dict):
        return None, path, "lowmoq.json must be a JSON object."
    return data, path, None


def config_text(config: dict[str, Any] | None) -> str:
    if not config:
        return ""
    return json.dumps(config, sort_keys=True)


def first_str(config: dict[str, Any] | None, keys: tuple[str, ...]) -> str:
    if not config:
        return ""
    for key in keys:
        value = config.get(key)
        if isinstance(value, str) and value.strip():
            return value.strip()
        if isinstance(value, (int, float)) and not isinstance(value, bool):
            return str(value)
    return ""


def requested_processes(config: dict[str, Any] | None, cli_process: str | None) -> list[str]:
    found: list[str] = []
    if cli_process:
        found.append(canon_process(cli_process))
    if config:
        raw = config.get("process")
        if isinstance(raw, str) and raw.strip():
            found.append(canon_process(raw))
        extra = config.get("processes")
        if isinstance(extra, list):
            for item in extra:
                if isinstance(item, str) and item.strip():
                    found.append(canon_process(item))
    seen: set[str] = set()
    ordered: list[str] = []
    for item in found:
        if item not in seen:
            seen.add(item)
            ordered.append(item)
    return ordered


def assembly_requested(config: dict[str, Any] | None, processes: list[str], cli_process: str | None) -> bool:
    if config and config.get("assembly") is True:
        return True
    tokens = list(processes)
    if cli_process:
        tokens.append(cli_process.strip().lower())
    if config:
        raw = config.get("process")
        if isinstance(raw, str):
            tokens.append(raw.strip().lower())
        extra = config.get("processes")
        if isinstance(extra, list):
            tokens.extend(str(item).strip().lower() for item in extra)
    return any(token in {"pcb-assembly", "pcba", "assembly"} or "assembly" in token for token in tokens)


def walk_repo(repo: Path) -> list[Path]:
    files: list[Path] = []
    for dirpath, dirnames, filenames in os.walk(repo):
        dirnames[:] = sorted(name for name in dirnames if name not in SKIP_DIRS and not name.startswith("."))
        for name in sorted(filenames):
            files.append(Path(dirpath) / name)
    return files


def classify(repo: Path, files: list[Path]) -> dict[str, list[str]]:
    groups = {
        "cnc-machining": [],
        "3d-printing": [],
        "sheet-metal": [],
        "pcb": [],
        "drawings": [],
        "specs": [],
    }
    for path in files:
        rel = relposix(path, repo)
        name = path.name
        ext = path.suffix.lower()
        parts = {part.lower() for part in path.relative_to(repo).parts[:-1]}
        if ext in CNC_EXTS:
            groups["cnc-machining"].append(rel)
        if ext in MESH_EXTS:
            groups["3d-printing"].append(rel)
        if ext in SHEET_EXTS:
            groups["sheet-metal"].append(rel)
        if ext in PCB_EXTS or "gerbers" in parts or is_bom(name) or is_cpl(name):
            groups["pcb"].append(rel)
        if ext == ".pdf":
            groups["drawings"].append(rel)
        if is_readme(name) or name == "lowmoq.json":
            groups["specs"].append(rel)
    for key in groups:
        groups[key] = sorted(set(groups[key]))
    return groups


def manufacturable(groups: dict[str, list[str]]) -> list[str]:
    found: list[str] = []
    for key in ("cnc-machining", "3d-printing", "sheet-metal", "pcb"):
        found.extend(groups[key])
    return sorted(set(found))


def read_text_files(repo: Path, rels: list[str]) -> str:
    chunks: list[str] = []
    for rel in rels:
        path = repo / rel
        try:
            chunks.append(path.read_text(encoding="utf-8", errors="replace"))
        except OSError:
            continue
    return "\n".join(chunks)


def check(
    check_id: str,
    status: str,
    message: str,
    remediation: str = "",
) -> dict[str, str]:
    row = {"id": check_id, "status": status, "message": message}
    if remediation:
        row["remediation"] = remediation
    return row


def run_preflight(
    repo: Path,
    *,
    process: str | None = None,
    material: str | None = None,
    finish: str | None = None,
    quantity: str | None = None,
    lead_time: str | None = None,
) -> dict[str, Any]:
    repo = repo.resolve()
    files = walk_repo(repo)
    groups = classify(repo, files)
    config, config_path, config_error = load_config(repo)
    processes = requested_processes(config, process)
    checks: list[dict[str, str]] = []

    if config_error:
        checks.append(
            check(
                "lowmoq_json",
                "FAIL",
                config_error,
                "Fix lowmoq.json so it is a readable JSON object.",
            )
        )

    mfg = manufacturable(groups)
    if not mfg:
        checks.append(
            check(
                "manufacturable_files",
                "FAIL",
                "No manufacturable files found.",
                "Add STEP/IGES/Parasolid for CNC, STL/3MF/OBJ for 3D printing, DXF/DWG for sheet metal, or Gerber/KiCad/BOM/CPL for PCB.",
            )
        )
    else:
        checks.append(
            check(
                "manufacturable_files",
                "PASS",
                f"Found {len(mfg)} manufacturable file(s).",
            )
        )

    zero: list[str] = []
    for path in files:
        rel = relposix(path, repo)
        ext = path.suffix.lower()
        parts = {part.lower() for part in path.relative_to(repo).parts[:-1]}
        watch = ext in CAD_ZERO_EXTS or "gerbers" in parts or is_bom(path.name) or is_cpl(path.name)
        if not watch:
            continue
        try:
            size = path.stat().st_size
        except OSError:
            size = 0
        if size == 0:
            zero.append(rel)
    if zero:
        checks.append(
            check(
                "empty_files",
                "FAIL",
                "Zero-byte CAD, mesh, drawing, or Gerber files: " + ", ".join(zero),
                "Replace empty exports with real CAD, Gerber, BOM, or drawing files.",
            )
        )
    else:
        checks.append(check("empty_files", "PASS", "No zero-byte CAD, drawing, or Gerber files."))

    cnc_requested = "cnc-machining" in processes
    solids = groups["cnc-machining"]
    meshes = groups["3d-printing"]
    if cnc_requested and meshes and not solids:
        checks.append(
            check(
                "cnc_solid",
                "FAIL",
                "CNC machining was requested, but the repo only has mesh files (STL/OBJ/3MF).",
                "Export a solid STEP, IGES, or Parasolid model. Mesh files are not a machining quote package.",
            )
        )
    elif cnc_requested and not solids:
        checks.append(
            check(
                "cnc_solid",
                "FAIL",
                "CNC machining was requested, but no STEP, IGES, or Parasolid solid was found.",
                "Add .step/.stp/.igs/.iges/.x_t/.x_b for the machined parts.",
            )
        )
    elif solids:
        checks.append(check("cnc_solid", "PASS", "Solid CAD is present for machining."))

    pcb_files = groups["pcb"]
    gerber_or_board = [
        rel
        for rel in pcb_files
        if Path(rel).suffix.lower() in PCB_EXTS or "gerbers" in {part.lower() for part in Path(rel).parts[:-1]}
    ]
    boms = [rel for rel in pcb_files if is_bom(Path(rel).name)]
    cpls = [rel for rel in pcb_files if is_cpl(Path(rel).name)]
    wants_assembly = assembly_requested(config, processes, process)
    pcb_requested = "pcb" in processes or bool(pcb_files)
    if wants_assembly and pcb_requested:
        missing: list[str] = []
        if not gerber_or_board:
            missing.append("Gerbers or .kicad_pcb")
        if not boms:
            missing.append("BOM CSV (BOM*.csv)")
        if not cpls:
            missing.append("CPL/position CSV (CPL*.csv or *pos*.csv)")
        if missing:
            checks.append(
                check(
                    "pcb_assembly",
                    "FAIL",
                    "PCB assembly was requested, but required files are missing: " + ", ".join(missing) + ".",
                    "Add Gerbers or a .kicad_pcb, a BOM*.csv, and a CPL*.csv or *pos*.csv before quoting assembly.",
                )
            )
        else:
            checks.append(check("pcb_assembly", "PASS", "PCB assembly package includes fab files, BOM, and CPL."))
    elif pcb_files:
        checks.append(check("pcb_files", "PASS", "PCB fabrication files detected."))

    haystack = "\n".join(
        [
            config_text(config),
            read_text_files(repo, [rel for rel in groups["specs"] if is_readme(Path(rel).name)]),
            material or "",
            finish or "",
        ]
    )
    drawings = groups["drawings"]
    if TIGHT_RE.search(haystack) and not drawings:
        checks.append(
            check(
                "drawing_for_callouts",
                "WARN",
                "Tight tolerances, GD&T, threads/taps, or anodizing/masking are referenced without a 2D PDF drawing.",
                "Add a .pdf engineering drawing with the callouts, or remove those requirements from README/lowmoq.json.",
            )
        )
    elif drawings:
        checks.append(check("drawing_for_callouts", "PASS", "A PDF drawing is present."))

    resolved_material = (material or "").strip() or first_str(config, ("material", "alloy"))
    resolved_finish = (finish or "").strip() or first_str(config, ("finish",))
    resolved_qty = (quantity or "").strip() or first_str(config, ("quantity", "qty"))
    resolved_lead = (lead_time or "").strip() or first_str(config, ("leadTime", "lead_time", "targetLeadTime", "target_lead_time"))
    missing_fields = [
        name
        for name, value in (
            ("material/alloy", resolved_material),
            ("finish", resolved_finish),
            ("quantity", resolved_qty),
            ("target lead time", resolved_lead),
        )
        if not value
    ]
    if missing_fields:
        checks.append(
            check(
                "project_config",
                "WARN",
                "Missing " + ", ".join(missing_fields) + ".",
                'Add lowmoq.json with material, finish, quantity, and leadTime, or pass --material, --finish, --quantity, and --lead-time.',
            )
        )
    else:
        checks.append(check("project_config", "PASS", "Material, finish, quantity, and lead time are set."))

    statuses = {row["status"] for row in checks}
    if "FAIL" in statuses:
        status = "FAIL"
    elif "WARN" in statuses:
        status = "WARN"
    else:
        status = "PASS"

    subsystems = {key: groups[key] for key in ("cnc-machining", "3d-printing", "sheet-metal", "pcb") if groups[key]}
    return {
        "status": status,
        "repo": str(repo),
        "processesRequested": processes,
        "subsystems": subsystems,
        "drawings": drawings,
        "files": {
            "cnc": groups["cnc-machining"],
            "mesh": groups["3d-printing"],
            "sheet": groups["sheet-metal"],
            "pcb": groups["pcb"],
            "drawings": drawings,
            "specs": groups["specs"],
        },
        "config": {
            "path": "lowmoq.json" if config_path else None,
            "material": resolved_material or None,
            "finish": resolved_finish or None,
            "quantity": resolved_qty or None,
            "leadTime": resolved_lead or None,
            "assembly": wants_assembly,
        },
        "checks": checks,
    }


def render_human(report: dict[str, Any]) -> str:
    lines = [f"LOWMOQ pre-flight: {report['status']}", f"repo: {report['repo']}", ""]
    subsystems = report.get("subsystems") or {}
    if subsystems:
        lines.append("Subsystems")
        for name, files in subsystems.items():
            lines.append(f"- {name}: {', '.join(files)}")
        lines.append("")
    lines.append("Checks")
    for row in report["checks"]:
        line = f"{row['status']:<4}  {row['id']}  {row['message']}"
        lines.append(line)
        if row["status"] != "PASS" and row.get("remediation"):
            lines.append(f"      {row['remediation']}")
    return "\n".join(lines) + "\n"


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Pre-flight a hardware repo before LOWMOQ quoting.")
    parser.add_argument("--repo", default=".", help="Hardware repo directory (default: .)")
    parser.add_argument("--json", action="store_true", help="Emit machine-readable JSON")
    parser.add_argument("--strict", action="store_true", help="Treat WARN as failure (exit 1)")
    parser.add_argument("--process", help="Requested process id, for example cnc-machining")
    parser.add_argument("--material", help="Material or alloy override")
    parser.add_argument("--finish", help="Finish override")
    parser.add_argument("--quantity", help="Quantity override")
    parser.add_argument("--lead-time", dest="lead_time", help="Target lead time override")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    repo = Path(args.repo)
    if not repo.is_dir():
        sys.stderr.write(f"Repo directory not found: {repo}\n")
        return 1
    report = run_preflight(
        repo,
        process=args.process,
        material=args.material,
        finish=args.finish,
        quantity=args.quantity,
        lead_time=args.lead_time,
    )
    if args.json:
        sys.stdout.write(json.dumps(report, indent=2, sort_keys=True) + "\n")
    else:
        sys.stdout.write(render_human(report))
    if report["status"] == "FAIL":
        return 1
    if report["status"] == "WARN" and args.strict:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
