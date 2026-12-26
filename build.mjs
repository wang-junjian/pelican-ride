import { readFileSync as read, writeFileSync as write } from 'node:fs';
import {build} from 'esbuild';
const audio={};
for (const [key,id] of Object.entries({coin:'823a2ee1830d',jump:'43558d769629',bump:'21586d050c4f'}))
  audio[key]=read('audio/music-0.6s-'+id+'.wav','base64');
const {outputFiles}=await build({
  entryPoints:['src/main.js'],bundle:true,write:false,format:'iife',minify:true,
  target:'es2020',legalComments:'none',define:{__AUDIO__:JSON.stringify(audio)}
});
const font=read('node_modules/@fontsource/noto-sans-sc/files/noto-sans-sc-chinese-simplified-900-normal.woff2','base64');
const css=read('src/style.css','utf8').replace('FONT_DATA',font);
const licenses=['three','@fontsource/noto-sans-sc'].map(pkg=>read('node_modules/'+pkg+'/LICENSE','utf8')).join('\n');
const page=read('src/index.html','utf8').replace('/*css*/',()=>css).replace('/*game*/',()=>outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
 .replace('</body>',()=>'<!--\n'+licenses+'\n-->\n</body>');
write('鹈鹕飞骑.html',page);
console.log('Built 鹈鹕飞骑.html, '+(Buffer.byteLength(page)/1024/1024).toFixed(2)+' MiB');
