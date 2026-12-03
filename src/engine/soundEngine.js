const CONNECTION = [523.25, 659.25, 783.99];

export const COSMIC_AUDIO = {
  NORMAL_CONNECTION: { frequencies: CONNECTION },
  INCOMPLETE_CONNECTION: { frequencies: CONNECTION.slice(0, 2), volume: 0.05 },
  ANOMALOUS_CONNECTION: { frequencies: [523.25, 659.25, 739.99], volume: 0.035 },
  SUSPICIOUS_ACTIVITY: { frequencies: [246.94, 261.63], volume: 0.012, interval: 0, attack: 0.35, duration: 2.5 },
  MANIFESTATION: { frequencies: CONNECTION },
};

function playSignature(audioContext, signature, earliestStart, onEnd) {
  if (!audioContext || audioContext.state !== "running") return;

  const now = Math.max(audioContext.currentTime, earliestStart);

  const { frequencies, volume = 0.08, interval = 0.18, attack = 0.03, duration = 1.3 } = signature;

  let remaining = frequencies.length;
  const voices = frequencies.map((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    const startTime = now + index * interval;

    oscillator.type = "sine";
    oscillator.frequency.value = frequency;

    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + attack);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      startTime + duration - 0.1
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start(startTime);
    oscillator.stop(startTime + duration);

    oscillator.onended = () => {
      oscillator.onended = null;
      oscillator.disconnect();
      gain.disconnect();
      if (--remaining === 0) onEnd?.();
    };

    return { oscillator, gain };
  });

  return {
    endTime: now + (frequencies.length - 1) * interval + duration,
    stop() {
      voices.forEach(({ oscillator, gain }) => {
        if (!oscillator.onended) return;
        oscillator.onended = null;
        gain.disconnect();
        oscillator.disconnect();
        oscillator.stop();
      });
    },
  };
}

export function createCosmicAudioPlayer() {
  const active = new Set();
  let nextStart = 0;

  return {
    play(context, id) {
      const signature = COSMIC_AUDIO[id];
      if (!signature) return;
      const sound = playSignature(context, signature, nextStart, () => active.delete(sound));
      if (!sound) return;
      active.add(sound);
      nextStart = sound.endTime;
    },
    cancel() {
      for (const sound of active) sound.stop();
      active.clear();
      nextStart = 0;
    },
  };
}
