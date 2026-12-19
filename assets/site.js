/* "Spot the wrong box": a three shelf stock check.
   Shelf 1 is a warm-up. Shelves 2 and 3 run against the clock. */
(function () {
  var game = document.getElementById('game');
  if (!game) return;
  var T = JSON.parse(game.getAttribute('data-t'));
  var rack = game.querySelector('.rack');
  var boxes = Array.prototype.slice.call(rack.querySelectorAll('.box'));
  var pick = game.querySelector('.pick strong');
  var say = game.querySelector('.say');
  var clock = game.querySelector('.clock');
  var result = game.querySelector('.result');
  var shareBtn = result.querySelector('.share');
  var shareLabel = shareBtn.textContent;

  var round, misses, total, started, timer, locked;

  function rand(n) { return Math.floor(Math.random() * n); }

  // swap two neighbouring digits that differ, so the codes look almost the same
  function transpose(s) {
    var spots = [];
    for (var i = 0; i < s.length - 1; i++) {
      if (/\d/.test(s[i]) && /\d/.test(s[i + 1]) && s[i] !== s[i + 1]) spots.push(i);
    }
    var k = spots[rand(spots.length)];
    return s.slice(0, k) + s[k + 1] + s[k] + s.slice(k + 2);
  }

  // change one digit to one that looks similar
  function lookalike(s) {
    var pairs = { '0': '8', '1': '7', '2': '7', '3': '8', '4': '9', '5': '6', '6': '8', '7': '1', '8': '3', '9': '4' };
    var k = 1 + rand(s.length - 1);
    return s.slice(0, k) + pairs[s[k]] + s.slice(k + 1);
  }

  function codes(r) {
    var n = String(10000 + rand(90000));
    while (/^(\d)\1+$/.test(n) || /(\d)\1\1/.test(n)) n = String(10000 + rand(90000));
    if (r === 0) return [n, lookalike(n)];
    if (r === 1) return [n, transpose(n)];
    var loc = 'A' + (1 + rand(8)) + '-' + n;
    return [loc, 'A' + loc[1] + '-' + transpose(n)];
  }

  function draw(list) {
    var odd = rand(boxes.length);
    pick.textContent = list[0];
    boxes.forEach(function (b, i) {
      var code = i === odd ? list[1] : list[0];
      b.className = 'box';
      b.disabled = false;
      b.dataset.odd = i === odd ? '1' : '';
      b.querySelector('.tag span').textContent = code;
      b.setAttribute('aria-label', T.box + ' ' + (i + 1) + ', ' + code);
    });
    rack.classList.remove('fresh');
    void rack.offsetWidth;
    rack.classList.add('fresh');
  }

  function stopClock() { clearInterval(timer); timer = null; }

  function startClock() {
    started = performance.now();
    clock.textContent = '0.0 s';
    timer = setInterval(function () {
      clock.textContent = ((performance.now() - started) / 1000).toFixed(1) + ' s';
    }, 100);
  }

  function show(r, list) {
    round = r;
    locked = false;
    if (list) draw(list);
    say.textContent = r === 0 ? T.warm : T.timed.replace('{n}', r + 1);
    clock.textContent = '';
    if (r > 0) startClock();
  }

  function finish() {
    var secs = total.toFixed(1);
    result.querySelector('.score').textContent = T.score.replace('{t}', secs).replace('{m}', misses);
    shareBtn.textContent = shareLabel;
    var line = result.querySelector('.copyline');
    line.hidden = true;
    result.hidden = false;
    result.querySelector('h2').focus();
    game.dispatchEvent(new Event('stockdone'));
  }

  rack.addEventListener('click', function (e) {
    var b = e.target.closest('.box');
    if (!b || locked || b.classList.contains('ok')) return;
    if (!b.dataset.odd) {
      misses++;
      b.classList.remove('no');
      void b.offsetWidth;
      b.classList.add('ok', 'no');
      say.textContent = T.wrong;
      return;
    }
    locked = true;
    if (timer) {
      var t = (performance.now() - started) / 1000;
      total += t;
      stopClock();
      clock.textContent = t.toFixed(1) + ' s';
    }
    b.classList.add('found');
    say.textContent = T.found;
    setTimeout(function () {
      if (round < 2) show(round + 1, codes(round + 1));
      else finish();
    }, 850);
  });

  function restart() {
    misses = 0; total = 0;
    stopClock();
    result.hidden = true;
    show(0, codes(0));
    boxes[0].focus({ preventScroll: true });
  }

  result.querySelector('.again').addEventListener('click', restart);

  shareBtn.addEventListener('click', function () {
    var text = T.share.replace('{t}', total.toFixed(1));
    function copy() {
      var fail = function () {
        var line = result.querySelector('.copyline');
        line.value = text;
        line.hidden = false;
        line.select();
      };
      if (!navigator.clipboard) return fail();
      navigator.clipboard.writeText(text).then(function () { shareBtn.textContent = T.copied; }, fail);
    }
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      navigator.share({ text: text }).catch(function (err) { if (err.name !== 'AbortError') copy(); });
    } else copy();
  });

  // shelf 1 is already in the page, so it needs no redraw
  misses = 0; total = 0;
  boxes.forEach(function (b, i) {
    b.setAttribute('aria-label', T.box + ' ' + (i + 1) + ', ' + b.querySelector('.tag span').textContent);
  });
  rack.classList.add('fresh');
  show(0);
})();
