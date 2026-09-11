"use strict";

async function decrypt(b64, pass, asText) {
  const raw = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const salt = raw.slice(0, 16), iv = raw.slice(16, 28), body = raw.slice(28);
  const bk = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: ITERS, hash: "SHA-256" },
    bk, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, body);
  const txt = new TextDecoder().decode(plain);
  return asText ? txt : JSON.parse(txt);
}

document.getElementById("f").addEventListener("submit", async e => {
  e.preventDefault();
  const btn = document.getElementById("unlock"), err = document.getElementById("err"), pass = document.getElementById("pass").value;
  btn.disabled = true; err.textContent = "Decrypting…";
  try {
    const appHtml = await decrypt(APP, pass, true);      // throws here if the passphrase is wrong
    const data = await decrypt(DATA_BLOB, pass, false);
    document.getElementById("gate").remove();
    const holder = document.createElement("div");
    holder.innerHTML = appHtml;
    document.body.appendChild(holder);
    for (const old of holder.querySelectorAll("script")) {  // innerHTML won't run <script>; re-create it
      const s = document.createElement("script");
      s.textContent = old.textContent;
      old.replaceWith(s);
    }
    startApp(data);
  } catch (_) {
    err.textContent = "Wrong passphrase."; btn.disabled = false;
    document.getElementById("pass").select();
  }
});
