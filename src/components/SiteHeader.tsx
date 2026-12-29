import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="wordmark">
          LOWMOQ
        </Link>
        <nav className="site-nav" aria-label="Site">
          <Link href="/sourcing">Sourcing</Link>
          <Link href="/blog">Blog</Link>
          <Link href="/agents">Agents</Link>
          <Link href="/partner">Partner</Link>
          <Link className="header-action" href="/submit">
            Submit shop
          </Link>
        </nav>
      </div>
    </header>
  );
}
