# LOWMOQ

LOWMOQ (`https://lowmoq.org`) is a verified catalog of US small-batch and low-MOQ manufacturers. Each listing is taken from the shop’s own site. The catalog does not invent reviews, customer counts, or a piece minimum the shop did not print.

Source: [https://github.com/giuseppecrj/lowmoq](https://github.com/giuseppecrj/lowmoq)

## Catalog

Shop rows live in `src/data/shops.ts` and `src/data/shops-extra.ts`. `src/lib/shop-schema.ts` is the bar `npm run validate` enforces.

`moqBasis: "published"` means the shop printed a piece floor; `minMoq` is that number. `moqBasis: "classified"` means the shop did not print a floor. Public copy then says the minimum order is not published. `publishedMoq` on the API is that printed number, or `null`.

`kind: "floor"` is a manufacturer. `kind: "network"` is a marketplace that routes the job. A multi-plant manufacturer stays `floor`.

## Develop

```bash
npm ci
npm run dev
npm run verify
npm run build:cf
```

`npm run dev` serves the Next.js app. `npm run verify` runs typecheck, lint, validate, test, and build. `npm run build:cf` writes the Cloudflare Worker. Copy `.env.example` to `.env.local` only if you need a desk token or a database URL.

## API and MCP

Read endpoints need no key.

- `GET /api/shops` — list. Query: `process`, `state`, `maxMoq`, `cert`, `directOnly`, `q`.
- `GET /api/shops/{slug}` — one shop.
- `POST /api/mcp` — Streamable HTTP MCP. Tools: `search_shops`, `get_shop`, `draft_rfq`, `check_rfq`. A browser `GET` redirects to `/agents`. Shop JSON includes `rfqEmail`, `acceptedFormats`, and `quoteMethod` when verified.
- `GET /openapi.json`
- `GET /llms.txt`, `GET /llms-full.txt`
- `GET /skills/index.json` — OpenCode HTTP skill catalog. Install: `npx skills add giuseppecrj/lowmoq -a opencode`

```bash
curl -s "https://lowmoq.org/api/shops?process=cnc-machining&directOnly=true&maxMoq=10"
curl -s "https://lowmoq.org/api/shops/partsbadger"
curl -s "https://lowmoq.org/api/mcp" \
  -H "content-type: application/json" \
  -H "accept: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

MCP client config:

```json
{
  "mcpServers": {
    "lowmoq": {
      "url": "https://lowmoq.org/api/mcp"
    }
  }
}
```

The agent guide is `https://lowmoq.org/agents`.

## Contributing

Shop additions and corrections go through [CONTRIBUTING.md](./CONTRIBUTING.md). Run `npm run verify` before opening a pull request.

## License

Code is MIT. The verified shop catalog data is CC BY 4.0. See [LICENSE](./LICENSE).
