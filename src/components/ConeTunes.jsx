import { useEffect, useSyncExternalStore } from "react";
import { SOUNDTRACK, trackAvailability } from "../engine/soundtrackRegistry";
import "./ConeTunes.css";

function formatTime(seconds) {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

export default function ConeTunes({ player, session, mix, onVolume }) {
  const state = useSyncExternalStore(player.subscribe, player.getSnapshot);
  const { track, position, duration, mode } = state;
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
        <p className="cone-tunes-status" data-interruption={mode} role="status">
          {state.status?.join(" · ") ?? (state.error ? "Audio unavailable. Select Play to retry." :
            state.loading ? "Loading audio…" : state.playing ? "Playing" : "Paused")}
        </p>
        <label className="cone-tunes-progress">
          <span>Playback position <span>{formatTime(position)} / {formatTime(duration)}</span></span>
          <input type="range" min="0" max={duration || 1} step="0.1" value={position}
            aria-valuetext={`${formatTime(position)} of ${formatTime(duration)}`}
            disabled={!duration || blocked} onChange={(event) => player.seek(Number(event.target.value))} />
        </label>
        <div className="cone-tunes-buttons">
          <button className="desktop-button" disabled={blocked} onClick={() => player.navigate(-1)}>Previous</button>
          <button className="desktop-button" disabled={blocked || !track}
            onClick={() => state.wantsPlay ? player.pause() : player.play()}>
            {state.wantsPlay ? "Pause" : "Play"}
          </button>
          <button className="desktop-button" disabled={blocked} onClick={() => player.navigate(1)}>Next</button>
          <button className="desktop-button" aria-pressed={state.repeat} onClick={player.toggleRepeat}>Repeat</button>
          <button className="desktop-button" aria-pressed={state.shuffle} onClick={player.toggleShuffle}>Shuffle</button>
        </div>
        <label className="cone-tunes-volume">
          Music volume
          <input type="range" min="0" max="100" value={Math.round(mix.music * 100)}
            onChange={(event) => onVolume(Number(event.target.value) / 100)} />
        </label>
        <label><input type="checkbox" checked={mix.muted} onChange={(event) => onVolume(undefined, event.target.checked)} /> Mute all audio</label>
      </section>
      <section aria-label="Track library">
        <h3>Track library</h3>
        <ul>
          {SOUNDTRACK.map((entry) => {
            const availability = trackAvailability(entry, session);
            return (
              <li key={entry.id}>
                <button className="desktop-button" aria-current={track === entry ? "true" : undefined}
                  disabled={blocked || availability !== "Playable"} onClick={() => player.play(entry)}>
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
  const { track, playing, mode, status } = useSyncExternalStore(player.subscribe, player.getSnapshot);
  if (!playing && !mode) return null;
  return <button className="desktop-button cone-tunes-taskbar" onClick={onOpen}>
    <span aria-live="polite">♫ {status?.[0] ?? track?.title}</span>
  </button>;
}
