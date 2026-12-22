import type { Metadata } from "next";
import Link from "next/link";
import { DeskClient } from "@/components/DeskClient";

export const metadata: Metadata = {
  title: "LOWMOQ ledger",
  robots: { index: false, follow: false },
};

export default function DeskPage() {
  return (
    <>
      <DeskClient />
      <p className="fine" style={{ maxWidth: 980, margin: "-40px auto 48px", padding: "0 20px" }}>
        <Link href="/">Back to the directory</Link>
      </p>
    </>
  );
}
