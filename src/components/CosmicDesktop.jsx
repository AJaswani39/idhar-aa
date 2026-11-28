import { useState, useRef } from "react";
import CosmicMessage from "./CosmicMessage";
import { COSMIC_ACTIONS } from "../engine/cosmicEngine";
import "./CosmicDesktop.css";
import ConeMail from "./ConeMail";
import { getUnreadCount } from "../engine/mailEngine";
import {
  DOCUMENTS,
  createStoryState,
  recoverDocument,
  canRestoreWorkstation,
  getMissionProgress,
} from "../engine/storyEngine";

const applications = [
  {
    id: "files",
    name: "File Explorer",
    icon: "📁",
  },
  {
    id: "tasks",
    name: "Task Manager",
    icon: "▤",
  },
  {
    id: "network",
    name: "Network Manager",
    icon: "◎",
  },
  {
    id: "mission",
    name: "Mission Control",
    icon: "◇",
    },
    {
  id: "mail",
  name: "ConeMail",
  icon: "✉",
},
];

function CosmicDesktop({
  performAction,
  warning,
  cosmicState,
  displeasure,
}) {
  const [activeApp, setActiveApp] = useState(null);
  const [taskResponse, setTaskResponse] = useState("");
  const [networkResponse, setNetworkResponse] = useState("");
  const [story, setStory] = useState(createStoryState);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [readMail, setReadMail] = useState([]);
  const progress = getMissionProgress(story);

  const [position, setPosition] = useState({
    x: 0,
    y: 0,
  });

  const dragRef = useRef(null);
  const workspaceRef = useRef(null);

  function openApplication(id) {
    setActiveApp(id);
    setPosition({ x: 0, y: 0 });
  }

  function terminateInstance() {
    setTaskResponse(
      "[ ERROR ] Instance 0 cannot be terminated."
    );

    performAction(COSMIC_ACTIONS.TERMINATE_INSTANCE);
  }

  function apologize() {
    setTaskResponse("Message delivered.");

    performAction(COSMIC_ACTIONS.APOLOGIZE);
  }

  function disconnectNetwork() {
    setNetworkResponse(
      "[ ERROR ] Cosmic connection remains active."
    );

    performAction(COSMIC_ACTIONS.DISCONNECT_NETWORK);
  }

  // Window dragging

  function startDrag(event) {
    if (event.button !== 0) return;

    const windowRect =
      event.currentTarget.parentElement.getBoundingClientRect();

    const workspaceRect =
      workspaceRef.current.getBoundingClientRect();

    dragRef.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      startX: position.x,
      startY: position.y,
      minX: workspaceRect.left - windowRect.left,
      maxX: workspaceRect.right - windowRect.right,
      minY: workspaceRect.top - windowRect.top,
      maxY: workspaceRect.bottom - windowRect.bottom,
    };

    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function dragWindow(event) {
    if (!dragRef.current) return;

    const drag = dragRef.current;

    const deltaX = Math.max(
      drag.minX,
      Math.min(drag.maxX, event.clientX - drag.pointerX)
    );

    const deltaY = Math.max(
      drag.minY,
      Math.min(drag.maxY, event.clientY - drag.pointerY)
    );

    setPosition({
      x: drag.startX + deltaX,
      y: drag.startY + deltaY,
    });
  }

  function stopDrag() {
    dragRef.current = null;
  }

  function readDocument(document) {
  setSelectedDocument(document);

  setStory((previous) =>
    recoverDocument(previous, document.id)
  );
}

function investigateNetwork() {
  setStory((previous) => ({
    ...previous,
    networkInvestigated: true,
  }));

  setNetworkResponse(
    "[ WARNING ] Connection origin could not be resolved."
  );
}

function restoreWorkstation() {
  setStory((previous) => {
    if (!canRestoreWorkstation(previous)) {
      return previous;
    }

    return {
      ...previous,
      restorationAttempted: true,
      chapter: 2,
    };
  });
}
  function markMailAsRead(messageId) {
  setReadMail((previous) => {
    if (previous.includes(messageId)) {
      return previous;
    }

    return [...previous, messageId];
  });
}
  function renderApplication() {
    switch (activeApp) {
      case "files":
    return (
        <div className="file-explorer">
        <p className="system-label">
            ConeOS / Documents
        </p>

        {DOCUMENTS.map((document) => (
            <button
            key={document.id}
            className="file-item"
            onClick={() => readDocument(document)}
            >
            {story.recoveredDocuments.includes(document.id)
                ? "✓"
                : "📄"}{" "}
            {document.name}
            </button>
        ))}

        {selectedDocument && (
            <div className="document-content">
            <h3>{selectedDocument.title}</h3>

            <p className="document-text">
                {selectedDocument.content}
            </p>

            <button
                className="desktop-button"
                onClick={() => setSelectedDocument(null)}
            >
                Close Document
            </button>
            </div>
        )}

        <div className="file-item restricted-file">
            🔒 COSMIC_NETWORK
        </div>
        </div>
    );

      case "tasks":
        return (
          <div>
            <p className="system-label">
              Active system processes
            </p>

            <div className="desktop-process">
              <span>conekernel.sys</span>
              <span>0001</span>
              <span>Running</span>
            </div>

            <div className="desktop-process">
              <span>filesystem.exe</span>
              <span>0024</span>
              <span>Running</span>
            </div>

            <div className="desktop-process">
              <span>network.exe</span>
              <span>0082</span>
              <span>Running</span>
            </div>

            <div className="desktop-process protected">
              <span>mummyjaan.exe</span>
              <span>0000</span>
              <span>Connected</span>
            </div>

            <button
              className="desktop-button"
              onClick={terminateInstance}
            >
              Terminate Instance 0
            </button>

            <button
              className="desktop-button"
              onClick={apologize}
            >
              Apologize
            </button>

            <p className="system-response">
              {taskResponse}
            </p>
          </div>
        );

      case "network":
        return (
          <div>
            <p>Local network: CONNECTED</p>

            <p>External connections: 0</p>

            <hr />

            <h3>Unidentified Connection</h3>

            <p>Origin: UNKNOWN</p>

            <p>Protocol: UNRECOGNIZED</p>

            <p>Instance: 0000</p>

            <p className="network-connected">
              Status: CONNECTED
            </p>
            <button
            className="desktop-button"
            onClick={investigateNetwork}
            >
            Investigate Connection
            </button>
            <button
              className="desktop-button"
              onClick={disconnectNetwork}
            >
              Disconnect Cosmic Network
            </button>

            <p className="system-response">
              {networkResponse}
            </p>
          </div>
        );
      case "mission":
  return (
    <div className="mission-control">
      <h3>WORKSTATION RECOVERY PROTOCOL</h3>

      <p className="system-label">
        Assignment: CRW-001
      </p>

      <p>
        Recover archived research materials and
        restore normal workstation operation.
      </p>

      <hr />

      <div className="mission-objective">
        <span>
          {progress.recovered === progress.required
            ? "✓"
            : "○"}
        </span>

        Recover research documents

        <strong>
          {progress.recovered}/{progress.required}
        </strong>
      </div>

      <div className="mission-progress">
        <div
          style={{
            width: `${
              (progress.recovered / progress.required) * 100
            }%`,
          }}
        />
      </div>

      <div className="mission-objective">
        <span>
          {progress.networkInvestigated ? "✓" : "○"}
        </span>

        Investigate unidentified network connection
      </div>

      <div className="mission-objective">
        <span>
          {progress.restorationAttempted ? "!" : "○"}
        </span>

        Restore workstation to factory settings
      </div>

      <button
        className="desktop-button"
        disabled={!canRestoreWorkstation(story)}
        onClick={restoreWorkstation}
      >
        Restore Factory Settings
      </button>

      {story.restorationAttempted && (
        <div className="restoration-failure">
          <p>[ ERROR ] Factory restoration failed.</p>
          <p>Unrecognized system dependency.</p>
          <p>Dependency: mummyjaan.exe</p>
          <p>Removal permissions: NONE</p>

          <CosmicMessage register="betu">
            betu, what are you doing?
          </CosmicMessage>

          <hr />

          <p>CHAPTER II UNLOCKED</p>
          <p>Unauthorized Access</p>
        </div>
      )}
    </div>
    );
    case "mail":
    return (
      <ConeMail
        chapter={story.chapter}
        readMail={readMail}
        onRead={markMailAsRead}
      />
    );
      default:
        return null;
    }
  }

  return (
    <main className="cosmic-desktop">

      <div
        className="desktop-workspace"
        ref={workspaceRef}
      >
        <div className="desktop-brand">
          ConeOS
          <small>Research Workstation 001</small>
        </div>

        <div className="desktop-icons">
          {applications.map((app) => (
            <button
              key={app.id}
              className="desktop-icon"
              onClick={() => openApplication(app.id)}
            >
              <span className="desktop-icon-symbol">
              {app.icon}

              {app.id === "mail" &&
                getUnreadCount(story.chapter, readMail) > 0 && (
                  <small className="desktop-notification">
                    {getUnreadCount(story.chapter, readMail)}
                  </small>
                )}
              </span>
              {app.name}
            </button>
          ))}
        </div>

        {activeApp && (
          <section
            className={`desktop-window ${
              activeApp === "mail" ? "desktop-window-wide" : ""
            }`}
            style={{
              transform: `translate(
                calc(-50% + ${position.x}px),
                ${position.y}px
              )`,
            }}
          >
            <header className="window-header">
              <div
                className="window-drag-handle"
                onPointerDown={startDrag}
                onPointerMove={dragWindow}
                onPointerUp={stopDrag}
                onPointerCancel={stopDrag}
                onLostPointerCapture={stopDrag}
              >
                {
                  applications.find(
                    (app) => app.id === activeApp
                  )?.name
                }
              </div>

              <button
                className="window-close"
                onClick={() => setActiveApp(null)}
                aria-label="Close application"
              >
                ×
              </button>
            </header>

            <div className="window-content">
              {renderApplication()}
            </div>
          </section>
        )}
      </div>

      {displeasure > 0 && warning && (
        <div
          className="desktop-cosmic-warning"
          aria-live="polite"
        >
          <CosmicMessage
            key={cosmicState}
            register={warning.register}
          >
            {warning.message}
          </CosmicMessage>
        </div>
      )}

      <footer className="desktop-taskbar">
        <strong>ConeOS</strong>

        <span>Workstation 001</span>

        <span className="network-connected">
          ● Cosmic Network Connected
        </span>
      </footer>

    </main>
  );
}

export default CosmicDesktop;