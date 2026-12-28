(function () {
  "use strict";

  var LOOPBACK_CB_PATTERN = /^http:\/\/127\.0\.0\.1:[0-9]{2,5}\/picker-callback$/;
  var APP_CB_PATTERN = /^epublistener(?:-dev)?:\/\/picker-callback$/;
  var APP_ID_PATTERN = /^[0-9]{4,24}$/;
  var STATE_PATTERN = /^[A-Za-z0-9._~-]{12,128}$/;
  var MAX_QUERY_LEN = 180;

  var loadingPanel = document.getElementById("loading-panel");
  var errorPanel = document.getElementById("error-panel");
  var pageHeading = document.getElementById("page-heading");
  var pageLead = document.getElementById("page-lead");
  var loadingHeading = document.getElementById("loading-heading");
  var statusText = document.getElementById("status-text");
  var queryHint = document.getElementById("query-hint");
  var errorHeading = document.getElementById("error-heading");
  var errorText = document.getElementById("error-text");
  var errorHint = document.getElementById("error-hint");
  var privacyLink = document.getElementById("privacy-link");
  var reopenButton = document.getElementById("reopen-button");
  var cancelButton = document.getElementById("cancel-button");

  var STRINGS = {
    en: {
      docTitle: "EPUB Listener — Select Shared Set",
      pageHeading: "Select Shared Set",
      pageLeadPrefix: "Choose a shared ",
      pageLeadSuffix: " file in Google Drive to grant EPUB Listener access.",
      loadingHeading: "Opening Google Drive Picker\u2026",
      loadingStatus: "Loading Google Drive file selector.",
      reopen: "Reopen Picker",
      cancel: "Cancel",
      errorHeading: "Unable to Open Google Drive Picker",
      errorHint: "Return to EPUB Listener and try again.",
      privacy: "Privacy Policy",
      filteringFor: "Filtering for: ",
      selectAndConfirm: "Select the shared .elset.json file and confirm.",
      errInvalidCallback: "Invalid callback destination.",
      errMissingToken: "Missing or invalid Google authorization token.",
      errMissingApiKey: "Missing or invalid Google Picker API key.",
      errMissingAppId: "Missing or invalid Google Cloud project number.",
      errMissingState: "Missing or invalid request state token.",
      errLoadFailed: "Google Picker failed to load. Check your network connection and try again.",
      errNoFile: "No file was returned by Google Picker.",
      errInitFailed: "Google Picker library failed to initialize.",
      errTimeout: "Timed out loading Google Picker.",
      errGapiScript: "Google API script could not be loaded.",
      viewMatching: "Matching Set",
      viewShared: "Shared with me",
      viewMyDrive: "My Drive"
    },
    ja: {
      docTitle: "EPUB Listener — 共有セットを選択",
      pageHeading: "共有セットを選択",
      pageLeadPrefix: "Google ドライブで共有された ",
      pageLeadSuffix: " ファイルを選択して、EPUB Listener にアクセスを許可してください。",
      loadingHeading: "Google ドライブの選択画面を開いています\u2026",
      loadingStatus: "ファイル選択画面を読み込んでいます。",
      reopen: "選択画面を開き直す",
      cancel: "キャンセル",
      errorHeading: "Google ドライブの選択画面を開けません",
      errorHint: "EPUB Listener に戻って、もう一度お試しください。",
      privacy: "プライバシーポリシー",
      filteringFor: "絞り込み: ",
      selectAndConfirm: "共有された .elset.json ファイルを選択して確定してください。",
      errInvalidCallback: "戻り先のURLが正しくありません。",
      errMissingToken: "Google 認証トークンが無効か、見つかりません。",
      errMissingApiKey: "Google Picker API キーが無効か、見つかりません。",
      errMissingAppId: "Google Cloud プロジェクト番号が無効か、見つかりません。",
      errMissingState: "リクエスト状態トークンが無効か、見つかりません。",
      errLoadFailed: "Google Picker を読み込めませんでした。通信状況を確認して再度お試しください。",
      errNoFile: "Google Picker からファイルが返されませんでした。",
      errInitFailed: "Google Picker の初期化に失敗しました。",
      errTimeout: "Google Picker の読み込みがタイムアウトしました。",
      errGapiScript: "Google API スクリプトを読み込めませんでした。",
      viewMatching: "一致するセット",
      viewShared: "共有アイテム",
      viewMyDrive: "マイドライブ"
    }
  };

  function resolveLang(explicitLang) {
    var candidate = (explicitLang || navigator.language || "en").toLowerCase();
    return candidate.indexOf("ja") === 0 ? "ja" : "en";
  }

  function applyLocaleStrings(lang) {
    var t = STRINGS[lang] || STRINGS.en;
    document.documentElement.lang = lang;
    document.title = t.docTitle;
    if (pageHeading) pageHeading.textContent = t.pageHeading;
    if (pageLead) {
      pageLead.textContent = "";
      pageLead.appendChild(document.createTextNode(t.pageLeadPrefix));
      var codeEl = document.createElement("code");
      codeEl.textContent = ".elset.json";
      pageLead.appendChild(codeEl);
      pageLead.appendChild(document.createTextNode(t.pageLeadSuffix));
    }
    if (loadingHeading) loadingHeading.textContent = t.loadingHeading;
    if (statusText) statusText.textContent = t.loadingStatus;
    if (reopenButton) reopenButton.textContent = t.reopen;
    if (cancelButton) cancelButton.textContent = t.cancel;
    if (errorHeading) errorHeading.textContent = t.errorHeading;
    if (errorHint) errorHint.textContent = t.errorHint;
    if (privacyLink) privacyLink.textContent = t.privacy;
    return t;
  }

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

  var lang = resolveLang(params.get("lang") || "");
  var t = applyLocaleStrings(lang);

  var oauthToken = params.get("token") || "";
  var apiKey = params.get("apiKey") || "";
  var appId = params.get("appId") || "";
  var callbackUrl = params.get("cb") || "";
  var state = params.get("state") || "";
  var prefilterQuery = sanitizeQuery(params.get("query") || "");

  if (!isValidCallback(callbackUrl)) {
    oauthToken = null;
    showError(t.errInvalidCallback);
    return;
  }
  if (!oauthToken || oauthToken.length < 16 || oauthToken.length > 4096) {
    oauthToken = null;
    showError(t.errMissingToken);
    return;
  }
  if (!apiKey || apiKey.length < 10 || apiKey.length > 256) {
    oauthToken = null;
    showError(t.errMissingApiKey);
    return;
  }
  if (!APP_ID_PATTERN.test(appId)) {
    oauthToken = null;
    showError(t.errMissingAppId);
    return;
  }
  if (!STATE_PATTERN.test(state)) {
    oauthToken = null;
    showError(t.errMissingState);
    return;
  }

  if (prefilterQuery) {
    queryHint.textContent = t.filteringFor + prefilterQuery;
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
      showError(t.errLoadFailed);
      return;
    }
    statusText.textContent = t.selectAndConfirm;
    reopenButton.classList.remove("hidden");
    cancelButton.classList.remove("hidden");

    var pickerWidth = Math.max(300, Math.min(window.innerWidth || 640, 1050));
    var pickerHeight = Math.max(420, Math.min(window.innerHeight || 640, 680));

    var builder = new window.google.picker.PickerBuilder()
      .setOAuthToken(oauthToken)
      .setDeveloperKey(apiKey)
      .setAppId(appId)
      .setLocale(lang)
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
            showError(t.errNoFile);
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
        matchingView.setLabel(t.viewMatching);
      }
      builder.addView(matchingView);
    }

    var allSharedView = new window.google.picker.DocsView(window.google.picker.ViewId.DOCS)
      .setOwnedByMe(false)
      .setIncludeFolders(false)
      .setMimeTypes("application/json")
      .setMode(window.google.picker.DocsViewMode.LIST);
    if (typeof allSharedView.setLabel === "function") {
      allSharedView.setLabel(t.viewShared);
    }
    builder.addView(allSharedView);

    if (!prefilterQuery) {
      var myDriveView = new window.google.picker.DocsView(window.google.picker.ViewId.DOCS)
        .setIncludeFolders(false)
        .setMimeTypes("application/json")
        .setMode(window.google.picker.DocsViewMode.LIST);
      if (typeof myDriveView.setLabel === "function") {
        myDriveView.setLabel(t.viewMyDrive);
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
          showError(t.errInitFailed);
        },
        timeout: 15000,
        ontimeout: function () {
          showError(t.errTimeout);
        }
      });
      return;
    }
    if (attempt >= 40) {
      showError(t.errGapiScript);
      return;
    }
    window.setTimeout(function () {
      waitForGapi(attempt + 1);
    }, 150);
  }

  waitForGapi(0);
})();
