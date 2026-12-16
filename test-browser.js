const {chromium,firefox,webkit}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),os=require("node:os"),http=require("node:http");
const root=__dirname, work=fs.mkdtempSync(path.join(os.tmpdir(),"webtools-"));
const MIME={".html":"text/html",".css":"text/css",".js":"text/javascript"};
const server=http.createServer((req,res)=>{const name=req.url==="/"?"/index.html":req.url;const f=path.resolve(root,"."+name);if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}res.setHeader("Content-Type",MIME[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(res);});
(async()=>{
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const name=process.env.BROWSER||"chromium",engine={chromium,firefox,webkit}[name];
if(!engine)throw Error("Unknown browser");
const browser=await engine.launch({headless:true,...(name==="chromium"?{executablePath:process.env.CHROMIUM_BIN||undefined,args:["--no-sandbox"]}:{})});
try{
const page=await browser.newPage({acceptDownloads:true,viewport:{width:1100,height:800}});
const errs=[];page.on("pageerror",e=>errs.push(e.message));
let external=[];page.on("request",r=>{if(!r.url().startsWith("http://127.0.0.1:")&&!r.url().startsWith("blob:"))external.push(r.url());});
await page.goto("http://127.0.0.1:"+server.address().port);assert.equal(await page.locator("nav button").count(),10);
const select=async id=>page.locator('nav button[data-id="'+id+'"]').click(), fill=async(id,x)=>page.locator("#"+id).fill(x), click=async id=>page.locator("#"+id).click(), out=async()=>page.locator("#out").innerText();
const check=msg=>console.log("PASS "+msg);
await select("image");
const png=await page.evaluate(()=>{const c=document.createElement("canvas");c.width=400;c.height=200;const x=c.getContext("2d");x.fillStyle="#00ff00";x.fillRect(0,0,400,200);return c.toDataURL("image/png").split(",")[1];});
await page.locator("#file").setInputFiles({name:"sample.png",mimeType:"image/png",buffer:Buffer.from(png,"base64")});await fill("width","100");await click("run");await page.locator("#download a").waitFor();assert.match(await out(),/100 × 50/);assert.equal(await page.locator("#canvas").evaluate(e=>e.width),100);const [dl]=await Promise.all([page.waitForEvent("download"),page.locator("#download a").click()]);assert.match(dl.suggestedFilename(),/imagem\.(webp|png)$/);check("image resize + downloadable WebP or supported PNG fallback");
await fill("width","0");await click("run");assert.ok(await page.locator("#error").innerText());assert.equal(await page.locator("#download a").count(),0);assert.equal(await page.locator("#canvas").isVisible(),false);check("invalid resize clears previous download");
await fill("width","200");await page.locator("#file").setInputFiles({name:"invalid.png",mimeType:"image/png",buffer:Buffer.from("not an image")});await click("run");await page.waitForFunction(()=>document.querySelector("#error").textContent.length>0);assert.equal(await page.locator("#download a").count(),0);check("corrupt image");
await select("qr");await fill("data","https://example.com/fox");await click("run");assert.match(await out(),/módulos/);let qr=await page.locator("#canvas").evaluate(e=>e.toDataURL("image/png").split(",")[1]);if(process.env.QR_OUTPUT)fs.writeFileSync(process.env.QR_OUTPUT,Buffer.from(qr,"base64"));check("QR PNG generated");
await fill("data","");await click("run");assert.equal(await page.locator("#canvas").isVisible(),false);await click("save");assert.match(await page.locator("#error").innerText(),/primeiro/);check("QR stale output cannot download");
await select("password");await click("run");assert.equal((await out()).length,20);check("password");
await select("json");await click("run");assert.match(await out(),/"hello": "world"/);await fill("data","{");await click("run");assert.ok(await page.locator("#error").innerText());check("JSON + malformed input");
await fill("data",'{"id":900719925474099312345,"data":"<img src=x onerror=alert(1)>"}');await click("run");assert.match(await out(),/900719925474099312345/);assert.equal(await page.locator("#out img").count(),0);check("JSON precision and safely displayed HTML");
await select("color");await fill("hex","#00ff00");await click("run");assert.match(await out(),/rgb\(0, 255, 0\)/);check("color");
await fill("hex","hsl(240, 100%, 50%)");await click("run");assert.match(await out(),/#0000FF/);await fill("hex","rgb(256,0,0)");await click("run");assert.ok(await page.locator("#error").innerText());check("HSL input and invalid RGB");
await select("base64");await fill("data","Olá 🦊");await click("encode");const encoded=await out();await fill("data",encoded);await click("decode");assert.equal(await out(),"Olá 🦊");check("Base64 Unicode");
await select("regex");await click("run");await page.waitForFunction(()=>document.querySelector("#out").textContent.includes("world"));await fill("pattern","(a+)+$");await fill("data","a".repeat(50)+"!");await click("run");await page.waitForFunction(()=>document.querySelector("#error").textContent.includes("interrompida")||document.querySelector("#out").textContent==="[]",null,{timeout:5000});check("Regex pathological input resolves or times out safely");
await select("diff");await fill("left","a\nb");await fill("right","a\nc");await click("run");assert.match(await out(),/- b/);assert.match(await out(),/\+ c/);check("text comparison");
await select("units");await page.locator("#category").selectOption("temperature");await page.locator("#from").selectOption("F");await page.locator("#to").selectOption("C");await fill("amount","32");await click("run");assert.equal(await out(),"0");check("unit conversion");
await select("pomodoro");await fill("minutes","1");await click("reset");assert.equal(await page.locator("#clock").innerText(),"01:00");await click("start");await page.waitForFunction(()=>document.querySelector("#clock").textContent==="00:59",null,{timeout:5000});await click("pause");await click("reset");assert.equal(await page.locator("#clock").innerText(),"01:00");check("Pomodoro start/pause/reset");
await page.setViewportSize({width:390,height:844});
for(const id of ["image","qr","password","json","color","base64","regex","diff","units","pomodoro"]){await select(id);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),id);}
check("mobile layout across all ten tools");
assert.deepEqual(errs,[]);assert.deepEqual(external,[]);check("no uncaught errors or external requests");
}finally{await browser.close();server.close();fs.rmSync(work,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
