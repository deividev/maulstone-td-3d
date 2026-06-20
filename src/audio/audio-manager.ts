import * as THREE from 'three';
import { AudioBus } from '@/audio/audio-bus';
import { type AudioChannel, AudioMixer, type AudioSettings } from '@/audio/audio-mixer';

export interface LoadSoundOptions {
  channel: AudioChannel;
  /** Spatial audio attenuated by distance to the listener. */
  positional?: boolean;
  loop?: boolean;
  /** Per-sound base volume (0..1), scaled by the channel/master gain. */
  baseVolume?: number;
}

/**
 * Thin bridge over `THREE.Audio`. Owns the listener (attach it to the camera),
 * loads sounds onto the master/music/SFX buses, and plays/stops them. Volume
 * logic lives in {@link AudioMixer}/{@link AudioBus}; this layer only touches
 * Three.js / WebAudio, so it runs in the browser, not in unit tests.
 */
export class AudioManager {
  readonly listener: THREE.AudioListener;
  private readonly bus: AudioBus;
  private readonly loader = new THREE.AudioLoader();
  private readonly sounds = new Map<string, THREE.Audio | THREE.PositionalAudio>();

  constructor(options: { listener?: THREE.AudioListener; mixer?: AudioMixer } = {}) {
    this.listener = options.listener ?? new THREE.AudioListener();
    this.bus = new AudioBus(options.mixer ?? new AudioMixer());
  }

  async load(
    id: string,
    url: string,
    options: LoadSoundOptions,
  ): Promise<THREE.Audio | THREE.PositionalAudio> {
    const buffer = await this.loader.loadAsync(url);
    const audio = options.positional
      ? new THREE.PositionalAudio(this.listener)
      : new THREE.Audio(this.listener);
    audio.setBuffer(buffer);
    audio.setLoop(options.loop ?? false);
    this.sounds.set(id, audio);
    this.bus.register(id, audio, options.channel, options.baseVolume ?? 1);
    return audio;
  }

  get(id: string): THREE.Audio | THREE.PositionalAudio | undefined {
    return this.sounds.get(id);
  }

  play(id: string): void {
    const audio = this.sounds.get(id);
    if (audio && !audio.isPlaying) {
      audio.play();
    }
  }

  stop(id: string): void {
    const audio = this.sounds.get(id);
    if (audio?.isPlaying) {
      audio.stop();
    }
  }

  setMasterVolume(volume: number): void {
    this.bus.setMasterVolume(volume);
  }

  setChannelVolume(channel: AudioChannel, volume: number): void {
    this.bus.setChannelVolume(channel, volume);
  }

  setMuted(muted: boolean): void {
    this.bus.setMuted(muted);
  }

  applySettings(settings: AudioSettings): void {
    this.bus.setMasterVolume(settings.master);
    this.bus.setChannelVolume('music', settings.music);
    this.bus.setChannelVolume('sfx', settings.sfx);
    this.bus.setMuted(settings.muted);
  }

  getSettings(): AudioSettings {
    return this.bus.mixer.toSettings();
  }
}
