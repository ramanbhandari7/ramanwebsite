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

/* share my profile: the device share sheet, or copy the link */
document.querySelectorAll('[data-share]').forEach(function (b) {
  var status = b.parentNode.querySelector('.share-status');
  function copy() {
    var url = b.getAttribute('data-share');
    var done = navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject();
    done.then(function () { status.textContent = b.getAttribute('data-copied'); }, function () { status.textContent = url; });
  }
  b.addEventListener('click', function () {
    status.textContent = '';
    if (navigator.share) navigator.share({ title: document.title, url: b.getAttribute('data-share') }).catch(function (e) { if (e.name !== 'AbortError') copy(); });
    else copy();
  });
});

/* game sounds: off until the visitor switches them on */
(function () {
  var game = document.getElementById('game');
  var Ctx = window.AudioContext || window.webkitAudioContext;
  if (!game || !Ctx) return;
  var fi = document.documentElement.lang === 'fi', on = false, ctx;
  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'sound';
  function label() { btn.textContent = (on ? '🔊 ' : '🔇 ') + (fi ? (on ? 'Äänet päällä' : 'Äänet pois') : (on ? 'Sound on' : 'Sound off')); btn.setAttribute('aria-pressed', String(on)); }
  function tone(freq, at, len, type) {
    var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
    o.type = type || 'square'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + len);
  }
  btn.addEventListener('click', function () {
    on = !on; label();
    if (on) { ctx = ctx || new Ctx(); ctx.resume(); tone(1800, 0, 0.09); }
  });
  label(); game.appendChild(btn);
  game.querySelector('.rack').addEventListener('click', function (e) {
    var b = e.target.closest('.box');
    if (!on || !b) return;
    if (b.classList.contains('found')) tone(1800, 0, 0.12);
    else if (b.classList.contains('no')) tone(160, 0, 0.25, 'sawtooth');
  });
  game.addEventListener('stockdone', function () { if (on) [660, 880, 1320].forEach(function (f, i) { tone(f, 0.15 + i * 0.12, 0.25, 'triangle'); }); });
})();

/* a small truck follows the reader down the route from Doha to Espoo */
(function () {
  var list = document.querySelector('.stops');
  if (!list) return;
  list.style.position = 'relative';
  var truck = document.createElement('li');
  truck.className = 'truck'; truck.setAttribute('aria-hidden', 'true');
  truck.innerHTML = '<svg viewBox="0 0 24 24"><path d="M2 5h12v11H2zM15 9h4l3 4v3h-7zM6 20a2 2 0 100-4 2 2 0 000 4zm11 0a2 2 0 100-4 2 2 0 000 4z"/></svg>';
  list.appendChild(truck);
  var wait = false;
  function move() {
    wait = false;
    var r = list.getBoundingClientRect();
    var y = Math.max(44, Math.min(r.height - 28, window.innerHeight * 0.5 - r.top));
    truck.style.translate = '0 ' + Math.round(y) + 'px';
  }
  window.addEventListener('scroll', function () { if (!wait) { wait = true; requestAnimationFrame(move); } }, { passive: true });
  move();
})();

/* soft fade when switching light and dark */
(function () {
  var b = document.querySelector('.theme');
  if (b) b.addEventListener('click', function () {
    var root = document.documentElement;
    root.classList.add('theming');
    setTimeout(function () { root.classList.remove('theming'); }, 400);
  }, true);
})();

/* stop or start the waving flags and blinking buttons */
(function () {
  var root = document.documentElement, KEY = 'rb-motion';
  var buttons = document.querySelectorAll('[data-motion]');
  var labels = [].map.call(buttons, function (b) { return b.textContent; });
  function apply(still) {
    root.classList.toggle('still', still);
    document.querySelectorAll('.flags img').forEach(function (i) {
      i.src = i.getAttribute('src').replace(/\.(gif|png)$/, still ? '.png' : '.gif');
    });
    buttons.forEach(function (b, n) { b.textContent = still ? b.getAttribute('data-on') : labels[n]; });
  }
  var still = false;
  try { still = localStorage.getItem(KEY) === 'still'; } catch (e) {}
  apply(still);
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      still = !still;
      try { if (still) localStorage.setItem(KEY, 'still'); else localStorage.removeItem(KEY); } catch (e) {}
      apply(still);
    });
  });
})();

