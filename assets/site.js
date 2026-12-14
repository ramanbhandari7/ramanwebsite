(function () {
  var btn = document.querySelector('.menu');
  var nav = document.querySelector('nav');

  function setMenu(open) {
    nav.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
  }
  btn.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); btn.focus(); }
  });

  var reveals = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('in'); });
    return;
  }
  var show = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in'); show.unobserve(e.target); }
    });
  }, { threshold: 0.1 });
  reveals.forEach(function (el) { show.observe(el); });

  // Highlight the menu item for whichever section crosses the middle of the screen.
  var spy = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      nav.querySelectorAll('a').forEach(function (a) {
        if (a.getAttribute('href') === '#' + e.target.id) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-50% 0px -50% 0px' });
  document.querySelectorAll('main > section[id]').forEach(function (s) { spy.observe(s); });

  // Keep the floating WhatsApp button off the headline: show it after the hero.
  var wa = document.querySelector('.wa');
  new IntersectionObserver(function (entries) {
    wa.classList.toggle('hide', entries[0].isIntersecting);
  }, { threshold: 0.25 }).observe(document.querySelector('.hero'));
})();
