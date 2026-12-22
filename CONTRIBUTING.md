# Contributing

Add or correct a shop only from that shop’s own site. The public catalog is `src/data/shops.ts` and `src/data/shops-extra.ts`. Schema rules are in `src/lib/shop-schema.ts`.

A listing must be a US shop. Check the primary source URL. Set `lastVerified` to the day you checked (`YYYY-MM-DD`). Never invent an MOQ, a review, a customer count, or an email address.

Required fields: `id`, `code`, `name`, `city`, `state`, `region`, `kind`, `processes`, `minMoq`, `moqBasis`, `acceptsOneOffPrototypes`, `dfmSupport`, `typicalLeadTime`, `materials`, `notes`, `websiteUrl`, `lastVerified`. Optional: `placeDetail`, `address`, `tolerance`, `rfqExtra`, `sweetSpot`, `rfqEmail`, `acceptedFormats`, `quoteMethod`.

- `id` is a lowercase slug. `code` is a unique 2–4 digit string.
- `kind` is `floor` (manufacturer) or `network` (marketplace that routes the job).
- `minMoq` is a printed piece floor with `moqBasis: "published"`. If the shop did not print one, set `moqBasis: "classified"` and say so in `notes`.
- `acceptsOneOffPrototypes` is true only when the site says prototypes or one-offs.
- `websiteUrl` is https. `region` must match the state rules in `shop-schema.ts`.
- `rfqEmail` is a quote-page address from the shop site. `acceptedFormats` are the file types that site names. `quoteMethod` is `email-only`, `email-and-form`, `web-form`, or `instant-quote`.

```bash
npm run verify
```

Open a pull request at [https://github.com/giuseppecrj/lowmoq](https://github.com/giuseppecrj/lowmoq). A shop you did not check does not get a row.
