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
  assert.equal(fieldNotes.length, 13);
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
  assert.equal(anodizingCount, 13);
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
