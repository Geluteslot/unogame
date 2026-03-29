/**
 * music.ts — Procedural background music engine
 *
 * Generates music entirely with Web Audio API — no external files.
 * Two tracks: 'menu' (peaceful) and 'game' (upbeat).
 * Handles browser autoplay restrictions gracefully.
 */

// ── Note frequencies ──────────────────────────────────────────────────────────
const C3=130.81,D3=146.83,E3=164.81,F3=174.61,G3=196,A3=220,B3=246.94;
const C4=261.63,D4=293.66,E4=329.63,F4=349.23,G4=392,A4=440,B4=493.88;
const C5=523.25,D5=587.33,E5=659.26,F5=698.46,G5=784,A5=880,B5=987.77;
// 0 = rest

type N = readonly [number, number]; // [freq, duration_in_beats]

// ── MENU TRACK — 76 BPM, C major, I–vi–IV–V × 2 ─────────────────────────────
const MENU_BPM = 76;
const MENU_MELODY: N[] = [
  // Bar 1: C
  [E4,0.5],[G4,0.5],[C5,0.5],[G4,0.5],[E4,0.5],[C4,0.5],[D4,0.5],[E4,0.5],
  // Bar 2: Am
  [A4,0.5],[C5,0.5],[E5,0.5],[C5,0.5],[A4,1],[E4,1],
  // Bar 3: F
  [F4,0.5],[A4,0.5],[C5,0.5],[A4,0.5],[G4,0.5],[F4,0.5],[E4,0.5],[D4,0.5],
  // Bar 4: G
  [G4,0.5],[B4,0.5],[D5,0.5],[B4,0.5],[G4,1],[D4,1],
  // Bar 5: C (upper octave)
  [E5,0.5],[D5,0.5],[C5,0.5],[D5,0.5],[E5,0.5],[C5,0.5],[A4,0.5],[G4,0.5],
  // Bar 6: Am
  [A4,1],[E5,1],[A4,2],
  // Bar 7: F
  [F4,0.5],[A4,0.5],[G4,0.5],[F4,0.5],[E4,0.5],[D4,0.5],[E4,0.5],[F4,0.5],
  // Bar 8: G → C
  [G4,2],[G4,2],
];
const MENU_BASS: N[] = [
  [C3,2],[G3,2], [A3,2],[E3,2],
  [F3,2],[C4,2], [G3,2],[D4,2],
  [C3,2],[G3,2], [A3,2],[E3,2],
  [F3,2],[C4,2], [G3,4],
];

// ── GAME TRACK — 118 BPM, C major, bouncy ────────────────────────────────────
const GAME_BPM = 118;
const GAME_MELODY: N[] = [
  // Bar 1: C
  [C5,0.5],[E5,0.5],[G5,1],[E5,0.5],[C5,0.5],[G4,0.5],[A4,0.5],
  // Bar 2: F
  [F5,0.5],[E5,0.5],[D5,0.5],[C5,0.5],[F5,0.5],[E5,0.5],[D5,1],
  // Bar 3: Am
  [E5,0.5],[C5,0.5],[A4,1],[C5,0.5],[E5,0.5],[A5,0.5],[G5,0.5],
  // Bar 4: G
  [G5,0.5],[D5,0.5],[B4,0.5],[G4,0.5],[A4,0.5],[B4,0.5],[D5,1],
  // Bar 5: C (variation)
  [C5,0.5],[G5,0.5],[E5,0.5],[G5,0.5],[C5,0.5],[E5,0.5],[G5,0.5],[A5,0.5],
  // Bar 6: F
  [A5,0.5],[G5,0.5],[F5,0.5],[E5,0.5],[D5,0.5],[C5,0.5],[D5,0.5],[E5,0.5],
  // Bar 7: Am
  [A4,0.5],[C5,0.5],[E5,0.5],[A5,0.5],[G5,0.5],[E5,0.5],[D5,0.5],[C5,0.5],
  // Bar 8: G → C
  [G4,1],[A4,0.5],[C5,0.5],[G4,2],
];
const GAME_BASS: N[] = [
  [C3,1],[G3,1],[C3,1],[G3,1], [F3,1],[C4,1],[F3,1],[C4,1],
  [A3,1],[E3,1],[A3,1],[E3,1], [G3,1],[D3,1],[G3,1],[G3,1],
  [C3,1],[G3,1],[C3,1],[G3,1], [F3,1],[A3,1],[F3,1],[A3,1],
  [A3,1],[E3,1],[A3,1],[G3,1], [G3,2],[G3,2],
];

// ── Engine ────────────────────────────────────────────────────────────────────
class MusicPlayer {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private gen = 0;          // invalidation token for loop callbacks
  private muted = false;
  private vol = 0.28;
  private trackName: 'menu' | 'game' | null = null;

  // ── Lazy init (called on first user interaction) ──────────────────────────
  private init(): void {
    if (this.ctx) return;
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain();
    this.master.gain.setValueAtTime(this.muted ? 0 : this.vol, this.ctx.currentTime);
    this.master.connect(this.ctx.destination);
    this.reverbNode = this.buildReverb();
  }

