import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = path.resolve(import.meta.dirname, '..');
const read = (relPath) => fs.readFileSync(path.join(rootDir, relPath), 'utf8');

test('index.html exists, uses Persian RTL metadata and SEO tags for Azadshahr branch', () => {
  const html = read('index.html');
  assert.match(html, /<html[^>]*lang="fa"[^>]*dir="rtl"/i, 'HTML must be lang="fa" dir="rtl"');
  assert.match(html, /<title>.*عینک فرهنگ.*آزادشهر.*<\/title>/i, 'Title must highlight عینک فرهنگ و آزادشهر');
  assert.match(html, /name="description"/i, 'Meta description is required');
  assert.match(html, /property="og:title"/i, 'OpenGraph title is required');
});

test('hero highlights the new Moallem branch with a dedicated address card', () => {
  const html = read('index.html');
  const heroMatch = html.match(/<section id="hero"[\s\S]*?<\/section>/i);
  assert.ok(heroMatch, 'Hero section must exist');
  const hero = heroMatch[0];
  assert.match(hero, /hero-branch-card/i, 'Hero must include styled hero-branch-card');
  assert.match(hero, /مشهد، آزادشهر، بلوار معلم، بین معلم ۱۵ و ۱۷/, 'Hero must display exact Moallem address');
  assert.match(hero, /۰۵۱-۳۶۰۵۸۹۰۶|36058906/, 'Hero must include Moallem phone');
  assert.match(hero, /ما اینجاییم/, 'Hero branch card must include ما اینجاییم button');
  assert.doesNotMatch(hero, /گوگل مپ|مسیریابی بلد|hero-branch-actions/, 'Old 3 routing buttons must be removed from hero card');
});

test('index.html contains valid LocalBusiness JSON-LD schema focused on Moallem branch', () => {
  const html = read('index.html');
  const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
  assert.ok(match, 'JSON-LD script block must exist');
  const data = JSON.parse(match[1]);
  const graph = Array.isArray(data['@graph']) ? data['@graph'] : [data];
  const opticians = graph.filter((item) => item['@type'] === 'Optician' || item['@type'] === 'LocalBusiness');
  assert.equal(opticians.length, 1, 'Must focus JSON-LD Optician entity on the Moallem branch');
  const addresses = JSON.stringify(opticians[0].address || '');
  assert.match(addresses, /معلم/, 'Schema must include Moallem branch');
  assert.doesNotMatch(addresses, /عبادی|کاشانی/, 'Schema should not include Kashani branch address');
});

test('index.html covers adapted sections without shopping cart, branches section, or Kashani details', () => {
  const html = read('index.html');
  assert.match(html, /id="hero"/i, 'Hero section missing');
  assert.match(html, /id="about"/i, 'About section missing');
  assert.match(html, /id="featured"/i, 'Featured editorial section missing');
  assert.match(html, /id="products"/i, 'Products showcase section missing');
  assert.match(html, /id="care"/i, 'Eyewear care section missing');
  assert.match(html, /id="testimonials"/i, 'Testimonials section missing');
  assert.doesNotMatch(html, /id="branches"|id="branches-map"|hero-actions/i, 'Old branches section and hero-actions buttons must be removed');
  assert.doesNotMatch(html, /کلیک روی کارت‌ها = زوم|map-toolbar/i, 'Map toolbar label must be removed');
  assert.doesNotMatch(html, /add-to-cart|سبد خرید|تسویه حساب/i, 'Should not include e-commerce cart controls');
  assert.doesNotMatch(html, /32217149|۳۲۲۱۷۱۴۹|عبادی ۱۲/, 'Must not show Kashani branch phone or street address');
  assert.doesNotMatch(html, /trust-grid|header-cta/, 'Trust 3-box section and header routing button must be removed');
  assert.match(html, /swipe-controls/i, 'Mobile carousel arrows must be present');
});

