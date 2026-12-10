// Read-only Chrome DevTools measurement against an already running browser.
const [url, width = "1440", cache = "cold", interaction = ""] = process.argv.slice(2);
if (!url?.startsWith("https://") && !url?.startsWith("http://localhost:")) {
  throw new Error("Usage: node scripts/measure-production.mjs https://site 1440 cold|warm [search]");
}
if (interaction && interaction !== "search") throw new Error("Supported interaction: search");

const tab = await (await fetch("http://127.0.0.1:9223/json/new?about:blank", { method: "PUT" })).json();

const socket = new WebSocket(tab.webSocketDebuggerUrl);
const pending = new Map();
const requests = new Map();
let nextId = 0;
let started = 0;
let loadDone;
let loaded = new Promise((resolve) => { loadDone = resolve; });
socket.onmessage = ({ data }) => {
  const message = JSON.parse(data);
  if (message.id) {
    const task = pending.get(message.id);
    if (!task) return;
    pending.delete(message.id);
    message.error ? task.reject(message.error) : task.resolve(message.result);
    return;
  }
  if (message.method === "Page.loadEventFired") loadDone();
  if (message.method === "Network.requestWillBeSent") {
    requests.set(message.params.requestId, {
      url: message.params.request.url, type: message.params.type, bytes: 0,
      startMs: Date.now() - started,
    });
  }
  if (message.method === "Network.responseReceived") {
    const request = requests.get(message.params.requestId);
    if (request) {
      request.status = message.params.response.status;
      request.responseMs = Date.now() - started;
      request.cache = message.params.response.fromDiskCache || message.params.response.fromPrefetchCache || false;
    }
  }
  if (message.method === "Network.loadingFinished") {
    const request = requests.get(message.params.requestId);
    if (request) request.bytes = message.params.encodedDataLength;
  }
};
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++nextId;
  pending.set(id, { resolve, reject });
  socket.send(JSON.stringify({ id, method, params }));
});

await send("Page.enable");
await send("Network.enable");
await send("Runtime.enable");
await send("Network.setCacheDisabled", { cacheDisabled: cache === "cold" });
await send("Emulation.setDeviceMetricsOverride", {
  width: Number(width), height: 900, deviceScaleFactor: Number(width) < 600 ? 3 : 1,
  mobile: Number(width) < 600,
});
await send("Page.addScriptToEvaluateOnNewDocument", { source: `
  window.__bpPerf = { lcp: 0, cls: 0, productTime: 0, shifts: [], lcpElement: "", events: [] };
  if (${interaction === "search"}) new PerformanceObserver(list => {
    for (const entry of list.getEntries()) if (entry.interactionId) {
      window.__bpPerf.events.push({ name: entry.name, duration: entry.duration,
        interactionId: entry.interactionId });
    }
  }).observe({ type: "event", buffered: true, durationThreshold: 16 });
  new PerformanceObserver(list => {
    const entry = list.getEntries().at(-1);
    if (entry) {
      window.__bpPerf.lcp = entry.startTime;
      window.__bpPerf.lcpElement = entry.element?.tagName + "." + entry.element?.className;
    }
  }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver(list => {
    for (const entry of list.getEntries()) if (!entry.hadRecentInput) {
      window.__bpPerf.cls += entry.value;
      window.__bpPerf.shifts.push({ at: entry.startTime, value: entry.value,
        sources: entry.sources.map(source => source.node?.tagName + "." + source.node?.className) });
    }
  }).observe({ type: "layout-shift", buffered: true });
  new MutationObserver(() => {
    if (!window.__bpPerf.productTime && document.querySelector('article a[href^="/product/"]')) {
      window.__bpPerf.productTime = performance.now();
    }
  }).observe(document, { childList: true, subtree: true });
` });

started = Date.now();
await send("Page.navigate", { url });
await Promise.race([loaded, new Promise((resolve) => setTimeout(resolve, 20000))]);
await new Promise((resolve) => setTimeout(resolve, 8000));
const result = await send("Runtime.evaluate", {
  expression: `JSON.stringify({ timing: performance.getEntriesByType("navigation")[0]?.toJSON(),
    paint: performance.getEntriesByType("paint").map(entry => ({ name: entry.name, startTime: entry.startTime })),
    observed: window.__bpPerf, title: document.title,
    heroImage: (() => {
      const image = document.querySelector('section[aria-labelledby="hero-title"] img');
      return image ? { src: image.currentSrc, loaded: image.complete && image.naturalWidth > 0 } : null;
    })() })`,
  returnByValue: true,
});
const page = JSON.parse(result.result.value);
const resources = [...requests.values()];
const byType = Object.groupBy(resources, (request) => request.type || "Other");
console.log(JSON.stringify({ url, width: Number(width), cache, wallMs: Date.now() - started,
  title: page.title, ttfbMs: page.timing?.responseStart, fcpMs: page.paint.find((entry) => entry.name === "first-contentful-paint")?.startTime,
  lcpMs: page.observed?.lcp, cls: page.observed?.cls, productMs: page.observed?.productTime,
  lcpElement: page.observed?.lcpElement, shifts: page.observed?.shifts, heroImage: page.heroImage,
  requests: resources.length, bytes: resources.reduce((sum, request) => sum + request.bytes, 0),
  byType: Object.fromEntries(Object.entries(byType).map(([type, items]) => [type, { count: items.length, bytes: items.reduce((sum, item) => sum + item.bytes, 0) }])),
  largestImages: (byType.Image || []).toSorted((a, b) => b.bytes - a.bytes).slice(0, 5).map(({ url, bytes }) => ({ url, bytes })),
  imageRequests: (byType.Image || []).map(({ url, bytes, status }) => ({ url, bytes, status })),
  fetches: (byType.Fetch || []).map(({ url, status, bytes, startMs, responseMs }) => ({ url, status, bytes, startMs, responseMs })),
  failed: resources.filter((request) => request.status >= 400).map(({ url, status }) => ({ url, status })),
}));
if (interaction === "search") {
  const target = await send("Runtime.evaluate", {
    expression: `(() => {
      const button = document.querySelector('button[aria-label="Search products"]');
      const product = document.querySelector('article a[href^="/product/"]');
      if (!button || !product) return null;
      const rect = button.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    })()`,
    returnByValue: true,
  });
  if (!target.result.value) {
    await send("Page.close");
    socket.close();
    throw new Error("Search button or live products are unavailable.");
  }
  const { x, y } = target.result.value;
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  await new Promise((resolve) => setTimeout(resolve, 500));
  const observed = await send("Runtime.evaluate", {
    expression: `JSON.stringify({ dialogOpen: Boolean(document.querySelector('dialog[open]')),
      events: window.__bpPerf.events })`,
    returnByValue: true,
  });
  const { dialogOpen, events } = JSON.parse(observed.result.value);
  if (!dialogOpen) {
    await send("Page.close");
    socket.close();
    throw new Error("Search dialog did not open.");
  }
  console.log(JSON.stringify({ interaction, thresholdMs: 16,
    durationMs: events.length ? Math.max(...events.map((entry) => entry.duration)) : null,
    events }));
}
await send("Page.close");
socket.close();
