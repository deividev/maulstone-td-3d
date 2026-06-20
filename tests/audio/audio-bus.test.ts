import { describe, expect, it } from 'vitest';
import { AudioBus, type GainTarget } from '@/audio/audio-bus';
import { AudioMixer } from '@/audio/audio-mixer';

function fakeTarget(): GainTarget & { volume: number } {
  return {
    volume: -1,
    setVolume(v: number) {
      this.volume = v;
    },
  };
}

describe('AudioBus', () => {
  it('applies the effective gain on register', () => {
    const bus = new AudioBus(new AudioMixer({ master: 0.5, music: 0.4, sfx: 1, muted: false }));
    const target = fakeTarget();
    bus.register('bgm', target, 'music');
    expect(target.volume).toBeCloseTo(0.2, 6);
  });

  it('scales by the per-sound base volume', () => {
    const bus = new AudioBus(new AudioMixer({ master: 1, music: 1, sfx: 1, muted: false }));
    const target = fakeTarget();
    bus.register('bgm', target, 'music', 0.5);
    expect(target.volume).toBeCloseTo(0.5, 6);
  });

  it('reapplies gain to all targets when master volume changes', () => {
    const bus = new AudioBus(new AudioMixer({ master: 1, music: 1, sfx: 1, muted: false }));
    const a = fakeTarget();
    const b = fakeTarget();
    bus.register('a', a, 'music');
    bus.register('b', b, 'sfx');
    bus.setMasterVolume(0.5);
    expect(a.volume).toBeCloseTo(0.5, 6);
    expect(b.volume).toBeCloseTo(0.5, 6);
  });

  it('only changes the affected channel when a channel volume changes', () => {
    const bus = new AudioBus(new AudioMixer({ master: 1, music: 1, sfx: 1, muted: false }));
    const music = fakeTarget();
    const sfx = fakeTarget();
    bus.register('m', music, 'music');
    bus.register('s', sfx, 'sfx');
    bus.setChannelVolume('music', 0.25);
    expect(music.volume).toBeCloseTo(0.25, 6);
    expect(sfx.volume).toBeCloseTo(1, 6);
  });

  it('zeroes all targets when muted', () => {
    const bus = new AudioBus(new AudioMixer());
    const target = fakeTarget();
    bus.register('a', target, 'music');
    bus.setMuted(true);
    expect(target.volume).toBe(0);
  });

  it('stops tracking an unregistered target', () => {
    const bus = new AudioBus(new AudioMixer({ master: 1, music: 1, sfx: 1, muted: false }));
    const target = fakeTarget();
    bus.register('a', target, 'music');
    bus.unregister('a');
    target.setVolume(0.7);
    bus.setMasterVolume(0.1);
    expect(target.volume).toBe(0.7); // untouched after unregister
  });
});
