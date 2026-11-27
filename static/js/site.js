(function () {
  'use strict';
  document.documentElement.classList.add('js');
  var HOLD_MS = 1000;

  function Group(el) {
    this.el = el; this.vids = Array.prototype.slice.call(el.querySelectorAll('video'));
    this.onScreen = false; this.enabled = true; this.timer = null; var g = this;
    this.vids.forEach(function (v) {
      v.muted = true; v.playsInline = true; v.loop = false; v.removeAttribute('autoplay');
      v.addEventListener('ended', function () { g.badge(v, true); g.check(); });
      v.addEventListener('timeupdate', function () { g.sync(v); });
    });
    this.reset();
  }
  Group.prototype.badge = function (v, show) {
    var b = v.parentNode.querySelector('.badge'); if (b) { b.classList.toggle('pending', !show); }
  };
  Group.prototype.master = function () {
    var m = null; this.vids.forEach(function (v) { if (!m || (v.duration || 0) > (m.duration || 0)) { m = v; } }); return m;
  };
  Group.prototype.sync = function (v) {
    var m = this.master(); if (v !== m || !m) { return; }
    this.vids.forEach(function (o) {
      if (o === m || o.ended || o.paused) { return; }
      if (o.duration && m.currentTime < o.duration && Math.abs(o.currentTime - m.currentTime) > 0.15) { o.currentTime = m.currentTime; }
    });
  };
  Group.prototype.check = function () {
    var all = this.vids.every(function (v) { return v.ended; }); var g = this;
    if (all && !this.timer) { this.timer = setTimeout(function () { g.timer = null; g.restart(); }, HOLD_MS); }
  };
  Group.prototype.reset = function () { var g = this; this.vids.forEach(function (v) { g.badge(v, false); }); };
  Group.prototype.restart = function () {
    if (!this.onScreen || !this.enabled) { return; }
    var g = this; this.reset();
    this.vids.forEach(function (v) { try { v.currentTime = 0; } catch (e) {} });
    this.vids.forEach(function (v) { if (v.preload === 'none') { v.preload = 'auto'; } var p = v.play(); if (p && p.catch) { p.catch(function () {}); } });
  };
  Group.prototype.stop = function () {
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    this.vids.forEach(function (v) { v.pause(); });
  };
  Group.prototype.update = function () {
    var run = this.onScreen && this.enabled;
    if (run) { this.restart(); } else { this.stop(); }
  };

  var groups = []; var byEl = new Map();
  document.querySelectorAll('.sync-group').forEach(function (el) { var g = new Group(el); groups.push(g); byEl.set(el, g); });
  var singles = Array.prototype.slice.call(document.querySelectorAll('video.clip'));
  singles.forEach(function (v) { v.muted = true; v.loop = true; v.playsInline = true; });

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var g = byEl.get(e.target);
        if (g) { var was = g.onScreen; g.onScreen = e.isIntersecting; if (was !== g.onScreen) { g.update(); } return; }
        var v = e.target;
        if (e.isIntersecting) { if (v.preload === 'none') { v.preload = 'auto'; } var p = v.play(); if (p && p.catch) { p.catch(function () {}); } }
        else { v.pause(); }
      });
    }, { threshold: 0.35 });
    groups.forEach(function (g) { io.observe(g.el); });
    singles.forEach(function (v) { io.observe(v); });
  } else {
    groups.forEach(function (g) { g.onScreen = true; g.update(); });
    singles.forEach(function (v) { v.play(); });
  }

  var env = 'PushT';
  function setEnv(name) {
    env = name;
    document.querySelectorAll('.env-tab').forEach(function (t) { t.setAttribute('aria-selected', String(t.dataset.env === name)); });
    document.querySelectorAll('.env-panel').forEach(function (p) {
      var on = p.dataset.env === name; p.hidden = !on;
      if (on) { var sel = p.querySelector('.chip[aria-selected="true"]') || p.querySelector('.chip'); if (sel) { setWorld(p, sel.dataset.world); } }
      else { p.querySelectorAll('.sync-group').forEach(function (el) { var g = byEl.get(el); g.enabled = false; g.update(); }); }
    });
    document.querySelectorAll('.t1-env').forEach(function (t) { t.hidden = t.dataset.env !== name; });
  }
  function setWorld(panel, id) {
    panel.querySelectorAll('.chip').forEach(function (c) { c.setAttribute('aria-selected', String(c.dataset.world === id)); });
    panel.querySelectorAll('.world').forEach(function (w) {
      var on = w.dataset.world === id; w.hidden = !on;
      var g = byEl.get(w.querySelector('.sync-group')); if (g) { g.enabled = on; g.update(); }
    });
  }
  document.querySelectorAll('.env-tab').forEach(function (t) { t.addEventListener('click', function () { setEnv(t.dataset.env); }); });
  document.querySelectorAll('.env-panel').forEach(function (p) {
    p.querySelectorAll('.chip').forEach(function (c) { c.addEventListener('click', function () { setWorld(p, c.dataset.world); }); });
  });
  if (document.querySelector('.env-tab')) { setEnv(env); }

  var t1 = document.querySelector('.t1');
  if (t1) {
    var segs = t1.querySelectorAll('.seg button');
    segs.forEach(function (b) {
      b.addEventListener('click', function () {
        segs.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        t1.classList.toggle('bb-lewm', b.dataset.bb === 'lewm'); t1.classList.toggle('bb-ts', b.dataset.bb === 'ts');
      });
    });
  }

  function closeBox() { var b = document.querySelector('.lightbox'); if (b) { b.remove(); } document.removeEventListener('keydown', onKey); }
  function onKey(e) { if (e.key === 'Escape') { closeBox(); } }
  document.querySelectorAll('.zoom').forEach(function (el) {
    el.addEventListener('click', function () {
      var box = document.createElement('div'); box.className = 'lightbox'; var m;
      if (el.tagName === 'VIDEO') {
        m = document.createElement('video'); m.src = el.currentSrc || el.src; m.muted = true; m.loop = true; m.playsInline = true; m.autoplay = true;
        m.addEventListener('loadedmetadata', function () { try { m.currentTime = el.currentTime; } catch (e) {} });
      } else { m = document.createElement('img'); m.src = el.currentSrc || el.src; m.alt = el.alt || ''; }
      box.appendChild(m); box.addEventListener('click', closeBox); document.body.appendChild(box);
      document.addEventListener('keydown', onKey);
      if (m.play) { var p = m.play(); if (p && p.catch) { p.catch(function () {}); } }
    });
  });

  var copy = document.querySelector('.copy');
  if (copy) {
    copy.addEventListener('click', function () {
      var txt = document.getElementById('bibtex').textContent;
      var done = function () { copy.textContent = 'Copied'; setTimeout(function () { copy.textContent = 'Copy'; }, 1500); };
      if (navigator.clipboard) { navigator.clipboard.writeText(txt).then(done, function () {}); }
    });
  }
})();
