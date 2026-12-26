// Everything you can see behind the buttons: the cube, the lights and space.

import { ViewSpin } from '../controls/view-spin.js';
import { Animator } from './animator.js';
import { Confetti } from './confetti.js';
import { CubeView } from './cube-view.js';
import { CubeMaterials } from './materials.js';
import { Space } from './space.js';
import { Stage } from './stage.js';
import { addStudio } from './studio.js';
import { TurnArrow } from './turn-arrow.js';

const CELEBRATION_TIME = 1900;

export class Picture {
  constructor(canvas, theme, signs) {
    this.stage = new Stage(canvas);
    addStudio(this.stage);
    this.space = new Space(this.stage.scene);
    this.confetti = new Confetti(this.stage.scene);
    this.materials = new CubeMaterials(theme, signs);
    this.cubeView = new CubeView(this.materials);
    this.stage.scene.add(this.cubeView.object);
    this.arrow = new TurnArrow(this.cubeView.object);
    this.animator = new Animator();
    this.spin = new ViewSpin(this.cubeView.object, this.animator);
    this.cubeView.names = () => this.spin.names;
    this.pointedAt = null;
    this.tip = { glow: [], arrow: null };
    this.onArrow = () => {}; // Hears which turn Zib's arrow shows, or null.
    this.stage.onQuality = (quality) => {
      this.materials.setClearCoat(quality.clearCoat);
      this.space.setAmount(quality.stars);
    };
    this.stage.eachFrame = [this.animator, this.spin, this.space, this.cubeView, this.confetti]
      .map((part) => (passed) => part.update(passed));
  }

  useTheme(theme, signs) {
    this.cubeView.useTheme(theme, signs);
  }

  setLessMovement(isOn) {
    this.lessMovement = isOn;
    this.space.isStill = isOn;
    this.spin.hasMomentum = !isOn;
    this.cubeView.isStill = isOn;
  }

  /** Point out the layers a move would turn, while she points at its button. Pass null to stop. */
  pointOut(move) {
    this.pointedAt = move;
    this.showPointers();
  }

  /** What Zib is showing: pieces that glow and a move for the arrow. It stays until it is changed. */
  showTip({ glow = [], arrow = null } = {}) {
    this.tip = { glow, arrow };
    this.showPointers();
    this.onArrow(arrow);
  }

  // Her own pointing comes first, and Zib's tip returns when she stops.
  showPointers() {
    const { pointedAt, tip } = this;
    const move = pointedAt ?? tip.arrow;
    if (!pointedAt && tip.glow.length > 0) this.cubeView.shine(tip.glow);
    else this.cubeView.pointOut(move);
    if (move) this.arrow.show(move, this.cubeView.size);
    else this.arrow.hide();
  }

  /** The cube glows and spins and confetti falls. With less movement it only glows. */
  celebrate() {
    this.pointOut(null);
    this.showTip();
    if (!this.lessMovement) {
      this.confetti.start();
      this.spin.twirl(CELEBRATION_TIME);
    }
    return this.animator.play(CELEBRATION_TIME, (t) => this.materials.setGlow(Math.sin(Math.PI * t)));
  }
}
