/* Kian Kang · MATE. Plain file / subdirectory compatible. No network services. */
(() => {
'use strict';
const $ = (q,node=document) => node.querySelector(q);
const all = (q,node=document) => Array.from(node.querySelectorAll(q));
const en = document.documentElement.lang === 'en';
const L = (zh,eng)=>en ? eng : zh;
const data=JSON.parse($('#gallery-data').textContent);
const home=document.querySelector('[data-lang]');
const switchBase=home.getAttribute('href');
const mobileNav=$('.main-nav');
const menu=$('.menu-trigger');
const toc=$('.toc');
const contents=$('.toc-open');
const rail=$('.chapter-nav');
const railList=$('.rail-list');
const railLanguage=$('[data-rail-lang]');
function placeToc(){
  const rect=rail.getBoundingClientRect();
  const above=rect.top,below=innerHeight-rect.bottom;
  // The rail initially sits at the bottom of the cover.
  const upwards=above>below;
  toc.classList.toggle('above',upwards);
  toc.style.maxHeight=Math.max(60,(upwards?above:below)-14)+'px';
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function menus(next) {
  mobileNav.classList.toggle('open',next==='nav');
  menu.setAttribute('aria-expanded',String(next==='nav'));
  if(next==='toc')placeToc();
  toc.hidden=next!=='toc';
  contents.setAttribute('aria-expanded',String(next==='toc'));
}
menu.addEventListener('click',()=>menus(mobileNav.classList.contains('open')?'':'nav'));
contents.addEventListener('click',e=>{
  const opening=toc.hidden;
  menus(opening?'toc':'');
  if(opening){
    const target=$('[aria-current]',toc)||$('a',toc);
    if(e.detail===0)target.focus({preventScroll:true});
    toc.scrollTop=Math.max(0,target.offsetTop-30);
  }
});
document.addEventListener('click',e=>{
  if(!e.target.closest('.menu-trigger,.toc-open')) menus('');
});
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  if(!toc.hidden)contents.focus({preventScroll:true});
  if(mobileNav.classList.contains('open'))menu.focus({preventScroll:true});
  menus('');
});
const chapters=all('[data-chapter]');
const jumps=all('.toc a,.rail-list a',rail);
const shownJumps=all('a[data-anchor]',railList);
const brief=$('#brief');
// Open the relevant disclosure before the browser follows a section link.
const features=$('#features');
const featureJump=$('a[href="#features"]',railList);
const evidenceLinks=all('.brief-results a, .feature-index a');
function showEvidence(hash,followingLink=false){
  if(!hash||!evidenceLinks.some(a=>a.hash===hash))return;
  const target=document.getElementById(hash.slice(1));
  if(!target)return;
  const details=target.closest('details');
  if(details&&!details.open){
    details.open=true;
    if(!followingLink)target.scrollIntoView({block:'start'});
  }
  const selected={'#glb-import':'0','#backprojection':'1'}[hash];
  if(selected!==undefined){
    const button=$('[data-item="'+selected+'"]',target);
    if(button&&button.getAttribute('aria-pressed')!=='true')button.click();
  }
}
evidenceLinks.forEach(a=>a.addEventListener('click',e=>{
  if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  showEvidence(a.hash,true);
}));
window.addEventListener('hashchange',()=>showEvidence(location.hash));
let lastChapter=0,queued=false,lastAnchor='';
function chapter() {
  queued=false;
  const line=rail.offsetHeight+Math.min(innerHeight*.32,240);
  const current=chapters.filter(el=>el.getBoundingClientRect().top<=line).pop()||chapters[0];
  const n=Number(current.dataset.chapter);
  if(!toc.hidden)placeToc();
  const docked=rail.getBoundingClientRect().top<2;
  const intro=n===1?[features,brief].find(el=>el&&el.getBoundingClientRect().top<=line)?.id:'';
  let anchor=intro||(n>1?current.id:'');
  const detail=location.hash&&document.getElementById(location.hash.slice(1));
  if(detail&&detail!==current&&current.contains(detail)&&detail.getClientRects().length){
    const rect=detail.getBoundingClientRect();
    if(rect.top<=line&&rect.bottom>=rail.offsetHeight)anchor=detail.id;
  }
  if(lastChapter===n&&railLanguage.hidden===!docked&&anchor===lastAnchor)return;
  lastAnchor=anchor;
  railLanguage.hidden=!docked;
  lastChapter=n;
  const jump=intro==='features'?featureJump:shownJumps.filter(el=>Number(el.dataset.anchor)<=n).pop();
  jumps.forEach(a=>{
    if(a===jump||(toc.contains(a)&&+a.dataset.anchor===n))a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
  home.href=railLanguage.href=switchBase+(anchor?'#'+anchor:'');
  const view=railList.getBoundingClientRect(),active=jump.getBoundingClientRect();
  if(active.left<view.left||active.right>view.right){
    railList.scrollBy({left:active.left-view.left-view.width/2+active.width/2,behavior:reduced.matches?'auto':'smooth'});
  }
}
function onScroll(){if(!queued){queued=true;requestAnimationFrame(chapter)}}
window.addEventListener('scroll',onScroll,{passive:true});
window.addEventListener('resize',()=>{lastChapter=0;menus('');onScroll()});
window.addEventListener('pageshow',onScroll);
chapter();
// Both halves remain registered, including when the pointer exits the stage.
all('[data-split]').forEach(block=>{
  const slider=$('input',block);
  const stage=$('.split-stage',block);
  const set=v=>{
    slider.value=String(Math.max(0,Math.min(100,Math.round(Number(v)))));
    block.style.setProperty('--pos',slider.value+'%');
    slider.setAttribute('aria-valuetext',slider.value+'% '+$('[data-side="100"]',block).textContent.trim());
  };
  slider.addEventListener('input',()=>set(slider.value));
  block.addEventListener('reset-split',()=>set(slider.defaultValue));
  all('[data-side]',block).forEach(b=>b.addEventListener('click',()=>set(b.dataset.side)));
  const drag=e=>{
    const rect=stage.getBoundingClientRect();
    if(rect.width)set(100*(e.clientX-rect.left)/rect.width);
  };
  let origin=null;
  stage.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    e.preventDefault();
    slider.focus({preventScroll:true});
    origin={id:e.pointerId,x:e.clientX,y:e.clientY,moving:e.pointerType!=='touch'};
    stage.setPointerCapture(e.pointerId);
    if(origin.moving)drag(e);
  });
  stage.addEventListener('pointermove',e=>{
    if(!origin||e.pointerId!==origin.id)return;
    if(!origin.moving&&Math.abs(e.clientX-origin.x)>Math.max(4,Math.abs(e.clientY-origin.y)))origin.moving=true;
    if(origin.moving)drag(e);
  });
  stage.addEventListener('pointerup',e=>{
    if(origin&&e.pointerId===origin.id)drag(e);
    origin=null;
  });
  stage.addEventListener('lostpointercapture',()=>{origin=null});
  set(slider.value);
});
const session=$('#history-view'),archived=$('video',session);
$('[data-session]').addEventListener('click',()=>{
  if(!archived.getAttribute('src'))archived.src=archived.dataset.src;
  session.showModal();
  archived.play().catch(()=>{archived.controls=true});
});
session.addEventListener('close',()=>{if(!session.open)archived.pause()});
const film=$('#film-view'),player=$('video',film);
all('[data-film]').forEach(trigger=>trigger.addEventListener('click',()=>{
  if(!player.getAttribute('src'))player.src=player.dataset.src;
  player.currentTime=Number(player.dataset.cue);
  film.showModal();
  player.play().catch(()=>{player.controls=true;});
}));
const moments=[
  [0,L('在 MATE 中打开相机工程，载入选区。','Open the camera project in MATE and load the mask.')],
  [10.3,L('复核已保存的酒红色样与强度。','Review the saved burgundy swatch and strength.')],
  [12.38,L('切回黑色蒙皮查看原始材质。','Switch back to inspect the original black leather.')],
  [13.37,L('黄绿色标出已确认的皮革，五金与背板保持原样。','The approved leather panels appear in lime. Hardware and the rear plate stay outside.')],
  [15.37,L('从背面、正面和侧面检查酒红色成品。','Inspect the burgundy leather from the back, front and side.')],
  [18.44,L('导出 GLB、贴图和可恢复工程。','Export the GLB, maps and editable project.')],
  [25.74,L('回到导入界面。','Return to the import screen.')]
];
let cue=-1;
function updateFilm(){
  const next=moments.filter(([start])=>player.currentTime>=start).length-1;
  if(cue!==next&&next>=0)$('.film-scene',film).textContent=moments[next][1];
  cue=next;
}
player.addEventListener('timeupdate',updateFilm);
player.addEventListener('seeked',updateFilm);
film.addEventListener('close',()=>{if(!film.open)player.pause()});
all('[data-time]',film).forEach(b=>b.addEventListener('click',()=>{
  player.currentTime=Number(b.dataset.time);player.play().catch(()=>{});
}));
all('dialog').forEach(modal=>{
  $('[data-close]',modal).addEventListener('click',()=>modal.close());
  modal.addEventListener('click',e=>{
    if(e.target!==modal)return;
    const r=modal.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
  });
});

// Gallery changes always point to another archived frame.
const assetRoot=document.body.dataset.media;
function showImage(node,key,alt) {
  const image=node.tagName==='IMG'?node:$('img',node);
  const [file,w,h]=data.media[key];
  image.width=w;
  image.height=h;
  image.alt=alt;
  image.src=assetRoot+file;
  const btn=image.closest('[data-zoom]');
  if(btn)btn.setAttribute('aria-label',L('放大查看','Enlarge')+' · '+alt);
}
function bindGroup(container,key,handler) {
  const buttons=all('[data-'+key+']',container);
  buttons.forEach(button=>button.addEventListener('click',()=>{
    if(button.disabled)return;
    const value=button.getAttribute('data-'+key);
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    handler(value,button);
  }));
}
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  const active=e.target.closest('button[aria-pressed]');
  const group=active?.closest('[role=group]');
  if(!group||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
  const buttons=all('button[aria-pressed]:not(:disabled)',group);
  if(!buttons.includes(active))return;
  const len=buttons.length;
  const id=e.key==='Home'?0:e.key==='End'?len-1:(buttons.indexOf(active)+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)+len)%len;
  e.preventDefault();
  buttons[id].focus();
  buttons[id].click();
});
all('[data-deck]').forEach(deck=>{
  const items=data[deck.dataset.deck];
  bindGroup(deck,'item',id=>{
    const [title,key,description]=items[id];
    showImage($('.deck-media',deck),key,title);
    $('.deck-caption p',deck).innerHTML=description;
  });
});

