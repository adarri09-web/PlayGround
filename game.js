import * as THREE from 'three';

const canvas=document.querySelector('#game');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
const scene=new THREE.Scene();scene.background=new THREE.Color('#a9c49b');scene.fog=new THREE.Fog('#a9c49b',75,150);
const camera=new THREE.PerspectiveCamera(54,innerWidth/innerHeight,.1,220);
const hemi=new THREE.HemisphereLight('#e7f2ce','#4b6550',2.2);scene.add(hemi);
const sun=new THREE.DirectionalLight('#fff0cb',3.3);sun.position.set(-28,55,-24);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-75;sun.shadow.camera.right=75;sun.shadow.camera.top=75;sun.shadow.camera.bottom=-75;sun.shadow.bias=-.00035;scene.add(sun);
const mat=(color,rough=.85,metal=0)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});
const mats={grass:mat('#83a974'),grass2:mat('#91b57d'),path:mat('#c4ad7e'),wood:mat('#785b3e'),wood2:mat('#9a7650'),leaf:mat('#567955'),leaf2:mat('#79945d'),stone:mat('#8d9781'),water:new THREE.MeshStandardMaterial({color:'#4e9e9c',roughness:.25,metalness:.12}),blue:mat('#2689d4',.5),blueLight:mat('#75ccff',.38),red:mat('#d84b3c',.5),redLight:mat('#ff9b76',.38),cream:mat('#f2e6c6'),dark:mat('#293c32'),gold:mat('#e5c474',.45,.1)};
const world=new THREE.Group();scene.add(world);
const box=(parent,x,y,z,sx,sy,sz,material,cast=true,receive=true)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),material);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=receive;parent.add(m);return m};
const sphere=(parent,x,y,z,r,material,scaleY=1)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,12,10),material);m.position.set(x,y,z);m.scale.y=scaleY;m.castShadow=true;parent.add(m);return m};
const cylinder=(parent,x,y,z,rt,rb,h,material,seg=10)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m};
const ground=box(world,0,-.55,0,110,1,62,mats.grass);ground.receiveShadow=true;
// Two painted territories and a narrow, blue-green lake.
box(world,-30,-.015,0,48,.045,59,mats.grass2,false);box(world,30,-.015,0,48,.045,59,new THREE.MeshStandardMaterial({color:'#b0b875',roughness:1}),false);
// Soft field markings and safe-zone rings.
function ring(parent,x,z,r,color){const g=new THREE.Mesh(new THREE.RingGeometry(r-.12,r,.45,64),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.72,side:THREE.DoubleSide}));g.rotation.x=-Math.PI/2;g.position.set(x,.04,z);parent.add(g);return g}
ring(world,-36,0,8,'#5caee3');ring(world,36,0,8,'#e16e5c');
// Lake bed + animated water.
const water=box(world,0,-.17,0,22,.24,60,mats.water,false);water.material=new THREE.MeshStandardMaterial({color:'#4b9b9b',roughness:.2,metalness:.12,transparent:true,opacity:.92});
for(let i=0;i<20;i++){const ripple=new THREE.Mesh(new THREE.TorusGeometry(.45+(i%4)*.3,.018,5,24),new THREE.MeshBasicMaterial({color:'#c6e7c7',transparent:true,opacity:.18}));ripple.rotation.x=Math.PI/2;ripple.position.set(-9.4+(i*17%19),-.02,-28+(i*13%56));world.add(ripple);}
// Three timber bridges across the lake.
const bridgeZ=[-18,0,18];
bridgeZ.forEach((z,idx)=>{const deck=box(world,0,.03,z,25,.34,4.7,mats.wood);for(let x=-11.2;x<=11.2;x+=1.15){box(deck,x,.2,0,.1,.07,4.65,mats.wood2,false)}for(const side of [-1,1]){box(world,0,.82,z+side*2.35,24,.12,.16,mats.wood2);for(let x=-11.5;x<=11.5;x+=3.8){cylinder(world,x,.47,z+side*2.35,.1,.1,.8,mats.wood,8)}}for(let x of [-10.8,10.8])for(let s of [-1,1]){cylinder(world,x,.48,z+s*2.1,.24,.29,.95,mats.wood,8)}
  // striped bridge entrance posts
  for(const x of [-12.7,12.7]){cylinder(world,x,.7,z,.14,.18,1.4,idx===1?mats.gold:mats.wood2,8);sphere(world,x,1.48,z,.22,idx===1?mats.gold:mats.cream,.55)}
});
// Home camps with small timber palisades, awnings and bright standards.
function makeFlag(x,z,color,light,home){const g=new THREE.Group();g.position.set(x,0,z);world.add(g);cylinder(g,0,1.42,0,.085,.11,2.85,mats.wood,8);sphere(g,0,2.92,0,.13,mats.gold,.7);const cloth=new THREE.Mesh(new THREE.PlaneGeometry(1.05,.72),new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,roughness:.75}));cloth.position.set(.56,2.48,0);cloth.castShadow=true;g.add(cloth);const emblem=sphere(g,.54,2.49,.018,.13,light,.8);emblem.scale.set(.13,.13,.025);return {group:g,cloth,home:new THREE.Vector3(x,0,z),color,light,carrier:null,status:'home',dropTimer:0,emblem};}
function camp(x,team){const blue=team==='blue',color=blue?mats.blue:mats.red,light=blue?mats.blueLight:mats.redLight;const base=new THREE.Group();base.position.x=x;world.add(base);
  // rug and pavilion
  const rug=box(base,0,.05,0,14,.12,12,blue?mat('#467c8b'):mat('#9b6651'));rug.material.transparent=true;rug.material.opacity=.62;
  for(const z of [-5.7,5.7])for(const xx of [-6.5,6.5]){cylinder(base,xx,1.15,z,.14,.2,2.3,mats.wood,8);sphere(base,xx,2.34,z,.22,color,.6)}
  // Leave the pavilion open to the sky: no roofs or indoor foliage.
  for(let z=-5;z<=5;z+=2.5)for(let side of [-1,1]){if(Math.abs(z)<2)continue;box(base,side*6.7,.65,z,.35,1.3,.35,mats.wood2)}
  for(const zz of [-6.1,6.1])box(base,0,.7,zz,13.2,1.35,.24,color);
  // sign board faces the lake
  const sign=box(base,0,2.95,6.3,4,.72,.16,light);sign.rotation.x=-.14;box(base,0,2.95,6.18,3.8,.56,.05,color);
  const flag=makeFlag(x+(blue?0:0),0,blue?'#42aaf1':'#ed6253',light);
  // nearby lanterns
  for(const z of [-7,7]){cylinder(base,-8,.75,z,.1,.14,1.5,mats.wood,8);sphere(base,-8,1.62,z,.19,mats.gold,.75)}
  return flag;
}
const blueFlag=camp(-36,'blue'),redFlag=camp(36,'red');
// Details: winding paths, signposts, flower patches, shoreline reeds and trees.
for(let x=-52;x<=52;x+=4)for(let z=-27;z<=27;z+=4){if(Math.abs(x)<12||Math.abs(x)>46||Math.abs(z)<8)continue;if(Math.random()<.2){const f=sphere(world,x,.09,z,.09+Math.random()*.1,Math.random()<.5?mats.gold:mats.blueLight,.45);f.castShadow=false;}}
function tree(x,z,size=1){const g=new THREE.Group();g.position.set(x,0,z);world.add(g);cylinder(g,0,size*1.1,0,size*.19,size*.27,size*2.2,mats.wood,7);sphere(g,0,size*2.65,0,size*.95,mats.leaf,size*1.04);sphere(g,size*.43,size*2.85,.1,size*.64,mats.leaf2,.9);sphere(g,-.45*size,size*2.5,.1,size*.56,mats.leaf,.95);}
for(let side of [-1,1]){for(let i=0;i<38;i++){const x=side*(15+Math.random()*35),z=(Math.random()-.5)*53;if(Math.abs(z)<8&&x*side<29)continue;tree(x,z,.65+Math.random()*.65)}
  for(let i=0;i<20;i++){const x=side*(11+Math.random()*7),z=(Math.random()-.5)*56;for(let j=0;j<4;j++){const stem=cylinder(world,x+(Math.random()-.5)*.8,.35,z+(Math.random()-.5)*.8,.025,.04,.7,mats.leaf2,5);stem.rotation.x=(Math.random()-.5)*.45;}}}
