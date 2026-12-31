// Google Analytics (GA4)
const GA_ID = 'G-J7SGN4F443';

if (GA_ID && !['localhost', '127.0.0.1'].includes(location.hostname)) {
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.append(tag);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  gtag('js', new Date());
  gtag('config', GA_ID);

  // Google counts downloads and links to other sites by itself, but not email links
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="mailto:"]');
    if (!link) return;
    const label = (link.querySelector('h3') || link).textContent.trim();
    gtag('event', 'email_click', {
      link_id: link.id || 'email',
      link_text: label.includes('@') ? 'Email address' : label,
    });
  });
}

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Phone menu
const menuButton = document.querySelector('.menu-button');
const menu = document.getElementById('menu');
function setMenu(open) {
  menuButton.setAttribute('aria-expanded', open);
  menu.classList.toggle('open', open);
}
menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); menuButton.focus(); }
});

// Count a figure such as "$2.9M" up from zero, keeping its prefix, suffix and decimals
function countUp(el) {
  const text = el.textContent;
  const [, before, number, after] = text.match(/^(\D*)([\d.]+)(.*)$/);
  const decimals = (number.split('.')[1] || '').length;
  const start = performance.now();
  (function tick(now) {
    const t = Math.min(Math.max((now - start) / 1100, 0), 1);
    el.textContent = t < 1 ? before + (number * (1 - (1 - t) ** 4)).toFixed(decimals) + after : text;
    if (t < 1) requestAnimationFrame(tick);
  })(start);
}

// Demo videos play while on screen, unless the visitor paused them or prefers less motion
document.querySelectorAll('video[data-autoplay]').forEach((video) => {
  let wanted = !calm;
  let onScreen = false;
  video.addEventListener('play', () => { wanted = true; });
  video.addEventListener('pause', () => { if (onScreen) wanted = false; });
  new IntersectionObserver(([{ isIntersecting }]) => {
    onScreen = isIntersecting;
    if (!isIntersecting) video.pause();
    else if (wanted) video.play().catch(() => {}); // the browser may block autoplay; the controls still work
  }, { threshold: 0.35 }).observe(video);

  // The homepage demo swaps the browser controls for a single button
  const button = document.querySelector(`[data-plays="${video.id}"]`);
  if (!button) return;
  const label = () => { button.textContent = video.paused ? 'Play demo' : 'Pause demo'; };
  video.controls = false;
  button.hidden = false;
  video.addEventListener('play', label);
  video.addEventListener('pause', label);
  button.addEventListener('click', () => { if (video.paused) video.play(); else video.pause(); });
});

// Scroll reveals and the side nav. Runs on load, and again after a locked page opens.
function initPage() {
  if (!calm) {
    const reveal = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        reveal.unobserve(target);
        target.classList.add('seen');
        target.querySelectorAll('[data-count]').forEach(countUp);
      }
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('[data-reveal]:not(.seen)').forEach((el) => reveal.observe(el));
  }

  const links = [...document.querySelectorAll('.side-nav a')];
  if (!links.length) return;
  const heads = links.map((a) => document.querySelector(a.hash));
  const mark = () => {
    let current = heads.findLastIndex((h) => h.getBoundingClientRect().top < innerHeight * 0.35);
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) current = heads.length - 1;
    links.forEach((a, i) => {
      if (i !== Math.max(current, 0)) return a.removeAttribute('aria-current');
      if (a.hasAttribute('aria-current')) return;
      a.setAttribute('aria-current', 'true');
      const bar = a.closest('ul');
      bar.scrollTo({ left: a.offsetLeft - 24, behavior: calm ? 'auto' : 'smooth' });
    });
  };
  addEventListener('scroll', mark, { passive: true });
  mark();
}
initPage();

{
  const links = document.querySelectorAll('a.zoomable[data-full]');
  if (links.length) {
    const box = document.createElement('dialog');
    box.className = 'lightbox';
    box.setAttribute('aria-label', 'Enlarged image');
    box.innerHTML = '<img alt=""><button type="button" aria-label="Close">\u00d7</button>';
    document.body.append(box);
    const img = box.querySelector('img');
    links.forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault();
      img.src = a.dataset.full;
      img.alt = a.querySelector('img')?.alt || '';
      box.showModal();
    }));
    box.querySelector('button').addEventListener('click', () => box.close());
    box.addEventListener('click', (e) => { if (e.target !== img && !e.target.closest('button')) box.close(); });
  }
}
