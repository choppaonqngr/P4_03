// Одна сцена в метрах условного макета. Ось Y направлена вверх.
function makeRoom(host){
const T=THREE,V=(...p)=>new T.Vector3(...p),world=new T.Scene(),cam=new T.OrthographicCamera(-7,7,6,-6,.05,90);
const gl=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
host.prepend(gl.domElement);gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;
const dark=0x243341,black=0x101922,steel=0x778897,white=0xd4dfe5,blue=0x7acc00,orange=0xffa72a;
const lit=c=>new T.MeshBasicMaterial({color:c,toneMapped:false}),cyan=lit(0x9eff00),warm=lit(orange),led=Array.from({length:6},()=>lit(0x9eff00));
const mats=new Map(),geo=new Map();
function mat(c){if(c.isMaterial)return c;if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:c===steel?.32:c===black?.37:.47,metalness:c===steel?.66:c===dark?.48:c===white?.26:.12,envMapIntensity:1.45}));return mats.get(c)}
function mesh(g,c,x,y,z,parent=world){let o=new T.Mesh(g,mat(c));o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o}
function box(x,y,z,w,h,d,c,r=0,parent=world){
 let key=[w,h,d,r].join();if(!geo.has(key)){
 let n=r?7:1,g=new T.BoxGeometry(w,h,d,n,n,n),a=g.attributes.position,b=g.attributes.normal;
 if(r)for(let i=0;i<a.count;i++){let v=V().fromBufferAttribute(a,i);
 for(let [axis,len] of [['x',w],['y',h],['z',d]]){
  let t=Math.round(Math.abs(v[axis])*7/len-.5)/3;
  v[axis]=Math.sign(v[axis])*(len/2-r+r*t);
 }
 let u=V(...[w,h,d].map(q=>q/2-r)),p=v.clone().clamp(u.clone().negate(),u),normal=v.sub(p).normalize();p.addScaledVector(normal,r);a.setXYZ(i,...p);b.setXYZ(i,...normal)}
 geo.set(key,g)}return mesh(geo.get(key),c,x,y,z,parent)}
function tube(points,r,c,smooth=false){let p=points.map(a=>V(...a));if(smooth)return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p),40,r,10),c,0,0,0);
 for(let i=1;i<p.length;i++){let a=p[i-1],b=p[i],v=b.clone().sub(a),o=mesh(new T.CylinderGeometry(r,r,v.length(),12),c,...a.clone().lerp(b,.5));o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());mesh(new T.SphereGeometry(r,10,8),c,...b)}}
function disk(x,y,z,r,d,c){let o=mesh(new T.CylinderGeometry(r,r,d,48),c,x,y,z);o.rotation.x=Math.PI/2;return o}
function canvas(w,h,draw){let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
function sign(x,y,z,w,h,s,fg='#eef9ff',bg='',size=.76){let t=canvas(Math.round(160*w/h),160,g=>{if(bg){g.fillStyle=bg;g.fillRect(0,0,g.canvas.width,160)}g.fillStyle=fg;g.font='bold '+160*size+'px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(s,g.canvas.width/2,86,g.canvas.width*.93)});
 let o=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false}),x,y,z);o.castShadow=false;return o}
