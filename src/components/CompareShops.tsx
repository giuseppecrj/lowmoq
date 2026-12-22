import Link from "next/link";
import { ShopCards } from "@/components/ShopCards";
import { ShortlistButton } from "@/components/ShortlistButton";
import { moqLabel, placeLine, type Shop } from "@/lib/catalog";
import { capabilityLine } from "@/lib/compare";

export function CompareShops({ rows, caption }: { rows: Shop[]; caption: string }) {
  return (
    <>
      <ShopCards rows={rows} />
      <div className="compare-table-wrap">
        <table className="sheet-table compare-table">
          <caption>{caption}</caption>
          <thead>
            <tr>
              <th>Shop</th>
              <th>Place</th>
              <th>MOQ</th>
              <th>Lead</th>
              <th>Capabilities</th>
              <th>Quote</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((shop) => (
              <tr key={shop.id}>
                <td data-label="Shop">
                  <Link href={`/shop/${shop.id}`} className="shop-name">
                    {shop.name}
                  </Link>
                </td>
                <td data-label="Place">{placeLine(shop)}</td>
                <td data-label="MOQ">{moqLabel(shop)}</td>
                <td data-label="Lead">{shop.typicalLeadTime}</td>
                <td data-label="Capabilities">{capabilityLine(shop)}</td>
                <td data-label="Quote">
                  <div className="compare-actions">
                    <Link href={`/shop/${shop.id}`}>Shop page</Link>
                    <ShortlistButton shopId={shop.id} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
