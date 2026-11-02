// Minimal CDP client over the headless Chrome already listening on :9333.
const BASE = "http://127.0.0.1:9333";

/**
 * The browser is one profile, so every page in it shares one `localStorage`.
 * A tab left behind by an interrupted run keeps writing through the same
 * documents and turns the next suite red for reasons that have nothing to do
 * with the product, so a suite stops when it sees an app tab it never opened.
 *
 * Ownership is tracked by target id rather than by a count. `closeTarget`
 * resolves before Chrome drops the entry from `/json/list`, so a process that
 * closes one session and immediately opens the next — which every multi-session
 * suite does — would otherwise read its own dying tab as a stranger and fail on
 * a race that has nothing to do with the product either. Ids stay in the set
 * after closing: an entry this process opened is never foreign, whenever it
 * disappears.
 */
const ownedTargets = new Set();

async function foreignAppTabs() {
  const list = await fetch(`${BASE}/json/list`).then((r) => r.json());
  return list.filter((t) => t.type === "page" && t.url.startsWith("http") && !ownedTargets.has(t.id));
}

/**
 * Nothing but these suites ever opens a page in this Chrome, so an app tab the
 * current process did not open is a leftover from an earlier interrupted run.
 * Stopping there would be honest but useless — every crash would poison the
 * next attempt — so the stale tabs are closed and each one is printed, which
 * keeps the fact visible in the log instead of dropping it on the floor.
 */
async function assertNoForeignAppTabs() {
  const foreign = await foreignAppTabs();
  for (const t of foreign) {
    console.log(`REAP stale app tab (left by an earlier run): ${t.url}`);
    await fetch(`${BASE}/json/close/${t.id}`).catch(() => false);
  }
  if (!foreign.length) return;
  // Chrome drops a closed target from /json/list asynchronously, so wait for the
  // reaped documents to actually go away — and to stop writing through the shared
  // storage — before the replacement tab loads.
  const deadline = Date.now() + 5000;
  let still = foreign;
  while (still.length && Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 100));
    still = await foreignAppTabs();
  }
  if (still.length) throw new Error(`${still.length} app tab(s) refused to close: ${still.map((t) => t.url).join(", ")}`);
}

