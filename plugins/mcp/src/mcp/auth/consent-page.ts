import { randomBytes } from "node:crypto"
import type { McpEndpoint } from "../../modules/mcp-auth/types"
import type { McpAuthorizationRequest } from "../../schemas/mcp-oauth"

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")

// JSON inside a <script> block: no "</script>" or "<!--" can close it early.
const scriptJson = (value: unknown) =>
  JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026")

const STYLE = `
:root{color-scheme:light dark;--bg:#f8f9fa;--card:#fff;--text:#111827;--muted:#4b5563;--border:#e5e7eb;--accent:#111827;--accent-text:#fff;--error:#b91c1c}
@media (prefers-color-scheme:dark){:root{--bg:#0b0d10;--card:#16191d;--text:#f3f4f6;--muted:#9ca3af;--border:#2a2f35;--accent:#f3f4f6;--accent-text:#111827;--error:#f87171}}
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:var(--bg);color:var(--text);font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;padding:16px}
main{width:100%;max-width:420px;background:var(--card);border:1px solid var(--border);border-radius:12px;padding:28px}
h1{font-size:19px;margin:0 0 6px}p{margin:0 0 12px;color:var(--muted)}ul{margin:0 0 16px;padding-left:18px;color:var(--muted)}
label{display:block;font-size:13px;font-weight:600;margin:12px 0 4px}input{width:100%;padding:9px 11px;border:1px solid var(--border);border-radius:8px;background:transparent;color:var(--text);font:inherit}
.actions{display:flex;gap:8px;margin-top:20px}button{flex:1;padding:10px;border-radius:8px;border:1px solid var(--border);font:inherit;font-weight:600;cursor:pointer;background:transparent;color:var(--text)}
button.primary{background:var(--accent);color:var(--accent-text);border-color:var(--accent)}button:disabled{opacity:.6;cursor:default}
.error{color:var(--error);margin-top:12px;min-height:1.5em}.host{font-family:ui-monospace,monospace;font-size:13px;word-break:break-all}`

export type ConsentPage = { html: string; nonce: string }

export function consentPage(input: {
  clientName: string
  endpoint: McpEndpoint
  request: McpAuthorizationRequest
}): ConsentPage {
  const nonce = randomBytes(16).toString("base64")
  const staff = input.endpoint === "admin"
  const redirect = new URL(input.request.redirect_uri)
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(redirect.hostname)
  const params = {
    actor: staff ? "user" : "customer",
    request: input.request,
  }

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>Connect ${escapeHtml(input.clientName)}</title>
<style nonce="${nonce}">${STYLE}</style>
</head>
<body>
<main>
<h1>Connect ${escapeHtml(input.clientName)}</h1>
<p>${staff ? "Sign in with your staff account." : "Sign in with your customer account."} The client named itself; only continue if you started this.</p>
<ul>
<li>${
    staff
      ? "It can read and change what your role allows in the dashboard, as you. Your role's MCP access decides whether it can make changes."
      : "It can act on your account as you: your company, approval requests, quotes, carts and orders."
  }</li>
<li>For refunds, cancellations, deletions and similar actions, the client is told to ask you first. A client you don't trust can skip that, so only connect clients you trust.</li>
<li>Store data it reads is sent to the AI provider behind the client.</li>
<li>You can disconnect it at any time${staff ? " under Profile in the dashboard" : " from your account page"}.</li>
</ul>
<p>It will return to <span class="host">${escapeHtml(input.request.redirect_uri)}</span>${
    local
      ? ", an app on this computer."
      : `. That is a website, not an app on this computer: only continue if you trust ${escapeHtml(redirect.host)}.`
  }</p>
<form id="consent" novalidate>
<label for="email">Email</label>
<input id="email" name="email" type="email" autocomplete="username" required>
<label for="password">Password</label>
<input id="password" name="password" type="password" autocomplete="current-password" required>
<div class="actions">
<button type="button" id="deny">Deny</button>
<button type="submit" class="primary" id="approve">Sign in and allow</button>
</div>
<div class="error" id="error" role="alert"></div>
</form>
</main>
<script type="application/json" id="params" nonce="${nonce}">${scriptJson(params)}</script>
<script nonce="${nonce}">
(function () {
  var params = JSON.parse(document.getElementById("params").textContent);
  var form = document.getElementById("consent");
  var error = document.getElementById("error");
  var buttons = form.querySelectorAll("button");
  function busy(on) { buttons.forEach(function (b) { b.disabled = on; }); }
  function fail(message) { error.textContent = message; busy(false); }
  function decide(decision, token) {
    var body = Object.assign({}, params.request, { decision: decision });
    return fetch("/oauth/authorize", {
      method: "POST",
      headers: Object.assign({ "content-type": "application/json" }, token ? { authorization: "Bearer " + token } : {}),
      body: JSON.stringify(body),
      credentials: "omit"
    }).then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok || !data.redirect_to) { throw new Error(data.message || "The connection couldn't be approved."); }
        window.location.assign(data.redirect_to);
      });
    });
  }
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    busy(true);
    error.textContent = "";
    fetch("/auth/" + params.actor + "/emailpass", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: form.email.value, password: form.password.value }),
      credentials: "omit"
    }).then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok || !data.token) { throw new Error("The email or password is wrong."); }
        if (data.mfa_required || data.verification_required) { throw new Error("This account needs a second sign-in step, which MCP sign-in doesn't support yet."); }
        return decide("approve", data.token);
      });
    }).catch(function (e) { fail(e.message); });
  });
  document.getElementById("deny").addEventListener("click", function () {
    busy(true);
    decide("deny").catch(function (e) { fail(e.message); });
  });
})();
</script>
</body>
</html>`

  return { html, nonce }
}

export function errorPage(message: string): ConsentPage {
  const nonce = randomBytes(16).toString("base64")
  return {
    nonce,
    html: `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Can't connect</title>
<style nonce="${nonce}">${STYLE}</style></head>
<body><main><h1>Can't connect this client</h1><p>${escapeHtml(message)}</p></main></body></html>`,
  }
}

export function pageHeaders(nonce: string): Record<string, string> {
  return {
    "content-type": "text/html; charset=utf-8",
    "cache-control": "no-store",
    "x-frame-options": "DENY",
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
    "content-security-policy": `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'`,
  }
}
