import { useEffect, useSyncExternalStore } from "react";
import { SOUNDTRACK, trackAvailability } from "../engine/soundtrackRegistry";
import "./ConeTunes.css";

function formatTime(seconds) {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

export default function ConeTunes({ player, session, mix, onVolume, tracks = SOUNDTRACK, onTrainingAction }) {
  const state = useSyncExternalStore(player.subscribe, player.getSnapshot);
  const { track, position, duration, mode, infinite, initiator } = state;
  useEffect(() => {
    const timer = setInterval(player.tick, 200);
    return () => clearInterval(timer);
  }, [player]);
  const { blocked } = state;
  return (
    <div className="cone-tunes">
      <section aria-label="Now playing">
        <p className="system-label">Now Playing</p>
        <h2>{track?.title ?? "No track selected"}</h2>
        {track && <p>{track.artist} · {track.album}</p>}
        {initiator && <p role="status">Playback initiated by {initiator}</p>}
        <p className="cone-tunes-status" data-interruption={mode} role="status">
          {state.status?.join(" · ") ?? (state.error ? "Audio unavailable. Select Play to retry." :
            state.loading || (initiator && !state.playing) ? "Loading audio…" : state.playing ? "Playing" : state.wantsPlay || position > 0 ? "Paused" : "Stopped")}
        </p>
        {!initiator && <label className="cone-tunes-progress">
          <span>Playback position <span>{formatTime(position)} / {infinite ? "∞" : formatTime(duration)}</span></span>
          <input type="range" min="0" max={duration || 1} step="0.1" value={position}
            aria-valuetext={infinite ? formatTime(position) : `${formatTime(position)} of ${formatTime(duration)}`}
            disabled={!duration || blocked} onChange={(event) => player.seek(Number(event.target.value))} />
        </label>}
        <div className="cone-tunes-buttons">
          <button className="desktop-button" disabled={blocked} onClick={() => player.navigate(-1)}>Previous</button>
          <button className="desktop-button" disabled={blocked || !track}
            onClick={() => {
              const action = state.wantsPlay ? "pause" : "play";
              player[action]();
              onTrainingAction?.(action);
            }}>
            {state.wantsPlay ? "Pause" : "Play"}
          </button>
          <button className="desktop-button" disabled={blocked} onClick={() => player.navigate(1)}>Next</button>
          <button className="desktop-button" disabled={!track || Boolean(initiator)} onClick={() => { player.stop(); onTrainingAction?.("stop"); }}>Stop</button>
          <label className="cone-tunes-repeat">
            <span className="cone-tunes-sr-only">Repeat mode</span>
            <select value={state.repeat} disabled={infinite || Boolean(initiator)} onChange={(event) => { player.setRepeat(event.target.value); onTrainingAction?.("repeat"); }}>
              <option value="off">Repeat Off</option>
              <option value="all">Repeat All</option>
              <option value="one">Repeat One</option>
            </select>
          </label>
          <button className="desktop-button" aria-pressed={state.shuffle} disabled={Boolean(initiator)} onClick={player.toggleShuffle}>Shuffle</button>
        </div>
        {track?.infiniteSource && !initiator && (
          <label className="cone-tunes-infinite">
            <input type="checkbox" checked={infinite} disabled={blocked}
              onChange={(event) => player.setInfinite(event.target.checked)} />
            Infinite Tritonefinity
          </label>
        )}
        <label className="cone-tunes-volume">
          Music volume
          <input type="range" min="0" max="100" value={Math.round(mix.music * 100)}
            onChange={(event) => { onVolume(Number(event.target.value) / 100); onTrainingAction?.("volume"); }} />
        </label>
        <label><input type="checkbox" checked={mix.muted} onChange={(event) => { onVolume(undefined, event.target.checked); onTrainingAction?.("mute"); }} /> Mute all audio</label>
      </section>
      <section aria-label="Track library">
        <h3>Track library</h3>
        <ul>
          {tracks.map((entry) => {
            const availability = trackAvailability(entry, session);
            return (
              <li key={entry.id}>
                <button className="desktop-button" aria-current={track === entry ? "true" : undefined}
                  disabled={blocked || availability !== "Playable"} onClick={() => {
                    player.play(entry);
                    onTrainingAction?.("select-track");
                    onTrainingAction?.("play");
                  }}>
                  {entry.title}
                </button>
                <small>{availability === "Playable" ? `${entry.timeSignature} · ${entry.duration ? formatTime(entry.duration) : "Duration loads on play"}` : availability}</small>
                <p>{entry.description}</p>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

export function ConeTunesTaskbar({ player, onOpen }) {
  const { track, playing, mode, status, initiator } = useSyncExternalStore(player.subscribe, player.getSnapshot);
  if (!playing && !mode && !initiator) return null;
  return <button className="desktop-button cone-tunes-taskbar" onClick={onOpen}>
    <span aria-live="polite">♫ {status?.[0] ?? (initiator ? `${track?.title} · ${initiator}` : track?.title)}</span>
  </button>;
}
