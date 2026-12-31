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

/* New Year 2027: animated 3D-style orbital screensaver behind the original hero. */
(function () {
  var canvas = document.querySelector('.hero-ambient'), hero = canvas && canvas.closest('.hero');
  if (!canvas || !hero) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;
  var reduced = matchMedia('(prefers-reduced-motion: reduce)');
  var w=0,h=0,dpr=1,raf=0,visible=true,last=0,angle=0,stars=[],sparks=[];
  var pointer={x:0,y:0},target={x:0,y:0};
  var rings=[
    {rx: .39, ry: .18, tilt: -.52, speed:.13, phase:0, color:'gold'},
    {rx: .31, ry: .27, tilt: .72, speed:-.10, phase:1.9, color:'blue'},
    {rx: .46, ry: .12, tilt: .20, speed:.075, phase:3.4, color:'gold'}
  ];
  function resize(){
    var r=hero.getBoundingClientRect(); w=Math.max(1,r.width); h=Math.max(1,r.height);
    dpr=Math.min(window.devicePixelRatio||1,1.5);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    var n=Math.max(55,Math.min(115,Math.round(w*h/6500)));
    stars=Array.from({length:n},function(){return{x:Math.random()*2-1,y:Math.random()*2-1,z:.12+Math.random()*.88,size:.45+Math.random()*1.5,phase:Math.random()*6.28,drift:.12+Math.random()*.32};});
  }
  function project(x,y,z){
    var depth=2.8+z, scale=2.8/depth;
    return {x:w*.5+(x+pointer.x*.11)*w*.78*scale,y:h*.49+(y+pointer.y*.08)*h*.86*scale,z:z,scale:scale};
  }
  function strokeRing(ring,t){
    var points=[],steps=150,rot=t*ring.speed+ring.phase;
    for(var i=0;i<=steps;i++){
      var a=i/steps*Math.PI*2;
      var x=Math.cos(a)*ring.rx,y=Math.sin(a)*ring.ry;
      var yy=y*Math.cos(ring.tilt),zz=y*Math.sin(ring.tilt);
      var xx=x*Math.cos(rot)-zz*Math.sin(rot),z=x*Math.sin(rot)+zz*Math.cos(rot);
      points.push(project(xx,yy,z));
    }
    for(var j=1;j<points.length;j++){
      var p=points[j-1],q=points[j],depth=(p.z+q.z)*.5;
      var alpha=.10+(.23*(depth+1)/2);
      ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);
      ctx.strokeStyle=ring.color==='gold'?'rgba(246,199,111,'+alpha+')':'rgba(104,169,245,'+alpha+')';
      ctx.lineWidth=Math.max(.55,1.5*((p.scale+q.scale)*.5));ctx.shadowBlur=depth>.25?12:4;
      ctx.shadowColor=ring.color==='gold'?'rgba(255,198,98,.65)':'rgba(89,157,255,.55)';ctx.stroke();
    }
    ctx.shadowBlur=0;
    for(var k=0;k<points.length-1;k+=9){
      var dot=points[k], pulse=.45+.55*Math.sin(t*1.7+k*.19);
      ctx.beginPath();ctx.arc(dot.x,dot.y,1.1+dot.scale*1.5,0,Math.PI*2);
      ctx.fillStyle=ring.color==='gold'?'rgba(255,218,153,'+(.22+pulse*.5)+')':'rgba(158,205,255,'+(.18+pulse*.45)+')';
      ctx.shadowBlur=10;ctx.shadowColor=ring.color==='gold'?'#f4c777':'#7dbaff';ctx.fill();
    }
    ctx.shadowBlur=0;
  }
  function draw(now){
    raf=0;
    if(!visible||document.hidden||document.documentElement.classList.contains('still')||reduced.matches)return;
    if(now-last<30){raf=requestAnimationFrame(draw);return;}
    var dt=Math.min(.05,(now-last)/1000||.016);last=now;angle+=dt;
    pointer.x+=(target.x-pointer.x)*.025;pointer.y+=(target.y-pointer.y)*.025;
    ctx.clearRect(0,0,w,h);
    var glow=ctx.createRadialGradient(w*.52,h*.46,0,w*.52,h*.46,Math.max(w,h)*.62);
    glow.addColorStop(0,'rgba(61,124,201,.10)');glow.addColorStop(.55,'rgba(47,104,179,.045)');glow.addColorStop(1,'rgba(20,54,108,0)');
    ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    stars.forEach(function(s){
      s.z-=s.drift*dt*.12;if(s.z<.08){s.z=1;s.x=Math.random()*2-1;s.y=Math.random()*2-1;}
      var p=project(s.x,s.y,s.z*1.5),tw=.3+.45*(Math.sin(now*.001+s.phase)+1)*.5;
      ctx.beginPath();ctx.arc(p.x,p.y,s.size*p.scale*1.8,0,Math.PI*2);
      ctx.fillStyle=s.phase>3.1?'rgba(255,211,142,'+tw+')':'rgba(147,196,255,'+tw+')';ctx.fill();
    });
    rings.forEach(function(r){strokeRing(r,angle);});
    // A few travelling sparks add depth without covering the hero text.
    if(Math.random()<.045&&sparks.length<8)sparks.push({a:Math.random()*6.28,life:0,side:Math.random()>.5?1:-1});
    sparks=sparks.filter(function(s){
      s.life+=dt;var a=s.a+s.life*.9,x=Math.cos(a)*.47,y=Math.sin(a)*.27;
      var p=project(x,y,Math.sin(a*1.4)*.75),fade=Math.max(0,1-s.life/2.2);
      ctx.beginPath();ctx.arc(p.x,p.y,1.2+fade*1.7,0,Math.PI*2);
      ctx.fillStyle='rgba(255,220,160,'+fade*.8+')';ctx.shadowBlur=13;ctx.shadowColor='#f3c477';ctx.fill();ctx.shadowBlur=0;
      return s.life<2.2;
    });
    raf=requestAnimationFrame(draw);
  }
  function start(){if(!raf&&visible&&!document.hidden&&!document.documentElement.classList.contains('still')&&!reduced.matches){last=0;raf=requestAnimationFrame(draw);}}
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
