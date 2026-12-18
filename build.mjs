import {build} from 'esbuild'
import {readFile,writeFile} from 'node:fs/promises'
const test=process.argv.includes('--test')
const options={
  entryPoints:['src/main.js'],bundle:true,format:'iife',write:false,minify:true,target:'es2021',
  legalComments:'inline',define:{__TEST__:String(test)},
  outdir:'.',outbase:'.',entryNames:'[name]',assetNames:'[dir]/[name]'
}
const extensions=['png','jpg','webp','webm','mp4','wav','ogg','mp3','woff2','ttf','bin','glb']
const css=await readFile('src/ui.css','utf8')+'\n'+await readFile('src/mobile.css','utf8')
const notices=(await Promise.all(['licenses/Barlow.txt','licenses/three.txt','src/audio/CREDITS.md','src/rival/CREDITS.md'].map(p=>readFile(p,'utf8')))).join('\n')
const template=(await readFile('src/layout.html','utf8'))
  .replace('</head>',()=>'<script type="text/plain" id="notices">'+notices+'</script></head>')
  .replace('/*CSS*/',()=>css)
async function emit(name,web){
  const loader=Object.fromEntries(extensions.map(x=>['.'+x,web?'file':'dataurl']))
  const bundle=await build({...options,loader})
  // File-loader URLs point at the original, versioned src/ assets. Don't
  // duplicate or overwrite them when building the interactive web entry.
  const code=bundle.outputFiles.find(f=>f.path.endsWith('.js')).text
  if(web&&!code.includes('./src/art/sea-breeze.mp4'))throw Error('Web preview must resolve assets from the project root')
  let html=template
  if(web){
    html=html.replace('</head>', '<link rel="preload" href="./src/art/cover.jpg" as="image"></head>')
     .replace('<div id="loading" hidden>正在进入球馆</div>', '<div id="loading" role="status">正在加载凌空…</div>')
     .replace('/*JS*/','var splash=document.getElementById("loading");splash.hidden=true;splash.textContent="正在进入球馆";/*JS*/')
  }
  html=html.replace('/*JS*/',()=>code.replace(/<\/script/gi,'<\\/script'))
  await writeFile(name,html)
  console.log((Buffer.byteLength(html)/1e6).toFixed(2)+' MB, '+name)
}
await emit(test?'.cache/test.html':'index.html',false)
if(!test)await emit('play.html',true)
