(function () {
  var nobatiOrigin = "https://nobati.app";
  var profileLink = document.getElementById("open-profile");
  var pagesBase = document.body.getAttribute("data-pages-base");
  var previewApi = "/_guard/profile/";
  if (pagesBase !== null) {
    prepareStaticPage(pagesBase);
    previewApi = "https://api.nobati.app/v1/jobs/username/";
  }

  var destination = profileLink.href;
  var username = profileLink.pathname.slice(1);
  var heading = document.getElementById("heading");
  var message = document.getElementById("message");
  var retry = document.getElementById("retry");
  var browserHint = document.getElementById("browser-hint");
  var copyLink = document.getElementById("copy-link");
  var linkText = document.getElementById("link-text");
  var copyStatus = document.getElementById("copy-status");
  var profile = document.getElementById("profile");
  var profileTitle = document.getElementById("profile-title");
  var profileDetails = document.getElementById("profile-details");
  var profileLoaded = false;
  var manualNavigation = false;
  var chromeFallback;
  var profileRequest;

  if (username) {
    profileTitle.textContent = "@" + username;
    document.getElementById("indicator").hidden = true;
    profile.hidden = false;
  }

  browserHint.hidden = !/Instagram|FBAN|FBAV|FB_IAB|Telegram|Twitter/i.test(navigator.userAgent);
  var chromeTarget = getChromeTarget();
  if (chromeTarget) {
    document.getElementById("open-profile-label").textContent = "باز کردن در کروم";
    document.getElementById("chrome-logo").removeAttribute("hidden");
    profileLink.onclick = openChrome;
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) window.clearTimeout(chromeFallback);
    });
  }

  retry.onclick = checkConnection;
  copyLink.onclick = copyDestination;

  checkConnection();

  function prepareStaticPage(base) {
    var path = location.pathname;
    if (base && (path === base || path.indexOf(base + "/") === 0)) {
      path = path.slice(base.length);
    }

    var query = /(?:^|[?&])job=([a-z0-9_]{3,30})(?:&|$)/i.exec(location.search);
    var profile = query || /^\/([a-z0-9_]{3,30})\/?$/i.exec(path);
    if (profile) {
      var booking = /(?:^|[?&])book=1(?:&|$)/.test(location.search);
      profileLink.href = nobatiOrigin + "/" + profile[1].toLowerCase() + (booking ? "?book=1" : "");
    }

    var tips = JSON.parse(document.getElementById("pages-tips").textContent);
    document.getElementById("nobati-tip").textContent = tips[Math.floor(Math.random() * tips.length)];
  }

  function checkConnection() {
    manualNavigation = false;
    document.body.setAttribute("data-state", "checking");
    retry.hidden = true;
    heading.textContent = "در حال اتصال به نوبتی";
    message.textContent = "پس از برقراری اتصال، صفحهٔ نوبتی باز می‌شود.";

    var delayFinished = false;
    var reachable = false;
    var redirectDelay = window.setTimeout(allowRedirect, 2000);

    loadProfile();

    checkImage(function (success) {
      if (success) {
        reachable = true;
        if (delayFinished) openDestination();
        return;
      }

      allowRedirect();
      document.body.setAttribute("data-state", "failed");
      heading.textContent = "اتصال به نوبتی برقرار نشد";
      message.textContent = "اگر از VPN استفاده می‌کنید، آن را خاموش کنید و دوباره تلاش کنید.";
      retry.hidden = false;
      browserHint.hidden = false;
    });

    function allowRedirect() {
      window.clearTimeout(redirectDelay);
      delayFinished = true;
      if (reachable) openDestination();
    }
  }

  function openDestination() {
    if (!manualNavigation) {
      location.replace(destination);
      return;
    }

    document.body.setAttribute("data-state", "ready");
    heading.textContent = "اتصال به نوبتی برقرار شد";
    message.textContent = "برای ادامه، روی دکمهٔ زیر بزنید یا پیوند را در مرورگر باز کنید.";
  }

  function loadProfile() {
    if (!username || profileLoaded || !window.XMLHttpRequest) return;

    if (profileRequest) profileRequest.abort();
    var request = new XMLHttpRequest();
    profileRequest = request;
    request.onload = function () {
      if (request.status === 200) {
        try {
          renderProfile(JSON.parse(request.responseText).data);
        } catch (error) {
          // Keep the username when the profile response is unusable.
        }
      }
    };

    try {
      request.open("GET", previewApi + username, true);
      request.timeout = 4200;
      request.send();
    } catch (error) {
      // The username remains visible if the preview is unavailable.
    }
  }

  function renderProfile(job) {
    if (!job || job.username !== username || typeof job.title !== "string" || !job.title.trim()) return;

    profileTitle.textContent = job.title;
    var city = job.address && job.address.city;
    var details = [job.categoryName, city].filter(Boolean).join(" · ");
    profileDetails.textContent = details;
    profileDetails.hidden = !details;
    profileLoaded = true;
  }

  function checkImage(onComplete) {
    // An image load checks browser reachability without a cross-origin API call.
    var probe = new Image();
    var timeout = window.setTimeout(function () { finish(false); }, 5000);
    probe.referrerPolicy = "no-referrer";
    probe.onload = function () { finish(true); };
    probe.onerror = function () { finish(false); };
    probe.src = nobatiOrigin + "/LogoNobati.svg?connection-check=" + new Date().getTime();

    function finish(reachable) {
      window.clearTimeout(timeout);
      probe.onload = null;
      probe.onerror = null;
      onComplete(reachable);
    }
  }

  function getChromeTarget() {
    var userAgent = navigator.userAgent;
    if (/Android/i.test(userAgent)) {
      return "intent://" + destination.slice("https://".length) +
        "#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=" +
        encodeURIComponent(destination) + ";end";
    }

    var iPad = /Macintosh/i.test(userAgent) && navigator.maxTouchPoints > 1;
    if (/iPhone|iPad|iPod/i.test(userAgent) || iPad) {
      return destination.replace(/^https:/, "googlechromes:");
    }

    return "";
  }

  function openChrome(event) {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

    event.preventDefault();
    manualNavigation = true;
    window.clearTimeout(chromeFallback);
    chromeFallback = window.setTimeout(openRegularLink, 1500);

    try {
      location.href = chromeTarget;
    } catch (error) {
      openRegularLink();
    }
  }

  function openRegularLink() {
    window.clearTimeout(chromeFallback);
    if (!document.hidden) location.assign(destination);
  }

  function copyDestination() {
    manualNavigation = true;
    copyStatus.textContent = "";
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(destination).then(showCopySuccess, selectDestination);
        return;
      }
    } catch (error) {
      // Some in-app browsers block even the clipboard method call.
    }

    selectDestination();
  }

  function selectDestination() {
    linkText.value = destination;
    linkText.hidden = false;
    linkText.focus();
    linkText.select();
    copyStatus.textContent = "پیوند انتخاب شد. برای کپی از منوی دستگاه استفاده کنید.";
  }

  function showCopySuccess() {
    linkText.hidden = true;
    copyStatus.textContent = "پیوند کپی شد.";
  }
})();
