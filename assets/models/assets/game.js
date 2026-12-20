
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x91b9dc);
scene.fog = new THREE.Fog(0x91b9dc, 100, 550);

const camera = new THREE.PerspectiveCamera(
  70, innerWidth / innerHeight, 0.1, 1000
);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance"
});

renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;

document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff, 0x455344, 2));

const sun = new THREE.DirectionalLight(0xffffff, 3);
sun.position.set(100, 150, 80);
sun.castShadow = true;
sun.shadow.mapSize.set(1024,1024);
scene.add(sun);

const clock = new THREE.Clock();
const keys = {};
const raycaster = new THREE.Raycaster();

let money = 500;
let wanted = 0;
let health = 100;
let vehicle = null;
let shooting = false;
let cameraAngle = 0;
let cameraPitch = 0.25;

const player = new THREE.Group();
scene.add(player);

const body = new THREE.Mesh(
  new THREE.CapsuleGeometry(0.45, 1, 4, 8),
  new THREE.MeshStandardMaterial({color:0x2879d0})
);
body.position.y = 1;
body.castShadow = true;
player.add(body);

player.position.set(0,0,0);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(1200,1200),
  new THREE.MeshStandardMaterial({color:0x526c48})
);
ground.rotation.x = -Math.PI/2;
ground.receiveShadow = true;
scene.add(ground);

// Procedural road texture
function roadMaterial() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');

  g.fillStyle = '#34373a';
  g.fillRect(0,0,512,512);

  for(let i=0;i<2500;i++){
    const v = Math.random()*35;
    g.fillStyle = `rgb(${v+35},${v+35},${v+35})`;
    g.fillRect(Math.random()*512,Math.random()*512,2,2);
  }

  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({map:texture});
}

const roadMat = roadMaterial();

function building(x,z,w,d,h){
  const material = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setHSL(
      0.57, 0.12, 0.35 + Math.random()*0.25
    ),
    roughness: 0.8
  });

  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w,h,d),
    material
  );

  mesh.position.set(x,h/2,z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);

  // Windows
  const windowMat = new THREE.MeshStandardMaterial({
    color:0x91b8c9,
    metalness:0.3,
    roughness:0.25
  });

  for(let y=4;y<h-2;y+=4){
    for(let xx=-w/2+2;xx<w/2-1;xx+=3){
      for(const side of [-1,1]){
        const win = new THREE.Mesh(
          new THREE.BoxGeometry(1.1,1.5,0.12),
          windowMat
        );
        win.position.set(
          x+xx,y,z+side*(d/2+0.06)
        );
        scene.add(win);
      }
    }
  }

  buildings.push({
    x,z,w,d,h,mesh
  });
}

const buildings = [];

// Large city with roads and blocks
for(let x=-500;x<500;x+=100){
  for(let z=-500;z<500;z+=100){

    // Roads between city blocks
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(22,100),
      roadMat
    );
    road.rotation.x=-Math.PI/2;
    road.position.set(x+50,0.02,z+50);
    scene.add(road);

    const road2 = new THREE.Mesh(
      new THREE.PlaneGeometry(100,22),
      roadMat
    );
    road2.rotation.x=-Math.PI/2;
    road2.position.set(x+50,0.03,z+50);
    scene.add(road2);

    // Buildings
    if(Math.random()>.12){
      building(
        x+rand(12,80),
        z+rand(12,80),
        rand(15,35),
        rand(15,35),
        rand(12,65)
      );
    }
  }
}

function rand(a,b){
  return a+Math.random()*(b-a);
}

// Cars
const cars=[];