// Pebbles around shore and stitched center trail.
for(let side of [-1,1]){for(let i=0;i<40;i++){const z=-28+Math.random()*56,x=side*(11.7+Math.random()*1.8);const rock=sphere(world,x,.02,z,.18+Math.random()*.28,mats.stone,.55);rock.rotation.z=Math.random();}}
for(let x=-51;x<51;x+=3.8){if(Math.abs(x)<13)continue;for(let z of [-1,1]){const post=cylinder(world,x,.23,z*8,.07,.07,.46,mats.cream,6);post.castShadow=false;}}
// Text labels use canvas textures, no external art assets required.
function label(text,color){const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');ctx.clearRect(0,0,512,128);ctx.font='700 54px Oswald, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;ctx.shadowColor='#17251d';ctx.shadowBlur=9;ctx.fillText(text,256,64);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));sp.scale.set(10,2.5,1);return sp;}
const blueLabel=label('BLUE CAMP','#d8f1ff');blueLabel.position.set(-36,5.6,0);world.add(blueLabel);const redLabel=label('RED CAMP','#ffe0d5');redLabel.position.set(36,5.6,0);world.add(redLabel);

// Squad characters: simple, readable low-poly runners with animated legs and team pennants.
function makeRunner(team,isPlayer=false){const isBlue=team==='blue',group=new THREE.Group(),uniform=isBlue?mats.blue:mats.red,accent=isBlue?mats.blueLight:mats.redLight;const torso=new THREE.Group();group.add(torso);
  cylinder(torso,0,1.05,0,.35,.29,.8,uniform,8);sphere(torso,0,1.72,0,.28,mats.cream,.94);sphere(torso,0,1.76,.23,.055,mat('#27372f'),.7);
  const scarf=box(torso,-.28,1.4,-.01,.5,.1,.12,accent);scarf.rotation.z=-.2;
  const legs=[];for(const dx of [-.16,.16]){const pivot=new THREE.Group();pivot.position.set(dx,.72,0);torso.add(pivot);cylinder(pivot,0,-.24,0,.11,.13,.48,mats.dark,7);sphere(pivot,0,-.48,.06,.16,mats.dark,.5);legs.push(pivot)}
  const armL=cylinder(torso,-.37,1.07,0,.095,.12,.48,uniform,7);armL.rotation.z=.35;const armR=cylinder(torso,.37,1.07,0,.095,.12,.48,uniform,7);armR.rotation.z=-.35;
  const pack=box(torso,0,1.26,-.27,.39,.42,.18,accent);pack.rotation.x=-.1;
  const pistol=box(torso,.43,1.02,.18,.13,.12,.42,mats.dark);pistol.rotation.x=-.08;
  const barrel=cylinder(torso,.43,1.02,.43,.035,.045,.38,mats.dark,8);barrel.rotation.x=Math.PI/2;
  // cape/number marker
  const pennant=new THREE.Mesh(new THREE.PlaneGeometry(.45,.25),new THREE.MeshStandardMaterial({color:isBlue?'#a4ddff':'#ffb19b',side:THREE.DoubleSide}));pennant.position.set(0,1.65,-.37);pennant.rotation.y=Math.PI;torso.add(pennant);
  group.add(torso);group.userData={torso,legs,armL,armR,pistol,barrel,team,isPlayer,stun:0,carry:null,health:100,attack:0,shotCooldown:0,anim:Math.random()*6};return group;}
