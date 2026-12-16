(function(g){
"use strict";
const api = {};
api.json = (s) => JSON.stringify(JSON.parse(s), null, 2);
api.rgb = (s) => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s.trim());
  if (!m) throw Error("HEX inválido.");
  let hex=m[1].length===3?[...m[1]].map(x=>x+x).join(""):m[1];
  const [r,g,b]=[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16));
  const [a,c,d]=[r,g,b].map(v=>v/255), lo=Math.min(a,c,d), hi=Math.max(a,c,d), diff=hi-lo, l=(hi+lo)/2;
  let h=0,sat=0;
  if(diff){sat=diff/(1-Math.abs(2*l-1));h=hi===a?((c-d)/diff+6)%6:hi===c?(d-a)/diff+2:(a-c)/diff+4;h*=60;}
  return {hex:"#"+hex.toUpperCase(),rgb:`rgb(${r}, ${g}, ${b})`,hsl:`hsl(${Math.round(h)}, ${Math.round(sat*100)}%, ${Math.round(l*100)}%)`};
};
api.encode = (str) => {
  const bytes=new TextEncoder().encode(str); if(bytes.length>2e6)throw Error("Texto muito grande.");
  let binary="";for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(binary);
};
api.decode = (str) => {
  str=str.trim(); if(str.length>3e6 || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(str))throw Error("Base64 inválido.");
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
 const result=x*units[category][from]/units[category][to]; if(!Number.isFinite(result))throw Error("Resultado muito grande."); return result;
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
 const matches=[];let m;while((m=re.exec(text))!==null&&matches.length<1000){matches.push({index:m.index,match:m[0],groups:m.slice(1)});if(m[0]===""){let step=1;if(re.unicode&&text.codePointAt(re.lastIndex)>0xffff)step=2;re.lastIndex+=step;}}
 return matches;
};
api.remaining=(end,now)=>Math.max(0,Math.ceil((end-now)/1000));
g.Toolkit=api;
if(typeof module!=="undefined")module.exports=api;
})(globalThis);
