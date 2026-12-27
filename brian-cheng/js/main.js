
(function () {
  'use strict';

  var SKY = {"medusa-cerberus": "var(--panel)", "apollo-zeus": "var(--panel)", "fleet": "var(--panel)", "gluestruder": "var(--panel)", "kowloon-walled-city": "var(--panel)", "early-work": "var(--panel)"};
  var SPARE_SKIES = ['#e9c46a', '#e0a48b', '#b3c58c', '#d9cdb8'];

  function picture(slug, img) {
    var g = GROUND[slug];
    return g && g[2] ? '<picture><source media="(max-width: 760px)" srcset="assets/table/view-' + g[2] + '-tall.webp">' + (img || '<img').replace(/ (src|srcset|sizes|width|height)="[^"]*"/g, '').replace('<img', '<img src="assets/table/view-' + g[2] + '.webp"') + '</picture>' : img;
  }
  var PLAY = {};

  var TONED = {};

  var ASSEMBLY = {};
  var images = {};

  function byId(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function editing() { return document.body.classList.contains('edit-mode'); }
  function plain(meta) { return (meta || '').split(/\s*·\s*/).join(', '); }
  function link(slug) { return 'project.html?slug=' + encodeURIComponent(slug); }

  var EDITION = (document.currentScript || {}).src || '';

  window.PortfolioApp = {
    data: null,

    loadData: function () {
      var self = this;
      var admin = window.location.search.indexOf('admin') !== -1;
      var shown = null;
      try {
        var saved = !admin && JSON.parse(sessionStorage.getItem('works'));
        if (saved && saved.edition === EDITION) {
          images = saved.images;
          self.data = saved.data;
          shown = JSON.stringify(saved);
          self.render();
        }
      } catch (e) {}
      var get = function (url) {
        return fetch(url).then(function (r) { if (!r.ok) throw new Error(url); return r.json(); });
      };
      return Promise.all([
        get('./data/projects.json?v=' + Date.now()),
        get('./data/images.json').catch(function () { return {}; })
      ]).then(function (res) {
        var fresh = JSON.stringify({ data: res[0], images: res[1], edition: EDITION });
        if (fresh !== shown) {
          images = res[1];
          self.data = res[0];
          self.render();
          try { sessionStorage.setItem('works', fresh); } catch (e) {}
        }
        return self.data;
      }).catch(function (err) {
        console.error(err);
        if (!self.data) self.showLoadError();
      });
    },

    showLoadError: function () {
      var box = byId('project-content') || byId('projects-grid') || byId('about-content');
      if (box) box.innerHTML = '<div class="notice"><h1>The projects did not load</h1><p>Check your connection, then <a href="">reload the page</a>.</p></div>';
    },

    revealPage: function () {},

    render: function () {
      if (!this.data) return;
      this.renderHomepage();
      this.renderProjectPage();
      this.renderAboutPage();
      if (byId('home-bar') && !byId('v-home').hidden) this.wireStory(byId('v-home'));
    },

    sky: function (slug) {
      if (SKY[slug]) return SKY[slug];
      var i = this.data.projects.findIndex(function (p) { return p.slug === slug; });
      return SPARE_SKIES[Math.max(i, 0) % SPARE_SKIES.length];
    },

    find: function (slug) {
      return this.data.projects.filter(function (p) { return p.slug === slug; })[0] || null;
    },

    shown: function () {
      return editing() ? this.data.projects : this.data.projects.filter(function (p) { return !p.hidden; });
    },

    source: function (src, sizes) {
      var m = TONED[src] || images[src] || PLAY[src];
      if (!m) return 'src="' + this.escapeHtml(src) + '"';
      var big = Math.min(m.w, 2000);
      var small = Math.min(m.w, 900);
      return 'src="' + m.b + '-s.webp" srcset="' + m.b + '-s.webp ' + small + 'w' +
        (big > small ? ', ' + m.b + '-l.webp ' + big + 'w' : '') + '" sizes="' + sizes + '" width="' + m.w + '" height="' + m.h + '"';
    },

    full: function (src) { return images[src] ? images[src].b + '-l.webp' : src; },

    ratio: function (img) {
      var a = img.aspectRatio;
      if (a && a !== 'original' && /^\d+\s*\/\s*\d+$/.test(a)) {
        var p = a.split('/');
        return p[0] / p[1];
      }
      var m = images[img.src];
      return m ? m.w / m.h : 4 / 3;
    },

    renderHomepage: function () {
      var grid = byId('projects-grid');
      if (!grid) return;
      var self = this;
      var site = this.data.site;
      var list = this.shown();
      byId('site-title').textContent = site.title;
      byId('site-subtitle').textContent = plain(site.subtitle);
      byId('site-tagline').textContent = site.tagline;
      if (editing()) byId('site-subtitle').textContent = site.subtitle;
      var years = list.map(function (p) { return +(/\b(20\d\d)\b/.exec(p.cardMeta) || [])[1]; }).filter(Boolean);
      byId('project-count').textContent = (years.length ? Math.min.apply(0, years) + '–' + Math.max.apply(0, years) : '');

      grid.innerHTML = '';
      list.forEach(function (p, i) {
        var last = i === list.length - 1 && i % 2 === 0;
        var sizes = '(max-width: 760px) 300px, ' + (last ? '92vw' : '46vw');
        var card = document.createElement('a');
        card.href = link(p.slug);
        card.className = 'project-card';
        card.setAttribute('data-slug', p.slug);
        card.innerHTML = '<div class="project-card__image">' +
          (p.thumbnail ? '<img ' + self.source(p.thumbnail, sizes) + ' alt=""' + (i > 1 ? ' loading="lazy"' : '') + self.buildFramingStyleAttr(p.thumbnailFraming) + '>' : '') +
          '</div><h3 class="project-card__title"></h3><p class="project-card__type"></p><p class="project-card__meta"></p>';
        card.querySelector('h3').textContent = p.title;
        card.querySelector('.project-card__type').textContent = p.type;
        card.querySelector('.project-card__meta').textContent = plain(p.cardMeta);
        grid.appendChild(card);
      });
      this.wireViews();
      if (byId('films')) {byId('films').innerHTML = site.watch.map(function (g) { return '<section class="watch__group chapter-part"><h3>' + self.escapeHtml(g[0]) + '</h3>' + self.filmsHtml(g[1]) + '</section>'; }).join('');byId('home-bar').innerHTML = '<p class="chapters__now" aria-hidden="true"></p>' + ['Projects'].concat(site.watch.map(function (g) { return g[0]; })).map(function (t, i) { return '<a href="#part-' + (i + 1) + '"><i></i><span>' + self.escapeHtml(t) + '</span></a>'; }).join('');this.wireStory(byId('v-home'));      }
      if (!editing()) Table.build(this);
    },

    wireViews: function () {
      var grid = byId('projects-grid');
      var buttons = document.querySelectorAll('.views [data-view]');
      function show(v) {
        grid.setAttribute('data-view', v);
        buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-view') === v)); });
      }
      buttons.forEach(function (b) {
        b.onclick = function () {
          var to = b.getAttribute('data-view');
          show(to);
          try { sessionStorage.setItem('view', b.getAttribute('data-view')); } catch (e) {}
        };
      });
      var v = 'images';
      try { v = sessionStorage.getItem('view') || v; } catch (e) {}
      show(editing() ? 'images' : v);
    },

    filmsHtml: function (keys) {
      var self = this, esc = this.escapeHtml.bind(this);
      return '<ul class="films">' + keys.map(function (k) {
        var f = self.data.films[k], m = images[f.img], up = m && m.h > m.w;
        return '<li class="film' + (up ? ' film--up' : '') + '"><a href="https://www.youtube.com/' + (up ? 'shorts/' : 'watch?v=') + f.id + '" target="_blank" rel="noopener"' + (up ? '' : ' data-film="' + f.id + '"') + '><span class="film__pic"><img ' + self.source(f.img, '(max-width: 760px) 90vw, 30vw') + ' alt="" loading="lazy"' + (f.pos ? ' style="object-position:50% ' + f.pos + '"' : '') + '><i></i></span><b>' + esc(f.title) + '</b><span>' + esc(f.line) + '</span></a></li>';
      }).join('') + '</ul>';
    },

    renderProjectPage: function () {
      var box = byId('project-content');
      if (!box) return;
      var self = this;
      var slug = window.previewSlug || new URLSearchParams(window.location.search).get('slug');
      var p = slug && this.find(slug);
      if (!p) {
        box.innerHTML = '<div class="container notice"><h1>No project here</h1><p>That link does not match a project. <a href="index.html#projects">See all projects</a></p></div>';
        return;
      }
      if (p.hidden && p.partOf && !editing()) {
        if (window.previewSlug) { window.previewSlug = p.partOf; return this.renderProjectPage(); }
        window.location.replace(link(p.partOf));
        return;
      }
      if (!window.previewSlug) document.title = p.title + ', Brian Cheng';
      var esc = this.escapeHtml.bind(this);
      this.gallery = p.images.filter(function (i) { return i.src; }).map(function (i) { return { src: i.src, caption: i.caption || '' }; });
      var lead = p.images.filter(function (i) { return i.src && i.src === p.thumbnail; })[0];
      var inSet = this.gallery.some(function (g) { return g.src === p.thumbnail; });
      if (p.thumbnail && !inSet) this.gallery.unshift({ src: p.thumbnail, caption: p.title });

      var all = this.shown(), here = all.indexOf(p);
      function arrow(by) {
        var to = all[(here + by + all.length) % all.length];
        return '<a class="arrow arrow--' + (by < 0 ? 'prev' : 'next') + '" href="' + link(to.slug) + '" aria-label="' + (by < 0 ? 'Previous' : 'Next') + ' project: ' + self.escapeAttr(to.title) + '"></a>';
      }
      var html = '<div><div class="project-page__field" style="--sky:' + this.sky(p.slug) + '"><div class="container"><a class="project-page__back" href="index.html#projects">All projects</a>' +
        '<header class="project-page__head"><h1 class="project-page__title">' + esc(p.title) + '</h1>' +
        '<p class="project-page__type">' + esc(p.type) + '</p></header>';
      if (p.thumbnail) html += '<div class="project-page__lead">' + this.zoomable(p.thumbnail, lead && lead.caption || p.title, '(max-width: 760px) 300px, 92vw', '', ' fetchpriority="high"').replace(/<img [^>]*>/, function (img) { return editing() ? img : picture(p.slug, img); }) + arrow(-1) + arrow(1) + '</div>' +
        '<div class="project-page__under">' + (lead && lead.caption && lead.caption !== p.title && !editing() ? '<p class="project-page__caption">' + esc(lead.caption) + '</p>' : '') +
        '<nav class="steps" aria-label="Projects">' + all.map(function (q) {
          return '<a href="' + link(q.slug) + '" aria-label="' + self.escapeAttr(q.title) + '"' + (q === p ? ' aria-current="page"' : '') + '><i></i></a>';
        }).join('') + '</nav></div>';
      html += '</div></div><div class="container">' + (editing() ? '' : this.chaptersHtml(p)) + '<div class="chapter-part intro-part">';
      var words = function (w) { return '<blockquote>' + (w.quote ? '<p class="is-quote">“' + esc(w.text) + '”</p>' : '<p>' + esc(w.text) + '</p>') + (w.by ? '<footer>' + esc(w.by) + '</footer>' : '') + '</blockquote>'; };
      if (p.opening && !editing()) html += '<div class="opening-words">' + words(p.opening) + '</div>';
      html += '<div class="project-page__header"><div class="project-page__text">';
      p.descriptions.forEach(function (d, i) {
        if (!editing() && p.closing && p.closing.replaces === i) return; // these words close the project instead
        html += '<p class="project-page__description">' + d + '</p>'; });
      html += '</div><div class="project-page__meta">';
      p.meta.forEach(function (m) {
        html += '<div class="project-page__meta-item"><span class="label">' + esc(m.label) + '</span><span>' + esc(m.value) + '</span></div>';
      });
      html += '</div></div>';

      if (p.results && p.results.length) html += '<ul class="about-facts results">' + p.results.map(function (f) { return '<li><b>' + esc(f.n) + '</b><span>' + esc(f.t) + '</span></li>'; }).join('') + '</ul>';
      html += '<div class="views" id="set"><span class="views__count">' + this.gallery.length + ' pictures</span><div class="views__set" role="group" aria-label="View">' +
        '<button type="button" aria-pressed="true" data-set="full">Story</button><button type="button" aria-pressed="false" data-set="overview">Overview</button></div></div>' +
        '<div class="sheets">' + this.gallery.map(function (g, i) {
          var m = images[g.src];
          return '<button type="button" data-zoom="' + i + '" style="--r:' + (m ? m.w / m.h : 1.33).toFixed(3) + '" aria-label="Enlarge: ' + self.escapeAttr(g.caption || 'drawing') + '"><img ' + self.source(g.src, '240px') + ' alt="" loading="lazy"></button>';
        }).join('') + '</div></div><div class="project-page__images' + (editing() ? '' : ' story') + '">';

      var skip = {};
      var swap = {};
      if (!editing()) {
        p.images.forEach(function (img, i) {
          if (img.type !== 'video' && !img.src) skip[i] = true;
          if (img.src && img.src === p.thumbnail) skip[i] = true;
          (p.compare || []).forEach(function (c) {
            if (img.src && img.src === c.before) swap[i] = self.compareHtml(c);
            if (img.src && img.src === c.after) skip[i] = true;
          });
          if (p.options && p.options.images.indexOf(img.src) === 0) swap[i] = self.optionsHtml(p.options);
          else if (p.options && p.options.images.indexOf(img.src) > 0) skip[i] = true;
          (p.assembly || []).forEach(function (a) {
            if (img.src && img.src === a.image && ASSEMBLY[a.as]) swap[i] = self.assemblyHtml(ASSEMBLY[a.as], img.caption || '');
          });
        });
      }
      var list = p.images.map(function (img, i) { return { img: img, i: i }; }).filter(function (o) { return !skip[o.i]; });
      if (!editing()) html += this.storyHtml(p, swap, list);
      else for (var n = 0; n < list.length; n++) {
        var a = list[n];
        var b = list[n + 1];
        if (swap[a.i]) { html += swap[a.i]; continue; }
        if (a.img.layout === 'half' && b && b.img.layout === 'half' && !swap[b.i]) {
          html += '<div class="project-page__image-row">' + this.buildImageHtml(a.img, true, a.i) + this.buildImageHtml(b.img, true, b.i) + '</div>';
          n++;
        } else {
          html += this.buildImageHtml(a.img, false, a.i);
        }
      }
      html += '</div>';

      var next = all[(here + 1) % all.length];
      html += '</div>';
      var end = !editing() && p.closing;
      if (end) {
        var piece = PIECES.filter(function (q) { return q[0] === end.piece; })[0];
        html += '<section class="closing-words" style="--sky:' + this.sky(p.slug) + '"><div class="container">' + words(end) +
          (piece ? '<div class="closing-words__piece"><img class="piece__shade" src="assets/table/' + piece[0] + '-shade.webp" alt="" loading="lazy"><img src="assets/table/' + piece[0] + '.webp" width="' + piece[2] + '" height="' + piece[3] + '" alt="" loading="lazy"></div>' : '') + '</div></section>';
      }
      html += '<a class="next" href="' + link(next.slug) + '" data-slug="' + next.slug + '" style="--sky:' + this.sky(next.slug) + '"><div class="container next__text"><p>Next project</p><h2>' + esc(next.title) + '</h2><p>' + esc(plain(next.cardMeta)) + '</p></div>' +
        '<div class="next__image">' + (GROUND[next.slug] ? picture(next.slug, '<img alt="" loading="lazy">') : next.thumbnail ? '<img ' + this.source(next.thumbnail, '100vw') + ' alt="" loading="lazy">' : '') + '</div>' + '</a></div>';
      box.innerHTML = html;
      this.wireProject(box);
    },

    chaptersHtml: function (p) {
      var self = this;
      if (!p.story || p.story.length < 2) return '';
      return '<nav class="chapters" aria-label="Chapters"><p class="chapters__now" aria-hidden="true"></p>' + [{ title: 'Summary' }].concat(p.story).map(function (c, i) {
        return '<a href="#chapter-' + i + '"><i></i><span>' + self.escapeHtml(c.title) + '</span></a>';
      }).join('') + '</nav>';
    },

    storyHtml: function (p, swap, list) {
      var self = this, esc = this.escapeHtml.bind(this), used = {};
      var key = function (img) { return img.src || (img.youtubeId ? 'video:' + img.youtubeId : ''); };
      var byKey = {};
      p.images.forEach(function (img, i) { if (key(img)) byKey[key(img)] = { img: img, i: i }; });
      function get(k) { used[k] = true; return byKey[k]; }
      function figure(o, sizes) {
        var real = images[o.img.src], r = real ? real.w / real.h : self.ratio(o.img); // always the picture's own shape
        var long = r >= 1.55; // a long drawing is wider than a phone, and slides sideways there
        return '<figure class="shot" style="--r:' + r.toFixed(4) + '">' + (long ? self.pan(self.zoomable(o.img.src, o.img.caption, sizes.replace('300px', '700px')), o.img.caption) : self.zoomable(o.img.src, o.img.caption, sizes)) + (o.img.caption ? '<figcaption class="project-page__caption">' + esc(o.img.caption) + (o.img.credit ? ' <span class="credit">© ' + esc(o.img.credit) + '</span>' : '') + '</figcaption>' : '') + '</figure>';
      }
      var phone = '(max-width: 760px) 300px, ';
      function block(b) {
        var kind = Object.keys(b)[0], items = b[kind];
        if (kind === 'films') return self.filmsHtml(items);
        if (kind === 'walk') {
          var steps = items.map(function (k) { return [].concat(k).map(get).filter(Boolean); }).filter(function (s) { return s.length; });
          return '<div class="walk"><div class="walk__stage">' + steps.map(function (s, i) {
            return '<div class="walk__scene' + (i ? '' : ' is-on') + (s.length > 1 ? ' walk__scene--pair' : '') + '">' + s.map(function (o) { return self.zoomable(o.img.src, o.img.caption, phone + (s.length > 1 ? '34vw' : '62vw')); }).join('') + '</div>';
          }).join('') + '</div><ol class="walk__steps">' + steps.map(function (s, i) {
            return '<li' + (i ? '' : ' class="is-on"') + '>' + s.map(function (o) { return o.img.caption ? '<p>' + esc(o.img.caption) + '</p>' + (o.img.credit ? '<span class="credit">© ' + esc(o.img.credit) + '</span>' : '') : ''; }).join('') + '</li>';
          }).join('') + '</ol></div>';
        }
        var found = items.map(get).filter(Boolean);
        if (!found.length) return '';
        if (kind === 'play') return found.map(function (o) { return swap[o.i] || self.buildImageHtml(o.img, false, o.i); }).join('');
        if (kind === 'row') return '<div class="shots">' + found.map(function (o) { return figure(o, phone + Math.round(92 / found.length) + 'vw'); }).join('') + '</div>';
        return '<div class="shots shots--' + kind + '">' + found.map(function (o) { return figure(o, phone + (kind === 'wide' ? '92vw' : '46vw')); }).join('') + '</div>';
      }
      var story = p.story || [];
      var html = story.map(function (c, i) {
        return '<section class="chapter" id="chapter-' + (i + 1) + '">' + (c.project ?
          '<header class="firm" style="--sky:' + esc('var(--panel)') + '"><h2>' + esc(c.title) + '</h2><div><h3>' + esc(c.project) + '</h3><p>' + esc(c.text) + '</p><dl>' + (c.facts || []).map(function (f) { return '<div><dt>' + esc(f.label) + '</dt><dd>' + esc(f.value) + '</dd></div>'; }).join('') + '</dl></div></header>' :
          '<header class="chapter__head"><h2>' + esc(c.title) + '</h2>' + (c.text ? '<p>' + esc(c.text) + '</p>' : '') + '</header>') + c.blocks.map(block).join('') + (c.links ? '<p class="about-page__contact chapter__links">' + c.links.map(function (l) { return '<a href="' + esc(l[0 + 1]) + '" target="_blank" rel="noopener">' + esc(l[0]) + '</a>'; }).join('') + '</p>' : '') + '</section>';
      }).join('');
      [p.compare, p.assembly].forEach(function (set) { (set || []).forEach(function (c) { [c.before, c.after, c.image].forEach(function (k) { if (k) used[k] = true; }); }); });
      if (p.options) p.options.images.forEach(function (k) { used[k] = true; });
      var rest = list.filter(function (o) { return key(o.img) && !used[key(o.img)]; });
      if (rest.length) {
        html += '<section class="chapter"><header class="chapter__head"><h2>' + (story.length ? 'More drawings' : 'Drawings') + '</h2></header>';
        for (var n = 0; n < rest.length; n += 2) html += rest[n].img.type === 'video' ? this.buildImageHtml(rest[n--].img, false, 0) : '<div class="shots">' + rest.slice(n, n + 2).map(function (o) { return figure(o, phone + '46vw'); }).join('') + '</div>';
        html += '</section>';
      }
      return html;
    },

    wireStory: function (box) {
      var bar = box.querySelector('.chapters');
      var tabs = bar ? bar.querySelectorAll('a') : [], now = bar && bar.querySelector('.chapters__now');
      var parts = box.querySelectorAll('.chapter, .chapter-part');
      var walks = [].map.call(box.querySelectorAll('.walk'), function (w) { return { scenes: w.querySelectorAll('.walk__scene'), steps: w.querySelectorAll('.walk__steps li'), on: 0 }; });
      tabs.forEach(function (a, i) {
        a.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          parts[i].scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
        });
      });
      function point(here) {
        tabs.forEach(function (a, i) { if (i === here) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
        if (now && tabs[here] && now.textContent !== tabs[here].textContent) now.textContent = tabs[here].textContent;
      }
      if (this.onStory) window.removeEventListener('scroll', this.onStory);
      var field = box.querySelector('.project-page__field');
      this.onStory = function () {
        if (field) document.body.classList.toggle('on-title', !editing() && !!field.offsetParent && !!field.querySelector('.project-page__lead') && window.scrollY < field.offsetHeight - 70);
        var h = window.innerHeight, line = field ? h * 0.4 : 200, here = 0;
        parts.forEach(function (c, i) {
          var r = c.getBoundingClientRect();
          if (r.top < line) here = i;
          if (tabs[i]) tabs[i].style.setProperty('--p', clamp((line - r.top) / Math.max(1, r.height), 0, 1).toFixed(3));
        });
        if (parts.length && !walks.length && !field && window.scrollY + h > document.documentElement.scrollHeight - 4) { here = parts.length - 1; tabs.forEach(function (a) { a.style.setProperty('--p', '1'); }); }
        point(here);
        walks.forEach(function (w) {
          var on = 0;
          w.steps.forEach(function (s, i) { if (s.getBoundingClientRect().top < h * (window.innerWidth <= 760 ? 0.82 : 0.62)) on = i; });
          if (on === w.on) return;
          w.on = on;
          [w.scenes, w.steps].forEach(function (set) { set.forEach(function (e, i) { e.classList.toggle('is-on', i === on); }); });
        });
      };
      window.addEventListener('scroll', this.onStory, { passive: true });
      this.onStory();
    },

    pan: function (inner, name, ends) {
      return '<div class="pan" tabindex="0" role="group" aria-label="' + this.escapeAttr(name || 'Long drawing') + '">' + inner + '</div><div class="pan__bar" aria-hidden="true">' + (ends ? '<span>' + this.escapeHtml(ends[0]) + '</span>' : '') + '<i></i>' + (ends ? '<span>' + this.escapeHtml(ends[1]) + '</span>' : '') + '</div>';
    },

    zoomable: function (src, caption, sizes, style, extra) {
      var n = this.gallery.findIndex(function (g) { return g.src === src; });
      return '<button type="button" class="zoom" data-zoom="' + n + '" aria-label="Enlarge: ' + this.escapeAttr(caption || 'drawing') + '"><img ' + this.source(src, sizes) + ' alt="' + this.escapeAttr(caption) + '"' + (style ? ' style="' + style + '"' : '') + (extra || ' loading="lazy"') + '></button>';
    },

    escapeAttr: function (s) { return this.escapeHtml(s).replace(/"/g, '&quot;'); },

    buildImageHtml: function (img, isHalf, index) {
      var cap = img.caption ? '<figcaption class="project-page__caption">' + this.escapeHtml(img.caption) + '</figcaption>' : '<figcaption class="project-page__caption project-page__caption--empty"></figcaption>';
      var open = '<figure class="project-page__figure';
      if (img.type === 'video') {
        var id = this.escapeAttr(img.youtubeId);
        return open + '" data-image-index="' + index + '"><div class="project-page__image video"><button type="button" data-video="' + id + '">' +
          '<img ' + this.source(img.thumb, '(max-width: 760px) 300px, 92vw') + ' alt="" loading="lazy" ><span>Watch the film</span></button></div>' + cap + '</figure>';
      }
      var r = this.ratio(img);
      var tall = !isHalf && r < 1.15;
      var fit = img.fit || (img.aspectRatio === 'original' ? 'contain' : 'cover');
      return open + (tall ? ' project-page__figure--tall' : '') + '" data-image-index="' + index + '" style="--r:' + r.toFixed(4) + '">' +
        '<div class="project-page__image" style="aspect-ratio:' + r.toFixed(4) + '">' +
        (img.src ? this.zoomable(img.src, img.caption, isHalf ? '(max-width: 760px) 300px, 48vw' : '(max-width: 760px) 300px, 92vw', 'object-fit:' + fit + ';object-position:' + this.escapeAttr(img.focal || '50% 50%')) : '<span>' + this.escapeHtml(img.caption) + '</span>') +
        '</div>' + cap + '</figure>';
    },

    compareHtml: function (c) {
      var show = c.show || [c.before, c.after], wide = c.ratio > 1.6, size = wide ? '700px' : '300px';
      var frame = '<div class="compare__frame" style="--x:' + (c.start || 50) + '%' + (c.ratio ? ';aspect-ratio:' + c.ratio.toFixed(4) + ';--r:' + c.ratio.toFixed(4) : '') + (c.at ? ';--at:' + c.at : '') + '"><img ' + this.source(show[1], '(max-width: 760px) ' + size + ', 92vw') + ' alt="' + this.escapeAttr(c.labels[1]) + '" loading="lazy">' +
        '<img class="compare__top" ' + this.source(show[0], '(max-width: 760px) ' + size + ', 92vw') + ' alt="' + this.escapeAttr(c.labels[0]) + '" loading="lazy">' +
        '<span class="compare__tag compare__tag--a">' + this.escapeHtml(c.labels[0]) + '</span><span class="compare__tag compare__tag--b">' + this.escapeHtml(c.labels[1]) + '</span>' +
        '<div class="compare__line"></div>' +
        '<input type="range" min="0" max="100" value="' + (c.start || 50) + '" step="0.5" aria-label="' + this.escapeAttr(c.labels[0] + ' or ' + c.labels[1]) + '"></div>';
      return '<figure class="compare project-page__figure--tall' + (c.ratio && c.ratio < 1.1 ? ' compare--upright' : wide ? ' compare--wide' : '') + '">' + (wide ? this.pan(frame, c.caption, c.labels) : frame) +
        '<figcaption class="project-page__caption">' + this.escapeHtml(c.caption) + '</figcaption></figure>';
    },

    optionsHtml: function (o) {
      var self = this;
      var show = o.show || o.images;
      return '<figure class="options' + (o.floors ? ' options--floors' : '') + '"' + (o.ratio ? ' style="--r:' + o.ratio.toFixed(4) + '"' : '') + '><div class="options__frame">' + show.map(function (s, i) {
        return '<img ' + self.source(s, '(max-width: 760px) 300px, 92vw') + ' alt="' + self.escapeAttr(o.labels[i]) + '"' + (i ? '' : ' class="is-on"') + '>';
      }).join('') + '</div><div class="options__side"><div class="options__list" role="group" aria-label="' + (o.floors ? 'Floors' : 'Design options') + '">' + o.labels.map(function (l, i) {
        return '<button type="button" aria-pressed="' + !i + '">' + self.escapeHtml(l) + '</button>';
      }).join('') + '</div><figcaption class="project-page__caption">' + this.escapeHtml(o.caption) + '</figcaption></div></figure>';
    },

    assemblyHtml: function (a, caption) {
      return '<figure class="assembly" style="--r:' + (a.w / a.h).toFixed(4) + '"><div class="assembly__stage" role="img" aria-label="' + this.escapeAttr(caption) + '">' + a.layers.map(function (l) {
        return '<img src="assets/play/' + l[0] + '.webp" width="' + a.w + '" height="' + a.h + '" alt="" loading="lazy" style="--drop:' + l[1] * 100 + '%">';
      }).join('') + '</div><div class="assembly__side"><button type="button">Put it together</button><figcaption class="project-page__caption">' + this.escapeHtml(caption) + '</figcaption></div></figure>';
    },

    wireProject: function (box) {
      this.wireStory(box);
      var gallery = this.gallery;
      var root = box.firstElementChild;
      var sets = box.querySelectorAll('[data-set]');
      sets.forEach(function (b) {
        b.addEventListener('click', function () {
          root.classList.toggle('is-overview', b.getAttribute('data-set') === 'overview');
          sets.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        });
      });
      box.querySelectorAll('[data-zoom]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (editing()) return;
          var n = +b.getAttribute('data-zoom');
          Viewer.open(gallery, n, b);
        });
      });
      box.querySelectorAll('[data-video]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (editing()) return;
          var f = document.createElement('iframe');
          f.src = 'https://www.youtube-nocookie.com/embed/' + b.getAttribute('data-video') + '?autoplay=1';
          f.title = 'Film';
          f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
          f.allowFullscreen = true;
          b.replaceWith(f);
          f.focus();
        });
      });
      box.querySelectorAll('.pan').forEach(function (w) {
        var bar = w.nextElementSibling, f = w.querySelector('.compare__frame'), line = f && f.querySelector('.compare__line'), hold = 0.5;
        function along() {
          var room = w.scrollWidth - w.clientWidth;
          if (room < 2) return;
          bar.style.setProperty('--w', (w.clientWidth / w.scrollWidth * 100).toFixed(1) + '%');
          bar.style.setProperty('--at', clamp(w.scrollLeft / room, 0, 1).toFixed(3));
          if (!f) return;
          var a = w.getBoundingClientRect(), b = f.getBoundingClientRect();
          f.style.setProperty('--x', (clamp((a.left + a.width * hold - b.left) / b.width, 0, 1) * 100).toFixed(2) + '%');
        }
        if (line) {
          line.addEventListener('pointerdown', function (e) { line.setPointerCapture(e.pointerId); e.preventDefault(); });
          line.addEventListener('pointermove', function (e) {
            if (!line.hasPointerCapture(e.pointerId)) return;
            var a = w.getBoundingClientRect();
            hold = clamp((e.clientX - a.left) / a.width, 0, 1);
            along();
          });
        }
        w.addEventListener('scroll', along, { passive: true });
        new ResizeObserver(along).observe(w);
      });
      box.querySelectorAll('.compare__frame').forEach(function (f) {
        f.querySelector('input').addEventListener('input', function (e) { f.style.setProperty('--x', e.target.value + '%'); });
      });
      var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var parts = [].map.call(box.querySelectorAll('.assembly'), function (f) {
        var part = { stage: f.querySelector('.assembly__stage'), btn: f.querySelector('button'), open: calm ? 1 : 0, held: calm };
        part.set = function (v) {
          part.open = v;
          part.stage.style.setProperty('--shut', (1 - v).toFixed(4));
          part.btn.textContent = v > 0.5 ? 'Put it together' : 'Take it apart';
        };
        part.btn.addEventListener('click', function () {
          part.held = true;
          part.stage.classList.add('is-held');
          part.set(part.open > 0.5 ? 0 : 1);
        });
        part.set(part.open);
        return part;
      });
      if (this.onAssembly) window.removeEventListener('scroll', this.onAssembly);
      this.onAssembly = function () {
        parts.forEach(function (part) {
          if (part.held) return;
          var r = part.stage.getBoundingClientRect();
          var h = window.innerHeight;
          var v = clamp((h * 0.78 - (r.top + r.height / 2)) / (h * 0.3) + 0.35, 0, 1);
          v = v * v * (3 - 2 * v);
          if (v !== part.open) part.set(v);
        });
      };
      if (parts.length) {
        window.addEventListener('scroll', this.onAssembly, { passive: true });
        this.onAssembly();
      }
      box.querySelectorAll('.options').forEach(function (o) {
        var pics = o.querySelectorAll('.options__frame img');
        var btns = o.querySelectorAll('button');
        btns.forEach(function (b, i) {
          b.addEventListener('click', function () {
            pics.forEach(function (x, j) { x.classList.toggle('is-on', i === j); });
            btns.forEach(function (x, j) { x.setAttribute('aria-pressed', String(i === j)); });
          });
        });
      });
    },

    aboutHtml: function (about) {
      var esc = this.escapeHtml.bind(this), self = this;
      var secs = about.sections || [];
      var named = function (w) { return secs.filter(function (s) { return s.title.toLowerCase().indexOf(w) === 0; })[0]; };
      var work = named('work'), study = named('education'), prizes = named('certif'), skills = secs.filter(function (s) { return s.type === 'skills'; })[0];
      var rest = secs.filter(function (s) { return [work, study, prizes, skills].indexOf(s) < 0; });
      var tidy = function (t) { return esc(t).replace(/ — /g, ', '); };
      var bio = this.splitBioParagraphs(about.bio);
      function row(o) {
        var m = /^([\s\S]{40,}?[.;])\s+([\s\S]{150,})$/.exec(o.desc || '');
        return '<li class="job"><span class="job__date">' + esc(o.date) + '</span><div><h3>' + tidy(o.role) + '</h3>' + (o.org ? '<p>' + esc(o.org) + '</p>' : '') + '</div><div class="job__desc">' +
          (m ? '<p>' + esc(m[1].replace(/;$/, '.')) + '</p><details><summary>More</summary><p>' + esc(m[2]) + '</p></details>' : o.desc ? '<p>' + (/^<a /.test(o.desc) ? o.desc.replace('<a ', '<a class="textlink" target="_blank" rel="noopener" ') : esc(o.desc)) + '</p>' : '') + '</div></li>';
      }
      function list(s) { return s ? '<section class="about-list chapter-part"><h2>' + esc(s.title) + '</h2><ol>' + s.items.map(row).join('') + '</ol></section>' : ''; }
      var facts = about.facts || [];
      var phone = '';
      return '<header class="about-hero"><div class="container"><h1>' + esc(about.name) + '</h1><p>' + esc(about.title) + '</p></div>' +
        '<picture><source media="(max-width: 760px)" srcset="assets/play/sketches-phone.webp" width="1300" height="440"><img class="about-hero__sketches" src="assets/play/sketches.webp" width="3200" height="520" alt="Pen sketches by Brian Cheng for his glue print head and a wind turbine"></picture></header>' +
        '<div class="container about-story"><nav class="chapters" aria-label="Sections"><p class="chapters__now" aria-hidden="true"></p>' + ['Profile'].concat([work, study, skills].concat(rest).filter(Boolean).map(function (s) { return s.title; })).map(function (t, i) { return '<a href="#about-' + (i + 1) + '"><i></i><span>' + esc(t.replace(/ Experience$/, '').replace(/ and Awards$/, '')) + '</span></a>'; }).join('') + '</nav>' +
        '<div class="chapter-part"><div class="about-words"><p>' + esc(bio[0] || '') + '</p><div>' + (about.photo ? '<img class="about-face" src="' + esc(about.photo) + '" width="480" height="560" alt="Brian Cheng">' : '') + bio.slice(1).map(function (b) { return '<p>' + esc(b) + '</p>'; }).join('') +
        '<p class="about-page__contact"><a href="mailto:' + esc(about.email) + '">' + esc(about.email) + '</a>' + phone + (about.linkedin ? '<a href="https://' + esc(about.linkedin.replace(/^https?:\/\//, '')) + '" target="_blank" rel="noopener">LinkedIn</a>' : '') + '</p></div></div>' +
        '<ul class="about-facts">' + facts.map(function (f) { return '<li><span>' + esc(f.date) + '</span><b>' + tidy(f.role) + '</b><span>' + esc(f.org) + '</span></li>'; }).join('') + '</ul></div>' +
        list(work) + list(study) +
        (skills ? '<section class="about-list about-skills chapter-part"><h2>' + esc(skills.title) + '</h2><dl>' + skills.groups.map(function (g) { return '<div><dt>' + esc(g.heading) + '</dt><dd>' + g.items.map(esc).join(', ') + '</dd></div>'; }).join('') + '</dl></section>' : '') +
        rest.map(list).join('') + '</div>';
    },

    renderAboutPage: function () {
      var container = document.getElementById('about-content');
      if (!container || !this.data.about) return;

      var about = this.data.about;
      var html = '';
      if (!editing()) {
        container.innerHTML = this.aboutHtml(about);
        this.wireStory(container);
        if (!this.onAbout) {
          this.onAbout = function () { document.body.classList.toggle('is-scrolled', window.scrollY > 40); };
          window.addEventListener('scroll', this.onAbout, { passive: true });
          this.onAbout();
        }
        return;
      }

      html += '<div class="container"><div class="about-page__intro">';
      html += '<div class="about-page__photo" id="about-photo">';
      if (about.photo) {
        html += '<img ' + this.source(about.photo, '(max-width: 760px) 300px, 48vw') + ' alt="Pen drawings by ' + this.escapeAttr(about.name) + '"' + this.buildFramingStyleAttr(about.photoFraming) + '>';
      }
      html += '</div>';
      html += '<div class="about-page__bio">';
      html += '<h1 id="about-name">' + this.escapeHtml(about.name) + '</h1>';
      html += '<span class="label" id="about-title">' + this.escapeHtml(about.title) + '</span>';
      html += '<div id="about-bio" class="about-page__bio-text">' + this.formatBioHtml(about.bio) + '</div>';
      html += '<div class="about-page__contact">';
      html += '<a href="mailto:' + this.escapeHtml(about.email) + '" id="about-email">' + this.escapeHtml(about.email) + '</a>';
      html += '<a href="tel:' + this.escapeHtml(about.phone.replace(/\s/g, '').replace(/^0/, '+44')) + '" id="about-phone">' + this.escapeHtml(about.phone) + '</a>';
      if (about.linkedin) {
        var linkedinUrl = about.linkedin.replace(/^https?:\/\//, '');
        html += '<a href="https://' + this.escapeHtml(linkedinUrl) + '" id="about-linkedin" target="_blank" rel="noopener">' + this.escapeHtml(about.linkedin) + '</a>';
      }
      html += '</div></div></div>';

      var self = this;
      (about.sections || []).forEach(function (section, sIdx) {
        html += '<section class="about-section" data-section-index="' + sIdx + '">';
        html += '<h2 class="about-section__title" data-section-title="' + sIdx + '">' + self.escapeHtml(section.title) + '</h2>';

        html += '<div class="about-section__items">';
        if (section.type === 'experience') {
          (section.items || []).forEach(function (item, iIdx) {
            html += '<div class="experience-item" data-section-index="' + sIdx + '" data-item-index="' + iIdx + '">';
            html += '<span class="experience-item__date" data-field="date">' + self.escapeHtml(item.date) + '</span>';
            html += '<div>';
            html += '<p class="experience-item__role" data-field="role">' + self.escapeHtml(item.role) + '</p>';
            if (item.org || editing()) html += '<p class="experience-item__org" data-field="org">' + self.escapeHtml(item.org) + '</p>';
            if (item.desc || editing()) html += '<p class="experience-item__desc" data-field="desc">' + self.escapeHtml(item.desc) + '</p>';
            html += '</div></div>';
          });
        } else if (section.type === 'skills') {
          html += '<div class="skills-grid">';
          (section.groups || []).forEach(function (group, gIdx) {
            html += '<div class="skills-group" data-section-index="' + sIdx + '" data-group-index="' + gIdx + '">';
            html += '<h4 data-field="heading">' + self.escapeHtml(group.heading) + '</h4>';
            html += '<ul>';
            (group.items || []).forEach(function (skill, skIdx) {
              html += '<li data-skill-index="' + skIdx + '">';
              html += '<span data-field="skill">' + self.escapeHtml(skill) + '</span>';
              html += '</li>';
            });
            html += '</ul></div>';
          });
          html += '</div>';
        }

        html += '</div></section>';
      });
      html += '</div>';

      container.innerHTML = html;
    },

    buildFramingStyleAttr: function (framing) {
      if (!framing || (!framing.fit && !framing.focal)) return '';
      var fit = framing.fit || 'cover';
      var focal = framing.focal || '50% 50%';
      return ' style="object-fit:' + fit + ';object-position:' + focal + ';"';
    },

    applyFramingStyle: function (imgEl, framing) {
      if (!framing) return;
      if (framing.fit) imgEl.style.objectFit = framing.fit;
      if (framing.focal) imgEl.style.objectPosition = framing.focal;
    },

    escapeHtml: function (str) {
      if (!str) return '';
      var div = document.createElement('div');
      div.textContent = str;
      return div.innerHTML;
    },

    splitBioParagraphs: function (bio) {
      if (!bio) return [];
      var parts = bio.split(/\n\n+/).map(function (p) { return p.trim(); }).filter(Boolean);
      if (parts.length <= 1 && bio.indexOf('\n') !== -1) {
        parts = bio.split(/\n/).map(function (p) { return p.trim(); }).filter(Boolean);
      }
      return parts;
    },

    formatBioHtml: function (bio) {
      var parts = this.splitBioParagraphs(bio);
      if (!parts.length) return '<p></p>';
      var self = this;
      return parts.map(function (part) {
        return '<p>' + self.escapeHtml(part) + '</p>';
      }).join('');
    },

    readBioFromElement: function (el) {
      if (!el) return '';
      var parts = [];
      var i;
      for (i = 0; i < el.childNodes.length; i++) {
        var node = el.childNodes[i];
        if (node.nodeType === 1 && (node.nodeName === 'P' || node.nodeName === 'DIV')) {
          var text = node.textContent.trim();
          if (text) parts.push(text);
        } else if (node.nodeType === 3) {
          text = node.textContent.trim();
          if (text) parts.push(text);
        }
      }
      if (parts.length) return parts.join('\n\n');
      var inner = el.innerText.trim();
      if (!inner) return '';
      return inner.split(/\n\n+/).map(function (s) { return s.trim(); }).filter(Boolean).join('\n\n');
    }
  };

  (function cleanReloadParams() {
    var url = new URL(window.location.href);
    if (!url.searchParams.has('_v') && !url.searchParams.has('_reload')) return;
    url.searchParams.delete('_v');
    url.searchParams.delete('_reload');
    window.history.replaceState({}, '', url.pathname + url.search + url.hash);
  })();

  var Viewer = (function () {
    var dlg, pane, pic, text, zoomBtn, list, at, from;
    var s = 1, x = 0, y = 0, pts = {}, start = null, moved = false, best = null;

    function apply() {
      pic.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')';
      pane.classList.toggle('is-zoomed', s > 1);
      zoomBtn.textContent = s > 1 ? 'Fit' : 'Zoom in';
    }
    function bound() {
      x = clamp(x, pane.clientWidth * (1 - s), 0);
      y = clamp(y, pane.clientHeight * (1 - s), 0);
    }
    function zoom(to, cx, cy) {
      to = clamp(to, 1, Math.max(6, pic.naturalWidth / pane.clientWidth || 0)); // always as far as the file's own pixels
      x = cx - (cx - x) * to / s;
      y = cy - (cy - y) * to / s;
      s = to;
      bound();
      apply();
    }
    function show(n) {
      at = (n + list.length) % list.length;
      s = 1; x = 0; y = 0;
      pic.src = window.PortfolioApp.full(list[at].src);
      sharpen(list[at].src);
      pic.alt = list[at].caption;
      text.textContent = list[at].caption;
      dlg.querySelector('.viewer__count').textContent = (at + 1) + ' of ' + list.length;
      apply();
    }
    function drop() {
      if (best) { best.onload = best.onerror = null; best.src = ''; best = null; }
      dlg.classList.remove('is-fetching');
    }
    function sharpen(src) {
      drop();
      return; // the web copy is the best copy here
      var i = best = new Image();
      dlg.classList.add('is-fetching');
      i.onerror = drop;
      i.onload = function () {
        (i.decode ? i.decode() : Promise.resolve()).catch(function () {}).then(function () {
          if (best !== i) return;
          pic.src = i.src;
          best = null;
          dlg.classList.remove('is-fetching');
        });
      };
      i.src = src;
    }
    function local(e) {
      var r = pane.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    }
    function make() {
      dlg = document.createElement('dialog');
      dlg.className = 'viewer';
      dlg.tabIndex = -1;
      dlg.autofocus = true;
      dlg.setAttribute('aria-label', 'Drawing viewer');
      dlg.innerHTML = '<div class="viewer__pane"><img alt="" draggable="false"></div><div class="viewer__bar"><span class="viewer__count"></span><p class="viewer__caption" aria-live="polite" tabindex="-1"></p><button type="button" data-v="zoom">Zoom in</button><button type="button" data-v="prev">Previous</button><button type="button" data-v="next">Next</button><button type="button" data-v="close">Close</button></div>';
      document.body.appendChild(dlg);
      pane = dlg.querySelector('.viewer__pane');
      pic = dlg.querySelector('img');
      text = dlg.querySelector('p');
      zoomBtn = dlg.querySelector('[data-v=zoom]');
      dlg.addEventListener('click', function (e) {
        var v = e.target.getAttribute('data-v');
        if (v === 'close') dlg.close();
        if (v === 'prev') show(at - 1);
        if (v === 'next') show(at + 1);
        if (v === 'zoom') zoom(s > 1 ? 1 : 2.5, pane.clientWidth / 2, pane.clientHeight / 2);
      });
      dlg.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); show(at + 1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); show(at - 1); }
        if (e.key === '+' || e.key === '=') zoom(s * 1.4, pane.clientWidth / 2, pane.clientHeight / 2);
        if (e.key === '-') zoom(s / 1.4, pane.clientWidth / 2, pane.clientHeight / 2);
      });
      dlg.addEventListener('close', function () {
        document.documentElement.style.overflow = '';
        drop();
        pic.removeAttribute('src');
        pts = {};
        if (from) from.focus({ preventScroll: true });
      });
      pane.addEventListener('wheel', function (e) {
        e.preventDefault();
        var p = local(e);
        zoom(s * Math.exp(-e.deltaY * 0.002), p[0], p[1]);
      }, { passive: false });
      pane.addEventListener('pointerdown', function (e) {
        pane.setPointerCapture(e.pointerId);
        pts[e.pointerId] = local(e);
        moved = Object.keys(pts).length > 1;
        start = local(e);
      });
      pane.addEventListener('pointermove', function (e) {
        if (!pts[e.pointerId]) return;
        var now = local(e), old = pts[e.pointerId], ids = Object.keys(pts);
        if (ids.length === 2) {
          var o = pts[ids[0] == e.pointerId ? ids[1] : ids[0]];
          var d0 = Math.hypot(old[0] - o[0], old[1] - o[1]) || 1;
          zoom(s * Math.hypot(now[0] - o[0], now[1] - o[1]) / d0, (now[0] + o[0]) / 2, (now[1] + o[1]) / 2);
        } else if (s > 1) {
          x += now[0] - old[0];
          y += now[1] - old[1];
          bound();
          apply();
        }
        if (Math.hypot(now[0] - start[0], now[1] - start[1]) > 8) moved = true;
        pts[e.pointerId] = now;
      });
      pane.addEventListener('pointerup', function (e) {
        var p = local(e), one = Object.keys(pts).length === 1;
        delete pts[e.pointerId];
        if (!one || !start) return;
        if (!moved) zoom(s > 1 ? 1 : 2.5, p[0], p[1]);
        else if (s === 1 && Math.abs(p[0] - start[0]) > 60) show(at + (p[0] < start[0] ? 1 : -1));
      });
      pane.addEventListener('pointercancel', function (e) { delete pts[e.pointerId]; });
    }
    return {
      open: function (items, n, opener) {
        if (!dlg) make();
        list = items;
        from = opener;
        show(n);
        document.documentElement.style.overflow = 'hidden';
        dlg.showModal();
      }
    };
  })();

  function slugIn(url) { return url ? new URL(url).searchParams.get('slug') : null; }
  function mark(slug) {
    var el = document.querySelector('.project-card[data-slug="' + slug + '"] .project-card__image');
    if (el) el.style.viewTransitionName = 'lead';
    return el;
  }
  function ignoreAbort(t) {
    [t.ready, t.finished, t.updateCallbackDone].forEach(function (p) { if (p) p.catch(function () {}); });
  }
  window.addEventListener('pageswap', function (e) {
    if (!e.viewTransition) return;
    ignoreAbort(e.viewTransition);
    if (!e.activation) return;
    var to = slugIn(e.activation.entry.url), lead = document.querySelector('.project-page__lead');
    if (to) mark(to);
    else if (lead) lead.style.viewTransitionName = 'lead';
  });
  window.addEventListener('pagereveal', function (e) {
    if (e.viewTransition) ignoreAbort(e.viewTransition);
    if (!e.viewTransition || !window.navigation || !navigation.activation || !navigation.activation.from) return;
    var lead = document.querySelector('.project-page__lead');
    var el = lead || mark(slugIn(navigation.activation.from.url));
    if (lead) lead.style.viewTransitionName = 'lead';
    e.viewTransition.ready.catch(function () {});
    e.viewTransition.finished.then(function () { if (el) el.style.viewTransitionName = ''; }).catch(function () {});
  });

  var GROUND = {"medusa-cerberus": ["var(--paper)", 0, "medusa"], "apollo-zeus": ["var(--paper)", 0, "robots"], "fleet": ["var(--paper)", 0, "fleet"], "gluestruder": ["var(--paper)", 0, "glue"], "kowloon-walled-city": ["var(--paper)", 0, "kowloon"], "early-work": ["var(--paper)", 0, "early"], "_cover": ["var(--paper)", 0, "cover"]};
  var PIECES = [];
  var Table = (function () {
    var root = byId('table');
    if (!root) return { build: function () {} };
    var stage = byId('table-stage'), title = byId('opening-title'), place = byId('opening-place'), pause = byId('opening-pause'), bars = byId('opening-steps');
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var ALL = -1, HOLD = 8000, COVER = 5000;
    var app, shows = [], pieces = [], unders = {}, at = ALL, timer = 0, paused = still, visible = true, started = false, hover = null;

    function tall() { return stage.clientWidth < stage.clientHeight; }
    function under(slug) {
      var g = GROUND[slug];
      if (!g || !g[1]) return null;
      if (!unders[slug]) {
        var i = unders[slug] = document.createElement('img');
        i.alt = '';
        i.src = 'assets/table/under-' + g[1] + '.webp';
        byId('table-under').appendChild(i);
      }
      return unders[slug];
    }
    var views = {}, seen = null;
    function view(slug) {
      var g = GROUND[slug];
      if (!g || !g[2]) return null;
      if (!views[slug]) {
        var i = views[slug] = document.createElement('img');
        i.alt = '';
        i.src = 'assets/table/view-' + g[2] + (tall() ? '-tall' : '') + '.webp';
        if (g[3] && !tall()) i.style.objectPosition = g[3];
        byId('table-view').appendChild(i);
      }
      return views[slug];
    }
    var open = document.createElement('a');
    open.className = 'table__open';
    open.tabIndex = -1;
    open.draggable = false;
    open.setAttribute('aria-hidden', 'true');
    function scene(slug) {
      var cover = !slug;
      slug = slug || '_cover';
      var v = view(slug);
      open.hidden = cover || !v;
      if (!cover) open.href = link(slug);
      seen = slug;
      function turn() {
        if (seen !== slug) return;
        Object.keys(views).forEach(function (k) { views[k].classList.toggle('is-on', views[k] === v); });
        document.body.classList.toggle('on-view', !!v && !cover);
      }
      if (!v || v.complete) turn(); else v.onload = turn;
    }
    function ground(slug) {
      document.body.style.setProperty('--ground', GROUND[slug] ? GROUND[slug][0] : app.sky(slug));
      var u = under(slug);
      Object.keys(unders).forEach(function (k) { unders[k].classList.toggle('is-on', unders[k] === u); });
    }
    function say(slug, q) {
      var p = slug && app.find(slug);
      title.textContent = 'Brian Cheng';
      title.href = 'about.html';
      place.innerHTML = p ? '<a href="' + link(slug) + '">' + app.escapeHtml(p.title) + '</a>' + app.escapeHtml(p.type) : '<b>Mechatronics Engineer</b>Taking teams from Zero to Production on large-format robotic 3D printers<br>Controls · Automation';
    }
    function load(piece) {
      if (piece.loaded) return;
      piece.loaded = true;
      var pic = piece.el.querySelector('.piece__pic');
      piece.el.classList.add('is-loading'); // stays clear until it can be shown whole
      pic.addEventListener('load', function () { piece.el.classList.remove('is-loading'); });
      piece.el.querySelectorAll('img').forEach(function (i) { i.src = i.getAttribute('data-src'); });
    }
    function lay() {
      var w = stage.clientWidth, h = stage.clientHeight, up = tall(), unit = (up ? Math.min(w, h * 0.62) : Math.min(w, h * 1.85)) / 100;
      var slug = at === ALL ? null : shows[at].slug;
      pieces.forEach(function (q) {
        var d = q.d, home = up ? d[6] : d[4], own = up ? d[7] : d[5];
        var spot = slug === null ? home : d[1] === slug ? own : 0;
        var from = own || home || [50, 60, 20], x, y, size = (spot || from)[2] * unit;
        if (spot) {
          x = spot[0] / 100 * w; y = spot[1] / 100 * h;
          x = w / 2 + (x - w / 2) * Math.min(1, unit * (up ? 130 : 112) / w);
          if (d[9] === 'right') x = w - size / 2 + 2; // an arm that reaches in from the edge
          load(q);
        } else { // off the nearest edge of the table
          var side = from[0] < 40 ? -1 : from[0] > 60 ? 1 : 0;
          x = side ? w / 2 + side * (w / 2 + size) : w / 2;
          y = side ? from[1] / 100 * h : h + 130 + size * d[3] / d[2] / 2;
        }
        q.size = size;
        q.el.style.width = (own || home || from)[2] * unit + 'px';
        var k = size / ((own || home || from)[2] * unit);
        q.at = [x, y, k];
        q.out = !spot;
        q.el.style.zIndex = Math.round((spot || from)[1]);
        q.el.setAttribute('tabindex', spot ? '0' : '-1');
        q.el.classList.toggle('is-out', !spot);
        put(q);
      });
    }
    var big = root.querySelector('.table__name');
    function tuck() {
      if (!big) return;
      var words = big.children, to = document.querySelector('.nav__logo');
      if (!to || !words.length) return;
      var was = big.style.transition;
      big.style.transition = 'none';
      big.classList.add('is-measured');
      var a = words[0].getBoundingClientRect(), o = big.getBoundingClientRect(), r = root.getBoundingClientRect(), l = to.getBoundingClientRect();
      var range = document.createRange(); range.selectNodeContents(words[0]); a = range.getBoundingClientRect();
      var k = parseFloat(getComputedStyle(to).fontSize) / parseFloat(getComputedStyle(big).fontSize);
      big.style.setProperty('--fx', (l.left - o.left - (a.left - o.left) * k).toFixed(1) + 'px');
      big.style.setProperty('--fy', (l.top + l.height / 2 - document.querySelector('.nav').getBoundingClientRect().top - (o.top - r.top) - (a.top + a.height / 2 - o.top) * k).toFixed(1) + 'px');
      big.style.setProperty('--fk', k.toFixed(4));
      big.classList.remove('is-measured');
      void big.offsetWidth;
      big.style.transition = was;
    }
    function put(q) { q.el.style.transform = 'translate(-50%, -50%) translate(' + (q.at[0] + q.dx).toFixed(1) + 'px, ' + (q.at[1] + q.dy).toFixed(1) + 'px) scale(' + q.at[2].toFixed(4) + ')'; }

    function mark(running) {
      Array.prototype.forEach.call(bars.children, function (b, k) {
        b.classList.remove('is-running');
        b.setAttribute('aria-current', String(k === at + 1)); // the first bar is the cover
        if (k === at + 1 && running) { void b.offsetWidth; b.classList.add('is-running'); }
      });
    }
    function show(n) {
      at = n;
      hover = null;
      stage.classList.remove('is-looking');
      pieces.forEach(function (q) { q.dx = q.dy = 0; });
      var slug = n === ALL ? null : shows[n].slug;
      ground(slug || shows[0].slug);
      scene(slug);
      say(slug);
      lay();
      wait();
    }
    function wait() {
      clearTimeout(timer);
      var running = !(paused || !visible || document.hidden || (hover && at !== ALL));
      mark(running);
      if (!running) return;
      timer = setTimeout(function () { step(1); }, at === ALL ? COVER : HOLD);
      var next = shows[(at + 1) % shows.length].slug;
      setTimeout(function () { view(next); pieces.forEach(function (q) { if (q.d[1] === next && (tall() ? q.d[7] : q.d[5])) load(q); }); }, 1500);
    }
    function step(by) {
      if (!started) return;
      var n = shows.length + 1;
      show((at + 1 + by + n) % n - 1);
    }
    function look(q) {
      hover = q;
      stage.classList.toggle('is-looking', !!q && at === ALL);
      pieces.forEach(function (o) { o.el.classList.toggle('is-kin', !!q && o.d[1] === q.d[1]); });
      var slug = q ? q.d[1] : at === ALL ? null : shows[at].slug;
      ground(slug || shows[0].slug);
      say(slug, q);
      if (at !== ALL) wait();
    }

    var sun = [0.3, 0.3], want = [0.3, 0.3], idle = true, last = 0;
    function light(t) {
      requestAnimationFrame(light);
      if (!visible || document.hidden || t - last < 30) return;
      last = t;
      if (idle) want = [0.5 + 0.42 * Math.sin(t / 5200), 0.35 + 0.15 * Math.cos(t / 7100)];
      var x = (want[0] - sun[0]) * 0.07, y = (want[1] - sun[1]) * 0.07;
      if (Math.abs(x) + Math.abs(y) < 0.0004) return;
      sun[0] += x; sun[1] += y;
      stage.style.setProperty('--skew', ((sun[0] - 0.5) * 108).toFixed(1) + 'deg');
      stage.style.setProperty('--long', (0.62 - sun[1] * 0.42).toFixed(3));
      stage.style.setProperty('--turn', ((0.5 - sun[0]) * 3).toFixed(2) + 'deg');
    }
    root.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = root.getBoundingClientRect();
      idle = false;
      want = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
    });
    root.addEventListener('pointerleave', function () { idle = true; });

    function make(d, n) {
      var el = document.createElement('a');
      var q = { d: d, el: el, dx: 0, dy: 0, at: [0, 0, 1] };
      var p = app.find(d[1]);
      el.className = 'piece is-raised' + (/^(Pen|Line)/.test(d[8]) ? ' is-ink' : ''); // a drawn line casts no shadow
      el.href = link(d[1]);
      el.draggable = false;
      el.setAttribute('aria-label', p.title);
      el.style.setProperty('--n', n);
      el.innerHTML = '<img class="piece__shade" data-src="assets/table/' + d[0] + '-shade.webp" alt=""><img class="piece__pic" data-src="assets/table/' + d[0] + '.webp" width="' + d[2] + '" height="' + d[3] + '" alt="">';
      var grab = null, moved = false;
      el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !document.querySelector('.piece.is-held')) look(q); });
      el.addEventListener('pointerleave', function () { if (!grab) look(null); });
      el.addEventListener('focus', function () { if (el.matches(':focus-visible')) look(q); });
      el.addEventListener('blur', function () { if (hover === q) look(null); });
      el.addEventListener('pointerdown', function (e) {
        if (e.button) return;
        moved = false;
        if (e.pointerType !== 'mouse') return; // on a phone, a drag scrolls or swipes
        grab = [e.clientX - q.dx, e.clientY - q.dy, e.clientX, e.clientY];
        el.setPointerCapture(e.pointerId);
      });
      el.addEventListener('pointermove', function (e) {
        if (!grab) return;
        if (!moved && Math.hypot(e.clientX - grab[2], e.clientY - grab[3]) < 6) return;
        moved = true;
        el.classList.add('is-held');
        q.dx = e.clientX - grab[0];
        q.dy = e.clientY - grab[1];
        put(q);
      });
      function drop() { grab = null; el.classList.remove('is-held'); }
      el.addEventListener('pointerup', drop);
      el.addEventListener('pointercancel', drop);
      el.addEventListener('dragstart', function (e) { e.preventDefault(); });
      el.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } });
      stage.appendChild(el);
      return q;
    }

    root.querySelectorAll('[data-step]').forEach(function (b) { b.addEventListener('click', function () { step(+b.getAttribute('data-step')); }); });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    });
    var sx = null, sy = 0, swiped = false;
    stage.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; swiped = false; }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      sx = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) { swiped = true; step(dx < 0 ? 1 : -1); }
    }, { passive: true });
    stage.addEventListener('click', function (e) { if (swiped) { swiped = false; e.preventDefault(); e.stopPropagation(); } }, true);
    pause.addEventListener('click', function () {
      paused = !paused;
      pause.textContent = paused ? 'Play' : 'Pause';
      wait();
    });
    document.addEventListener('visibilitychange', function () { if (started) wait(); });
    document.addEventListener('click', function (e) {
      if (!started || e.ctrlKey || e.metaKey || e.shiftKey || !e.target.closest('.nav__logo')) return;
      e.preventDefault();
      window.scrollTo(0, 0);
      show(ALL);
    });

    return {
      build: function (a) {
        if (started) return;
        app = a;
        shows = Object.keys(GROUND).filter(function (s) { return app.find(s); }).map(function (s) { return { slug: s }; });
        if (!shows.length) return;
        started = true;
        stage.appendChild(open);
        open.classList.add('is-ready');
        pieces = PIECES.filter(function (d) { return app.find(d[1]) && (d[4] || d[6]); }).map(make);
        [{ slug: null }].concat(shows).forEach(function (s, k) {
          var n = k - 1;
          var b = document.createElement('button');
          b.type = 'button';
          b.setAttribute('aria-label', s.slug ? 'Show ' + app.find(s.slug).title : 'Show everything');
          b.innerHTML = '<i></i>';
          b.addEventListener('click', function () { show(n); });
          bars.appendChild(b);
        });
        if (paused) pause.textContent = 'Play';
        show(ALL);
        requestAnimationFrame(function () { requestAnimationFrame(function () { pieces.forEach(function (q) { q.el.classList.remove('is-raised'); }); }); });
        if (!tall() && !(navigator.connection && navigator.connection.saveData)) setTimeout(function () { pieces.forEach(load); shows.forEach(function (s) { under(s.slug); }); }, 3500);
        if (!still) requestAnimationFrame(light);
        new IntersectionObserver(function (e) {
          visible = e[0].isIntersecting;
          wait();
        }, { threshold: 0.3 }).observe(root);
        new IntersectionObserver(function (e) { document.body.classList.toggle('on-table', e[0].isIntersecting); }, { rootMargin: '-230px 0px 0px 0px' }).observe(root);
        new ResizeObserver(lay).observe(stage);
        new ResizeObserver(tuck).observe(root);
        if (document.fonts) document.fonts.ready.then(tuck);
      }
    };
  })();

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-copy]');
    if (!b) return;
    var say = function (t) { b.classList.toggle('is-done', t === 'Copied'); b.setAttribute('aria-label', t); setTimeout(function () { b.classList.remove('is-done'); b.setAttribute('aria-label', 'Copy email address'); }, 2200); };
    (navigator.clipboard ? navigator.clipboard.writeText(b.getAttribute('data-copy')) : Promise.reject()).then(function () { say('Copied'); }, function () { say('Not copied'); });
  });

  window.PortfolioApp.loadData();

})();
