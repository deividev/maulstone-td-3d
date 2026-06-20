import { describe, expect, it } from 'vitest';
import { AudioMixer, DEFAULT_AUDIO_SETTINGS } from '@/audio/audio-mixer';

describe('AudioMixer', () => {
  it('starts from the default settings', () => {
    const mixer = new AudioMixer();
    expect(mixer.toSettings()).toEqual(DEFAULT_AUDIO_SETTINGS);
  });

  it('clamps volumes to [0,1]', () => {
    const mixer = new AudioMixer();
    mixer.setMasterVolume(2);
    expect(mixer.getMasterVolume()).toBe(1);
    mixer.setChannelVolume('music', -0.5);
    expect(mixer.getChannelVolume('music')).toBe(0);
  });

  it('computes effective gain as master * channel', () => {
    const mixer = new AudioMixer({ master: 0.5, music: 0.4, sfx: 0.8, muted: false });
    expect(mixer.effectiveGain('music')).toBeCloseTo(0.2, 6);
    expect(mixer.effectiveGain('sfx')).toBeCloseTo(0.4, 6);
  });

  it('returns zero gain when muted', () => {
    const mixer = new AudioMixer({ master: 1, music: 1, sfx: 1, muted: false });
    mixer.setMuted(true);
    expect(mixer.effectiveGain('music')).toBe(0);
    expect(mixer.isMuted()).toBe(true);
  });

  it('toggles mute', () => {
    const mixer = new AudioMixer();
    expect(mixer.isMuted()).toBe(false);
    mixer.toggleMute();
    expect(mixer.isMuted()).toBe(true);
  });

  it('round-trips through settings', () => {
    const settings = { master: 0.3, music: 0.6, sfx: 0.9, muted: true };
    const mixer = new AudioMixer(settings);
    expect(mixer.toSettings()).toEqual(settings);
  });
});
