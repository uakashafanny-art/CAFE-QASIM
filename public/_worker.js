export const DEFAULT_PUBLIC_ORIGIN = 'https://cafe-qasim.uakashahassan.workers.dev';

const RAW_SEED_MENU = [
  [1, 'Aloo Paratha', 'Paratha', 120, 'Garam garam aloo paratha, makhan aur raita ke saath'],
  [2, 'Chicken Paratha', 'Paratha', 220, 'Chicken bhara hua paratha, chatni ke saath'],
  [3, 'Sada Paratha', 'Paratha', 80, 'Desi ghee sada paratha'],
  [4, 'Desi Omelette', 'Nashta', 120, 'Masala omelette, hari mirch aur dhania'],
  [5, 'Fry Egg (Half Fry)', 'Nashta', 100, 'Half fry anda, namak kali mirch'],
  [6, 'Channay Plate', 'Nashta', 150, 'Nashta channay, naan ke saath'],
  [7, 'Halwa Puri Nashta', 'Nashta', 250, 'Halwa, puri, channay aur aloo bhaji'],
  [8, 'Doodh Patti + Paratha', 'Nashta', 180, 'Doodh patti chai aur sada paratha combo'],
  [9, 'Qeema Paratha', 'Paratha', 250, 'Qeema bhara paratha, raita ke saath'],
  [10, 'Chicken Salan (Half Plate)', 'Salan', 250, 'Chicken Salan half plate, garam garam roti/naan ke saath'],
  [11, 'Chicken Salan (Full Plate)', 'Salan', 450, 'Chicken Salan full plate, family ke liye best'],
  [12, 'Daal Fry Tarka (Half Plate)', 'Salan', 150, 'Daal Fry Tarka half plate, garam garam roti/naan ke saath'],
  [13, 'Daal Fry Tarka (Full Plate)', 'Salan', 250, 'Daal Fry Tarka full plate, family ke liye best'],
  [14, 'Mix Sabzi (Half Plate)', 'Salan', 150, 'Mix Sabzi half plate, garam garam roti/naan ke saath'],
  [15, 'Mix Sabzi (Full Plate)', 'Salan', 250, 'Mix Sabzi full plate, family ke liye best'],
  [16, 'Aloo Gosht (Half Plate)', 'Salan', 300, 'Aloo Gosht half plate, garam garam roti/naan ke saath'],
  [17, 'Aloo Gosht (Full Plate)', 'Salan', 550, 'Aloo Gosht full plate, family ke liye best'],
  [18, 'Palak Chicken (Half Plate)', 'Salan', 250, 'Palak Chicken half plate, garam garam roti/naan ke saath'],
  [19, 'Palak Chicken (Full Plate)', 'Salan', 450, 'Palak Chicken full plate, family ke liye best'],
  [20, 'Chicken Qorma (Half Plate)', 'Salan', 300, 'Chicken Qorma half plate, garam garam roti/naan ke saath'],
  [21, 'Chicken Qorma (Full Plate)', 'Salan', 550, 'Chicken Qorma full plate, family ke liye best'],
  [22, 'Daal Mash Fry (Half Plate)', 'Salan', 180, 'Daal Mash Fry half plate, garam garam roti/naan ke saath'],
  [23, 'Daal Mash Fry (Full Plate)', 'Salan', 300, 'Daal Mash Fry full plate, family ke liye best'],
  [24, 'Bhindi Masala (Half Plate)', 'Salan', 180, 'Bhindi Masala half plate, garam garam roti/naan ke saath'],
  [25, 'Bhindi Masala (Full Plate)', 'Salan', 300, 'Bhindi Masala full plate, family ke liye best'],
  [26, 'Chicken Biryani', 'Salan', 300, 'Masala chicken biryani, raita salad ke saath'],
  [27, 'Chicken Karahi (Half)', 'Karahi', 900, 'Garam garam desi ghee karahi, adrak aur hari mirch ke saath'],
  [28, 'Chicken Karahi (Full)', 'Karahi', 1700, 'Garam garam desi ghee karahi, adrak aur hari mirch ke saath'],
  [29, 'Mutton Karahi (Half)', 'Karahi', 1600, 'Naram mutton, khaas masala, koylon wali khushboo'],
  [30, 'Mutton Karahi (Full)', 'Karahi', 3100, 'Naram mutton, khaas masala, koylon wali khushboo'],
  [31, 'White Chicken Karahi', 'Karahi', 1100, 'Creamy white karahi, halka masala, bachon ko bhi pasand'],
  [32, 'Chicken Handi', 'Karahi', 950, 'Mitti ki handi mein creamy chicken'],
  [33, 'Tandoori Naan', 'Roti & Naan', 60, 'Garam tandoori naan, karahi ke saath best'],
  [34, 'Roti', 'Roti & Naan', 30, 'Taza phulka roti'],
  [35, 'Chicken Seekh Kebab', 'BBQ', 450, 'Koylon par bhune chicken seekh kebab (4 pc)'],
  [36, 'Beef Seekh Kebab', 'BBQ', 550, 'Juicy beef seekh kebab (4 pc)'],
  [37, 'Chicken Tikka Leg', 'BBQ', 350, 'Masala tikka leg piece, raita ke saath'],
  [38, 'Chicken Tikka Chest', 'BBQ', 380, 'Bara chest piece, andar tak masala'],
  [39, 'Malai Boti', 'BBQ', 650, 'Creamy malai boti, munh mein ghul jane wali'],
  [40, 'Chicken Boti', 'BBQ', 550, 'Chatpati chicken boti skewer'],
  [41, 'BBQ Wings (6 pc)', 'BBQ', 450, 'Smoky grilled wings'],
  [42, 'BBQ Platter', 'BBQ', 2499, 'Seekh, tikka, boti, wings — poori family ke liye'],
  [43, 'Reshmi Kebab', 'BBQ', 600, 'Naram reshmi kebab, halka creamy zaiqa'],
  [44, 'Zinger Burger', 'Fast Food', 450, 'Crispy zinger, cheese aur khaas sauce'],
  [45, 'Beef Burger', 'Fast Food', 550, 'Juicy beef patty, cheese slice ke saath'],
  [46, 'Chicken Shawarma', 'Fast Food', 250, 'Garlic sauce wala shawarma wrap'],
  [47, 'Chicken Tikka Pizza (M)', 'Fast Food', 999, 'Cheesy tikka pizza, medium size'],
  [48, 'French Fries', 'Fast Food', 200, 'Crispy golden fries'],
  [49, 'Loaded Fries', 'Fast Food', 400, 'Cheese sauce aur chicken ke saath loaded'],
  [50, 'Chicken Nuggets (6 pc)', 'Fast Food', 350, 'Crispy nuggets, dip ke saath'],
  [51, 'Kashmiri Chai', 'Chai & Drinks', 200, 'Gulabi Kashmiri chai, badam pista ke saath'],
  [52, 'Sweet Lassi', 'Chai & Drinks', 200, 'Thandi meethi lassi ka bara glass'],
  [53, 'Mint Lemonade', 'Chai & Drinks', 150, 'Fresh mint aur lemon, thanda thanda'],
  [54, 'Fresh Orange Juice', 'Chai & Drinks', 250, 'Taza santray ka juice'],
  [55, 'Cold Drink', 'Chai & Drinks', 120, 'Thandi cold drink glass ke saath'],
  [56, 'Green Tea Qahwa', 'Chai & Drinks', 80, 'Halka qahwa, khane ke baad best'],
];

