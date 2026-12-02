// Every sound is synthesised with WebAudio: no audio files, nothing to load.
// The context is created on the first user gesture (browsers block audio before
// one); in screenshot mode it is never created at all.

const NOTES = [110, 130.81, 146.83, 164.81, 196, 220, 246.94];

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let musicTimer = null;
  let beat = 0;

  function ensure() {
    if (ctx !== null) return ctx !== undefined;
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) {
        ctx = undefined;
        return false;
      }
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
    } catch {
      ctx = undefined;
      return false;
    }
    return true;
  }

  /** Call from a user gesture; starts the context and the bass loop. */
  function unlock() {
    if (!ensure() || ctx.state === 'running') return;
    ctx.resume().catch(() => {});
    if (musicTimer === null) {
      musicTimer = window.setInterval(() => {
        if (muted || ctx.state !== 'running') return;
        beat += 1;
        tone(NOTES[beat % NOTES.length] / 2, 0.22, 'triangle', 0.10, 0);
        if (beat % 2 === 0) tone(NOTES[(beat * 3) % NOTES.length] * 2, 0.05, 'square', 0.03, 0);
      }, 240);
    }
  }

  function tone(freq, seconds, type, volume, when) {
    if (!ctx || ctx.state !== 'running' || muted) return;
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  function sweep(fromFreq, toFreq, seconds, type, volume) {
    if (!ctx || ctx.state !== 'running' || muted) return;
    const start = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(fromFreq, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, toFreq), start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  return {
    unlock,
    /** Mute or unmute everything; returns the new muted state. */
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted() {
      return muted;
    },
    /** Catch blip: higher with the combo, so a streak sounds like one. */
    catch(combo) {
      const base = 520 + Math.min(combo, 12) * 36;
      tone(base, 0.12, 'sine', 0.22, 0);
      tone(base * 1.5, 0.1, 'sine', 0.12, 0.02);
    },
    gold() {
      tone(880, 0.14, 'sine', 0.22, 0);
      tone(1318, 0.18, 'sine', 0.18, 0.06);
      tone(1760, 0.22, 'sine', 0.12, 0.12);
    },
    dash() {
      sweep(900, 180, 0.16, 'sawtooth', 0.10);
    },
    hit() {
      sweep(220, 55, 0.3, 'sawtooth', 0.28);
      tone(70, 0.25, 'square', 0.2, 0);
    },
    power() {
      tone(660, 0.1, 'triangle', 0.2, 0);
      tone(990, 0.14, 'triangle', 0.18, 0.07);
    },
    wave() {
      const seq = [523.25, 659.25, 783.99, 1046.5];
      seq.forEach((freq, i) => tone(freq, 0.16, 'triangle', 0.16, i * 0.07));
    },
    over() {
      const seq = [392, 311.13, 233.08, 155.56];
      seq.forEach((freq, i) => tone(freq, 0.3, 'triangle', 0.18, i * 0.16));
    },
  };
}
