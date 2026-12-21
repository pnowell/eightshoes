(function () {
  "use strict";

  var FILE_PATTERN = /^[\p{L}\p{N}._-]{1,160}\.elset\.json$/u;
  var MAX_NAME_LEN = 120;

  var validPanel = document.getElementById("valid-panel");
  var invalidPanel = document.getElementById("invalid-panel");
  var titleEl = document.getElementById("set-title");
  var fileEl = document.getElementById("set-file");
  var openLink = document.getElementById("open-app-link");

  function showInvalid() {
    validPanel.classList.add("hidden");
    invalidPanel.classList.remove("hidden");
    openLink.removeAttribute("href");
  }

  function sanitizeLabel(raw) {
    if (typeof raw !== "string") {
      return "";
    }
    var cleaned = raw.replace(/[\u0000-\u001F\u007F]/g, " ").trim();
    return cleaned.slice(0, MAX_NAME_LEN);
  }

  var params = new URLSearchParams(window.location.search);
  var rawFile = params.get("file") || "";

  if (!FILE_PATTERN.test(rawFile) || rawFile.indexOf("..") !== -1 || rawFile.charAt(0) === ".") {
    showInvalid();
    return;
  }

  var displayName = sanitizeLabel(params.get("name"));
  titleEl.textContent = displayName || "Shared Set";
  fileEl.textContent = rawFile;

  var deepLinkParams = new URLSearchParams();
  deepLinkParams.set("file", rawFile);
  if (displayName) {
    deepLinkParams.set("name", displayName);
  }
  openLink.setAttribute("href", "epublistener://join?" + deepLinkParams.toString());

  invalidPanel.classList.add("hidden");
  validPanel.classList.remove("hidden");
})();
