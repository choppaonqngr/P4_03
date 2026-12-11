// Локальное окружение, поверхности и свет. Все карты строятся один раз.
function studio({T,world,gl,canvas,mesh,box,lit}){
 let seed=3741;
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const grain=canvas(256,256,g=>{
  let im=g.createImageData(256,256);
  for(let i=0;i<im.data.length;i+=4){let v=225+random()*29;im.data.set([v,v,v,255],i)}
  g.putImageData(im,0,0);
 });
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(3,3);
 // Длинные светлые панели отражаются на металле и кромках стекла.
 const env=canvas(512,256,g=>{
  let sky=g.createLinearGradient(0,0,0,256);
  for(let [p,c] of [[0,'#849fb7'],[.4,'#516079'],[.55,'#192538'],[1,'#101823']])sky.addColorStop(p,c);
  g.fillStyle=sky;g.fillRect(0,0,512,256);
  for(let [x,y,w,h,c] of [[8,68,100,11,'#d8efff'],[145,20,136,40,'#fff7e9'],[324,63,19,97,'#c1deff'],[394,87,76,7,'#fff5df'],[72,105,13,65,'#a7cfff']]){
   g.fillStyle=c;g.fillRect(x,y,w,h);
  }
 });
 env.mapping=T.EquirectangularReflectionMapping;
 world.environment=env;
 gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1.14;
 const soft=canvas(128,128,g=>{
  let r=g.createRadialGradient(64,64,0,64,64,64);
  for(let [p,a] of [[0,.95],[.14,.64],[.37,.24],[.65,.065],[1,0]])r.addColorStop(p,'rgba(255,255,255,'+a+')');
  g.fillStyle=r;g.fillRect(0,0,128,128);
 });
 function glow(x,y,z,w,h,color,opacity=.45,plane='front'){
  let m=new T.MeshBasicMaterial({map:soft,color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
  let o=mesh(new T.PlaneGeometry(w,h),m,x,y,z);
  if(plane==='floor')o.rotation.x=-Math.PI/2;
  if(plane==='side')o.rotation.y=Math.PI/2;
  o.castShadow=o.receiveShadow=false;o.raycast=()=>{};o.renderOrder=5;return o;
 }
 function occlusion(x,y,z,w,h,alpha=.8,axis='front'){
  let o=glow(x,y,z,w,h,0x030913,alpha,axis);o.material.blending=T.NormalBlending;o.renderOrder=-2;return o;
 }
 function point(x,y,z,c,power,range){
  let o=new T.PointLight(c,power,range,2);o.position.set(x,y,z);world.add(o);return o;
 }
 function floor(){
  const map=canvas(1600,1120,g=>{
   g.scale(160,160);g.translate(5,3.5);
   for(let i=-5;i<5;i++)for(let j=-3.5;j<3.5;j++){
    let b=78+Math.round(random()*8);
    g.fillStyle='rgb('+b+','+(b+9)+','+(b+19)+')';g.fillRect(i,j,1,1);
    g.strokeStyle='#394854';g.lineWidth=.008;g.strokeRect(i,j,1,1);
    g.strokeStyle='#acb6bd';g.lineWidth=.003;g.strokeRect(i+.008,j+.008,.984,.984);
   }
   function contact(x,z,w,d,blur,opacity){
    g.save();g.shadowColor='rgba(3,9,18,'+opacity+')';g.shadowBlur=blur*160;
    g.fillStyle='rgba(12,20,30,.94)';g.fillRect(x-w/2,z-d/2,w,d);g.restore();
   }
   for(let a of [[-2.32,-.27,1.51,1.1],[.2,-.27,1.51,1.1],[-.53,2.23,5.85,1.12],[3.58,-2.65,1.85,1.18],[-3.28,-3.43,2.38,.22],[-5.1,0,.25,7], [0,-3.62,10,.3]]){
    contact(...a,.6,.85);contact(...a,.095,.99);
   }
   // Границы сервисного прохода и нескользящая полоса у края.
   g.fillStyle='#46525c';g.fillRect(-4.99,3.28,9.98,.21);
   for(let x=-4.95;x<5;x+=.15){g.fillStyle='#77838a';g.fillRect(x,3.31,.008,.14)}
   g.fillStyle='#efb447';g.fillRect(-4.96,3.21,9.92,.028);
   for(let x of [-2.32,.2]){
    g.lineWidth=.019;g.strokeStyle='#d6ceae';g.setLineDash([.17,.08]);g.strokeRect(x-1.01,-1.03,2.02,1.52);
   }
   g.setLineDash([]);g.fillStyle='#d4a245';
   for(let i=0;i<10;i++){g.save();g.translate(2.72+i*.16,-1.87);g.transform(1,0,-.6,1,0,0);g.fillRect(0,0,.075,.125);g.restore()}
   g.resetTransform();let im=g.getImageData(0,0,1600,1120);
   for(let i=0;i<im.data.length;i+=4){let n=(random()+random()-1)*21;for(let j=0;j<3;j++)im.data[i+j]+=n}
   g.putImageData(im,0,0);
  });
  let o=mesh(new T.PlaneGeometry(10,7),new T.MeshStandardMaterial({map,roughness:.69,metalness:.08,bumpMap:grain,bumpScale:.002}),0,0,0);
  o.rotation.x=-Math.PI/2;o.castShadow=false;
  box(0,-.014,0,10,.02,7,0x39495b);
 }
 const fixtures=[],sources=[];
 function lights(){
  world.add(new T.HemisphereLight(0xd9ecff,0x978e87,.42));
  const key=new T.DirectionalLight(0xffd6a0,1.6);
  key.position.set(7,9,3);world.add(key);key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:34});
  key.shadow.camera.updateProjectionMatrix();key.shadow.mapSize.set(2048,2048);
  key.shadow.normalBias=.009;key.shadow.bias=-.00012;key.shadow.radius=5;key.shadow.blurSamples=6;
  gl.shadowMap.type=T.VSMShadowMap;
  const rim=new T.DirectionalLight(0x8cc8ff,1.55);rim.position.set(-4,5,-6);world.add(rim);
  for(let x of [-3.6,0,3.6]){
   sources.push(point(x,3.57,-2.73,0xffedd4,6.7,4.8));
   const first=world.children.length;
   glow(x,3.754,-3.13,3.75,.34,0xfff2d6,.88);
   glow(x,3.42,-3.44,3.8,3.3,0xffdfae,.45);
   box(x,3.765,-3.16,2.38,.049,.027,lit(0xf6fcff));
   fixtures.push(...world.children.slice(first));
  }
  point(-.7,4.1,2.2,0xffe3b9,15,7.5);
  glow(-.65,.017,2.47,7.7,3.5,0xffd298,.16,'floor');
  point(-4.25,2,1.8,0xa2c7e1,2.2,4);
  glow(-4.53,.018,1.78,3.6,2.4,0x9abacf,.22,'floor');
  // Затемнение стыков и мягкие тени от настенных шкафов.
  occlusion(-3.28,1.75,-3.441,5.5,5.3,.91);
  occlusion(1.72,1.59,-3.441,3.2,3.9,.85);
  occlusion(-.42,2.93,-3.44,4.4,3.7,.96);
  occlusion(3.58,1.3,-3.44,4.5,5.9,.94);
  occlusion(-4.97,1.48,-.58,4,3.7,.9,'side');
  occlusion(0,-.57,.15,16,12,.93,'floor');
 }
 const spill=point(2.14,1.64,-2.11,0x9eff00,0,2.15);
 let previous='';
 function power(outage,empty,fade){
  const mode=[outage,empty].join();if(mode===previous)return;previous=mode;
  for(let o of fixtures)o.visible=!outage;
  for(let o of sources)o.intensity=outage?0:6.7;
  spill.intensity=outage&&!empty?1.85:0;
  const exposure=outage?.68:1.14;
  gsap.killTweensOf(gl);
  if(fade)gsap.to(gl,{toneMappingExposure:exposure,duration:.55,ease:'power2.out'});
  else gl.toneMappingExposure=exposure;
 }
 return {grain,glow,point,occlusion,floor,lights,power};
}


