(function () {
  var nobatiOrigin = "https://nobati.app";
  var profileLink = document.getElementById("open-profile");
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
  var profileInitial = document.getElementById("profile-initial");
  var profileImage = document.getElementById("profile-image");
  var profileLoaded = false;
  var copyRequested = false;
  var profileRequest;

  if (username) {
    profileTitle.textContent = "@" + username;
    profileInitial.textContent = username.charAt(0).toUpperCase();
    document.getElementById("indicator").hidden = true;
    profile.hidden = false;
    profileLink.textContent = "مشاهدهٔ پروفایل";
  }

  browserHint.hidden = !/Instagram|FBAN|FBAV|FB_IAB|Telegram|Twitter/i.test(navigator.userAgent);
  retry.onclick = checkConnection;
  copyLink.onclick = copyDestination;

  checkConnection();

  function checkConnection() {
    copyRequested = false;
    document.body.setAttribute("data-state", "checking");
    retry.hidden = true;
    heading.textContent = "در حال اتصال به نوبتی";
    message.textContent = "پس از برقراری اتصال، صفحهٔ نوبتی باز می‌شود.";

    var delayFinished = false;
    var reachable = false;
    var profileDelay;
    var maximumDelay = window.setTimeout(allowRedirect, 2300);

    loadProfile(function () {
      if (!delayFinished) profileDelay = window.setTimeout(allowRedirect, 1350);
    });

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
      window.clearTimeout(maximumDelay);
      window.clearTimeout(profileDelay);
      delayFinished = true;
      if (reachable) openDestination();
    }
  }

  function openDestination() {
    if (!copyRequested) {
      location.replace(destination);
      return;
    }

    document.body.setAttribute("data-state", "ready");
    heading.textContent = "اتصال به نوبتی برقرار شد";
    message.textContent = "برای ادامه، روی دکمهٔ زیر بزنید یا پیوند را در مرورگر باز کنید.";
  }

  function loadProfile(onComplete) {
    if (!username || profileLoaded || !window.XMLHttpRequest) {
      onComplete();
      return;
    }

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
      onComplete();
    };
    request.onerror = onComplete;
    request.ontimeout = onComplete;

    try {
      request.open("GET", "https://api.nobati.app/v1/jobs/username/" + username, true);
      request.timeout = 4200;
      request.send();
    } catch (error) {
      onComplete();
    }
  }

  function renderProfile(job) {
    if (!job || job.username !== username || typeof job.title !== "string" || !job.title.trim()) return;

    profileTitle.textContent = job.title;
    profileInitial.textContent = job.title.trim().charAt(0).toUpperCase();
    var city = job.address && job.address.city;
    var details = [job.categoryName, city].filter(Boolean).join(" · ");
    profileDetails.textContent = details;
    profileDetails.hidden = !details;
    profileLoaded = true;

    if (typeof job.avatar === "string" && job.avatar.indexOf("https://storage.nobatiapp.ir/") === 0) {
      profileImage.onload = function () { profileImage.hidden = false; };
      profileImage.src = job.avatar;
    }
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

  function copyDestination() {
    copyRequested = true;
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
