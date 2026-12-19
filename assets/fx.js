/* Extra motion: scroll reveals, progress bar, pointer parallax, confetti, idle screensaver.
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

  // 5. Screensaver after a minute with no input. Any touch, key, scroll or mouse move brings the page back.
  var saver = document.getElementById('saver');
  if (saver && !reduce) {
    var IDLE = 60000;
    var card = saver.querySelector('.saver-card');
    var timer, raf, on = false, shownAt = 0, last = 0, hits = 0;
    var x = 0, y = 0, vx = 120, vy = 90, px = -1, py = -1;

    var step = function (t) {
      if (!on) return;
      var dt = Math.min(0.05, (t - last) / 1000); last = t;
      var W = saver.clientWidth, H = saver.clientHeight, w = card.offsetWidth, h = card.offsetHeight, hit = false;
      x += vx * dt; y += vy * dt;
      if (x <= 0) { x = 0; vx = Math.abs(vx); hit = true; } else if (x + w >= W) { x = W - w; vx = -Math.abs(vx); hit = true; }
      if (y <= 0) { y = 0; vy = Math.abs(vy); hit = true; } else if (y + h >= H) { y = H - h; vy = -Math.abs(vy); hit = true; }
      if (hit) saver.setAttribute('data-hit', String(++hits % 3));
      card.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
      raf = requestAnimationFrame(step);
    };
    var show = function () {
      if (on || document.hidden) return;
      on = true; shownAt = performance.now();
      saver.hidden = false;
      x = 20 + Math.random() * 60; y = 70 + Math.random() * 60; last = shownAt;
      raf = requestAnimationFrame(step);
      requestAnimationFrame(function () { saver.classList.add('on'); });
    };
    var hide = function () {
      if (!on) return;
      on = false;
      cancelAnimationFrame(raf);
      saver.classList.remove('on');
      setTimeout(function () { if (!on) saver.hidden = true; }, 380);
    };
    var wake = function (e) {
      if (on) {
        // ignore the tiny pointer events some browsers fire when something appears under the mouse
        if (performance.now() - shownAt < 700) return;
        if (e.type === 'pointermove') {
          var moved = px < 0 || Math.abs(e.clientX - px) + Math.abs(e.clientY - py) > 8;
          px = e.clientX; py = e.clientY;
          if (!moved) return;
        }
        hide();
      } else if (e.type === 'pointermove') { px = e.clientX; py = e.clientY; }
      clearTimeout(timer);
      timer = setTimeout(show, IDLE);
    };
    ['pointerdown', 'pointermove', 'keydown', 'scroll', 'wheel', 'touchstart'].forEach(function (n) {
      addEventListener(n, wake, { passive: true, capture: true });
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { clearTimeout(timer); hide(); } else { timer = setTimeout(show, IDLE); }
    });
    timer = setTimeout(show, IDLE);

    // for testing and for the curious: add #screensaver to the address to see it straight away
    if (location.hash === '#screensaver') setTimeout(show, 600);
  }
})();
