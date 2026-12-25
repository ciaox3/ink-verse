'use strict';
const q=id=>document.getElementById(id), root=document.body, view=q('view'), writing=q('writing');
let work,history=[],redo=[],active=null,cells=[],byCell=new Map(),penOnly=true,erase=false,peek=false,locked=true,sz=55,resizePending=false;
const punctRE=/\p{P}/u;
const whitespaceRE=/\s/u;
// Built-in verse uses spaces to record original phrase breaks. Supply editorial punctuation only for unpunctuated poems.
const verseOverrides={
 '木蘭詩':{'問女何所思':'？','問女何所憶':'？','軍書十二卷':'，','可汗問所欲':'，','安能辨我是雄雌':'？'},
 '春江花月夜':{'何處春江無月明':'？','江畔何人初見月':'？','江月何年初照人':'？','誰家今夜扁舟子':'？','何處相思明月樓':'？'},
 '行行重行行':{'會面安可知':'？'},
 '西北有高樓':{'誰能為此曲':'？'},
 '涉江采芙蓉':{'采之欲遺誰':'？'},
 '明月皎夜光':{'玄鳥逝安適':'？','虛名復何益':'？'},
 '冉冉孤生竹':{'軒車來何遲':'？','賤妾亦何為':'？'},
 '迢迢牽牛星':{'相去復幾許':'？'},
 '迴車駕言邁':{'焉得不速老':'？','豈能長壽考':'？'},
 '東城高且長':{'何為自結束':'？'},
 '生年不滿百':{'何不秉燭遊':'？','何能待來茲':'？'},
 '凜凜歲云暮':{'焉能凌風飛':'？'},
 '客從遠方來':{'誰能別離此':'？'},
 '明月何皎皎':{'愁思當告誰':'？'}
};
function annotateVerse(text,title){
 if(punctRE.test(text))return text;
 const overrides=verseOverrides[title]||{};let i=0;
 return text.replace(/[^\s]+/gu,phrase=>{const mark=overrides[phrase]||((i+1)%2?'，':'。');i++;return phrase+mark});
}
function parseSegment(text){
 const tokens=[];let leading='';
 for(const ch of text){
  if(whitespaceRE.test(ch))continue;
  if(punctRE.test(ch)){
   if(tokens.length)tokens.at(-1).after+=ch;else leading+=ch;
  }else{tokens.push({ch,before:leading,after:''});leading=''}
 }
 return tokens;
}
function makeMark(text,before=false){
 const mark=document.createElement('span');mark.className='punct'+(before?' before':'');
 mark.textContent=text;mark.setAttribute('aria-hidden','true');return mark;
}
const punctuationGap=10;
const n=()=>Math.max(4,Math.min(24,Math.round(+q('count').value||10)));
function populate(){q('work').replaceChildren();library[q('category').value].forEach((w,i)=>q('work').add(new Option(w[0],i)));q('custom').hidden=q('category').value!=='自訂字帖'}
function choose(){finish();work=library[q('category').value][+q('work').value];history=[];redo=[];render();edge(false)}
function styles(){root.style.setProperty('--fade',q('fade').value/100);root.style.setProperty('--font',({kai:'InkKai,"Kaiti TC","STKaiti",InkSerif,serif',song:'InkSerif,"Songti TC",serif',hei:'InkSans,"PingFang TC",sans-serif'})[q('font').value]);q('paper').classList.toggle('peek',peek)}
function indexHistory(){byCell=new Map();for(const action of history)for(const s of action.strokes.values()){if(!byCell.has(s.i))byCell.set(s.i,[]);byCell.get(s.i).push(s)}}
function render(){
 if(!work)return;if(active){resizePending=true;return}
 styles();const vertical=q('direction').value==='v',count=n(),marks=q('punctuation').checked;
 q('paper').classList.toggle('show-punct',marks);root.style.setProperty('--punct-gap',punctuationGap+'px');
 sz=q('fit').checked?Math.max(24,Math.min(100,Math.floor((((vertical?view.clientHeight-130:view.clientWidth-50)||500)-(marks?count*punctuationGap:0))/count))):+q('size').value;
 root.style.setProperty('--size',sz+'px');q('sizevalue').textContent=sz+'px';q('size').disabled=q('fit').checked;
 q('paper').classList.toggle('vertical',vertical);view.style.direction=vertical?'rtl':'ltr';q('title').textContent=work[0];q('author').textContent=work[1];
 writing.replaceChildren();cells=[];let poetry=['長篇古詩','古詩十九首'].includes(q('category').value),source=poetry?annotateVerse(work[2],work[0]):work[2],segments=q('layout').value==='fixed'?[source]:source.split(poetry?/\s+/:/\n+/),idx=0;
 let frag=document.createDocumentFragment();
 for(const seg of segments){let chars=parseSegment(seg);for(let start=0;start<chars.length;start+=count){const row=document.createElement('div');row.className='row';for(const token of chars.slice(start,start+count)){const cell=document.createElement('div');cell.className='cell '+q('mode').value+' '+q('grid').value;cell.dataset.i=idx++;let g=q('grid').value;if(g==='rice'||g==='field'){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('class','guide');const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d','M50 0V100 M0 50H100'+(g==='rice'?' M0 0L100 100 M100 0L0 100':''));p.setAttribute('stroke','#cfc5ae');p.setAttribute('stroke-width','.7');p.setAttribute('stroke-dasharray','4 5');svg.append(p);cell.append(svg)}const glyph=document.createElement('div');glyph.className='glyph';glyph.textContent=token.ch;cell.append(glyph);cells.push({el:cell,canvas:null,ctx:null});const slot=document.createElement('div');slot.className='cell-slot';slot.append(cell);if(token.before)slot.append(makeMark(token.before,true));if(token.after)slot.append(makeMark(token.after));row.append(slot)}frag.append(row)}}
 writing.append(frag);indexHistory();for(const i of byCell.keys())repaint(i);status();
}
function ensureCanvas(i){const c=cells[i];if(!c)return null;if(!c.canvas){const cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');let d=Math.min(devicePixelRatio||1,2);cv.width=cv.height=Math.max(1,Math.round(c.el.clientWidth*d));cv.style.pointerEvents='none';c.el.append(cv);c.canvas=cv;c.ctx=cv.getContext('2d');c.ctx.setTransform(cv.width/c.el.clientWidth,0,0,cv.height/c.el.clientHeight,0,0)}return c}
function brush(ctx,s,p0,p1,w,h){ctx.save();ctx.globalCompositeOperation=s.erase?'destination-out':'source-over';ctx.fillStyle=ctx.strokeStyle=s.color;ctx.lineCap=ctx.lineJoin='round';const width=s.erase?s.width:s.width*(s.pressureEnabled?(.75+.5*p1[2]):1);ctx.lineWidth=width;ctx.beginPath();if(!p0){ctx.arc(p1[0]*w,p1[1]*h,width/2,0,2*Math.PI);ctx.fill()}else{ctx.moveTo(p0[0]*w,p0[1]*h);ctx.lineTo(p1[0]*w,p1[1]*h);ctx.stroke();if(p0[0]===p1[0]&&p0[1]===p1[1]){ctx.beginPath();ctx.arc(p1[0]*w,p1[1]*h,width/2,0,2*Math.PI);ctx.fill()}}ctx.restore()}
function repaint(i){let c=cells[i],strokes=byCell.get(i)||[];if(!c||(!c.canvas&&!strokes.length))return;c=ensureCanvas(i);const w=c.el.clientWidth,h=c.el.clientHeight;c.ctx.clearRect(0,0,w,h);for(const s of strokes)for(let j=0;j<s.p.length;j++)brush(c.ctx,s,j&&!s.p[j][3]?s.p[j-1]:null,s.p[j],w,h)}
function status(){q('status').textContent=`全文 ${cells.length} 字・每行上限 ${n()} 字`;q('undo').disabled=!history.length;q('redo').disabled=!redo.length}
function coords(e,i){const b=cells[i].el.getBoundingClientRect();return [(e.clientX-b.left-cells[i].el.clientLeft)/cells[i].el.clientWidth,(e.clientY-b.top-cells[i].el.clientTop)/cells[i].el.clientHeight,e.pressure>0?Math.max(.12,e.pressure):.5,false,Number.isFinite(e.pressure)?e.pressure:null,Number.isFinite(e.timeStamp)?e.timeStamp:performance.now()]}
function addPoint(i,e){if(!cells[i])return;let s=active.action.strokes.get(i);if(!s){s={i,erase:active.action.erase,width:active.action.width,color:active.action.color,pressureEnabled:active.action.pressureEnabled,p:[]};active.action.strokes.set(i,s);if(!byCell.has(i))byCell.set(i,[]);byCell.get(i).push(s)}const c=ensureCanvas(i),p=coords(e,i),prev=s.p.at(-1);if(prev&&!s.erase){const delta=Math.hypot((p[0]-prev[0])*c.el.clientWidth,(p[1]-prev[1])*c.el.clientHeight);if(delta<active.action.minDistance)return} s.p.push(p);brush(c.ctx,s,prev,p,c.el.clientWidth,c.el.clientHeight)}
function cursor(e){const c=q('erasercursor');if(!erase||!locked||!e){c.classList.remove('visible');return}const b=view.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom){c.classList.remove('visible');return}let w=+q('eraseSize').value;c.style.width=c.style.height=w+'px';c.style.left=e.clientX+'px';c.style.top=e.clientY+'px';c.classList.add('visible')}
function eraserPoint(e){
 // Sample only previously inked cells; eraser can span nearby squares.
 const rad=active.action.width/2,prev=active.lastEvent||e;
 for(const i of active.inkCells){const c=cells[i];if(!c)continue;const b=c.el.getBoundingClientRect();if(Math.max(prev.clientX,e.clientX)+rad<b.left||Math.min(prev.clientX,e.clientX)-rad>b.right||Math.max(prev.clientY,e.clientY)+rad<b.top||Math.min(prev.clientY,e.clientY)-rad>b.bottom)continue;
 const s=active.action.strokes.get(i);
 if(!s){addPoint(i,prev)}else{ // do not connect across a gap in an earlier visit to this cell
 const p=coords(prev,i),last=s.p.at(-1);if(!last||Math.abs(last[0]-p[0])+Math.abs(last[1]-p[1])>.01){const c2=ensureCanvas(i);p[3]=true;s.p.push(p);brush(c2.ctx,s,null,p,c2.el.clientWidth,c2.el.clientHeight)}
 }
 addPoint(i,e)
 }active.lastEvent={clientX:e.clientX,clientY:e.clientY,pressure:e.pressure}
}
function process(e,initial=false){
 if(active.action.erase)eraserPoint(e);
 else {
  // A pen that has lifted may send a final hovering move before pointerup.
  if(!initial&&active.action.tailGuard&&active.type==='pen'&&e.pressure===0&&(e.buttons===0||active.seenPressure))return;
  if(e.pressure>0)active.seenPressure=true;
  addPoint(active.i,e)
 }cursor(e)
}
function trimTail(a){
 // Only trim a short, low-pressure, sharply turning tail on a pressure-capable pen.
 // Do not shorten a deliberate curved or hooked stroke with sustained pressure.
 if(!a.action.tailGuard||a.action.erase||a.type!=='pen')return;
 const s=a.action.strokes.get(a.i),c=cells[a.i];if(!s||!c||s.p.length<4)return;
 const p=s.p,w=c.el.clientWidth,h=c.el.clientHeight,last=p.at(-1);
 const cap={raw:4,balanced:6,stable:9}[a.action.stability],windowMs=110;
 const dist=(x,y)=>Math.hypot((x[0]-y[0])*w,(x[1]-y[1])*h);
 let start=p.length-1,length=0;
 while(start>1&&start>=p.length-5){
   const q=p[start],prev=p[start-1],step=dist(q,prev);
   if(q[4]===null||q[4]>.23||last[5]-prev[5]>windowMs||length+step>cap)break;
   length+=step;start--;
 }
 if(start===p.length-1||start<1||length<.7)return;
 const prior=p.slice(Math.max(0,start-5),start+1),peak=Math.max(...prior.map(q=>q[4]||0));
 if(peak<.28||p.slice(start+1).some(q=>(q[4]||0)>peak*.55))return;
 // Find an earlier point at least ~1.5 px away to estimate the incoming direction.
 let k=start-1;while(k>0&&dist(p[k],p[start])<1.5)k--;
 const vx=(p[start][0]-p[k][0])*w,vy=(p[start][1]-p[k][1])*h;
 const tx=(last[0]-p[start][0])*w,ty=(last[1]-p[start][1])*h;
 const norm=Math.hypot(vx,vy)*Math.hypot(tx,ty);
 if(norm<.5||(vx*tx+vy*ty)/norm>.45)return;
 s.p.length=start+1;repaint(a.i)
}
function finish(e){if(!active||(e&&e.pointerId!==active.pid))return;if(e&&e.type==='pointerup'&&Number.isFinite(e.clientX)&&(active.action.erase||!active.action.tailGuard))process(e);const a=active;if(e?.type==='pointerup')trimTail(a);active=null;try{if(writing.hasPointerCapture(a.pid))writing.releasePointerCapture(a.pid)}catch{}if(a.action.strokes.size){history.push(a.action);redo=[]}status();if(e?.pointerType==='touch'||e?.type==='pointercancel')cursor(null);if(resizePending){resizePending=false;render()}}
function prevent(e){if(locked&&e.cancelable)e.preventDefault()}
view.addEventListener('touchstart',prevent,{passive:false});view.addEventListener('touchmove',prevent,{passive:false});view.addEventListener('contextmenu',e=>e.preventDefault());view.addEventListener('selectstart',e=>e.preventDefault());view.addEventListener('dragstart',e=>e.preventDefault());
writing.addEventListener('pointerdown',e=>{
 if(!locked)return;prevent(e);if(e.pointerType==='mouse'&&e.button!==0)return;if(penOnly&&e.pointerType==='touch')return;
 let el=e.target.closest('.cell');if(!el)return;
 if(active){if(e.pointerType==='pen'&&active.type==='touch'){finish()}else return}
 window.getSelection()?.removeAllRanges();
 const stability=q('stability').value;const action={erase,width:erase?+q('eraseSize').value:+q('width').value,color:q('color').value,stability,minDistance:{raw:0,balanced:.65,stable:1.25}[stability],tailGuard:q('tailGuard').checked,pressureEnabled:q('pressure').checked,strokes:new Map()};
 active={i:+el.dataset.i,pid:e.pointerId,type:e.pointerType,action,inkCells:[...byCell.keys()],lastEvent:null,seenPressure:false};try{writing.setPointerCapture(e.pointerId)}catch{}process(e,true);status();
},{passive:false});
window.addEventListener('pointermove',e=>{if(!active||e.pointerId!==active.pid){if(e.pointerType!=='touch'&&view.contains(e.target))cursor(e);return}prevent(e);let events;try{events=e.getCoalescedEvents?.()}catch{}if(events?.length){for(const v of events)process(v);const last=events.at(-1);if(last.clientX!==e.clientX||last.clientY!==e.clientY)process(e)}else process(e)},{passive:false});
for(const ev of ['pointerup','pointercancel'])window.addEventListener(ev,e=>{if(active&&active.pid===e.pointerId){prevent(e);finish(e)}},{passive:false});
writing.addEventListener('lostpointercapture',e=>finish(e));view.addEventListener('pointerleave',()=>{if(!active)cursor(null)});window.addEventListener('blur',()=>finish());
function edge(end){const vertical=q('direction').value==='v';view.scrollTop=vertical?0:(end?view.scrollHeight:0);view.scrollLeft=vertical?(end?-view.scrollWidth:0):0}
function step(dir){const vertical=q('direction').value==='v';if(vertical){view.scrollLeft-=dir*Math.max(60,view.clientWidth-sz*2)}else{view.scrollTop+=dir*Math.max(60,view.clientHeight-sz*2)}}
function setLocked(value){finish();locked=value;view.classList.toggle('locked',locked);view.classList.toggle('moving',!locked);q('lock').classList.toggle('on',locked);q('lock').setAttribute('aria-pressed',String(locked));q('lock').textContent=locked?'🔒 鎖定書寫':'✋ 移動長卷';q('guideStatus').textContent=locked?'寫字不移動；按鎖定鍵切換移動。':'自由捲動，不落筆；按此鍵回到書寫。';cursor(null)}
function setTool(eraser){finish();erase=eraser;q('pen').classList.toggle('on',!erase);q('eraser').classList.toggle('on',erase);q('eraseSizeLabel').hidden=!erase;q('widthLabel').hidden=erase;cursor(null);if(!locked)setLocked(true)}
for(let k of Object.keys(library))q('category').add(new Option(k,k));
q('category').onchange=()=>{populate();choose()};q('work').onchange=choose;
q('generate').onclick=()=>{if(!q('customtext').value.trim())return;library['自訂字帖'][0]=[q('customtitle').value.trim()||'自訂字帖','自訂文字',q('customtext').value];populate();choose()};
for(let b of document.querySelectorAll('[data-n]'))b.onclick=()=>{q('count').value=b.dataset.n;render()};
q('count').onchange=()=>{q('count').value=n();render()};
for(let id of ['mode','direction','grid','layout','fit','punctuation'])q(id).onchange=()=>{render();if(id==='direction')edge(false)};
q('size').oninput=render;q('fade').oninput=styles;q('font').onchange=styles;
q('pen').onclick=()=>setTool(false);q('eraser').onclick=()=>setTool(true);
q('eraseSize').oninput=()=>{q('eraseValue').textContent=q('eraseSize').value+'px';q('erasercursor').style.width=q('erasercursor').style.height=q('eraseSize').value+'px'};
q('undo').onclick=()=>{finish();let a=history.pop();if(a){redo.push(a);indexHistory();for(let i of a.strokes.keys())repaint(i);status()}};
q('redo').onclick=()=>{finish();let a=redo.pop();if(a){history.push(a);indexHistory();for(let i of a.strokes.keys())repaint(i);status()}};
q('clear').onclick=()=>{finish();if(history.length&&!confirm('清除本篇所有筆跡？'))return;history=[];redo=[];byCell.clear();for(let c of cells){if(c.canvas){c.canvas.width=c.canvas.height=0;c.canvas.remove();c.canvas=c.ctx=null}}status()};
q('lock').onclick=()=>setLocked(!locked);
q('input').onclick=()=>{finish();penOnly=!penOnly;q('input').classList.toggle('on',penOnly);q('input').setAttribute('aria-pressed',String(penOnly));q('input').textContent=penOnly?'僅觸控筆':'手指／觸控筆'};
q('peek').onclick=()=>{peek=!peek;q('peek').textContent=peek?'隱藏範字':'顯示範字';q('peek').classList.toggle('on',peek);styles()};
q('focus').onclick=()=>{let f=root.classList.toggle('focus');q('focus').textContent=f?'退出專注':'專注模式';render()};
q('top').onclick=()=>edge(false);q('end').onclick=()=>edge(true);q('prevScreen').onclick=()=>step(-1);q('nextScreen').onclick=()=>step(1);
populate();choose();setLocked(true);
let last='';new ResizeObserver(()=>{let key=view.clientWidth+':'+view.clientHeight;if(key!==last){last=key;if(q('fit').checked)render()}}).observe(view);
if('serviceWorker' in navigator&&location.protocol!=='file:'){
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>reg.update()).catch(console.warn);
 let controlled=!!navigator.serviceWorker.controller,refreshing=false;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(controlled&&!refreshing&&!history.length){refreshing=true;location.reload()}else if(controlled){q('guideStatus').textContent='新版本已就緒，完成練習後請重新開啟。'}controlled=true});
}