function makeCar(x,z,police=false){
  const car = new THREE.Group();

  const paint = new THREE.MeshStandardMaterial({
    color:police?0xffffff:Math.random()*0xffffff,
    metalness:.55,
    roughness:.35
  });

  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(2,0.8,4),
    paint
  );
  chassis.position.y=.8;
  chassis.castShadow=true;
  car.add(chassis);

  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(1.65,.65,1.8),
    new THREE.MeshStandardMaterial({
      color:0x34566b,
      metalness:.4,
      roughness:.2
    })
  );
  glass.position.set(0,1.45,-.1);
  car.add(glass);

  const wheels=[];
  for(const xx of [-1,1]){
    for(const zz of [-1.25,1.25]){
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(.4,.4,.25,16),
        new THREE.MeshStandardMaterial({color:0x151515})
      );
      wheel.rotation.z=Math.PI/2;
      wheel.position.set(xx,.4,zz);
      car.add(wheel);
      wheels.push(wheel);
    }
  }

  if(police){
    const light = new THREE.Mesh(
      new THREE.BoxGeometry(1,.2,.3),
      new THREE.MeshStandardMaterial({
        color:0xff2222,
        emissive:0x550000
      })
    );
    light.position.y=1.9;
    car.add(light);
  }

  car.position.set(x,0,z);
  scene.add(car);

  const data={
    mesh:car,
    speed:0,
    angle:0,
    health:100,
    police,
    wheels
  };

  cars.push(data);
  return data;
}

for(let i=0;i<18;i++){
  makeCar(rand(-450,450),rand(-450,450));
}

// Pedestrians
const npcs=[];

for(let i=0;i<30;i++){
  const npc=new THREE.Mesh(
    new THREE.CapsuleGeometry(.35,.7,4,8),
    new THREE.MeshStandardMaterial({
      color:new THREE.Color().setHSL(Math.random(),.5,.5)
    })
  );

  npc.position.set(rand(-450,450),1,rand(-450,450));
  npc.castShadow=true;
  scene.add(npc);

  npcs.push({
    mesh:npc,
    direction:rand(0,Math.PI*2),
    timer:rand(1,5),
    alive:true
  });
}

// Optional GLB asset loading.
// Upload models to assets/models using these exact names.
const loader = new GLTFLoader();

function loadModel(path,position,scale=1){
  loader.load(path, gltf=>{
    const model=gltf.scene;
    model.position.copy(position);
    model.scale.setScalar(scale);
    model.traverse(obj=>{
      if(obj.isMesh){
        obj.castShadow=true;
        obj.receiveShadow=true;
      }
    });
    scene.add(model);
  },undefined,error=>{
    console.warn('Model not loaded:',path);
  });
}

// Use your own models when uploaded.
// These are optional replacements for the procedural scenery.
loadModel('assets/models/building.glb',
  new THREE.Vector3(0,0,-80),1);

// Player movement
function updatePlayer(dt){
  if(vehicle)return;

  let forward=0,side=0;
  if(keys.w)forward++;
  if(keys.s)forward--;
  if(keys.a)side--;
  if(keys.d)side++;

  const movement=new THREE.Vector3(side,0,forward);

  if(movement.length()>0){
    movement.normalize();

    const speed=keys.shift?14:7;

    movement.applyAxisAngle(
      new THREE.Vector3(0,1,0),cameraAngle
    );

    player.position.addScaledVector(movement,speed*dt);

    player.rotation.y=Math.atan2(
      movement.x,movement.z
    );
  }
}

// Car driving
function updateCars(dt){
  for(const car of cars){
    if(vehicle===car){
      if(keys.w)car.speed+=18*dt;
      if(keys.s)car.speed-=25*dt;

      car.speed*=Math.pow(.985,dt*60);
      car.speed=THREE.MathUtils.clamp(car.speed,-12,35);

      if(keys.a)car.angle+=2*dt*Math.sign(car.speed||1);
      if(keys.d)car.angle-=2*dt*Math.sign(car.speed||1);

      car.mesh.rotation.y=car.angle;

      const forward=new THREE.Vector3(
        Math.sin(car.angle),0,Math.cos(car.angle)
      );

      car.mesh.position.addScaledVector(
        forward,car.speed*dt
      );

      player.position.copy(car.mesh.position);
    }else if(car.police&&wanted>0){
      const target=player.position;
      const desired=Math.atan2(
        target.x-car.mesh.position.x,
        target.z-car.mesh.position.z
      );

      let diff=Math.atan2(
        Math.sin(desired-car.angle),
        Math.cos(desired-car.angle)
      );

      car.angle+=THREE.MathUtils.clamp(diff,-dt,dt);
      car.speed=12;
      car.mesh.rotation.y=car.angle;

      car.mesh.position.x+=Math.sin(car.angle)*car.speed*dt;
      car.mesh.position.z+=Math.cos(car.angle)*car.speed*dt;
    }
  }
}

