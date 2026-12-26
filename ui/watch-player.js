// Shows moves on a copy of the cube, in Zib's bar. Her own cube is put away
// safely and comes back exactly as it was.

import { moveToText } from '../engine/notation.js';
import { toSeenMove } from '../controls/view-names.js';
import { Playback } from './playback.js';

export class WatchPlayer {
  /**
   * `session` is her own cube. `items` is a list of { move, title, text }. `ways` are extra buttons for
   * choosing another solution. `onClose` runs after her own cube is back.
   *
   * `cube` is for looking back: a cube from earlier, as she saw it then. It is
   * shown from the front, and afterwards she sees her cube from her own side again.
   */
  constructor({ table, session, cube = null, items, intro, outro, closeText, ways = [], onClose }) {
    Object.assign(this, { table, items, intro, outro, closeText, ways, onClose, mine: session, earlierCube: cube });
    this.isShow = true; // Her turns are switched off while she watches.
    this.playback = new Playback({
      table, cube: cube ?? session.cube.clone(), moves: items.map(({ move }) => move), onChange: () => this.show(),
    });
  }

  begin() {
    if (this.earlierCube) {
      this.returnView = this.table.picture.spin.rememberView();
      this.table.picture.spin.goHome();
    }
    this.playback.jumpTo(0);
    this.table.picture.showTip();
    this.useSpeed(this.playback.speed);
    this.show();
  }

  useSpeed(number) {
    this.playback.useSpeed(number);
  }

  togglePlay() {
    this.playback.togglePlay();
  }

  looked() {
    const { index } = this.playback;
    const name = index > 0 ? this.nameOf(this.items[index - 1].move) : '';
    if (name !== this.shownName) this.show(); // The letters follow what she sees.
  }

  pause() {
    this.playback.pause();
  }

  turned(change) {
    this.playback.turned(change);
  }

  show() {
    if (this.isClosed) return;
    const { items, playback } = this;
    const { index, isPlaying, isAtEnd } = playback;
    const item = items[index - 1];
    const isOver = isAtEnd && !playback.isMoving;
    this.shownName = item ? this.nameOf(item.move) : '';
    const step = (change) => () => { this.pause(); change(); };
    this.table.bar.show({
      title: item ? `${item.title} (${index} of ${items.length})` : `${items.length} turns to watch`,
      move: item && !isOver ? this.shownName : '',
      text: this.table.words(!item ? this.intro : isOver ? this.outro : item.text),
      ways: this.ways,
      buttons: [
        { icon: 'backward', text: 'Back', isOff: index === 0, onClick: step(() => playback.back()) },
        { icon: isPlaying ? 'pause' : 'play', text: isPlaying ? 'Pause' : 'Play', isMain: true, onClick: () => this.togglePlay() },
        { icon: 'forward', text: 'Step', isOff: isAtEnd, onClick: step(() => playback.forward()) },
        { icon: 'right', text: this.closeText, onClick: () => this.leave() },
      ],
      speed: playback.speed,
      onSpeed: (number) => this.useSpeed(number),
    });
  }

  nameOf(move) {
    return moveToText(toSeenMove(move, this.table.names()), this.mine.cube.size);
  }

  leave() {
    this.close();
    this.onClose();
  }

  /** Put her own cube back. */
  close() {
    if (this.isClosed) return;
    this.isClosed = true;
    this.returnView?.();
    this.playback.close(this.mine);
  }
}
