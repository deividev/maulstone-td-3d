/**
 * GameState singleton — gold, lives, wave.
 * Pure: no Three.js, no render imports. Fully node-testable.
 */

interface GameStateInit {
  gold: number;
  lives: number;
  wave: number;
}

class GameStateImpl {
  gold = 0;
  lives = 0;
  wave = 0;

  init(values: GameStateInit): void {
    Object.assign(this, values);
  }

  addGold(amount: number): void {
    this.gold += amount;
  }

  /** Returns false (with no mutation) if the amount exceeds current gold. */
  spendGold(amount: number): boolean {
    if (amount > this.gold) return false;
    this.gold -= amount;
    return true;
  }

  /** Reduces lives by amount (default 1), floored at 0. */
  loseLife(amount = 1): void {
    this.lives = Math.max(0, this.lives - amount);
  }

  nextWave(): void {
    this.wave += 1;
  }
}

/** Module-singleton — one instance per ESM module load. */
export const GameState = new GameStateImpl();