// NPC movement
function updateNPCs(dt){
  for(const npc of npcs){
    if(!npc.alive)continue;

    npc.timer-=dt;

    if(npc.timer<=0){
      npc.direction=rand(0,Math.PI*2);
      npc.timer=rand(2,5);
    }

    const dx=npc.mesh.position.x-player.position.x;
    const dz=npc.mesh.position.z-player.position.z;

    let speed=2;

    if(wanted>0&&Math.hypot(dx,dz)<15){
      npc.direction=Math.atan2(dx,dz);
      speed=7;
    }

    npc.mesh.position.x+=Math.sin(npc.direction)*speed*dt;
    npc.mesh.position.z+=Math.cos(npc.direction)*speed*dt;
  }
}

// Enter and exit cars
function toggleVehicle(){
  if(vehicle){
    vehicle=null;
    return;
  }

  let nearest=null;
  let best=5;

  for(const car of cars){
    const d=car.mesh.position.distanceTo(player.position);
    if(d<best){
      best=d;
      nearest=car;
    }
  }

  if(nearest){
    vehicle=nearest;
    vehicle.speed=0;
  }
}

addEventListener('keydown',e=>{
  keys[e.key.toLowerCase()]=true;
  if(e.key.toLowerCase()==='e')toggleVehicle();
});

addEventListener('keyup',e=>{
  keys[e.key.toLowerCase()]=false;
});

// Mouse camera
renderer.domElement.addEventListener('click',()=>{
  renderer.domElement.requestPointerLock();
});

document.addEventListener('mousemove',e=>{
  if(document.pointerLockElement===renderer.domElement){
    cameraAngle-=e.movementX*.002;
    cameraPitch=THREE.MathUtils.clamp(
      cameraPitch-e.movementY*.002,-.1,1
    );
  }
});

// Shooting
document.addEventListener('mousedown',()=>{
  if(document.pointerLockElement!==renderer.domElement)return;

  const origin=camera.position.clone();
  const direction=new THREE.Vector3();
  camera.getWorldDirection(direction);

  raycaster.set(origin,direction);
  const targets=npcs.filter(n=>n.alive).map(n=>n.mesh);

  const hits=raycaster.intersectObjects(targets,false);

  if(hits.length){
    const npc=npcs.find(n=>n.mesh===hits[0].object);
    if(npc){
      npc.alive=false;
      npc.mesh.visible=false;
      wanted=Math.min(5,wanted+1);
      updateHUD();
    }
  }
});

// Camera follows player
function updateCamera(){
  const target=player.position.clone();
  target.y+=1.5;

  const distance=vehicle?11:8;

  const offset=new THREE.Vector3(
    Math.sin(cameraAngle)*distance,
    3+cameraPitch*5,
    Math.cos(cameraAngle)*distance
  );

  camera.position.lerp(
    target.clone().add(offset),.12
  );

  camera.lookAt(target);
}

function updateHUD(){
  document.getElementById('health').textContent=health;
  document.getElementById('healthbar').style.width=health+'%';
  document.getElementById('money').textContent=money;
  document.getElementById('wanted').textContent=
    '★'.repeat(wanted)+'☆'.repeat(5-wanted);

  document.getElementById('vehicle').textContent=
    vehicle?'DRIVING':'ON FOOT';
}

// Main game loop
function animate(){
  requestAnimationFrame(animate);

  const dt=Math.min(clock.getDelta(),.04);

  updatePlayer(dt);
  updateCars(dt);
  updateNPCs(dt);
  updateCamera();
  updateHUD();

  renderer.render(scene,camera);
}

window.addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(innerWidth,innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
});

document.getElementById('loading').classList.add('hidden');
animate();
