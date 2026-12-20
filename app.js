import { BRANCHES } from './data/branches.js';
import { PRODUCTS } from './data/products.js';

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

function renderBranches(onSelect) {
  const container = document.getElementById('branch-cards');
  if (!container) return;

  container.innerHTML = BRANCHES.map(
    (branch, index) => `
    <article class="branch-card ${index === 0 ? 'is-selected' : ''}" data-branch-id="${branch.id}" tabindex="0" role="button" aria-label="انتخاب ${branch.name} روی نقشه">
      <div class="branch-head">
        <h3>${branch.name}</h3>
        <span class="branch-badge ${branch.isNew ? 'is-new' : ''}">${branch.badge}</span>
      </div>
      <div class="branch-meta">
        <div>📍 ${branch.address}</div>
        <div>📞 <a href="${branch.phoneHref}" onclick="event.stopPropagation()">${branch.phone}</a>${branch.mobile ? ` · <a href="${branch.mobileHref}" onclick="event.stopPropagation()">${branch.mobile}</a>` : ''}</div>
        <div>🕒 ساعت کاری: ${branch.hours}</div>
        ${branch.rating ? `<div>⭐ ${branch.rating}</div>` : ''}
      </div>
      <div class="branch-actions">
        <a class="btn btn-primary btn-sm" href="${branch.links.neshan}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">مسیریابی نشان</a>
        <a class="btn btn-outline btn-sm" href="${branch.links.balad}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">مسیریابی بلد</a>
        <a class="btn btn-outline btn-sm" href="${branch.links.googleMaps}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">گوگل مپ</a>
      </div>
    </article>
  `
  ).join('');

  container.querySelectorAll('.branch-card').forEach((card) => {
    const activate = () => {
      container.querySelectorAll('.branch-card').forEach((c) => c.classList.remove('is-selected'));
      card.classList.add('is-selected');
      onSelect(card.dataset.branchId);
    };
    card.addEventListener('click', activate);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activate();
      }
    });
  });
}

function initMap() {
  const mapEl = document.getElementById('branches-map');
  const statusEl = document.getElementById('map-status');
  if (!mapEl || typeof window.L === 'undefined') {
    if (statusEl) statusEl.textContent = 'برای مشاهده مسیر دقیق از دکمه‌های نشان، بلد یا گوگل مپ استفاده کنید.';
    return () => {};
  }

  const map = window.L.map(mapEl, { scrollWheelZoom: false }).setView([36.3167, 59.56], 12);

  window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap'
  }).addTo(map);

  const markers = new Map();
  const bounds = [];

  BRANCHES.forEach((branch) => {
    const marker = window.L.marker(branch.coords)
      .addTo(map)
      .bindPopup(
        `<div style="font-family: Vazirmatn, sans-serif; direction: rtl; text-align: right; min-width: 180px;">
          <strong>${branch.name}</strong><br/>
          <span style="font-size: 12px; color: #52525b;">${branch.address}</span>
        </div>`
      );
    markers.set(branch.id, marker);
    bounds.push(branch.coords);
  });

  if (bounds.length > 1) {
    map.fitBounds(bounds, { padding: [45, 45] });
  }

  return (branchId) => {
    const branch = BRANCHES.find((b) => b.id === branchId);
    const marker = markers.get(branchId);
    if (!branch || !marker) return;
    map.flyTo(branch.coords, 15, { duration: 0.7 });
    marker.openPopup();
    if (statusEl) statusEl.textContent = `نمایش روی نقشه: ${branch.shortName}`;
  };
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

document.addEventListener('DOMContentLoaded', () => {
  renderProducts('all');
  setupProductFilters();
  const focusBranch = initMap();
  renderBranches(focusBranch);
  setupMobileMenu();
});