/* snow over the first screen; "Stop animations" hides it */
(function () {
  var hero = document.querySelector('.hero');
  if (!hero) return;
  var sky = document.createElement('div');
  sky.className = 'snow';
  sky.setAttribute('aria-hidden', 'true');
  var count = window.innerWidth < 700 ? 34 : 55;
  for (var n = 0; n < count; n++) {
    var f = document.createElement('i'), size = 4 + Math.random() * 4, time = 9 + Math.random() * 9;
    f.style.cssText = 'left:' + (Math.random() * 98) + '%;width:' + size + 'px;height:' + size + 'px;--t:' + time + 's;--d:-' + (Math.random() * time) + 's;--x:' + (Math.random() * 60 - 30) + 'px';
    sky.appendChild(f);
  }
  hero.appendChild(sky);
})();

/* prayer flags: an uneven rope across the page that moves with the wind */
(function () {
  var box = document.querySelector('.prayer');
  if (!box) return;
  var NS = 'http://www.w3.org/2000/svg', colours = ['blue', 'white', 'red', 'green', 'yellow'];
  var svg = document.createElementNS(NS, 'svg'), rope = document.createElementNS(NS, 'path');
  rope.setAttribute('fill', 'none');
  rope.setAttribute('stroke', '#6B5A45');
  rope.setAttribute('stroke-width', '2');
  svg.appendChild(rope);
  box.appendChild(svg);
  var flags = [], width = 0, size = 0, sag = 0, seen = true, frame = 0;

  /* rope height at u (0 to 1): tied at both ends, loose and uneven in between */
  function y(u, t) {
    var loose = Math.sin(Math.PI * u);
    var gust = 0.7 + 0.3 * Math.sin(t * 0.7);
    return 8 + sag * loose + loose * gust * sag * (0.55 * Math.sin(u * 13 - t * 2.1) + 0.3 * Math.sin(u * 29 - t * 3.7 + 1));
  }
  function draw(t) {
    var d = '', step = 12;
    for (var x = 0; x <= width + step; x += step) {
      var px = Math.min(x, width);
      d += (d ? 'L' : 'M') + px + ' ' + y(px / width, t).toFixed(1);
    }
    rope.setAttribute('d', d);
    flags.forEach(function (f, i) {
      var left = f.x, l = y(left / width, t), r = y((left + size) / width, t);
      var tilt = Math.atan2(r - l, size) * 180 / Math.PI;
      var skew = 8 * Math.sin(t * 4.2 + i * 1.3) + 4 * Math.sin(t * 7.1 + i);
      var lift = 1 - 0.07 * Math.abs(Math.sin(t * 3.1 + i * 0.8));
      f.el.style.transform = 'translate(' + left + 'px,' + ((l + r) / 2 - 2).toFixed(1) + 'px) rotate(' + tilt.toFixed(1) + 'deg) skewX(' + skew.toFixed(1) + 'deg) scaleY(' + lift.toFixed(3) + ')';
    });
  }
  function build() {
    width = box.clientWidth;
    size = Math.round(Math.max(36, Math.min(74, width * 0.05)));
    sag = Math.max(12, box.clientHeight * 0.14);
    var count = Math.floor((width - 16) / (size * 1.18));
    var gap = (width - 16 - count * size) / Math.max(1, count - 1);
    flags.forEach(function (f) { f.el.remove(); });
    flags = [];
    for (var i = 0; i < count; i++) {
      var img = document.createElement('img');
      img.src = '/images/flags/prayer-' + colours[i % 5] + '.webp';
      img.alt = '';
      img.style.width = size + 'px';
      box.appendChild(img);
      flags.push({ el: img, x: 8 + i * (size + gap) });
    }
    draw(1.3);
  }
  function tick(ms) {
    frame = 0;
    if (!seen || document.documentElement.classList.contains('still')) return;
    draw(ms / 1000);
    frame = requestAnimationFrame(tick);
  }
  function start() { if (!frame) frame = requestAnimationFrame(tick); }
  build();
  var last = width;
  window.addEventListener('resize', function () { if (box.clientWidth !== last) { last = box.clientWidth; build(); start(); } });
  document.addEventListener('click', function (e) { if (e.target.closest('[data-motion]')) setTimeout(start, 0); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; if (seen) start(); }).observe(box);
  start();
})();

