import assert from "node:assert/strict";
import test from "node:test";
import { fieldNotes, validateFieldNotes } from "../src/data/field-notes";
import { shops } from "../src/data/shops";
import { notesRedirectResponse, notesToBlogLocation } from "../src/lib/blog-redirect";
import { leadBand } from "../src/lib/catalog";
import { publicPaths, shopsForProcess } from "../src/lib/site";
import { articleJsonLd } from "../src/lib/jsonld";
import nextConfig from "../next.config";

test("field notes validate and link the catalog", () => {
  assert.deepEqual(validateFieldNotes(), []);
  const bySlug = new Map(fieldNotes.map((note) => [note.slug, note]));
  assert.equal(bySlug.get("starship-stainless")?.sourceHref, "https://x.com/elonmusk/status/2133993902692548961");
  assert.ok(bySlug.get("starship-stainless")?.links.some((link) => link.href === "/process/sheet-metal"));
  assert.ok(bySlug.get("starship-stainless")?.links.some((link) => link.href === "/process/cnc-machining"));
  assert.ok(bySlug.get("small-batch-plastics")?.links.some((link) => link.href === "/moq/1-10"));
  assert.ok(bySlug.get("small-batch-plastics")?.links.some((link) => link.href === "/moq/11-50"));
  assert.ok(bySlug.get("small-batch-plastics")?.links.some((link) => link.href === "/moq/50-plus"));
  assert.equal(bySlug.get("forty-eight-hour-rfq")?.title, "What to send a machine shop for a faster quote");
  assert.ok(bySlug.get("forty-eight-hour-rfq")?.links.some((link) => link.href === "/"));
  assert.equal(fieldNotes.length, 18);
  for (const slug of [
    "us-cnc-backlog-margin",
    "instant-quote-tolerance-trap",
    "5052-vs-6061-vs-7075-press-brake",
    "why-die-casters-add-silicon",
    "mold-quote-tooling-lock-in",
  ]) {
    const note = bySlug.get(slug);
    assert.ok(note, slug);
    assert.equal(note.published, "2026-12-21");
  }
  const payment = bySlug.get("upfront-payment-small-batch-leverage");
  assert.ok(payment);
  assert.equal(payment.title, "Why offering upfront payment gets small-batch parts quoted faster");
  assert.equal(payment.published, "2026-12-23");
  assert.equal(payment.sourceHref, "https://x.com/MFG_SMB/status/2135433212931580353");
  assert.ok(payment.links.some((link) => link.href === "/shop/center-tool-co"));
  assert.ok(payment.links.some((link) => link.href === "/shop/meer-precision"));
  assert.ok(payment.links.some((link) => link.href === "/shop/approved-sheet-metal"));
  assert.ok(payment.links.some((link) => link.href === "/shop/partsbadger"));
  assert.ok(payment.links.some((link) => link.href === "/shop/osh-cut"));
  assert.ok(payment.links.some((link) => link.href === "/process/cnc-machining"));
  assert.ok(payment.links.some((link) => link.href === "/process/sheet-metal"));
  assert.ok(payment.links.some((link) => link.href === "/moq/1-10"));
  assert.ok(payment.links.some((link) => link.href === "/compare/xometry-alternatives"));
  assert.match(payment.sections[0]?.paragraphs.join(" ") ?? "", /NET30 not NET30\+/);
  assert.match(payment.sections[2]?.paragraphs.join(" ") ?? "", /Happy to pay by card or ACH upfront/);
  const shopsNote = bySlug.get("fifteen-person-machine-shops");
  assert.ok(shopsNote);
  assert.equal(shopsNote.title, "Why America’s best short-run CNC shops are 15-person floors");
  assert.equal(shopsNote.published, "2026-12-23");
  assert.equal(shopsNote.sources?.[0]?.href, "https://x.com/MatthewChang/status/2135406502902976863");
  assert.ok(shopsNote.links.some((link) => link.href === "/shop/partsbadger"));
  assert.ok(shopsNote.links.some((link) => link.href === "/shop/center-tool-co"));
  assert.ok(shopsNote.links.some((link) => link.href === "/shop/mrs-machining"));
  assert.ok(shopsNote.links.some((link) => link.href === "/shop/technology-house"));
  assert.ok(shopsNote.links.some((link) => link.href === "/shop/poeller-precision"));
  assert.ok(shopsNote.links.some((link) => link.href === "/process/cnc-machining"));
  assert.ok(shopsNote.links.some((link) => link.href === "/find/cnc-machining"));
  assert.match(shopsNote.sections[0]?.paragraphs.join(" ") ?? "", /\$5 million/);
  assert.match(shopsNote.sections[1]?.paragraphs.join(" ") ?? "", /Twenty-four are direct floors/);
  assert.match(shopsNote.sections[2]?.paragraphs.join(" ") ?? "", /0\.0002 in/);
  for (const slug of ["published-minimums-74-shops", "lot-charge-step-only-rfq"]) {
    const note = bySlug.get(slug);
    assert.ok(note, slug);
    assert.equal(note.published, "2026-12-24");
  }
  const publishedMins = bySlug.get("published-minimums-74-shops");
  assert.ok(publishedMins);
  for (const href of [
    "/shop/poeller-precision",
    "/shop/mrs-machining",
    "/shop/mack-molding",
    "/shop/seaway-plastics",
    "/shop/titan-works-manufacturing",
  ]) {
    assert.ok(publishedMins.links.some((link) => link.href === href), href);
  }
  const publishedText = publishedMins.sections.flatMap((section) => section.paragraphs).join(" ");
  assert.match(publishedText, /74 US shops/);
  assert.match(publishedText, /34 publish a minimum of 1/);
  assert.match(publishedText, /12 of 21/);
  assert.match(publishedText, /28 still carry it/);
  const lotCharge = bySlug.get("lot-charge-step-only-rfq");
  assert.ok(lotCharge);
  for (const href of [
    "/shop/center-tool-co",
    "/shop/poeller-precision",
    "/shop/approved-sheet-metal",
    "/shop/titan-works-manufacturing",
    "/shop/xcentric",
    "/blog/forty-eight-hour-rfq",
  ]) {
    assert.ok(lotCharge.links.some((link) => link.href === href), href);
  }
  const lotText = lotCharge.sections.flatMap((section) => section.paragraphs).join(" ");
  assert.match(lotText, /40 of 74 shops publish a minimum/);
  assert.match(lotText, /23 of the 74 catalog listings record accepted file formats/);
  assert.match(lotText, /LOT charge/);
  assert.ok(bySlug.get("us-cnc-backlog-margin")?.links.some((link) => link.href === "/process/cnc-machining"));
  assert.ok(bySlug.get("instant-quote-tolerance-trap")?.links.some((link) => link.href === "/process/cnc-machining"));
  assert.ok(bySlug.get("5052-vs-6061-vs-7075-press-brake")?.links.some((link) => link.href === "/process/sheet-metal"));
  assert.ok(bySlug.get("why-die-casters-add-silicon")?.links.some((link) => link.href === "/process/casting"));
  assert.ok(bySlug.get("mold-quote-tooling-lock-in")?.links.some((link) => link.href === "/process/injection-molding"));
  assert.ok(bySlug.get("mold-quote-tooling-lock-in")?.links.some((link) => link.href === "/process/silicone"));
  assert.match(bySlug.get("us-cnc-backlog-margin")?.sections[0]?.paragraphs.join(" ") ?? "", /59\.4/);
  assert.match(bySlug.get("instant-quote-tolerance-trap")?.sections[0]?.paragraphs.join(" ") ?? "", /reamed holes/);
  assert.match(bySlug.get("5052-vs-6061-vs-7075-press-brake")?.sections[0]?.paragraphs.join(" ") ?? "", /220 MPa/);
  assert.match(bySlug.get("mold-quote-tooling-lock-in")?.sections[0]?.paragraphs.join(" ") ?? "", /\$3,400/);
  assert.match(bySlug.get("small-batch-plastics")?.sections[1]?.paragraphs.join(" ") ?? "", /\$600/);
  assert.match(bySlug.get("small-batch-plastics")?.sections[1]?.paragraphs.join(" ") ?? "", /20 units/);
  // The Dec 24 posts describe the 74 shops verified through Dec 23; later additions stay out.
  const snapshot = shops.filter((shop) => shop.lastVerified <= "2026-12-23");
  assert.equal(snapshot.length, 74);
  assert.equal(snapshot.filter((shop) => shop.moqBasis === "published").length, 40);
  assert.equal(snapshot.filter((shop) => shop.moqBasis === "published" && shop.minMoq === 1).length, 34);
  assert.equal(snapshot.filter((shop) => shop.moqBasis === "classified").length, 34);
  assert.equal(
    snapshot.filter((shop) => shop.moqBasis === "classified" && shop.acceptsOneOffPrototypes).length,
    28,
  );
  assert.equal(snapshot.filter((shop) => shop.acceptsOneOffPrototypes).length, 64);
  assert.equal(snapshot.filter((shop) => shop.kind === "network").length, 3);
  assert.equal(snapshot.filter((shop) => shop.processes.includes("cnc-machining")).length, 26);
  assert.equal(snapshot.filter((shop) => shop.processes.includes("injection-molding")).length, 21);
  assert.equal(
    snapshot.filter((shop) => shop.processes.includes("injection-molding") && shop.moqBasis === "classified").length,
    12,
  );
  const datedLead = snapshot.filter((shop) => {
    const band = leadBand(shop.typicalLeadTime);
    return band === "days" || band === "weeks";
  });
  assert.equal(datedLead.length, 38);
  assert.equal(datedLead.filter((shop) => shop.moqBasis === "published").length, 29);
  const quotedLead = snapshot.filter((shop) => leadBand(shop.typicalLeadTime) === "quoted");
  assert.equal(quotedLead.length, 36);
  assert.equal(quotedLead.filter((shop) => shop.moqBasis === "published").length, 11);
  const instant = snapshot.filter((shop) => shop.quoteMethod === "instant-quote");
  assert.equal(instant.length, 16);
  assert.equal(instant.filter((shop) => shop.moqBasis === "published" && shop.minMoq === 1).length, 12);
  const emailOrForm = snapshot.filter((shop) => shop.quoteMethod === "email-and-form");
  assert.equal(emailOrForm.length, 31);
  assert.equal(emailOrForm.filter((shop) => shop.moqBasis === "published").length, 17);
  const withFormats = snapshot.filter((shop) => shop.acceptedFormats?.length);
  assert.equal(withFormats.length, 23);
  assert.equal(withFormats.filter((shop) => shop.acceptedFormats?.includes("PDF")).length, 11);
  for (const id of [
    "poeller-precision",
    "mrs-machining",
    "mack-molding",
    "seaway-plastics",
    "titan-works-manufacturing",
    "center-tool-co",
    "approved-sheet-metal",
    "xcentric",
  ]) {
    assert.ok(shops.some((shop) => shop.id === id), id);
  }
  const masking = bySlug.get("anodizing-masking-small-batch-cnc");
  assert.ok(masking);
  assert.equal(masking.title, 'Why "black anodized" on a STEP file stalls small-batch assemblies');
  assert.equal(masking.published, "2026-12-25");
  assert.equal(masking.sourceHref, "https://x.com/zesmirfab/status/2136073721421107368");
  for (const href of [
    "/shop/anoplate",
    "/shop/aotco",
    "/shop/sendcutsend",
    "/shop/front-panel-express",
    "/shop/emachineshop",
    "/process/anodizing",
    "/process/cnc-machining",
    "/compare/sendcutsend-alternatives",
    "/agents",
  ]) {
    assert.ok(masking.links.some((link) => link.href === href), href);
  }
  const maskingText = masking.sections.flatMap((section) => section.paragraphs).join(" ");
  assert.match(maskingText, /zesmirfab on X/);
  assert.match(maskingText, /0\.0002 to 0\.001 in/);
  assert.match(maskingText, /MIL-A-8625 Type II Class 2 black/);
  assert.match(maskingText, /DWG and PDF/);
  const anodizingCount = shopsForProcess("anodizing").length;
  assert.equal(anodizingCount, 19);
  assert.match(maskingText, new RegExp(`The ${anodizingCount} US shops`));
  assert.match(maskingText, /filter all verified US floors/);
  const paths = publicPaths();
  for (const href of masking.links.map((link) => link.href)) {
    assert.ok(paths.includes(href), href);
  }
  for (const id of ["anoplate", "aotco", "sendcutsend", "front-panel-express", "emachineshop"]) {
    assert.ok(shops.some((shop) => shop.id === id), id);
  }
  const anoplate = shops.find((shop) => shop.id === "anoplate");
  assert.ok(anoplate);
  assert.equal(anoplate.city, "Syracuse");
  assert.equal(anoplate.state, "NY");
  assert.deepEqual(anoplate.acceptedFormats, ["DWG", "PDF"]);
  const send = shops.find((shop) => shop.id === "sendcutsend");
  assert.ok(send);
  assert.equal(send.city, "Reno");
  assert.equal(send.state, "NV");
  assert.equal(send.minMoq, 1);
  assert.equal(send.moqBasis, "published");
  assert.match(send.tolerance ?? "", /±0\.005 in laser and CNC-routed/);
  assert.match(send.typicalLeadTime, /Cutting about 1–4 business days/);
  assert.match(send.typicalLeadTime, /Anodizing adds 1–7/);
  const panels = shops.find((shop) => shop.id === "front-panel-express");
  assert.ok(panels);
  assert.equal(panels.city, "Kent");
  assert.equal(panels.state, "WA");
  assert.equal(panels.minMoq, 1);
  assert.equal(panels.moqBasis, "published");
  assert.match(panels.typicalLeadTime, /5 business days for orders up to \$2,000/);
  const ems = shops.find((shop) => shop.id === "emachineshop");
  assert.ok(ems);
  assert.equal(ems.city, "Mahwah");
  assert.equal(ems.state, "NJ");
  assert.equal(ems.minMoq, 1);
  assert.equal(ems.moqBasis, "published");
  assert.ok(ems.processes.includes("cnc-machining") && ems.processes.includes("anodizing"));
  assert.match(ems.tolerance ?? "", /±0\.005 in linear/);
  assert.match(ems.tolerance ?? "", /0\.002 in span/);
  const aotco = shops.find((shop) => shop.id === "aotco");
  assert.ok(aotco);
  assert.equal(aotco.city, "Billerica");
  assert.equal(aotco.state, "MA");
  assert.equal(aotco.dfmSupport, true);
  assert.match(aotco.typicalLeadTime, /Prototypes and production lines/);
  const pcbNote = bySlug.get("clean-drc-not-fab-ready-pcb");
  assert.ok(pcbNote);
  assert.equal(pcbNote.title, "A clean DRC isn't a buildable board: where small-batch PCBA actually stalls");
  assert.equal(pcbNote.published, "2026-12-28");
  assert.equal(pcbNote.sourceHref, "https://x.com/MattiaFiumara/status/2137473636009488663");
  for (const href of [
    "/shop/screaming-circuits",
    "/shop/cyber-city-circuits",
    "/shop/cusack-electronics",
    "/shop/advanced-pcb",
    "/shop/sierra-circuits",
    "/shop/circuithub",
    "/find/no-minimum-us-pcb-assembly",
    "/process/pcb",
    "/agents",
  ]) {
    assert.ok(pcbNote.links.some((link) => link.href === href), href);
  }
  const pcbText = pcbNote.sections.flatMap((section) => section.paragraphs).join(" ");
  assert.match(pcbText, /Mattia Fiumara/);
  assert.match(pcbText, /28 AI routing attempts/);
  assert.match(pcbText, /zero DRC and ERC errors/);
  assert.match(pcbText, /MOQ of 400/);
  assert.match(pcbText, /Digi-Key/);
  assert.match(pcbText, /clock starts when the materials are in/);
  assert.match(pcbText, /parts, boards, and stencil arrive/);
  assert.match(pcbText, /11 US fabs and assemblers/);
  assert.match(pcbText, /turnkey assembled boards in as fast as 5 days/);
  assert.match(pcbText, /prototypes and production batches from 3 days/);
  const pcbCount = shopsForProcess("pcb").length;
  assert.equal(pcbCount, 11);
  assert.match(pcbText, new RegExp(`lists ${pcbCount} US fabs and assemblers`));
  for (const href of pcbNote.links.map((link) => link.href)) {
    assert.ok(paths.includes(href), href);
  }
  const screaming = shops.find((shop) => shop.id === "screaming-circuits");
  assert.ok(screaming);
  assert.equal(screaming.city, "Canby");
  assert.equal(screaming.state, "OR");
  assert.equal(screaming.minMoq, 1);
  assert.equal(screaming.moqBasis, "published");
  assert.match(screaming.typicalLeadTime, /24 hours, 48 hours, 5 days, and 10 days/);
  assert.match(screaming.typicalLeadTime, /clock starts when the materials are in/);
  assert.match(screaming.notes, /do not fabricate bare boards/);
  const cyber = shops.find((shop) => shop.id === "cyber-city-circuits");
  assert.ok(cyber);
  assert.equal(cyber.city, "North Augusta");
  assert.equal(cyber.state, "SC");
  assert.equal(cyber.minMoq, 1);
  assert.equal(cyber.moqBasis, "published");
  assert.match(cyber.typicalLeadTime, /3-day, 5-day, and 10-day turns/);
  assert.match(cyber.typicalLeadTime, /parts, boards, and stencil arrive/);
  const cusack = shops.find((shop) => shop.id === "cusack-electronics");
  assert.ok(cusack);
  assert.equal(cusack.city, "Holland");
  assert.equal(cusack.state, "MI");
  assert.equal(cusack.minMoq, 1);
  assert.equal(cusack.moqBasis, "published");
  const advanced = shops.find((shop) => shop.id === "advanced-pcb");
  assert.ok(advanced);
  assert.equal(advanced.city, "Aurora");
  assert.equal(advanced.state, "CO");
  assert.match(advanced.notes, /1 to 1000 and up/);
  const sierra = shops.find((shop) => shop.id === "sierra-circuits");
  assert.ok(sierra);
  assert.match(sierra.typicalLeadTime, /Turnkey assembled PCBs in as fast as 5 days/);
  const hub = shops.find((shop) => shop.id === "circuithub");
  assert.ok(hub);
  assert.match(hub.typicalLeadTime, /Prototypes and production batches from 3 days/);
  assert.equal(hub.agentQuoting, "mcp-auth");
  const cadNote = bySlug.get("ai-cad-quote-desk");
  assert.ok(cadNote);
  assert.equal(cadNote.title, "The model is free now. The drawing isn't.");
  assert.equal(cadNote.published, "2026-12-29");
  assert.equal(cadNote.sourceHref, "https://x.com/kamiloai/status/2137125917910573109");
  assert.equal(
    cadNote.dek,
    "AI can produce valid geometry in minutes. A small shop still has to guess which surfaces matter, and that guessing is now the slowest part of a quote.",
  );
  for (const href of [
    "/process/cnc-machining",
    "/shop/poeller-precision",
    "/shop/richardson-metals",
    "/shop/fathom",
    "/shop/austin-custom-cnc",
    "/agents",
    "/blog/lot-charge-step-only-rfq",
  ]) {
    assert.ok(cadNote.links.some((link) => link.href === href), href);
  }
  const cadText = cadNote.sections.flatMap((section) => section.paragraphs).join(" ");
  assert.match(cadText, /As of December 29, 2026/);
  assert.match(cadText, /35 direct US floors under CNC machining/);
  assert.match(cadText, /Eighteen take quotes by email or by email plus a form/);
  assert.match(cadText, /nine run instant quotes/);
  assert.match(cadText, /Thirteen publish the file formats they accept/);
  assert.match(cadText, /eight of those name PDF/);
  assert.match(cadText, /nightmare for every machine shop quoting desk/);
  assert.match(cadText, /the model isn't the expensive part/);
  assert.match(cadText, /FDM at ±0\.05 mm/);
  assert.match(cadText, /30-year-old drawing can look just as precise in CAD/);
  assert.match(cadText, /check_rfq/);
  assert.match(cadText, /STEP package with no 2D PDF/);
  assert.match(cadText, /vague materials such as "aluminum/);
  assert.match(cadText, /file formats the named shop does not accept/);
  for (const href of cadNote.links.map((link) => link.href)) {
    assert.ok(paths.includes(href), href);
  }
  const poeller = shops.find((shop) => shop.id === "poeller-precision");
  assert.ok(poeller);
  assert.equal(poeller.city, "Lake City");
  assert.equal(poeller.state, "MN");
  assert.deepEqual(poeller.acceptedFormats, ["DXF", "PDF", "STEP"]);
  assert.match(poeller.typicalLeadTime, /within one business day/);
  const richardson = shops.find((shop) => shop.id === "richardson-metals");
  assert.ok(richardson);
  assert.equal(richardson.city, "Colorado Springs");
  assert.equal(richardson.state, "CO");
  assert.ok(richardson.acceptedFormats?.includes("SolidWorks"));
  assert.ok(richardson.acceptedFormats?.includes("Inventor"));
  assert.ok(richardson.acceptedFormats?.includes("PDF"));
  const fathom = shops.find((shop) => shop.id === "fathom");
  assert.ok(fathom);
  assert.equal(fathom.city, "Hartland");
  assert.equal(fathom.state, "WI");
  assert.equal(fathom.quoteMethod, "web-form");
  const austin = shops.find((shop) => shop.id === "austin-custom-cnc");
  assert.ok(austin);
  assert.equal(austin.dfmCheck, "instant-automated");
  assert.equal(austin.mcpAuth, "keyless");
  assert.match(austin.agentNote ?? "", /Prices are estimates/);
  assert.match(austin.agentNote ?? "", /confirms price and timing before cutting/);
  const resinNote = bySlug.get("resin-minimum-molding-moq");
  assert.ok(resinNote);
  assert.equal(resinNote.title, "The resin minimum behind your molding minimum");
  assert.equal(resinNote.published, "2026-12-30");
  assert.equal(resinNote.sources?.[0]?.href, "https://x.com/lucasme_12/status/2138051947878097228");
  assert.equal(resinNote.sources?.[1]?.href, "https://x.com/astra_weii/status/2138268832074473684");
  for (const href of [
    "/shop/armstrong-rm",
    "/shop/harbec",
    "/shop/crescent-industries",
    "/shop/allan-industries",
    "/shop/uniflex",
    "/find/short-run-us-injection-molding",
    "/process/urethane-casting",
    "/process/injection-molding",
  ]) {
    assert.ok(resinNote.links.some((link) => link.href === href), href);
  }
  const resinText = resinNote.sections.flatMap((section) => section.paragraphs).join(" ");
  assert.match(resinText, /purveyor of polymers/);
  assert.match(resinText, /our own personal pain in buying raw plastics for manufacturing/);
  assert.match(resinText, /where a factory pays for far more resin than a new product run/);
  assert.match(resinText, /the material certificate arrives with the shipment and the lot number matches the packaging/);
  assert.match(resinText, /astra_weii on X/);
  assert.match(resinText, /quantities from 1 to 5,000/);
  assert.match(resinText, /rapid injection with cast tooling/);
  assert.match(resinText, /ISO 9001:2015 is claimed/);
  assert.match(resinText, /classifies it at 25/);
  assert.match(resinText, /ISO 13485 and ITAR/);
  assert.match(resinText, /classified at 100/);
  assert.match(resinText, /Material CoC on request/);
  assert.match(resinText, /FAI\/PPAP scoped per job/);
  assert.match(resinText, /no strict minimum for cast urethane/);
  assert.match(resinText, /2-4 weeks for runs of 1 to 10 units/);
  for (const href of resinNote.links.map((link) => link.href)) {
    assert.ok(paths.includes(href), href);
  }
  const armstrong = shops.find((shop) => shop.id === "armstrong-rm");
  assert.ok(armstrong);
  assert.equal(armstrong.city, "East Syracuse");
  assert.equal(armstrong.state, "NY");
  assert.match(armstrong.notes, /quantities from 1 to 5,000/);
  assert.match(armstrong.notes, /rapid injection with cast tooling/);
  assert.match(armstrong.notes, /ISO 9001:2015 is claimed/);
  const harbec = shops.find((shop) => shop.id === "harbec");
  assert.ok(harbec);
  assert.equal(harbec.city, "Ontario");
  assert.equal(harbec.state, "NY");
  assert.equal(harbec.moqBasis, "classified");
  assert.equal(harbec.minMoq, 25);
  assert.match(harbec.notes, /medical and aerospace components/);
  const crescent = shops.find((shop) => shop.id === "crescent-industries");
  assert.ok(crescent);
  assert.equal(crescent.city, "New Freedom");
  assert.equal(crescent.state, "PA");
  assert.equal(crescent.moqBasis, "classified");
  assert.equal(crescent.minMoq, 100);
  assert.match(crescent.notes, /ISO 13485 and ITAR are claimed/);
  assert.match(crescent.notes, /cleanroom work/);
  const allan = shops.find((shop) => shop.id === "allan-industries");
  assert.ok(allan);
  assert.equal(allan.city, "Kansas City");
  assert.equal(allan.state, "MO");
  assert.match(allan.notes, /Material CoC on request/);
  assert.match(allan.notes, /FAI\/PPAP scoped per job/);
  const uniflex = shops.find((shop) => shop.id === "uniflex");
  assert.ok(uniflex);
  assert.equal(uniflex.city, "Brighton");
  assert.equal(uniflex.state, "MI");
  assert.match(uniflex.notes, /no strict minimum order quantity/);
  assert.match(uniflex.typicalLeadTime, /1-10 units: 2-4 weeks/);
  const copperNote = bySlug.get("copper-tariff-small-batch-quote");
  assert.ok(copperNote);
  assert.equal(copperNote.title, "What the Jan. 1 copper tariff changes on a small-batch quote");
  assert.equal(copperNote.published, "2026-12-31");
  assert.equal(
    copperNote.sources?.[0]?.href,
    "https://www.whitehouse.gov/presidential-actions/2026/12/further-strengthening-actions-taken-to-adjust-imports-of-copper-into-the-united-states/",
  );
  assert.equal(
    copperNote.sources?.[1]?.href,
    "https://www.whitehouse.gov/fact-sheets/2026/12/fact-sheet-president-donald-j-trump-addresses-national-security-risks-by-protecting-the-american-copper-refining-industry/",
  );
  assert.equal(copperNote.sources?.[2]?.href, "https://x.com/Bobo_Hao_X/status/2138636687907430880");
  assert.equal(copperNote.sources?.[2]?.label, "Bobo_Hao_X market recap flagging the tariff, X");
  for (const href of [
    "/shop/sendcutsend",
    "/shop/osh-cut",
    "/shop/fotofab",
    "/shop/tech-etch",
    "/shop/bokers",
    "/process/laser-cutting",
    "/process/photochemical",
    "/process/stamping",
    "/compare/sendcutsend-alternatives",
  ]) {
    assert.ok(copperNote.links.some((link) => link.href === href), href);
    assert.ok(paths.includes(href), href);
  }
  const copperText = copperNote.sections.flatMap((section) => section.paragraphs).join(" ");
  assert.match(copperText, /15 percent tariff on imported refined copper products listed in its Annex/);
  assert.match(copperText, /12:01 a\.m\. eastern time on January 1, 2027/);
  assert.match(copperText, /30 percent on January 1, 2028/);
  assert.match(copperText, /includes copper alloys/);
  assert.match(copperText, /in addition to any other duties/);
  assert.match(copperText, /in the coming weeks/);
  assert.match(copperText, /50% Section 232 rate since July 2025/);
  assert.match(copperText, /20 of 110 LOWMOQ listings/);
  const copperListings = shops.filter((shop) =>
    /copper|brass|bronze/i.test(`${shop.materials.join(" ")} ${shop.notes}`),
  );
  assert.equal(shops.length, 113);
  assert.equal(copperListings.length, 23);
  const sendcutsend = shops.find((shop) => shop.id === "sendcutsend");
  assert.ok(sendcutsend);
  assert.ok(sendcutsend.materials.includes("Brass"));
  assert.ok(sendcutsend.materials.includes("Copper"));
  assert.equal(sendcutsend.moqBasis, "published");
  assert.match(sendcutsend.notes, /No minimum/);
  assert.match(sendcutsend.typicalLeadTime, /1–4 business days/);
  const oshCut = shops.find((shop) => shop.id === "osh-cut");
  assert.ok(oshCut);
  assert.ok(oshCut.materials.includes("Copper"));
  assert.ok(oshCut.materials.includes("Brass"));
  assert.match(oshCut.notes, /No minimum/);
  assert.match(oshCut.typicalLeadTime, /about 3 business days/);
  const fotofab = shops.find((shop) => shop.id === "fotofab");
  assert.ok(fotofab);
  assert.ok(fotofab.materials.includes("Copper alloys"));
  assert.equal(fotofab.moqBasis, "classified");
  assert.match(fotofab.notes, /two sheets, not two pieces/);
  assert.match(fotofab.typicalLeadTime, /10 business days standard/);
  const techEtch = shops.find((shop) => shop.id === "tech-etch");
  assert.ok(techEtch);
  assert.ok(techEtch.materials.includes("Beryllium copper"));
  assert.equal(techEtch.moqBasis, "classified");
  assert.match(techEtch.typicalLeadTime, /flat parts 2–5 days/);
  const bokers = shops.find((shop) => shop.id === "bokers");
  assert.ok(bokers);
  assert.ok(bokers.materials.includes("Brass"));
  assert.ok(bokers.materials.includes("Copper"));
  assert.equal(bokers.moqBasis, "published");
  assert.equal(bokers.minMoq, 25);
  assert.match(bokers.notes, /minimum run of 25/);
  const blanketNote = bySlug.get("blanket-po-vs-extra-stock");
  assert.ok(blanketNote);
  assert.equal(blanketNote.title, "The extra parts on the shelf aren't free");
  assert.equal(blanketNote.published, "2027-01-01");
  assert.equal(blanketNote.sourceHref, "https://x.com/MFG_SMB/status/2138696684192358529");
  for (const href of [
    "/shop/partsbadger",
    "/shop/armstrong-rm",
    "/shop/front-panel-express",
    "/shop/poeller-precision",
    "/process/cnc-machining",
    "/compare/xometry-alternatives",
    "/blog/lot-charge-step-only-rfq",
  ]) {
    assert.ok(blanketNote.links.some((link) => link.href === href), href);
    assert.ok(paths.includes(href), href);
  }
  const blanketText = blanketNote.sections.flatMap((section) => section.paragraphs).join(" ");
  assert.match(blanketText, /about \$80k of aluminum manifolds that we scrapped/);
  assert.match(
    blanketText,
    /The idea of running out a bit of extra stock and holding parts on your shelf that are not on a blanket PO is just adding risk and overhead/,
  );
  assert.match(blanketText, /a product line that they stopped making/);
  assert.match(blanketText, /fills down time/);
  assert.match(blanketText, /sometimes it works for 5 or 10 years/);
  assert.match(
    blanketText,
    /how much you can work an agreement out with your customer that they will buy before any revisions or product line cancellations/,
  );
  assert.match(blanketText, /quantities from 1 to 100,000 or more/);
  assert.match(blanketText, /ISO 9001:2015 and AS9100D are claimed/);
  assert.match(blanketText, /quantities from 1 to 5,000 across casting, RIM, and CNC/);
  assert.match(blanketText, /no production minimum/);
  assert.match(blanketText, /volume discounts starting at five of the same design/);
  assert.match(blanketText, /5 business days for orders up to \$2,000/);
  assert.match(blanketText, /run by one machinist/);
  assert.match(blanketText, /within one business day/);
  const partsbadger = shops.find((shop) => shop.id === "partsbadger");
  assert.ok(partsbadger);
  assert.equal(partsbadger.city, "Cedarburg");
  assert.equal(partsbadger.state, "WI");
  assert.match(partsbadger.notes, /quantities from 1 to 100,000 or more/);
  assert.match(partsbadger.notes, /ISO 9001:2015 and AS9100D are claimed/);
  assert.equal(armstrong.city, "East Syracuse");
  assert.equal(armstrong.state, "NY");
  assert.match(armstrong.notes, /quantities from 1 to 5,000/);
  assert.ok(armstrong.processes.includes("casting"));
  assert.match(armstrong.notes, /RIM polyurethane/);
  assert.ok(armstrong.processes.includes("cnc-machining"));
  assert.equal(panels.city, "Kent");
  assert.equal(panels.state, "WA");
  assert.match(panels.notes, /No production minimum/);
  assert.match(panels.notes, /Volume discounts start at five of the same design/);
  assert.match(panels.typicalLeadTime, /5 business days for orders up to \$2,000/);
  assert.equal(poeller.city, "Lake City");
  assert.equal(poeller.state, "MN");
  assert.match(poeller.notes, /run by one machinist/);
  assert.match(poeller.notes, /one-off prototype or a production run/);
  assert.match(poeller.typicalLeadTime, /within one business day/);
  const article = articleJsonLd(fieldNotes[0]);
  assert.equal(article["@type"], "Article");
  assert.match(String(article.url), /^https:\/\/lowmoq.org\/blog\//);
});

test("legacy notes URLs permanently map to the blog", async () => {
  assert.equal(notesToBlogLocation("/notes"), "/blog");
  assert.equal(notesToBlogLocation("/notes/"), "/blog");
  assert.equal(notesToBlogLocation("/notes/starship-stainless"), "/blog/starship-stainless");
  assert.equal(notesToBlogLocation("/notes/starship-stainless", "?utm_source=alertsmail"), "/blog/starship-stainless?utm_source=alertsmail");
  assert.equal(
    notesToBlogLocation("/notes/starship-stainless&utm_source=alertsmail"),
    "/blog/starship-stainless?utm_source=alertsmail",
  );
  assert.equal(notesToBlogLocation("/blog"), null);

  const index = notesRedirectResponse(new Request("https://lowmoq.org/notes"));
  assert.equal(index.status, 301);
  assert.equal(index.headers.get("Location"), "/blog");

  const post = notesRedirectResponse(new Request("https://lowmoq.org/notes/forty-eight-hour-rfq"));
  assert.equal(post.status, 301);
  assert.equal(post.headers.get("Location"), "/blog/forty-eight-hour-rfq");

  const { GET: notesIndex } = await import("../src/app/notes/route");
  const { GET: notesSlug } = await import("../src/app/notes/[slug]/route");
  const indexRoute = notesIndex(new Request("https://lowmoq.org/notes"));
  assert.equal(indexRoute.status, 301);
  assert.equal(indexRoute.headers.get("Location"), "/blog");
  const slugRoute = notesSlug(new Request("https://lowmoq.org/notes/small-batch-plastics"));
  assert.equal(slugRoute.status, 301);
  assert.equal(slugRoute.headers.get("Location"), "/blog/small-batch-plastics");

  const redirects = await nextConfig.redirects?.();
  assert.deepEqual(redirects, [
    { source: "/notes", destination: "/blog", statusCode: 301 },
    { source: "/notes/:slug", destination: "/blog/:slug", statusCode: 301 },
  ]);
});

test("blog pages keep canonical URLs on /blog", async () => {
  const { metadata } = await import("../src/app/blog/page");
  assert.equal(metadata.alternates?.canonical, "https://lowmoq.org/blog");
  const { generateMetadata } = await import("../src/app/blog/[slug]/page");
  const meta = await generateMetadata({ params: Promise.resolve({ slug: "starship-stainless" }) });
  assert.equal(meta.alternates?.canonical, "https://lowmoq.org/blog/starship-stainless");
});
