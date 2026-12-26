/* Public page-view counter. The Worker route is configured in Cloudflare. */
(() => {
  const counter = document.querySelector("[data-visitor-counter]");
  const output = counter?.querySelector("[data-visitor-count]");
  if (!counter || !output) return;

  const endpoint = "/api/visitor-count";
  const format = (value) => new Intl.NumberFormat(document.documentElement.lang || "en").format(value);

  fetch(endpoint, {
    method: "POST",
    headers: { "Accept": "application/json" },
    credentials: "same-origin",
    cache: "no-store",
    keepalive: true
  })
    .then((response) => {
      if (!response.ok) throw new Error("Counter request failed");
      return response.json();
    })
    .then((data) => {
      if (!Number.isSafeInteger(data.pageViews) || data.pageViews < 0) {
        throw new Error("Invalid counter response");
      }
      output.textContent = format(data.pageViews);
    })
    .catch(() => {
      output.textContent = "—";
      counter.setAttribute("aria-label", "Page-view count temporarily unavailable");
    });
})();
