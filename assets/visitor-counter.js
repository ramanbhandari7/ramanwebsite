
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
      `Total visits: ${formatCount(value)}`
    );
    counter.setAttribute("data-counter-status", "loaded");
  };

  // Without consent the total is only read: nothing is stored and nothing is counted.
  // With consent, one visit per browser per 24 hours is counted.
  const KEY = "rb-visit-counted";
  const DAY = 24 * 60 * 60 * 1000;

  const load = () => {
    let count = false;
    if (window.rbConsent && window.rbConsent.stats()) {
      try {
        count = !(Date.now() - Number(localStorage.getItem(KEY)) < DAY);
        if (count) localStorage.setItem(KEY, String(Date.now()));
      } catch (e) { count = false; /* storage blocked: do not count */ }
    }

    return fetch(endpoint, {
      method: count ? "POST" : "GET",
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
        if (count) {
          try { localStorage.removeItem(KEY); } catch (e) {}
        }
        showUnavailable();
        if (window.location.hostname === "localhost") console.warn("Visitor counter:", error);
      });
  };

  load();
  addEventListener("rb-consent", () => {
    if (window.rbConsent.stats()) load();
  });
})();
