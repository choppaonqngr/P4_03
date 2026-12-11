const $ = selector => document.querySelector(selector);
const view = $('#view'), dlg = $('dialog'), nav = $('nav');
const actions = $('#scene-actions'), modelTools = $('#model-tools');
let s=0, flags=Array(6).fill(0), busy=false, flowOpen=false;
let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches, room, pose;
try { if(location.hash!=='#static') room=makeRoom(view); }
catch(error) { console.warn('Переход к сохранённым кадрам',error); }

const icon = path => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" aria-hidden="true"><path d="'+path+'"/></svg>';
$('#full').innerHTML=icon('M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6');
$('#settings').innerHTML=icon('M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M7 4v4h4V4zM13 10v4h4v-4zM7 16v4h4v-4z');
nav.innerHTML=scenes.map(([name],i)=>'<button aria-label="'+(i+1)+' · '+name+'">0'+(i+1)+'<span>'+name+'</span></button>').join('');
[...nav.children].forEach((button,i)=>button.onclick=()=>go(i));

function labels(){
 if(!room||busy) return;
 const k=flags[s], w=view.clientWidth, h=view.clientHeight;
 const fontSize=Math.max(12,Math.min(16,w/43));
 const labels=[
  [{p:[-3.27,2.4,-2.66],u:.2,v:.21,text:'Электрощит',target:2},{p:[-.42,3,-1.92],u:.63,v:.13,text:'Вытяжка',target:4}],
  [],
  [{p:[-3.02,1.42,-2.58],u:.81,v:.73,text:'Пост 2 → '+lab.phase}],
  [{p:[1.26,2.25,-2.86],u:.25,v:.16,text:remaining()<1e-7?'Связь отключена':k?'Резерв · 100 Вт':'Управление и связь'}],
  [{p:[-.42,3,-1.92],u:.53,v:.11,text:'Вытяжка',color:A}],
  [{p:[-2.32,1.5,.26],u:.23,v:.79,text:'Работает пост № 1'}]
 ][s];
 $('#tags').innerHTML=labels.map(({p,u,v,text,target,color='#e4ebf2'})=>{
  const a=room.project(p);
  if(a.x<-.96||a.x>.96||a.y<-.96||a.y>.96) return '';
  const x=(1+a.x)*w/2, y=(1-a.y)*h/2, bw=(text.length*.53+1.8)*fontSize, bh=fontSize*1.9;
  const X=clamp(u*w,bw/2+4,w-bw/2-4), Y=v*h;
  return line(x,y,X,Y,'#aebac6','',1)
   +'<circle cx="'+x+'" cy="'+y+'" r="3.5" fill="'+color+'"/>'
   +'<rect '+(target?'data-target="'+target+'"':'')+' x="'+(X-bw/2)+'" y="'+(Y-bh/2)+'" width="'+bw+'" height="'+bh+'" rx="4" fill="#171f28" stroke="#5b6875"/>'
   +'<text x="'+X+'" y="'+(Y+fontSize*.35)+'" font-size="'+fontSize+'" fill="'+color+'" text-anchor="middle">'+text+'</text>';
 }).join('');
}