showEvidence(location.hash);

// Original pixels, fitted view and pointer-anchored zoom. One lightbox for the page.
const viewer=$('#zoom-view'),stage=$('.zoom-stage',viewer),full=$('img',stage);
const fitBtn=$('[data-fit]',viewer), zoomLabel=$('.zoom-value',viewer);
let sourceW=1,sourceH=1,fitted=1,scale=1,x=0,y=0;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const pointers=new Map();
function center() {return [stage.clientWidth/2,stage.clientHeight/2]}
function renderImage(){
  const [cx,cy]=center();
  const w=sourceW*scale,h=sourceH*scale;
  x=w<=2*cx?cx-w*.5:clamp(x,2*cx-w,0);
  y=h<=2*cy?cy-h*.5:clamp(y,2*cy-h,0);
  full.style.transform=`translate(${x}px,${y}px) scale(${scale})`;
  zoomLabel.textContent=Math.round(scale*100)+'%';
  fitBtn.setAttribute('aria-label',fitBtn.title+' · '+zoomLabel.textContent);
  $('[data-zoom-out]',viewer).disabled=scale<=fitted+.00001;
  $('[data-zoom-in]',viewer).disabled=scale>=maxZoom()-.00001;
}
function maxZoom(){return Math.max(5,fitted*8)}
function setZoom(newScale,point=center()){
  const [px,py]=point;
  const next=clamp(newScale,fitted,maxZoom());
  x=px-(px-x)*(next/scale);
  y=py-(py-y)*(next/scale);
  scale=next;
  renderImage();
}
function fitImage(){
  if(!viewer.open)return;
  fitted=Math.min(1,stage.clientWidth/sourceW,stage.clientHeight/sourceH);
  scale=fitted||1;
  renderImage();
}
function openImage(image,detail){
  sourceW=Number(image.getAttribute('width'))||image.naturalWidth;
  sourceH=Number(image.getAttribute('height'))||image.naturalHeight;
  if(!sourceW||!sourceH)return;
  full.src=image.src;
  full.alt=image.alt;
  full.style.width=sourceW+'px';
  full.style.height=sourceH+'px';
  $('#zoom-title').textContent=image.alt+' · '+sourceW+' × '+sourceH;
  viewer.showModal();
  fitImage();
  if(detail){
    const [cx,cy]=center();
    scale=Math.min(maxZoom(),fitted*detail[2]);
    x=cx-detail[0]/100*sourceW*scale;
    y=cy-detail[1]/100*sourceH*scale;
    renderImage();
  }
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-zoom]');
  if(btn)openImage($('img',btn));
});
viewer.addEventListener('close',()=>{if(!viewer.open){pointers.clear();full.removeAttribute('src')}});
window.addEventListener('resize',fitImage);
fitBtn.addEventListener('click',fitImage);
// A touch fling can suppress the subsequent native click. The two absolute
// scales are idempotent. Only accept a primary tap released on its own button.
for(const button of [fitBtn,$('[data-actual]',viewer)]){
  let start;
  button.addEventListener('pointerdown',e=>{
    start=e.pointerType==='touch'&&e.isPrimary?[e.clientX,e.clientY,e.pointerId]:null;
  });
  button.addEventListener('pointercancel',()=>{start=null});
  button.addEventListener('pointerup',e=>{
    const down=start;start=null;
    if(!down||down[2]!==e.pointerId||Math.hypot(e.clientX-down[0],e.clientY-down[1])>9)return;
    if(!button.contains(document.elementFromPoint(e.clientX,e.clientY)))return;
    if(button===fitBtn)fitImage();else setZoom(1);
  });
}
$('[data-zoom-in]',viewer).addEventListener('click',()=>setZoom(scale*1.5));
$('[data-zoom-out]',viewer).addEventListener('click',()=>setZoom(scale/1.5));
$('[data-actual]',viewer).addEventListener('click',()=>setZoom(1));
viewer.addEventListener('keydown',e=>{
  const moves={ArrowLeft:[74,0],ArrowRight:[-74,0],ArrowUp:[0,74],ArrowDown:[0,-74]};
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key in moves){x+=moves[e.key][0];y+=moves[e.key][1];renderImage()}
  else if(e.key==='+'||e.key==='=')setZoom(scale*1.4);
  else if(e.key==='-')setZoom(scale/1.4);
  else if(e.key==='0')fitImage();
  else return;
  e.preventDefault();
});
const position=e=>{
  const r=stage.getBoundingClientRect();
  return [e.clientX-r.left,e.clientY-r.top];
};
stage.addEventListener('wheel',e=>{
  e.preventDefault();
  setZoom(scale*Math.exp(-clamp(e.deltaY*(e.deltaMode?12:1),-160,160)*.0025),position(e));
},{passive:false});
stage.addEventListener('dblclick',e=>setZoom(scale<=fitted*1.01?Math.max(1,fitted*2):fitted,position(e)));
function gesture(){
  const [a,b]=Array.from(pointers.values());
  if(!b)return [a[0],a[1],0];
  return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])];
}
stage.addEventListener('pointerdown',e=>{
  if(e.button!==0||pointers.size>=2)return;
  pointers.set(e.pointerId,position(e));
  stage.setPointerCapture(e.pointerId);
});
stage.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId))return;
  const [px,py,dist]=gesture();
  pointers.set(e.pointerId,position(e));
  const [nx,ny,delta]=gesture();
  x+=nx-px;y+=ny-py;
  if(dist>1&&delta>1)setZoom(scale*delta/dist,[nx,ny]);
  else renderImage();
});
['pointerup','pointercancel','lostpointercapture'].forEach(type=>stage.addEventListener(type,e=>pointers.delete(e.pointerId)));

