const nobatiOrigin = "https://nobati.app";
const apiOrigin = "https://api.nobati.app";
const username = /^\/([a-z0-9_]{3,30})\/?$/i.exec(location.pathname)?.[1]?.toLowerCase();
const destination = new URL(nobatiOrigin);
const heading = document.querySelector("#heading");
const message = document.querySelector("#message");
const retry = document.querySelector("#retry");
const profileLink = document.querySelector("#open-profile");
const browserHint = document.querySelector("#browser-hint");
const profile = document.querySelector("#profile");
const profileTitle = document.querySelector("#profile-title");
const profileDetails = document.querySelector("#profile-details");
const profileInitial = document.querySelector("#profile-initial");
const profileImage = document.querySelector("#profile-image");
let profileLoaded = false;
let profileRequest;

if (username) {
  destination.pathname = username;
  if (new URLSearchParams(location.search).get("book") === "1") {
    destination.searchParams.set("book", "1");
  }
  profileTitle.textContent = "@" + username;
  profileInitial.textContent = username[0].toUpperCase();
  profile.hidden = false;
  profileLink.textContent = "مشاهدهٔ پروفایل";
}

profileLink.href = destination.href;
browserHint.hidden = !/Instagram/i.test(navigator.userAgent);
retry.addEventListener("click", checkConnection);

if (location.pathname === "/" || username) {
  checkConnection();
} else {
  heading.textContent = "این لینک معتبر نیست";
  message.textContent = "لینک کسب‌وکار را بررسی کنید یا به صفحهٔ اصلی نوبتی بروید.";
}

async function checkConnection() {
  document.body.dataset.state = "checking";
  retry.hidden = true;
  heading.textContent = "در حال اتصال به نوبتی";
  message.textContent = "پس از برقراری اتصال، صفحهٔ نوبتی باز می‌شود.";

  const displayReady = Promise.race([
    loadProfile().then(() => wait(1350)),
    wait(2300)
  ]);

  if (await canReachNobati()) {
    await displayReady;
    location.replace(destination.href);
    return;
  }

  document.body.dataset.state = "failed";
  heading.textContent = "اتصال به نوبتی برقرار نشد";
  message.textContent = "اگر از VPN استفاده می‌کنید، آن را خاموش کنید و دوباره تلاش کنید.";
  retry.hidden = false;
}

async function loadProfile() {
  if (!username || profileLoaded) return;

  profileRequest?.abort();
  const controller = new AbortController();
  profileRequest = controller;
  const timeout = window.setTimeout(() => controller.abort(), 4200);

  try {
    const response = await fetch(apiOrigin + "/v1/jobs/username/" + username, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: controller.signal
    });
    if (!response.ok) return;

    const { data: job } = await response.json();
    if (controller.signal.aborted || job?.username?.toLowerCase() !== username) return;
    if (typeof job.title !== "string" || !job.title.trim()) return;

    profileTitle.textContent = job.title;
    profileInitial.textContent = Array.from(job.title.trim())[0].toUpperCase();
    const details = [job.categoryName, job.address?.city].filter(Boolean).join(" · ");
    profileDetails.textContent = details;
    profileDetails.hidden = !details;
    profileLoaded = true;

    if (typeof job.avatar === "string" && job.avatar.startsWith("https://storage.nobatiapp.ir/")) {
      profileImage.onload = () => { profileImage.hidden = false; };
      profileImage.src = job.avatar;
    }
  } catch {
    // The profile preview is optional when the API is unreachable.
  } finally {
    window.clearTimeout(timeout);
  }
}

function canReachNobati() {
  return new Promise(resolve => {
    // A fresh image request confirms browser access without a cross-origin API call.
    const probe = new Image();
    const timeout = window.setTimeout(() => finish(false), 5000);
    probe.referrerPolicy = "no-referrer";
    probe.onload = () => finish(true);
    probe.onerror = () => finish(false);
    probe.src = nobatiOrigin + "/LogoNobati.svg?connection-check=" + Date.now();

    function finish(reachable) {
      window.clearTimeout(timeout);
      probe.onload = null;
      probe.onerror = null;
      resolve(reachable);
    }
  });
}

function wait(milliseconds) {
  return new Promise(resolve => window.setTimeout(resolve, milliseconds));
}
