import assert from "node:assert/strict";
import test from "node:test";
import { shops } from "../src/data/shops";
import {
  buildBatchRfqEmail,
  checkShopConstraints,
  EMPTY_BATCH_DRAFT,
  runBatchPreflight,
  type BatchRfqDraft,
} from "../src/lib/batch-rfq";

function shop(id: string) {
  const found = shops.find((item) => item.id === id);
  assert.ok(found, id);
  return found;
}

const filled: BatchRfqDraft = {
  ...EMPTY_BATCH_DRAFT,
  process: "cnc-machining",
  quantity: "8",
  material: "6061-T6 aluminum",
  files: ["step-iges", "pdf"],
};

test("CNC with only STL/3MF is a FAIL gate", () => {
  const result = runBatchPreflight({
    ...filled,
    files: ["stl-3mf"],
  });
  assert.equal(result.status, "FAIL");
  assert.equal(result.checks.find((row) => row.id === "cnc_solid")?.status, "FAIL");
  assert.match(result.checks.find((row) => row.id === "cnc_solid")?.message ?? "", /STL \/ 3MF/);
});

test("CNC with STEP / IGES clears the mesh FAIL gate", () => {
  const result = runBatchPreflight({
    ...filled,
    files: ["stl-3mf", "step-iges", "pdf"],
  });
  assert.equal(result.checks.find((row) => row.id === "cnc_solid")?.status, "PASS");
  assert.notEqual(result.status, "FAIL");
});

test("tight tolerances or anodizing without a 2D PDF is a WARN gate", () => {
  const result = runBatchPreflight({
    ...filled,
    files: ["step-iges"],
    tightCallouts: true,
  });
  assert.equal(result.status, "WARN");
  assert.equal(result.checks.find((row) => row.id === "drawing_for_callouts")?.status, "WARN");
});

test("blank quantity or material is a WARN gate", () => {
  const result = runBatchPreflight({
    ...EMPTY_BATCH_DRAFT,
    process: "sheet-metal",
    files: ["dxf-dwg"],
  });
  assert.equal(result.status, "WARN");
  assert.match(result.checks.find((row) => row.id === "required_fields")?.message ?? "", /quantity and material/);
});

test("per-shop publishedMoq and acceptedFormats mismatches are flagged", () => {
  const meer = shop("meer-precision");
  const plastics = shop("productive-plastics");

  const formatMiss = checkShopConstraints(meer, {
    ...filled,
    process: "sheet-metal",
    files: ["stl-3mf"],
  });
  assert.equal(formatMiss.badge, "Format/MOQ mismatch");
  assert.match(formatMiss.failures.join(" "), /accepted formats/);

  const moqMiss = checkShopConstraints(plastics, {
    ...filled,
    process: "thermoforming",
    quantity: "5",
    files: ["step-iges"],
  });
  assert.equal(moqMiss.publishedMoq, 250);
  assert.equal(moqMiss.badge, "Format/MOQ mismatch");
  assert.match(moqMiss.failures.join(" "), /below the published minimum of 250/);

  const ready = checkShopConstraints(shop("approved-sheet-metal"), {
    ...EMPTY_BATCH_DRAFT,
    process: "sheet-metal",
    quantity: "5",
    material: "5052 sheet",
    files: ["dxf-dwg", "pdf"],
  });
  assert.equal(ready.badge, "Ready");
  assert.deepEqual(ready.failures, []);
});

test("tailored RFQ drafts follow each quoteMethod", () => {
  const emailOnly = buildBatchRfqEmail(shop("meer-precision"), {
    ...filled,
    process: "cnc-machining",
    quantity: "8",
    material: "6061-T6 aluminum",
    files: ["dxf-dwg"],
  });
  assert.equal(emailOnly.to, "info@meerprecision.com");
  assert.match(emailOnly.subject, /Meer Precision/);
  assert.match(emailOnly.body, /This shop takes quotes by email/);
  assert.match(emailOnly.body, /Found via lowmoq.org/);
  assert.match(emailOnly.mailtoUrl, /^mailto:info@meerprecision.com/);

  const emailAndForm = buildBatchRfqEmail(shop("approved-sheet-metal"), {
    ...EMPTY_BATCH_DRAFT,
    process: "sheet-metal",
    quantity: "5",
    material: "5052 sheet",
    files: ["dxf-dwg", "pdf"],
  });
  assert.equal(emailAndForm.to, "info@approvedsheetmetal.com");
  assert.match(emailAndForm.body, /email or web form/);
  assert.match(emailAndForm.body, /Quote path: https:\/\/www.approvedsheetmetal.com\//);

  const webForm = buildBatchRfqEmail(shop("aotco"), {
    ...EMPTY_BATCH_DRAFT,
    process: "anodizing",
    quantity: "12",
    material: "6061-T6 aluminum",
    files: ["step-iges", "pdf"],
    tightCallouts: true,
  });
  assert.equal(webForm.to, "");
  assert.equal(webForm.mailtoUrl, "");
  assert.match(webForm.body, /Paste this text into the shop quote form/);
  assert.match(webForm.body, /Quote path: https:\/\/www.aotco.com\//);

  const instant = buildBatchRfqEmail(shop("sendcutsend"), {
    ...EMPTY_BATCH_DRAFT,
    process: "sheet-metal",
    quantity: "10",
    material: "5052 sheet",
    files: ["dxf-dwg"],
  });
  assert.equal(instant.to, "support@sendcutsend.com");
  assert.match(instant.body, /Upload the files on the shop quote page/);
  assert.match(instant.body, /Quantity: 10/);
  assert.match(instant.body, /Material \/ alloy: 5052 sheet/);
});