// Each material setting selects a pair of archived renders.
const weather=$('#wear-gallery'), amount=$('#amount'), recipes=$('#presets');
const modes=data.wear;
let wearAsset='barrel',mode='paint';
const dialLabels=all('[data-amount]',weather);
const prettyNum=n=>n.toLocaleString('en-US');
function showWeather(){
  const isPaint=mode==='paint';
  const isRecipe=mode.startsWith('recipe-');
  const current=dialLabels[+amount.value];
  const file=isPaint?current.dataset.amount:mode;
  const source=modes.counts[wearAsset];
  const [size,count,seeds]=source[file];
  const [,title,caption]=[...modes.effects,...modes.presets].find(([name])=>name===mode);
  const titleText=title+(isPaint?' · '+current.textContent:'');
  const value=current.textContent;
  amount.style.setProperty('--fill',(100*Number(amount.value)/6)+'%');
  amount.setAttribute('aria-valuetext',value);
  $('#amount-label').value=value;
  dialLabels.forEach(b=>b.setAttribute('aria-pressed',String(isPaint&&b===current)));
  all('[data-effect]',weather).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.effect===mode)));
  recipes.value=isRecipe?mode:'';
  recipes.classList.toggle('on',isRecipe);
  $('#wear-slider').hidden=!isPaint;
  $('.wear-setting').hidden=isPaint;
  $('.wear-setting').textContent=title;
  $('#wear-note').textContent=caption||L('每个预设保存图层、顺序、底材响应和种子，可以在软件里继续调整。','Each editable recipe saves its layer order, substrate response and seeds.');
  $('#wear-res').textContent=size+'²';
  $('#wear-seed').textContent=seeds.join(' / ');
  $('#wear-count').textContent=prettyNum(count);
  for(const frame of ['far','near']){
    const side=$('.'+frame,weather);
    showImage(side,'wear/'+wearAsset+'/'+file+'-'+frame,[data.subjects[wearAsset],titleText,$('figcaption',side.parentNode).textContent].join(' · '));
  }
}
bindGroup(weather,'wear-asset',key=>{
  wearAsset=key;
  showWeather();
  all('.fields figure').forEach((figure,i)=>showImage(figure,'field/'+key+'-'+['potential0','field0','weight0'][i],data.subjects[key]+' · '+$('strong',figure).textContent));
});
bindGroup(weather,'effect',key=>{mode=key;showWeather()});
bindGroup(weather,'amount',(key,button)=>{amount.value=dialLabels.indexOf(button);showWeather()});
amount.addEventListener('input',showWeather);
recipes.addEventListener('change',()=>{mode=recipes.value||'paint';showWeather()});
bindGroup($('.substrate'),'base',key=>showImage($('.substrate .picture'),'field/'+key,modes.bases[key]+L('底材',' substrate')));

