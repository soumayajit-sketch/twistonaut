// The Settings screen. Every change works straight away.

import { backupFromText, downloadBackup } from '../storage/backup-file.js';
import { ask } from './cards.js';
import { fillButton } from './icons.js';
import { makeButton } from './make.js';

const SLIDERS = ['speed', 'soundVolume', 'musicVolume'];
const CHOICES = {
  signs: [['none', 'None'], ['shapes', 'Shapes'], ['letters', 'Letters']],
  textSize: [[1, 'Normal'], [2, 'Large'], [3, 'Extra large']],
};
const TICKS = ['musicOn', 'showTimer', 'timeSounds', 'lessMovement', 'lowGraphics'];
const find = (id) => document.getElementById(id);

export class SettingsScreen {
  /** `getBackup` gives { player, save, games }, and `onSaved` hears when a file was made. */
  constructor({ settings, onChange, onBack, onColours, getBackup, onSaved, onRestore }) {
    Object.assign(this, { onChange, getBackup, onSaved, onRestore });
    fillButton(find('settings-back'), 'back', 'Back');
    find('settings-back').addEventListener('click', onBack);
    fillButton(find('settings-colours'), 'palette', 'Change the colours');
    find('settings-colours').addEventListener('click', onColours);
    for (const [name, choices] of Object.entries(CHOICES)) this.addChoices(name, choices, settings[name]);
    for (const name of SLIDERS) {
      const slider = find(name);
      slider.value = settings[name];
      slider.addEventListener('input', () => onChange(name, Number(slider.value)));
    }
    for (const name of TICKS) {
      const tick = find(name);
      tick.checked = settings[name];
      tick.addEventListener('change', () => onChange(name, tick.checked));
    }
    this.setUpBackups();
  }

  /** A row of buttons where exactly one is chosen. */
  addChoices(name, choices, chosen) {
    const box = find(name);
    const mark = (value) => box.childNodes.forEach((button, i) => button.setAttribute('aria-pressed', String(choices[i][0] === value)));
    box.replaceChildren(...choices.map(([value, text]) => makeButton({ text, onClick: () => { mark(value); this.onChange(name, value); } })));
    mark(chosen);
  }

  /** Change a tick from another place, such as the rules card of a test. */
  tick(name, isOn) {
    find(name).checked = isOn;
    this.onChange(name, isOn);
  }

  setUpBackups() {
    fillButton(find('backup-save'), 'save', 'Save a backup file');
    fillButton(find('backup-open'), 'open', 'Open a backup file');
    // Inside another web page, browsers block saving files.
    const canSaveFiles = window.self === window.top;
    find('backup-save').hidden = !canSaveFiles;
    find('backup-note').hidden = canSaveFiles;
    find('backup-save').addEventListener('click', () => {
      const backup = this.getBackup();
      downloadBackup(backup);
      this.onSaved(backup);
      this.say('The backup is in your Downloads folder.');
    });
    find('backup-open').addEventListener('click', () => find('backup-file').click());
    find('backup-file').addEventListener('change', (event) => {
      const [file] = event.target.files;
      event.target.value = ''; // So the same file can be chosen again.
      if (file) this.openBackup(file);
    });
  }

  async openBackup(file) {
    try {
      const backup = backupFromText(await file.text());
      const name = backup.player?.name;
      const isSure = await ask({
        title: 'Use this backup?',
        text: name
          ? `The cubes, stars and settings of ${name} will be the ones in the file. Games and sentences are added, and none is lost.`
          : 'The cubes, stars and settings of this player will be replaced by the ones in the file.',
        yes: 'Use the backup',
        no: 'Keep what I have',
      });
      if (isSure) await this.onRestore(backup);
    } catch (problem) {
      this.say(problem.message);
    }
  }

  /** Tell the parent how old the last backup is. */
  showLastBackup(backedUp, games) {
    const fresh = games - (backedUp?.games ?? 0);
    find('backup-last').textContent = backedUp
      ? `Last backup: ${new Date(backedUp.at).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' })}. Games since then: ${Math.max(0, fresh)}.`
      : games > 0 ? 'There is no backup yet.' : '';
  }

  say(text) {
    find('backup-message').textContent = text;
  }
}
