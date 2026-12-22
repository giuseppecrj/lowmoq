import assert from "node:assert/strict";
import test from "node:test";
import { checkRfq, coerceQuantity, hasMeaningfulRfqField } from "../src/lib/rfq-check";

test("coerceQuantity accepts strings and positive finite numbers", () => {
  assert.equal(coerceQuantity(undefined), undefined);
  assert.equal(coerceQuantity("10 / 50"), "10 / 50");
  assert.equal(coerceQuantity(10), "10");
  assert.equal(coerceQuantity(10.5), "10.5");
  assert.deepEqual(coerceQuantity(0), { error: "quantity must be a positive finite number or a string." });
  assert.deepEqual(coerceQuantity(-2), { error: "quantity must be a positive finite number or a string." });
  assert.deepEqual(coerceQuantity(Number.NaN), { error: "quantity must be a positive finite number or a string." });
  assert.deepEqual(coerceQuantity(Number.POSITIVE_INFINITY), {
    error: "quantity must be a positive finite number or a string.",
  });
  assert.deepEqual(coerceQuantity(true), { error: "quantity must be a positive finite number or a string." });
});

test("check_rfq requires a meaningful field", () => {
  assert.equal(hasMeaningfulRfqField({}), false);
  assert.equal(hasMeaningfulRfqField({ process: "cnc-machining" }), true);
  assert.equal(hasMeaningfulRfqField({ files: ["part.step"] }), true);
});

test("mesh-only files bounce for solid processes", () => {
  const result = checkRfq({
    process: "cnc-machining",
    files: ["housing.stl", "photo.jpg"],
    material: "6061-T6 aluminum",
    quantity: "10",
    finish: "as-machined",
    needBy: "2027-01-15",
    tolerance: "±0.005 in",
  });
  assert.equal(result.status, "will_likely_bounce");
  assert.match(result.blockers.join(" "), /STEP, or DXF solid/);
});

test("STEP plus PDF clears the mesh and drawing checks", () => {
  const result = checkRfq({
    process: "cnc-machining",
    files: ["housing.step", "housing.pdf"],
    material: "6061-T6 aluminum",
    quantity: 25,
    finish: "bead blast + clear anodize",
    needBy: "2027-01-15",
    tolerance: "ISO 2768-m",
    hasThreadsOrCriticalDims: true,
  });
  assert.equal(result.status, "ready");
  assert.deepEqual(result.blockers, []);
  assert.ok(result.passed.includes("cad_files"));
  assert.ok(result.passed.includes("drawing_for_threads"));
});

test("threads without a 2D drawing bounce", () => {
  const result = checkRfq({
    process: "cnc-machining",
    files: ["housing.step"],
    material: "6061-T6 aluminum",
    quantity: "12",
    finish: "as-machined",
    needBy: "2027-01-15",
    hasThreadsOrCriticalDims: true,
    tolerance: "±0.005 in",
  });
  assert.equal(result.status, "will_likely_bounce");
  assert.match(result.blockers.join(" "), /2D drawing/);
});

test("vague material, ASAP date, and missing quantity need info", () => {
  const result = checkRfq({
    process: "cnc-machining",
    files: ["housing.step", "housing.pdf"],
    material: "aluminum",
    needBy: "ASAP",
    finish: "as-machined",
    tolerance: "±0.005 in",
  });
  assert.equal(result.status, "needs_info");
  assert.equal(result.blockers.length, 3);
  assert.match(result.blockers.join(" "), /6061-T6/);
  assert.match(result.blockers.join(" "), /calendar date/);
  assert.match(result.blockers.join(" "), /Quantity is missing/);
});

test("shop acceptedFormats flag unmatched extensions and normalize aliases", () => {
  const bounce = checkRfq({
    process: "cnc-machining",
    files: ["part.stl"],
    material: "6061-T6 aluminum",
    quantity: "20",
    finish: "as-machined",
    needBy: "2027-01-15",
    tolerance: "±0.005 in",
    slug: "meer-precision",
  });
  assert.equal(bounce.status, "will_likely_bounce");
  assert.equal(bounce.shopCheck?.found, true);
  assert.deepEqual(bounce.shopCheck?.unmatchedFiles, ["part.stl"]);

  const alias = checkRfq({
    process: "sheet-metal",
    files: ["blank.stp", "blank.dxf"],
    material: "5052-H32 aluminum",
    quantity: "50",
    finish: "as-cut",
    needBy: "2027-02-01",
    tolerance: "±0.005 in",
    slug: "sendcutsend",
  });
  assert.equal(alias.status, "ready");
  assert.deepEqual(alias.shopCheck?.unmatchedFiles, []);
  assert.ok(alias.passed.includes("shop_formats"));

  const parasolid = checkRfq({
    process: "sheet-metal",
    files: ["die.x_t", "die.pdf"],
    material: "304 SS",
    quantity: "100",
    finish: "as-stamped",
    needBy: "2027-02-01",
    tolerance: "±0.010 in",
    slug: "dayton-rogers",
  });
  assert.equal(parasolid.shopCheck?.found, true);
  assert.deepEqual(parasolid.shopCheck?.unmatchedFiles, []);
});

test("warnings cover STEP-only, vague tolerance, tight tolerance, small run, and missing finish", () => {
  const result = checkRfq({
    process: "cnc-machining",
    files: ["housing.step"],
    material: "6061-T6 aluminum",
    quantity: "3",
    needBy: "2027-01-15",
    tolerance: "not critical",
  });
  assert.equal(result.status, "ready");
  const text = result.warnings.join(" ");
  assert.match(text, /STEP-only/);
  assert.match(text, /does not name a number/);
  assert.match(text, /\$250/);
  assert.match(text, /Finish is missing/);

  const tight = checkRfq({
    process: "cnc-machining",
    files: ["housing.step", "housing.pdf"],
    material: "6061-T6 aluminum",
    quantity: "20",
    finish: "as-machined",
    needBy: "2027-01-15",
    tolerance: "±0.0005 in",
  });
  assert.equal(tight.status, "ready");
  assert.match(tight.warnings.join(" "), /CMM inspection/);

  const metric = checkRfq({
    process: "cnc-machining",
    files: ["housing.step", "housing.pdf"],
    material: "6061-T6 aluminum",
    quantity: "20",
    finish: "as-machined",
    needBy: "2027-01-15",
    tolerance: "±0.02 mm",
  });
  assert.match(metric.warnings.join(" "), /0.025 mm/);
});

test("3D printing STL is not a solid-process bounce", () => {
  const result = checkRfq({
    process: "3d-printing",
    files: ["part.stl"],
    material: "Nylon PA12",
    quantity: "8",
    needBy: "2027-01-15",
  });
  assert.equal(result.status, "ready");
  assert.equal(result.blockers.length, 0);
});
