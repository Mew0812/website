import sharp from 'sharp'
import fs from 'node:fs'
const petals=['#659bf9','#ff96b0','#ffc757','#7acfb6'].map((color,i)=>
 '<path transform="rotate('+i*90+' 128 128)" fill="'+color+'" d="M123 123H75C8 123 8 26 75 26Q123 26 123 76Z"/>').join('')
const png=await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" rx="64" fill="white"/><g transform="rotate(-12 128 128)">'+petals+'</g></svg>')).png().toBuffer()
const head=Buffer.alloc(22)
head[2]=head[4]=head[10]=1;head[12]=32;head[18]=22
head.writeUInt32LE(png.length,14)
fs.writeFileSync(new URL('studio.ico',import.meta.url),Buffer.concat([head,png]))
