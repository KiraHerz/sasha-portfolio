const fs=require('fs'),path=require('path');
const base=path.resolve(__dirname,'..'),out=path.join(base,'downloads');
fs.mkdirSync(out,{recursive:true});
const read=f=>fs.readFileSync(path.join(base,f),'utf8');
const data=(file,mime)=>'data:'+mime+';base64,'+fs.readFileSync(path.join(base,file)).toString('base64');
const fonts=read('fonts/fonts.css').replace(/url\(['"]?([^'")]+)['"]?\)/g,(_,p)=>'url("'+data('fonts/'+p,'font/woff2')+'")');
const css=fonts+'\n'+read('style.css');
const script=read('site.js');
const licenses=fs.readdirSync(path.join(base,'fonts')).filter(f=>f.endsWith('OFL.txt')).map(f=>read('fonts/'+f)).join('\n\n');
let images={};
let html=read('index.html').replace('  <link rel="stylesheet" href="fonts/fonts.css">','').replace('<link rel="stylesheet" href="style.css">',()=>'<style>\n'+css+'\n</style>').replace(/  <script defer src="site.js"><\/script>/,'')
.replace(/src="(img\/[^"]+)"/g,(_,name)=>{
if(!images[name])images[name]=data(name,name.endsWith('.jpg')?'image/jpeg':'image/png');
return 'data-img="'+name+'"'
});
html=html.replace('</body>',()=>'<script>\n{const pictures='+JSON.stringify(images)+';\nfor(const el of document.querySelectorAll("img[data-img]"))el.src=pictures[el.dataset.img];}\n'+script+'\n</script>\n<!--\n'+licenses.replaceAll('--','—')+'\n-->\n</body>');
const file=path.join(out,'sasha-portfolio.html');
fs.writeFileSync(file,html);
console.log(Object.keys(images).length,fs.statSync(file).size);
