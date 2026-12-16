(function(g){
"use strict";
const api = {};
api.json = (s) => {
  if(s.length>2e6)throw Error("JSON acima do limite de 2 milhões de caracteres.");
  JSON.parse(s); // validate grammar; don't reserialize numbers or duplicate keys
  const tokens=s.match(/"(?:[^"\\]|\\.)*"|[{}\[\],:]|[^\s{}\[\],:]+/g)||[];
  let depth=0,out="";
  const indent=()=> "  ".repeat(depth);
  for(let i=0;i<tokens.length;i++){
    const t=tokens[i], previous=tokens[i-1], next=tokens[i+1];
    if(t==="{"||t==="["){
      out+=t; depth++; if(depth>128)throw Error("JSON excede 128 níveis.");
      if(next!=="}"&&next!=="]")out+="\n"+indent();
    }else if(t==="}"||t==="]"){
      depth--; if(previous!=="{"&&previous!=="[")out+="\n"+indent();out+=t;
    }else if(t===",")out+=",\n"+indent();
    else if(t===":")out+=": ";
    else out+=t;
    if(out.length>8e6)throw Error("Saída formatada excede o limite.");
  }
  return out;
};
api.rgb = (s) => {
  s=s.trim();
  let hex, m=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
  let r,g,b;
  if(m){
    hex=m[1].length===3?[...m[1]].map(x=>x+x).join(""):m[1];
    [r,g,b]=[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16));
  }else if((m=/^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i.exec(s))){
    [r,g,b]=m.slice(1).map(Number);
    if([r,g,b].some(x=>x>255))throw Error("RGB deve estar entre 0 e 255.");
  }else if((m=/^hsl\(\s*(-?\d{1,6}(?:\.\d{1,6})?)\s*,\s*(\d{1,3}(?:\.\d{1,6})?)%\s*,\s*(\d{1,3}(?:\.\d{1,6})?)%\s*\)$/i.exec(s))){
    let [h,sat,l]=m.slice(1).map(Number);
    if(sat>100||l>100)throw Error("Saturação e luminosidade devem estar entre 0 e 100%.");
    h=((h%360)+360)%360; sat/=100;l/=100;
    const c=(1-Math.abs(2*l-1))*sat,x=c*(1-Math.abs((h/60)%2-1)),offset=l-c/2;
    const v=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];
    [r,g,b]=v.map(y=>Math.round((y+offset)*255));
  }else throw Error("Use HEX, rgb(0, 128, 255) ou hsl(210, 100%, 50%).");
  hex=[r,g,b].map(x=>x.toString(16).padStart(2,"0")).join("");
  const [a,c,d]=[r,g,b].map(v=>v/255), lo=Math.min(a,c,d), hi=Math.max(a,c,d), diff=hi-lo, l=(hi+lo)/2;
  let h=0,sat=0;
  if(diff){sat=diff/(1-Math.abs(2*l-1));h=hi===a?((c-d)/diff+6)%6:hi===c?(d-a)/diff+2:(a-c)/diff+4;h*=60;}
  return {hex:"#"+hex.toUpperCase(),rgb:`rgb(${r}, ${g}, ${b})`,hsl:`hsl(${Math.round(h)%360}, ${Math.round(sat*100)}%, ${Math.round(l*100)}%)`};
};
api.imageSize=(width,height,max)=>{
  if(![width,height,max].every(Number.isInteger)||width<1||height<1||max<1||max>4096||width*height>40e6)throw Error("Imagem inválida ou acima de 40 milhões de pixels.");
  const ratio=Math.min(1,max/Math.max(width,height));
  return {width:Math.max(1,Math.round(width*ratio)),height:Math.max(1,Math.round(height*ratio))};
};
api.encode = (str) => {
  if(str.length>2e6)throw Error("Texto muito grande.");
  const bytes=new TextEncoder().encode(str); if(bytes.length>2e6)throw Error("Texto muito grande.");
  let binary="";for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(binary);
};
api.decode = (str) => {
  str=str.trim(); if(str.length>3e6 || str.length%4!==0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(str))throw Error("Base64 inválido.");
  return new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(atob(str),c=>c.charCodeAt(0)));
};
function pick(n){
  const max=256-(256%n),a=new Uint8Array(1);do{crypto.getRandomValues(a);}while(a[0]>=max);return a[0]%n;
}
api.password=(n,groups)=>{
  if(!Number.isInteger(n)||n<8||n>128||!groups.length||groups.some(x=>!x.length)||n<groups.length)throw Error("Selecione grupos e tamanho de 8 a 128.");
  const pool=groups.join("");if(pool.length>256)throw Error("Alfabeto muito grande.");
  const a=groups.map(group=>group[pick(group.length)]);
  while(a.length<n)a.push(pool[pick(pool.length)]);
  for(let i=a.length-1;i>0;i--){const j=pick(i+1);[a[i],a[j]]=[a[j],a[i]];}
  return a.join("");
};
api.diff=(a,b)=>{
 const aa=a.split(/\r?\n/),bb=b.split(/\r?\n/);
 if(aa.length>400||bb.length>400||a.length+b.length>100000)throw Error("Limite de 400 linhas por texto e 100 mil caracteres.");
 const m=aa.length,n=bb.length,table=Array.from({length:m+1},()=>new Uint16Array(n+1));
 for(let i=m-1;i>=0;i--)for(let j=n-1;j>=0;j--)table[i][j]=aa[i]===bb[j]?1+table[i+1][j+1]:Math.max(table[i+1][j],table[i][j+1]);
 const out=[];let i=0,j=0;
 while(i<m||j<n){if(i<m&&j<n&&aa[i]===bb[j]){out.push("  "+aa[i]);i++;j++;}
 else if(i<m&&(j===n||table[i+1][j]>=table[i][j+1]))out.push("- "+aa[i++]);else out.push("+ "+bb[j++]);}
 return out.join("\n");
};
const units={length:{m:1,km:1000,cm:.01,mm:.001,mi:1609.344,ft:.3048,in:.0254},mass:{kg:1,g:.001,lb:.45359237,oz:.028349523125},time:{s:1,min:60,h:3600,d:86400},temperature:{C:1,F:1,K:1}};
api.units=units;
api.convert=(value,category,from,to)=>{
 if(String(value).trim()==="")throw Error("Informe um valor.");let x=Number(value);
 if(!Number.isFinite(x)||!Object.hasOwn(units,category)||!Object.hasOwn(units[category],from)||!Object.hasOwn(units[category],to))throw Error("Conversão inválida.");
 if(category==="temperature"){const c=from==="F"?(x-32)*5/9:from==="K"?x-273.15:x;if(c < -273.1500000001)throw Error("Temperatura abaixo do zero absoluto.");return to==="F"?c*9/5+32:to==="K"?c+273.15:c;}
 const result=x*(units[category][from]/units[category][to]); if(!Number.isFinite(result))throw Error("Resultado muito grande."); return result;
};
api.qr=(text)=>{
 const bytes=new TextEncoder().encode(text);
 if(!bytes.length||bytes.length>1000)throw Error("Informe de 1 a 1000 bytes UTF-8.");
 const qr=new g.AraseQR(-1,0);qr.addData(String.fromCharCode(...bytes));qr.make();
 return qr.modules;
};
api.regex=(pattern,flags,text)=>{
 if(pattern.length>500||text.length>10000)throw Error("Limite: padrão 500 e texto 10.000 caracteres.");
 const re=new RegExp(pattern,flags.includes("g")?flags:flags+"g");
 const matches=[];let m,outputSize=0;
 while((m=re.exec(text))!==null){
   outputSize+=m.reduce((n,x)=>n+(x?.length||0),0);
   if(matches.length>=1000||outputSize>100000)throw Error("Resultado excede 1000 correspondências ou 100 mil caracteres.");
   matches.push({index:m.index,match:m[0],groups:m.slice(1)});
   if(m[0]===""){let step=1;if((re.unicode||re.unicodeSets)&&text.codePointAt(re.lastIndex)>0xffff)step=2;re.lastIndex+=step;}
 }
 return matches;
};
api.remaining=(end,now)=>Math.max(0,Math.ceil((end-now)/1000));
g.Toolkit=api;
if(typeof module!=="undefined")module.exports=api;
})(globalThis);
