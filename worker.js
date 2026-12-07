const nobatiOrigin = "https://nobati.app";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const profile = /^\/([a-z0-9_]{3,30})\/?$/i.exec(url.pathname);
    if (!profile || !["GET", "HEAD"].includes(request.method)) {
      return env.ASSETS.fetch(request);
    }

    const destination = new URL("/" + profile[1].toLowerCase(), nobatiOrigin);
    if (url.searchParams.get("book") === "1") {
      destination.searchParams.set("book", "1");
    }

    const page = await env.ASSETS.fetch(new Request(new URL("/", url), request));
    if (request.method === "HEAD" || !page.ok) return page;

    return new HTMLRewriter()
      .on("#open-profile", {
        element(element) {
          element.setAttribute("href", destination.href);
        }
      })
      .transform(page);
  }
};
