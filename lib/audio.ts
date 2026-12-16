export type AudioCue = 'spin' | 'win' | 'loss';

// Deliberately created only after the user enables audio. No assets or network calls.
export function playAudioCue(context: AudioContext | null, cue: AudioCue): void {
  if (context === null) return;
  void context.resume().catch(() => undefined);
  const start = context.currentTime;
  const notes = cue === 'spin'
    ? [{ frequency: 480, offset: 0, duration: 0.045 }]
    : cue === 'win'
      ? [{ frequency: 523.25, offset: 0, duration: 0.09 }, { frequency: 659.25, offset: 0.09, duration: 0.13 }]
      : [{ frequency: 247, offset: 0, duration: 0.16 }];
  for (const note of notes) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(note.frequency, start + note.offset);
    gain.gain.setValueAtTime(0.0001, start + note.offset);
    gain.gain.exponentialRampToValueAtTime(0.025, start + note.offset + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + note.offset + note.duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start + note.offset);
    oscillator.stop(start + note.offset + note.duration + 0.01);
    oscillator.addEventListener('ended', () => {
      oscillator.disconnect();
      gain.disconnect();
    }, { once: true });
  }
}
