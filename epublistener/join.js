(function () {
  "use strict";

  var FILE_PATTERN = /^[\p{L}\p{N}._-]{1,160}\.elset\.json$/u;
  var MAX_NAME_LEN = 120;

  var validPanel = document.getElementById("valid-panel");
  var invalidPanel = document.getElementById("invalid-panel");
  var titleEl = document.getElementById("set-title");
  var fileEl = document.getElementById("set-file");
  var openLink = document.getElementById("open-app-link");

  var STRINGS = {
    en: {
      docTitle: "EPUB Listener — Shared Set",
      pageHeading: "Shared Notes & Vocab Set",
      pageLead: "Open this invite link in EPUB Listener to add the shared set.",
      defaultSetTitle: "Shared Set",
      fileLabel: "File:",
      openInstructionBefore: "Tap below to open EPUB Listener and select this shared file from your Google Drive ",
      openInstructionStrong: "Shared with me",
      openInstructionAfter: " list.",
      openButton: "Open in EPUB Listener",
      fallbackHeading: "If the app did not open automatically",
      fallbackAndroidStrong: "Android:",
      fallbackAndroidText: " Open this link directly from your invite message (or Chrome) on a device with EPUB Listener installed.",
      fallbackMacStrong: "macOS:",
      fallbackMacBefore: " Click ",
      fallbackMacEm: "Open in EPUB Listener",
      fallbackMacAfter: " above and allow your browser to launch the app.",
      invalidHeading: "Invalid or Incomplete Invite Link",
      invalidBefore: "This link is missing a valid ",
      invalidAfter: " set filename. Ask the sender to share the invite link again from inside EPUB Listener.",
      home: "Home",
      privacy: "Privacy Policy"
    },
    ja: {
      docTitle: "EPUB Listener — 共有セット",
      pageHeading: "共有メモ・単語セット",
      pageLead: "この招待リンクを EPUB Listener で開いて、共有セットを追加してください。",
      defaultSetTitle: "共有セット",
      fileLabel: "ファイル:",
      openInstructionBefore: "下のボタンをタップして EPUB Listener を開き、Google ドライブの「",
      openInstructionStrong: "共有アイテム",
      openInstructionAfter: "」からこの共有ファイルを選択してください。",
      openButton: "EPUB Listener で開く",
      fallbackHeading: "アプリが自動で開かない場合",
      fallbackAndroidStrong: "Android:",
      fallbackAndroidText: " EPUB Listener をインストールした端末で、招待メッセージ（または Chrome）から直接このリンクを開いてください。",
      fallbackMacStrong: "macOS:",
      fallbackMacBefore: " 上の「",
      fallbackMacEm: "EPUB Listener で開く",
      fallbackMacAfter: "」をクリックし、アプリの起動を許可してください。",
      invalidHeading: "招待リンクが無効または不完全です",
      invalidBefore: "有効な ",
      invalidAfter: " ファイル名がリンクに含まれていません。送信元に EPUB Listener から再度リンクを共有してもらってください。",
      home: "ホーム",
      privacy: "プライバシーポリシー"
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
    var el;
    el = document.getElementById("page-heading"); if (el) el.textContent = t.pageHeading;
    el = document.getElementById("page-lead"); if (el) el.textContent = t.pageLead;
    el = document.getElementById("file-label"); if (el) el.textContent = t.fileLabel;
    el = document.getElementById("open-instruction");
    if (el) {
      el.textContent = "";
      el.appendChild(document.createTextNode(t.openInstructionBefore));
      var strong = document.createElement("strong");
      strong.textContent = t.openInstructionStrong;
      el.appendChild(strong);
      el.appendChild(document.createTextNode(t.openInstructionAfter));
    }
    if (openLink) openLink.textContent = t.openButton;
    el = document.getElementById("fallback-heading"); if (el) el.textContent = t.fallbackHeading;
    el = document.getElementById("fallback-android");
    if (el) {
      el.textContent = "";
      var aStrong = document.createElement("strong");
      aStrong.textContent = t.fallbackAndroidStrong;
      el.appendChild(aStrong);
      el.appendChild(document.createTextNode(t.fallbackAndroidText));
    }
    el = document.getElementById("fallback-macos");
    if (el) {
      el.textContent = "";
      var mStrong = document.createElement("strong");
      mStrong.textContent = t.fallbackMacStrong;
      el.appendChild(mStrong);
      el.appendChild(document.createTextNode(t.fallbackMacBefore));
      var em = document.createElement("em");
      em.textContent = t.fallbackMacEm;
      el.appendChild(em);
      el.appendChild(document.createTextNode(t.fallbackMacAfter));
    }
    el = document.getElementById("invalid-heading"); if (el) el.textContent = t.invalidHeading;
    el = document.getElementById("invalid-body");
    if (el) {
      el.textContent = "";
      el.appendChild(document.createTextNode(t.invalidBefore));
      var codeEl = document.createElement("code");
      codeEl.textContent = ".elset.json";
      el.appendChild(codeEl);
      el.appendChild(document.createTextNode(t.invalidAfter));
    }
    el = document.getElementById("home-link"); if (el) el.textContent = t.home;
    el = document.getElementById("privacy-link"); if (el) el.textContent = t.privacy;
    return t;
  }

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
  var lang = resolveLang(params.get("lang") || "");
  var t = applyLocaleStrings(lang);
  var rawFile = params.get("file") || "";

  if (!FILE_PATTERN.test(rawFile) || rawFile.indexOf("..") !== -1 || rawFile.charAt(0) === ".") {
    showInvalid();
    return;
  }

  var displayName = sanitizeLabel(params.get("name"));
  titleEl.textContent = displayName || t.defaultSetTitle;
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
