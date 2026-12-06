import "./AudioControls.css";

export default function AudioControls({ mix, onChange }) {
  return (
    <div className="audio-controls" role="group" aria-label="Audio controls">
      <label>
        Master volume
        <input type="range" min="0" max="100" value={Math.round(mix.volume * 100)}
          onChange={(event) => onChange({ ...mix, volume: Number(event.target.value) / 100 })} />
      </label>
      <label>
        Cosmic volume
        <input type="range" min="0" max="100" value={Math.round(mix.cosmic * 100)}
          onChange={(event) => onChange({ ...mix, cosmic: Number(event.target.value) / 100 })} />
      </label>
      <label>
        <input type="checkbox" checked={mix.muted}
          onChange={(event) => onChange({ ...mix, muted: event.target.checked })} />
        Mute
      </label>
    </div>
  );
}