const RAW_SEED_DEALS = [
  [101, 'Family Deal', 'Khaas Deal', 1999, 'Chicken Karahi Half + 4 Naan + Cold Drink 1.5L'],
  [102, 'BBQ Platter Deal', 'Khaas Deal', 2499, 'Poora BBQ platter + 4 Naan + Raita + Salad'],
  [103, 'Student Deal', 'Khaas Deal', 599, 'Zinger Burger + Fries + Cold Drink'],
];

export function slugifyAssetName(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const SEED_SHARE_ITEMS = RAW_SEED_MENU.map(([id, name, categoryName, price, description]) => ({
  type: 'item',
  id,
  name,
  categoryName,
  price,
  description,
  imagePath: `/images/menu/item-${id}-${slugifyAssetName(name)}.jpg`,
}));

export const SEED_SHARE_DEALS = RAW_SEED_DEALS.map(([id, name, categoryName, price, description]) => ({
  type: 'deal',
  id,
  name,
  categoryName,
  price,
  description,
  imagePath: `/images/deals/deal-${id}-${slugifyAssetName(name)}.jpg`,
}));

const seedItemById = new Map(SEED_SHARE_ITEMS.map((it) => [it.id, it]));
const seedItemByName = new Map(SEED_SHARE_ITEMS.map((it) => [it.name.toLowerCase(), it]));
const seedDealById = new Map(SEED_SHARE_DEALS.map((d) => [d.id, d]));
const seedDealByName = new Map(SEED_SHARE_DEALS.map((d) => [d.name.toLowerCase(), d]));

const CRAWLER_UA_RE =
  /whatsapp|facebookexternalhit|facebot|facebookbot|twitterbot|telegrambot|slackbot|discordbot|linkedinbot|pinterest|applebot|googlebot|bingbot|embedly|vkshare|qwantify|skypeuripreview|viber|signal|crawler|spider|preview|\bbot\b/i;

export function isCrawlerUserAgent(userAgent) {
  if (!userAgent) return false;
  return CRAWLER_UA_RE.test(String(userAgent));
}

export function parseSharePath(pathname) {
  const clean = String(pathname || '').replace(/\/+$/, '');
  const match = clean.match(/^\/share\/(item|deal)\/(\d+)$/i);
  if (!match) return null;
  const id = Number(match[2]);
  if (!Number.isInteger(id) || id <= 0) return null;
  return {
    type: match[1].toLowerCase() === 'deal' ? 'deal' : 'item',
    id,
  };
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatShareRs(amount) {
  const n = Number.isFinite(Number(amount)) ? Math.round(Number(amount)) : 0;
  return `Rs ${n.toLocaleString('en-PK')}`;
}

export function resolveAbsoluteShareUrl(pathOrUrl, baseOrigin = DEFAULT_PUBLIC_ORIGIN) {
  const raw = String(pathOrUrl || '').trim();
  const cleanOrigin = String(baseOrigin || DEFAULT_PUBLIC_ORIGIN).replace(/\/+$/, '');
  if (!raw || raw.startsWith('/src/assets/') || raw.startsWith('data:') || raw.startsWith('blob:')) {
    return `${cleanOrigin}/images/hero.jpg`;
  }
  if (/^https?:\/\//i.test(raw)) return raw;
  return `${cleanOrigin}${raw.startsWith('/') ? raw : `/${raw}`}`;
}

function getSupabaseEnv(env) {
  const url = String(env?.VITE_SUPABASE_URL || env?.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const key = String(env?.VITE_SUPABASE_ANON_KEY || env?.SUPABASE_ANON_KEY || '').trim();
  if (!url || !key) return null;
  return { url, key };
}

async function fetchJsonWithTimeout(url, anonKey, timeoutMs = 2000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchAllSupabaseCatalog(env) {
  const cfg = getSupabaseEnv(env);
  if (!cfg) {
    return {
      cafeName: 'Cafe Qasim',
      items: [...SEED_SHARE_ITEMS],
      deals: [...SEED_SHARE_DEALS],
    };
  }

  const [settingsRows, itemRows, dealRows] = await Promise.all([
    fetchJsonWithTimeout(`${cfg.url}/rest/v1/settings?id=eq.1&select=cafe_name`, cfg.key),
    fetchJsonWithTimeout(
      `${cfg.url}/rest/v1/menu_items?is_active=eq.true&select=id,name,description,rate,image_url,categories(name)`,
      cfg.key
    ),
    fetchJsonWithTimeout(
      `${cfg.url}/rest/v1/deals?is_active=eq.true&select=id,name,description,price,image_url`,
      cfg.key
    ),
  ]);

  const cafeName =
    Array.isArray(settingsRows) && settingsRows[0]?.cafe_name
      ? String(settingsRows[0].cafe_name).trim()
      : 'Cafe Qasim';

  const itemsMap = new Map(SEED_SHARE_ITEMS.map((it) => [it.id, it]));
  if (Array.isArray(itemRows)) {
    for (const row of itemRows) {
      const id = Number(row.id);
      if (!Number.isInteger(id) || id <= 0) continue;
      const seedMatch =
        seedItemById.get(id) ||
        seedItemByName.get(String(row.name || '').trim().toLowerCase());
      const rawImg = row.image_url && !String(row.image_url).startsWith('/src/assets/')
        ? String(row.image_url)
        : seedMatch?.imagePath || '/images/hero.jpg';
      itemsMap.set(id, {
        type: 'item',
        id,
        name: String(row.name || seedMatch?.name || `Item #${id}`),
        categoryName: String(row.categories?.name || seedMatch?.categoryName || 'Menu'),
        price: Number(row.rate ?? seedMatch?.price ?? 0),
        description: String(row.description || seedMatch?.description || 'Taza garam khana — Cafe Qasim Sadiqabad.'),
        imagePath: rawImg,
      });
    }
  }

  const dealsMap = new Map(SEED_SHARE_DEALS.map((d) => [d.id, d]));
  if (Array.isArray(dealRows)) {
    for (const row of dealRows) {
      const id = Number(row.id);
      if (!Number.isInteger(id) || id <= 0) continue;
      const seedMatch =
        seedDealById.get(id) ||
        seedDealByName.get(String(row.name || '').trim().toLowerCase());
      const rawImg = row.image_url && !String(row.image_url).startsWith('/src/assets/')
        ? String(row.image_url)
        : seedMatch?.imagePath || '/images/hero.jpg';
      dealsMap.set(id, {
        type: 'deal',
        id,
        name: String(row.name || seedMatch?.name || `Deal #${id}`),
        categoryName: 'Khaas Deal',
        price: Number(row.price ?? seedMatch?.price ?? 0),
        description: String(row.description || seedMatch?.description || 'Cafe Qasim ki khaas bachat deal.'),
        imagePath: rawImg,
      });
    }
  }

  return {
    cafeName,
    items: Array.from(itemsMap.values()),
    deals: Array.from(dealsMap.values()),
  };
}

export async function resolveShareEntity(type, id, env) {
  const seedFallback = type === 'deal' ? seedDealById.get(id) ?? null : seedItemById.get(id) ?? null;
  const cfg = getSupabaseEnv(env);
  if (!cfg) {
    return { cafeName: 'Cafe Qasim', entity: seedFallback };
  }

  const tableQuery =
    type === 'deal'
      ? `${cfg.url}/rest/v1/deals?id=eq.${id}&select=id,name,description,price,image_url`
      : `${cfg.url}/rest/v1/menu_items?id=eq.${id}&select=id,name,description,rate,image_url,categories(name)`;

  const [rows, settingsRows] = await Promise.all([
    fetchJsonWithTimeout(tableQuery, cfg.key),
    fetchJsonWithTimeout(`${cfg.url}/rest/v1/settings?id=eq.1&select=cafe_name`, cfg.key),
  ]);

  const cafeName =
    Array.isArray(settingsRows) && settingsRows[0]?.cafe_name
      ? String(settingsRows[0].cafe_name).trim()
      : 'Cafe Qasim';

  if (Array.isArray(rows) && rows[0]) {
    const row = rows[0];
    const matchedSeed =
      seedFallback ||
      (type === 'deal'
        ? seedDealByName.get(String(row.name || '').trim().toLowerCase())
        : seedItemByName.get(String(row.name || '').trim().toLowerCase()));
    const rawImg =
      row.image_url && !String(row.image_url).startsWith('/src/assets/')
        ? String(row.image_url)
        : matchedSeed?.imagePath || '/images/hero.jpg';
    return {
      cafeName,
      entity: {
        type,
        id,
        name: String(row.name || matchedSeed?.name || `Menu #${id}`),
        categoryName:
          type === 'deal'
            ? 'Khaas Deal'
            : String(row.categories?.name || matchedSeed?.categoryName || 'Menu'),
        price: Number((type === 'deal' ? row.price : row.rate) ?? matchedSeed?.price ?? 0),
        description: String(
          row.description || matchedSeed?.description || `${cafeName} Sadiqabad se taza aur garam order karein.`
        ),
        imagePath: rawImg,
      },
    };
  }

  return { cafeName, entity: seedFallback };
}

export function buildShareHtml({
  type,
  id,
  entity,
  cafeName = 'Cafe Qasim',
  origin = DEFAULT_PUBLIC_ORIGIN,
  includeJsRedirect = false,
}) {
  const cleanOrigin = String(origin || DEFAULT_PUBLIC_ORIGIN).replace(/\/+$/, '');
  const sharePath = `/share/${type}/${id}`;
  const shareUrl = `${cleanOrigin}${sharePath}`;
  const targetPath = entity ? `/?${type}=${id}` : `/#${type === 'deal' ? 'deals' : 'menu'}`;

  const priceText = entity ? formatShareRs(entity.price) : '';
  const title = entity
    ? `${entity.name} — ${priceText} | ${cafeName}`
    : `${cafeName} Sadiqabad | Fresh Menu & Deals`;
  const description = entity
    ? `${entity.description} (${entity.categoryName} • ${priceText}) — ${cafeName} Sadiqabad se taza order karein.`
    : `${cafeName} Mazhar Farid Colony, Sadiqabad — Garam Garam Paratha, Karahi, BBQ aur Fresh Chai.`;
  const imageUrl = resolveAbsoluteShareUrl(entity?.imagePath || '/images/hero.jpg', cleanOrigin);

  const safeTitle = escapeHtml(title);
  const safeDesc = escapeHtml(description);
  const safeImage = escapeHtml(imageUrl);
  const safeShareUrl = escapeHtml(shareUrl);
  const safeCafe = escapeHtml(cafeName);
  const safeTargetPath = escapeHtml(targetPath);
  const safeImageAlt = escapeHtml(entity ? `${entity.name} — ${cafeName}` : cafeName);

  const jsRedirectSnippet = includeJsRedirect
    ? `\n    <script>window.location.replace(${JSON.stringify(targetPath)});</script>`
    : '';

  const productMetaSnippet = entity
    ? `\n    <meta property="product:price:amount" content="${escapeHtml(String(Math.round(entity.price)))}" />\n    <meta property="product:price:currency" content="PKR" />`
    : '';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeTitle}</title>
    <meta name="description" content="${safeDesc}" />
    <link rel="canonical" href="${safeShareUrl}" />
    <meta property="og:site_name" content="${safeCafe}" />
    <meta property="og:type" content="product" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:url" content="${safeShareUrl}" />
    <meta property="og:image" content="${safeImage}" />
    <meta property="og:image:secure_url" content="${safeImage}" />
    <meta property="og:image:alt" content="${safeImageAlt}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="800" />${productMetaSnippet}
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDesc}" />
    <meta name="twitter:image" content="${safeImage}" />${jsRedirectSnippet}
  </head>
  <body style="font-family:system-ui,-apple-system,sans-serif;background:#faf7f4;color:#1c1917;margin:0;padding:24px;display:flex;justify-content:center;">
    <main style="max-width:460px;width:100%;background:#ffffff;border:1px solid #e7ded5;border-radius:18px;overflow:hidden;box-shadow:0 8px 24px rgba(0,0,0,0.06);">
      <img src="${safeImage}" alt="${safeImageAlt}" style="width:100%;height:260px;object-fit:cover;display:block;" />
      <div style="padding:20px;">
        <div style="font-size:12px;font-weight:800;color:#c2410c;text-transform:uppercase;letter-spacing:0.05em;">${safeCafe}${entity ? ` • ${escapeHtml(entity.categoryName)}` : ''}</div>
        <h1 style="margin:6px 0 8px;font-size:22px;line-height:1.25;">${entity ? escapeHtml(entity.name) : safeCafe}</h1>
        <p style="margin:0 0 14px;font-size:14px;line-height:1.5;color:#57534e;">${safeDesc}</p>
        ${entity ? `<div style="font-size:20px;font-weight:900;color:#c2410c;margin-bottom:16px;">${escapeHtml(priceText)}</div>` : ''}
        <a href="${safeTargetPath}" style="display:block;text-align:center;background:#ea580c;color:#ffffff;font-weight:800;text-decoration:none;padding:13px 18px;border-radius:12px;">${safeCafe} par Order Karein →</a>
      </div>
    </main>
  </body>
</html>
`;
}

async function tryFetchStaticShareHtml(type, id, requestUrl, env) {
  if (!env || !env.ASSETS || typeof env.ASSETS.fetch !== 'function') return null;
  try {
    const assetUrl = new URL(`/share/${type}/${id}/index.html`, requestUrl);
    const assetRes = await env.ASSETS.fetch(new Request(assetUrl.toString()));
    if (!assetRes || !assetRes.ok) return null;
    const html = await assetRes.text();
    // Distinguish pre-generated product/deal OG page from SPA fallback index.html
    if (!html.includes('<meta property="og:type" content="product"')) {
      return null;
    }
    return html;
  } catch {
    return null;
  }
}

export async function handleShareRequest(request, env = {}, options = {}) {
  const url = new URL(request.url);
  const parsed = parseSharePath(url.pathname);
  if (!parsed) return null;

  const isLocalHost = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  const requestOrigin = isLocalHost
    ? url.origin
    : url.origin.replace(/^http:\/\//i, 'https://');
  const origin = options.origin || requestOrigin || DEFAULT_PUBLIC_ORIGIN;

  const userAgent = request.headers.get('user-agent') || '';
  const forceOg = url.searchParams.get('og') === '1' || url.searchParams.get('preview') === '1';
  const isCrawlerOrPreview = isCrawlerUserAgent(userAgent) || forceOg;

  // If runtime Worker env lacks Supabase vars, check build-time pre-generated share HTML in ASSETS
  const hasRuntimeSupabase = Boolean(getSupabaseEnv(env));
  if (!hasRuntimeSupabase && env && env.ASSETS) {
    const staticHtml = await tryFetchStaticShareHtml(parsed.type, parsed.id, request.url, env);
    if (staticHtml) {
      if (isCrawlerOrPreview) {
        const jsFreeHtml = staticHtml.replace(/\s*<script>[\s\S]*?<\/script>/gi, '');
        return new Response(jsFreeHtml, {
          status: 200,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'public, max-age=300',
            'X-Share-Renderer': 'og-crawler-static-asset',
          },
        });
      }
      return new Response(null, {
        status: 302,
        headers: {
          Location: `${origin}/?${parsed.type}=${parsed.id}`,
          'Cache-Control': 'no-store',
        },
      });
    }
  }

  const { cafeName, entity } = await resolveShareEntity(parsed.type, parsed.id, env);

  if (isCrawlerOrPreview) {
    const html = buildShareHtml({
      type: parsed.type,
      id: parsed.id,
      entity,
      cafeName,
      origin,
      includeJsRedirect: false,
    });
    return new Response(html, {
      status: entity ? 200 : 404,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, max-age=300',
        'X-Share-Renderer': 'og-crawler-html',
      },
    });
  }

  const targetPath = entity ? `/?${parsed.type}=${parsed.id}` : `/#${parsed.type === 'deal' ? 'deals' : 'menu'}`;
  return new Response(null, {
    status: 302,
    headers: {
      Location: `${origin}${targetPath}`,
      'Cache-Control': 'no-store',
    },
  });
}


export async function handleReceiptShareRequest(request) {
  const url = new URL(request.url);
  if (url.pathname !== '/share/receipt') return null;

  const rawImageUrl = url.searchParams.get('image') || '';
  let imageUrl;
  try {
    imageUrl = new URL(rawImageUrl);
  } catch {
    return new Response('Invalid receipt image URL', { status: 400 });
  }

  if (
    imageUrl.protocol !== 'https:' ||
    imageUrl.hostname !== 'hriglxyiekowbtylcvdq.supabase.co' ||
    !imageUrl.pathname.startsWith('/storage/v1/object/sign/order-receipts/')
  ) {
    return new Response('Invalid receipt image URL', { status: 400 });
  }

  const userAgent = request.headers.get('user-agent') || '';
  const isCrawler = isCrawlerUserAgent(userAgent) || url.searchParams.get('og') === '1';
  if (!isCrawler) {
    return new Response(null, {
      status: 302,
      headers: {
        Location: imageUrl.toString(),
        'Cache-Control': 'no-store',
      },
    });
  }

  const pageUrl = url.toString();
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Cafe Qasim — Receipt</title>
<meta name="description" content="Cafe Qasim order receipt">
<meta property="og:type" content="website">
<meta property="og:title" content="Cafe Qasim — Receipt">
<meta property="og:description" content="Order receipt from Cafe Qasim">
<meta property="og:url" content="${escapeHtml(pageUrl)}">
<meta property="og:image" content="${escapeHtml(imageUrl.toString())}">
<meta property="og:image:secure_url" content="${escapeHtml(imageUrl.toString())}">
<meta property="og:image:type" content="image/png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Cafe Qasim — Receipt">
<meta name="twitter:image" content="${escapeHtml(imageUrl.toString())}">
</head>
<body><img src="${escapeHtml(imageUrl.toString())}" alt="Cafe Qasim receipt"></body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Share-Renderer': 'receipt-og',
    },
  });
}

export default {
  async fetch(request, env) {
    const receiptShareRes = await handleReceiptShareRequest(request);
    if (receiptShareRes) return receiptShareRes;
    const shareRes = await handleShareRequest(request, env);
    if (shareRes) return shareRes;
    if (env && env.ASSETS && typeof env.ASSETS.fetch === 'function') {
      return env.ASSETS.fetch(request);
    }
    return new Response('Not found', { status: 404 });
  },
};

