import { PRODUCTS } from './data/products.js?v=20261220-3';

function renderProducts(filter = 'all') {
  const grid = document.getElementById('products-grid');
  if (!grid) return;

  const list = filter === 'all' ? PRODUCTS : PRODUCTS.filter((item) => item.category === filter);

  grid.innerHTML = list
    .map(
      (item) => `
      <article class="product-card">
        <div class="product-thumb">
          <img src="${item.image}" alt="${item.title}" loading="lazy" />
        </div>
        <div class="product-body">
          <span class="product-tag">${item.categoryLabel}</span>
          <h3>${item.title}</h3>
          <p>${item.description}</p>
        </div>
      </article>
    `
    )
    .join('');
}

function setupProductFilters() {
  const buttons = document.querySelectorAll('.filter-btn');
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      buttons.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      renderProducts(btn.dataset.filter);
    });
  });
}

function setupMobileMenu() {
  const toggle = document.getElementById('menu-toggle');
  const nav = document.getElementById('main-nav');
  if (!toggle || !nav) return;

  toggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

function setupCarousels() {
  document.querySelectorAll('.swipe-wrap').forEach((wrap) => {
    const track = wrap.querySelector('[data-carousel]');
    const prevBtn = wrap.querySelector('[data-dir="prev"]');
    const nextBtn = wrap.querySelector('[data-dir="next"]');
    if (!track) return;

    const getStep = () => Math.max(track.clientWidth * 0.82, 240);

    prevBtn?.addEventListener('click', () => {
      track.scrollBy({ left: getStep(), behavior: 'smooth' });
    });

    nextBtn?.addEventListener('click', () => {
      track.scrollBy({ left: -getStep(), behavior: 'smooth' });
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  renderProducts('all');
  setupProductFilters();
  setupMobileMenu();
  setupCarousels();
});
