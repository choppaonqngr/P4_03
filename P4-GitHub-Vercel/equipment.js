// Геометрия приборов и показания, нанесённые на сами корпуса.
function buildEquipment({T,V,world,canvas,mesh,box,lit,tube,disk,sign,led,steel,black,dark,white,cyan,warm,glow,point,grain}){
 const trim=new T.MeshStandardMaterial({color:0xb5c2cb,metalness:.83,roughness:.24,envMapIntensity:2});
 const glass=new T.MeshStandardMaterial({color:0x081524,metalness:.28,roughness:.18,envMapIntensity:1.7});
 const rubber=new T.MeshStandardMaterial({color:0x141a21,roughness:.83});
 const copper=new T.MeshStandardMaterial({color:0xd28c48,metalness:.65,roughness:.31,envMapIntensity:1.8});
 const screws=new T.CylinderGeometry(.021,.021,.014,8);
 const displays=[],bars=[],halos=[],batteryBars=[],status=[],postLights=[];
 function bolt(x,y,z){let o=mesh(screws,trim,x,y,z);o.rotation.x=Math.PI/2;o.castShadow=false}
 function ring(x,y,z,r,d,m){return mesh(new T.TorusGeometry(r,d,8,48),m,x,y,z)}
 function display(x,y,z,w,h,ratio=4){
  let map=canvas(512,Math.round(512/ratio),()=>{}),ctx=map.image.getContext('2d');
  let o=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}),x,y,z);
  o.castShadow=false;let previous='';
  return (text,color='#c2ff55')=>{
   if(previous===text+color)return;previous=text+color;
   let H=ctx.canvas.height;ctx.fillStyle='#071622';ctx.fillRect(0,0,512,H);
   ctx.fillStyle=color;ctx.font='600 '+Math.round(H*.84)+'px Segoe UI';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,H*.45,486);map.needsUpdate=true;
  }
 }
 function fixed(phase){
  // Канты среза, рама проёма, монтажные профили и стыки панелей.
  box(0,-.095,3.709,10.23,.025,.01,trim);
  for(let x of [-4.8,-2.4,0,2.4,4.8])bolt(x,-.29,3.716);
  for(let x of [-4.94,4.94])box(x,2,-3.405,.105,3.99,.09,dark,.014);
  for(let y of [.39,2.98])box(0,y,-3.449,9.86,.018,.014,dark);
  for(let z of [1.04,2.56]){box(-4.92,1.33,z,.048,2.58,.065,trim);box(-4.88,1.01,z,.035,.22,.085,warm)}
  box(-4.93,2.68,1.8,.09,.17,1.56,dark,.02);
  for(let x of [-3.97,-3.69,-3.41,-3.13,-2.85,-2.57]){
   tube([[x,.57,-3.06],[x,.41,-3.06],[x,.36,-3.18],[x,.06,-3.18]],.042,rubber,true);
   box(x,.52,-3.06,.105,.085,.105,trim,.015);
  }
  // Клеммы с винтами, монтажная рейка, рукоятки автоматов.
  box(-3.28,2.15,-2.706,2.16,.21,.032,steel);
  for(let y of [2.045,2.255])box(-3.28,y,-2.684,2.14,.014,.018,trim);
  for(let x of [-4.44,-2.12])for(let y of [.62,1.81,2.98])bolt(x,y,-2.758);
  for(let [i,x] of phase.entries()){
   box(x,2.15,-2.57,.211,.065,.065,rubber,.014).rotation.x=.35;
   box(x,2.165,-2.528,.158,.009,.007,trim);
   for(let dx of [-.13,.13]){bolt(x+dx,2.08,-2.622);bolt(x+dx,1,-2.595)}
   for(let y of [1.91,1.083]){
    disk(x,y,-2.663,.069,.038,black);ring(x,y,-2.635,.051,.009,copper);
   }
   if(i<3)status[i]=glow(x,2.255,-2.58,.41,.13,0x9eff00,.35);
  }
  for(let x of [-4.56,-2.015])for(let y of [.95,2.62])box(x,y,-2.84,.085,.23,.14,trim,.018);
  // Телеметрия резерва, ручки и вентиляционные перфорации кассет.
  displays[2]=display(3.58,2.291,-1.987,1.24,.132,9);
  for(let x of [2.765,4.395])for(let y of [.37,1.38,2.57])bolt(x,y,-2.05);
  for(let i=0;i<5;i++){
   let y=.62+i*.31;
   for(let x of [3.33,3.91]){
    tube([[x-.057,y,-1.91],[x-.057,y,-1.842],[x+.057,y,-1.842],[x+.057,y,-1.91]],.015,trim);
   }
   for(let x of [2.956,4.206])bolt(x,y,-1.925);
   for(let j=0;j<9;j++)box(3.469+j*.038,y,-1.927,.013,.108,.012,black);
  }
  for(let i=0;i<13;i++)box(4.512,.45+i*.056,-2.64,.012,.024,.72,dark);
  for(let x of [1.235,2.205])for(let y of [1.22,2.34])bolt(x,y,-2.888);
  displays[3]=display(1.72,1.881,-2.794,.85,.36,2.36);
  for(let x of [1.48,1.96]){
   tube([[x,2.39,-3.1],[x,2.84,-3.1]],.018,rubber);
   tube([[x,2.4,-3.1],[x,2.51,-3.1]],.036,dark);
  }
  halos[2]=glow(1.72,1.82,-2.774,1.32,.69,0x9eff00,.19);
  halos[3]=glow(3.58,2.13,-1.92,1.84,.36,0x9eff00,.37);
  for(let i=0;i<3;i++)halos[4+i]=glow(1.34+i*.38,.69,-2.813,.46,.18,0x9eff00,.5);
 }
 function post(x,i){
  // Рамка дисплея, разъём с кольцом, боковые рёбра корпуса.
  box(x,1.79,.233,1.02,.83,.018,glass,.008);
  sign(x,1.936,.253,.72,.47,'0'+(i+1));
  displays[i]=display(x,1.625,.255,.94,.193,4.87);
  bars[i]=[];
  for(let j=0;j<12;j++)bars[i].push(box(x-.418+j*.076,1.37,.246,.053,.073,.012,lit(0x34424f)));
  for(let dx of [-.51,.51])for(let y of [.77,2.15])bolt(x+dx,y,.238);
  ring(x,.935,.314,.159,.015,trim);ring(x,.935,.37,.108,.012,led[i]);
  for(let j=0;j<10;j++)box(x+.682,.4+j*.044,-.27,.014,.022,.48,dark);
  box(x,.274,.18,1.02,.025,.021,trim);
  for(let dx of [-.57,.57])bolt(x+dx,.115,.31);
  halos[i]=[glow(x,2.23,.255,1.88,.25,0x9eff00,.63),glow(x,.94,.407,.64,.64,0x9eff00,.36),
   glow(x,.024,.43,1.9,1.58,0x9eff00,.27,'floor'),glow(x+.697,1.42,-.27,.38,2.4,0x9eff00,.49,'side')];
  postLights[i]=point(x,.87,.65,0x9eff00,.56,2.25);
 }
 function battery(x,i){
  // Силовой ввод сверху, угловые замки и индикатор хода текущей сессии.
  const port=x-.38;
  let socket=mesh(new T.CylinderGeometry(.106,.11,.06,24),black,port,1.197,2.01);
  let bezel=ring(port,1.231,2.01,.077,.012,trim);bezel.rotation.x=Math.PI/2;
  for(let dx of [-.49,.49]){
   box(x+dx,1.04,2.693,.15,.17,.038,trim,.014);
   box(x+dx,1.051,2.717,.086,.06,.014,rubber);
   bolt(x+dx,.425,2.709);
  }
  box(x,.423,2.683,.58,.071,.014,black);
  batteryBars[i]=box(x,.423,2.696,.53,.042,.012,lit(0x9eff00));
  for(let j=0;j<5;j++)box(x+.584,.52+j*.068,2.22,.016,.028,.44,dark);
 }
 function fan(rotor){
  // Лопасть с закруткой по радиусу и округлой внешней кромкой.
  const blade=new T.BufferGeometry(),v=[],idx=[];
  for(let i=0;i<=14;i++)for(let j=0;j<=8;j++){
   let t=i/14,u=j/8-.5,r=.115+.486*t-.047*Math.pow(t,8)*u*u*4;
   let a=.4*t*t+u*(.84-.28*t),z=.14*u*(1-.39*t)+.03*(1-4*u*u);
   v.push(Math.cos(a)*r,Math.sin(a)*r,z);
   if(i&&j){let n=i*9+j;idx.push(n-10,n-1,n,n-10,n,n-9)}
  }
  blade.setAttribute('position',new T.Float32BufferAttribute(v,3));blade.setIndex(idx);blade.computeVertexNormals();
  const alloy=new T.MeshStandardMaterial({color:0xa1b0bb,roughness:.32,metalness:.66,side:T.DoubleSide,envMapIntensity:1.85});
  for(let i=0;i<7;i++){let o=mesh(blade,alloy,0,0,0,rotor);o.rotation.z=i*Math.PI*2/7;o.castShadow=false}
  ring(-.42,3.05,-2.083,.667,.024,trim);
  for(let r of [.23,.4,.565])ring(-.42,3.05,-1.934,r,.006,dark);
  for(let i=0;i<6;i++){let a=i*Math.PI/3;tube([[-.42,3.05,-1.92],[-.42+.65*Math.cos(a),3.05+.65*Math.sin(a),-1.92]],.009,dark)}
  disk(-.42,3.05,-1.901,.107,.035,dark);disk(-.42,3.05,-1.876,.052,.024,trim);
  for(let x=-4.45;x<-1.4;x+=.56){for(let y of [3.39,3.75])bolt(x,y,-2.667)}
 }
 function update({scene,active,ids,watts,progress,levels,phase,empty,outage}){
  for(let i=0;i<2;i++){
   displays[i](active[i]?fmt(watts[i])+' кВт':'—',active[i]&&[0,1,5].includes(scene)?'#c2ff55':active[i]?'#cdd8e3':'#77838d');
   bars[i].forEach((o,j)=>o.material.color.setHex(active[i]&&j<Math.ceil(progress[i]*12)?([0,1,5].includes(scene)?0x9eff00:0x98aabd):0x263746));
   halos[i].forEach(o=>o.visible=active[i]&&[0,1,5].includes(scene));postLights[i].intensity=active[i]&&[0,1,5].includes(scene)?.4:0;
  }
  for(let i=0;i<4;i++){
   let o=batteryBars[i],p=levels[i];o.scale.x=Math.max(.035,p);o.position.x=-2.72+i*1.46-.265*(1-o.scale.x);
   o.material.color.setHex(ids.includes(i)&&[0,1,5].includes(scene)?0x9eff00:p>=1?0xd0dfba:0x4e6070);
  }
  displays[2](scene===3?fmt(remaining(),0)+' Вт·ч':'ОЖИДАНИЕ',scene===3&&!empty?'#c2ff55':'#a3b0bd');
  displays[3](empty?'—':'100 Вт',empty?'#677780':scene===3?'#c2ff55':'#bdc9d5');
  halos[2].visible=scene===3&&!empty;halos[3].visible=scene===3&&!empty;
  halos[4].visible=scene===3&&!outage;halos[5].visible=scene===3&&active[0];halos[6].visible=scene===3&&active[1];
  status.forEach((o,i)=>o.visible=scene===2&&i===phase);
 }
 return {fixed,post,battery,fan,update};
}
