/* Consent for optional browser storage. The only optional purpose is visit statistics;
   visitor-counter.js asks rbConsent.stats() before it stores anything or counts a visit. */
(function () {
  var KEY = 'rb-consent', YEAR = 365 * 24 * 60 * 60 * 1000;
  var box = document.getElementById('consent');
  var read = function () {
    try {
      var c = JSON.parse(localStorage.getItem(KEY));
      return c && c.v === 1 && Date.now() - c.at < YEAR ? c : null;
    } catch (e) { return null; }
  };
  var choice = read();
  window.rbConsent = { stats: function () { return !!(choice && choice.stats); } };
  if (!box) return;
  var panel = box.querySelector('.consent-panel');
  var toggle = box.querySelector('input[name="stats"]');
  var custom = box.querySelector('[data-consent="custom"]');
  var opener = null;

  function open(settings) {
    toggle.checked = window.rbConsent.stats();
    panel.hidden = !settings;
    custom.hidden = settings;
    box.hidden = false;
  }
  function save(stats) {
    choice = { v: 1, stats: stats, at: Date.now() };
    try {
      localStorage.setItem(KEY, JSON.stringify(choice));
      if (!stats) localStorage.removeItem('rb-visit-counted');
    } catch (e) { /* storage blocked: the choice lasts for this page */ }
    box.hidden = true;
    if (opener) opener.focus({ preventScroll: true });
    opener = null;
    dispatchEvent(new Event('rb-consent'));
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('[data-consent]');
    if (!b) return;
    var what = b.getAttribute('data-consent');
    if (what === 'accept') save(true);
    else if (what === 'reject') save(false);
    else if (what === 'custom') { open(true); toggle.focus(); }
    else if (what === 'save') save(toggle.checked);
  });
  [].forEach.call(document.querySelectorAll('[data-cookie-settings]'), function (b) {
    b.addEventListener('click', function () { opener = b; open(true); box.focus(); });
  });
  if (!choice) open(false);
})();
