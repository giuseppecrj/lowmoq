import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { SubmitForm } from "@/components/SubmitForm";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/meta";
import { REPO_URL } from "@/lib/site";

const title = "Submit a shop | LOWMOQ";
const description = "Submit a US small-batch manufacturer for review with the shop website and your email. Optional specs can wait. The filing stays off the public list until it is checked.";

export const metadata: Metadata = pageMeta({ title, description, path: "/submit" });

export default function SubmitPage() {
  return (
    <div className="page shop-page">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Directory", path: "/" },
          { name: "Submit a shop", path: "/submit" },
        ])}
      />
      <header className="titleblock">
        <div className="tb-title">
          <h1>Submit a shop</h1>
          <p className="lede">
            US shop owners and makers can file a manufacturer with the shop website and a contact email. Extra specs are optional. The filing is held for review and does not join the public index on its own.
          </p>
        </div>
      </header>
      <nav className="landings" aria-label="Site">
        <Link href="/">Directory</Link>
        <Link href="/blog">Blog</Link>
        <Link href="/partner">Partner</Link>
      </nav>
      <SubmitForm />
      <p className="fine" style={{ marginTop: 16 }}>
        Catalog corrections can also go as a pull request on <a href={REPO_URL}>GitHub</a>.
      </p>
      <p className="fine" style={{ marginTop: 16 }}>
        <Link href="/">Back to the directory</Link>
      </p>
    </div>
  );
}
