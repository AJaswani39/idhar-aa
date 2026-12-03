import { useState } from "react";
import useAnticipation from "../useAnticipation";

export default function AnticipationButton({ cue, onAnticipate, children, ...props }) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  useAnticipation(hovered || focused ? cue : null, onAnticipate);

  return (
    <button
      {...props}
      onPointerEnter={(event) => { if (event.pointerType !== "touch") setHovered(true); }}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onClick={(event) => {
        setHovered(false);
        setFocused(false);
        props.onClick?.(event);
      }}
    >
      {children}
    </button>
  );
}