const player=makeRunner('blue',true);player.position.set(-40,0,0);world.add(player);
const blueBots=[];for(let i=0;i<2;i++){const bot=makeRunner('blue');bot.position.set(-40+i*1.5,0,(i-.5)*3.4);world.add(bot);blueBots.push(bot);}
const bots=[];for(let i=0;i<3;i++){const bot=makeRunner('red');bot.position.set(34+i*1.35,0,(i-1)*3.2);world.add(bot);bots.push(bot);}
const allCombatants=[player,...blueBots,...bots];
// Floating carrier flag meshes follow their owner without hiding the silhouette.
function attachFlag(flag,owner){flag.carrier=owner;flag.status='carried';owner.userData.carry=flag;flag.group.visible=true;}
function dropFlag(flag,position){if(!flag.carrier)return;const owner=flag.carrier;owner.userData.carry=null;flag.carrier=null;flag.group.visible=true;flag.status='dropped';flag.dropTimer=22;flag.group.position.set(position.x,0,position.z);flag.group.rotation.y=0;}
function returnFlag(flag){if(flag.carrier){flag.carrier.userData.carry=null;flag.carrier=null;}flag.group.position.copy(flag.home);flag.group.visible=true;flag.group.rotation.y=0;flag.status='home';flag.dropTimer=0;}
function flagPosition(flag){return flag.carrier?flag.carrier.position:flag.group.position;}
function distanceXZ(a,b){return Math.hypot(a.x-b.x,a.z-b.z)}
function pathTarget(from,to){const nearest=bridgeZ.reduce((best,z)=>Math.abs(z-from.z)<Math.abs(best-from.z)?z:best,bridgeZ[0]);if(Math.abs(from.x)>11&&Math.abs(to.x)>11&&Math.sign(from.x)!==Math.sign(to.x))return new THREE.Vector3(Math.sign(from.x)*10,0,nearest);if(Math.abs(from.x)<11&&Math.abs(to.x)>11)return new THREE.Vector3(Math.sign(to.x)*10,0,nearest);if(Math.abs(from.x)>11&&Math.abs(to.x)<11)return new THREE.Vector3(Math.sign(from.x)*10,0,nearest);if(Math.abs(from.x)<=11&&Math.abs(to.x)<=11)return new THREE.Vector3(Math.sign(to.x||1)*10,0,nearest);return to;}
const clock=new THREE.Clock();let running=false,elapsed=0,bluePoints=0,redPoints=0,captureStart=-1,cooldown=0,health=100,playerInvuln=0,cameraYaw=0,toastTimer=0,damageTimer=0;const keys={};
const ui={start:document.querySelector('#start-screen'),end:document.querySelector('#end-screen'),play:document.querySelector('#play-button'),rematch:document.querySelector('#rematch-button'),toast:document.querySelector('#toast'),missionTitle:document.querySelector('#mission-title'),missionCopy:document.querySelector('#mission-copy'),missionEye:document.querySelector('#mission-eyebrow'),blueFlag:document.querySelector('#blue-flag-state'),redFlag:document.querySelector('#red-flag-state'),count:document.querySelector('#countdown-wrap'),countNum:document.querySelector('#countdown-number'),ring:document.querySelector('#ring-progress'),clock:document.querySelector('#match-clock'),blueScore:document.querySelector('#blue-score'),redScore:document.querySelector('#red-score'),health:document.querySelector('#health-value'),sound:document.querySelector('#sound-button')};
let audio=null,soundOn=false;
function beep(freq=520,duration=.08,type='sine'){if(!soundOn)return;try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();const osc=audio.createOscillator(),gain=audio.createGain();osc.type=type;osc.frequency.value=freq;gain.gain.setValueAtTime(.055,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(audio.currentTime+duration)}catch{}}
function toast(text,seconds=2){ui.toast.textContent=text;ui.toast.classList.remove('hidden');toastTimer=seconds;}
function updateMission(){if(captureStart>=0){ui.missionEye.textContent='CAPTURE WINDOW';ui.missionTitle.textContent='Hold the line.';ui.missionCopy.textContent='Protect your flag until the countdown ends.';}else if(player.userData.carry===redFlag){ui.missionEye.textContent='FLAG IN HAND';ui.missionTitle.textContent='Bring it to blue base.';ui.missionCopy.textContent=blueFlag.status==='home'?'Your flag is safe. Make the run.':'Return your flag first to score.';}else if(blueFlag.status!=='home'){ui.missionEye.textContent='DEFEND YOUR CAMP';ui.missionTitle.textContent='Get your flag back.';ui.missionCopy.textContent=blueFlag.status==='carried'?'Shoot the red carrier to make them drop it.':'Touch the dropped flag to return it.';}else{ui.missionEye.textContent='YOUR OBJECTIVE';ui.missionTitle.textContent='Get the red flag.';ui.missionCopy.textContent='Slip across one of the bridges and bring it back.';}}
function updateFlagUI(){ui.blueFlag.textContent=blueFlag.status==='home'?'HOME':blueFlag.status==='carried'?'TAKEN':'DROPPED';ui.redFlag.textContent=redFlag.status==='home'?'HOME':redFlag.status==='carried'?'TAKEN':'DROPPED';ui.blueFlag.style.color=blueFlag.status==='home'?'#cce9b1':'#ffb29f';ui.redFlag.style.color=redFlag.status==='home'?'#cce9b1':'#ffb29f';updateMission();}
function startGame(){elapsed=0;bluePoints=redPoints=0;captureStart=-1;health=100;playerInvuln=0;cooldown=0;player.position.set(-40,0,0);player.rotation.y=0;player.userData.health=100;player.userData.carry=null;player.userData.stun=0;blueBots.forEach((b,i)=>{b.position.set(-40+i*1.5,0,(i-.5)*3.4);b.userData.carry=null;b.userData.stun=0;b.userData.health=100;b.userData.shotCooldown=Math.random()});bots.forEach((b,i)=>{b.position.set(34+i*1.35,0,(i-1)*3.2);b.userData.carry=null;b.userData.stun=0;b.userData.health=100;b.userData.shotCooldown=Math.random()});returnFlag(blueFlag);returnFlag(redFlag);ui.blueScore.textContent='00';ui.redScore.textContent='00';ui.start.classList.add('hidden');ui.end.classList.add('hidden');running=true;clock.getDelta();updateFlagUI();toast('FIELD IS LIVE — THREE ON THREE. INFINITE AMMO.',2.8);}
function endGame(winner){running=false;captureStart=-1;ui.count.classList.add('hidden');document.querySelector('#end-title').textContent=winner==='blue'?'BLUE WINS':'RED WINS';document.querySelector('#end-copy').textContent=winner==='blue'?'Ten seconds held. The field belongs to you.':'Red brought your flag home. Run it back?';document.querySelector('#end-kicker').innerHTML=`<span></span> ${winner==='blue'?'THE FIELD IS YOURS':'FINAL WHISTLE'}`;ui.end.classList.remove('hidden');beep(winner==='blue'?720:180,.5,'triangle');}
ui.play.addEventListener('click',startGame);ui.rematch.addEventListener('click',startGame);ui.sound.addEventListener('click',()=>{soundOn=!soundOn;ui.sound.innerHTML=soundOn?'♫ <span>SOUND ON</span>':'♫ <span>SOUND</span>';if(soundOn)beep()});

