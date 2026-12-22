import { useEffect } from "react";

const SITE_NAME = "OpenCart";
const DEFAULT_IMAGE = "/icon-512.png";

type JsonLd = Record<string, unknown>;

export type SeoOptions = {
  title: string;
  description?: string;
  path?: string;
  image?: string | null;
  type?: "website" | "product" | "article";
  noindex?: boolean;
  jsonLd?: JsonLd | JsonLd[];
};

function upsertMeta(
  attribute: "name" | "property",
  key: string,
  content: string
) {
  let element = document.head.querySelector<HTMLMetaElement>(
    `meta[${attribute}="${key}"]`
  );
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute("content", content);
}

function absolute(path: string) {
  return new URL(path, window.location.origin).toString();
}

export function useSeo({
  title,
  description,
  path,
  image,
  type = "website",
  noindex = false,
  jsonLd,
}: SeoOptions) {
  const jsonLdText = jsonLd ? JSON.stringify(jsonLd) : null;

  useEffect(() => {
    const fullTitle =
      title.includes(SITE_NAME) || title === SITE_NAME
        ? title
        : `${title} · ${SITE_NAME}`;
    document.title = fullTitle;

    const url = absolute(path ?? window.location.pathname);
    const socialImage = absolute(image ?? DEFAULT_IMAGE);

    if (description) upsertMeta("name", "description", description);
    upsertMeta("property", "og:title", fullTitle);
    if (description) upsertMeta("property", "og:description", description);
    upsertMeta("property", "og:type", type);
    upsertMeta("property", "og:url", url);
    upsertMeta("property", "og:site_name", SITE_NAME);
    upsertMeta("property", "og:image", socialImage);
    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", fullTitle);
    if (description) upsertMeta("name", "twitter:description", description);
    upsertMeta("name", "twitter:image", socialImage);

    let canonical = document.head.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]'
    );
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = url;

    const robots = document.head.querySelector<HTMLMetaElement>(
      'meta[name="robots"]'
    );
    if (noindex) {
      if (robots) robots.content = "noindex, nofollow";
      else upsertMeta("name", "robots", "noindex, nofollow");
    } else {
      robots?.remove();
    }

    if (jsonLdText) {
      let script = document.getElementById(
        "seo-jsonld"
      ) as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement("script");
        script.type = "application/ld+json";
        script.id = "seo-jsonld";
        document.head.appendChild(script);
      }
      script.textContent = jsonLdText;
    } else {
      document.getElementById("seo-jsonld")?.remove();
    }
  }, [title, description, path, image, type, noindex, jsonLdText]);
}