const shade=canvas(128,128,g=>{let a=g.createRadialGradient(64,64,3,64,64,64);a.addColorStop(0,'#000d');a.addColorStop(.5,'#0006');a.addColorStop(1,'#0000');g.fillStyle=a;g.fillRect(0,0,128,128)});
function shadow(x,z,w,d){let o=mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),x,.016,z);o.rotation.x=-Math.PI/2;o.castShadow=false}
const studioKit=studio({T,world,gl,canvas,mesh,box,lit});
const equipment=buildEquipment({T,V,world,canvas,mesh,box,lit,tube,disk,sign,led,steel,black,dark,white,cyan,warm,...studioKit});
studioKit.lights();
// Плита, швы, проём в левой стене, съёмная секция кровли
box(0,-.29,0,10.42,.55,7.42,dark,.09);box(0,-.48,0,10.26,.08,7.26,black,.03);
studioKit.floor();
box(0,2,-3.57,10.4,4,.2,0x637281);box(0,4,-3.57,10.44,.1,.26,dark);
for(let [z,d] of [[-1.31,4.72],[3.07,1.04]]){box(-5.08,2,z,.2,4,d,0x778696);box(-4.96,.17,z,.06,.34,d,dark)}
box(-5.08,3.34,1.8,.2,1.32,1.5,0x778696);box(-5.08,4,0,.26,.1,7.35,dark);
for(let z of [1.04,2.56,3.54])box(-5,1.35,z,.22,2.7,.09,dark);
box(-5,2.68,1.8,.22,.1,1.6,dark);box(-4.85,2.9,1.8,.06,.08,.8,cyan);
for(let x=-5;x<=5;x++)box(x,2,-3.456,.014,4,.012,steel);
box(0,.17,-3.43,10,.34,.07,dark);
for(let x of [-3.6,0,3.6]){box(x,3.82,-3.32,2.5,.11,.27,dark,.025);box(x,3.76,-3.29,2.37,.035,.22,steel)}
let roof=new T.Group();world.add(roof);box(0,4.09,1.9,10.36,.16,3.46,steel,.04,roof).castShadow=false;
for(let i=0;i<3;i++)tube([[-4.9,3.16+i*.105,-3.33],[4.72,3.16+i*.105,-3.33],[4.72,1,-3.33]],.043,i===1?led[2]:dark);
for(let x=-4.8;x<5;x+=.8)box(x,3.26,-3.32,.053,.4,.15,steel);
// Распределительный щит с двумя вариантами ветви второго поста
const sx=-3.28;
box(sx,1.8,-3.12,2.53,2.58,.57,steel,.06);box(sx,1.8,-2.82,2.43,2.48,.11,white,.04);box(sx,1.78,-2.748,2.24,2.26,.06,black,.02);
sign(sx,2.75,-2.708,1.85,.17,'РАСПРЕДЕЛИТЕЛЬНЫЙ ЩИТ');
let wires=[0,1,2].map(()=>new T.Group());world.add(...wires);
const phase=[-4.09,-3.55,-3.01,-2.47];
phase.forEach((x,i)=>{sign(x,2.47,-2.7,.41,.28,'ABCN'[i]);box(x,2.16,-2.69,.36,.28,.12,white,.02);box(x,2.15,-2.61,.19,.09,.06,dark);box(x,2.25,-2.613,.15,.025,.02,i===3?steel:led[2]);tube([[x,2,-2.67],[x,1.84,-2.67]],.034,i===3?steel:led[2])});
tube([[-4.09,1.85,-2.67],[-4.09,1.05,-2.67]],.036,led[2]);tube([[-3.55,1.85,-2.67],[-3.55,1.05,-2.67]],.036,led[4]);tube([[-2.47,1.85,-2.67],[-2.47,1.05,-2.67]],.034,steel);
wires.forEach((g,i)=>{let x=phase[i],start=world.children.length;let route=[[x,1.85,-2.67],[x,1.68,-2.50],[-3.01,1.35,-2.50],[-3.01,1.05,-2.67]];tube(route.map(([a,b,c])=>[a,b,c-.06]),.067,black);tube(route,.043,led[5]);world.children.slice(start).forEach(o=>g.add(o))});
phase.forEach((x,i)=>{box(x,1,-2.66,.38,.16,.12,steel);sign(x,.81,-2.68,.49,.15,['ПОСТ 1','СВЯЗЬ','ПОСТ 2','N'][i])});
// Стационарный шкаф, терминал связи
function vents(x,y,z,w,n){for(let i=0;i<n;i++)box(x,y+i*.055,z,w,.025,.026,black)}
shadow(3.58,-2.65,3.4,2.2);box(3.58,1.39,-2.65,1.86,2.78,1.18,white,.095);box(3.58,.12,-2.65,1.9,.23,1.21,dark,.04);
box(3.58,1.5,-2.042,1.54,2.27,.07,dark,.03);sign(3.58,2.44,-1.99,1.35,.19,'НАКОПИТЕЛЬ');
for(let i=0;i<5;i++){let y=.62+i*.31;box(3.58,y,-1.985,1.36,.265,.1,steel,.02);box(3.11,y,-1.925,.21,.046,.022,led[3]);for(let x of [3.33,3.91])box(x,y,-1.926,.12,.1,.04,black)}
box(3.58,2.13,-1.977,1.3,.12,.04,black);const gauge=box(3.58,2.13,-1.951,1.3,.12,.012,led[3]);vents(3.58,.23,-2.04,1.4,3);
box(1.72,1.78,-3.14,1.13,1.28,.49,white,.05);box(1.72,1.87,-2.87,.95,.72,.08,black,.025);
sign(1.72,2.11,-2.82,.85,.14,'УПРАВЛЕНИЕ');for(let i=0;i<9;i++){let h=.09+.17*Math.sin(i*.7)**2;box(1.41+i*.077,1.64+h/2,-2.815,.047,h,.01,led[4])}
sign(1.72,1.35,-2.87,.8,.16,'СВЯЗЬ','#12273a');
// Индикаторы состояния линий на терминале
box(1.72,.79,-3.12,1.18,.49,.52,dark,.03);
['СЕТЬ','01','02'].forEach((t,i)=>{let x=1.34+i*.38;sign(x,.87,-2.843,.35,.145,t);box(x,.69,-2.841,.25,.055,.018,led[[2,0,1][i]])});
equipment.fixed(phase);
const foregroundStart=world.children.length;
// Посты и кабели
for(let i=0;i<2;i++){let x=-2.32+i*2.52,z=-.27;
 shadow(x,z,3.45,2.45);box(x,.12,z,1.57,.24,1.15,dark,.065);box(x,1.24,z,1.36,2.28,.91,white,.105);
 box(x,1.49,.193,1.14,1.58,.075,black,.035);box(x,2.23,.24,1.02,.045,.018,led[i]);
 equipment.post(x,i);
 disk(x, .935,.26,.17,.09,steel);disk(x,.935,.335,.126,.11,black);
 vents(x,.34,.19,.85,5);
 box(x-.683,1.43,z,.02,1.52,.12,dark);box(x+.683,1.43,z,.02,1.52,.095,led[i]);
 let a=-4.09+1.08*i;tube([[a,.58,-3],[a,.08,-3],[x,.08,-1.46],[x,.08,z]],.072,dark);tube([[a,.58,-2.94],[a,.145,-2.94],[x,.145,-1.46],[x,.145,z]],.023,led[i]);
 for(let k of [-1,1])for(let l of [-1,1]){box(x+k*.86,.013,z+l*.74,.32,.02,.04,warm);box(x+k*1,.013,z+l*.61,.04,.02,.3,warm)}
}
// Мобильные модули на низкой платформе
shadow(-.53,2.23,7,2.2);box(-.53,.15,2.23,5.98,.26,1.2,dark,.045);
for(let i=0;i<4;i++){let x=-2.72+i*1.46;box(x,.72,2.23,1.17,.86,.87,steel,.065);box(x,1.09,2.23,1.22,.17,.91,black,.04);
 for(let k of [-1,1]){box(x+k*.24,1.245,2.23,.065,.15,.09,dark);box(x+k*.51,.65,2.68,.073,.7,.05,dark)}
 box(x,1.325,2.23,.54,.065,.09,dark,.02);sign(x,.7,2.682,.65,.55,'АБВГ'[i],'#fff','#182633');equipment.battery(x,i)}
