const unit = value => '<small>'+value+'</small>';
const phase = letter => '<button data-phase="'+letter+'" aria-pressed="'+(lab.phase===letter)+'">'+letter+'</button>';
const primary = (action, label) => '<button class="act" data-action="'+action+'">'+label+'</button>';
const secondary = (action, label, extra='') =>
 '<button class="secondary" data-action="'+action+'" '+extra+'>'+label+'</button>';

function twoPostThreshold(){
 return 'Расчётный порог для двух постов при притоке '+D.tin+
  '&nbsp;°C — <strong>'+fmt(H[0].min,3)+'&nbsp;кг/с</strong>. Запас на границе 0&nbsp;Вт.';
}

function titleFor(i){
 if(i!==4) return ['Зарядный хаб','Зарядка по очереди','Как разгрузить фазу A?','Что будет при отказе сети?','','Заряжаем по очереди'][i];
 const two = heat(2,lab.flow).cap - H[0].q;
 const one = heat(1,lab.flow).cap - H[1].q;
 if(Math.abs(two)<1e-8) return 'Два поста на пределе';
 if(two>0) return 'Для двух постов есть запас';
 if(Math.abs(one)<1e-8) return 'Один пост на пределе';
 return one>0 ? 'Один пост в пределах нормы' : 'Теплоотвода не хватает';
}
function content(i,k){
 const metric = (number,label,hot=false) =>
  '<div class="metric"><strong'+(hot?' class="hot"':'')+'>'+number+'</strong><span>'+label+'</span></div>';
 switch(i){
 case 0:
  return '<p class="lede">Для роботов и беспилотных систем. Включать оба поста или заряжать по очереди?</p>';
 case 1:
  return metric(fmt(D.peaks[0])+' → '+fmt(D.peaks[1])+'&nbsp;'+unit('кВт'),'Пиковая мощность хаба снижается на 48%')
   + batterySchedule(k)
   + '<p class="insight">Запас до выдачи у Б и Г сокращается с <strong>2 часов до нуля</strong>.</p>';
 case 2: {
  const max = Math.max(...phaseAmps());
  const unsafe = max>D.limit;
  const value = (lab.phase!=='A'?fmt(2*I)+' → ':'')+fmt(max)+'&nbsp;'+unit('А');
  return metric(value,'Максимальный фазный ток',unsafe)
   + '<div class="summary-chart">'+phaseLimit(2*I,max)+'</div>'
   + '<p class="insight">'+(unsafe?'Оба поста подключены к фазе A.':'Пост № 2 подключён к фазе '+lab.phase+'.')+'</p>';
 }
 case 3: {
  const mins = k?Math.max(0,Math.round(60+R.minutes-lab.elapsed)):Math.round(R.minutes);
  const value = mins?'≈ '+Math.floor(mins/60)+' '+unit('ч')+' '+mins%60+' '+unit('мин'):'0 '+unit('мин');
  return metric(value,k?'Осталось для управления и связи':'Расчётный резерв после отключения')
   + '<div class="summary-chart">'+reserveTimeline()+'</div>'
   + '<p class="insight">'+(k&&mins===0?'Резерв исчерпан.':'Резерв питает только управление и связь · 100 Вт')+'</p>';
 }
 case 4:
  return '<div class="summary-chart temperature-chart"><p class="chart-head">Температура вытяжки при '+fmt(lab.flow,3)
   +'&nbsp;кг/с</p>'+temperatureScale(lab.flow,k)+'</div>'
   + '<p class="insight">'+twoPostThreshold()+'</p>';
 case 5:
  return '<ul class="end-notes"><li>Вытяжка <strong>'+deg(H[1].t)+'</strong> при пределе 26&nbsp;°C</li>'
   +'<li>Б и Г готовы ровно к выдаче</li><li>Два поста достигают 26&nbsp;°C при расходе '
   +'<strong>'+fmt(H[0].min,3)+'&nbsp;кг/с</strong> и притоке 20&nbsp;°C</li></ul>';
 }
}

