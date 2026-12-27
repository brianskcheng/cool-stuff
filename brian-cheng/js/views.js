(function () {
  var view = 'home', slug = null, homeY = 0;
  window.previewSlug = '-';
  var el = function (id) { return document.getElementById(id); };
  addEventListener('scroll', function () { if (view === 'home' && !el('v-home').hidden) homeY = scrollY; }, { passive: true });
  function parse() {
    var h = decodeURIComponent(location.hash.slice(1));
    return !h || h === 'home' || h === 'projects' ? ['home', h] : h === 'about' || h === 'contact' ? [h] : ['project', h];
  }
  function picture(s) { return document.querySelector('#v-' + view + ' .project-card[data-slug="' + s + '"] .project-card__image, #v-' + view + ' .next[data-slug="' + s + '"] .next__image'); }
  function name(e) { if (e) e.style.viewTransitionName = 'lead'; return e; }
  function draw(r) {
    var y = homeY;
    ['home', 'project', 'about', 'contact'].forEach(function (v) { el('v-' + v).hidden = v !== r[0]; });
    document.body.className = r[0] === 'home' ? 'home' : r[0] === 'contact' ? 'contact-body' : r[0] === 'project' ? 'project-body' : r[0] === 'about' ? 'about-body' : '';
    document.querySelectorAll('.nav__links a').forEach(function (a) {
      a.classList.toggle('active', a.textContent.toLowerCase() === (r[0] === 'home' || r[0] === 'project' ? 'projects' : r[0]));
    });
    view = r[0];
    if (view === 'project') { slug = window.previewSlug = r[1]; PortfolioApp.renderProjectPage(); }
    if (view === 'about') PortfolioApp.renderAboutPage();
    if (view === 'home') PortfolioApp.wireStory(el('v-home'));
    window.scrollTo(0, view === 'home' ? y : 0);
    if (r[1] === 'projects' && !y) el('projects').scrollIntoView();
  }
  function go() {
    var r = parse();
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return draw(r);
    var from = r[0] === 'project' ? name(picture(r[1])) : view === 'project' ? name(document.querySelector('.project-page__lead')) : null, to;
    document.startViewTransition(function () {
      if (from) from.style.viewTransitionName = '';
      draw(r);
      to = from && name(r[0] === 'project' ? document.querySelector('.project-page__lead') : picture(slug));
    }).finished.then(function () { if (to) to.style.viewTransitionName = ''; });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href');
    if (href === '#projects') { e.preventDefault(); el('projects').scrollIntoView(); return; }
    var m = href.match(/^(index|about|contact|project)\.html(?:\?slug=([^#]+))?(#projects)?$/);
    if (!m) return;
    e.preventDefault();
    if (e.detail) a.blur(); // a mouse click leaves no focus outline behind
    var to = m[2] || (m[1] === 'index' ? (m[3] ? 'projects' : 'home') : m[1]);
    if (to === 'home') homeY = 0;
    if (location.hash === '#' + to) { if (to === 'home') scrollTo(0, 0); else go(); } else location.hash = to;
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-video]');
    if (!b) return;
    e.stopPropagation();
    var a = document.createElement('a');
    a.href = 'https://www.youtube.com/watch?v=' + b.getAttribute('data-video');
    a.target = '_blank'; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
  }, true);
  addEventListener('hashchange', go);
  var t = setInterval(function () { if (window.PortfolioApp && PortfolioApp.data) { clearInterval(t); if (location.hash) draw(parse()); } }, 40);
})();