test('branches data module exports only the Moallem branch with Mashhad routing links', async () => {
  const mod = await import('../data/branches.js');
  assert.ok(Array.isArray(mod.BRANCHES), 'BRANCHES array must be exported');
  assert.equal(mod.BRANCHES.length, 1, 'Must contain only the Moallem branch');
  const branch = mod.BRANCHES[0];
  assert.equal(branch.id, 'moallem', 'Only branch must be moallem');
  assert.match(branch.address, /بلوار معلم/, 'Address must be Moallem Blvd');
  assert.ok(Array.isArray(branch.coords) && branch.coords.length === 2, 'Missing coords');
  assert.ok(branch.links?.neshan && branch.links?.balad && branch.links?.googleMaps, 'Missing map links');
  assert.match(branch.links.balad, /^https:\/\/balad\.ir\/location\?latitude=36\./, 'Balad link must use Mashhad coordinates');
  assert.doesNotMatch(branch.links.balad, /\/search\?query=/, 'Balad link must not use unsupported /search?query= URL');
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

test('technical and local SEO tags and gzip are configured without FAQ', () => {
  const html = read('index.html');
  assert.match(html, /name="robots"[^>]*index,\s*follow/i, 'Robots meta must allow index, follow');
  assert.match(html, /name="twitter:card"/i, 'Twitter card meta required');
  assert.match(html, /<h1[^>]*>[\s\S]*عینک فرهنگ[\s\S]*<\/h1>/i, 'H1 must include brand name عینک فرهنگ');
  assert.doesNotMatch(html, /id="faq"/i, 'FAQ section must be removed');
  assert.match(html, /fetchpriority="high"/i, 'Hero image should set fetchpriority=high for LCP');

  const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
  const data = JSON.parse(match[1]);
  const graph = data['@graph'] || [];
  assert.ok(graph.some((n) => n['@type'] === 'Organization'), 'JSON-LD must include Organization');
  assert.ok(!graph.some((n) => n['@type'] === 'FAQPage'), 'FAQPage schema must be removed when FAQ section is hidden');

  const opticians = graph.filter((n) => n['@type'] === 'Optician');
  for (const shop of opticians) {
    assert.ok(shop.hasMap, `Optician missing hasMap: ${shop.name}`);
    assert.ok(shop.openingHoursSpecification, `Optician missing openingHoursSpecification: ${shop.name}`);
    assert.ok(shop.aggregateRating?.ratingValue, `Optician missing aggregateRating: ${shop.name}`);
  }

  const nginx = read('nginx.conf');
  assert.match(nginx, /gzip\s+on;/i, 'nginx.conf should enable gzip for Core Web Vitals');
  assert.match(html, /rel="icon"[^>]*favicon-32x32\.png/i, 'Favicon link is required');
  assert.match(html, /class="brand-logo"[^>]*logo-mark\.png/i, 'Header logo mark is required');
  assert.match(html, /rel="canonical"[^>]*https:\/\/eynakefarhang\.ir\//i, 'Canonical URL must be locked to eynakefarhang.ir');
  assert.match(html, /property="og:url"[^>]*https:\/\/eynakefarhang\.ir\//i, 'og:url must be set');
  assert.match(html, /property="og:image"[^>]*https:\/\/eynakefarhang\.ir\/assets\/images\/hero-eyewear\.jpg/i, 'Absolute og:image is required');
  assert.ok(graph.some((n) => n['@type'] === 'WebSite'), 'JSON-LD must include WebSite');

  const robots = read('robots.txt');
  const sitemap = read('sitemap.xml');
  assert.match(robots, /https:\/\/eynakefarhang\.ir\/sitemap\.xml/, 'robots.txt must reference real domain sitemap');
  assert.match(sitemap, /https:\/\/eynakefarhang\.ir\//, 'sitemap.xml must reference real domain');
  assert.doesNotMatch(robots + sitemap + html, /example\.com/, 'No example.com placeholder may remain');
});
