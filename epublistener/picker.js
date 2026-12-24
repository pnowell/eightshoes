(function () {
  "use strict";

  var LOOPBACK_CB_PATTERN = /^http:\/\/127\.0\.0\.1:[0-9]{2,5}\/picker-callback$/;
  var APP_CB_PATTERN = /^epublistener(?:-dev)?:\/\/picker-callback$/;
  var APP_ID_PATTERN = /^[0-9]{4,24}$/;
  var STATE_PATTERN = /^[A-Za-z0-9._~-]{12,128}$/;
  var MAX_QUERY_LEN = 180;

  var loadingPanel = document.getElementById("loading-panel");
  var errorPanel = document.getElementById("error-panel");
  var statusText = document.getElementById("status-text");
  var queryHint = document.getElementById("query-hint");
  var errorText = document.getElementById("error-text");
  var reopenButton = document.getElementById("reopen-button");
  var cancelButton = document.getElementById("cancel-button");

  // Capture parameters strictly from the URL #fragment (never sent to GitHub Pages).
  var rawHash = window.location.hash ? window.location.hash.slice(1) : "";
  // Immediately wipe the fragment so the short-lived OAuth token does not linger in URL bar or history.
  if (window.history && typeof window.history.replaceState === "function") {
    window.history.replaceState(null, "", window.location.pathname);
  }

  function showError(message) {
    loadingPanel.classList.add("hidden");
    errorText.textContent = message;
    errorPanel.classList.remove("hidden");
    window.scrollTo(0, 0);
  }

  window.scrollTo(0, 0);

  function sanitizeQuery(raw) {
    if (typeof raw !== "string") {
      return "";
    }
    var cleaned = raw.replace(/[\u0000-\u001F\u007F]/g, " ").trim();
    return cleaned.slice(0, MAX_QUERY_LEN);
  }

  function isValidCallback(cb) {
    return LOOPBACK_CB_PATTERN.test(cb) || APP_CB_PATTERN.test(cb);
  }

  var params = new URLSearchParams(rawHash);
  rawHash = "";

  var oauthToken = params.get("token") || "";
  var apiKey = params.get("apiKey") || "";
  var appId = params.get("appId") || "";
  var callbackUrl = params.get("cb") || "";
  var state = params.get("state") || "";
  var prefilterQuery = sanitizeQuery(params.get("query") || "");

  if (!isValidCallback(callbackUrl)) {
    oauthToken = null;
    showError("Invalid callback destination.");
    return;
  }
  if (!oauthToken || oauthToken.length < 16 || oauthToken.length > 4096) {
    oauthToken = null;
    showError("Missing or invalid Google authorization token.");
    return;
  }
  if (!apiKey || apiKey.length < 10 || apiKey.length > 256) {
    oauthToken = null;
    showError("Missing or invalid Google Picker API key.");
    return;
  }
  if (!APP_ID_PATTERN.test(appId)) {
    oauthToken = null;
    showError("Missing or invalid Google Cloud project number.");
    return;
  }
  if (!STATE_PATTERN.test(state)) {
    oauthToken = null;
    showError("Missing or invalid request state token.");
    return;
  }

  if (prefilterQuery) {
    queryHint.textContent = "Filtering for: " + prefilterQuery;
    queryHint.classList.remove("hidden");
  }

  var didRedirect = false;

  function redirectWithResult(resultParams) {
    if (didRedirect) {
      return;
    }
    didRedirect = true;
    oauthToken = null;
    var out = new URLSearchParams();
    out.set("state", state);
    var keys = Object.keys(resultParams);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (resultParams[k] != null) {
        out.set(k, String(resultParams[k]));
      }
    }
    window.location.replace(callbackUrl + "?" + out.toString());
  }

  function handleCancel() {
    redirectWithResult({ cancelled: "1" });
  }

  function openPicker() {
    if (!oauthToken || !window.google || !window.google.picker) {
      showError("Google Picker failed to load. Check your network connection and try again.");
      return;
    }
    statusText.textContent = "Select the shared .elset.json file and confirm.";
    reopenButton.classList.remove("hidden");
    cancelButton.classList.remove("hidden");

    var pickerWidth = Math.max(300, Math.min(window.innerWidth || 640, 1050));
    var pickerHeight = Math.max(420, Math.min(window.innerHeight || 640, 680));

    var builder = new window.google.picker.PickerBuilder()
      .setOAuthToken(oauthToken)
      .setDeveloperKey(apiKey)
      .setAppId(appId)
      .setOrigin(window.location.origin)
      .setSize(pickerWidth, pickerHeight)
      .setCallback(function (data) {
        var action = data && data[window.google.picker.Response.ACTION];
        if (action === window.google.picker.Action.PICKED) {
          var docs = data[window.google.picker.Response.DOCUMENTS];
          var first = docs && docs.length > 0 ? docs[0] : null;
          var fileId = first && first[window.google.picker.Document.ID];
          var fileName = first && first[window.google.picker.Document.NAME];
          if (!fileId) {
            showError("No file was returned by Google Picker.");
            return;
          }
          redirectWithResult({
            fileId: fileId,
            fileName: fileName || ""
          });
        } else if (action === window.google.picker.Action.CANCEL) {
          handleCancel();
        }
      });

    if (prefilterQuery) {
      var matchingView = new window.google.picker.DocsView(window.google.picker.ViewId.DOCS)
        .setOwnedByMe(false)
        .setIncludeFolders(false)
        .setMimeTypes("application/json")
        .setMode(window.google.picker.DocsViewMode.LIST)
        .setQuery(prefilterQuery);
      if (typeof matchingView.setLabel === "function") {
        matchingView.setLabel("Matching Set");
      }
      builder.addView(matchingView);
    }

    var allSharedView = new window.google.picker.DocsView(window.google.picker.ViewId.DOCS)
      .setOwnedByMe(false)
      .setIncludeFolders(false)
      .setMimeTypes("application/json")
      .setMode(window.google.picker.DocsViewMode.LIST);
    if (typeof allSharedView.setLabel === "function") {
      allSharedView.setLabel("Shared with me");
    }
    builder.addView(allSharedView);

    if (!prefilterQuery) {
      var myDriveView = new window.google.picker.DocsView(window.google.picker.ViewId.DOCS)
        .setIncludeFolders(false)
        .setMimeTypes("application/json")
        .setMode(window.google.picker.DocsViewMode.LIST);
      if (typeof myDriveView.setLabel === "function") {
        myDriveView.setLabel("My Drive");
      }
      builder.addView(myDriveView);
    }

    var picker = builder.build();
    picker.setVisible(true);
    window.scrollTo(0, 0);
  }

  reopenButton.addEventListener("click", openPicker);
  cancelButton.addEventListener("click", handleCancel);

  function waitForGapi(attempt) {
    if (window.gapi && typeof window.gapi.load === "function") {
      window.gapi.load("picker", {
        callback: openPicker,
        onerror: function () {
          showError("Google Picker library failed to initialize.");
        },
        timeout: 15000,
        ontimeout: function () {
          showError("Timed out loading Google Picker.");
        }
      });
      return;
    }
    if (attempt >= 40) {
      showError("Google API script could not be loaded.");
      return;
    }
    window.setTimeout(function () {
      waitForGapi(attempt + 1);
    }, 150);
  }

  waitForGapi(0);
})();
