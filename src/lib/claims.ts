import { sql } from "./db";

export async function approvedClaimShopIds(): Promise<string[]> {
  try {
    const rows = await sql<{ shop_id: string }>(
      "select distinct shop_id from shop_claims where status = 'approved'",
    );
    return rows.map((row) => row.shop_id);
  } catch {
    return [];
  }
}

export async function shopIsClaimed(shopId: string): Promise<boolean> {
  try {
    const rows = await sql<{ shop_id: string }>(
      "select shop_id from shop_claims where shop_id = $1 and status = 'approved' limit 1",
      [shopId],
    );
    return rows.length > 0;
  } catch {
    return false;
  }
}