// При входе в проход плавно убираем передний план архитектурного разреза.
const front=world.children.slice(foregroundStart).filter(o=>o.material),copies=new Map();
for(let o of front){let m=o.material;if(!copies.has(m)){let copy=m.clone();copy.transparent=true;copy.userData.base=m;copies.set(m,copy)}}
let lastOpacity=1;
function cutaway(z){let a=Math.min(1,Math.max(0,(z-.95)/1.65));if(a===lastOpacity)return;
 for(let [m,c] of copies){c.opacity=a*m.opacity;c.color.copy(m.color)}
 for(let o of front){let base=o.material.userData.base||o.material;o.layers.set(a>0?0:1);o.material=a===1?base:copies.get(base)}
 lastOpacity=a;
}
// Воздуховод, фланцы, крыльчатка, жалюзи притока
box(-.42,3.05,-2.86,1.87,1.65,1.16,steel,.08);
box(-.42,3.05,-2.25,1.77,1.55,.1,white,.035);
disk(-.42,3.05,-2.16,.71,.12,dark);disk(-.42,3.05,-2.08,.63,.05,black);
const rotor=new T.Group();rotor.position.set(-.42,3.05,-2.035);world.add(rotor);
equipment.fan(rotor);
disk(-.42,3.05,-1.99,.145,.08,warm);
for(let r of [.31,.49,.64])mesh(new T.TorusGeometry(r,.011,8,60),dark,-.42,3.05,-1.93);
for(let x of [-1.19,.35])for(let y of [2.4,3.7])disk(x,y,-2.17,.035,.04,dark);
box(-2.99,3.57,-3.02,3.28,.46,.64,steel,.055);
for(let x=-4.45;x<-1.4;x+=.56)box(x,3.57,-3.02,.05,.51,.69,dark);
box(-4.9,1.56,-.58,.15,1.6,1.95,dark,.045);for(let i=0;i<12;i++)box(-4.79,.91+i*.12,-.58,.12,.055,1.76,steel);
const fx=workingFlows({T,V,world,mesh,lit,rotor,phase,led,equipment,...studioKit});
// Одинаковые неподвижные детали отправляем на видеокарту группами.
const sets=new Map();
for(let o of world.children){
 if(!o.isMesh||o.material.transparent||!o.visible||o.raycast!==T.Mesh.prototype.raycast||o.isInstancedMesh)continue;
 if(!['BoxGeometry','CylinderGeometry'].includes(o.geometry.type))continue;
 const key=[o.geometry.uuid,o.material.uuid,front.includes(o),o.castShadow].join();
 if(!sets.has(key))sets.set(key,[]);sets.get(key).push(o);
}
for(let batch of sets.values()){
 if(batch.length<3)continue;
 const first=batch[0],group=new T.InstancedMesh(first.geometry,first.material,batch.length);
 group.castShadow=first.castShadow;group.receiveShadow=true;
 if(front.includes(first))front.push(group);
 batch.forEach((o,i)=>{o.updateMatrix();group.setMatrixAt(i,o.matrix);world.remove(o);let j=front.indexOf(o);if(j>=0)front.splice(j,1)});
 world.add(group);
}
const overview=[[10,10.7,17],[0,1.65,0],12.8];
const stops=[overview,[[2.15,6.85,10],[-.88,1.11,.79],7.55],[[-3.03,2.05,-1.12],[-3.28,1.83,-2.76],4.65],[[6.7,4.1,6.7],[2.56,1.48,-2.45],6.15],[[4.3,5.75,10],[-.94,2,-1],7.85],overview];
return {hit(x,y){
 const ray=new T.Raycaster();ray.setFromCamera({x,y},cam);
 return ray.intersectObjects(world.children,true).find(hit=>{
  for(let o=hit.object;o;o=o.parent)if(!o.visible)return false;
  return hit.distance>=cam.near;
 })?.point;
},animate(dt){fx.frame(dt);gl.render(world,cam)},rotor,fx,gl,stops,roof,cam,project(p){return V(...p).project(cam)},resize(w,h){gl.setPixelRatio(Math.min(2,Math.max(devicePixelRatio,w<1000?1.35:1)));gl.setSize(w,h);this.aspect=w/h},
 draw(pos,aim,width){cutaway(pos[2]);fx.showFront(pos[2]>2.2);let span=Math.max(width,width*.77*this.aspect);Object.assign(cam,{left:-span/2,right:span/2,top:span/2/this.aspect,bottom:-span/2/this.aspect});cam.position.set(...pos);cam.lookAt(...aim);cam.updateProjectionMatrix();gl.shadowMap.autoUpdate=roof.visible;gl.shadowMap.needsUpdate=roof.visible||this.refresh;this.refresh=false;gl.render(world,cam)},
 state(s,on,fade=false){let key=[s,on,s===1?charging(on).ids.join(""):"",lab.phase].join("/");this.refresh=this.refresh||key!==this.shadowKey;this.shadowKey=key;let outage=s===3&&on,one=s===5||on&&(s===1||s===4),air=s>=4;
 gauge.scale.x=s===3?remaining()/R.full:1;gauge.position.x=3.58-.65*(1-gauge.scale.x);
 wires.forEach((g,i)=>g.visible=(s===2?'ABC'.indexOf(lab.phase):s>2?2:0)===i);
 studioKit.power(!!outage,!!outage&&remaining()<1e-7,fade);fx.set(s,on);
 led.forEach((m,i)=>{
  const empty=outage&&remaining()<1e-7;
  const active=s===1&&i<2?!!charging(on).ids[i]:[!outage,!one&&!outage,!outage,s===3&&!empty,!empty,!outage][i];
  const focus=i<2&&(s===0||s===1||s===5)||i===5&&s===2||i===3&&s===3;
  const c=new T.Color(active?focus?0x9eff00:0x879eab:0x475463);
  gsap.killTweensOf(m.color);
  if(fade&&i<3)gsap.to(m.color,{r:c.r,g:c.g,b:c.b,duration:.48,onUpdate:()=>gl.render(world,cam)});
  else m.color.copy(c);
 })
 }
}}










