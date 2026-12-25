import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const PREFLIGHT = "skills/lowmoq/scripts/lowmoq_preflight.py";
const BUNDLE = "skills/lowmoq/scripts/build_rfq_bundle.py";
const SKILL_FILES = ["SKILL.md", "scripts/lowmoq_preflight.py", "scripts/build_rfq_bundle.py"] as const;

function run(script: string, args: string[], cwd = process.cwd()) {
  const result = spawnSync("python3", [script, ...args], {
    cwd,
    encoding: "utf8",
  });
  return {
    status: result.status ?? 1,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
  };
}

function tempRepo(): string {
  return mkdtempSync(join(tmpdir(), "lowmoq-skill-"));
}

function write(repo: string, rel: string, contents: string | Buffer) {
  const path = join(repo, rel);
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, contents);
}

function completeConfig(extra: Record<string, unknown> = {}) {
  return JSON.stringify(
    {
      material: "6061-T6",
      finish: "as-machined",
      quantity: 10,
      leadTime: "10 days",
      ...extra,
    },
    null,
    2,
  );
}

const SHOP = {
  slug: "fixture-cnc",
  name: "Fixture CNC",
  kind: "floor",
  processes: ["cnc-machining"],
  publishedMoq: 1,
  rfqEmail: "quotes@fixture.example",
  acceptedFormats: ["STEP", "PDF"],
  quoteMethod: "email-only",
  websiteUrl: "https://fixture.example/",
  lowmoqUrl: "https://lowmoq.org/shop/fixture-cnc",
};

