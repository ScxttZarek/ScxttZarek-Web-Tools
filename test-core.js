const test=require("node:test"),a=require("node:assert/strict");
require("./qr-vendor.js");
const T=require("./core.js");
test("JSON formats and rejects malformed data",()=>{a.equal(T.json('{"n":1}'),'{\n  "n": 1\n}');a.throws(()=>T.json("{"));});
test("HEX RGB HSL",()=>{a.deepEqual(T.rgb("#f00"),{hex:"#FF0000",rgb:"rgb(255, 0, 0)",hsl:"hsl(0, 100%, 50%)"});a.throws(()=>T.rgb("bad!"));});
test("UTF-8 Base64 roundtrip",()=>{a.equal(T.decode(T.encode("Olá 🦊")),"Olá 🦊");a.throws(()=>T.decode("!"));});
test("password groups and length",()=>{for(let i=0;i<100;i++){const p=T.password(32,["abc","ABC","012","!@"]);a.equal(p.length,32);for(const r of [/[abc]/,/[ABC]/,/[012]/,/[!@]/])a.match(p,r);}a.throws(()=>T.password(4,["abc"]));});
test("line diff",()=>{a.equal(T.diff("a\nb","a\nc"),"  a\n- b\n+ c");a.throws(()=>T.diff("a\n".repeat(401),""));});
test("length mass and time",()=>{a.equal(T.convert(1,"length","km","m"),1000);a.equal(T.convert(1,"mass","kg","g"),1000);a.equal(T.convert(2,"time","h","min"),120);});
test("temperature and validation",()=>{a.equal(T.convert(32,"temperature","F","C"),0);a.equal(T.convert(0,"temperature","C","K"),273.15);a.throws(()=>T.convert(-1,"temperature","K","C"));a.throws(()=>T.convert("","length","m","km"));a.throws(()=>T.convert(1,"constructor","m","km"));});
test("regex matches and empty matches",()=>{a.equal(T.regex("[a-z]+","gi","Hi 42 world").length,2);a.equal(T.regex("","u","🦊").length,2);a.throws(()=>T.regex("[","",""));});
test("QR matrix and limits",()=>{const m=T.qr("https://example.com");a.ok(m.length>=21);a.ok(m.every(r=>r.length===m.length&&r.every(v=>typeof v==="boolean")));a.throws(()=>T.qr(""));a.throws(()=>T.qr("x".repeat(1001)));});
test("timer remaining",()=>{a.equal(T.remaining(1500,0),2);a.equal(T.remaining(1,1000),0);});
test("JSON preserves large IDs, exponents, duplicates and exact token spelling",()=>{
 const input='{"id":900719925474099312345,"x":1e400,"x":2,"array":[-0,0.100,3e+2,{},[]],"text":"a \\"b\\""}';
 const result=T.json(input);
 for(const token of ['900719925474099312345','1e400','-0','0.100','3e+2','"a \\"b\\""'])a.ok(result.includes(token));
 a.equal((result.match(/"x":/g)||[]).length,2);
 a.deepEqual(JSON.parse(result),JSON.parse(input));
 a.equal(T.json("[]"),"[]");a.equal(T.json("null"),"null");
});
test("JSON rejects input size and nesting limits",()=>{
 a.throws(()=>T.json(" ".repeat(2000001)));a.throws(()=>T.json("[".repeat(129)+"0"+"]".repeat(129)));
});
test("RGB and HSL inputs",()=>{
 a.equal(T.rgb("rgb(0, 128, 255)").hex,"#0080FF");
 a.equal(T.rgb("hsl(120, 100%, 50%)").hex,"#00FF00");
 a.equal(T.rgb("hsl(-120, 100%, 50%)").hex,"#0000FF");
 a.equal(T.rgb("hsl(500, 0%, 50%)").hex,"#808080");
 a.throws(()=>T.rgb("rgb(256, 0, 0)"));
 a.throws(()=>T.rgb("hsl(0, 101%, 50%)"));
});
test("image dimensions, no enlargement and pixel cap",()=>{
 a.deepEqual(T.imageSize(400,800,200),{width:100,height:200});
 a.deepEqual(T.imageSize(50,100,500),{width:50,height:100});
 a.throws(()=>T.imageSize(10000,10000,200));a.throws(()=>T.imageSize(1,1,0));
});
test("Base64 large Unicode input and malformed input",()=>{
 const text="🦊abc".repeat(10000);a.equal(T.decode(T.encode(text)),text);
 for(const bad of ["a","AAAA===","AA=A","a$aa","/w=="])a.throws(()=>T.decode(bad));
 a.throws(()=>T.encode("x".repeat(2000001)));
});
test("Unicode sets regex advances over a surrogate pair and caps output",()=>{
 a.deepEqual(T.regex("","v","🦊").map(x=>x.index),[0,2]);
 a.throws(()=>T.regex("","g","x".repeat(1000)));
 a.throws(()=>T.regex("(.+)(?=.)","g","x".repeat(10001)));
});
test("text diff handles duplicate and empty lines",()=>{
 a.equal(T.diff("a\na\nb","a\nb"),"  a\n- a\n  b");
 a.equal(T.diff("",""),"  ");
});
test("unit conversion avoids intermediate overflow",()=>{
 a.equal(T.convert(1e308,"length","km","km"),1e308);
 a.equal(T.convert(100,"temperature","C","F"),212);
 a.throws(()=>T.convert(1e308,"length","km","mm"));
});
test("QR accepts Unicode and 1000 bytes",()=>{
 const unicode=T.qr("Olá 🦊");a.ok(unicode.length>=21);
 const max=T.qr("x".repeat(1000));a.ok(max.length>unicode.length);
 a.throws(()=>T.qr("🦊".repeat(251)));
});
test("password boundaries and disabled character groups",()=>{
 a.equal(T.password(8,["a"]),"aaaaaaaa");
 a.equal(T.password(128,["b"]).length,128);
 a.throws(()=>T.password(7,["abc"]));a.throws(()=>T.password(20,[]));a.throws(()=>T.password(129,["abc"]));
});
