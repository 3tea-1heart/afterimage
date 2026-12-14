// npm ci --ignore-scripts && node build.cjs from tools/codecs17
const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild');
const dest=path.resolve(__dirname,'../../outputs/afterimage-studio/dist/vendor');
const packages=['ag-psd','base64-js','pako','utif','utif/node_modules/pako','mediabunny'];
const roots=(process.env.NODE_PATH||'').split(path.delimiter).filter(Boolean);
for(const [name,contents] of Object.entries({
  photoshop:'export {readPsd,writePsd} from "ag-psd";',
  tiff:'import UTIF from "utif";export default UTIF;',
  movie:'export {Output,BufferTarget,Mp4OutputFormat,CanvasSource,canEncodeVideo} from "mediabunny";'
})){
  esbuild.buildSync({stdin:{contents,resolveDir:__dirname},format:'esm',platform:'browser',
    target:'es2022',bundle:true,nodePaths:roots,minify:true,outfile:path.join(dest,name+'.js')});
}
const info=packages.map(name=>{
  const src=[path.join(__dirname,'node_modules'),...roots].map(root=>path.join(root,name)).find(p=>fs.existsSync(path.join(p,'package.json')));
  return name+' '+JSON.parse(fs.readFileSync(path.join(src,'package.json'))).version+'\n'+fs.readFileSync(path.join(src,'LICENSE'),'utf8');
});
fs.writeFileSync(path.join(dest,'CODECS-LICENSE.txt'),info.join('\n\n').replace(/[ \t]+$/gm,'').trim()+'\n');
