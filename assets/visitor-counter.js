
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

  // One tile per digit, padded to six; leading zeros are greyed.
  const draw = (value) => {
    const digits = String(value).padStart(6, "0");
    const lead = digits.length - String(value).length;
    output.replaceChildren(...[...digits].map((d, i) => {
      const tile = document.createElement("span");
      tile.className = i < lead ? "d zero" : "d";
      tile.textContent = d;
      return tile;
    }));
  };

  // Count up to the new total (skipped for reduced motion).
  const animate = (value) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      draw(value);
      return;
    }
    const start = performance.now();
    const step = (now) => {
      const t = Math.max(0, Math.min(1, (now - start) / 900));
      draw(Math.round(value * (1 - (1 - t) ** 3)));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const showCount = (value) => {
    animate(value);
    counter.setAttribute(
      "aria-label",
      `${document.documentElement.lang === "fi" ? "Sivun katselut" : "Page views"}: ${formatCount(value)}`
    );
    counter.setAttribute("data-counter-status", "loaded");
  };

  // Every page load counts once. Nothing is stored in the visitor's browser.
  // The two keys removed here were used by the earlier consent-based counter.
  try {
    localStorage.removeItem("rb-consent");
    localStorage.removeItem("rb-visit-counted");
  } catch (e) {}

  fetch(endpoint, {
    method: "POST",
    headers: { "Accept": "application/json" },
    credentials: "same-origin",
    cache: "no-store",
    keepalive: true
  })
    .then((response) => {
      if (!response.ok) throw new Error(`Counter request failed: ${response.status}`);
      return response.json();
    })
    .then((data) => {
      if (!data || !Number.isSafeInteger(data.pageViews) || data.pageViews < 0) {
        throw new Error("Invalid counter response");
      }
      showCount(data.pageViews);
    })
    .catch((error) => {
      showUnavailable();
      if (window.location.hostname === "localhost") console.warn("Visitor counter:", error);
    });
})();
