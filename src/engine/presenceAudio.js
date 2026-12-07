export function createPresenceAudio(mixer) {
  let live;

  function stop() {
    if (!live) return;
    for (const oscillator of live.oscillators) {
      oscillator.stop();
      oscillator.disconnect();
    }
    for (const node of live.nodes) node.disconnect();
    live = undefined;
  }

  function update(context, texture, level) {
    if (context?.state !== "running" || !texture) {
      stop();
      return;
    }
    const now = context.currentTime;
    if (live?.context !== context || live.texture !== texture) {
      stop();
      if (level === 0) return;
      const gain = context.createGain();
      const filter = context.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = texture === "resonance" ? 225 : 145;
      gain.gain.setValueAtTime(0, now);
      filter.connect(gain);
      const output = mixer.bus(context, "ambient");
      const pan = context.createStereoPanner?.();
      if (pan) {
        gain.connect(pan);
        pan.connect(output);
        pan.pan.setValueAtTime(-0.12, now);
        pan.pan.linearRampToValueAtTime(0.12, now + 8);
      } else gain.connect(output);
      const frequencies = texture === "descent" ? [49, 98, 196] : texture === "resonance" ? [55, 58.27] : [43.65, 87.31];
      const oscillators = frequencies.map((frequency, index) => {
        const oscillator = context.createOscillator();
        oscillator.type = texture === "resonance" && index === 1 ? "triangle" : "sine";
        oscillator.frequency.setValueAtTime(frequency, now);
        if (texture === "descent") oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.61, now + 8);
        oscillator.connect(filter);
        oscillator.start(now);
        return oscillator;
      });
      live = { context, texture, gain, oscillators, nodes: pan ? [filter, gain, pan] : [filter, gain] };
    }
    live.gain.gain.setTargetAtTime(0.009 * Math.max(0, Math.min(1, level)), now, 0.95);
  }

  return { update, stop };
}
