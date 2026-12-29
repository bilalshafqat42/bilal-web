// A headless Chrome page driven through the DevTools protocol, for the
// measuring scripts that need a real browser (screens.mjs, nav-check.mjs).
//
// Node's built-in WebSocket and fetch, no package. Added 2026-12-29: headless
// Chrome's `--window-size` cannot go below about 500px, so anything checked at
// a phone width has to be laid out through device emulation instead.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

/**
 * Starts Chrome and returns one page:
 *   send(method, params)  a DevTools command, resolves with its result
 *   once(event)           resolves the next time the event fires
 *   eval(expression)      runs JS in the page, returns the value
 *   open(url, width)      lays the page out at `width` (a phone below 768px,
 *                         reduced motion), loads `url` and lets it settle
 *   close()               shuts Chrome down and removes its profile
 */
export async function launch({ port = 9333 } = {}) {
  const profile = mkdtempSync(join(tmpdir(), "chrome-check-"));
  const chrome = spawn(CHROME, [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    "about:blank",
  ]);

  let ws;
  for (let i = 0; i < 50 && !ws; i++) {
    try {
      const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = targets.find((t) => t.type === "page");
      if (page) ws = new WebSocket(page.webSocketDebuggerUrl);
    } catch {
      await new Promise((r) => setTimeout(r, 200));
    }
  }
  if (!ws) throw new Error("Chrome did not start");
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });

  let id = 0;
  const pending = new Map();
  const waiters = [];
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg.result ?? {});
      pending.delete(msg.id);
    } else if (msg.method) {
      for (const w of waiters.filter((x) => x.method === msg.method)) {
        waiters.splice(waiters.indexOf(w), 1);
        w.resolve(msg.params);
      }
    }
  };
  const send = (method, params = {}) =>
    new Promise((resolve) => {
      pending.set(++id, resolve);
      ws.send(JSON.stringify({ id, method, params }));
    });
  const once = (method) => new Promise((resolve) => waiters.push({ method, resolve }));
  const evaluate = async (expression) =>
    (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result?.value;

  await send("Page.enable");
  // A headless window never has focus, so `:focus` would never match and a
  // check of anything keyed to it (the booking bar and a form field) would
  // test nothing. Emulate a focused page, as a visitor's always is.
  await send("Emulation.setFocusEmulationEnabled", { enabled: true });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

  async function open(url, width) {
    const phone = width < 768;
    await send("Emulation.setDeviceMetricsOverride", {
      width,
      height: phone ? 844 : width >= 1280 ? 900 : 1024,
      deviceScaleFactor: 1,
      mobile: phone,
    });
    const loaded = once("Page.loadEventFired");
    await send("Page.navigate", { url });
    await loaded;
    await new Promise((r) => setTimeout(r, 900));
  }

  async function close() {
    ws.close();
    // Chrome writes to its profile while it shuts down, so wait for the exit.
    await new Promise((resolve) => {
      chrome.once("exit", resolve);
      chrome.kill();
    });
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }

  return { send, once, eval: evaluate, open, close };
}