test("preflight PASS on a complete multi-process hardware repo", () => {
  const repo = tempRepo();
  try {
    write(repo, "cad/housing.step", "ISO-10303-21; solid");
    write(repo, "cad/housing.stl", "solid mesh");
    write(repo, "cad/bracket.dxf", "0\nSECTION\n");
    write(repo, "pcb/board.kicad_pcb", "(kicad_pcb)");
    write(repo, "pcb/gerbers/board.gtl", "G04 gerber*");
    write(repo, "pcb/BOM.csv", "ref,mpn\nR1,ABC\n");
    write(repo, "cad/housing.pdf", "%PDF-1.4 drawing");
    write(repo, "README.md", "Prototype housing. ISO 2768-m.");
    write(repo, "lowmoq.json", completeConfig());
    const result = run(PREFLIGHT, ["--repo", repo, "--json"]);
    assert.equal(result.status, 0, result.stderr + result.stdout);
    const report = JSON.parse(result.stdout) as {
      status: string;
      subsystems: Record<string, string[]>;
    };
    assert.equal(report.status, "PASS");
    assert.deepEqual(report.subsystems["cnc-machining"], ["cad/housing.step"]);
    assert.deepEqual(report.subsystems["3d-printing"], ["cad/housing.stl"]);
    assert.deepEqual(report.subsystems["sheet-metal"], ["cad/bracket.dxf"]);
    assert.ok(report.subsystems.pcb.includes("pcb/board.kicad_pcb"));
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});

test("preflight FAIL when CNC is requested and only mesh files exist", () => {
  const repo = tempRepo();
  try {
    write(repo, "part.stl", "solid mesh");
    write(repo, "lowmoq.json", completeConfig({ process: "cnc-machining" }));
    const result = run(PREFLIGHT, ["--repo", repo, "--json", "--process", "cnc-machining"]);
    assert.equal(result.status, 1);
    const report = JSON.parse(result.stdout) as { status: string; checks: { id: string; status: string }[] };
    assert.equal(report.status, "FAIL");
    assert.equal(report.checks.find((row) => row.id === "cnc_solid")?.status, "FAIL");
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});

test("preflight WARN when tight tolerances have no 2D PDF drawing", () => {
  const repo = tempRepo();
  try {
    write(repo, "housing.step", "ISO-10303-21; solid");
    write(repo, "README.md", 'Bore tolerance ±0.001". Threads on the lid. Clear anodize with masking.');
    write(repo, "lowmoq.json", completeConfig());
    const result = run(PREFLIGHT, ["--repo", repo, "--json"]);
    assert.equal(result.status, 0, result.stderr + result.stdout);
    const report = JSON.parse(result.stdout) as { status: string; checks: { id: string; status: string }[] };
    assert.equal(report.status, "WARN");
    assert.equal(report.checks.find((row) => row.id === "drawing_for_callouts")?.status, "WARN");
    const strict = run(PREFLIGHT, ["--repo", repo, "--strict"]);
    assert.equal(strict.status, 1);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});

test("preflight FAIL on a zero-byte CAD file", () => {
  const repo = tempRepo();
  try {
    write(repo, "housing.step", "");
    write(repo, "lowmoq.json", completeConfig());
    const result = run(PREFLIGHT, ["--repo", repo, "--json"]);
    assert.equal(result.status, 1);
    const report = JSON.parse(result.stdout) as { status: string; checks: { id: string; status: string; message: string }[] };
    assert.equal(report.status, "FAIL");
    const empty = report.checks.find((row) => row.id === "empty_files");
    assert.equal(empty?.status, "FAIL");
    assert.match(empty?.message ?? "", /housing\.step/);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});

test("build_rfq_bundle writes a filtered dry-run bundle and stays idempotent", () => {
  const repo = tempRepo();
  try {
    write(repo, "cad/housing.step", "ISO-10303-21; solid");
    write(repo, "cad/housing.stl", "solid mesh");
    write(repo, "cad/housing.pdf", "%PDF-1.4 drawing");
    write(repo, "notes.txt", "do not pack junk");
    write(repo, "lowmoq.json", completeConfig({ process: "cnc-machining" }));
    const shopPath = join(repo, "shop.json");
    writeFileSync(shopPath, JSON.stringify({ shop: SHOP }));

    const first = run(BUNDLE, [
      "--repo",
      repo,
      "--shop",
      "fixture-cnc",
      "--shop-json",
      shopPath,
      "--process",
      "cnc-machining",
      "--dry-run",
      "--json",
    ]);
    assert.equal(first.status, 0, first.stderr + first.stdout);
    const wrote = JSON.parse(first.stdout) as {
      dry_run: boolean;
      results: { status: string; idempotency_key: string; files: string[] }[];
    };
    assert.equal(wrote.dry_run, true);
    assert.equal(wrote.results[0]?.status, "WROTE");
    assert.deepEqual(wrote.results[0]?.files, ["cad/housing.pdf", "cad/housing.step"]);

    const manifest = JSON.parse(readFileSync(join(repo, "rfq/fixture-cnc/manifest.json"), "utf8")) as {
      dry_run: boolean;
      idempotency_key: string;
      files: { path: string }[];
    };
    assert.equal(manifest.dry_run, true);
    assert.deepEqual(
      manifest.files.map((row) => row.path),
      ["cad/housing.pdf", "cad/housing.step"],
    );
    const email = readFileSync(join(repo, "rfq/fixture-cnc/email.md"), "utf8");
    assert.match(email, /quotes@fixture\.example/);
    assert.match(email, /DRY RUN/);
    assert.equal(email.includes("housing.stl"), false);
    assert.equal(email.includes("notes.txt"), false);

    const second = run(BUNDLE, [
      "--repo",
      repo,
      "--shop",
      "fixture-cnc",
      "--shop-json",
      shopPath,
      "--process",
      "cnc-machining",
      "--dry-run",
      "--json",
    ]);
    assert.equal(second.status, 0, second.stderr + second.stdout);
    const again = JSON.parse(second.stdout) as { results: { status: string; idempotency_key: string }[] };
    assert.equal(again.results[0]?.status, "UNCHANGED");
    assert.equal(again.results[0]?.idempotency_key, wrote.results[0]?.idempotency_key);
    assert.equal(again.results[0]?.idempotency_key, manifest.idempotency_key);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});

test("build_rfq_bundle gates MOQ and format mismatches", () => {
  const repo = tempRepo();
  try {
    write(repo, "housing.step", "ISO-10303-21; solid");
    write(repo, "housing.pdf", "%PDF-1.4 drawing");
    write(repo, "lowmoq.json", completeConfig({ quantity: 2 }));
    const moqShop = join(repo, "moq-shop.json");
    writeFileSync(moqShop, JSON.stringify({ ...SHOP, publishedMoq: 25 }));
    const moq = run(BUNDLE, [
      "--repo",
      repo,
      "--shop",
      "fixture-cnc",
      "--shop-json",
      moqShop,
      "--quantity",
      "2",
      "--json",
    ]);
    assert.equal(moq.status, 1);
    assert.match(moq.stdout, /published minimum of 25/);

    const formatShop = join(repo, "format-shop.json");
    writeFileSync(formatShop, JSON.stringify({ ...SHOP, acceptedFormats: ["DXF"] }));
    const format = run(BUNDLE, [
      "--repo",
      repo,
      "--shop",
      "fixture-cnc",
      "--shop-json",
      formatShop,
      "--process",
      "cnc-machining",
      "--json",
    ]);
    assert.equal(format.status, 1);
    assert.match(format.stdout, /acceptedFormats/);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});

test("public skill catalog matches skills/lowmoq byte-for-byte", () => {
  const index = JSON.parse(readFileSync("public/skills/index.json", "utf8")) as {
    skills: { name: string; version: string; files: string[] }[];
  };
  assert.equal(index.skills.length, 1);
  assert.equal(index.skills[0]?.name, "lowmoq");
  assert.equal(index.skills[0]?.version, "1");
  assert.deepEqual(index.skills[0]?.files, [...SKILL_FILES]);

  for (const file of SKILL_FILES) {
    const canonical = readFileSync(join("skills/lowmoq", file));
    const published = readFileSync(join("public/skills/lowmoq", file));
    assert.equal(
      createHash("sha256").update(canonical).digest("hex"),
      createHash("sha256").update(published).digest("hex"),
      file,
    );
    assert.equal(canonical.equals(published), true, file);
  }

  const headers = readFileSync("public/_headers", "utf8");
  assert.match(headers, /\/skills\/index\.json[\s\S]*application\/json/);
  assert.match(headers, /\/skills\/lowmoq\/SKILL\.md[\s\S]*text\/markdown/);
  assert.match(headers, /lowmoq_preflight\.py[\s\S]*text\/x-python/);
  assert.match(headers, /build_rfq_bundle\.py[\s\S]*text\/x-python/);
});