function actionsFor(i,k,flowOpen){
 const details = secondary('details','Подробнее ↗');
 switch(i){
 case 0: return primary('start','Смотреть проект →');
 case 1: return '<div class="choices" aria-label="Режим зарядки">'
  +'<button data-schedule="0" aria-pressed="'+(k===0)+'">Вместе</button>'
  +'<button data-schedule="1" aria-pressed="'+(k===1)+'">По очереди</button></div>'+details;
 case 2: return '<span class="phase-label">Фаза поста № 2</span><div class="choices" aria-label="Фаза поста № 2">'
  +['A','B','C'].map(phase).join('')+'</div>'+details;
 case 3: return primary('act',k?'Вернуть сеть':'Отключить сеть')+details;
 case 4: return primary('act',k?'Включить два поста':'Оставить один пост')
  +secondary('flow','Проверить другой расход','aria-controls="flow-controls" aria-expanded="'+flowOpen+'"')+details;
 case 5: return secondary('details','Условия расчёта ↗');
 }
}

function analysisFor(i){
 const mode = flags[i];
 switch(i){
 case 1: return '<p>В обоих режимах за сутки расходуется <strong>'+fmt(D.energy)+' кВт·ч</strong>.</p>'
  +'<div id="analysis-chart">'+profile(mode)+'</div>';
 case 2: return '<div id="analysis-chart">'+bars(mode,false)+'</div>'
  +'<p>Серые столбцы показывают исходный режим, если выбран перенос. Пунктир отмечает предел 10 А.</p>';
 case 3: return '<div id="analysis-chart">'+reservePlot(mode)+'</div>'
  +'<p>С 08:00 сеть даёт '+kw(D.grid/1000)+', накопитель добавляет '+kw(D.extra/1000)
  +'. После 09:00 нагрузка резерва составляет 100 Вт.</p>';
 case 4: return '<div id="analysis-chart">'+bars(mode,true)+'</div>'
  +'<p>Сравнение теплоотвода для одного и двух постов при расходе '+fmt(lab.flow,3)+' кг/с.</p>';
 default: return '';
 }
}


