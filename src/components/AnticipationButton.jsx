import { useState } from "react";
import useAnticipation from "../useAnticipation";

export default function AnticipationButton({ cue, onAnticipate, onPresence, children, ...props }) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  useAnticipation(hovered || focused ? cue : null, onAnticipate);
  useAnticipation(hovered || focused ? "hover" : null, onPresence, 4200);

  return (
    <button
      {...props}
      onPointerEnter={(event) => { if (event.pointerType !== "touch") setHovered(true); }}
      onPointerLeave={() => { setHovered(false); if (hovered) onPresence?.("retreat"); }}
      onFocus={() => setFocused(true)}
      onBlur={() => { setFocused(false); if (focused) onPresence?.("retreat"); }}
      onClick={(event) => {
        setHovered(false);
        setFocused(false);
        onPresence?.("terminate");
        props.onClick?.(event);
      }}
    >
      {children}
    </button>
  );
}