function draw(){if(room&&pose){room.draw(...pose);labels();}}
function resize(){if(room&&view.clientWidth&&view.clientHeight){room.resize(view.clientWidth,view.clientHeight);draw();}}
new ResizeObserver(resize).observe(view);
function controls(){
 $('#prev').disabled=busy||!s;
 $('#next').disabled=busy||s===5;
 [...nav.children].forEach((button,i)=>{
  button.disabled=busy;
  if(i===s) button.setAttribute('aria-current','step');
  else button.removeAttribute('aria-current');
 });
 actions.inert=busy;
 $('#flow-controls').inert=busy;
 modelTools.inert=busy;
}
function renderActions(){
 const focus=document.activeElement;
 const dataId=Object.entries(focus?.dataset||{}).find(([key])=>['action','phase','schedule'].includes(key));
 const next=actionsFor(s,flags[s],flowOpen);
 if(actions.innerHTML===next||actions.dataset.markup===next) return;
 const keep=actions.contains(focus)&&dataId;
 actions.innerHTML=next;
 actions.dataset.markup=next;
 if(keep) actions.querySelector('[data-'+dataId[0]+'="'+dataId[1]+'"]')?.focus({preventScroll:true});
}
function paint(fade=false){
 const k=flags[s];
 document.body.dataset.scene=s;
 const titles=['Команда 03 · Проект P4 · Группа 2','M1 · Расписание','M2 · Электрощит','M3 · Резервное питание','M4 · Вентиляция','Итог'];
 $('#copy').innerHTML='<p class="kicker">'+titles[s]+'</p><h1>'+titleFor(s)+'</h1><div class="details">'+content(s,k)+'</div>';
 renderActions();
 $('#flow-controls').hidden=s!==4||!flowOpen;
 if(s===4){
  $('#airflow').value=Math.round(lab.flow*1000);
  $('#flow-value').textContent=fmt(lab.flow,3)+' кг/с';
  $('#airflow').setAttribute('aria-valuetext',$('#flow-value').textContent);
 }
 modelTools.hidden=!room;
 if(room) room.state(s,k,fade&&!reduced);
 else {
  const poster=$('#poster');
  const source='frames/'+s+(s===2&&lab.phase==='B'?'B':k)+'.webp';
  poster.hidden=false;
  poster.alt='Модель хаба. '+scenes[s][0];
  if(poster.getAttribute('src')!==source) poster.src=source;
 }
 if(dlg.open) updateAnalysis();
 controls();resize();wake();
}
function setFlowOpen(value){
 flowOpen=value;
 paint();
}
function act(){
 if(busy||s<1||s>4)return;
 stopClock();
 if(s===2){
  lab.phase=lab.phase==='A'?'C':'A';
  flags[2]=+(lab.phase==='C');
 }else{
  flags[s]^=1;
  if(s===3)lab.elapsed=flags[3]?60:0;
 }
 paint(s===3&&flags[s]);
}


function go(i,intro=false){
 if(busy||i<0||i>5||i===s&&!intro)return;
 stopClock();let prev=s;s=i;drag=null;flowOpen=false;modelTools.open=false;Object.assign(orbit,{yaw:0,pitch:0,scale:1});busy=!!room&&!reduced;document.body.classList.toggle('instant',reduced);document.body.classList.toggle('busy',busy);
 paint();window.scrollTo(0,0);if(!room)return;
 let end=room.stops[s],start=intro?[[13,14,20],[0,1.9,0],16]:pose;
 function finish(){pose=end;room.roof.visible=false;room.refresh=true;busy=false;document.body.classList.remove('busy');controls();draw();wake()}
 if(!busy)return finish();
 room.roof.visible=intro;
 const mid=[null,[[6,7.8,14],[-.6,1.5,.3],10.8],[[-2.48,5.72,2.45],[-2.3,1.85,-1.2],7.3],[[-.1,3.9,.8],[0,1.85,-2.5],8.4],[[6,5.4,8.7],[1,2.15,-1.85],7.5],[[7,8,14],[-.45,1.9,-.4],11]];
 let via=!intro&&Math.abs(prev-i)===1?mid[Math.max(prev,i)]:null;
 let v={t:0};gsap.to(v,{t:1,duration:intro?1.55:1.75,ease:'power2.inOut',onUpdate(){
 let t=v.t,blend=(a,b,m)=>a+(b-a)*t+(m==null?0:4*t*(1-t)*(m-(a+b)/2));
 pose=start.map((a,j)=>Array.isArray(a)?a.map((n,l)=>blend(n,end[j][l],via?.[j][l])):blend(a,end[j],via?.[j]));
 if(intro){room.roof.position.y=12*t;room.roof.visible=t<.66}draw()
 },onComplete:finish});
}

$('#prev').onclick=()=>go(s-1);
$('#next').onclick=()=>go(s+1);
actions.addEventListener('click',event=>{
 if(busy)return;
 const button=event.target.closest('button');
 if(!button)return;
 const {phase,schedule,action}=button.dataset;
 if(phase){
  lab.phase=phase;
  flags[2]=+(phase==='C');
  paint();
 }else if(schedule!==undefined){
  stopClock();
  flags[1]=+schedule;
  paint();
 }else if(action==='act')act();
 else if(action==='start')go(1);
 else if(action==='details')openDetails();
 else if(action==='flow')setFlowOpen(!flowOpen);
});
$('#airflow').oninput=event=>changeParam(+event.target.value);

