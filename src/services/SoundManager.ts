// Заготовка звукового движка для будущего подключения эмбиента и SFX (.mp3 / .ogg)
export type SoundEffect = 'pickaxe' | 'anvil' | 'coins' | 'levelup' | 'victory' | 'defeat' | 'portal';
export type AmbienceTrack = 'city' | 'forest' | 'mines' | 'dungeon';

class SoundManagerClass {
  private muted: boolean = false;
  private currentAmbience: AmbienceTrack | null = null;

  constructor() {
    const savedMute = localStorage.getItem('rpg_sound_muted');
    if (savedMute === 'true') this.muted = true;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    localStorage.setItem('rpg_sound_muted', String(this.muted));
    if (this.muted) {
      this.stopAmbience();
    } else if (this.currentAmbience) {
      this.playAmbience(this.currentAmbience);
    }
    return this.muted;
  }

  public playSfx(effect: SoundEffect): void {
    if (this.muted) return;
    // TODO: Подключить реальные аудиофайлы из /public/assets/sounds/${effect}.mp3
    // const audio = new Audio(`/assets/sounds/${effect}.mp3`);
    // audio.volume = 0.5;
    // audio.play().catch(() => {});
  }

  public playAmbience(track: AmbienceTrack): void {
    this.currentAmbience = track;
    if (this.muted) return;
    // TODO: Подключить фоновый эмбиент из /public/assets/sounds/ambience_${track}.mp3
  }

  public stopAmbience(): void {
    // TODO: Остановить текущий Audio-поток эмбиента
  }
}

export const SoundManager = new SoundManagerClass();
