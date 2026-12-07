export const DEFAULT_MIX = { volume: 1, music: 0.65, cosmic: 1, system: 1, cinematic: 1, ambient: 1, muted: false };

export function createAudioMixer() {
  let context;
  let master;
  let buses;
  let mix = DEFAULT_MIX;
  let ducked = false;
  let presenceMusic = 1;

  function update(immediate = false) {
    if (!master) return;
    function gain(node, value, instant) {
      const time = context.currentTime;
      node.gain.cancelScheduledValues(time);
      if (instant) node.gain.setValueAtTime(value, time);
      else node.gain.setTargetAtTime(value, time, 0.035);
    }
    gain(master, mix.muted ? 0 : mix.volume * 0.8, immediate || mix.muted);
    for (const [id, bus] of Object.entries(buses)) {
      gain(bus, mix[id] * (id === "music" ? (ducked ? 0.09 : 0.38) * presenceMusic : 1), immediate);
    }
  }

  return {
    bus(next, id) {
      if (context !== next) {
        master?.disconnect();
        context = next;
        master = context.createGain();
        master.connect(context.destination);
        buses = Object.fromEntries(["music", "system", "cosmic", "cinematic", "ambient"].map((name) => {
          const node = context.createGain();
          node.connect(master);
          return [name, node];
        }));
        update(true);
      }
      return buses[id];
    },
    setMix(next) {
      mix = { ...DEFAULT_MIX, ...next };
      update();
    },
    duck(value) {
      if (ducked === value) return;
      ducked = value;
      update();
    },
    setPresenceMusic(value) {
      if (presenceMusic === value) return;
      presenceMusic = value;
      if (!buses?.music || !context) return;
      const now = context.currentTime;
      buses.music.gain.cancelScheduledValues(now);
      buses.music.gain.setTargetAtTime(mix.music * (ducked ? 0.09 : 0.38) * presenceMusic, now, value === 1 ? 0.24 : 0.9);
    },
    dispose() {
      master?.disconnect();
      master = undefined;
      context = undefined;
      buses = undefined;
      presenceMusic = 1;
    },
  };
}