/* New Year 2027: soft light and stars behind the hero; the greeting itself is a strip above it. */
(function () {
  var canvas=document.querySelector('.hero-ambient'),hero=canvas&&canvas.closest('.hero');
  if(!canvas||!hero)return;
  var ctx=canvas.getContext('2d');if(!ctx)return;
  var reduced=matchMedia('(prefers-reduced-motion: reduce)');
  var w=0,h=0,dpr=1,raf=0,visible=true,last=0,t=0;
  var pointer={x:0,y:0},target={x:0,y:0};
  var stars=[];
  function resize(){
    var r=hero.getBoundingClientRect();w=Math.max(1,r.width);h=Math.max(1,r.height);
    dpr=Math.min(window.devicePixelRatio||1,1.5);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    stars=Array.from({length:Math.max(28,Math.min(70,Math.round(w*h/10000)))},function(){
      return{x:Math.random(),y:Math.random(),z:.25+Math.random()*.75,r:.5+Math.random()*1.5,p:Math.random()*6.28};
    });
  }
  function draw(now){
    raf=0;if(!visible||document.hidden||document.documentElement.classList.contains('still')||reduced.matches)return;
    if(now-last<30){raf=requestAnimationFrame(draw);return;}
    var dt=Math.min(.05,(now-last)/1000||.016);last=now;t+=dt;
    pointer.x+=(target.x-pointer.x)*.025;pointer.y+=(target.y-pointer.y)*.025;
    ctx.clearRect(0,0,w,h);
    var cx=w*(.5+pointer.x*.025),cy=h*(.48+pointer.y*.02);
    // Soft cinematic light behind the original photograph and headline.
    var halo=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(w,h)*.62);
    halo.addColorStop(0,'rgba(238,190,111,.19)');halo.addColorStop(.35,'rgba(88,145,218,.11)');halo.addColorStop(1,'rgba(20,54,108,0)');
    ctx.fillStyle=halo;ctx.fillRect(0,0,w,h);
    stars.forEach(function(s){
      var x=s.x*w+Math.sin(t*.16+s.p)*14,y=((s.y* h-t*(7+s.z*13)+h*2)%(h*1.2))-h*.1;
      ctx.beginPath();ctx.arc(x,y,s.r*s.z,0,Math.PI*2);
      ctx.fillStyle='rgba(255,224,171,'+(.18+.45*(.5+.5*Math.sin(t*1.4+s.p)))+')';ctx.fill();
    });
    if(!reduced.matches)raf=requestAnimationFrame(draw);
  }
  function start(){if(!raf&&visible&&!document.hidden&&!document.documentElement.classList.contains('still')){last=0;raf=requestAnimationFrame(draw);}}
  function stop(){if(raf)cancelAnimationFrame(raf);raf=0;}
  resize();
  if('IntersectionObserver'in window)new IntersectionObserver(function(es){visible=es[0].isIntersecting;if(visible)start();else stop();}).observe(hero);else start();
  window.addEventListener('resize',function(){resize();start();},{passive:true});
  hero.addEventListener('pointermove',function(e){var r=hero.getBoundingClientRect();target.x=(e.clientX-r.left)/r.width-.5;target.y=(e.clientY-r.top)/r.height-.5;},{passive:true});
  hero.addEventListener('pointerleave',function(){target.x=0;target.y=0;},{passive:true});
  document.addEventListener('visibilitychange',function(){if(document.hidden)stop();else start();});
  reduced.addEventListener('change',function(){if(reduced.matches)stop();else start();});
  new MutationObserver(function(){if(document.documentElement.classList.contains('still'))stop();else start();}).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  start();
})();

/* New Year wish: soft bells, a spoken greeting and fireworks, once per visit.
   Browsers only allow sound after a tap, click or key press, so it waits for one, and at least 3 seconds. */