// Inputs work with keyboard, mouse-drag, and the touch d-pad.
let dragging=false,lastX=0,lastY=0;canvas.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture?.(e.pointerId)});canvas.addEventListener('pointerup',()=>dragging=false);canvas.addEventListener('pointermove',e=>{if(dragging&&running){cameraYaw-= (e.clientX-lastX)*.004;lastX=e.clientX;lastY=e.clientY}});canvas.addEventListener('pointercancel',()=>dragging=false);
window.addEventListener('keydown',e=>{keys[e.code]=true;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='Space'&&!e.repeat)firePistol();if(e.code==='KeyQ'&&!e.repeat&&running){if(player.userData.carry)dropFlag(player.userData.carry,player.position);player.position.set(-40,0,0);player.rotation.y=0;health=100;toast('BACK AT BLUE BASE — FLAG DROPPED',2);updateFlagUI()}});window.addEventListener('keyup',e=>keys[e.code]=false);window.addEventListener('blur',()=>Object.keys(keys).forEach(k=>keys[k]=false));
document.querySelectorAll('[data-move]').forEach(btn=>{const code={forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD'}[btn.dataset.move];const down=e=>{e.preventDefault();keys[code]=true},up=e=>{e.preventDefault();keys[code]=false};btn.addEventListener('pointerdown',down);btn.addEventListener('pointerup',up);btn.addEventListener('pointerleave',up);btn.addEventListener('pointercancel',up)});document.querySelector('#touch-fire').addEventListener('pointerdown',e=>{e.preventDefault();firePistol()});document.querySelector('#touch-sprint').addEventListener('pointerdown',()=>keys.ShiftLeft=true);document.querySelector('#touch-sprint').addEventListener('pointerup',()=>keys.ShiftLeft=false);document.querySelector('#touch-sprint').addEventListener('pointerleave',()=>keys.ShiftLeft=false);
const tracers=[];
function tracer(from,to,team){const geometry=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(from.x,1.15,from.z),new THREE.Vector3(to.x,1.15,to.z)]);const line=new THREE.Line(geometry,new THREE.LineBasicMaterial({color:team==='blue'?0x90d9ff:0xffaa88,transparent:true,opacity:.9}));world.add(line);tracers.push({line,life:.09});}
function updateTracers(dt){for(let i=tracers.length-1;i>=0;i--){const shot=tracers[i];shot.life-=dt;shot.line.material.opacity=Math.max(0,shot.life/.09);if(shot.life<=0){world.remove(shot.line);shot.line.geometry.dispose();shot.line.material.dispose();tracers.splice(i,1)}}}
function stunBot(bot,damage=34,source){bot.userData.health-=damage;if(bot.userData.health<=0||damage>=34){bot.userData.stun=2.8;bot.userData.health=100;if(bot.userData.carry)dropFlag(bot.userData.carry,bot.position);const push=new THREE.Vector3(bot.position.x-source.position.x,0,bot.position.z-source.position.z).normalize();bot.position.addScaledVector(push,2.2)} }
function firePistol(){if(!running||cooldown>0)return;cooldown=.32;const origin=player.position.clone();const direction=new THREE.Vector3(Math.cos(cameraYaw),0,Math.sin(cameraYaw));let best=null,bestDistance=38;for(const bot of bots){if(bot.userData.stun>0)continue;const dx=bot.position.x-origin.x,dz=bot.position.z-origin.z,dist=Math.hypot(dx,dz);const along=dx*direction.x+dz*direction.z;if(along>0&&along<38){const lateral=Math.abs(dx*direction.z-dz*direction.x);if(lateral<1.15&&along<bestDistance){best=bot;bestDistance=along}}}
 const end=best?best.position.clone():origin.clone().addScaledVector(direction,38);tracer(origin,end,'blue');beep(best?720:480,.07,'square');if(best){stunBot(best,34,player);toast('DIRECT HIT — RED STUNNED',1);}}
function keepOnField(entity,oldX,oldZ,isPlayer=false){entity.position.x=THREE.MathUtils.clamp(entity.position.x,-51,51);entity.position.z=THREE.MathUtils.clamp(entity.position.z,-27,27);const x=entity.position.x,z=entity.position.z;if(Math.abs(x)<11){const nearest=bridgeZ.reduce((best,b)=>Math.abs(z-b)<Math.abs(z-best)?b:best,bridgeZ[0]);if(Math.abs(z-nearest)>2.45){entity.position.x=oldX;entity.position.z=oldZ;if(isPlayer&&oldX* x<=0)toast('THE LAKE IS TOO DEEP — USE A BRIDGE',1.3);}}}
function moveRunner(entity,desired,dt,speed,stepTime){const oldX=entity.position.x,oldZ=entity.position.z;const dx=desired.x-entity.position.x,dz=desired.z-entity.position.z,len=Math.hypot(dx,dz);if(len>.2){const ux=dx/len,uz=dz/len;entity.position.x+=ux*speed*dt;entity.position.z+=uz*speed*dt;entity.rotation.y=Math.atan2(ux,uz);entity.userData.anim+=dt*(speed>7?13:9);entity.userData.torso.position.y=Math.abs(Math.sin(entity.userData.anim))*0.065;entity.userData.legs[0].rotation.x=Math.sin(entity.userData.anim)*.62;entity.userData.legs[1].rotation.x=-Math.sin(entity.userData.anim)*.62;}else{entity.userData.torso.position.y=0;entity.userData.legs[0].rotation.x*=.8;entity.userData.legs[1].rotation.x*=.8;}keepOnField(entity,oldX,oldZ,entity===player);}
function damagePlayer(){if(playerInvuln>0)return;playerInvuln=.85;health-=20;ui.health.textContent=String(Math.max(0,health));damageTimer=.32;beep(135,.2,'sawtooth');toast('YOU WERE HIT — KEEP MOVING',1.2);if(health<=0){health=100;if(player.userData.carry)dropFlag(player.userData.carry,player.position);player.position.set(-40,0,0);player.rotation.y=0;toast('RESPAWNED AT BLUE BASE',1.6);if(captureStart>=0){captureStart=-1;ui.count.classList.add('hidden')}}}
function playerUpdate(dt){cooldown=Math.max(0,cooldown-dt);playerInvuln=Math.max(0,playerInvuln-dt);const f=Number(keys.KeyW||keys.ArrowUp)-Number(keys.KeyS||keys.ArrowDown),s=Number(keys.KeyD||keys.ArrowRight)-Number(keys.KeyA||keys.ArrowLeft);let dx=Math.cos(cameraYaw)*f-Math.sin(cameraYaw)*s,dz=Math.sin(cameraYaw)*f+Math.cos(cameraYaw)*s;const mag=Math.hypot(dx,dz);if(mag){dx/=mag;dz/=mag}const sprint=(keys.ShiftLeft||keys.ShiftRight)&&mag>0,speed=(sprint?9.5:6.1)*(player.userData.carry?0.86:1);moveRunner(player,new THREE.Vector3(player.position.x+dx*3,0,player.position.z+dz*3),dt,speed);
 if(player.userData.carry){player.userData.carry.group.position.set(player.position.x-.52,0,player.position.z-.2);player.userData.carry.group.rotation.y=player.rotation.y+Math.PI/2;}
 // Recover own dropped banner, or collect the opposing banner.
 if(blueFlag.status==='dropped'&&!blueFlag.carrier&&distanceXZ(player.position,blueFlag.group.position)<2.2){returnFlag(blueFlag);toast('YOUR FLAG IS HOME',1.5);beep(560,.12);updateFlagUI()}
 if(redFlag.status!=='carried'&&!redFlag.carrier&&distanceXZ(player.position,redFlag.group.position)<2.5){attachFlag(redFlag,player);toast('RED FLAG SECURED — RUN IT HOME',2.2);beep(760,.18,'triangle');updateFlagUI()}
 if(player.userData.carry===redFlag&&distanceXZ(player.position,blueFlag.home)<8){if(blueFlag.status==='home'){if(captureStart<0){captureStart=elapsed;toast('CAPTURE WINDOW OPEN — DEFEND YOUR FLAG!',2.5);beep(790,.22,'triangle');} }else if(captureStart<0){toast('YOUR FLAG MUST BE HOME TO SCORE',1.5)}}
 if(captureStart>=0&&(blueFlag.status!=='home'||player.userData.carry!==redFlag)){captureStart=-1;ui.count.classList.add('hidden');toast('HOLD BROKEN — A FLAG IS NO LONGER SAFE',2);updateFlagUI()}
}
function botUpdate(dt){
 for(const bot of [...blueBots,...bots])bot.userData.shotCooldown=Math.max(0,(bot.userData.shotCooldown||0)-dt);
 for(let i=0;i<blueBots.length;i++){const bot=blueBots[i],data=bot.userData;if(data.stun>0){data.stun-=dt;data.torso.rotation.z=Math.sin(elapsed*18)*.14;continue}else data.torso.rotation.z*=.8;
  let target;if(redFlag.status==='home'||redFlag.status==='dropped')target=redFlag.status==='dropped'?redFlag.group.position:redFlag.home;else if(redFlag.carrier&&i===0)target=redFlag.carrier.position;else target=new THREE.Vector3(28+i*2,0,(i-1)*7);
  moveRunner(bot,pathTarget(bot.position,target),dt,5.2);
  if(redFlag.status==='dropped'&&!redFlag.carrier&&distanceXZ(bot.position,redFlag.group.position)<2.2){attachFlag(redFlag,bot);updateFlagUI()}
  if(data.carry===redFlag&&distanceXZ(bot.position,blueFlag.home)<8){bluePoints=1;ui.blueScore.textContent='01';endGame('blue');return}
  for(const enemy of bots){const d=distanceXZ(bot.position,enemy.position);if(d<18&&data.shotCooldown<=0&&enemy.userData.stun<=0){data.shotCooldown=1.1+Math.random()*1.2;tracer(bot.position,enemy.position,'blue');if(d<14&&Math.random()<.55)stunBot(enemy,34,bot)}}
 }
 for(let i=0;i<bots.length;i++){const bot=bots[i],data=bot.userData;if(data.stun>0){data.stun-=dt;data.torso.rotation.z=Math.sin(elapsed*18)*.14;continue}else data.torso.rotation.z*=.8;
  let target;if(data.carry===blueFlag)target=new THREE.Vector3(36,0,0);else if(i===0&&(blueFlag.status==='home'||blueFlag.status==='dropped'))target=blueFlag.status==='home'?blueFlag.home:blueFlag.group.position;else if(i===0&&blueFlag.carrier===bot)target=new THREE.Vector3(36,0,0);else if(player.userData.carry===redFlag||blueFlag.status==='carried')target=player.position;else{const angle=elapsed*.55+i*2.1;target=new THREE.Vector3(31+Math.cos(angle)*4,0,Math.sin(angle)*7)}
  moveRunner(bot,pathTarget(bot.position,target),dt,data.carry===blueFlag?5.0:(target===player.position?6.6:5.5));
  if(data.carry===blueFlag&&distanceXZ(bot.position,redFlag.home)<8){redPoints=1;ui.redScore.textContent='01';endGame('red');return}
  if(data.carry){data.carry.group.position.set(bot.position.x+.55,0,bot.position.z-.2);data.carry.group.rotation.y=bot.rotation.y+Math.PI/2}
  if(i===0&&data.carry!==blueFlag&&blueFlag.status!=='carried'&&distanceXZ(bot.position,blueFlag.status==='home'?blueFlag.home:blueFlag.group.position)<2.1){attachFlag(blueFlag,bot);toast('RED TOOK YOUR FLAG — INTERCEPT THEM!',2.3);beep(175,.25,'sawtooth');updateFlagUI()}
  if(distanceXZ(bot.position,player.position)<18&&data.shotCooldown<=0){data.shotCooldown=.9+Math.random()*1.1;tracer(bot.position,player.position,'red');if(distanceXZ(bot.position,player.position)<14&&Math.random()<.38)damagePlayer()}
 }
}
function updateFlags(dt){for(const flag of [blueFlag,redFlag]){if(flag.status==='dropped'){flag.dropTimer-=dt;if(flag.dropTimer<=0){returnFlag(flag);toast(`${flag===blueFlag?'BLUE':'RED'} FLAG RETURNED`,1.5);updateFlagUI()}}
 flag.cloth.rotation.y=Math.sin(elapsed*2.6+(flag===redFlag?1:0))*.12;flag.cloth.rotation.z=Math.sin(elapsed*1.6)*.035;if(flag.carrier){flag.group.position.set(flag.carrier.position.x+(flag.carrier===player?-.52:.55),0,flag.carrier.position.z-.2);flag.group.rotation.y=flag.carrier.rotation.y+Math.PI/2;}}
 updateFlagUI();}
function checkScoring(dt){if(captureStart>=0){const progress=THREE.MathUtils.clamp((elapsed-captureStart)/10,0,1),left=Math.max(0,10-(elapsed-captureStart));ui.count.classList.remove('hidden');ui.countNum.textContent=String(Math.ceil(left));ui.ring.style.strokeDashoffset=String(276.46*progress);if(left<=0){bluePoints=1;ui.blueScore.textContent='01';endGame('blue')}}else ui.count.classList.add('hidden');}
function cameraUpdate(dt){const target=new THREE.Vector3(player.position.x,1.05,player.position.z),distance=12.8,height=7.2;const desired=new THREE.Vector3(player.position.x-Math.cos(cameraYaw)*distance,height,player.position.z-Math.sin(cameraYaw)*distance);camera.position.lerp(desired,1-Math.pow(.0008,dt));camera.lookAt(target);}
function frame(){requestAnimationFrame(frame);const dt=Math.min(clock.getDelta(),.04);updateTracers(dt);if(running){elapsed+=dt;playerUpdate(dt);botUpdate(dt);updateFlags(dt);checkScoring(dt);if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)ui.toast.classList.add('hidden')}ui.clock.textContent=`${String(Math.floor(elapsed/60)).padStart(2,'0')}:${String(Math.floor(elapsed%60)).padStart(2,'0')}`;if(damageTimer>0){damageTimer-=dt;player.visible=Math.floor(elapsed*18)%2===0}else player.visible=true;}
 // Breezy canopy and a gentle moving water shimmer.
 water.material.color.setHSL(.49,.34,.43+Math.sin(performance.now()*.0006)*.018);cameraUpdate(dt);renderer.render(scene,camera);}
frame();
window.addEventListener('resize',()=>{renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()});
