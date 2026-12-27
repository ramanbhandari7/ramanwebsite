/* Extra motion: scroll reveals, progress bar, pointer parallax, confetti.
   Everything here is optional. The page reads the same without it, and it stays off for people who ask for reduced motion. */
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Reveal sections as they scroll into view
  var rv = [].slice.call(document.querySelectorAll('.rv'));
  if (reduce || !('IntersectionObserver' in window)) {
    rv.forEach(function (e) { e.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (list) {
      list.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
    rv.forEach(function (e) { io.observe(e); });
    // anything already on screen after a moment must not stay hidden
    setTimeout(function () {
      rv.forEach(function (e) {
        var r = e.getBoundingClientRect();
        if (r.top < innerHeight && r.bottom > 0) e.classList.add('in');
      });
    }, 1500);
  }

  // 2. Reading progress, drawn on the header edge
  var bar = document.querySelector('.progress');
  var queued = false;
  function progress() {
    var h = document.documentElement.scrollHeight - innerHeight;
    if (bar) bar.style.setProperty('--p', h > 0 ? Math.min(1, scrollY / h).toFixed(4) : 0);
    queued = false;
  }
  addEventListener('scroll', function () {
    if (!queued) { queued = true; requestAnimationFrame(progress); }
  }, { passive: true });
  progress();

  // 3. The portrait follows the mouse a little (mouse only)
  var hero = document.querySelector('.hero');
  if (hero && !reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      hero.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    });
    hero.addEventListener('pointerleave', function () {
      hero.style.setProperty('--mx', 0);
      hero.style.setProperty('--my', 0);
    });
  }

  // 4. Confetti when the stock check is finished
  var game = document.getElementById('game');
  if (game && !reduce) {
    game.addEventListener('stockdone', function () {
      var colors = ['#FFD400', '#0F7A43', '#0A66C2', '#F2620F', '#C99257', '#FFFFFF'];
      var w = game.clientWidth, h = game.clientHeight;
      for (var i = 0; i < 34; i++) {
        var p = document.createElement('i');
        p.className = 'confetti';
        p.style.background = colors[i % colors.length];
        p.style.left = (w * (0.2 + Math.random() * 0.6)) + 'px';
        p.style.top = (h * 0.3) + 'px';
        game.appendChild(p);
        var dx = (Math.random() - 0.5) * 300, dy = -(70 + Math.random() * 130), rot = (Math.random() - 0.5) * 760;
        var a = p.animate([
          { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
          { transform: 'translate(' + dx * 0.6 + 'px,' + dy + 'px) rotate(' + rot * 0.5 + 'deg)', opacity: 1, offset: 0.4 },
          { transform: 'translate(' + dx + 'px,' + (dy + 280) + 'px) rotate(' + rot + 'deg)', opacity: 0 }
        ], { duration: 1500 + Math.random() * 700, easing: 'cubic-bezier(.2,.7,.4,1)' });
        a.onfinish = (function (el) { return function () { el.remove(); }; })(p);
      }
    });
  }

})();
