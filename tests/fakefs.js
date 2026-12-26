// In-memory stand-in for Tauri's fs, dialog, core, opener and window APIs.
module.exports=function(files){
 const norm=p=>p.replace(/\/+$/,'');const DIR={dir:1};const isDir=p=>{const v=files[norm(p)];return !!(v&&v.dir===1)};
 const kids=p=>{p=norm(p)+'/';return Object.keys(files).filter(k=>k.startsWith(p)&&!k.slice(p.length).includes('/'))};
 const fs={
  exists:async p=>norm(p) in files,
  readTextFile:async p=>{const v=files[norm(p)];if(typeof v!=='string')throw new Error('no file '+p);return v},
  writeTextFile:async(p,d)=>{const dir=norm(p).split('/').slice(0,-1).join('/');if(!isDir(dir))throw new Error('no dir '+dir);files[norm(p)]=d},
  writeFile:async(p,d)=>{files[norm(p)]='<bin '+d.length+'>'},
  readDir:async p=>{if(!isDir(p))throw new Error('no dir');return kids(p).map(k=>({name:k.split('/').pop(),isDirectory:isDir(k),isFile:!isDir(k)}))},
  mkdir:async(p,o)=>{const parts=norm(p).split('/');for(let i=2;i<=parts.length;i++){const q=parts.slice(0,i).join('/');if(!(q in files))files[q]=DIR}},
  remove:async(p,o)=>{p=norm(p);if(!(p in files))throw new Error('missing');if(isDir(p)){const sub=Object.keys(files).filter(k=>k.startsWith(p+'/'));if(sub.length&&!(o&&o.recursive))throw new Error('not empty');sub.forEach(k=>delete files[k])}delete files[p]},
  rename:async(a,b)=>{a=norm(a);b=norm(b);if(!(a in files))throw new Error('rename missing '+a);if(b in files&&!(a.endsWith('.tmp')&&typeof files[b]==='string'))throw new Error('target exists '+b);for(const k of Object.keys(files))if(k===a||k.startsWith(a+'/')){files[b+k.slice(a.length)]=files[k];delete files[k]}}};
 const win={onCloseRequested:async f=>{win.handler=f},close:async()=>{const e={kept:false,preventDefault(){e.kept=true}};await win.handler(e);return !e.kept}};
 return {fs,window:{getCurrentWindow:()=>win},dialog:{open:async()=>'/home/u/Books',save:async o=>'/home/u/Downloads/'+o.defaultPath,ask:async()=>true,message:async()=>{}},core:{convertFileSrc:p=>'asset://localhost/'+encodeURIComponent(p)},opener:{revealItemInDir:async()=>{}},webviewWindow:{WebviewWindow:function(l,o){module.exports.opened=o.url}}};
};
