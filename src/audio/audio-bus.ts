import { type AudioChannel, AudioMixer } from '@/audio/audio-mixer';

/** Anything whose gain can be set — `THREE.Audio` satisfies this via setVolume. */
export interface GainTarget {
  setVolume(volume: number): void;
}

interface BusEntry {
  target: GainTarget;
  channel: AudioChannel;
  baseVolume: number;
}

/**
 * Routes the mixer's effective gain to every registered sound. Decouples volume
 * routing from Three.js, so the bus logic is unit-testable with fake targets.
 */
export class AudioBus {
  private readonly entries = new Map<string, BusEntry>();

  constructor(readonly mixer: AudioMixer = new AudioMixer()) {}

  /** Registers a sound on a channel and immediately applies its gain. */
  register(id: string, target: GainTarget, channel: AudioChannel, baseVolume = 1): GainTarget {
    const entry: BusEntry = { target, channel, baseVolume };
    this.entries.set(id, entry);
    this.apply(entry);
    return target;
  }

  unregister(id: string): boolean {
    return this.entries.delete(id);
  }

  has(id: string): boolean {
    return this.entries.has(id);
  }

  setMasterVolume(volume: number): void {
    this.mixer.setMasterVolume(volume);
    this.applyAll();
  }

  setChannelVolume(channel: AudioChannel, volume: number): void {
    this.mixer.setChannelVolume(channel, volume);
    this.applyAll();
  }

  setMuted(muted: boolean): void {
    this.mixer.setMuted(muted);
    this.applyAll();
  }

  toggleMute(): void {
    this.mixer.toggleMute();
    this.applyAll();
  }

  applyAll(): void {
    for (const entry of this.entries.values()) {
      this.apply(entry);
    }
  }

  private apply(entry: BusEntry): void {
    entry.target.setVolume(this.mixer.effectiveGain(entry.channel) * entry.baseVolume);
  }
}
