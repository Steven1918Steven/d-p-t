import * as THREE from "https://unpkg.com/three@0.161.0/build/three.module.js";

const canvas = document.querySelector("#game");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x0b1020);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x0b1020, 60, 800);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 2000);

const ambient = new THREE.AmbientLight(0x9cc4ff, 0.6);
scene.add(ambient);

const sun = new THREE.DirectionalLight(0xffffff, 1.1);
sun.position.set(80, 120, -20);
scene.add(sun);

const groundGeometry = new THREE.PlaneGeometry(4000, 4000, 64, 64);
const groundMaterial = new THREE.MeshLambertMaterial({ color: 0x12331f });
const ground = new THREE.Mesh(groundGeometry, groundMaterial);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -20;
scene.add(ground);

const hills = new THREE.Group();
for (let i = 0; i < 80; i += 1) {
  const height = 20 + Math.random() * 80;
  const geometry = new THREE.ConeGeometry(40 + Math.random() * 60, height, 6);
  const material = new THREE.MeshLambertMaterial({ color: 0x2a5b33 });
  const hill = new THREE.Mesh(geometry, material);
  hill.position.set((Math.random() - 0.5) * 1600, -20 + height / 2, (Math.random() - 0.5) * 1600);
  hill.rotation.y = Math.random() * Math.PI;
  hills.add(hill);
}
scene.add(hills);

const plane = new THREE.Group();
const fuselage = new THREE.Mesh(
  new THREE.CylinderGeometry(0.8, 1.4, 8, 12),
  new THREE.MeshStandardMaterial({ color: 0x9aa3af, metalness: 0.4, roughness: 0.2 })
);
fuselage.rotation.z = Math.PI / 2;
plane.add(fuselage);

const cockpit = new THREE.Mesh(
  new THREE.SphereGeometry(1, 16, 12, 0, Math.PI),
  new THREE.MeshStandardMaterial({ color: 0x1b2735, metalness: 0.8, roughness: 0.2 })
);
cockpit.scale.set(0.8, 0.6, 0.6);
cockpit.position.set(1.5, 0.8, 0);
plane.add(cockpit);

const wing = new THREE.Mesh(
  new THREE.BoxGeometry(0.4, 0.1, 6),
  new THREE.MeshStandardMaterial({ color: 0x7b8794, metalness: 0.3, roughness: 0.4 })
);
wing.position.set(0, 0, 0);
plane.add(wing);

const tail = new THREE.Mesh(
  new THREE.BoxGeometry(0.2, 1.6, 1.6),
  new THREE.MeshStandardMaterial({ color: 0x7b8794, metalness: 0.3, roughness: 0.4 })
);
tail.position.set(-3, 0.8, 0);
plane.add(tail);

plane.position.set(0, 30, 80);
scene.add(plane);

const missiles = [];
let missileCount = 5;

const speedLabel = document.querySelector("#speed");
const missilesLabel = document.querySelector("#missiles");

const state = {
  throttle: 0.4,
  speed: 0,
  pitch: 0,
  roll: 0,
  yaw: 0,
};

const keys = new Set();
window.addEventListener("keydown", (event) => {
  keys.add(event.key.toLowerCase());
  if (event.code === "Space") {
    fireMissile();
  }
});
window.addEventListener("keyup", (event) => {
  keys.delete(event.key.toLowerCase());
});

function fireMissile() {
  if (missileCount <= 0) {
    return;
  }
  missileCount -= 1;
  missilesLabel.textContent = `Missiles : ${missileCount}`;

  const missile = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.15, 3, 10),
    new THREE.MeshStandardMaterial({ color: 0xff5c5c, emissive: 0x5c0d0d })
  );
  missile.rotation.z = Math.PI / 2;
  missile.position.copy(plane.position);
  missile.quaternion.copy(plane.quaternion);

  const forward = new THREE.Vector3(1, 0, 0).applyQuaternion(plane.quaternion);
  missiles.push({ mesh: missile, velocity: forward.multiplyScalar(120) });
  scene.add(missile);
}

function updateControls(delta) {
  const pitchSpeed = 1.2;
  const rollSpeed = 1.8;
  const yawSpeed = 0.9;

  if (keys.has("arrowup")) {
    state.pitch = THREE.MathUtils.lerp(state.pitch, pitchSpeed, 0.1);
  } else if (keys.has("arrowdown")) {
    state.pitch = THREE.MathUtils.lerp(state.pitch, -pitchSpeed, 0.1);
  } else {
    state.pitch = THREE.MathUtils.lerp(state.pitch, 0, 0.08);
  }

  if (keys.has("q")) {
    state.roll = THREE.MathUtils.lerp(state.roll, rollSpeed, 0.1);
  } else if (keys.has("d")) {
    state.roll = THREE.MathUtils.lerp(state.roll, -rollSpeed, 0.1);
  } else {
    state.roll = THREE.MathUtils.lerp(state.roll, 0, 0.08);
  }

  if (keys.has("arrowleft")) {
    state.yaw = THREE.MathUtils.lerp(state.yaw, yawSpeed, 0.1);
  } else if (keys.has("arrowright")) {
    state.yaw = THREE.MathUtils.lerp(state.yaw, -yawSpeed, 0.1);
  } else {
    state.yaw = THREE.MathUtils.lerp(state.yaw, 0, 0.08);
  }

  if (keys.has("z")) {
    state.throttle = Math.min(1, state.throttle + delta * 0.4);
  }
  if (keys.has("s")) {
    state.throttle = Math.max(0.1, state.throttle - delta * 0.4);
  }

  state.speed = THREE.MathUtils.lerp(state.speed, 40 + state.throttle * 140, 0.05);
}

function updatePlane(delta) {
  plane.rotateZ(state.roll * delta);
  plane.rotateY(state.yaw * delta);
  plane.rotateX(state.pitch * delta);

  const forward = new THREE.Vector3(1, 0, 0).applyQuaternion(plane.quaternion);
  plane.position.add(forward.multiplyScalar(state.speed * delta));

  plane.position.y = Math.max(10, plane.position.y);
}

function updateCamera() {
  const offset = new THREE.Vector3(-20, 10, 0).applyQuaternion(plane.quaternion);
  const cameraPosition = plane.position.clone().add(offset);
  camera.position.lerp(cameraPosition, 0.08);
  camera.lookAt(plane.position.clone().add(new THREE.Vector3(20, 4, 0).applyQuaternion(plane.quaternion)));
}

function updateMissiles(delta) {
  for (let i = missiles.length - 1; i >= 0; i -= 1) {
    const missile = missiles[i];
    missile.mesh.position.add(missile.velocity.clone().multiplyScalar(delta));
    if (missile.mesh.position.distanceTo(plane.position) > 900) {
      scene.remove(missile.mesh);
      missiles.splice(i, 1);
    }
  }
}

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);

let lastTime = performance.now();
function animate(time) {
  const delta = Math.min(0.05, (time - lastTime) / 1000);
  lastTime = time;

  updateControls(delta);
  updatePlane(delta);
  updateCamera();
  updateMissiles(delta);

  speedLabel.textContent = `Vitesse : ${Math.round(state.speed)} km/h`;

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

resize();
requestAnimationFrame(animate);
