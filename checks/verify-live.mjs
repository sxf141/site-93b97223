import { chromium,webkit } from 'playwright';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const url=new URL(process.env.SHIPSITE_URL),engine=process.env.SHIPSITE_BROWSER||'chromium';
const browser=await ({chromium,webkit})[engine].launch();
const report={controls:[],downloads:[],overflow:[],consoleErrors:[],failedRequests:[]};
function check(name,ok,detail=''){report.controls.push({name,ok:!!ok,detail});assert.ok(ok,name+': '+detail)}
try{for (const width of [1440,390]){
 const phone=width===390;
 const page=await browser.newPage({viewport:{width,height:phone?844:900},hasTouch:phone,isMobile:phone,acceptDownloads:true});
 page.setDefaultTimeout(9000);
 if(phone)await page.addInitScript(()=>{delete Navigator.prototype.gpu});
 page.on('console',m=>{if(m.type()==='error'&&!/\[Report Only\]|delivered in report-only mode/i.test(m.text()))report.consoleErrors.push(m.text())});
 page.on('pageerror',e=>report.consoleErrors.push(e.message));
 page.on('response',r=>{if(r.url().startsWith(url.origin)&&r.status()>=400)report.failedRequests.push([r.url(),r.status()])});
 page.on('requestfailed',r=>{if(r.url().startsWith(url.origin))report.failedRequests.push([r.url(),r.failure()?.errorText])});
 const $=s=>page.locator(s),overflow=async()=>{if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))report.overflow.push(page.url()+':'+width)};
 await page.goto(url.href);await page.waitForTimeout(500);await overflow();
 const field=k=>$(`[data-tool-input="${k}"]`),run=$('[data-tool-run]'),result=$('[data-tool-output]');
 check('incomplete form',await run.getAttribute('aria-disabled')==='true');
 await field('seller').fill('Büro Küste & Partner');await $('button[data-shipsite-sample]').click();await result.waitFor();
 check('sample', (await result.innerText()).includes('714.00'));await overflow();await $('.sample-note button').click();
 check('restore',await field('seller').inputValue()==='Büro Küste & Partner');
 for(const [i,fields] of [{street:'Kanalstraße 12',postcode:'20457',city:'Hamburg'},{buyer:'Raumwerk GmbH',buyerStreet:'Venloer Straße 35',buyerPostcode:'50672',buyerCity:'Köln',reference:'AP-NORD'},{description:'Editorial layout for annual report',quantity:'7.5',price:'120',vat:'19'},{number:'BK-2026-045',date:'2026-12-19',payment:'Within 30 days'}].entries()){
 for(const [k,v] of Object.entries(fields))await field(k).fill(v);
 check('step '+i,await run.getAttribute('aria-disabled')==='false');await overflow();if(!phone)check('action visible',await run.evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight));await run.click();}
 await result.waitFor();check('total',(await result.innerText()).includes('1071.00'));await overflow();
 if(!phone)check('result above fold',await result.evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight));
 for(const [i,type] of ['UBL','CII','PDF'].entries()){
 const [file]=await Promise.all([page.waitForEvent('download'),$('.invoice-result .invoice-actions button').nth(i).click()]);
 const buf=await readFile(await file.path()),text=buf.toString();const ok=buf.length>800&&(i===2?text.startsWith('%PDF')&&text.includes('%%EOF'):text.startsWith('<')&&text.includes(i?'CrossIndustryInvoice':'<Invoice')&&text.includes('1071.00')&&text.includes('BK-2026-045')&&text.includes('AP-NORD'));
 report.downloads.push({name:file.suggestedFilename(),type,ok,bytes:buf.length});assert.ok(ok,type)}
 await $('.invoice-steps button').nth(2).click();await field('quantity').fill('2');await run.click();await field('payment').press('Enter');await result.waitFor();check('adjust',(await result.innerText()).includes('285.60'));
 await $('.invoice-result .invoice-actions button').first().click();await $('.sample-note button').click();check('clear',!(await field('seller').inputValue()));
 for(const route of ['e-rechnung-pruefen','pricing','contact']){
 await page.waitForLoadState("networkidle");await page.waitForTimeout(1200);await page.goto(new URL('/'+route+'/',url).href);await page.waitForTimeout(450);await overflow();
 if(route==='pricing'){const tabs=$('input[type=radio]');for(const i of [1,0]){const radio=tabs.nth(i);await radio.evaluate(el=>el.labels[0].click());check('period '+i,await radio.isChecked());await overflow()}}
 if(route==='contact'){await $('input[name=email]').fill('qa@example.com');await $('textarea[name=message]').fill('QA: testing the contact form for invoice support. No reply needed.');await $('[data-shipsite-contact] button').click();await page.waitForFunction(()=>document.querySelector('[data-shipsite-status]')?.textContent?.match(/saved|received|stored|thank|sent/i));check('support',true,await $('[data-shipsite-status]').innerText())}}
 await page.waitForLoadState("networkidle");await page.waitForTimeout(1200);await page.close();}}
catch(e){report.controls.push({name:'flow',ok:false,detail:String(e).slice(0,360)})}finally{await browser.close()}
console.log('VERIFY_LIVE '+JSON.stringify(report));if(report.controls.some(c=>!c.ok)||report.overflow.length||report.consoleErrors.length||report.failedRequests.length)process.exitCode=1;
