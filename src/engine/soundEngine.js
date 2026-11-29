export function playConnectionChime(audioContext, earliestStart = 0, onEnd) {
  if (!audioContext || audioContext.state !== "running") return;

  const now = Math.max(audioContext.currentTime, earliestStart);

  const notes = [
    { frequency: 523.25, delay: 0 },
    { frequency: 659.25, delay: 0.18 },
    { frequency: 783.99, delay: 0.36 },
  ];

  const voices = notes.map(({ frequency, delay }, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    const startTime = now + delay;

    oscillator.type = "sine";
    oscillator.frequency.value = frequency;

    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(0.08, startTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      startTime + 1.2
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start(startTime);
    oscillator.stop(startTime + 1.3);

    oscillator.onended = () => {
      oscillator.onended = null;
      oscillator.disconnect();
      gain.disconnect();
      if (index === notes.length - 1) onEnd?.();
    };

    return { oscillator, gain };
  });

  return {
    endTime: now + notes.at(-1).delay + 1.3,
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