const orbit={yaw:0,pitch:0,scale:1};
function resetView(){Object.assign(orbit,{yaw:0,pitch:0,scale:1});if(room&&!busy){pose=room.stops[s];draw()}}
function orbitDraw(){
 if(!room||busy)return;
 const [pos,aim,width]=room.stops[s],v=new THREE.Vector3(...pos).sub(new THREE.Vector3(...aim)),sp=new THREE.Spherical().setFromVector3(v);
 sp.theta=clamp(sp.theta+orbit.yaw,s===0||s===5?-.13:-.38,1.12);
 sp.phi=clamp(sp.phi+orbit.pitch,.49,1.51);
 pose=[v.setFromSpherical(sp).add(new THREE.Vector3(...aim)).toArray(),aim,width*orbit.scale];draw();
}
function zoom(f){orbit.scale=clamp(orbit.scale*f,.62,1.35);orbitDraw()}
let drag;
function hitAction(e){
 if(!room||busy)return;
 if(!s){
  const tags=[...view.querySelectorAll('#tags [data-target]')];
  for(let i=0;i<tags.length;i++){
   const r=tags[i].getBoundingClientRect();
   if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)return ()=>go(+tags[i].dataset.target);
  }
 }
 const r=view.getBoundingClientRect(),p=room.hit(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height);
 if(!p)return;
 if(!s){
  if(p.z>1.5&&p.y>.1||p.z>-.95&&p.z<1&&p.y>.2&&p.x>-3.4&&p.x<1.4)return ()=>go(1);
  if(p.z<-1.8&&p.x<-1.94&&p.y<3.15)return ()=>go(2);
  if(p.z<-1.8&&p.x>1&&p.y<3)return ()=>go(3);
  if(p.y>2.25&&p.z<-1.8||p.x<-4.7)return ()=>go(4);
 }
 if(s===2&&p.y>1.88&&p.y<2.66&&p.x>-4.36&&p.x<-2.74){
  let phase='ABC'[Math.round((p.x+4.09)/.54)];
  return ()=>document.querySelector('[data-phase="'+phase+'"]').click();
 }
 if((s===1||s===4)&&p.x>-.55&&p.x<1.1&&p.z>-.9&&p.z<1&&p.y>.22)return act;
 if(s===3&&p.x>2.6&&p.z<-1.8&&p.y<2.8)return act;
 if(s===4&&p.y>2.3&&p.z<-1.8&&Math.abs(p.x+.42)<.92)return ()=>setFlowOpen(true);
}
function bindOrbit(){
 if(!room)return;
 view.onpointerdown=e=>{if(busy||e.button!==0||!e.isPrimary)return;drag=[e.clientX,e.clientY,orbit.yaw,orbit.pitch];view.setPointerCapture(e.pointerId)};
 view.onpointermove=e=>{if(!drag){view.style.cursor=hitAction(e)?'pointer':'grab';return}
 if(!e.isPrimary||busy||Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<5)return;orbit.yaw=clamp(drag[2]-(e.clientX-drag[0])*2/view.clientWidth,-1,1);orbit.pitch=clamp(drag[3]+(e.clientY-drag[1])*1.6/view.clientHeight,-.9,.9);orbitDraw()};
 view.onpointerup=e=>{
  if(!drag||busy||Math.hypot(e.clientX-drag[0],e.clientY-drag[1])>5)return;
  let action=hitAction(e);drag=null;if(action)action();
 };
 view.onlostpointercapture=()=>drag=null;
 view.addEventListener('wheel',e=>{if(busy||e.ctrlKey)return;e.preventDefault();zoom(Math.exp(Math.sign(e.deltaY)*.09))},{passive:false});
 view.ondblclick=resetView;
}
function analysisTools(scene){
 if(scene!==1&&scene!==3)return '';
 const max=scene===1?1440:Math.ceil(60+R.minutes);
 const step=scene===1?15:1;
 return '<div class="analysis-controls"><label for="dial">Время</label><button id="playTime">▶</button>'
  +'<input id="dial" type="range" min="0" max="'+max+'" step="'+step+'"><output id="dial-value" for="dial"></output></div>';
}
function updateAnalysis(){
 const dial=$('#dial');
 if(!dial)return;
 dial.value = s===1?lab.minute:Math.ceil(lab.elapsed);
 const output=$('#dial-value');
 output.innerHTML=s===1?clockTime(lab.minute)+' · '+kw(charging(flags[1]).p):clockTime(480+lab.elapsed)+' · '+fmt(remaining(),0)+' Вт·ч';
 dial.setAttribute('aria-valuetext',output.textContent);
 $('#analysis-chart').innerHTML=s===1?profile(flags[1]):reservePlot(flags[3]);
 $('#analysis-chart .chart').classList.add('scrub');
 syncClockButton();
}
// Ускоренный показ запускается только по нажатию. Останавливаемся на важных моментах.
let clockTimer=0;
function syncClockButton(){
 const b=$('#playTime');if(!b)return;
 b.textContent=clockTimer?'Ⅱ':'▶';
 b.title=clockTimer?'Пауза':'Показать ход времени в ускоренном режиме';
 b.setAttribute('aria-label',b.title);
}
function stopClock(){clearTimeout(clockTimer);clockTimer=0;syncClockButton()}
function toggleClock(){
 if(clockTimer){stopClock();return}
 const scene=s,end=s===1?960:60+R.minutes;
 if(scene===1&&(lab.minute>=end||lab.minute<480))changeParam(480);
 if(scene===3&&lab.elapsed>=end)changeParam(0);
 function next(){
  if(s!==scene||busy||document.hidden){stopClock();return}
  let old=scene===1?lab.minute:lab.elapsed;
  let value=scene===1?Math.min(end,old+15):old<60?Math.min(60,old+5):Math.min(end,old+10);
  changeParam(value,true);
  if(value>=end){stopClock();return}
  clockTimer=setTimeout(next,scene===3&&value===60?1800:scene===1&&value%120===0?850:380);
 }
 clockTimer=setTimeout(next,360);syncClockButton();
}
function changeParam(v,playing=false){
 if(busy)return;
 if(!playing)stopClock();
 let previous=flags[s];
 if(s===1)lab.minute=v;
 if(s===3){lab.elapsed=Math.min(v,60+R.minutes);flags[3]=+(lab.elapsed>=60)}
 if(s===4)lab.flow=v/1000;
 paint(s===3&&!previous&&flags[s]);
}







