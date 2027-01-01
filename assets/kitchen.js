// Kitchen page: recipe cards, tag filters, stars kept in this browser, recipe popup.
// Recipe text ships encoded and is only turned into page text when a recipe is opened.
(function () {
  'use strict';
  var KEY = 'kitchen.stars', UKEY = 'kitchen.units';
  var ORDER = ['Starred', 'Condiments', 'Sides', 'Mains', 'Sweets', 'Vegan', 'Quick', 'Spicy', 'Soup', 'Salad', 'Make ahead', 'Breakfast', 'Drinks', 'Baking'];
  var root = document.querySelector('.kitchen');
  if (!root) return;
  var grid = root.querySelector('.cards'), bar = root.querySelector('.filters'), count = root.querySelector('.count');
  var dlg = root.querySelector('.recipe-dlg'), box = dlg.querySelector('.rd');
  var recipes = [], active = new Set(), stars = new Set(), openId = null, per = {};
  var unit = 'us';
  try { stars = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); unit = localStorage.getItem(UKEY) === 'metric' ? 'metric' : 'us'; } catch (e) {}
  // A value is either plain text or an [imperial, metric] pair.
  // The page-wide switch sets every recipe; a card's own switch changes only that recipe until the page-wide switch is used again.
  function unitOf(r) { return (r && per[r.id]) || unit; }
  function u(v, r) { return Array.isArray(v) ? v[unitOf(r) === 'metric' ? 1 : 0] : v; }
  function hasUnits(r) { return [r.yield].concat(r.ingredients, r.steps).some(Array.isArray); }
  var ubtns = root.querySelectorAll('.k-tools .units button');
  function refresh() { drawCards(); recipes.forEach(function (r) { if (r.id === openId) fill(r); }); }
  function drawUnits() { ubtns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-u') === unit); }); }
  ubtns.forEach(function (b) {
    b.addEventListener('click', function () {
      unit = b.getAttribute('data-u'); per = {};
      try { localStorage.setItem(UKEY, unit); } catch (e) {}
      drawUnits(); refresh();
    });
  });
  drawUnits();
  function unitSwitch(r, cls) {
    var g = el('div', 'units ' + cls);
    g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Units for ' + r.title);
    [['us', 'Imperial'], ['metric', 'Metric']].forEach(function (p) {
      var b = el('button', 'chip', p[1]); b.type = 'button';
      b.setAttribute('aria-pressed', unitOf(r) === p[0]);
      b.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (p[0] === unit) delete per[r.id]; else per[r.id] = p[0];
        refresh();
        var again = root.querySelector('[data-id="' + r.id + '"] .card-units [aria-pressed="true"]');
        if (cls === 'card-units' && again) again.focus();
      });
      g.appendChild(b);
    });
    return g;
  }

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function rich(parent, s) { s.split(/\*(.+?)\*/).forEach(function (part, i) { parent.appendChild(i % 2 ? el('i', null, part) : document.createTextNode(part)); }); return parent; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(Array.from(stars))); } catch (e) {} }
  function tagsOf(r) { return [r.course].concat(r.tags, stars.has(r.id) ? ['Starred'] : []); }

  function starBtn(r, label) {
    var b = el('button', 'star');
    b.type = 'button';
    var on = stars.has(r.id);
    b.setAttribute('aria-pressed', on);
    b.setAttribute('aria-label', (on ? 'Unstar ' : 'Star ') + r.title);
    b.textContent = on ? '★' : '☆';
    if (label) b.appendChild(el('span', null, on ? ' Starred' : ' Star'));
    b.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (stars.has(r.id)) stars.delete(r.id); else stars.add(r.id);
      save(); draw(); if (openId === r.id) fill(r);
    });
    return b;
  }

  function drawFilters() {
    var have = new Set(['Starred']);
    recipes.forEach(function (r) { tagsOf(r).forEach(function (t) { have.add(t); }); });
    bar.textContent = '';
    ORDER.filter(function (t) { return have.has(t); }).forEach(function (t) {
      var b = el('button', 'chip' + (t === 'Starred' ? ' chip-star' : ''), t === 'Starred' ? '★ Starred' : t);
      b.type = 'button';
      b.setAttribute('aria-pressed', active.has(t));
      b.addEventListener('click', function () { if (active.has(t)) active.delete(t); else active.add(t); draw(); });
      bar.appendChild(b);
    });
    if (active.size) {
      var c = el('button', 'chip chip-clear', 'Clear filters');
      c.type = 'button';
      c.addEventListener('click', function () { active.clear(); draw(); });
      bar.appendChild(c);
    }
  }

  function drawCards() {
    var list = recipes.map(function (r, i) { return { r: r, i: i }; })
      .filter(function (x) { var t = tagsOf(x.r); return Array.from(active).every(function (a) { return t.indexOf(a) >= 0; }); })
      .sort(function (a, b) { return (stars.has(b.r.id) - stars.has(a.r.id)) || a.i - b.i; });
    grid.textContent = '';
    list.forEach(function (x) {
      var r = x.r, li = el('li', 'card' + (stars.has(r.id) ? ' is-starred' : ''));
      li.setAttribute('data-id', r.id);
      var open = el('button', 'card-open');
      open.type = 'button';
      open.appendChild(el('span', 'card-course', r.course));
      open.appendChild(el('span', 'card-title', r.title));
      open.appendChild(el('span', 'card-meta', u(r.yield, r) + ' · ' + r.time));
      var tg = el('span', 'card-tags');
      r.tags.forEach(function (t) { tg.appendChild(el('span', null, t)); });
      open.appendChild(tg);
      open.addEventListener('click', function () { show(r); });
      li.appendChild(open);
      li.appendChild(starBtn(r));
      if (hasUnits(r)) li.appendChild(unitSwitch(r, 'card-units'));
      grid.appendChild(li);
    });
    count.textContent = list.length === recipes.length ? recipes.length + ' recipes' : 'Showing ' + list.length + ' of ' + recipes.length + ' recipes';
    if (!list.length) grid.appendChild(el('li', 'empty', active.has('Starred') && !stars.size ? 'No starred recipes yet. Tap the star on a card to keep it at the top.' : 'No recipe has all of these tags.'));
  }

  function draw() { drawFilters(); drawCards(); }

  function fill(r) {
    box.textContent = '';
    var head = el('div', 'rd-head');
    var close = el('button', 'rd-close', '×');
    close.type = 'button'; close.setAttribute('aria-label', 'Close recipe');
    close.addEventListener('click', function () { dlg.close(); });
    head.appendChild(el('span', 'card-course', r.course));
    head.appendChild(close);
    box.appendChild(head);
    var h = el('h2', null, r.title); h.id = 'rd-title'; box.appendChild(h);
    var meta = el('p', 'rd-meta', u(r.yield, r) + ' · ' + r.time + ' · ' + r.tags.join(', '));
    box.appendChild(meta);
    var acts = el('div', 'rd-acts'); acts.appendChild(starBtn(r, true)); if (hasUnits(r)) acts.appendChild(unitSwitch(r, 'rd-units')); box.appendChild(acts);
    box.appendChild(rich(el('p', 'rd-intro'), r.intro));
    var cols = el('div', 'rc');
    var ing = el('div'); ing.appendChild(el('h3', null, 'Ingredients'));
    var ul = el('ul');
    r.ingredients.forEach(function (it) { ul.appendChild(it && it.h ? el('li', 'sub', it.h) : el('li', null, u(it, r))); });
    ing.appendChild(ul);
    var prep = el('div'); prep.appendChild(el('h3', null, 'Preparation'));
    var ol = el('ol');
    r.steps.forEach(function (s) { ol.appendChild(el('li', null, u(s, r))); });
    prep.appendChild(ol);
    cols.appendChild(ing); cols.appendChild(prep);
    box.appendChild(cols);
  }

  function show(r) {
    openId = r.id; fill(r);
    if (!dlg.open) dlg.showModal();
    history.replaceState(null, '', '#' + r.id);
  }
  dlg.addEventListener('close', function () { openId = null; box.textContent = ''; history.replaceState(null, '', location.pathname); });
  dlg.addEventListener('click', function (ev) { if (ev.target === dlg) dlg.close(); });

  fetch('/assets/kitchen.dat').then(function (res) { return res.text(); }).then(function (txt) {
    var raw = atob(txt.trim()), bytes = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    var k = bytes.subarray(0, 16), body = bytes.subarray(16);
    for (var j = 0; j < body.length; j++) body[j] ^= k[j % 16] ^ (j * 31 & 255);
    recipes = JSON.parse(new TextDecoder().decode(body)).recipes;
    draw();
    var want = location.hash.slice(1);
    recipes.forEach(function (r) { if (r.id === want) show(r); });
  }).catch(function () { count.textContent = 'The recipes could not be loaded. Please reload the page.'; });
})();
