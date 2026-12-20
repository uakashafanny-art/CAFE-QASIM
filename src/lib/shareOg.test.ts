import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import worker, {
  buildShareHtml,
  handleShareRequest,
  isCrawlerUserAgent,
  parseSharePath,
} from '../../public/_worker.js';

describe('Open Graph Share Worker (/share/item/:id & /share/deal/:id)', () => {
  it('parses /share/item/:id and /share/deal/:id paths cleanly', () => {
    assert.deepEqual(parseSharePath('/share/item/27'), { type: 'item', id: 27 });
    assert.deepEqual(parseSharePath('/share/deal/101/'), { type: 'deal', id: 101 });
    assert.equal(parseSharePath('/share/item/abc'), null);
    assert.equal(parseSharePath('/menu'), null);
  });

  it('detects WhatsApp, Facebook, Twitter, Telegram crawlers vs human browsers', () => {
    assert.equal(isCrawlerUserAgent('WhatsApp/2.23.20.0 A'), true);
    assert.equal(isCrawlerUserAgent('facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)'), true);
    assert.equal(isCrawlerUserAgent('Twitterbot/1.0'), true);
    assert.equal(isCrawlerUserAgent('TelegramBot (like TwitterBot)'), true);
    assert.equal(
      isCrawlerUserAgent(
        'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'
      ),
      false
    );
  });

  it('serves JS-free Open Graph HTML with absolute HTTPS og:image to WhatsApp/Facebook crawlers', async () => {
    const req = new Request('https://cafe-qasim.uakashahassan.workers.dev/share/item/27', {
      headers: { 'user-agent': 'WhatsApp/2.24.1.78 A' },
    });
    const res = await handleShareRequest(req, {});
    assert.ok(res);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') || '', /text\/html/);

    const html = await res.text();
    assert.doesNotMatch(html, /<script/i);
    assert.match(html, /property="og:title" content="Chicken Karahi \(Half\) — Rs 900 \| Cafe Qasim"/);
    assert.match(html, /property="og:description" content="[^"]*Karahi[^"]*Rs 900/);
    assert.match(
      html,
      /property="og:image" content="https:\/\/cafe-qasim\.uakashahassan\.workers\.dev\/images\/menu\/item-27-chicken-karahi-half\.jpg"/
    );
    assert.match(
      html,
      /property="og:url" content="https:\/\/cafe-qasim\.uakashahassan\.workers\.dev\/share\/item\/27"/
    );
    assert.match(html, /name="twitter:card" content="summary_large_image"/);
  });

  it('serves Open Graph HTML for deals to Facebook crawler', async () => {
    const req = new Request('https://cafe-qasim.uakashahassan.workers.dev/share/deal/101', {
      headers: { 'user-agent': 'facebookexternalhit/1.1' },
    });
    const res = await handleShareRequest(req, {});
    assert.ok(res);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.doesNotMatch(html, /<script/i);
    assert.match(html, /property="og:title" content="Family Deal — Rs 1,999 \| Cafe Qasim"/);
    assert.match(
      html,
      /property="og:image" content="https:\/\/cafe-qasim\.uakashahassan\.workers\.dev\/images\/deals\/deal-101-family-deal\.jpg"/
    );
    assert.match(html, /name="twitter:card" content="summary_large_image"/);
  });

  it('redirects human browsers via 302 to /?item=:id or /?deal=:id', async () => {
    const itemReq = new Request('https://cafe-qasim.uakashahassan.workers.dev/share/item/27', {
      headers: {
        'user-agent':
          'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
      },
    });
    const itemRes = await handleShareRequest(itemReq, {});
    assert.ok(itemRes);
    assert.equal(itemRes.status, 302);
    assert.equal(
      itemRes.headers.get('location'),
      'https://cafe-qasim.uakashahassan.workers.dev/?item=27'
    );

    const dealReq = new Request('https://cafe-qasim.uakashahassan.workers.dev/share/deal/101', {
      headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/124.0.0.0' },
    });
    const dealRes = await handleShareRequest(dealReq, {});
    assert.ok(dealRes);
    assert.equal(dealRes.status, 302);
    assert.equal(
      dealRes.headers.get('location'),
      'https://cafe-qasim.uakashahassan.workers.dev/?deal=101'
    );
  });

  it('passes non-share requests through to env.ASSETS.fetch and safely escapes HTML', async () => {
    let assetCalled = false;
    const res = await worker.fetch(
      new Request('https://cafe-qasim.uakashahassan.workers.dev/images/hero.jpg'),
      {
        ASSETS: {
          fetch: async () => {
            assetCalled = true;
            return new Response('ok', { status: 200 });
          },
        },
      }
    );
    assert.equal(assetCalled, true);
    assert.equal(res.status, 200);

    const xssHtml = buildShareHtml({
      type: 'item',
      id: 99,
      entity: {
        type: 'item',
        id: 99,
        name: 'Special "Burger" <Script>',
        categoryName: 'Fast Food',
        price: 500,
        description: 'Fresh & tasty "combo"',
        imagePath: '/images/menu/item-44-zinger-burger.jpg',
      },
      origin: 'https://cafe-qasim.uakashahassan.workers.dev',
      includeJsRedirect: false,
    });
    assert.doesNotMatch(xssHtml, /<Script>/);
    assert.match(xssHtml, /&lt;Script&gt;/);
  });

  it('serves JS-free prebuilt static share asset OG HTML when runtime env lacks Supabase keys and redirects humans', async () => {
    const prebuiltHtml = buildShareHtml({
      type: 'item',
      id: 27,
      entity: {
        type: 'item',
        id: 27,
        name: 'Malai Boti',
        categoryName: 'BBQ',
        price: 650,
        description: 'Creamy malai boti',
        imagePath: '/images/menu/item-39-malai-boti.jpg',
      },
      origin: 'https://cafe-qasim.uakashahassan.workers.dev',
      includeJsRedirect: true,
    });

    const envWithAssets = {
      ASSETS: {
        fetch: async () => new Response(prebuiltHtml, { status: 200 }),
      },
    };

    const crawlerRes = await worker.fetch(
      new Request('https://cafe-qasim.uakashahassan.workers.dev/share/item/27', {
        headers: { 'user-agent': 'WhatsApp/2.24.1.78 A' },
      }),
      envWithAssets
    );
    assert.equal(crawlerRes.status, 200);
    const crawlerHtml = await crawlerRes.text();
    assert.doesNotMatch(crawlerHtml, /<script/i);
    assert.match(crawlerHtml, /Malai Boti — Rs 650 \| Cafe Qasim/);
    assert.match(crawlerHtml, /item-39-malai-boti\.jpg/);

    const humanRes = await worker.fetch(
      new Request('https://cafe-qasim.uakashahassan.workers.dev/share/item/27', {
        headers: { 'user-agent': 'Mozilla/5.0 Chrome/124.0.0.0' },
      }),
      envWithAssets
    );
    assert.equal(humanRes.status, 302);
    assert.equal(
      humanRes.headers.get('location'),
      'https://cafe-qasim.uakashahassan.workers.dev/?item=27'
    );
  });

  it('keeps wrangler.jsonc entrypoint and public/.assetsignore configured so _worker.js is never uploaded as a public asset', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const rootDir = path.resolve(import.meta.dirname, '..', '..');

    const wranglerRaw = fs.readFileSync(path.join(rootDir, 'wrangler.jsonc'), 'utf8');
    const wranglerCfg = JSON.parse(wranglerRaw);
    assert.equal(wranglerCfg.main, './dist/_worker.js');
    assert.equal(wranglerCfg.assets.directory, './dist');
    assert.equal(wranglerCfg.assets.binding, 'ASSETS');
    assert.equal(wranglerCfg.assets.not_found_handling, 'single-page-application');
    assert.deepEqual(wranglerCfg.assets.run_worker_first, ['/share/*']);

    const assetsIgnore = fs.readFileSync(path.join(rootDir, 'public', '.assetsignore'), 'utf8');
    assert.match(assetsIgnore, /(^|\r?\n)_worker\.js(\r?\n|$)/);
  });
});

