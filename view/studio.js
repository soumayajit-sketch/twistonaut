// Warm photo-studio lighting: one main lamp for shadows, and big soft lamps
// that only appear as reflections in the glossy stickers.

import * as THREE from '../vendor/three/three.module.js';

export function addStudio(stage) {
  const { scene, renderer } = stage;
  const lamp = new THREE.DirectionalLight('#fff0dc', 2.3);
  lamp.position.set(-3.5, 7, 7);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.radius = 5;
  lamp.shadow.bias = -0.0006;
  lamp.shadow.normalBias = 0.02;
  Object.assign(lamp.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 22 });
  scene.add(lamp);
  const sideLamp = new THREE.DirectionalLight('#ffe3cf', 1.5); // Keeps the right side bright.
  sideLamp.position.set(8, 1.5, 4);
  scene.add(sideLamp);
  scene.add(new THREE.HemisphereLight('#e8ecff', '#8d6f86', 1.0));

  scene.environment = photographRoom(renderer);
  scene.environmentIntensity = 0.75;
}

// We build a small room of lamps, take one photo of it, then throw the room away.
function photographRoom(renderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color('#2a2438');
  const lamps = [
    { place: [-5, 6, 4], size: [6, 4], colour: '#fff1dd', power: 9 },
    { place: [7, 1, 3], size: [2, 7], colour: '#ffd9b8', power: 4 },
    { place: [-7, -1, 1], size: [2, 6], colour: '#bcd0ff', power: 3 },
    { place: [0, 1, 9], size: [9, 5], colour: '#fff7ee', power: 0.7 },
  ];
  for (const { place, size, colour, power } of lamps) {
    const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    material.color.set(colour).multiplyScalar(power);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(...size), material);
    panel.position.set(...place);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  }
  const camera = new THREE.PMREMGenerator(renderer);
  const photo = camera.fromScene(room, 0.03).texture;
  camera.dispose();
  room.traverse((thing) => { thing.geometry?.dispose(); thing.material?.dispose(); });
  return photo;
}
