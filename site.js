/* Нативная прокрутка. Кадр зависит от реальной позиции, включая возврат назад. */
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const desktop = matchMedia('(min-width: 861px)');
const limit = (x) => Math.min(1, Math.max(0, x));
function ease(x) { x = limit(x); return x*x*(3-2*x); }
const mix = (a,b,t) => a+(b-a)*t;
const blend = (from,to,k) => 'rgb('+from.map((v,i)=>Math.round(mix(v,to[i],k))).join(',')+')';
const intro = $('.intro'), cover = $('.cover'), previews = $$('.teaser');
let travel = 0, last = -1, pending = false;
function drawGrid() {
  pending = false;
  if (!travel) return;
  const scroll = limit(window.scrollY/travel);
  if (scroll === last) return;
  last = scroll;
  const t = ease(scroll), fade = 1-ease(scroll/.29), dark = ease((scroll-.22)/.64);
  const x = mix(55,31.944,ease((scroll-.25)/.75));
  const y = mix(50.778,19,ease((scroll-.19)/.81));
  const vars = {
    '--x':x+'%', '--y':y+'%', '--fade':fade,
    '--bg':'linear-gradient(to top,#0b0b0c '+(dark*100)+'%,#f5f5f5 '+(dark*100)+'%)',
    '--fg':dark>.917?'white':'#111214',
    '--label':dark>1-y/100-.06?'white':'#111214',
    '--line':dark>.57?'#434447':'#bcbdbf',
    '--muted':dark>.5?'#bdbdc0':'#656669',
    '--hi':dark>.95?'#96b2ff':'#173fe7',
    '--art-y':(-30.5+3*t)+'%'
  };
  Object.entries(vars).forEach(([name,value])=>cover.style.setProperty(name,value));
  cover.classList.toggle('moving',scroll>0);
  $('.invitation').inert = !fade;
  // Превью сначала расходятся по высоте, затем собираются у левой направляющей.
  const shift = ease((scroll-.24)/.76), spread = ease(scroll/.82);
  previews.forEach((card,i)=>{
    const label = $('.legend',card);
    card.style.color = dark>.35 ? 'white' : '';
    card.style.left = (i*17.36*(1-shift))+'vw';
    card.style.bottom = ((2-i)*spread*27.4)+'%';
    card.style.height = mix(14.3,6.1,spread)+'vw';
    card.style.width = mix(16.1,27.5,shift)+'vw';
    $('.thumb',card).style.bottom = (5.764*(1-spread))+'vw';
    label.style.opacity = 1-ease(scroll/.22)+ease((scroll-.78)/.22);
    label.style.left = (11.4*shift)+'vw';
    label.style.bottom = (.53*shift)+'vw';
  });
}
function requestGrid() {
  if (travel && !pending) {pending=true;requestAnimationFrame(drawGrid);}
}
function setGrid() {
  last=-1;
  travel = !reduced.matches && desktop.matches && innerHeight>=innerWidth*.515 ? Math.round(innerHeight*.68) : 0;
  intro.style.setProperty('--travel', travel+'px');
  if (travel) drawGrid();
  else {
    cover.removeAttribute('style');
    cover.classList.remove('moving');
    $('.invitation').inert=false;
    for (const card of previews){
      ['height','width','bottom','left','color'].forEach(s=>card.style.removeProperty(s));
      $('.thumb',card).removeAttribute('style');
      $('.legend',card).removeAttribute('style');
    }
  }
}
window.addEventListener('scroll',requestGrid,{passive:true});
window.addEventListener('resize',setGrid);
window.addEventListener('pageshow',setGrid);
reduced.addEventListener('change',setGrid);
setGrid();
for (const el of $$('[data-case]')){
  function light(on){$$('[data-case="'+el.dataset.case+'"]').forEach(n=>n.classList.toggle('lit',on));}
  el.addEventListener('pointerenter',e=>light(e.pointerType==='mouse'));
  el.addEventListener('pointerleave',()=>light(false));
  el.addEventListener('focus',()=>light(true));
  el.addEventListener('blur',()=>light(false));
}
// Пример шрифта и навигация работают с клавиатуры и без наведения.
const demo = $('.specimen');
const faces = $$('.switch button');
function chooseFace(btn) {
  demo.dataset.face = btn.textContent;
  faces.forEach((face,i)=>{
    const current = face===btn;
    face.setAttribute('aria-pressed',String(current));
    $$('.sample span')[i].setAttribute('aria-hidden',String(!current));
  });
}
faces.forEach(btn=>btn.addEventListener('click',()=>chooseFace(btn)));
$('.sample').addEventListener('click',()=>chooseFace(faces.find(b=>b.getAttribute('aria-pressed')==='false')));

