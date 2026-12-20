import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = path.resolve(import.meta.dirname, '..');
const read = (relPath) => fs.readFileSync(path.join(rootDir, relPath), 'utf8');

test('index.html exists, uses Persian RTL metadata and SEO tags', () => {
  const html = read('index.html');
  assert.match(html, /<html[^>]*lang="fa"[^>]*dir="rtl"/i, 'HTML must be lang="fa" dir="rtl"');
  assert.match(html, /<title>.*عینک فرهنگ.*مشهد.*<\/title>/i, 'Title must target عینک فرهنگ مشهد');
  assert.match(html, /name="description"/i, 'Meta description is required');
  assert.match(html, /property="og:title"/i, 'OpenGraph title is required');
});

test('index.html contains valid LocalBusiness JSON-LD schema for both branches', () => {
  const html = read('index.html');
  const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
  assert.ok(match, 'JSON-LD script block must exist');
  const data = JSON.parse(match[1]);
  const graph = Array.isArray(data['@graph']) ? data['@graph'] : [data];
  const opticians = graph.filter((item) => item['@type'] === 'Optician' || item['@type'] === 'LocalBusiness');
  assert.equal(opticians.length, 2, 'Must define exactly 2 Optician/LocalBusiness branches in schema');
  const addresses = opticians.map((o) => JSON.stringify(o.address || '')).join(' ');
  assert.match(addresses, /کاشانی|عبادی/, 'Schema must include Kashani/Ebadi branch');
  assert.match(addresses, /معلم/, 'Schema must include Moallem branch');
});

test('index.html covers core Astra Eyewear Store 04 adapted sections without shopping cart', () => {
  const html = read('index.html');
  assert.match(html, /id="hero"/i, 'Hero section missing');
  assert.match(html, /id="about"/i, 'About section missing');
  assert.match(html, /id="featured"/i, 'Featured editorial section missing');
  assert.match(html, /id="products"/i, 'Products showcase section missing');
  assert.match(html, /id="care"/i, 'Eyewear care section missing');
  assert.match(html, /id="branches"/i, 'Branches & map section missing');
  assert.match(html, /id="branches-map"/i, 'Interactive map container missing');
  assert.doesNotMatch(html, /کلیک روی کارت‌ها = زوم|map-toolbar/i, 'Map toolbar label must be removed');
  assert.match(html, /id="testimonials"/i, 'Testimonials section missing');
  assert.doesNotMatch(html, /add-to-cart|سبد خرید|تسویه حساب/i, 'Should not include e-commerce cart controls');
});

test('branches data module exports both Mashhad branches with routing links', async () => {
  const mod = await import('../data/branches.js');
  assert.ok(Array.isArray(mod.BRANCHES), 'BRANCHES array must be exported');
  assert.equal(mod.BRANCHES.length, 2, 'Must have 2 branches');
  for (const branch of mod.BRANCHES) {
    assert.ok(branch.id && branch.name && branch.address && branch.phone, `Incomplete branch: ${branch.id}`);
    assert.ok(Array.isArray(branch.coords) && branch.coords.length === 2, `Missing coords for ${branch.id}`);
    assert.ok(branch.links?.neshan && branch.links?.balad && branch.links?.googleMaps, `Missing map links for ${branch.id}`);
    assert.match(branch.links.balad, /^https:\/\/balad\.ir\/location\?latitude=36\./, `Balad link must use Mashhad coordinates: ${branch.links.balad}`);
    assert.doesNotMatch(branch.links.balad, /\/search\?query=/, 'Balad link must not use unsupported /search?query= URL');
  }
});

test('products data module exports showcase items without price checkout', async () => {
  const mod = await import('../data/products.js');
  assert.ok(Array.isArray(mod.PRODUCTS) && mod.PRODUCTS.length >= 3, 'Must export at least 3 showcase products');
  for (const item of mod.PRODUCTS) {
    assert.ok(item.title && item.category && item.image && item.description, `Incomplete product: ${item.id}`);
  }
});

test('all referenced local images exist in assets/images', () => {
  const files = ['index.html', 'data/products.js'];
  const imgRefs = new Set();
  for (const file of files) {
    const content = read(file);
    for (const m of content.matchAll(/assets\/images\/[a-zA-Z0-9._-]+/g)) {
      imgRefs.add(m[0]);
    }
  }
  assert.ok(imgRefs.size >= 4, 'Expected at least 4 local image references');
  for (const rel of imgRefs) {
    const full = path.join(rootDir, rel);
    assert.ok(fs.existsSync(full), `Missing local image file: ${rel}`);
  }
});

test('technical and local SEO tags, FAQ schema, and gzip are configured', () => {
  const html = read('index.html');
  assert.match(html, /name="robots"[^>]*index,\s*follow/i, 'Robots meta must allow index, follow');
  assert.match(html, /name="twitter:card"/i, 'Twitter card meta required');
  assert.match(html, /<h1[^>]*>[\s\S]*عینک فرهنگ[\s\S]*<\/h1>/i, 'H1 must include brand name عینک فرهنگ');
  assert.match(html, /id="faq"/i, 'Visible FAQ section required to match FAQPage schema');
  assert.match(html, /fetchpriority="high"/i, 'Hero image should set fetchpriority=high for LCP');

  const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
  const data = JSON.parse(match[1]);
  const graph = data['@graph'] || [];
  assert.ok(graph.some((n) => n['@type'] === 'Organization'), 'JSON-LD must include Organization');
  assert.ok(graph.some((n) => n['@type'] === 'FAQPage'), 'JSON-LD must include FAQPage');

  const opticians = graph.filter((n) => n['@type'] === 'Optician');
  for (const shop of opticians) {
    assert.ok(shop.hasMap, `Optician missing hasMap: ${shop.name}`);
    assert.ok(shop.openingHoursSpecification, `Optician missing openingHoursSpecification: ${shop.name}`);
    assert.ok(shop.aggregateRating?.ratingValue, `Optician missing aggregateRating: ${shop.name}`);
  }

  const nginx = read('nginx.conf');
  assert.match(nginx, /gzip\s+on;/i, 'nginx.conf should enable gzip for Core Web Vitals');
});
