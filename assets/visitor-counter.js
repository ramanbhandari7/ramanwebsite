
/* Public page-view counter.
   Cloudflare Worker handles counting through /api/visitor-count.
*/
(() => {
  "use strict";

  const counter = document.querySelector("[data-visitor-counter]");
  if (!counter) return;

  const output = counter.querySelector("[data-visitor-count]");
  if (!output) return;

  const endpoint = "/api/visitor-count";

  const formatCount = (value) =>
    new Intl.NumberFormat(
      document.documentElement.lang || "en"
    ).format(value);

  const showUnavailable = () => {
    output.textContent = "—";
    counter.setAttribute(
      "aria-label",
      "Visitor count temporarily unavailable"
    );
    counter.setAttribute("data-counter-status", "unavailable");
  };

  // Count up to the new total (skipped for reduced motion).
  const animate = (value) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      output.textContent = formatCount(value);
      return;
    }
    const start = performance.now();
    const step = (now) => {
      const t = Math.max(0, Math.min(1, (now - start) / 900));
      output.textContent = formatCount(Math.round(value * (1 - (1 - t) ** 3)));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const showCount = (value) => {
    animate(value);
    counter.setAttribute(
      "aria-label",
      `Total visits: ${formatCount(value)}`
    );
    counter.setAttribute("data-counter-status", "loaded");
  };

  // Avoid duplicate requests if this script is initialized more than once.
  if (counter.dataset.counterLoaded === "true") return;
  counter.dataset.counterLoaded = "true";

  // One visit per browser per 24 hours: refreshes only read the total.
  const KEY = "rb-visit-counted";
  const DAY = 24 * 60 * 60 * 1000;
  let isNewVisit = true;
  try {
    isNewVisit = !(Date.now() - Number(localStorage.getItem(KEY)) < DAY);
  } catch (e) { /* storage blocked: count the load */ }

  fetch(endpoint, {
    method: isNewVisit ? "POST" : "GET",
    headers: {
      "Accept": "application/json"
    },
    credentials: "same-origin",
    cache: "no-store",
    keepalive: true
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Counter request failed: ${response.status}`);
      }

      return response.json();
    })
    .then((data) => {
      if (
        !data ||
        !Number.isSafeInteger(data.pageViews) ||
        data.pageViews < 0
      ) {
        throw new Error("Invalid counter response");
      }

      if (isNewVisit) {
        try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {}
      }
      showCount(data.pageViews);
    })
    .catch((error) => {
      showUnavailable();

      // Log only when debugging; do not expose errors to website visitors.
      if (window.location.hostname === "localhost") {
        console.warn("Visitor counter:", error);
      }
    });
})();