export class Session {
  static async create(startUrl) {
    await assertNoForeignAppTabs();
    const ver = await fetch(`${BASE}/json/version`).then((r) => r.json());
    const ws = new WebSocket(ver.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error("ws connect failed")); });
    const s = new Session(ws);
    ws.addEventListener("message", (e) => s._msg(JSON.parse(e.data)));
    const { targetId } = await s.send("Target.createTarget", { url: "about:blank" });
    ownedTargets.add(targetId);
    const { sessionId } = await s.send("Target.attachToTarget", { targetId, flatten: true });
    s.sessionId = sessionId;
    s.targetId = targetId;
    await s.send("Page.enable");
    await s.send("Runtime.enable");
    await s.send("Log.enable");
    // Always fetch fresh modules — disk-cached dev modules render stale state.
    await s.send("Network.enable");
    await s.send("Network.setCacheDisabled", { cacheDisabled: true });
    // Headless default viewport is 764x485, which clips overflow-x toolbars.
    await s.send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await s.goto(startUrl);
    await s.hydrated();
    return s;
  }

  constructor(ws) {
    this.ws = ws;
    this._id = 0;
    this._pending = new Map();
    this._waiters = [];
    this.consoleErrors = [];
    this.on((e) => {
      if (e.method === "Runtime.consoleAPICalled" && (e.params.type === "error" || e.params.type === "assert")) {
        this.consoleErrors.push((e.params.args ?? []).map((a) => a.description ?? a.value).join(" "));
      }
      if (e.method === "Log.entryAdded" && e.params.entry.level === "error") {
        // The URL is part of the record: it is what separates a failed request
        // the app owns from a third-party reference the page merely links to.
        const where = e.params.entry.url ? ` @ ${e.params.entry.url}` : "";
        this.consoleErrors.push(`${e.params.entry.source}: ${e.params.entry.text}${where}`);
      }
    });
  }

  /**
   * Console errors split into the product's own and environment noise.
   *
   * Noise is exactly two things, and both stay visible: `noiseNote()` returns the
   * excluded entries so a suite prints them next to its hygiene assertion. The
   * browser's own chatter (favicon 404, the React DevTools banner) is one. The
   * other is a failed load of a webfont origin that `__root.tsx` only *links*
   * (fonts.googleapis.com / fonts.gstatic.com) — Arvo has no runtime network
   * dependency, so an unreachable external host is a property of the machine,
   * not a rendering defect, and must not be reported as either.
   */
  static EXTERNAL_FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];
  static isNoise(entry) {
    if (/favicon|React DevTools|Download the React|net::ERR_FILE_NOT_FOUND/i.test(entry)) return true;
    return /Failed to load resource/i.test(entry)
      && Session.EXTERNAL_FONT_HOSTS.some((host) => entry.includes(`@ https://${host}/`));
  }
  appErrors() { return this.consoleErrors.filter((e) => !Session.isNoise(e)); }
  noiseEntries() { return this.consoleErrors.filter((e) => Session.isNoise(e)); }
  /** Suffix for a hygiene assertion, so an excluded entry is never silently dropped. */
  noiseNote() {
    const noise = this.noiseEntries();
    return noise.length ? ` (${noise.length} non-app: ${noise.map((e) => e.slice(0, 60)).join(" / ")})` : "";
  }

  on(test, cb) { this._collectors.push({ test, cb }); }
  _msg(m) {
    if (m.id != null && this._pending.has(m.id)) {
      const { res, rej } = this._pending.get(m.id);
      this._pending.delete(m.id);
      m.error ? rej(new Error(m.error.message)) : res(m.result);
      return;
    }
    if (!m.method) return;
    for (const c of this._collectors) if (c.test(m)) c.cb(m);
    for (const w of [...this._ones]) if (w.test(m)) { this._ones.delete(w); w.res(m); }
  }
  _collectors = [];
  _ones = new Set();
  once(test, timeoutMs = 15000) {
    return new Promise((res, rej) => {
      const w = { test, res: (m) => { clearTimeout(w.t); res(m); } };
      this._ones.add(w);
      w.t = setTimeout(() => { this._ones.delete(w); rej(new Error(`wait timeout: ${test.toString().slice(0, 60)}`)); }, timeoutMs);
    });
  }

  send(method, params = {}) {
    const id = ++this._id;
    this.ws.send(JSON.stringify({ id, sessionId: this.sessionId, method, params }));
    return new Promise((res, rej) => this._pending.set(id, { res, rej }));
  }

  ev(expr, timeoutMs = 20000) {
    return this._evRaw(expr).then((r) => {
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    });
  }
  _evRaw(expression) {
    return this.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, timeout: timeoutMsOf(expression) });
  }

  async goto(url) {
    // Same budget as the hydration gate below: a reload while the dev server is
    // busy re-transforming can exceed 30s and that is environment, not product.
    const here = await this.ev("location.href").catch(() => "");
    // A target differing from the current URL only by its fragment is a
    // same-document navigation and Chrome never fires loadEventFired for it —
    // routine now that the Workspace keeps the open chat in the fragment. Land
    // the fragment through the page first (a Page.navigate still in flight when
    // reload follows it detaches the session), then reload the document.
    const fragmentOnly = !!here && here.split("#")[0] === url.split("#")[0];
    const loaded = this.once((e) => e.method === "Page.loadEventFired", 120000);
    const navigate = async () => {
      if (fragmentOnly) {
        await this.ev(`location.href = ${JSON.stringify(url)}`).catch(() => false);
        await this.send("Page.reload", { ignoreCache: false });
      } else {
        await this.send("Page.navigate", { url });
      }
    };
    await Promise.all([loaded, navigate()]);
    await this.hydrated();
    await this.injectHelpers();
  }

  async reload() { return this.goto(await this.ev("location.href")); }

  // Cold dev-server transforms on a loaded machine regularly take 10-20s for the
  // first request of a route, so the gate waits 60s rather than failing the suite.
  async hydrated(retries = 240) {
    for (let i = 0; i < retries; i++) {
      const ok = await this.ev(`(()=>{const el=document.querySelector('nav a,button,h1');return !!el&&Object.keys(el).some(k=>k.startsWith('__reactFiber$'));})()`).catch(() => false);
      if (ok) return;
      await new Promise((r) => setTimeout(r, 250));
    }
    throw new Error("hydration gate timed out");
  }

  /** Poll a page-side predicate (function source string with args) with waits between. */
  async wait(expr, ms = 8000, step = 200) {
    const deadline = Date.now() + ms;
    while (Date.now() < deadline) {
      const v = await this.ev(expr).catch(() => false);
      if (v) return v;
      await new Promise((r) => setTimeout(r, step));
    }
    throw new Error(`page wait timed out: ${expr.slice(0, 90)}`);
  }

  /** Real mouse events at an element's centre — works for Radix menu items. */
  async clickAt(sel) {
    const pt = await this.ev(`(()=>{const el=document.querySelector(${JSON.stringify(sel)});
      if(!el) return null; const r=el.getBoundingClientRect();
      return {x:Math.round(r.x+r.width/2), y:Math.round(r.y+r.height/2), w:r.width};})()`);
    if (!pt || pt.w === 0) throw new Error(`clickAt: no visible node for ${sel}`);
    for (const type of ["mousePressed", "mouseReleased"]) {
      await this.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
    }
    return pt;
  }

  async injectHelpers() {
    await this.ev(`(() => {
      window.__qa = {
        btn(label, root=document) { return [...root.querySelectorAll('button')].find(b => b.textContent.trim().includes(label)); },
        link(label, root=document) { return [...root.querySelectorAll('a')].find(a => a.textContent.includes(label)); },
        txt(label, root=document) { return [...root.querySelectorAll('*')].some(e => e.childElementCount === 0 && e.textContent.trim().includes(label)); },
        setInput(el, val) {
          const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
          Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, val);
          el.dispatchEvent(new Event('input', { bubbles: true }));
        },
        visible(name) { return [...document.querySelectorAll('[role=menuitem],[role=menuitemcheckbox],button')]
          .filter(e => e.getBoundingClientRect().width > 0)
          .some(e => e.textContent.includes(name)); },
        openCtx(targetSel) {
          const el = document.querySelector(targetSel);
          if (!el) return false;
          const r = el.getBoundingClientRect();
          const x = r.x + 8, y = r.y + 8;
          el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 2, buttons: 2, clientX: x, clientY: y, pointerType: 'mouse' }));
          el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: x, clientY: y }));
          return true;
        },
      };
      return true;
    })()`);
  }

  async mobile(on, width = 390, height = 844) {
    await this.send("Emulation.setDeviceMetricsOverride", on
      ? { width, height, deviceScaleFactor: 2, mobile: true }
      : { width: 0, height: 0, deviceScaleFactor: 0, mobile: false });
  }

  async close() {
    // Excluded console entries are reported once per run so a hygiene gate can
    // never drop one on the floor: the count and a snippet stay in the log.
    const noise = this.noiseEntries();
    if (noise.length) console.log(`NOISE (excluded from hygiene gates): ${noise.length} — ${noise.map((e) => e.replace(/\s+/g, " ").slice(0, 70)).join(" / ")}`);
    try {
      await this.send("Target.closeTarget", { targetId: this.targetId });
    } catch (e) {
      // The id stays in `ownedTargets`, so a surviving document is still recognised
      // as ours by the next session in this process; if the process itself ends
      // first, the next run's reaper closes it and prints the URL.
      console.log(`WARN target ${this.targetId} did not close: ${e.message}`);
    }
    this.ws.close();
  }
}

function timeoutMsOf() { return 14000; }
