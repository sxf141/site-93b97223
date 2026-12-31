// After building dist: node --experimental-test-module-mocks tests/offline-checkout.mjs
import assert from 'node:assert/strict';
import {mock} from 'node:test';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';

const contract = JSON.parse(readFileSync('.shipsite/plan/offline-checkout.json','utf8'));
assert.equal(contract.offlineOnly,true);
const plans = contract.plans ?? [];
const vars = readFileSync('wrangler.toml','utf8').split('[env.preview.vars]')[1].split('\n[')[0];
const preview = Object.fromEntries([...vars.matchAll(/^([A-Z_]+) = "([^"]*)"$/gm)].map(([,k,v])=>[k,v]));
assert.equal(preview.SHIPSITE_ENVIRONMENT,'preview');
const origin = preview.WAFFO_PREVIEW_ORIGIN;
const calls = [], orders = [], clients = [], network = [];
const redirect = 'https://checkout-sandbox.waffo.ai/store/offline/checkout/fixture';
const keys = {PAYMENT_TEST_MERCHANT_ID:crypto.randomUUID(),PAYMENT_TEST_PRIVATE_KEY:crypto.randomUUID()};
globalThis.fetch = async url => { network.push(url); throw Error('Network disabled'); };
mock.module('@waffo/pancake-ts',{namedExports:{WaffoPancake:class {
  constructor(options) { clients.push(options); }
  checkout = {authenticated:{create: async options => {
    calls.push(structuredClone(options));
    return {checkoutUrl:redirect,sessionId:crypto.randomUUID()};
  }}};
}}});
const {default:worker} = await import('../worker.mjs');
let returning = true;
const DB = {
  prepare(sql) { return {bind(...values) { return {
    first: async () => {
      if (sql.includes('FROM shipsite_sessions')) return {user_sub:'local',user_email:'local@example.invalid',expires_at:new Date(Date.now()+60000).toISOString()};
      if (sql.includes('FROM billing_subscriptions')) return returning ? {tier:'regular'} : null;
      throw Error(sql);
    },
    run: async () => { if (sql.includes('INSERT INTO billing_orders')) orders.push(values); }
  }; }}; },
  batch: async () => []
};
const env = {...preview,...keys,DB};
const request = (path,bindings=env) => worker.fetch(new Request(new URL(path,origin),{headers:{cookie:'shipsite_session=local'}}),bindings,{});
const status = async bindings => (await request('/api/pay/status',bindings)).json();
async function reject(path,bindings=env,unavailable=false) {
  const before = [calls.length,orders.length,clients.length];
  const response = await request(path,bindings);
  assert.deepEqual([calls.length,orders.length,clients.length],before,`Unexpected checkout: ${path}`);
  assert.equal(response.status,unavailable ? 302 : 400,path);
  const reason = unavailable ? 'unavailable' : (await response.json()).error;
  if (unavailable) assert.equal(response.headers.get('location'),'/pricing/?checkout=unavailable');
  else assert.equal(reason, /[?&](interval|period|billing_period)=/.test(path) ? 'wrong_interval' : 'unknown_plan');
  const missing = Object.keys(env).find(key=>bindings[key]===undefined);
  console.log('PASS reject',path,missing ? `without ${missing}` : '',response.status,reason,'no order or provider call');
}
for (const id of ['unknown','free','constructor','']) await reject('/api/pay/checkout?plan='+id);
await reject('/api/pay/checkout');
if (plans.length) {
  const state = await status(env);
  assert.equal(state.mode,'test');
  assert.equal(state.ready,true);
  assert.equal(state.eligible,true);
  const productKey = id => 'WAFFO_PRODUCT_'+id.toUpperCase().replaceAll('-','_');
  assert.deepEqual(state.products.sort(),plans.map(p=>preview[productKey(p.planId)]).sort());
  const paths = new Map();
  const browser = await chromium.launch();
  try {
    for (const width of [390,1440]) {
      const page = await browser.newPage({viewport:{width,height:900},serviceWorkers:'block'});
      await page.route('**/*',route=>{
        const url = new URL(route.request().url());
        if (url.origin!==origin) return route.abort();
        if (url.pathname==='/api/pay/checkout') return route.fulfill({status:204});
        if (url.pathname==='/api/pay/status') return route.fulfill({json:state});
        if (url.pathname==='/pricing/') return route.fulfill({path:'dist/pricing/index.html'});
        if (url.pathname.startsWith('/_next/static/')) return route.fulfill({path:'dist'+url.pathname});
        return route.abort();
      });
      await page.goto(origin+'/pricing/');
      page.setDefaultTimeout(5000);
      for (const period of ['month','year','month']) {
        await page.locator(`label:has(input[name=ss-billing][value=${period}])`).click({timeout:3000});
        const links = await page.locator('a[data-shipsite-checkout]:visible').evaluateAll(nodes=>nodes.map(a=>({id:a.dataset.product,href:a.href,period:a.closest('[data-billing]').dataset.billing})));
        assert.deepEqual(links.map(l=>l.id).sort(),plans.filter(p=>p.interval===period).map(p=>p.planId).sort());
        for (const link of links) {
          const url = new URL(link.href);
          assert.equal(link.period,period);
          assert.equal(url.origin,origin);
          assert.equal(url.pathname,'/api/pay/checkout');
          assert.deepEqual(url.searchParams.getAll('plan'),[link.id]);
          assert.equal(url.searchParams.get('offer'),link.id);
          const plan = plans.find(p=>p.planId===link.id);
          const label = `Get ${link.id.startsWith('regular')?'Repeat':'Batch'}${period==='year'?' yearly':''}`;
          const button = page.getByRole('link',{name:label,exact:true});
          assert.equal(await button.getAttribute('data-product'),link.id);
          const [click] = await Promise.all([
            page.waitForRequest(r=>r.isNavigationRequest() && r.url()===link.href),
            button.click({noWaitAfter:true})
          ]);
          assert.equal(click.method(),'GET');
          const target = new URL(click.url());
          paths.set(link.id,target.pathname+target.search);
          console.log('PASS click',width,period,label,'->',paths.get(link.id));
          await verify(plan);
        }
      }
      await page.close();
    }
  } finally { await browser.close(); }
  async function verify({planId,interval,amountUsd},intro=false) {
    returning = !intro;
    const n = calls.length;
    const response = await request(paths.get(planId));
    assert.equal(response.status,302);
    assert.equal(response.headers.get('location'),redirect);
    assert.equal(calls.length,n+1);
    assert.deepEqual(clients[n],{merchantId:keys.PAYMENT_TEST_MERCHANT_ID,privateKey:keys.PAYMENT_TEST_PRIVATE_KEY});
    const options = calls[n], product = preview[productKey(planId)];
    assert.equal(options.productId,product);
    assert.equal(options.storeId,preview.WAFFO_STORE_ID);
    assert.equal(options.currency,'USD');
    assert.equal(options.metadata.shipsite_tier_id,planId);
    assert.equal(options.metadata.shipsite_project_id,preview.SHIPSITE_PROJECT_ID);
    assert.equal(options.successUrl,origin+'/api/pay/return?ref='+options.orderMerchantExternalId);
    assert.equal(options.couponId,intro ? preview.WAFFO_COUPON_REGULAR : undefined);
    assert.deepEqual(orders[n].slice(0,10),[options.orderMerchantExternalId,preview.SHIPSITE_PROJECT_ID,preview.WAFFO_STORE_ID,'test','local',product,planId,interval,'USD',intro ? 450 : amountUsd*100]);
    assert.equal(orders.length,n+1);
    console.log('PASS mock',planId,interval,productKey(planId),orders[n][9],'USD cents',intro?'intro':'standard');
  }
  const regular = plans.find(p=>p.planId==='regular');
  if (regular) await verify(regular,true);
  for (const key of Object.keys(keys)) {
    const missing = {...env,[key]:undefined};
    assert.equal((await status(missing)).ready,false);
    await reject(paths.get(plans[0].planId),missing,true);
  }
  for (const {planId,interval} of plans) {
    const missing = {...env,[productKey(planId)]:undefined};
    assert.equal((await status(missing)).ready,false);
    await reject(paths.get(planId),missing,true);
    for (const key of ['interval','period','billing_period']) {
      await reject(paths.get(planId)+'&'+key+'='+(interval==='month'?'year':'month'));
    }
    await reject(paths.get(planId)+'&interval='+interval+'&interval=week');
  }
}
assert.equal(network.length,0);
console.log('Offline checkout checks passed; zero network calls');
