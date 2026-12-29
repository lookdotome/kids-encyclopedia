// 严格离线 MP3 朗读控制器：支持整篇连播、分段点读、暂停与续播（绝不使用 speechSynthesis）
export interface AudioTrack {
  id: string;
  label: string;
  src: string;
}

class OfflineAudioController {
  private audio: HTMLAudioElement | null = null;
  private queue: AudioTrack[] = [];
  private index = -1;
  private paused = false;
  private onChange: ((state: { activeId: string | null; paused: boolean; missingId: string | null }) => void) | null = null;

  subscribe(cb: (state: { activeId: string | null; paused: boolean; missingId: string | null }) => void) {
    this.onChange = cb;
  }

  private emit(missingId: string | null = null) {
    const activeId = this.index >= 0 && this.index < this.queue.length ? this.queue[this.index].id : null;
    this.onChange?.({ activeId, paused: this.paused, missingId });
  }

  stop() {
    if (this.audio) {
      this.audio.pause();
      this.audio.src = '';
      this.audio = null;
    }
    this.queue = [];
    this.index = -1;
    this.paused = false;
    this.emit(null);
  }

  togglePause() {
    if (!this.audio) return;
    if (this.paused) {
      this.paused = false;
      this.audio.play().catch(() => this.stop());
    } else {
      this.paused = true;
      this.audio.pause();
    }
    this.emit(null);
  }

  playSingle(track: AudioTrack) {
    this.playQueue([track], 0);
  }

  playQueue(tracks: AudioTrack[], startIndex = 0) {
    this.stop();
    if (!tracks.length) return;
    this.queue = tracks;
    this.index = startIndex;
    this.paused = false;
    this.playCurrent();
  }

  private playCurrent() {
    if (this.index < 0 || this.index >= this.queue.length) {
      this.stop();
      return;
    }
    const track = this.queue[this.index];
    const el = new Audio(track.src);
    this.audio = el;
    this.emit(null);

    el.onended = () => {
      if (this.audio !== el) return;
      this.index += 1;
      if (this.index < this.queue.length) {
        this.playCurrent();
      } else {
        this.stop();
      }
    };

    el.onerror = () => {
      if (this.audio !== el) return;
      const missing = track.id;
      this.audio = null;
      this.queue = [];
      this.index = -1;
      this.paused = false;
      this.emit(missing);
    };

    el.play().catch(() => {
      if (this.audio !== el) return;
      const missing = track.id;
      this.audio = null;
      this.queue = [];
      this.index = -1;
      this.paused = false;
      this.emit(missing);
    });
  }
}

export const audioPlayer = new OfflineAudioController();
export function stopAudio() {
  audioPlayer.stop();
}
