/* Theme switch, mobile menu, footer year and the idle popup. */
(function () {
  var root = document.documentElement;
  var store = function (kind, key, value) {
    try {
      var s = window[kind];
      if (value === undefined) return s.getItem(key);
      s.setItem(key, value);
    } catch (e) { return null; }
  };

  // 1. Theme (the first paint is set by the small script in <head>)
  var themeBtn = document.querySelector('.theme');
  var meta = document.querySelector('meta[name="theme-color"]');
  var fade;
  function apply(t) {
    root.setAttribute('data-theme', t);
    if (meta) meta.content = t === 'dark' ? '#081530' : '#E3EFFF';
    if (themeBtn) themeBtn.setAttribute('aria-pressed', String(t === 'dark'));
  }
  apply(root.getAttribute('data-theme') || 'light');
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var t = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.classList.add('theming');
    apply(t);
    store('localStorage', 'rb-theme', t);
    clearTimeout(fade);
    fade = setTimeout(function () { root.classList.remove('theming'); }, 400);
  });

  // 2. Mobile menu
  var burger = document.querySelector('.burger');
  var nav = document.getElementById('menu');
  if (burger && nav) {
    var setMenu = function (open) {
      nav.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', String(open));
    };
    var isOpen = function () { return nav.classList.contains('open'); };
    burger.addEventListener('click', function () { setMenu(!isOpen()); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('click', function (e) {
      if (isOpen() && !nav.contains(e.target) && !burger.contains(e.target)) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen()) { setMenu(false); burger.focus(); }
    });
    document.addEventListener('focusin', function (e) {
      if (isOpen() && !nav.contains(e.target) && e.target !== burger) setMenu(false);
    });
    matchMedia('(min-width: 1240px)').addEventListener('change', function () { setMenu(false); });
  }

  // 3. Copyright year
  var year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();

  // 4. Popup after 60 seconds without input, once per browsing session
  var nudge = document.getElementById('nudge');
  if (!nudge) return;
  var KEY = 'rb-nudge-dismissed', IDLE = 60000, timer;
  var events = ['pointerdown', 'pointermove', 'keydown', 'scroll', 'wheel', 'touchstart', 'input'];
  if (store('sessionStorage', KEY)) return;

  function arm() {
    clearTimeout(timer);
    if (!document.hidden) timer = setTimeout(show, IDLE);
  }
  function stop() {
    clearTimeout(timer);
    events.forEach(function (n) { removeEventListener(n, arm, true); });
    document.removeEventListener('visibilitychange', arm);
  }
  function show() {
    var consent = document.getElementById('consent');
    if (consent && !consent.hidden) return arm(); // wait until the cookie question is answered
    stop(); // no timer runs while the popup is open
    nudge.hidden = false;
  }
  function dismiss() {
    stop();
    store('sessionStorage', KEY, '1');
    var hadFocus = nudge.contains(document.activeElement);
    nudge.hidden = true;
    if (hadFocus) document.getElementById('main').focus({ preventScroll: true });
  }
  nudge.querySelector('.nudge-close').addEventListener('click', dismiss);
  nudge.querySelector('.nudge-wa').addEventListener('click', function () { setTimeout(dismiss, 0); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !nudge.hidden) dismiss(); });

  events.forEach(function (n) { addEventListener(n, arm, { passive: true, capture: true }); });
  document.addEventListener('visibilitychange', arm);
  arm();
  if (location.hash === '#popup') setTimeout(show, 300); // to preview it straight away
})();

/* Hide the floating buttons while the footer's last row is visible, so it can stay compact. */
(function () {
  var end = document.querySelector('.foot-bottom');
  if (!end || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(function (list) {
    document.body.classList.toggle('at-end', list[list.length - 1].isIntersecting);
  }).observe(end);
})();
