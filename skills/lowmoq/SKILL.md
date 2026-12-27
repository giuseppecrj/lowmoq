---
name: lowmoq
description: Source small-batch US manufacturing from a hardware repo. Pre-flight CAD, match live LOWMOQ floors, and write dry-run RFQ bundles. Never send quotes automatically.
---

# lowmoq

Use this when a hardware repo needs US small-batch quotes from direct shops on [lowmoq.org](https://lowmoq.org).

Scripts live next to this file. Run them from the skill directory, or pass the full path. `--repo` defaults to the current working directory.

## Workflow

1. Pre-flight the repo. Stop and fix every `FAIL` before quoting.

```bash
python3 scripts/lowmoq_preflight.py --repo . --json
```

Optional: `--process cnc-machining`, `--strict`, or a `lowmoq.json` with `material`, `finish`, `quantity`, and `leadTime`. Exit `0` on `PASS`/`WARN`, `1` on `FAIL` (and on `WARN` with `--strict`).

2. Match each detected subsystem to live US direct floors. Split multi-process repos: PCB vs CNC machining vs sheet metal vs 3D printing vs finishing/anodizing.

```bash
curl -s "https://lowmoq.org/api/shops?process=cnc-machining&directOnly=true&maxMoq=10"
```

Query params: `directOnly=true`, `process`, `maxMoq`, `cert`, `state`, `hasMcp`, `dfmCheck`. Or call the read-only MCP endpoint `https://lowmoq.org/api/mcp` (`search_shops`, `get_shop`, `check_rfq`, `draft_rfq`). `publishedMoq: null` means the shop did not print a floor. Ask. Do not treat it as a minimum of one. Shop records include `mcpUrl`, `mcpAuth`, `agentQuoting`, `agentOrdering`, `orderTracking`, `llmsTxtUrl`, `dfmCheck`, and `hasMcp` when those were verified. `hasMcp=true` keeps shops with a verified live MCP URL.

3. Write a dry-run bundle per matched shop.

```bash
python3 scripts/build_rfq_bundle.py --repo . --shop SHOP_SLUG --dry-run
```

Each bundle is `rfq/<shop-slug>/` with `manifest.json`, `email.md`, and attachments filtered to that subsystem and the shop's `acceptedFormats`. Re-running with the same files, shop, quantity, material, and finish is idempotent.

4. Stop. Show a comparison table of matched shops, bundle paths, and any `WARN` items. Never send email, submit a web form, or place an order. A human reviews and sends.

## Rules

- Prefer `directOnly=true` unless the user asks for a network.
- Do not invent shop emails, MOQs, certifications, or accepted formats.
- `build_rfq_bundle.py` exits `1` when a shop constraint fails unless `--allow-warnings` is set.
