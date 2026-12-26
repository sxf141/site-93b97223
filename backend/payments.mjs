import { WaffoPancake } from '@waffo/pancake-ts';

const liveProducts = {
  regular: 'PROD_4QVg2bwSQF76CC8DuvD6JE', 'regular-year': 'PROD_1BSdh5iYPN75SmrHyX6FOr',
  batch: 'PROD_6DmRftuXzaHzRFNd4UfF3o', 'batch-year': 'PROD_1JJmdXnRoj8lmqMB3JVLBj'
};
const testProducts = {
  regular: 'PROD_6ssIpUxWEXPF2puWbuBGTd', 'regular-year': 'PROD_2e57FHDKsoOAdgGmp0qawK',
  batch: 'PROD_53h1QEVeaBjTPaTp80wwki', 'batch-year': 'PROD_3kJ7dtAoCwr0HJRYn7FXQr'
};
export function billing(env) {
  const live = env.SHIPSITE_ENVIRONMENT === 'production';
  const merchantId = live ? env.PAYMENT_MERCHANT_ID : env.PAYMENT_TEST_MERCHANT_ID;
  const privateKey = live ? env.PAYMENT_PRIVATE_KEY : env.PAYMENT_TEST_PRIVATE_KEY;
  const products = live ? liveProducts : testProducts;
  const keysBound = Boolean(merchantId && privateKey);
  const ready = keysBound && Boolean(env.WAFFO_STORE_ID && env.SHIPSITE_PROJECT_ID) && env.WAFFO_CHECKOUT_APPROVED === 'true';
  const status = {keysBound, ready, mode: !ready ? 'setup' : live ? 'live' : 'test', project: env.SHIPSITE_PROJECT_ID, products: Object.values(products)};
  return {live, products, status, couponId: live ? 'CPN_6CSmgX4CoJ7lwB72oBrwVJ' : 'CPN_7OvtcqA8bb2NA5TzxdfobX', client: () => new WaffoPancake({merchantId, privateKey})};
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