(function () {
  if (!document.querySelector('.ny') || new Date() > new Date(2027, 0, 31)) return;
  var Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  var KEY = 'rb-ny-played', fi = document.documentElement.lang === 'fi', synth = window.speechSynthesis;
  try { if (sessionStorage.getItem(KEY)) return; } catch (e) {}
  var arrived = Date.now(), ctx, master, stopBtn, timers = [], started = false;
  var events = ['pointerup', 'keydown', 'touchend'];
  var wishes = [
    { lang: 'en', text: 'Happy New Year, twenty twenty-seven!' },
    { lang: 'fi', text: 'Hyvää uutta vuotta!' }
  ];
  if (fi) wishes.reverse();
  var female = /female|zira|aria|jenny|sonia|libby|samantha|karen|moira|tessa|victoria|serena|satu|heidi|noora|selma/i;

  function voiceFor(lang) {
    var list = synth ? synth.getVoices().filter(function (v) { return v.lang.toLowerCase().indexOf(lang) === 0; }) : [];
    return list.filter(function (v) { return female.test(v.name); })[0] || list[0];
  }
  function bell(freq, at, len, level) {
    var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
    o.type = 'triangle'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + len);
  }
  function music() {
    var tune = [523, 659, 784, 1047, 880, 784, 988, 1175, 1047, 784, 880, 1047, 1319, 1175, 1047];
    tune.forEach(function (f, i) { bell(f, i * 0.42, 1.1, 0.07); });
    [262, 330, 392].forEach(function (f) { bell(f, 0, 6.5, 0.025); });
  }
  function speak() {
    if (!synth) return;
    synth.cancel();
    wishes.forEach(function (w) {
      var voice = voiceFor(w.lang);
      if (!voice) return; /* never read Finnish with an English voice */
      var u = new SpeechSynthesisUtterance(w.text);
      u.voice = voice; u.lang = voice.lang; u.rate = 0.92; u.pitch = 1.1;
      synth.speak(u);
    });
  }
  function fireworks() {
    if (document.documentElement.classList.contains('still')) return;
    var sky = document.createElement('div'), colours = ['#FFD400', '#2F6BD8', '#FFFFFF', '#FFE09A'];
    sky.className = 'ny-sky'; sky.setAttribute('aria-hidden', 'true');
    for (var b = 0; b < 5; b++) {
      var x = 12 + Math.random() * 76, y = 14 + Math.random() * 40;
      for (var n = 0; n < 26; n++) {
        var p = document.createElement('i'), a = n / 26 * Math.PI * 2, d = 60 + Math.random() * 70;
        p.style.cssText = 'left:' + x + '%;top:' + y + '%;background:' + colours[(b + n) % 4] + ';--x:' + Math.cos(a) * d + 'px;--y:' + Math.sin(a) * d + 'px;animation-delay:' + (b * 0.7) + 's';
        sky.appendChild(p);
      }
    }
    document.body.appendChild(sky);
    timers.push(setTimeout(function () { sky.remove(); }, 5000));
  }
  function finish() {
    timers.forEach(clearTimeout);
    if (synth) synth.cancel();
    if (ctx) { ctx.close(); ctx = null; }
    if (stopBtn) stopBtn.remove();
    var sky = document.querySelector('.ny-sky');
    if (sky) sky.remove();
  }
  function play() {
    try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
    stopBtn = document.createElement('button');
    stopBtn.type = 'button'; stopBtn.className = 'ny-stop';
    stopBtn.textContent = fi ? '■ Pysäytä ääni' : '■ Stop sound';
    stopBtn.addEventListener('click', finish);
    document.body.appendChild(stopBtn);
    music(); fireworks(); speak();
    timers.push(setTimeout(finish, 8000));
  }
  function onGesture() {
    if (started) return;
    started = true;
    events.forEach(function (n) { document.removeEventListener(n, onGesture, true); });
    ctx = new Ctx(); ctx.resume();
    master = ctx.createGain(); master.connect(ctx.destination);
    /* iPhones only speak later if speech was first used during the tap */
    if (synth) { synth.getVoices(); synth.speak(new SpeechSynthesisUtterance('')); }
    var wait = Math.max(0, 3000 - (Date.now() - arrived));
    if (wait) timers.push(setTimeout(play, wait)); else play();
  }
  events.forEach(function (n) { document.addEventListener(n, onGesture, true); });
})();
