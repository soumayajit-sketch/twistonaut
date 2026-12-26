// Looks after who is playing and after the backup files, so no progress is
// ever lost or mixed up.

import { daysBetween } from '../coach/report.js';
import { Daily } from '../lessons/daily.js';
import { Prizes } from '../prizes/prizes.js';
import { HistoryStore } from '../storage/history-store.js';
import { Notebook } from '../storage/notebook.js';
import { SaveStore, findBrowserStorage } from '../storage/save-store.js';

const REMIND_AFTER = { games: 10, days: 14 }; // Only when both are reached.

export class Keeper {
  constructor(game) {
    this.game = game;
  }

  /** Each player has a save of their own, so the game starts again with the other one. */
  switchPlayer(id) {
    this.game.autosave();
    this.game.players.choose(id);
    window.location.reload();
  }

  /** The saved games arrive a moment after the game has started. */
  historyIsHere() {
    if (this.game.screen === 'report') this.game.showScreen('report');
    this.game.news.check(); // Prizes for what she did before there were any.
    if (this.game.screen === 'home') this.game.news.leave();
    this.remindParent();
  }

  /** Now and then, a quiet word for the parent on the Home screen. */
  remindParent() {
    const { backedUp, history: { games } } = this.game;
    const fresh = games.length - (backedUp?.games ?? 0);
    const since = backedUp?.at ?? games[0]?.finishedAt;
    const canSaveFiles = window.self === window.top;
    if (!canSaveFiles || fresh < REMIND_AFTER.games || daysBetween(since, Date.now()) < REMIND_AFTER.days) return;
    this.game.notice(`For a parent: ${fresh} games are not in a backup yet. You can save one in Settings.`);
  }

  backupWasSaved({ games }) {
    this.game.backedUp = { at: Date.now(), games: games.length };
    this.showLastBackup();
    this.game.autosave();
  }

  showLastBackup() {
    this.game.settingsScreen.showLastBackup(this.game.backedUp, this.game.history.games.length);
  }

  /** A backup goes to the player it came from. If they are new here, they join the list. */
  async restore({ player, save, games }) {
    const target = this.findPlayerFor(player);
    const isHere = target === this.game.players.current;
    const store = isHere ? this.game.store : new SaveStore(findBrowserStorage(), target.savedAs);
    // What she wrote and won is added to what is here, so none of it gets lost.
    const { notebook, prizes, daily } = isHere ? this.game : store.load();
    notebook.merge(new Notebook(save.notebook));
    prizes.merge(new Prizes(save.prizes));
    daily.merge(new Daily(save.daily));
    const { days } = daily.toSaveData();
    if (!store.replaceWith({ ...save, notebook: notebook.toSaveData(), prizes: prizes.toSaveData(), daily: { ...save.daily, days } })) {
      this.game.settingsScreen.say('This browser would not save the backup.');
      return;
    }
    const history = new HistoryStore(target.id);
    await history.load();
    await history.add(...games);
    this.game.players.choose(target.id);
    window.location.reload();
  }

  findPlayerFor(player) {
    const { players, history, progress } = this.game;
    const known = players.list.find(({ id }) => id === player?.id);
    if (known || !player) return known ?? players.current;
    const hasPlayed = history.games.length > 0 || Object.keys(progress.levels).length > 0;
    if (hasPlayed) return players.add(player.name, player.id);
    players.become(player); // Nobody has played here yet, for example on a new computer.
    return players.current;
  }
}
