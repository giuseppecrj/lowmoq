import { REPO_URL } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <a href={REPO_URL} rel="noreferrer">
        GitHub
      </a>
    </footer>
  );
}
