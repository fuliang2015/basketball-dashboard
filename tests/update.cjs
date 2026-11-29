const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const {chromium}=require('playwright');
const root=path.join(__dirname,'..'),out=process.env.QA_DIR||require('node:os').tmpdir();
const messages={},context={self:{addEventListener:(type,callback)=>messages[type]=callback,skipWaiting:()=>{context.activated++;return Promise.resolve();}},activated:0};
let installRequests=[];
context.URL=URL;context.Request=Request;context.self.location={href:'https://example.invalid/service-worker.js'};context.caches={open:async()=>({addAll:async requests=>{installRequests=requests;}})};
vm.runInNewContext(fs.readFileSync(path.join(root,'service-worker.js'),'utf8'),context);
messages.message({data:{type:'OTHER'},waitUntil:()=>{}});assert.equal(context.activated,0);
let waited=false;messages.message({data:{type:'ACTIVATE_UPDATE'},waitUntil:()=>waited=true});assert.equal(context.activated,1);assert(waited);
let reportedVersion;messages.message({data:{type:'GET_APP_VERSION'},ports:[{postMessage:value=>reportedVersion=value.version}]});assert.equal(reportedVersion,'basketball-journey-v2.7.4');
const server=http.createServer((req,res)=>{const p=path.join(root,req.url.split('?')[0]==='/'?'index.html':req.url.split('?')[0]);try{res.setHeader('Content-Type',p.endsWith('.html')?'text/html':p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':'application/octet-stream');res.end(fs.readFileSync(p))}catch{res.statusCode=404;res.end()}});
(async()=>{let install;messages.install({waitUntil:p=>install=p});await install;assert(installRequests.length>20);assert(installRequests.every(r=>r.cache==='reload'&&new URL(r.url).searchParams.get('app-version')===reportedVersion));assert(!installRequests.some(r=>new URL(r.url).pathname==='/update.html'));await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({channel:'msedge',headless:true});try{
const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>{
 if(!location.pathname.endsWith('/update.html'))return;
 localStorage.setItem('update-data-marker','preserved');
 const worker=new EventTarget();worker.state='installed';worker.postMessage=(message,ports)=>{if(message.type==='GET_APP_VERSION'){ports[0].postMessage({version:'basketball-journey-v2.7.4'});return;}sessionStorage.setItem('update-message',message.type);worker.state='activated';queueMicrotask(()=>worker.dispatchEvent(new Event('statechange')));};
 Object.defineProperty(navigator,'serviceWorker',{value:{register:async(_url,options)=>{if(new URLSearchParams(location.search).has('fail'))throw Error('Example network interruption.');sessionStorage.setItem('update-cache-mode',options.updateViaCache);return {waiting:worker,active:worker,update:async()=>{}};}}});
});
const base='http://127.0.0.1:'+server.address().port;
await page.goto(base+'/update.html?fail=1');assert.equal(await page.title(),'Update Basketball Journey');await page.locator('#update').click();await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Could not complete'));assert(await page.locator('#update').isEnabled());assert.equal(await page.evaluate(()=>localStorage.getItem('update-data-marker')),'preserved');assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
await page.goto(base+'/update.html');await page.screenshot({path:path.join(out,'update-entry-mobile.png')});await page.locator('#update').click();await page.waitForURL(base+'/?account=1');await page.waitForFunction(()=>document.getElementById('accountStatus').textContent.includes('Not signed in'));assert(await page.locator('#settings').isVisible());assert(await page.locator('#localRecordsNotice').isVisible());assert.equal(await page.evaluate(()=>sessionStorage.getItem('update-message')),'ACTIVATE_UPDATE');assert.equal(await page.evaluate(()=>sessionStorage.getItem('update-cache-mode')),'none');assert.equal(await page.evaluate(()=>localStorage.getItem('update-data-marker')),'preserved');assert.deepEqual(errors,[]);
console.log('PASS update: explicit worker activation, latest-worker check, failed update retry, preserved device storage, account entry, mobile layout. Browser plugin not available; existing Playwright/Edge workflow used.');
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exit(1)});