modelTools.addEventListener('click',event=>{
 if(busy)return;
 const camera=event.target.closest('button')?.dataset.camera;
 if(camera==='in')zoom(1/1.12);
 if(camera==='out')zoom(1.12);
 if(camera==='reset')resetView();
});
$('#full').onclick=async()=>{
 try{
  if(document.fullscreenElement)await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
 }catch{
  openPanel('Полноэкранный режим','<p>Используйте F11 или команду полноэкранного показа в меню браузера.</p>');
 }
};
function openPanel(title,html){
 stopClock();
 $('article').innerHTML='<h2 id="panel-title">'+title+'</h2>'+html;
 dlg.setAttribute('aria-labelledby','panel-title');
 dlg.showModal();
 dlg.scrollTop=0;
}
$('#close').onclick=()=>dlg.close();
dlg.addEventListener('close',stopClock);
dlg.onclick=event=>{
 if(event.target!==dlg)return;
 const r=dlg.getBoundingClientRect();
 if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dlg.close();
};
function openDetails(){
 openPanel('Подробнее · '+scenes[s][0],analysisFor(s)+(room?analysisTools(s):'')+reference(s));
 if($('#dial')){
  $('#dial').oninput=event=>changeParam(+event.target.value);
  $('#playTime').onclick=toggleClock;
  updateAnalysis();
  bindScrub($('#analysis-chart'));
 }
 if(s===4){
  const slider=$('#flow');
  const show=()=>{
   const flow=slider.value/1000, h=heat(2,flow);
   $('#answer').innerHTML=fmt(flow,3)+' кг/с · доступно '+kw(h.cap)+' · нужно '+kw(h.q)
    +'<br><strong>'+deg(h.t)+'</strong> · '+(Math.abs(h.cap-h.q)<1e-8?'На пределе, запас 0 Вт':'Выше предела');
  };
  slider.oninput=show;
  $('#boundary').onclick=()=>{slider.value=70;show();};
  show();
 }
}
function bindScrub(node){
 let matrix=null;
 node.onpointerdown=event=>{
  const chart=event.target.closest('.chart');
  if(!chart)return;
  matrix=chart.getScreenCTM().inverse();
  node.setPointerCapture(event.pointerId);
  node.onpointermove(event);
 };
 node.onpointermove=event=>{
  if(!matrix)return;
  const x=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix).x;
  if(s===1)changeParam(15*Math.round(96*clamp((x-44)/432,0,1)));
  if(s===3)changeParam(Math.round(Math.ceil(60+R.minutes)*clamp((x-37)/425,0,1)));
 };
 node.onlostpointercapture=()=>matrix=null;
}
$('#settings').onclick=()=>{
 openPanel('Настройки показа',
  '<label class="switch"><input id="motion" type="checkbox" '+(reduced?'checked':'')+'> Уменьшить движение</label>'
   +'<p>Стрелки меняют слайды. Цифры 1–6 открывают нужный слайд. Пробел переключает режим. F включает полный экран.</p>'
   +'<p><button id="reset-all">Начать заново</button></p>');
 $('#motion').onchange=event=>{
  reduced=event.target.checked;
  wake();
  document.body.classList.toggle('instant',reduced);
 };
 $('#reset-all').disabled=busy;
 $('#reset-all').onclick=()=>{dlg.close();flags.fill(0);lab=defaults();go(0,true);};
};
addEventListener('keydown',event=>{
 if(dlg.open||event.ctrlKey||event.altKey||event.metaKey||event.target.matches('input,textarea,select'))return;
 if(event.code==='Space'&&event.target.closest('button,summary'))return;
 let action={ArrowRight:()=>go(s+1),ArrowLeft:()=>go(s-1),Space:act,KeyF:()=>$('#full').click()}[event.code];
 if(/^[1-6]$/.test(event.key))action=()=>go(+event.key-1);
 if(action){event.preventDefault();if(!event.repeat)action();}
});


// В полёте кадр рисует камера. В покое обновляются только движущиеся детали.
let lastFrame=0,frameRequest=0;
function runMachine(now){
 frameRequest=0;
 if(!room||busy||reduced||document.hidden||!room.fx.moving){lastFrame=0;return}
 if(now-lastFrame>=1000/32){
  room.animate(lastFrame?Math.min(.12,(now-lastFrame)/1000):0);
  lastFrame=now;
 }
 frameRequest=requestAnimationFrame(runMachine);
}
function wake(){if(room&&!frameRequest)frameRequest=requestAnimationFrame(runMachine)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopClock();else wake()});
bindOrbit();go(0,true);
