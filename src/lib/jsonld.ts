import type { FieldNote } from "@/data/field-notes";
import { SITE_NAME, SITE_ORIGIN, processMeta, type Shop } from "./catalog";
import { absoluteUrl, shopPath } from "./site";

export function jsonLdScript(data: object): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function itemListNode(list: Shop[], name: string, url: string) {
  return {
    "@type": "ItemList",
    name,
    url,
    numberOfItems: list.length,
    itemListElement: list.map((shop, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: shop.name,
      url: absoluteUrl(shopPath(shop.id)),
    })),
  };
}

export function homeJsonLd(list: Shop[]) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_ORIGIN}/#organization`,
        name: SITE_NAME,
        url: `${SITE_ORIGIN}/`,
        description: "Directory of US manufacturing shops and manufacturing networks, with published minimums listed separately from unpublished ones.",
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_ORIGIN}/#website`,
        name: SITE_NAME,
        url: `${SITE_ORIGIN}/`,
        publisher: { "@id": `${SITE_ORIGIN}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: `${SITE_ORIGIN}/?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
      itemListNode(list, "LOWMOQ directory", `${SITE_ORIGIN}/`),
    ],
  };
}

export function itemListJsonLd(list: Shop[], name: string, path: string) {
  return {
    "@context": "https://schema.org",
    ...itemListNode(list, name, absoluteUrl(path)),
  };
}

export function shopJsonLd(shop: Shop) {
  const address: Record<string, string> = {
    "@type": "PostalAddress",
    addressCountry: "US",
  };
  if (shop.city) address.addressLocality = shop.city;
  if (shop.state) address.addressRegion = shop.state;
  if (shop.address) address.streetAddress = shop.address;
  return {
    "@context": "https://schema.org",
    "@type": shop.kind === "network" ? "Organization" : "LocalBusiness",
    "@id": absoluteUrl(shopPath(shop.id)),
    name: shop.name,
    url: shop.websiteUrl,
    address,
    areaServed: "US",
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Published processes",
      itemListElement: shop.processes.map((id) => ({
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          name: processMeta(id).label,
          serviceType: processMeta(id).label,
          areaServed: "US",
        },
      })),
    },
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function faqJsonLd(items: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function articleJsonLd(note: FieldNote) {
  const url = absoluteUrl(`/blog/${note.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: note.title,
    description: note.dek,
    datePublished: note.published,
    dateModified: note.published,
    mainEntityOfPage: url,
    url,
    author: { "@type": "Organization", name: SITE_NAME, url: `${SITE_ORIGIN}/` },
    publisher: { "@type": "Organization", name: SITE_NAME, url: `${SITE_ORIGIN}/` },
  };
}
