import Link from "next/link";
import { shops } from "@/data/shops";
import { moqTier, orderedProcesses, placeLine, processMeta, type Shop } from "@/lib/catalog";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { JsonLd } from "./JsonLd";
import { ShopCards } from "./ShopCards";

export function SpecIndex({
  kicker,
  title,
  lede,
  rows,
  jsonLd,
  links,
  path,
}: {
  kicker: string;
  title: string;
  lede: string;
  rows: Shop[];
  jsonLd: object;
  links: { href: string; label: string }[];
  path: string;
}) {
  return (
    <div className="page catalog">
      <JsonLd data={jsonLd} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Directory", path: "/" },
          { name: title, path },
        ])}
      />
      <header className="titleblock">
        <div className="tb-title">
          <p className="kicker">{kicker}</p>
          <h1>{title}</h1>
          <p className="lede">{lede}</p>
        </div>
        <div className="tb-meta">
          <div>
            <span className="tb-k">Shops</span>
            <span className="tb-v">{String(rows.length).padStart(2, "0")}</span>
          </div>
          <div>
            <span className="tb-k">Index</span>
            <span className="tb-v">{String(shops.length).padStart(2, "0")}</span>
          </div>
        </div>
      </header>
      <nav className="landings" aria-label="Related pages">
        <Link href="/">Directory</Link>
        <Link href="/partner">Partner</Link>
        {links.map((link) => (
          <Link key={link.href} href={link.href}>
            {link.label}
          </Link>
        ))}
      </nav>
      <ShopCards rows={rows} />
      <div className="sheet-wrap" style={{ marginTop: 16 }}>
        <table className="sheet-table">
          <caption>{title}</caption>
          <thead>
            <tr>
              <th>LQ</th>
              <th>Shop</th>
              <th>Place</th>
              <th>ST</th>
              <th>Proc</th>
              <th>MOQ</th>
              <th>Lead</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((shop) => (
              <tr key={shop.id}>
                <td className="num" data-label="LQ">
                  <span>{shop.code}</span>
                </td>
                <td data-label="Shop">
                  <span>
                    <Link href={`/shop/${shop.id}`} className="shop-name">
                      {shop.name}
                    </Link>
                  </span>
                </td>
                <td data-label="Place">
                  <span>{placeLine(shop)}</span>
                </td>
                <td data-label="ST">
                  <span>{shop.state}</span>
                </td>
                <td data-label="Proc">
                  <span className="proc">
                    {orderedProcesses(shop.processes).map((id, index) => (
                      <span key={id}>
                        {index > 0 ? " · " : null}
                        <Link href={`/process/${id}`}>{processMeta(id).short}</Link>
                      </span>
                    ))}
                  </span>
                </td>
                <td className="num" data-label="MOQ">
                  <span>
                    {shop.moqBasis === "published" ? (
                      <Link href={`/moq/${moqTier(shop.minMoq)}`}>{shop.minMoq}</Link>
                    ) : (
                      "Not published"
                    )}
                  </span>
                </td>
                <td data-label="Lead">
                  <span className="lead" title={shop.typicalLeadTime}>
                    {shop.typicalLeadTime}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="fine" style={{ marginTop: 16 }}>
        A missing minimum means the shop did not publish one. Confirm it with the shop.{" "}
        <Link href="/submit">Submit a shop</Link>
      </p>
    </div>
  );
}
