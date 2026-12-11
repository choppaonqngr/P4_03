// Движение показывает направление. Время на расчётных графиках задаёт зритель.
function workingFlows({T,V,world,mesh,lit,rotor,phase,equipment,glow}){
 const blue=0x9eff00,amber=0xffad42;
 const rubber=new T.MeshStandardMaterial({color:0x111b25,roughness:.49});
 const metal=new T.MeshStandardMaterial({color:0xb6c7d3,metalness:.81,roughness:.29,envMapIntensity:1.6});
 const front=new T.Group();world.add(front);
 const paths=[],leads=[],idle=[],phaseRoutes=[],air=[],feed=[],backup=[];
 const smooth=points=>new T.CatmullRomCurve3(points.map(p=>V(...p)));
 function angular(points){let c=new T.CurvePath();for(let i=1;i<points.length;i++)c.add(new T.LineCurve3(V(...points[i-1]),V(...points[i])));return c}
 function pipe(curve,r,mat,parent=world,n=48){
  let o=mesh(new T.TubeGeometry(curve,n,r,10,false),mat,0,0,0,parent);o.castShadow=!mat.isMeshBasicMaterial;return o;
 }
 function plug(parent,x,y,z,r,h,m,forward=false){
  let o=mesh(new T.CylinderGeometry(r,r,h,24),m,x,y,z,parent);if(forward)o.rotation.x=Math.PI/2;return o;
 }
 // Одна группа световых штрихов на все траектории. Они движутся по длине кривой.
 const bead=new T.SphereGeometry(1,8,6),core=new T.InstancedMesh(bead,lit(0xffffff),160);
 const halo=new T.InstancedMesh(bead,new T.MeshBasicMaterial({transparent:true,opacity:.19,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}),160);
 for(let o of [core,halo]){o.frustumCulled=false;o.raycast=()=>{};o.instanceMatrix.setUsage(T.DynamicDrawUsage);world.add(o)}
 const arrowGeo=new T.ConeGeometry(1,1,12),arrows=new T.InstancedMesh(arrowGeo,lit(0xffffff),32);
 arrows.frustumCulled=false;arrows.raycast=()=>{};world.add(arrows);
 function track(curve,color,count,r,speed,parent=world,wind=false){
  const samples=Array.from({length:161},(_,i)=>curve.getPointAt(i/160));
  let obj={samples,color:new T.Color(color),bright:new T.Color(color).lerp(new T.Color(0xffffff),wind?.08:.63),count,r,speed,parent,wind,enabled:true,offset:0};
  paths.push(obj);return obj;
 }
 for(let i=0;i<2;i++){
  let x=-2.32+2.52*i;
  idle[i]=new T.Group();front.add(idle[i]);
  pipe(smooth([[x,.935,.37],[x,.93,.56],[x+.37,.29,.64],[x+.82,.5,.47],[x+.78,1.43,.02]]),.043,rubber,idle[i]);
  plug(idle[i],x+.78,1.46,.02,.078,.28,rubber);plug(idle[i],x+.78,1.6,.02,.066,.05,metal);
  leads[i]=[];
  for(let j=0;j<4;j++){
   const bx=-2.72+1.46*j-.38;
   let group=new T.Group();front.add(group);
   let curve=smooth([[x,.935,.38],[x,.935,.59],[x+.15,.83,.82],[x+.4+.18*(bx-x),.79,1.02],[x+.45+.6*(bx-x),1.04,1.32],[bx+.18,1.42,1.57],[bx,1.62,1.74],[bx,1.61,1.89],[bx,1.5,2.01],[bx,1.29,2.01]]);
   pipe(curve,.051,rubber,group,72);
   for(let [z,r,d,m] of [[.43,.093,.145,rubber],[.5,.085,.024,metal],[.535,.072,.018,lit(blue)],[.57,.066,.05,rubber]])plug(group,x,.935,z,r,d,m,true);
   for(let [y,r,h,m] of [[1.29,.081,.14,rubber],[1.328,.084,.025,lit(blue)],[1.376,.065,.064,metal]])plug(group,bx,y,2.01,r,h,m);
   // Световая линия идёт по внешней стороне изоляции.
   let trace=smooth(curve.points.map(v=>[v.x+.019,v.y+.018,v.z+.042]));
   pipe(trace,.018,lit(0x62a900),group,72);
   let pulse=track(trace,blue,5,.039,.29,group);
   leads[i][j]={group,pulse};
  }
 }
 for(let i=0;i<3;i++){
  let x=phase[i];
  phaseRoutes.push(track(angular([[x,1.99,-2.63],[x,1.85,-2.62],[x,1.68,-2.451],[-3.01,1.35,-2.451],[-3.01,1.05,-2.62]]),blue,3,.025,.57));
 }
 for(let i=0;i<2;i++)feed.push(track(angular([[phase[i],1.98,-2.63],[phase[i],1.09,-2.63]]),blue,i?1:3,.021,i?.34:.64));
 const dcPoints=[[2.79,1.18,-2.02],[2.79,1.18,-1.81],[2.64,1.03,-1.82],[2.48,.43,-2.12],[2.33,.32,-2.68],[1.17,.32,-2.76],[1.04,.46,-2.77],[1.04,1.35,-2.77],[1.12,1.46,-2.77],[1.22,1.46,-2.77]];
 const dc=smooth(dcPoints);
 pipe(dc,.054,rubber);const dcLight=pipe(smooth(dcPoints.map(([x,y,z])=>[x+.012,y+.01,z+.051])),.02,lit(blue));
 plug(world,2.79,1.18,-1.999,.085,.14,metal,true);
 const dcGlow=glow(2.74,1.18,-1.74,.61,.61,blue,.52);
 backup.push(track(dcLight.geometry.parameters.path,blue,5,.034,.38));
 const mains=angular([[4.72,1.06,-3.28],[4.72,3.265,-3.28],[.1,3.265,-3.28]]);
 const network=track(mains,blue,8,.027,.17);
 // Воздушные струи изгибаются вдоль пути от решётки к постам и дальше к вытяжке.
 function stream(points,color,source,central){
  let c=smooth(points),m=new T.MeshBasicMaterial({color,transparent:true,opacity:central?.62:.32,depthWrite:false,toneMapped:false});
  let o=pipe(c,central?.024:.012,m);o.raycast=()=>{};
  let p=track(c,color,central?4:3,central?.035:.018,.27,world,true);p.central=central;
  air.push({o,p,source});
 }
 // Выделяем одну траекторию теплоотвода для выбранного режима.
 for(const [source,x] of [[0,-2.32],[1,-1.06]]){
  stream([[x,2.4,-.24],[x,2.76,-.37],[(x-.42)/2,3.03,-.97],[-.42,3.06,-1.83]],amber,source,true);
 }
 const fanLight=glow(-.42,3.05,-1.87,1.74,1.74,amber,.13);
 let fanOn=true,scene=0,frontVisible=true,spin=0,flow=1;
 function set(s,on){
  scene=s;
  const outage=s===3&&on,empty=outage&&remaining()<1e-7;
  fanOn=!outage;
  let time=s===1?lab.minute/60:s===3?8+Math.min(60,lab.elapsed)/60:8.5;
  let sequential=s===5||s===1&&on||s===4&&on;
  const fraction=h=>clamp((Math.min(1,Math.max(0,h))*D.step[0]+clamp(h-1,0,1)*D.step[1])/(D.step[0]+D.step[1]),0,1);
  const starts=D.starts[+sequential],levels=starts.map(x=>fraction(time-x));
  const ids=outage?[]:starts.map((x,j)=>time>=x&&time<x+2?j:-1).filter(j=>j>=0);
  const active=[0,1].map(i=>ids[i]!=null),watts=ids.map(j=>D.step[Math.floor(time-starts[j])]);
  let selected=s===2?'ABC'.indexOf(lab.phase):s>2?2:0;
  equipment.update({scene:s,active,ids,watts,progress:ids.map(j=>levels[j]),levels,phase:selected,empty,outage});
  for(let i=0;i<2;i++){
   idle[i].visible=!active[i];
   leads[i].forEach(({group,pulse},j)=>{group.visible=pulse.enabled=ids[i]===j;pulse.speed=watts[i]===D.step[1]?.145:.29});
  }
  phaseRoutes.forEach((p,i)=>p.enabled=s===2&&selected===i);
  feed.forEach(p=>p.enabled=s===2);network.enabled=s===3&&!outage;
  dcGlow.visible=dcLight.visible=backup[0].enabled=s===3&&!empty;
  flow=s===4?lab.flow/D.flow:1;
  air.forEach(({o,p,source})=>{o.visible=p.enabled=s===4&&source===(on?0:1);p.speed=.22*flow});
  fanLight.visible=s===4;
  frame(0);
 }
 const up=V(0,1,0),tmp=new T.Object3D(),dir=V();
 function frame(dt){
  spin=(spin+(fanOn?dt*2.25*flow:0))%(2*Math.PI);rotor.rotation.z=-spin;
  let n=0,a=0;
  for(let p of paths){
   if(!p.enabled||p.parent!==world&&!frontVisible)continue;
   p.offset=(p.offset+dt*p.speed)%1;
   for(let i=0;i<p.count;i++){
    let t=(p.offset+(i+.48)/p.count)%1,q=t*159,j=Math.floor(q),v=p.samples;
    tmp.position.lerpVectors(v[j],v[j+1],q-j);
    dir.subVectors(v[j+1],v[j]).normalize();tmp.quaternion.setFromUnitVectors(up,dir);
    let r=p.r*Math.min(1,.25+12*Math.min(t,1-t));
    tmp.scale.set(r,r*(p.wind?2.8:1.85),r);tmp.updateMatrix();core.setMatrixAt(n,tmp.matrix);core.setColorAt(n,p.bright);
    tmp.scale.multiplyScalar(1.85);tmp.updateMatrix();halo.setMatrixAt(n,tmp.matrix);halo.setColorAt(n,p.color);n++;
    if(p.wind&&p.central&&i%2===0){
     tmp.position.addScaledVector(dir,r*3);tmp.scale.set(r*2.3,r*4.2,r*2.3);tmp.updateMatrix();
     arrows.setMatrixAt(a,tmp.matrix);arrows.setColorAt(a++,p.color);
    }
   }
  }
  core.count=halo.count=n;arrows.count=a;
  for(let o of [core,halo,arrows]){o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true}
 }
 return {set,frame,showFront(v){if(v!==frontVisible){front.visible=frontVisible=v;frame(0)}},get moving(){return scene!==5&&!(scene===3&&remaining()<1e-7)}};
}




