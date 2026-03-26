function createLinkElementFromRaw(rawValue) {
  if (typeof document === "undefined") {
    return null;
  }

  const template = document.createElement("template");
  template.innerHTML = rawValue.trim();
  const link = template.content.querySelector("link");

  if (!link) {
    return null;
  }

  return link.cloneNode(true);
}

export function parseIconLink(rawValue) {
  if (typeof rawValue !== "string") {
    return null;
  }

  const trimmed = rawValue.trim();
  if (!trimmed) {
    return null;
  }

  if (!/^<link\b/i.test(trimmed)) {
    return {
      href: trimmed,
      rel: "",
      type: "",
      sizes: "",
      raw: trimmed,
      linkElement: null,
    };
  }

  const linkElement = createLinkElementFromRaw(trimmed);
  if (!linkElement) {
    return null;
  }

  const href = linkElement.getAttribute("href") || "";
  if (!href) {
    return null;
  }

  return {
    href: href.trim(),
    rel: (linkElement.getAttribute("rel") || "").trim(),
    type: (linkElement.getAttribute("type") || "").trim(),
    sizes: (linkElement.getAttribute("sizes") || "").trim(),
    raw: trimmed,
    linkElement,
  };
}

export function resolveIconUrl(rawValue) {
  const parsed = parseIconLink(rawValue);
  const href = parsed?.href || "";

  if (resolveMaterialSymbolName(href)) {
    return "";
  }

  return href;
}

function extractMaterialIconFromSelection(value) {
  if (!value) {
    return "";
  }

  const normalizedValue = value.replace(/\+/g, " ");
  const selectedMatch = normalizedValue.match(/[?&]selected=([^&]+)/i);
  const selectedValue = selectedMatch?.[1];

  if (!selectedValue) {
    return "";
  }

  const decodedValue = decodeURIComponent(selectedValue).trim();
  const iconName = decodedValue.split(":").pop()?.trim() || "";

  return iconName.replace(/\s+/g, "_");
}

export function resolveMaterialSymbolName(rawValue) {
  const parsed = parseIconLink(rawValue);
  const href = parsed?.href || (typeof rawValue === "string" ? rawValue.trim() : "");

  const isGoogleCssIcon = href.includes("fonts.googleapis.com/css2");
  const isGoogleIconsPage = href.includes("fonts.google.com/icons");

  if (!href || (!isGoogleCssIcon && !isGoogleIconsPage)) {
    return "";
  }

  try {
    const url = new URL(href, "https://dummy.local");
    const iconNames = url.searchParams.get("icon_names") || "";
    const fromCss = iconNames.split(",")[0]?.trim() || "";

    if (fromCss) {
      return fromCss;
    }

    return extractMaterialIconFromSelection(url.search);
  } catch {
    const fromSelection = extractMaterialIconFromSelection(href);

    if (fromSelection) {
      return fromSelection;
    }

    const match = href.match(/[?&]icon_names=([^&]+)/i);
    return match?.[1]?.split(",")[0]?.trim() || "";
  }
}

export function syncIconLinks(rawValues, scope = "category") {
  if (typeof document === "undefined") {
    return () => {};
  }

  const head = document.head;
  const nextLinks = rawValues
    .map((value) => parseIconLink(value))
    .filter((item) => item?.href && item?.rel);

  const nextKeys = new Set(nextLinks.map((item) => `${scope}:${item.rel}:${item.href}`));

  head
    .querySelectorAll(`link[data-codex-icon-scope="${scope}"]`)
    .forEach((node) => {
      const key = `${scope}:${node.getAttribute("rel") || ""}:${node.getAttribute("href") || ""}`;
      if (!nextKeys.has(key)) {
        node.remove();
      }
    });

  nextLinks.forEach((item) => {
    const key = `${scope}:${item.rel}:${item.href}`;
    let link = head.querySelector(`link[data-codex-icon-key="${key}"]`);

    if (!link) {
      link = item.linkElement?.cloneNode(true) || document.createElement("link");
      link.setAttribute("data-codex-icon-scope", scope);
      link.setAttribute("data-codex-icon-key", key);
      head.appendChild(link);
    }

    if (item.linkElement) {
      Array.from(link.attributes).forEach((attr) => {
        if (!attr.name.startsWith("data-codex-icon-")) {
          link.removeAttribute(attr.name);
        }
      });
      Array.from(item.linkElement.attributes).forEach((attr) => {
        link.setAttribute(attr.name, attr.value);
      });
    } else {
      link.setAttribute("rel", item.rel);
      link.setAttribute("href", item.href);

      if (item.type) {
        link.setAttribute("type", item.type);
      } else {
        link.removeAttribute("type");
      }

      if (item.sizes) {
        link.setAttribute("sizes", item.sizes);
      } else {
        link.removeAttribute("sizes");
      }
    }
  });

  return () => {
    head
      .querySelectorAll(`link[data-codex-icon-scope="${scope}"]`)
      .forEach((node) => node.remove());
  };
}
