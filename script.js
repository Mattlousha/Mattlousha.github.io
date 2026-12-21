/* LP Services 84 - navigation sans rechargement + interactions */
(function () {
  'use strict';

  var main = document.querySelector('main');
  var header = document.getElementById('header');
  var burger = document.getElementById('burger');
  var nav = document.getElementById('nav');
  var currentMap = null;
  var mapResize = null;
  var busy = false;
  var cache = {};

  /* ---------- année ---------- */
  function setYear() {
    var y = document.getElementById('year');
    if (y) y.textContent = String(new Date().getFullYear());
  }

  /* ---------- en-tête collant ---------- */
  function onScroll() {
    if (header) header.classList.toggle('is-stuck', window.scrollY > 8);
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- menu téléphone ---------- */
  function setMenu(open) {
    if (!nav || !burger) return;
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    document.body.classList.toggle('nav-open', open);
  }

  if (burger && nav) {
    burger.addEventListener('click', function () {
      setMenu(!nav.classList.contains('is-open'));
    });
    nav.addEventListener('click', function (event) {
      if (event.target.tagName === 'A') setMenu(false);
    });
    window.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') setMenu(false);
    });
  }

  /* ---------- comparateur avant / après ---------- */
  function initCompare() {
    var compare = document.getElementById('compare');
    var range = document.getElementById('compareRange');
    if (!compare || !range) return;

    var active = null;
    var dragging = false;
    var startX = 0;
    var startY = 0;

    function paint(value) {
      var v = Math.max(0, Math.min(100, Number(value)));
      compare.style.setProperty('--pos', v + '%');
    }

    /* valeur selon la position du doigt ou de la souris dans l'image */
    function setFromX(clientX) {
      var rect = compare.getBoundingClientRect();
      if (!rect.width) return;
      var v = ((clientX - rect.left) / rect.width) * 100;
      v = Math.max(0, Math.min(100, v));
      range.value = v;
      paint(v);
    }

    compare.addEventListener('pointerdown', function (event) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      active = event.pointerId;
      dragging = false;
      startX = event.clientX;
      startY = event.clientY;
      if (compare.setPointerCapture) {
        try { compare.setPointerCapture(active); } catch (e) {}
      }
      if (event.pointerType === 'mouse') event.preventDefault();
    });

    compare.addEventListener('pointermove', function (event) {
      if (active === null || event.pointerId !== active) return;
      var dx = Math.abs(event.clientX - startX);
      var dy = Math.abs(event.clientY - startY);
      if (!dragging) {
        if (dx < 4 && dy < 4) return;
        /* geste vertical au doigt : on laisse la page défiler */
        if (dy > dx && event.pointerType !== 'mouse') {
          active = null;
          return;
        }
        dragging = true;
      }
      setFromX(event.clientX);
    });

    function stop(event) {
      if (active === null) return;
      if (event && event.type !== 'lostpointercapture' && event.pointerId !== active) return;
      /* simple appui sans glissement : on place le curseur à l'endroit touché */
      if (!dragging && event && event.type === 'pointerup') setFromX(event.clientX);
      active = null;
      dragging = false;
    }
    compare.addEventListener('pointerup', stop);
    compare.addEventListener('pointercancel', stop);
    compare.addEventListener('lostpointercapture', stop);

    /* clavier : flèches du curseur caché */
    range.addEventListener('input', function () {
      if (active === null) paint(range.value);
    });
    range.addEventListener('change', function () {
      if (active === null) paint(range.value);
    });
    paint(range.value);
  }

  /* ---------- galerie ---------- */
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightboxImg');
  var lightboxClose = document.getElementById('lightboxClose');
  var lightboxAvif = document.getElementById('lightboxAvif');
  var lightboxWebp = document.getElementById('lightboxWebp');
  var lastFocus = null;

  function openLightbox(thumb, alt) {
    if (!lightbox || !lightboxImg) return;
    lastFocus = document.activeElement;
    var avif = thumb.querySelector('source[type="image/avif"]');
    var webp = thumb.querySelector('source[type="image/webp"]');
    if (lightboxAvif) lightboxAvif.setAttribute('srcset', avif ? avif.getAttribute('srcset') || '' : '');
    if (lightboxWebp) lightboxWebp.setAttribute('srcset', webp ? webp.getAttribute('srcset') || '' : '');
    lightboxImg.src = thumb.getAttribute('data-full') || '';
    lightboxImg.alt = alt || '';
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    if (lightboxClose) lightboxClose.focus();
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.hidden = true;
    if (lightboxImg) lightboxImg.removeAttribute('src');
    if (lightboxAvif) lightboxAvif.removeAttribute('srcset');
    if (lightboxWebp) lightboxWebp.removeAttribute('srcset');
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function initLightbox() {
    Array.prototype.forEach.call(document.querySelectorAll('.gallery__item'), function (thumb) {
      thumb.addEventListener('click', function () {
        var img = thumb.querySelector('img');
        openLightbox(thumb, img ? img.alt : '');
      });
    });
  }

  if (lightbox) {
    lightbox.addEventListener('click', function (event) {
      if (event.target === lightbox) closeLightbox();
    });
  }
  if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
  window.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && lightbox && !lightbox.hidden) closeLightbox();
  });

  /* ---------- apparition des cartes ---------- */
  function initReveal() {
    var reveals = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window) || !reveals.length) {
      Array.prototype.forEach.call(reveals, function (el) { el.classList.add('is-in'); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -30px' });
    Array.prototype.forEach.call(reveals, function (el) { observer.observe(el); });
  }

  /* ---------- carte de la zone ---------- */
  var leafletLoading = false;
  var leafletCallbacks = [];

  /* la carte n'est chargée que sur les pages qui en ont besoin */
  function loadLeaflet(done) {
    if (window.L) { done(); return; }
    leafletCallbacks.push(done);
    if (leafletLoading) return;
    leafletLoading = true;

    function addScript() {
      var script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.onload = function () {
        leafletLoading = false;
        var callbacks = leafletCallbacks.slice();
        leafletCallbacks = [];
        callbacks.forEach(function (cb) { cb(); });
      };
      script.onerror = function () {
        leafletLoading = false;
        leafletCallbacks = [];
      };
      document.head.appendChild(script);
    }

    var css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    css.onload = addScript;
    css.onerror = addScript;
    document.head.appendChild(css);
  }

  function initMap() {
    var mapEl = document.getElementById('zone-map');
    if (!mapEl) return;
    if (currentMap) {
      if (currentMap.__cleanup) currentMap.__cleanup();
      currentMap.remove();
      currentMap = null;
    }
    if (mapResize) {
      window.removeEventListener('resize', mapResize);
      mapResize = null;
    }
    if (!window.L) {
      loadLeaflet(function () {
        if (document.getElementById('zone-map')) initMap();
      });
      return;
    }

    var small = window.matchMedia('(max-width: 860px)').matches;
    var map = L.map(mapEl, {
      zoomSnap: 0.5,
      zoomControl: true,
      scrollWheelZoom: true,
      dragging: true,
      touchZoom: true,
      doubleClickZoom: true,
      boxZoom: false,
      keyboard: true
    });

    /* fond de carte en couleur */
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 17,
      attribution: 'Fond de carte &copy; Esri'
    }).addTo(map);

    /* zone d'intervention : d'Orange au nord jusqu'à Cavaillon au sud */
    var zone = [
      [44.200, 4.750],
      [44.210, 4.920],
      [44.120, 5.160],
      [44.000, 5.200],
      [43.860, 5.120],
      [43.790, 5.000],
      [43.800, 4.860],
      [43.900, 4.740],
      [44.060, 4.720]
    ];

    L.polygon(zone, {
      color: '#7b4a35',
      weight: 1.8,
      opacity: 0.85,
      fillColor: '#7b4a35',
      fillOpacity: 0.08
    }).addTo(map);

    /* étiquettes : l'ordre ci-dessous sert de priorité en cas de gêne.
       Bédarrides passe toujours en premier, puis les grandes villes,
       puis les villes secondaires, qui n'apparaissent qu'à partir du zoom 10. */
    var labelEntries = [];
    var ZOOM_SECONDARY = 10;

    function addLabel(marker, name, direction, className, minZoom, offset) {
      var options = { permanent: true, direction: direction, className: className, opacity: 1 };
      if (offset) options.offset = offset;
      marker.bindTooltip('<span class="map-tip__text">' + name + '</span>', options);
      var tip = marker.getTooltip();
      if (!tip) return;
      labelEntries.push({
        tip: tip,
        el: tip.getElement ? tip.getElement() : null,
        name: name,
        preferred: direction,
        minZoom: minZoom,
        shown: false
      });
    }

    var baseMarker = L.circleMarker([44.0402, 4.8991], {
      radius: 7,
      color: '#fffdfa',
      weight: 3,
      fillColor: '#241c17',
      fillOpacity: 1
    }).addTo(map);
    addLabel(baseMarker, 'Bédarrides', 'bottom', 'map-tip map-tip--base', 0, [0, 6]);

    /* villes du Vaucluse, de la plus importante à la plus petite en cas de gêne */
    var towns = [
      ['Avignon', 43.9493, 4.8055, 'left', true],
      ['Orange', 44.1378, 4.8083, 'left', true],
      ['Carpentras', 44.0600, 5.0481, 'right', true],
      ["L'Isle-sur-la-Sorgue", 43.9196, 5.0514, 'right', true],
      ['Cavaillon', 43.8374, 5.0393, 'bottom', true],
      ['Sorgues', 44.0092, 4.8736, 'left', false],
      ['Monteux', 44.0356, 4.9967, 'top', false],
      ['Courthézon', 44.0874, 4.8859, 'top', false],
      ['Sarrians', 44.0862, 4.9727, 'top', false],
      ['Châteauneuf-du-Pape', 44.0560, 4.8326, 'left', false],
      ['Pernes-les-Fontaines', 43.9981, 5.0593, 'right', false],
      ['Morières-lès-Avignon', 43.9380, 4.9050, 'bottom', false],
      ['Le Thor', 43.9290, 4.9950, 'bottom', false],
      ['Fontaine-de-Vaucluse', 43.9230, 5.1280, 'top', false]
    ];

    towns.forEach(function (t) {
      var marker = L.circleMarker([t[1], t[2]], {
        radius: 3.5,
        color: '#7b4a35',
        weight: 1.5,
        fillColor: '#fffdfa',
        fillOpacity: 1
      }).addTo(map);
      addLabel(marker, t[0], t[3], 'map-tip', t[4] ? 0 : ZOOM_SECONDARY);
    });

    var zoom = small ? 9 : 9.5;
    var center = [43.995, 4.935];
    var edgePad = 4;
    var labelGap = 5;
    var delayStep = 45;
    var maxDelaySteps = 8;
    var labelFrame = 0;
    var holdUntil = 0;
    var glideUntil = 0;
    var glideTimer = 0;
    var glides = [];
    var GLIDE_MS = 220;

    /* directions essayées dans l'ordre : la préférée, puis les autres */
    function placements(preferred) {
      if (preferred === 'left' || preferred === 'right') {
        return [preferred, preferred === 'left' ? 'right' : 'left', 'bottom', 'top'];
      }
      if (preferred === 'top' || preferred === 'bottom') {
        return [preferred, preferred === 'top' ? 'bottom' : 'top', 'left', 'right'];
      }
      return [preferred];
    }

    /* change le côté de l'étiquette et la replace autour du point (Leaflet 1.9.4) */
    function placeLabel(entry, direction) {
      if (entry.dir === direction) return;
      entry.dir = direction;
      entry.tip.options.direction = direction;
      if (entry.tip._updatePosition) entry.tip._updatePosition();
    }

    function boxesClash(a, b, gap) {
      return a.left < b.right + gap && a.right > b.left - gap &&
        a.top < b.bottom + gap && a.bottom > b.top - gap;
    }

    /* n'affiche que les étiquettes qui tiennent dans la carte sans se chevaucher */
    function updateLabels() {
      labelFrame = 0;
      if (!document.body.contains(mapEl)) return;
      if (Date.now() < holdUntil) return;
      if (Date.now() < glideUntil) return;
      stopGlides();
      var box = mapEl.getBoundingClientRect();
      var currentZoom = map.getZoom();
      var originX = box.left + mapEl.clientLeft;
      var originY = box.top + mapEl.clientTop;
      var placed = [];
      var controls = [];
      var newEls = [];

      /* relâche les étiquettes figées pendant le dézoom et les remet à leur place finale */
      labelEntries.forEach(function (entry) {
        if (!entry.pinned) return;
        entry.pinned = false;
        var pinnedEl = entry.el || (entry.el = entry.tip.getElement());
        if (!pinnedEl) return;
        pinnedEl.classList.remove('is-pinned');
        pinnedEl.style.removeProperty('transform');
        if (!entry.shown) pinnedEl.classList.add('is-frozen');
        if (entry.tip._updatePosition) entry.tip._updatePosition();
      });

      /* les boutons de zoom et la mention du fond de carte comptent comme des obstacles */
      Array.prototype.forEach.call(
        mapEl.querySelectorAll('.leaflet-control-zoom, .leaflet-control-attribution'),
        function (control) { controls.push(control.getBoundingClientRect()); }
      );

      labelEntries.forEach(function (entry) {
        var el = entry.el || (entry.el = entry.tip.getElement());
        if (!el) return;

        var rect = null;
        if (currentZoom >= entry.minZoom) {
          var tries = placements(entry.preferred);
          for (var k = 0; k < tries.length; k++) {
            placeLabel(entry, tries[k]);
            var r = el.getBoundingClientRect();
            if (r.width <= 0 ||
                r.left < box.left + edgePad || r.right > box.right - edgePad ||
                r.top < box.top + edgePad || r.bottom > box.bottom - edgePad) {
              continue;
            }
            var clash = false;
            for (var i = 0; i < placed.length && !clash; i++) {
              if (boxesClash(r, placed[i], labelGap)) clash = true;
            }
            for (var j = 0; j < controls.length && !clash; j++) {
              if (boxesClash(r, controls[j], 2)) clash = true;
            }
            if (!clash) {
              rect = r;
              break;
            }
          }
        }
        if (rect) {
          entry.rel = {
            left: rect.left - box.left - mapEl.clientLeft,
            top: rect.top - box.top - mapEl.clientTop,
            width: rect.width,
            height: rect.height
          };
          if (el._leaflet_pos) entry.pos = { x: el._leaflet_pos.x, y: el._leaflet_pos.y };
          placed.push(rect);
        }

        if (rect && !entry.shown) {
          newEls.push({ el: el, entry: entry });
        } else if (!rect && entry.shown) {
          el.classList.remove('is-visible');
          el.classList.add('is-frozen');
          entry.shown = false;
        }
      });

      /* les étiquettes qui restent glissent de leur ancienne place vers la nouvelle,
         si leur trajet ne croise aucune autre étiquette ni aucun bouton */
      var movers = [];
      var statics = [];
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!reduce) {
        labelEntries.forEach(function (entry) {
          if (!entry.shown || !entry.rel || !entry.el) return;
          /* les nouvelles venues ne s'affichent qu'une fois le glissement fini */
          var to = {
            left: entry.rel.left + originX,
            top: entry.rel.top + originY,
            width: entry.rel.width,
            height: entry.rel.height
          };
          if (entry.fromRel && (entry.fromRel.left !== entry.rel.left || entry.fromRel.top !== entry.rel.top)) {
            movers.push({
              el: entry.el,
              from: {
                left: entry.fromRel.left + originX,
                top: entry.fromRel.top + originY,
                width: to.width,
                height: to.height
              },
              to: to
            });
          } else {
            statics.push(to);
          }
        });
        controls.forEach(function (control) {
          statics.push({ left: control.left, top: control.top, width: control.width, height: control.height });
        });
      }
      var gliding = false;
      if (movers.length && typeof movers[0].el.animate === 'function' && glidePathClear(movers, statics)) {
        movers.forEach(function (mover) {
          var pos = mover.el._leaflet_pos;
          if (!pos) return;
          var dx = mover.from.left - mover.to.left;
          var dy = mover.from.top - mover.to.top;
          if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
          var yStart = pos.y + dy;
          var ease = 'cubic-bezier(0.22, 0.8, 0.3, 1)';
          var anim = mover.el.animate(
            [
              { offset: 0, transform: 'translate3d(' + (pos.x + dx) + 'px, ' + yStart + 'px, 0)', easing: ease },
              { offset: 0.55, transform: 'translate3d(' + pos.x + 'px, ' + yStart + 'px, 0)', easing: ease },
              { offset: 1, transform: 'translate3d(' + pos.x + 'px, ' + pos.y + 'px, 0)' }
            ],
            { duration: GLIDE_MS }
          );
          gliding = true;
          glides.push(anim);
          anim.onfinish = function () {
            var idx = glides.indexOf(anim);
            if (idx >= 0) glides.splice(idx, 1);
          };
        });
      }
      if (gliding) glideUntil = Date.now() + GLIDE_MS + 20;

      var baseDelay = gliding ? GLIDE_MS + 20 : 0;
      newEls.forEach(function (item, idx) {
        item.el.style.setProperty('--tip-delay', baseDelay + Math.min(idx, maxDelaySteps) * delayStep + 'ms');
        item.el.classList.remove('is-frozen');
        item.el.classList.add('is-visible');
        item.entry.shown = true;
      });
      labelEntries.forEach(function (entry) { entry.fromRel = null; });
    }

    /* vérifie qu'aucune étiquette en mouvement ne croise une autre étiquette ou un bouton.
       Chaque étiquette glisse d'abord horizontalement (0 à 55 %), puis verticalement (55 à 100 %). */
    function glidePathClear(movers, statics) {
      var samples = 24;
      var fixedBoxes = statics.map(function (fixed) {
        return { left: fixed.left, top: fixed.top, right: fixed.left + fixed.width, bottom: fixed.top + fixed.height, moving: false };
      });
      for (var s = 0; s <= samples; s++) {
        var t = s / samples;
        var px = Math.min(1, t / 0.55);
        var py = Math.max(0, Math.min(1, (t - 0.55) / 0.45));
        var boxes = fixedBoxes.slice();
        movers.forEach(function (mover) {
          var left = mover.from.left + (mover.to.left - mover.from.left) * px;
          var top = mover.from.top + (mover.to.top - mover.from.top) * py;
          boxes.push({ left: left, top: top, right: left + mover.to.width, bottom: top + mover.to.height, moving: true });
        });
        for (var i = 0; i < boxes.length; i++) {
          for (var j = i + 1; j < boxes.length; j++) {
            if (!boxes[i].moving && !boxes[j].moving) continue;
            if (boxesClash(boxes[i], boxes[j], 2)) return false;
          }
        }
      }
      return true;
    }

    function stopGlides() {
      clearTimeout(glideTimer);
      glideTimer = 0;
      while (glides.length) {
        var anim = glides.pop();
        try { anim.cancel(); } catch (e) {}
      }
    }

    function scheduleLabels() {
      if (Date.now() < glideUntil) {
        clearTimeout(glideTimer);
        glideTimer = setTimeout(scheduleLabels, glideUntil - Date.now() + 10);
        return;
      }
      if (labelFrame) cancelAnimationFrame(labelFrame);
      labelFrame = requestAnimationFrame(updateLabels);
    }

    /* au dézoom, les étiquettes restent en place pendant que la carte bouge :
       seules celles qui vont disparaître s'effacent, les autres restent affichées */
    function freezeLabels(targetZoom) {
      stopGlides();
      glideUntil = 0;
      var anyPinned = false;
      labelEntries.forEach(function (entry) {
        if (!entry.shown) return;
        var el = entry.el || (entry.el = entry.tip.getElement());
        if (!el || !entry.pos) return;
        entry.fromRel = entry.rel ? { left: entry.rel.left, top: entry.rel.top } : null;
        el.classList.add('is-pinned');
        el.style.transform = 'translate3d(' + entry.pos.x + 'px, ' + entry.pos.y + 'px, 0)';
        entry.pinned = true;
        anyPinned = true;
        if (targetZoom < entry.minZoom) {
          el.classList.remove('is-visible');
          entry.shown = false;
        }
      });
      if (anyPinned) holdUntil = Date.now() + 400;
    }

    function refit() {
      if (!document.body.contains(mapEl)) return;
      stopGlides();
      glideUntil = 0;
      map.invalidateSize();
      map.setView(center, zoom, { animate: false });
      scheduleLabels();
    }
    map.setView(center, zoom);
    /* enregistré après l'ouverture des info-bulles pour figer les étiquettes après leur propre animation Leaflet */
    map.on('zoomanim', function (e) {
      if (e.zoom < map.getZoom()) freezeLabels(e.zoom);
    });
    map.on('zoomend', function () {
      holdUntil = 0;
      glideUntil = 0;
      updateLabels();
    });
    map.on('moveend resize', scheduleLabels);
    scheduleLabels();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleLabels);
    setTimeout(refit, 300);
    mapResize = refit;
    window.addEventListener('resize', mapResize);

    map.__cleanup = function () {
      stopGlides();
      holdUntil = 0;
      glideUntil = 0;
    };
    currentMap = map;
  }

  /* ---------- questions fréquentes : ouverture et fermeture animées ---------- */
  function initFaq() {
    var faq = document.querySelector('.faq');
    var items = document.querySelectorAll('.faq__item');
    if (!faq || !items.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    faq.classList.add('is-animated');

    Array.prototype.forEach.call(items, function (item) {
      var summary = item.querySelector('summary');
      var answer = item.querySelector('.faq__answer');
      if (!summary || !answer || typeof answer.animate !== 'function') return;

      var anim = null;
      var closing = false;

      /* arrête l'animation en cours et renvoie la hauteur visible */
      function stop() {
        if (!anim) return null;
        var height = answer.getBoundingClientRect().height;
        anim.cancel();
        anim = null;
        return height;
      }

      function run(from, to, duration, easing, done) {
        var current = answer.animate(
          [{ height: from + 'px' }, { height: to + 'px' }],
          { duration: duration, easing: easing, fill: 'forwards' }
        );
        anim = current;
        current.onfinish = function () {
          if (anim !== current) return;
          if (done) done();
          current.cancel();
          anim = null;
        };
      }

      function open(from) {
        closing = false;
        item.open = true;
        item.classList.add('is-open');
        var full = answer.scrollHeight;
        var start = Math.min(from == null ? 0 : from, full);
        if (full - start < 1) return;
        run(start, full, 300, 'cubic-bezier(0.25, 0.8, 0.3, 1)');
        var text = answer.firstElementChild;
        if (text && typeof text.animate === 'function') {
          text.animate(
            [{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }],
            { duration: 260, easing: 'ease-out' }
          );
        }
      }

      function close(from) {
        closing = true;
        item.classList.remove('is-open');
        var start = from == null ? answer.getBoundingClientRect().height : from;
        run(start, 0, 240, 'cubic-bezier(0.4, 0, 0.6, 1)', function () {
          item.open = false;
          closing = false;
        });
      }

      summary.addEventListener('click', function (event) {
        event.preventDefault();
        var height = stop();
        if (item.open && !closing) close(height);
        else open(height);
      });

      /* garde l'icône juste si le détail est ouvert autrement (recherche dans la page) */
      item.addEventListener('toggle', function () {
        item.classList.toggle('is-open', item.open);
      });
    });
  }

  /* ---------- initialisation d'une page ---------- */
  function initPage() {
    setYear();
    onScroll();
    initCompare();
    initLightbox();
    initReveal();
    initMap();
    initFaq();
  }

  /* ---------- navigation sans rechargement ---------- */
  function currentPath() {
    return location.pathname.split('/').pop() || 'index.html';
  }

  function scrollToTarget(hash) {
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!hash || hash === '#') {
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      return;
    }
    var el = document.querySelector(hash);
    if (!el) {
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      return;
    }
    var offset = header ? header.offsetHeight - 8 : 0;
    var top = el.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' });
  }

  function setActiveNav(url) {
    var file = url.split('#')[0].split('/').pop() || 'index.html';
    Array.prototype.forEach.call(document.querySelectorAll('.nav a'), function (a) {
      var href = (a.getAttribute('href') || '').split('#')[0];
      a.classList.toggle('is-active', href === file);
    });
  }

  function fetchPage(url) {
    var clean = url.split('#')[0];
    if (cache[clean]) return Promise.resolve(cache[clean]);
    return fetch(clean, { credentials: 'same-origin' }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.text().then(function (html) {
        cache[clean] = html;
        return html;
      });
    });
  }

  function swap(html, url) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    var newMain = doc.querySelector('main');
    if (!newMain || !main) {
      location.href = url;
      return;
    }

    document.title = doc.title;
    var desc = doc.querySelector('meta[name="description"]');
    if (desc) {
      var own = document.querySelector('meta[name="description"]');
      if (own) own.setAttribute('content', desc.getAttribute('content') || '');
    }

    main.innerHTML = newMain.innerHTML;
    setActiveNav(url);
    initPage();

    var hash = url.split('#')[1];
    scrollToTarget(hash ? '#' + hash : '');
  }

  function navigate(url, push) {
    if (busy) return;
    busy = true;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var go = function () {
      fetchPage(url)
        .then(function (html) {
          if (push !== false) history.pushState({ url: url }, '', url);
          swap(html, url);
          if (!reduce) {
            main.classList.remove('is-leaving');
            main.classList.add('is-entering');
            window.setTimeout(function () {
              main.classList.remove('is-entering');
            }, 380);
          }
          busy = false;
        })
        .catch(function () {
          location.href = url;
        });
    };

    if (reduce || !main) {
      go();
      return;
    }
    main.classList.add('is-leaving');
    window.setTimeout(go, 170);
  }

  document.addEventListener('click', function (event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    var a = event.target.closest ? event.target.closest('a') : null;
    if (!a) return;

    var href = a.getAttribute('href');
    if (!href || a.target === '_blank' || a.hasAttribute('download')) return;
    if (/^(mailto:|tel:|https?:)/.test(href) && a.host && a.host !== location.host) return;
    if (href.indexOf('http') === 0) return;

    if (href.charAt(0) === '#') {
      event.preventDefault();
      scrollToTarget(href);
      history.pushState(null, '', href);
      return;
    }

    if (!/\.html(#.*)?$/.test(href)) return;

    var target = href.split('#')[0];
    if (target === currentPath() && href.indexOf('#') === -1) {
      event.preventDefault();
      scrollToTarget('');
      return;
    }

    event.preventDefault();
    if (target === currentPath()) {
      scrollToTarget('#' + (href.split('#')[1] || 'top'));
      history.pushState(null, '', href);
      return;
    }
    navigate(href);
  });

  window.addEventListener('popstate', function () {
    navigate(location.pathname.split('/').pop() + location.hash, false);
  });

  /* précharge au survol, pour un changement instantané */
  document.addEventListener('mouseover', function (event) {
    var a = event.target.closest ? event.target.closest('a') : null;
    if (!a) return;
    var href = (a.getAttribute('href') || '').split('#')[0];
    if (!/\.html$/.test(href) || cache[href]) return;
    fetchPage(href).catch(function () {});
  });

  initPage();
})();