// Production protection, separate from mask-generation accuracy.
const art=$('.art-demo');
const swipe=$('.art-photo',art);
bindGroup(art,'art',subject=>{
  const [title,copy,...stats]=data.guarded[subject];
  showImage($('[data-before]',swipe),'art/'+subject+'-matched',title+L(' · 未编辑',' · Unedited'));
  showImage($('[data-after]',swipe),'art/'+subject+'-baked',title+L(' · 已烘焙',' · Baked'));
  swipe.dispatchEvent(new Event('reset-split'));
  $('input',swipe).setAttribute('aria-label',L('左右拖动比较','Drag to compare')+' · '+title);
  $('.art-result h3',art).textContent=title;
  $('.art-result p',art).textContent=copy;
  all('dd',art).forEach((dd,i)=>dd.textContent=(i===0?'0 / ':'')+stats[i]);
});
$('[data-art-zoom]').addEventListener('click',()=>openImage($('[data-after]',swipe)));
bindGroup($('.letter-study'),'letter',(key,b)=>showImage($('.letter-study .picture'),'art/letters-'+key,'MATE 12 · '+b.textContent));

// Only encoded assets that really exist are selectable. A mask has no fabricated "before".
const maps=$('.map-view'),mapPair=$('.map-pictures',maps);
let channel='color',detail=true;
function chooseChannel(){
  const [title,note]=data.channels[channel];
  const mask=channel==='weight'||channel==='lock';
  const lit=channel==='beauty';
  mapPair.classList.toggle('single',mask);
  $('.map-caption h3',maps).textContent=title;
  $('.map-caption p',maps).textContent=note;
  $('.map-scope .caption',maps).textContent=lit?L('实渲','Render')+' · 512 × 512':detail?L('原尺寸裁片','Native crop')+' · 768 × 768':L('图集缩略图','Atlas preview')+' · 960 × 960';
  all('[data-phase]',maps).forEach(fig=>{
    const phase=fig.dataset.phase;
    const primary=phase==='reference';
    fig.hidden=primary&&mask;
    if(fig.hidden)return;
    const suffix=mask?'':primary?L('未编辑','Reference'):L('编辑后','Edited');
    const key='maps/'+(mask?'':phase+'-')+channel+(detail?'-detail':'');
    $('figcaption',fig).textContent=suffix||title;
    showImage(fig,key,[title,suffix,detail?(lit?L('近景','Close-up'):L('局部','Crop')):L('全图','Full')].filter(Boolean).join(' · '));
  });
}
bindGroup(maps,'map',key=>{channel=key;chooseChannel()});
bindGroup(maps,'detail',val=>{detail=val==='1';chooseChannel()});

