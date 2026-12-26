// A curved arrow that floats around a layer and shows which way it will turn.

import * as THREE from '../vendor/three/three.module.js';
import { AXIS_NUMBER } from '../engine/faces.js';

// Close to the stickers, so it is clear which layer it belongs to.
const RADIUS = 1.78;
const LENGTH = 1.15; // How far round it goes, as an angle.

export class TurnArrow {
  /** `parent` is the cube, so the arrow tilts with it. */
  constructor(parent) {
    this.parent = parent;
    this.object = new THREE.Group();
    this.object.visible = false;
    // Corners stick out further than the arrow, so it is drawn on top of them.
    const material = new THREE.MeshBasicMaterial({
      color: '#ffffff', toneMapped: false, depthTest: false, transparent: true,
    });
    const curve = new THREE.Mesh(new THREE.TorusGeometry(RADIUS, 0.05, 10, 40, LENGTH), material);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.42, 24), material);
    tip.position.set(RADIUS * Math.cos(LENGTH), RADIUS * Math.sin(LENGTH), 0);
    tip.rotation.z = LENGTH;
    this.object.add(curve, tip);
    parent.add(this.object);
  }

  show(move, size) {
    // Undo the cube's own scaling, so the arrow is the same for every size.
    this.object.scale.setScalar(size / 3);
    const spin = new THREE.Vector3().setComponent(AXIS_NUMBER[move.axis], move.direction);
    const middle = this.easiestSide(spin);
    const across = new THREE.Vector3().crossVectors(spin, middle);

    // Point the arrow's own middle at the side that is easiest to see.
    const facing = new THREE.Matrix4().makeBasis(middle, across, spin);
    const toMiddle = new THREE.Matrix4().makeRotationZ(-LENGTH / 2);
    this.object.quaternion.setFromRotationMatrix(facing.multiply(toMiddle));

    const layersMiddle = move.layers.reduce((sum, layer) => sum + layer, 0) / move.layers.length / 2;
    this.object.position.set(0, 0, 0).setComponent(AXIS_NUMBER[move.axis], layersMiddle);
    this.object.visible = true;
  }

  hide() {
    this.object.visible = false;
  }

  // Of all the ways out from the middle of the layer, which one points most
  // towards her, and a little upwards?
  easiestSide(spin) {
    const intoCube = this.parent.quaternion.clone().invert();
    const side = new THREE.Vector3(0.15, 0.3, 1).applyQuaternion(intoCube);
    return side.addScaledVector(spin, -side.dot(spin)).normalize();
  }
}
