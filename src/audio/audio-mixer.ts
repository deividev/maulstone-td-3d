import { clamp } from '@/core/math';

export type AudioChannel = 'music' | 'sfx';

export interface AudioSettings {
  master: number;
  music: number;
  sfx: number;
  muted: boolean;
}

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  master: 1,
  music: 0.8,
  sfx: 1,
  muted: false,
};

/**
 * Pure volume model for the audio buses. Holds master + per-channel volumes and
 * a mute flag, and computes the effective gain per channel. No Three.js / WebAudio,
 * so it is fully unit-testable and serializable for the Options screen.
 */
export class AudioMixer {
  private master: number;
  private readonly channels: Record<AudioChannel, number>;
  private muted: boolean;

  constructor(settings: AudioSettings = DEFAULT_AUDIO_SETTINGS) {
    this.master = clamp(settings.master, 0, 1);
    this.channels = {
      music: clamp(settings.music, 0, 1),
      sfx: clamp(settings.sfx, 0, 1),
    };
    this.muted = settings.muted;
  }

  setMasterVolume(volume: number): void {
    this.master = clamp(volume, 0, 1);
  }

  getMasterVolume(): number {
    return this.master;
  }

  setChannelVolume(channel: AudioChannel, volume: number): void {
    this.channels[channel] = clamp(volume, 0, 1);
  }

  getChannelVolume(channel: AudioChannel): number {
    return this.channels[channel];
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): void {
    this.muted = !this.muted;
  }

  /** Final gain for a channel, accounting for master volume and mute. */
  effectiveGain(channel: AudioChannel): number {
    return this.muted ? 0 : this.master * this.channels[channel];
  }

  toSettings(): AudioSettings {
    return {
      master: this.master,
      music: this.channels.music,
      sfx: this.channels.sfx,
      muted: this.muted,
    };
  }
}
