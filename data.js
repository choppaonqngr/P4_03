// Команда 03. Единицы расчёта: кВт, ч, А. Для резерва — Вт, Вт·ч, мин.
const D={base:.1,step:[1.2,.6],eta:.9,starts:[[8,8,12,12],[8,10,12,14]],due:[12,12,16,16],
 voltage:230,pf:.95,limit:10,grid:1900,inverter:[950,1050],capacity:2000,curve:[1045.8,719.2],
 wall:.08,flow:.065,cp:1,tin:20,max:26};
const fmt=(x,n=2)=>x.toFixed(n).replace('.',','),hour=x=>String(x).padStart(2,'0')+':00';
D.profiles=D.starts.map(ss=>Array.from({length:24},(_,h)=>ss.reduce((p,s)=>p+(D.step[h-s]||0),D.base)));
D.peaks=D.profiles.map(p=>Math.max(...p));D.energy=D.profiles[0].reduce((a,b)=>a+b);
const I=D.step[0]*1000/(D.voltage*D.pf),B=D.base*1000/D.voltage;
D.amps=[[2*I,B,0],[I,B,I]];
D.neutral=D.amps.map(a=>Math.hypot(...[Math.cos,Math.sin].map(fn=>a.reduce((s,v,i)=>s+v*fn(-i*2*Math.PI/3-(i===1?0:Math.acos(D.pf))),0))));
D.extra=D.peaks[0]*1000-D.grid;
function reserve(f,eta,idle){let full=D.capacity*f,used=D.extra/eta+idle,left=full-used,minutes=60*left/(1000*D.base/eta+idle);return {full,used,left,minutes}}
D.safe=reserve(.72,.87,16);D.expected=reserve(.88,.92,12);
function heat(n,m=D.flow){let input=n*D.step[0]+D.base,stored=n*D.step[0]*D.eta,inside=input-stored,q=inside+D.wall,cap=m*D.cp*(D.max-D.tin);return {input,stored,inside,q,cap,t:D.tin+q/(m*D.cp),min:q/(D.cp*(D.max-D.tin))}}
const H=[heat(2),heat(1)],R=D.safe;
// Дополнительная проверка B. Складываем активную и реактивную составляющие.
const onB=[I,Math.hypot(I*D.pf+B,I*Math.sqrt(1-D.pf**2)),0];
const defaults=()=>({minute:510,phase:'A',elapsed:0,flow:D.flow});
let lab=defaults();
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const clockTime=min=>String(Math.floor(min/60)).padStart(2,'0')+':'+String(Math.floor(min%60)).padStart(2,'0');
function charging(k){
 const ids=D.starts[k].map((start,i)=>lab.minute>=60*start&&lab.minute<60*(start+2)?'АБВГ'[i]:null).filter(Boolean);
 return {ids,p:D.profiles[k][Math.min(23,Math.floor(lab.minute/60))]};
}
function remaining(){
 const t=lab.elapsed;
 return t<60?R.full-R.used*t/60:Math.max(0,R.left*(1-(t-60)/R.minutes));
}
const phaseAmps=()=>lab.phase==='B'?onB:D.amps[+(lab.phase==='C')];
const scenes=[
['Обзор','Зарядный хаб для роботов и беспилотных систем'],
['Посты','По очереди пик ниже на '+Math.round(100*(1-D.peaks[1]/D.peaks[0]))+'%','Заряжать по очереди','Заряжать одновременно'],
['Щит','Как разгрузить фазу A?','Перенести пост № 2 на фазу C','Вернуть пост № 2 на фазу A'],
['Накопитель','На сколько хватит резерва?','Отключить сеть в 09:00','Вернуться к 08:00'],
['Вентиляция','Вентиляция выдерживает один пост','Оставить один пост','Включить оба поста'],
['Итог','Заряжаем по очереди']];

