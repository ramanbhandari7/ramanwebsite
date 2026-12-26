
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

  const showCount = (value) => {
    output.textContent = formatCount(value);
    counter.setAttribute(
      "aria-label",
      `Total page views: ${formatCount(value)}`
    );
    counter.setAttribute("data-counter-status", "loaded");
  };

  // Avoid duplicate requests if this script is initialized more than once.
  if (counter.dataset.counterLoaded === "true") return;
  counter.dataset.counterLoaded = "true";

  fetch(endpoint, {
    method: "POST",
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
