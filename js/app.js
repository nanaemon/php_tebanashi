/* js/app.js
  ロジック（保存/暗号化/🔑隠し操作/書き出し）
  - ユーザーはパスワードを設定しない
  - ブラウザ側で暗号化して save.php に送る（payloadのみ）
  - 🔑連続タップで read.php からログ取得 → 復号 → txtを書き出し
  - 復号内容は画面に表示しない（ファイルだけ）
*/
"use strict";

/** =========================
 * 0) CONFIG
 * ========================= */
const APP_SECRET =
  "CHANGE_THIS_TO_LONG_RANDOM_STRING_32CHARS_OVER__PLEASE_REPLACE_ME"; // 必ず置換

const ENDPOINT_SAVE = "save.php";
const ENDPOINT_READ = "read.php";

const SECRET_TAP_COUNT = 5;
const SECRET_TAP_WINDOW_MS = 2000;

/** =========================
 * 1) DOM
 * ========================= */
const $ = (sel) => document.querySelector(sel);

const form = $("#confessForm");
const textarea = $("#text");
const sealBtn = $("#sealBtn");
const clearBtn = $("#clearBtn");
const toast = $("#toast");
const card = $("#card");
const secretKeyBtn = $("#secretKey");

/** =========================
 * 2) UI
 * ========================= */
function setBusy(isBusy) {
  if (sealBtn) sealBtn.disabled = isBusy;
  if (clearBtn) clearBtn.disabled = isBusy;
  if (textarea) textarea.disabled = isBusy;
  if (secretKeyBtn) secretKeyBtn.disabled = isBusy;
  if (card) card.classList.toggle("is-busy", isBusy);
}

let toastTimer = null;
function showToast(message, ms = 1400) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("is-show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-show"), ms);
}

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/** =========================
 * 3) Crypto (AES-GCM + PBKDF2)
 * ========================= */
const enc = new TextEncoder();
const dec = new TextDecoder();

const b64 = {
  enc: (bytes) => btoa(String.fromCharCode(...bytes)),
  dec: (str) => Uint8Array.from(atob(str), (c) => c.charCodeAt(0)),
};

async function deriveKey(secret, saltBytes) {
  const material = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations: 150000,
      hash: "SHA-256",
    },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"] // ← ここ超大事
  );
}

// payload: saltB64 \t ivB64 \t cipherB64
async function encryptToPayload(plainText) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(APP_SECRET, salt);

  const cipherBuf = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    enc.encode(plainText)
  );

  return [b64.enc(salt), b64.enc(iv), b64.enc(new Uint8Array(cipherBuf))].join("\t");
}

async function decryptPayload(saltB64, ivB64, cipherB64) {
  const salt = b64.dec(saltB64);
  const iv = b64.dec(ivB64);
  const cipher = b64.dec(cipherB64);

  const key = await deriveKey(APP_SECRET, salt);

  const plainBuf = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    cipher
  );

  return dec.decode(plainBuf);
}

/** =========================
 * 4) Network
 * ========================= */
async function saveEncryptedText(text) {
  const payload = await encryptToPayload(text);

  const fd = new FormData();
  fd.set("payload", payload);

  const res = await fetch(ENDPOINT_SAVE, { method: "POST", body: fd });
  const json = await res.json().catch(() => null);

  if (!res.ok || !json?.ok) throw new Error(json?.error || "保存に失敗しました");
}

async function fetchEncryptedLog() {
  const res = await fetch(ENDPOINT_READ, { cache: "no-store" });
  if (!res.ok) throw new Error("ログ取得に失敗しました");
  return res.text();
}

/** =========================
 * 5) Export decrypted txt
 * ========================= */
async function exportDecryptedFile() {
  const raw = await fetchEncryptedLog();
  if (!raw.trim()) {
    showToast("ログは空です");
    return;
  }

  const lines = raw.split(/\r?\n/).filter(Boolean);
  const outLines = [];

  for (const line of lines) {
    // time \t salt \t iv \t cipher
    const parts = line.split("\t");
    if (parts.length < 4) continue;

    const time = parts[0];
    const saltB64 = parts[1];
    const ivB64 = parts[2];
    const cipherB64 = parts.slice(3).join("\t");

    const plain = await decryptPayload(saltB64, ivB64, cipherB64);
    outLines.push(`${time}\t${plain}`);
  }

  const content = outLines.join("\n") + "\n";
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  a.href = url;
  a.download = `head-trash-${stamp}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);

  showToast("書き出しました");
}

/** =========================
 * 6) Animation (anim.js)
 * ========================= */
async function runSinkAnimation() {
  if (typeof window.playSinkSequence === "function") {
    await window.playSinkSequence();
  }
}

/** =========================
 * 7) Submit / Clear
 * ========================= */
async function handleSubmit(e) {
  e.preventDefault();
  const text = (textarea?.value || "").trim();

  if (!text) {
    showToast("何でもいいから書いてみよう");
    return;
  }

  setBusy(true);
  showToast("もう考えなくて大丈夫", 800);

  try {
    await saveEncryptedText(text);
    await runSinkAnimation();
    textarea.value = "";
    showToast("手放した");
  } catch (err) {
    console.error(err);
    showToast(err?.message || "手放しに失敗した");
  } finally {
    setBusy(false);
  }
}

function handleClear() {
  textarea.value = "";
  showToast("ゆっくり書いたらいいよ");
}

/** =========================
 * 8) Secret key (5 taps)
 * ========================= */
let tapCount = 0;
let tapTimer = null;

function resetSecretTap() {
  tapCount = 0;
  if (tapTimer) clearTimeout(tapTimer);
  tapTimer = null;
}

async function handleSecretTap() {
  tapCount++;

  if (tapCount === 1) {
    tapTimer = setTimeout(resetSecretTap, SECRET_TAP_WINDOW_MS);
  }

  if (tapCount >= SECRET_TAP_COUNT) {
    resetSecretTap();
    setBusy(true);
    showToast("鍵が開きました", 900);

    try {
      await wait(200);
      await exportDecryptedFile(); // ← これでダウンロードが起きる
    } catch (err) {
      console.error(err);
      showToast("書き出しに失敗");
    } finally {
      setBusy(false);
    }
  }
}

/** =========================
 * 9) Wire up
 * ========================= */
if (form) form.addEventListener("submit", handleSubmit);
if (clearBtn) clearBtn.addEventListener("click", handleClear);
if (secretKeyBtn) secretKeyBtn.addEventListener("click", handleSecretTap);


/** =========================
 * 10) Clear
 * ========================= */
const trashBtn = document.getElementById("trashBtn");

let trashTap = 0;
let trashTimer = null;

function resetTrashTap() {
  trashTap = 0;
  if (trashTimer) clearTimeout(trashTimer);
  trashTimer = null;
}

trashBtn.addEventListener("click", async () => {
  trashTap++;

  if (trashTap === 1) {
    trashTimer = setTimeout(resetTrashTap, 2000);
  }

  if (trashTap >= 7) {
    resetTrashTap();
    setBusy(true);

    try {
      await fetch("clear.php", { cache: "no-store" });
      showToast("すべて削除された");
    } catch (e) {
      showToast("削除に失敗");
    } finally {
      setBusy(false);
    }
  }
});

