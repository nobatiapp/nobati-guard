import tips from "./tips.fa.json";

const nobatiOrigin = "https://nobati.app";
const profileApi = "https://api.nobati.app/v1/jobs/username/";
const allTips = [...tips.customers, ...tips.businesses];

export default {
  async fetch(request, env, context) {
    const url = new URL(request.url);
    const preview = /^\/_guard\/profile\/([a-z0-9_]{3,30})$/i.exec(url.pathname);
    if (request.method === "GET" && preview) {
      return getProfilePreview(url, preview[1].toLowerCase(), context);
    }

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

async function getProfilePreview(url, username, context) {
  const cacheKey = new Request(new URL("/_guard/cache/v1/profile/" + username, url));
  const cache = caches.default;
  const cached = await cache.match(cacheKey);
  if (cached) return sendProfile(cached, "HIT");

  let job;
  try {
    const result = await fetch(profileApi + username, {
      redirect: "manual",
      signal: AbortSignal.timeout(2500)
    });
    if (!result.ok) {
      return profileError(result.status === 404 ? 404 : 502);
    }
    job = (await result.json()).data;
  } catch {
    return profileError(502);
  }

  if (job?.username !== username || typeof job.title !== "string" || !job.title.trim()) {
    return profileError(404);
  }

  const city = job.address?.city;
  const profile = Response.json({
    data: {
      username,
      title: job.title,
      categoryName: typeof job.categoryName === "string" ? job.categoryName : "",
      address: { city: typeof city === "string" ? city : "" }
    }
  }, {
    headers: {
      "Cache-Control": "public, max-age=300",
      "X-Content-Type-Options": "nosniff"
    }
  });

  context.waitUntil(cache.put(cacheKey, profile.clone()));
  return sendProfile(profile, "MISS");
}

function sendProfile(profile, status) {
  const response = new Response(profile.body, profile);
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("X-Nobati-Profile-Cache", status);
  return response;
}

function profileError(status) {
  return new Response(null, { status, headers: { "Cache-Control": "no-store" } });
}
