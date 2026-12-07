import tips from "./tips.fa.json";

const nobatiOrigin = "https://nobati.app";
const allTips = [...tips.customers, ...tips.businesses];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const profile = /^\/([a-z0-9_]{3,30})\/?$/i.exec(url.pathname);
    if ((url.pathname !== "/" && !profile) || !["GET", "HEAD"].includes(request.method)) {
      return env.ASSETS.fetch(request);
    }

    const page = await env.ASSETS.fetch(new Request(new URL("/", url), { method: request.method }));
    if (!page.ok) return page;

    // Each navigation gets a tip from the active Worker version.
    const response = new Response(page.body, page);
    response.headers.set("Cache-Control", "no-store");
    response.headers.delete("ETag");
    response.headers.delete("Last-Modified");
    if (request.method === "HEAD") return response;

    const destination = new URL(nobatiOrigin);
    if (profile) {
      destination.pathname = profile[1].toLowerCase();
      if (url.searchParams.get("book") === "1") {
        destination.searchParams.set("book", "1");
      }
    }

    const tip = allTips[Math.floor(Math.random() * allTips.length)];
    return new HTMLRewriter()
      .on("#open-profile", {
        element(element) {
          element.setAttribute("href", destination.href);
        }
      })
      .on("#nobati-tip", {
        element(element) {
          element.setInnerContent(tip);
        }
      })
      .transform(response);
  }
};