if ('IntersectionObserver' in window) {
  const appear = new IntersectionObserver((entries,observer)=>{
    entries.forEach(({target,isIntersecting})=>{
      if(!isIntersecting)return;
      if(!reduced.matches)target.classList.add('ready');
      observer.unobserve(target);
    });
  }, {rootMargin:'0px 0px -3% 0px'});
  $$('[data-enter],.poster,.panel,.specimen').forEach(n=>appear.observe(n));
}

// Кривая ease-out из прототипа. Любое действие пользователя прерывает переход.
let scrollFrame=0;
function stopScroll(){cancelAnimationFrame(scrollFrame);}
['wheel','touchstart','pointerdown','keydown','popstate'].forEach(name=>window.addEventListener(name,stopScroll,{passive:true}));
function go(target) {
  stopScroll();
  const start = scrollY;
  const end = Math.max(0, Math.min(document.documentElement.scrollHeight-innerHeight, start+target.getBoundingClientRect().top));
  const t0 = performance.now();
  function frame(now){
    const t = reduced.matches ? 1 : limit((now-t0)/340);
    scrollTo(0,mix(start,end,1-(1-t)**2));
    if(t<1)scrollFrame=requestAnimationFrame(frame);
    else {
      target.setAttribute('tabindex','-1');
      target.focus({preventScroll:true});
    }
  }
  scrollFrame=requestAnimationFrame(frame);
}
$$('a[href^="#"]').forEach(link=>{
  link.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.defaultPrevented)return;
    const dest=document.getElementById(link.hash.slice(1));
    if(!dest)return;
    e.preventDefault();
    if(location.hash!==link.hash)history.pushState(null,'',link.hash);
    go(dest);
  });
});
// Шарниры и контуры даны в координатах исходной фотографии 1024 × 1280.
// Верхние кольца закреплены на карабине. Ниже каждого кольца отдельно
// поворачиваются цепочка и подвеска, сохраняя исходные пропорции металла.
function mountKeyring() {
  const panel = $('.chain'), art = $('.chain-art', panel), source = $('img', art);
  if (!CSS.supports('clip-path','polygon(0 0, 100% 0, 0 100%)')) return;
  const W=1024, H=1280, rad=Math.PI/180;
  const coords = ([x,y]) => (x/W*100)+'% '+(y/H*100)+'%';
  const mask = points => 'polygon('+points.map(coords).join(',')+')';
  const fixed = mask([[0,0],[W,0],[W,520],[664,520],[650,531],[615,552],
    [580,552],[552,534],[464,534],[430,550],[397,550],[371,533],[350,519],[0,519]]);

  function joint(parent, centre, contour) {
    const group=document.createElement('div'), layer=source.cloneNode(false);
    group.className='swing-joint';
    group.style.transformOrigin=coords(centre);
    layer.alt='';
    layer.removeAttribute('fetchpriority');
    layer.style.clipPath=mask(contour);
    group.append(layer);
    parent.append(group);
    return group;
  }
  const specs = [
    {root:[383,540], hinge:[332,626], point:[207,833], period:2.55, phase:.12, idle:1.35,
      links:[[344,519],[371,530],[397,547],[431,547],[382,653],[344,635],[319,619],[292,604]],
      shape:[[293,601],[319,616],[344,632],[378,647],[389,704],[388,787],[392,879],
        [371,918],[324,976],[226,992],[94,1106],[0,1106],[0,632],[237,603]]},
    {root:[632,540], hinge:[677,612], point:[732,690], period:2.12, phase:2.2, idle:1.85,
      links:[[571,549],[615,549],[650,528],[668,519],[704,598],[691,607],[662,624],[633,635]],
      shape:[[632,632],[662,621],[691,604],[708,596],[831,600],[W,956],[W,1163],
        [817,1163],[611,770]]},
    {root:[509,532], hinge:[506,698], point:[498,989], period:2.88, phase:1.02, idle:.98,
      links:[[463,531],[557,531],[558,700],[458,700]],
      shape:[[455,697],[553,697],[617,802],[618,1073],[378,1073],[386,930],
        [395,858],[405,807],[465,775]]}
  ];
  const pieces = specs.map((spec,i)=>{
    const arm=joint(art,spec.root,spec.links);
    const item=joint(arm,spec.hinge,spec.shape);
    const pin=$('.pin-'+(i+1),art);
    return {...spec,arm,item,pin,omega:2*Math.PI/spec.period,
      angle:0, speed:0, flex:0, spin:0, pitch:0, impulse:0};
  });
  const [plane, satellite, timer]=pieces;
  let active=false, visible=true, frame=0, previous=0, time=0, pointer=null;
  let scale=art.clientWidth/W, margin=0;
  function fit() {
    scale=art.clientWidth/W;
    margin=Math.max(0,(panel.clientWidth/Math.max(1,art.clientWidth)-1)*W/2);
  }
  if ('ResizeObserver' in window) {
    const resize=new ResizeObserver(fit);
    resize.observe(art);
    resize.observe(panel);
  } else window.addEventListener('resize',fit);
  fit();
  const cap=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));

  function move(e) {
    if(!active || e.pointerType==='touch')return;
    const box=art.getBoundingClientRect();
    const x=(e.clientX-box.left)*W/box.width, y=(e.clientY-box.top)*H/box.height;
    const last=pointer;
    pointer={x,y,stamp:e.timeStamp};
    if(!last || e.timeStamp-last.stamp>150)return;
    const dx=x-last.x, dy=y-last.y;
    const rate=Math.min(1,22/Math.max(1,e.timeStamp-last.stamp));
    for(const p of pieces) {
      // Чем ближе траектория указателя к брелоку, тем сильнее толчок.
      const ax=p.point[0], ay=p===timer?917:p.point[1];
      const u=limit(((ax-last.x)*dx+(ay-last.y)*dy)/(dx*dx+dy*dy||1));
      const d=Math.hypot(last.x+u*dx-ax,last.y+u*dy-ay);
      const near=Math.exp(-.5*(d/155)**2);
      const tangential=dx+dy*(ax-p.root[0])/(ay-p.root[1]);
      p.impulse-=rate*near*cap(tangential,-175,175)*.00165;
    }
  }
  panel.addEventListener('pointermove',move,{passive:true});
  for(const event of ['pointerleave','pointercancel'])panel.addEventListener(event,()=>{pointer=null});
  function step(dt) {
    time+=dt;
    for(const p of pieces) {
      // Внешний импульс затухает, остаётся слабое свободное покачивание.
      p.speed=cap(p.speed+p.impulse,-.41,.41);
      p.impulse=0;
      const restoring=-p.omega*p.omega*Math.sin(p.angle);
      p.speed+=(restoring-2.08*p.speed)*dt;
      p.angle+=p.speed*dt;
      const sway=p.idle*rad*Math.sin(time*p.omega+p.phase);
      const angle=p.angle+sway;
      p.pitch=cap(angle,-.105,.105);
      // Подвеска отстаёт от цепочки при смене направления.
      p.spin+=(-53*p.flex-6.3*p.spin-2.4*(p.speed+p.idle*rad*p.omega*Math.cos(time*p.omega+p.phase)))*dt;
      p.flex=cap(p.flex+p.spin*dt,-.032,.032);
    }
    // Крыло чуть касается таймера и передаёт ему часть импульса.
    const contact=334*(timer.pitch-plane.pitch)+176*timer.flex-248*plane.flex-4;
    if(contact>0){
      const offset=contact/(2*334);
      plane.pitch+=offset; timer.pitch-=offset;
      plane.angle+=offset; timer.angle-=offset;
      const kick=.57*Math.max(0,timer.speed-plane.speed);
      timer.speed-=kick; plane.speed+=kick;
    }
    // При узком кадре оставляем поля у носа самолёта и кончиков антенн.
    plane.pitch=Math.min(plane.pitch,(26+margin-464*plane.flex)/548);
    satellite.pitch=Math.max(satellite.pitch,(-7-margin-360*satellite.flex)/432);
  }
  function draw(p) {
    const a=p.pitch, b=p.flex;
    p.arm.style.transform='rotateZ('+a+'rad)';
    p.item.style.transform='rotateZ('+b+'rad) rotateY('+(-.46*a+b)+'rad)';
    // Центр метки повторяет движение двух шарниров, цифры остаются вертикальными.
    const [x,y]=p.point, [ox,oy]=p.root, [hx,hy]=p.hinge;
    const dx=(hx-ox)*Math.cos(a)-(hy-oy)*Math.sin(a)
      +(x-hx)*Math.cos(a+b)-(y-hy)*Math.sin(a+b)+ox-x;
    const dy=(hx-ox)*Math.sin(a)+(hy-oy)*Math.cos(a)
      +(x-hx)*Math.sin(a+b)+(y-hy)*Math.cos(a+b)+oy-y;
    const px=v=>Math.round(v*scale*2)/2+'px';
    p.pin.style.translate=px(dx)+' '+px(dy);
  }
  function animate(now){
    const elapsed=previous?Math.min(.05,(now-previous)/1000):0;
    previous=now;
    const count=Math.max(1,Math.ceil(elapsed*120));
    for(let i=0;i<count;i++)step(elapsed/count);
    pieces.forEach(draw);
    frame=requestAnimationFrame(animate);
  }
  function sync(){
    active=visible && !document.hidden && !reduced.matches;
    cancelAnimationFrame(frame);
    previous=0;
    pointer=null;
    art.classList.toggle('swinging',!reduced.matches);
    source.style.clipPath=reduced.matches?'':fixed;
    if(active)frame=requestAnimationFrame(animate);
    else for(const p of pieces){
      p.speed=p.angle=p.flex=p.spin=p.impulse=0;
      if(reduced.matches)p.pin.style.removeProperty('translate');
    }
  }
  if ('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(panel);
  }
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);
  sync();
}
mountKeyring();
