// The card where players choose who is playing. Each has a save and a history
// of their own.

import { LONGEST_NAME } from '../storage/players.js';
import { openCard } from './cards.js';
import { make, makeButton } from './make.js';

const find = (id) => document.getElementById(id);

export class PlayerCard {
  /** `onSwitch` gets the id of the player who wants to play now. */
  constructor({ players, onSwitch, onRename }) {
    Object.assign(this, { players, onSwitch });
    find('player-name').maxLength = LONGEST_NAME;
    find('new-player-name').maxLength = LONGEST_NAME;
    find('player-rename').addEventListener('submit', (event) => {
      event.preventDefault();
      players.rename(find('player-name').value);
      onRename();
      this.draw();
    });
    find('player-add').addEventListener('submit', (event) => {
      event.preventDefault();
      const name = find('new-player-name').value;
      if (!name.trim()) { find('new-player-name').focus(); return; }
      onSwitch(players.add(name).id);
    });
  }

  open() {
    this.draw();
    return openCard('player-card');
  }

  draw() {
    const { players } = this;
    find('player-name').value = players.current.name;
    find('new-player-name').value = '';
    find('player-add').hidden = players.isFull;
    find('player-list').replaceChildren(...players.list.map(({ id, name }) => {
      const isNow = id === players.current.id;
      const button = makeButton({ icon: 'player', text: name, onClick: () => { if (!isNow) this.onSwitch(id); } });
      button.setAttribute('aria-pressed', String(isNow));
      return make('li', '', button);
    }));
  }
}
