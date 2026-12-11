const C='#adff00',A='#ffb452',G='#8293a5',grid='#46586a';
const txt=(x,y,t,a='middle',cl='')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+a+'" class="'+cl+'">'+t+'</text>',
 line=(x,y,u,v,c=grid,d='',w=1)=>'<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+d+'"/>',
 rect=(x,y,w,h,c,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>',
 path=(d,c,w=3,dash='')=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+dash+'"/>',
 svg=(h,s,name)=>'<svg class="chart" role="img" aria-label="'+name+'" viewBox="0 0 500 '+h+'">'+s+'</svg>',
 kw=x=>fmt(x)+'&nbsp;кВт',deg=x=>fmt(x)+'&nbsp;°C';
function profile(k){
 let x=h=>44+18*h,y=v=>151-v*44,s=txt(0,17,'Мощность хаба, кВт','start')+txt(498,17,'Время суток, ч','end');
 for(let p of [.1,.7,1.3,2.5])s+=line(44,y(p),476,y(p))+txt(36,y(p)+5,fmt(p,1),'end');
 for(let h of [0,4,8,10,12,14,16,20,24])s+=txt(x(h),174,h===0?'00':h)+line(x(h),151,x(h),155,G);
 for(let h=8;h<=16;h++)s+=line(x(h),32,x(h),151,grid,'2 5');
 for(let i of [1-k,k]){let d='M44 '+y(D.base);D.profiles[i].forEach((v,h)=>d+=' V'+y(v)+' H'+x(h+1));s+=path(d,i===k?C:G,i===k?3.6:2,i===k?'':'5 4')}
 if(room){let px=x(lab.minute/60),py=y(charging(k).p);s+=line(px,30,px,151,'#fff','3 4')+'<circle cx="'+px+'" cy="'+py+'" r="5" fill="white" stroke="#567d0a" stroke-width="2"/>'}
 return svg(181,s,'Суточные профили. Зелёная линия показывает выбранное расписание, пунктир — второе.');
}
function batterySchedule(mode){
 const x = hour => 125 + (hour - 8) * 41;
 const lanes = ['Вместе', 'По очереди'];
 const blocks = D.starts.map(starts => {
  const byHour = new Map();
  starts.forEach((hour, index) => {
   byHour.set(hour, (byHour.get(hour) || []).concat('АБВГ'[index]));
  });
  return byHour;
 });
 let drawing = '';
 for (let hour = 8; hour <= 16; hour += 2) {
  drawing += line(x(hour), 23, x(hour), 80, grid, '3 3');
  drawing += txt(x(hour), 17, String(hour).padStart(2,'0')+':00');
 }
 for (let i = 0; i < blocks.length; i++) {
  const y = 28 + i * 28;
  drawing += txt(0, y + 17, lanes[i], 'start', i === mode ? 'selected-lane' : '');
  for (const [hour, batteries] of blocks[i]) {
   drawing += rect(x(hour)+2, y, x(hour+2)-x(hour)-4, 23, i === mode ? '#3a4a42' : '#25313e', 4);
   drawing += txt(x(hour)+41, y+17, batteries.join(' + '), 'middle', i === mode ? 'selected-lane' : '');
  }
 }
 for (const [hour, pair] of [[D.due[0], 'А, Б'], [D.due[2], 'В, Г']]) {
  drawing += line(x(hour), 80, x(hour), 87, G, '', 2);
  drawing += txt(hour===16?493:x(hour), 108, 'Выдача ' + pair, hour===16?'end':'middle', 'deadline');
 }
 const descriptions = blocks.map((starts, i) => lanes[i] + '. ' +
  Array.from(starts, ([start, batteries]) =>
   batteries.join(' и ') + ' с ' + hour(start) + ' до ' + hour(start+2)
  ).join(', '));
 return '<div class="schedule-chart">' + svg(113,drawing,descriptions.join('. ') +
  '. Выдача А и Б в ' + hour(D.due[0]) + ', В и Г в ' + hour(D.due[2]) + '.') + '</div>';
}
function bars(k,air){
 const lim=air?heat(2,lab.flow).cap:D.limit, y=v=>153-v*(air?194:8.9);
 let s=txt(0,17,air?'Теплоотвод, кВт':'Фазный ток, А','start')
  +line(306,12,337,12,A,'6 4',2)+txt(498,17,air?'Предел '+fmt(lim)+' кВт':'Предел '+lim+' А','end','limit');
 for(let n of air?[0,.2]:[0,5])s+=line(38,y(n),492,y(n))+txt(30,y(n)+5,air&&n?fmt(n,1):n,'end');
 s+=line(38,y(lim),492,y(lim),A,'7 4',2);
 if(air){
  H.forEach((h,i)=>{
   let x=151+i*217,v=h.q,temp=heat(2-i,lab.flow).t;
   s+=rect(x-33,y(v),66,153-y(v),i!==k?G:v>lim+1e-8?A:C,2)
     +txt(x,45,fmt(v),'middle','val')+txt(x,176,(i?'Один пост':'Два поста')+' · '+fmt(temp)+' °C');
  });
 }else{
  const compare=lab.phase!=='A';
  phaseAmps().forEach((v,i)=>{
   let x=108+151*i;
   function col(cx,n,c){return rect(cx-20,y(n),40,153-y(n),c,2)+txt(cx,n>9?44:Math.min(y(n)-8,141),fmt(n),'middle','val')}
   if(compare)s+=col(x-32,D.amps[0][i],G);
   s+=col(x+(compare?32:0),v,v>lim?A:C)+txt(x,176,'Фаза '+'ABC'[i]);
  });
 }
 return svg(183,s,air?'Теплоотвод и температура вытяжки при текущем расходе':'Фазные токи и допустимый предел');
}
function reservePlot(k){
 const end=60+R.minutes,x=t=>37+425*t/end,y=e=>135-92*e/R.full;
 let s=txt(0,17,'Доступный запас, Вт·ч','start')+txt(498,17,'Консервативная оценка','end')
  +line(37,135,462,135)+line(x(60),35,x(60),140,A,'4 4',2)
  +path('M37 43 L'+x(60)+' '+y(R.left),C,4)
  +path('M'+x(60)+' '+y(R.left)+' L462 135','#c6d1df',3,'7 5')
  +txt(37,99,fmt(R.full),'middle')+line(37,50,37,80,G,'3 3')
  +txt(x(60)+13,y(R.left)-6,fmt(R.left),'start')+txt(462,123,'0')
  +txt(x(60)+11,45,'Отказ сети','start','limit');
 for(let t of [0,60,180,300,end])s+=line(x(t),135,x(t),141,G)+txt(x(t),161,(t===end?'≈ ':'')+clockTime(480+t),'middle',t===60?'limit':'');
 s+='<circle cx="'+x(lab.elapsed)+'" cy="'+y(remaining())+'" r="5" fill="white" stroke="#567d0a" stroke-width="2"/>';
 return svg(169,s,'Доступная энергия по времени суток. Отказ сети в 09:00, исчерпание около 14:36.');
}
function phaseLimit(before, after){
 const x = value => 24 + value/12*452;
 const rail = 62;
 const color = after > D.limit ? A : C;
 let drawing = rect(x(D.limit), 52, x(12)-x(D.limit), 20, '#493323', 3)
  +line(x(0), rail, x(12), rail, grid, '', 3)
  +line(x(D.limit), 26, x(D.limit), 97, A, '4 4', 2)
  +txt(x(D.limit)-8, 18, 'Предел 10 А', 'end', 'limit')
  +txt(x(0), 95, '0 А', 'start', 'dim')+txt(x(12), 95, '12 А', 'end', 'dim');
 if (Math.abs(before-after)>1e-8) {
  drawing += '<circle cx="'+x(before)+'" cy="'+rail+'" r="6" fill="#191f27" stroke="'+G+'" stroke-width="3"/>';
 }
 drawing += '<circle cx="'+x(after)+'" cy="'+rail+'" r="7" fill="'+color+'"/>';
 return svg(102,drawing,'Предел 10 А. Исходный ток '+fmt(before)+' А. В выбранном режиме '+fmt(after)+' А.');
}

function reserveTimeline(){
 const end = 60+R.minutes;
 const startX = 32, endX = 466, rail = 47;
 const afterOutage = clamp((lab.elapsed-60)/(end-60),0,1);
 let drawing = line(startX,rail,endX,rail,'#3e4d5b','',3)
  +line(startX,rail,startX+(endX-startX)*afterOutage,rail,C,'',3)
  +txt(startX,83,'09:00','start')+txt(endX,83,'≈ 14:36','end')
  +txt(startX,20,'Отказ сети','start','dim')+txt(endX,20,'Резерв исчерпан','end','dim');
 for (const x of [startX,endX]) {
  drawing += line(x,rail-7,x,rail+7,'#9aa9b6','',2);
 }
 if (lab.elapsed>=60) {
  drawing += '<circle cx="'+(startX+(endX-startX)*afterOutage)+'" cy="'+rail+'" r="6" fill="'+C+'"/>';
 }
 return svg(90,drawing,'Расчётный резерв с 09:00 до 14:36.');
}

function temperatureScale(flow, selected){
 const x = value => 37+(value-23)/7*426;
 const y = 100;
 const temperatures = [heat(2,flow).t,heat(1,flow).t];
 let drawing = rect(x(D.max),86,x(30)-x(D.max),28,'#453323',4)
  +line(x(23),y,x(30),y,grid,'',3)
  +line(x(D.max),55,x(D.max),141,A,'4 4',2)
  +txt(x(D.max)+8,140,'Предел '+D.max+' °C','start','limit');
 for (const value of [23,24,25,27,28,29,30]) {
  drawing += line(x(value),y-4,x(value),y+4,G);
 }
 for (const value of [23,30]) {
  drawing += txt(x(value),124,value+'°','middle','dim');
 }
 temperatures.forEach((temperature,i) => {
  const above = i===0;
  const point = x(temperature);
  const label = clamp(point,79,421);
  const color = temperature >= D.max-1e-8 ? A : i===selected ? C : G;
  const moving = above ? 70 : 158;
  const radius = i===selected ? 8 : 5;
  drawing += path('M'+point+' '+y+' V'+moving+' H'+label,color,1.5)
    +'<circle cx="'+point+'" cy="'+y+'" r="'+radius+'" fill="'+color+'" stroke="#131920" stroke-width="2"/>'
    +txt(label,above?51:187,fmt(temperature)+' °C','middle','val')
    +txt(label,above?26:210,i===0?'Два поста':'Один пост','middle','dim');
 });
 return svg(220,drawing,'Температура вытяжки. Два поста '+fmt(temperatures[0])+' градусов. Один пост '+fmt(temperatures[1])+' градусов. Предел '+D.max+' градусов.');
}



function reference(s){
 let q=[
 '<p>Четыре мобильные батареи проходят по одной двухчасовой сессии. Все расчёты относятся к учебному варианту команды 03, проект P4. Размеры, трассы и расположение оборудования условны.</p><p>Сцены проверяют разные условия. В M2 оба поста работают независимо от выбора в M1. Ограничение сети действует в M3. В M4 сеть доступна, стационарный накопитель выключен.</p>',
 '<p>В отчёте M1 все последовательные сессии идут на посту № 1. Можно чередовать одинаковые посты между целыми сессиями. Если интервалы не перекрываются, профиль хаба останется тем же. Одну сессию делить нельзя.</p><p>Рабочий сценарий k = 1. Пост берёт '+kw(D.step[0])+' в первый час и '+kw(D.step[1])+' во второй. Управление непрерывно берёт '+kw(D.base)+'.</p><p>За сутки 4 × (1,20 + 0,60) + 24 × 0,10 = '+fmt(D.energy)+' кВт·ч. Средняя мощность '+kw(D.energy/24)+'. Пик снижается на (2,50 − 1,30) / 2,50 = 48%.</p><table><tr><th>АКБ</th><th>Вместе</th><th>По очереди</th><th>Выдача</th></tr>'+D.due.map((t,i)=>'<tr><td>'+'АБВГ'[i]+'</td>'+D.starts.map(a=>'<td>'+hour(a[i])+'–'+hour(a[i]+2)+'</td>').join('')+'<td>'+hour(t)+'</td></tr>').join('')+'</table><p>Пары доступны с 08:00 и 12:00. Пунктир на графике показывает второе расписание.</p>',
 '<p>Основная проверка сравнивает A и C. Дополнительно можно выбрать B. Тогда второй пост делит фазу с управлением. Складываем активные и реактивные составляющие и получаем '+fmt(onB[1])+' А на B.</p><p>Фаза–нейтраль 230 В. Ток поста I = P / (U × cos φ) = 1200 / (230 × 0,95) ≈ '+fmt(I)+' А. Управление на B при cos φ = 1 берёт '+fmt(B)+' А. Переносим только пост № 2.</p><p>Ток нейтрали равен модулю векторной суммы трёх токов с учётом сдвига фаз и угла нагрузки. Получаем '+D.neutral.map(v=>fmt(v)).join(' → ')+' А. Лимит 10 А задан для фаз.</p><p>При зарядке по очереди после переноса в 08:30 максимум также '+fmt(I)+' А. Потери I²R в линии поста 1 при 20 °C и 60 °C равны '+[.42,.48552].map(r=>fmt(I*I*r)).join(' и ')+' Вт.</p>',
 '<p>Лимиты инвертора '+D.inverter[0]+' Вт и '+D.inverter[1]+' ВА. При компенсации он отдаёт 600 Вт при единичном коэффициенте мощности. Реактивная нагрузка остаётся у сети. Сеть даёт 1,90 кВт активной мощности. Значение 1,30 кВт относится к другому расписанию M1.</p><p>Консервативно доступны 72% от 2000 Вт·ч. За час уходит 600 / 0,87 + 16 = '+fmt(R.used)+' Вт·ч. С 09:00 остаётся '+fmt(R.left)+' Вт·ч. Делим на (100 / 0,87 + 16) Вт и умножаем на 60. Получаем '+fmt(R.minutes)+' мин. Ноль на графике означает исчерпание доступной части.</p><p>Ожидаемая модель (88%, КПД 92%, 12 Вт собственных нужд) даёт '+fmt(D.expected.minutes)+' мин после пика. Интерполяция между 80 и 120 Вт даёт '+fmt((D.curve[0]+D.curve[1])/2)+' мин при 100 Вт только для разряда из полного запаса.</p>',
 '<p>На первой ступени 90% мощности постов запасается в батареях. Остаток и 100 Вт управления нагревают комнату. Через стену поступает ещё '+kw(D.wall)+'. Накопитель отключён.</p><p>При cₚ = 1,00 кДж/(кг·К) доступный отвод равен ṁ × cₚ × (26 − 20). Температура вытяжки равна 20 + Q / (ṁ × cₚ). Для одного поста достаточно '+fmt(H[1].min,3)+' кг/с.</p><h3>Два поста · расход воздуха</h3><label>0,065 → 0,070 кг/с<input id="flow" type="range" min="65" max="70" step="1" value="65"></label><button id="boundary">Установить 0,070 кг/с</button><p id="answer" aria-live="polite"></p><p>Т₁ измеряем на притоке, Т₂ на вытяжке, Т₃ на доступной поверхности батареи. Линии потока условны. Стационарный баланс воздуха не определяет локальную температуру ячеек. За ней следят отдельно.</p>',
 '<p>При расходе '+fmt(D.flow,3)+' кг/с один пост оставляет '+kw(H[1].cap-H[1].q)+' запаса по теплоотводу. Контролируем выдачу Б к 12:00 и Г к 16:00.</p><p>Для двух постов после переноса ветви нужен расход от '+fmt(H[0].min,3)+' кг/с по тепловому критерию. На границе вытяжка ровно 26 °C. Для запаса нужен больший расход.</p>'];
 return q[s];
}