bindGroup($('.crop-lab'),'crop',name=>{
  const [title,note]=data.crops[name];
  all('.tiles figure').forEach((fig,i)=>showImage(fig,'tile/'+name+'-'+i,title+' · '+$('strong',fig).textContent));
  $('#tile-note').textContent=note;
});
const rendererLab=$('#renderer-lab');
const selection={subject:'camera',route:'A',version:'2',angle:'full'};
function paintEngines(){
  const {subject,route,version,angle}=selection;
  const id=route+version;
  const {captures,angles,engineNote}=data.renderers;
  all('figure[data-engine]',rendererLab).forEach(fig=>{
    const key=[subject,id,fig.dataset.engine,angle].join('-');
    showImage(fig,'renders/'+key,[$('strong',fig).textContent,captures[subject],angles[angle],id].join(' · '));
  });
  $('#condition').textContent=id;
  $('.render-result p').textContent=engineNote[subject];
}
Object.keys(selection).forEach(key=>bindGroup(rendererLab,key,v=>{selection[key]=v;paintEngines()}));

// Use the archived study counts, keeping each denominator with its own protocol.
const study=data.study;
bindGroup($('.mip-example'),'mip',id=>{
  const [,label,changed]=study.levels.find(([name])=>name===id);
  showImage($('.mip-example .picture'),'study/'+id,label+' · '+L('警示贴花','Warning decal'));
  $('.mip-count b').textContent=prettyNum(changed);
});
let metric=2,filterIndex=1;
const graph=$('.research-panel');
function displayResults(){
  const measure=study.graphLabels[metric===2?0:1];
  $('#metric-label').textContent=measure;
  all('tbody tr',graph).forEach((row,index)=>{
    const values=study.methods[index][filterIndex];
    $('.score i',row).style.width=values[metric]+'%';
    $('.score b',row).textContent=values[metric].toFixed(2)+'%';
    $('td:last-child',row).textContent=prettyNum(values[0]);
  });
  const [,low,high]=study.methods.find(([name])=>name==='PCM');
  $('.chart-conclusion').textContent=filterIndex===1?
    L('三线性 1× 下，PCM 的保护中心变化数为零，'+measure+'率为 '+low[metric].toFixed(2)+'%。','At trilinear 1×, PCM has zero protected changes and '+low[metric].toFixed(2)+'% '+measure.toLowerCase()+'.'):
    L('AF 16× 下，PCM 仍有 4,278 个保护中心变化，'+measure+'率为 '+high[metric].toFixed(2)+'%。OPEN 的变化数上升到 5,539。','At AF 16×, PCM leaves 4,278 protected changes with '+high[metric].toFixed(2)+'% '+measure.toLowerCase()+'. OPEN leaves 5,539 changes.');
}
bindGroup(graph,'filter',value=>{filterIndex=+value;displayResults()});
bindGroup(graph,'metric',value=>{metric=+value;displayResults()});
const probe=$('.residual-demo'),replay=$('#replay-engine');
let framing='edit';
function displayHeatmap(){
  const code=replay.value;
  const [view,heat,v,total,peak,excess]=study.residuals[code][framing];
  const root=study.names[code]+' · '+data.renderers.angles[framing]+' · ';
  all('figure',probe).forEach((fig,i)=>showImage(fig,i?heat:view,root+$('strong',fig).textContent));
  const values=[prettyNum(v)+' / '+prettyNum(total),peak,prettyNum(excess)];
  all('.local-totals b',probe).forEach((b,i)=>b.textContent=values[i]);
}
bindGroup(probe,'probe',id=>{framing=id;displayHeatmap()});
replay.addEventListener('change',displayHeatmap);

