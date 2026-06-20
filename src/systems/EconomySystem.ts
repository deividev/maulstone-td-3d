/**
 * EconomySystem — pure economy math reading the economy config block.
 * No hardcoded constants. No Three.js. Runs under environment: 'node'.
 */

import type { EconomyConfig } from '@/data/types';

export class EconomySystem {
  constructor(private readonly cfg: EconomyConfig) {}

  /**
   * Wave completion bonus: base + perWave * wave
   * e.g. wave 0 → 25, wave 3 → 40, wave 10 → 75
   */
  waveCompletionBonus(wave: number): number {
    return this.cfg.waveBonusBase + this.cfg.waveBonusPerWave * wave;
  }

  /**
   * Per-wave interest: min(floor(gold * rate), cap)
   * e.g. gold 100 → 3, gold 2000 → 50 (capped)
   */
  interest(gold: number): number {
    return Math.min(Math.floor(gold * this.cfg.interestRate), this.cfg.interestCap);
  }

  /**
   * Sell refund: floor(invested * rate)
   * e.g. invested 150 → 105
   */
  sellRefund(invested: number): number {
    return Math.floor(invested * this.cfg.sellRefundRate);
  }
}
