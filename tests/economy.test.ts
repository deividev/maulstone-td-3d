import { describe, beforeEach, expect, it } from 'vitest';
import { EconomySystem } from '@/systems/EconomySystem';
import { GameState } from '@/systems/GameState';
import type { EconomyConfig } from '@/data/types';

/** Matches balance.json economy block exactly — no fetch, deterministic. */
const ECONOMY_CFG: EconomyConfig = {
  startingGold: 200,
  waveBonusBase: 25,
  waveBonusPerWave: 5,
  interestRate: 0.03,
  interestCap: 50,
  sellRefundRate: 0.7,
};

describe('EconomySystem', () => {
  let economy: EconomySystem;

  beforeEach(() => {
    economy = new EconomySystem(ECONOMY_CFG);
  });

  describe('waveCompletionBonus', () => {
    it('returns 25 for wave 0', () => {
      expect(economy.waveCompletionBonus(0)).toBe(25);
    });

    it('returns 30 for wave 1', () => {
      expect(economy.waveCompletionBonus(1)).toBe(30);
    });

    it('returns 40 for wave 3 (spec scenario)', () => {
      expect(economy.waveCompletionBonus(3)).toBe(40);
    });

    it('returns 75 for wave 10', () => {
      expect(economy.waveCompletionBonus(10)).toBe(75);
    });
  });

  describe('interest', () => {
    it('returns 0 for gold 0', () => {
      expect(economy.interest(0)).toBe(0);
    });

    it('returns 3 for gold 100 (spec scenario: below cap)', () => {
      expect(economy.interest(100)).toBe(3);
    });

    it('returns 6 for gold 200', () => {
      expect(economy.interest(200)).toBe(6);
    });

    it('returns 50 for gold 2000 (spec scenario: at cap)', () => {
      expect(economy.interest(2000)).toBe(50);
    });
  });

  describe('sellRefund', () => {
    it('returns 0 for invested 0', () => {
      expect(economy.sellRefund(0)).toBe(0);
    });

    it('returns 70 for invested 100', () => {
      expect(economy.sellRefund(100)).toBe(70);
    });

    it('returns 105 for invested 150 (spec scenario)', () => {
      expect(economy.sellRefund(150)).toBe(105);
    });

    it('returns 23 for invested 33', () => {
      expect(economy.sellRefund(33)).toBe(23);
    });
  });
});

describe('GameState', () => {
  beforeEach(() => {
    GameState.init({ gold: 200, lives: 20, wave: 0 });
  });

  it('initialises gold, lives, and wave from init values', () => {
    expect(GameState.gold).toBe(200);
    expect(GameState.lives).toBe(20);
    expect(GameState.wave).toBe(0);
  });

  it('spendGold returns false and does not mutate when amount exceeds gold', () => {
    const result = GameState.spendGold(300);
    expect(result).toBe(false);
    expect(GameState.gold).toBe(200);
  });

  it('spendGold returns true and deducts gold when sufficient', () => {
    const result = GameState.spendGold(50);
    expect(result).toBe(true);
    expect(GameState.gold).toBe(150);
  });

  it('loseLife floors at 0 when amount exceeds lives', () => {
    GameState.loseLife(100);
    expect(GameState.lives).toBe(0);
  });

  it('loseLife reduces lives by 1 by default', () => {
    GameState.loseLife();
    expect(GameState.lives).toBe(19);
  });
});
