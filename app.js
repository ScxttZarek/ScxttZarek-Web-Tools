"use strict";
const $=id=>document.getElementById(id),nav=$("nav"),panel=$("panel");
const field=(id,label,entry)=>`<label for="${id}">${label}</label>${entry}`;
const text=(id,label,value="")=>field(id,label,`<textarea id="${id}">${value}</textarea>`);
const input=(id,label,type,value="")=>field(id,label,`<input id="${id}" type="${type}" value="${value}">`);
const btn=(id,label)=>`<button id="${id}">${label}</button>`;
const output='<p id="error" role="status"></p><pre id="out" aria-label="Resultado"></pre>';
const value=id=>$(id).value;
let cleanup=()=>{};
function show(x){$("out").textContent=typeof x==="string"?x:JSON.stringify(x,null,2);}
function action(fn){return async()=>{const error=$("error");try{error.textContent="";await fn();}catch(e){if(error.isConnected)error.textContent=e.message||String(e);}};}
function bind(id,fn){$(id).onclick=action(fn);}
function template(title,desc,markup){panel.innerHTML=`<h2>${title}</h2><p>${desc}</p>${markup}`;}
function download(url,name){const a=document.createElement("a");a.href=url;a.download=name;a.click();}
const tools=[
["image","Image Compressor","Comprime JPEG, PNG ou WebP localmente.",()=>{
 template("Image Compressor","Redimensione e escolha a qualidade da imagem.",input("file","Imagem","file")+input("width","Maior lado (px)","number","1600")+input("quality","Qualidade de 0 a 100","number","80")+field("format","Formato",'<select id="format"><option value="image/webp">WebP</option><option value="image/jpeg">JPEG</option><option value="image/png">PNG</option></select>')+'<div class="actions">'+btn("run","Comprimir")+'</div>'+output+'<canvas id="canvas" hidden></canvas><div id="download"></div>');
 $("file").accept="image/png,image/jpeg,image/webp";
 let generation=0,url=null;function clearImage(){generation++;if(url){URL.revokeObjectURL(url);url=null;}$("canvas").hidden=true;$("download").replaceChildren();show("");}
 $("file").onchange=clearImage;cleanup=()=>{generation++;if(url)URL.revokeObjectURL(url);};
 bind("run",async()=>{clearImage();const my=generation,file=$("file").files[0],quality=Number(value("quality")),width=Number(value("width")),format=value("format");
 if(!file||!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>25*1024*1024)throw Error("Escolha JPEG, PNG ou WebP até 25 MiB.");
 if(!Number.isInteger(width)||width<1||width>4096||quality<0||quality>100||!Number.isFinite(quality))throw Error("Dimensões ou qualidade inválidas.");
 const bitmap=await createImageBitmap(file);if(my!==generation){bitmap.close();return;}
 const canvas=$("canvas");try{const size=Toolkit.imageSize(bitmap.width,bitmap.height,width);canvas.width=size.width;canvas.height=size.height;
 const ctx=canvas.getContext("2d");if(format==="image/jpeg"){ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);}ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);}finally{bitmap.close();}
 const blob=await new Promise(r=>canvas.toBlob(r,format,quality/100));if(my!==generation)return;if(!blob)throw Error("Não foi possível codificar a imagem.");
 if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(blob);canvas.hidden=false;
 show(`${file.size} bytes → ${blob.size} bytes | ${canvas.width} × ${canvas.height} px${blob.size>=file.size?" (a saída não ficou menor)":""}${blob.type!==format?" | formato alternativo: "+blob.type:""}`);
 const a=document.createElement("a");a.className="download";a.href=url;a.download="imagem."+blob.type.split("/")[1].replace("jpeg","jpg");a.textContent="Baixar imagem";$("download").append(a);
 });
}],
["qr","QR Code Generator","Gera códigos QR sem serviços externos.",()=>{
 template("QR Code Generator","Texto ou URL (até 1000 bytes).",text("data","Conteúdo")+ '<div class="actions">'+btn("run","Gerar QR")+btn("save","Baixar PNG")+'</div>'+output+'<canvas id="canvas" hidden></canvas>');
 $("data").oninput=()=>{$("canvas").hidden=true;show("");};
 bind("run",()=>{$("canvas").hidden=true;show("");const m=Toolkit.qr(value("data")),canvas=$("canvas"),size=6;canvas.width=canvas.height=(m.length+8)*size;let ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle="#000";m.forEach((row,y)=>row.forEach((v,x)=>{if(v)ctx.fillRect((x+4)*size,(y+4)*size,size,size);}));canvas.hidden=false;show(m.length+" × "+m.length+" módulos");});
 bind("save",()=>{if($("canvas").hidden)throw Error("Gere um QR primeiro.");download($("canvas").toDataURL("image/png"),"qrcode.png");});
}],
["password","Password Generator","Senhas geradas com aleatoriedade criptográfica.",()=>{
 template("Password Generator","Escolha tamanho e tipos de caracteres.",input("length","Comprimento","number","20")+'<div class="options">'+["Minúsculas","Maiúsculas","Números","Símbolos"].map((v,i)=>`<label><input type="checkbox" id="g${i}" checked>${v}</label>`).join("")+'</div><div class="actions">'+btn("run","Gerar senha")+'</div>'+output);
 bind("run",()=>show(Toolkit.password(Number(value("length")),["abcdefghijklmnopqrstuvwxyz","ABCDEFGHIJKLMNOPQRSTUVWXYZ","0123456789","!@#$%&*-_+="].filter((_,i)=>$("g"+i).checked))));
}],
["json","JSON Formatter","Formata e valida JSON.",()=>{
 template("JSON Formatter","Cole JSON para validar e organizar.",text("data","JSON",'{"hello":"world"}')+'<div class="actions">'+btn("run","Formatar")+'</div>'+output);
 bind("run",()=>show(Toolkit.json(value("data"))));
}],
["color","Color Picker","Converte HEX, RGB e HSL.",()=>{
 template("Color Picker","Escolha uma cor ou informe HEX, RGB ou HSL.",input("picker","Cor","color","#fb923c")+input("hex","HEX, RGB ou HSL","text","#fb923c")+'<div class="actions">'+btn("run","Converter")+'</div>'+output);
 $("picker").oninput=()=>{$("hex").value=value("picker");show(Toolkit.rgb(value("picker")));};bind("run",()=>{const c=Toolkit.rgb(value("hex"));$("picker").value=c.hex;show(c);});
}],
["base64","Base64 Tool","Codificação e decodificação UTF-8.",()=>{
 template("Base64 Tool","Base64 não é criptografia.",text("data","Texto ou Base64")+'<div class="actions">'+btn("encode","Codificar")+btn("decode","Decodificar")+'</div>'+output);
 bind("encode",()=>show(Toolkit.encode(value("data"))));bind("decode",()=>show(Toolkit.decode(value("data"))));
}],
["regex","Regex Tester","Testa expressões regulares com limite de tempo.",()=>{
 template("Regex Tester","Informe o padrão sem barras; flags opcionais.",input("pattern","Padrão","text","[a-z]+")+input("flags","Flags","text","gi")+text("data","Texto","Hello 42 world")+'<div class="actions">'+btn("run","Testar")+'</div>'+output);
 let worker=null,timer=null;cleanup=()=>{worker?.terminate();clearTimeout(timer);};
 bind("run",()=>{worker?.terminate();clearTimeout(timer);show("");if(location.protocol==="file:")throw Error("Abra por http://localhost usando python -m http.server 8000.");
 worker=new Worker("regex-worker.js");let active=worker;timer=setTimeout(()=>{active.terminate();$("error").textContent="Expressão interrompida após 1 segundo.";},1000);
 active.onmessage=({data})=>{clearTimeout(timer);active.terminate();if(data.error)$("error").textContent=data.error;else show(data.result);};
 active.onerror=()=>{clearTimeout(timer);active.terminate();$("error").textContent="Erro no worker.";};active.postMessage({pattern:value("pattern"),flags:value("flags"),text:value("data")});});
}],
["diff","Text Compare","Compara linhas e mostra adições e remoções.",()=>{
 template("Text Compare","Até 400 linhas por entrada.",'<div class="cols">'+text("left","Texto original")+text("right","Texto modificado")+'</div><div class="actions">'+btn("run","Comparar")+'</div>'+output);
 bind("run",()=>show(Toolkit.diff(value("left"),value("right"))));
}],
["units","Unit Converter","Converte comprimento, massa, tempo e temperatura.",()=>{
 template("Unit Converter","Escolha categoria e unidades.",field("category","Categoria",'<select id="category"><option value="length">Comprimento</option><option value="mass">Massa</option><option value="time">Tempo</option><option value="temperature">Temperatura</option></select>')+input("amount","Valor","number","1")+'<div class="cols">'+field("from","De",'<select id="from"></select>')+field("to","Para",'<select id="to"></select>')+'</div><div class="actions">'+btn("run","Converter")+'</div>'+output);
 function update(){for(const id of ["from","to"]){$(id).replaceChildren(...Object.keys(Toolkit.units[value("category")]).map(x=>new Option(x,x)));}$("to").selectedIndex=1;}
 $("category").onchange=update;update();bind("run",()=>show(String(Toolkit.convert(value("amount"),value("category"),value("from"),value("to")))));
}],
["pomodoro","Pomodoro","Cronômetro de foco com pausa e reinício.",()=>{
 template("Pomodoro","Defina a duração da sessão.",input("minutes","Minutos","number","25")+'<div id="clock" aria-live="off">25:00</div><div class="actions">'+btn("start","Iniciar")+btn("pause","Pausar")+btn("reset","Reiniciar")+'</div>'+output);
 let remain=1500,end=0,interval=null;
 function render(){const s=end?Toolkit.remaining(end,Date.now()):remain;$("clock").textContent=String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");if(end&&!s){remain=0;end=0;clearInterval(interval);show("Sessão concluída!");}}
 function reset(){let m=Number(value("minutes"));if(!Number.isInteger(m)||m<1||m>180)throw Error("Escolha de 1 a 180 minutos.");clearInterval(interval);remain=m*60;end=0;show("");render();}
 $("minutes").onchange=action(reset);bind("reset",reset);bind("start",()=>{if(end)return;if(remain<=0)reset();end=Date.now()+remain*1000;interval=setInterval(render,200);render();});
 bind("pause",()=>{if(end){remain=Toolkit.remaining(end,Date.now());end=0;clearInterval(interval);render();}});cleanup=()=>clearInterval(interval);
}]
];
function activate(id){cleanup();cleanup=()=>{};const selected=tools.find(t=>t[0]===id)||tools[0];[...nav.children].forEach(b=>{const active=b.dataset.id===selected[0];b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active));});selected[3]();}
for(const [id,label] of tools){const el=document.createElement("button");el.textContent=label;el.dataset.id=id;el.onclick=()=>activate(id);nav.append(el);}
activate(tools[0][0]);
