// Inline instance-picker page. Loaded via loadFile() from a temp file when
// no server has been configured yet, or when the user picks
// "Change server..." from the tray. Talks to the main process through the
// desktopConfig bridge exposed by the preload script.

import { writeFileSync } from "node:fs";
import { join } from "node:path";

import { app } from "electron";

const PICKER_HTML = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Connect to Stoat</title>
    <style>
      :root { color-scheme: dark; }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #1e1f22;
        color: #dbdee1;
        font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
      }
      .card {
        width: 400px;
        padding: 28px;
        background: #2b2d31;
        border-radius: 12px;
      }
      h1 { margin: 0 0 4px; font-size: 20px; }
      .sub { margin: 0 0 20px; font-size: 13px; color: #949ba4; }
      button {
        width: 100%;
        padding: 10px 12px;
        border: 0;
        border-radius: 8px;
        background: #4e5fd7;
        color: #ffffff;
        font-size: 14px;
        font-weight: 600;
        cursor: pointer;
      }
      button:hover { background: #5c6ee4; }
      button:disabled { opacity: 0.6; cursor: default; }
      .divider {
        display: flex;
        align-items: center;
        gap: 10px;
        margin: 18px 0;
        color: #80848e;
        font-size: 12px;
      }
      .divider::before, .divider::after {
        content: "";
        flex: 1;
        height: 1px;
        background: #3f4147;
      }
      label {
        display: block;
        margin: 0 0 6px;
        font-size: 12px;
        font-weight: 600;
        color: #b5bac1;
      }
      input {
        width: 100%;
        padding: 10px 12px;
        border: 1px solid #1e1f22;
        border-radius: 8px;
        background: #1e1f22;
        color: #dbdee1;
        font-size: 14px;
        margin-bottom: 12px;
        outline: none;
      }
      input:focus { border-color: #5c6ee4; }
      .status {
        min-height: 18px;
        margin: 12px 0 0;
        font-size: 12.5px;
        color: #949ba4;
      }
      .status.err { color: #f23f43; }
      .status.warn { color: #f0b232; }
    </style>
  </head>
  <body>
    <main class="card">
      <h1>Connect to Stoat</h1>
      <p class="sub">Choose which server this app should use.</p>
      <button id="official">Stoat Official</button>
      <div class="divider"><span>or your own server</span></div>
      <label for="url">Server address</label>
      <input
        id="url"
        type="text"
        placeholder="https://your-server.example"
        spellcheck="false"
      />
      <button id="connect">Connect</button>
      <p id="status" class="status"></p>
    </main>
    <script>
      (function () {
        var cfg = window.desktopConfig;
        var status = document.getElementById("status");
        var input = document.getElementById("url");
        var connectBtn = document.getElementById("connect");
        var officialBtn = document.getElementById("official");
        if (!cfg) {
          status.textContent = "Internal error: desktop bridge missing.";
          return;
        }
        var current = cfg.get().instanceUrl || "";
        if (current) input.value = current;
        var confirmAnyway = false;
        function setStatus(msg, cls) {
          status.textContent = msg;
          status.className = "status" + (cls ? " " + cls : "");
        }
        function normalize(s) {
          s = s.trim().replace(/\\/+$/, "");
          if (!s) return "";
          if (!/^https?:\\/\\//i.test(s)) s = "https://" + s;
          try {
            var u = new URL(s);
            if (!u.hostname) return "";
            var p = u.pathname === "/" ? "" : u.pathname.replace(/\\/+$/, "");
            return u.origin + p + "/";
          } catch (e) {
            return "";
          }
        }
        officialBtn.addEventListener("click", function () {
          cfg.applyInstance("https://stoat.chat/app");
        });
        connectBtn.addEventListener("click", function () {
          var url = normalize(input.value);
          if (!url) {
            setStatus("Enter a server address first.", "err");
            return;
          }
          if (confirmAnyway) {
            cfg.applyInstance(url);
            return;
          }
          connectBtn.disabled = true;
          setStatus("Checking server...");
          cfg
            .verifyInstance(url)
            .then(function (result) {
              connectBtn.disabled = false;
              if (result.ok) {
                cfg.applyInstance(url);
                return;
              }
              if (result.reason === "unreachable") {
                confirmAnyway = true;
                setStatus(
                  "Couldn't verify " + url + ". Click Connect again to try anyway.",
                  "warn",
                );
              } else if (result.reason === "not-a-server") {
                setStatus(
                  "That address didn't answer like a Stoat server. Check it and try again.",
                  "err",
                );
              } else {
                setStatus("That doesn't look like a valid address.", "err");
              }
            })
            .catch(function (e) {
              connectBtn.disabled = false;
              setStatus("Verification failed: " + e, "err");
            });
        });
        input.addEventListener("keydown", function (e) {
          if (e.key === "Enter") connectBtn.click();
        });
      })();
    </script>
  </body>
</html>
`;

// Writes the picker page to a temp file and returns its path for loadFile().
// (A file:// page using the shared preload is the most reliable way to give
// the picker the desktopConfig IPC bridge.)
export function pickerPageUrl(): string {
  const file = join(app.getPath("temp"), "stoat-instance-picker.html");
  writeFileSync(file, PICKER_HTML);
  return file;
}
