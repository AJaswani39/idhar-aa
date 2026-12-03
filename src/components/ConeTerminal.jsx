import { useLayoutEffect, useRef, useState } from "react";
import { parseTerminalCommand } from "../engine/terminalEngine";
import useAnticipation from "../useAnticipation";
import "./ConeTerminal.css";

export default function ConeTerminal({ terminal, onCommand, onAnticipate }) {
  const [input, setInput] = useState("");
  const [hasDisconnectDraft, setHasDisconnectDraft] = useState(false);
  useAnticipation(hasDisconnectDraft ? "anticipate-disconnect" : null, onAnticipate);
  const [historyIndex, setHistoryIndex] = useState(null);
  const draftRef = useRef("");
  const outputRef = useRef(null);
  const { history, output } = terminal;

  useLayoutEffect(() => {
    const log = outputRef.current;
    log.scrollTop = log.scrollHeight;
  }, [output]);

  function submit(event) {
    event.preventDefault();
    if (!input.trim()) return;
    setHasDisconnectDraft(false);
    onCommand(input);
    setInput("");
    setHistoryIndex(null);
    draftRef.current = "";
  }

  function navigateHistory(event) {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    if (!history.length) return;

    event.preventDefault();
    const index = historyIndex ?? history.length;
    if (historyIndex === null) draftRef.current = input;
    const next = Math.max(0, Math.min(history.length, index + (event.key === "ArrowUp" ? -1 : 1)));
    setHasDisconnectDraft(false);
    setHistoryIndex(next === history.length ? null : next);
    setInput(next === history.length ? draftRef.current : history[next]);
  }

  return (
    <div className="cone-terminal">
      <pre className="terminal-output" role="log" aria-label="Terminal output" ref={outputRef} tabIndex={0}>
        {output.join("\n")}
      </pre>
      <form className="terminal-form" onSubmit={submit}>
        <label htmlFor="cone-terminal-command">CRW-001&gt;</label>
        <input
          id="cone-terminal-command"
          aria-label="Terminal command"
          autoComplete="off"
          spellCheck={false}
          value={input}
          onBlur={() => setHasDisconnectDraft(false)}
          onChange={(event) => {
            const value = event.target.value;
            setInput(value);
            setHasDisconnectDraft(parseTerminalCommand(value) === "cosmic --disconnect");
          }}
          onKeyDown={navigateHistory}
        />
        <button type="submit" className="desktop-button">Run</button>
      </form>
    </div>
  );
}
