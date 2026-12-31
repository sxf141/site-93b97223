import { WaffoPancake } from '@waffo/pancake-ts';

const liveProducts = {
  regular: 'PROD_4QVg2bwSQF76CC8DuvD6JE', 'regular-year': 'PROD_1BSdh5iYPN75SmrHyX6FOr',
  batch: 'PROD_6DmRftuXzaHzRFNd4UfF3o', 'batch-year': 'PROD_1JJmdXnRoj8lmqMB3JVLBj'
};
const testProducts = {
  regular: 'PROD_6ssIpUxWEXPF2puWbuBGTd', 'regular-year': 'PROD_2e57FHDKsoOAdgGmp0qawK',
  batch: 'PROD_53h1QEVeaBjTPaTp80wwki', 'batch-year': 'PROD_3kJ7dtAoCwr0HJRYn7FXQr'
};
// Test checkout uses the verified preview origin and sandbox catalog only.
// Preview requires a signed-in buyer. Respect a narrower tester list when configured.
export function billing(env, request, session) {
  const live = env.SHIPSITE_ENVIRONMENT === 'production';
  const merchantId = live ? env.PAYMENT_MERCHANT_ID : env.PAYMENT_TEST_MERCHANT_ID;
  const privateKey = live ? env.PAYMENT_PRIVATE_KEY : env.PAYMENT_TEST_PRIVATE_KEY;
  const products = live ? liveProducts : {
    regular: env.WAFFO_PRODUCT_REGULAR, 'regular-year': env.WAFFO_PRODUCT_REGULAR_YEAR,
    batch: env.WAFFO_PRODUCT_BATCH, 'batch-year': env.WAFFO_PRODUCT_BATCH_YEAR
  };
  const keysBound = Boolean(merchantId && privateKey);
  const url = request && new URL(request.url);
  const previewOrigin = env.SHIPSITE_ENVIRONMENT === 'preview' && url?.protocol === 'https:' &&
    url.origin === env.WAFFO_PREVIEW_ORIGIN && !url.hostname.endsWith('.shipsite-preview.dev');
  const testers = env.WAFFO_TESTER_SUBJECTS;
  const tester = !!session?.sub && (testers === undefined ||
    (typeof testers === 'string' && testers.split(',').some(id => id.trim() === session.sub)));
  const catalog = env.SHIPSITE_ENVIRONMENT === 'preview' && env.WAFFO_TEST_CATALOG_VERIFIED === 'true' &&
    env.SHIPSITE_PROJECT_ID === 'prj_2ff87fe8-688' && env.WAFFO_STORE_ID === 'STO_082uNn7DiOz73DEpIpP1tZ' &&
    env.WAFFO_COUPON_REGULAR === 'CPN_7OvtcqA8bb2NA5TzxdfobX' && Object.keys(testProducts).every(k => products[k] === testProducts[k]);
  const approved = env.WAFFO_CHECKOUT_APPROVED === 'true';
  const ready = keysBound && Boolean(env.WAFFO_STORE_ID && env.SHIPSITE_PROJECT_ID) &&
    (live ? approved : catalog && (!request || previewOrigin) && URL.canParse(env.WAFFO_PREVIEW_ORIGIN) &&
      new URL(env.WAFFO_PREVIEW_ORIGIN).origin === env.WAFFO_PREVIEW_ORIGIN &&
      env.WAFFO_PREVIEW_ORIGIN.startsWith('https:') && !env.WAFFO_PREVIEW_ORIGIN.endsWith('.shipsite-preview.dev'));
  const eligible = ready && (live || (previewOrigin && tester));
  const status = {keysBound, ready, checkoutReady: ready, mode: !keysBound ? 'setup' : live ? 'live' : 'test', project: env.SHIPSITE_PROJECT_ID,
    products: live || catalog ? Object.values(products) : [], ...(live ? {} : {eligible})};
  return {live, products, status, eligible, couponId: live ? 'CPN_6CSmgX4CoJ7lwB72oBrwVJ' : env.WAFFO_COUPON_REGULAR, client: () => new WaffoPancake({merchantId, privateKey})};
}

export async function subscription(env, buyer) {
  return env.DB.prepare('SELECT tier,paid_until FROM billing_subscriptions WHERE buyer=? ORDER BY paid_until DESC LIMIT 1').bind(buyer).first();
}

export function checkoutOptions(env, session, tier, previous, origin) {
  const {products, couponId} = billing(env);
  if (!Object.hasOwn(products, tier)) throw new Error('Unknown tier');
  return {
    storeId: env.WAFFO_STORE_ID, productId: products[tier], currency: 'USD',
    buyerIdentity: session.sub, customerEmail: session.email,
    successUrl: origin + '/api/pay/return',
    metadata: {shipsite_project_id: env.SHIPSITE_PROJECT_ID, shipsite_tier_id: tier},
    ...(tier === 'regular' && !previous ? {couponId} : {})
  };
}