  private buildReverb(): ConvolverNode {
    const ctx = this.ctx!;
    const node = ctx.createConvolver();
    const len  = Math.floor(ctx.sampleRate * 1.8);
    const buf  = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4);
      }
    }
    node.buffer = buf;
    return node;
  }

  // ── Schedule one oscillator note ─────────────────────────────────────────
  private note(
    freq: number, startAt: number, dur: number,
    wave: OscillatorType, vel: number, withReverb: boolean
  ): void {
    const ctx = this.ctx!;
    if (!freq || dur <= 0) return;

    const osc  = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, startAt);

    const atk = Math.min(0.04, dur * 0.08);
    const rel = Math.min(0.14, dur * 0.3);
    gain.gain.setValueAtTime(0, startAt);
    gain.gain.linearRampToValueAtTime(vel, startAt + atk);
    gain.gain.setValueAtTime(vel, startAt + dur - rel);
    gain.gain.linearRampToValueAtTime(0, startAt + dur);

    osc.connect(gain);
    gain.connect(this.master!);

    if (withReverb && this.reverbNode) {
      const wg = ctx.createGain();
      wg.gain.setValueAtTime(0.22, startAt);
      gain.connect(wg);
      wg.connect(this.reverbNode);
      this.reverbNode.connect(this.master!);
    }

    osc.start(startAt);
    osc.stop(startAt + dur + 0.08);
  }

  // ── Schedule one layer (melody/bass) and return total duration ─────────
  private schedulePart(
    notes: N[], bpm: number, startAt: number,
    wave: OscillatorType, vel: number, reverb: boolean
  ): number {
    const beat = 60 / bpm;
    let t = startAt;
    for (const [freq, beats] of notes) {
      const dur = beats * beat;
      this.note(freq, t, dur * 0.82, wave, vel, reverb);
      t += dur;
    }
    return t - startAt;
  }

  // ── Recursive loop scheduler ──────────────────────────────────────────────
  private loopAt(
    name: 'menu' | 'game',
    melody: N[], bass: N[], bpm: number,
    gen: number, startAt: number
  ): void {
    if (this.gen !== gen) return; // track changed

    const melDur = this.schedulePart(melody, bpm, startAt, 'sine',     0.21, true);
    this.schedulePart(bass,   bpm, startAt, 'triangle', 0.28, false);

    // Pad harmony — sustain chord tones (softer, no reverb to avoid mud)
    // Strum the root chord every 2 beats
    const chordRoot = melody[0][0];
    for (let b = 0; b < Math.floor(bpm * melDur / 60); b += 2) {
      const beatTime = startAt + (b * 60) / bpm;
      this.note(chordRoot * 0.5, beatTime, (2 * 60) / bpm * 0.9, 'sine', 0.06, false);
    }

    const nextAt = startAt + melDur;
    const delay  = Math.max(50, (nextAt - this.ctx!.currentTime - 0.4) * 1000);
    setTimeout(() => {
      if (this.gen === gen) {
        this.loopAt(name, melody, bass, bpm, gen, nextAt);
      }
    }, delay);
  }

  // ── Public API ────────────────────────────────────────────────────────────

  /** Start (or switch to) a named track. Safe to call before user interaction. */
  play(name: 'menu' | 'game'): void {
    if (this.trackName === name) return;
    this.init();
    const ctx = this.ctx!;
    if (ctx.state === 'suspended') { ctx.resume().catch(() => {}); }

    this.gen++;
    this.trackName = name;

    // Fade in
    const startAt = ctx.currentTime + 0.12;
    this.master!.gain.cancelScheduledValues(ctx.currentTime);
    this.master!.gain.setValueAtTime(0, ctx.currentTime);
    this.master!.gain.linearRampToValueAtTime(
      this.muted ? 0 : this.vol, startAt + 1.2
    );

    const [melody, bass, bpm] = name === 'menu'
      ? [MENU_MELODY, MENU_BASS, MENU_BPM]
      : [GAME_MELODY, GAME_BASS, GAME_BPM];

    this.loopAt(name, melody, bass, bpm, this.gen, startAt);
  }

  /** Stop playback with a short fade-out. */
  stop(): void {
    this.gen++;
    this.trackName = null;
    if (this.master && this.ctx) {
      this.master.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.6);
    }
  }

  /** Toggle mute. Returns new muted state. */
  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.linearRampToValueAtTime(
        this.muted ? 0 : this.vol, this.ctx.currentTime + 0.15
      );
    }
    return this.muted;
  }

  isMuted():  boolean { return this.muted; }
  getTrack(): string | null { return this.trackName; }

  /** Pick the right track based on the current URL path. */
  setTrackForPath(path: string): void {
    this.play(path.includes('/gameplay') ? 'game' : 'menu');
  }
}

export const music = new MusicPlayer();
