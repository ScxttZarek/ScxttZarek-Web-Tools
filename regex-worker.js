importScripts("core.js");
self.onmessage=({data})=>{try{self.postMessage({result:Toolkit.regex(data.pattern,data.flags,data.text)});}catch(error){self.postMessage({error:error.message});}};