const tour=$('#screen-tour');
const annotated=$('.annotated img',tour);
const pins=all('[data-pin]',tour),captions=all('[data-tip]',tour);
let screenIndex=0;
bindGroup(tour,'screen',id=>{
  screenIndex=Number(id);
  const [title,key,points]=data.tour[screenIndex];
  showImage(annotated,key,title);
  points.forEach(([xPos,yPos,label,copy],i)=>{
    pins[i].style.setProperty('--x',xPos+'%');
    pins[i].style.setProperty('--y',yPos+'%');
    pins[i].setAttribute('aria-label',L('放大查看','Enlarge')+' · '+label);
    $('strong',captions[i]).firstChild.textContent=label+' ';
    $('span span',captions[i]).textContent=copy;
  });
});
pins.forEach((pin,i)=>{
  [pin,captions[i]].forEach(node=>{
    node.addEventListener('click',()=>{
      const point=data.tour[screenIndex][2][i];
      openImage(annotated,[point[0],point[1],innerWidth<600?4.6:2.65]);
      $('#zoom-title').textContent=data.tour[screenIndex][0]+' · '+point[2];
    });
    for(const event of ['pointerenter','focus','pointerleave','blur'])node.addEventListener(event,()=>{
      const on=event==='focus'||event==='pointerenter';
      captions[i].classList.toggle('selected',on);
      pin.classList.toggle('selected',on);
    });
  });
});

const inspection=$('.inspection');
bindGroup(inspection,'inspect',angle=>{
  all('figure',inspection).forEach((figure,i)=>{
    showImage(figure,'camera/'+angle+'-'+i,data.details[angle]+' · '+$('strong',figure).textContent);
  });
});

const review=$('.proposal-review');
bindGroup(review,'review-asset',key=>{
  const [name,caption,proposed,approved]=data.reviews[key];
  $('.review-story',review).textContent=caption;
  all('figure',review).forEach((figure,i)=>{
    const mode=['original','ai','review'][i];
    showImage(figure,'geometry/'+key+'-'+mode,name+' · '+$('strong',figure).textContent);
    if(i) $('.review-count',figure).textContent=i===1?proposed:approved;
  });
});
})();
