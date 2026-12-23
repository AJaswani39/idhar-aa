import { SecurityCenter, ServiceTable } from "./SystemServices";
import { CosmicClock, CosmicUtility } from "./CosmicUtilities";
import { CONTAMINATION_LEVELS, COSMIC_UTILITIES } from "../engine/cosmicTime";
import { PresenceReadout, PresenceShadow } from "./PresencePresentation";
import { HorrorPresentation } from "./HorrorIntrusion";
import { proximityText } from "../engine/horrorDirector";
import { CosmicRegistry, InstanceConversation, OriginArchives } from "./ChapterV";
import ContextHint from "./ContextHint";
import ConeBrowser from "./ConeBrowser";
import { accessFor, browserReducer, createBrowser, loadBookmarks, saveBookmarks } from "../engine/intranet";
import ConeTunes, { ConeTunesTaskbar } from "./ConeTunes";
import AnticipationButton from "./AnticipationButton";
import { DREAD_EVENTS, FINAL_REPORT } from "../engine/dreadEngine";
import CommunicationDiagnostics from "./CommunicationDiagnostics";
import { INCIDENT_REPORT } from "../engine/rendererEngine";
import MissionControl from "./MissionControl";
import { FRAGMENTS, NULL_ZONE_ARCHIVE_ID } from "../engine/authorizationEngine";
import ConeTerminal from "./ConeTerminal";
import CosmicCommunication from "./CosmicCommunication";
import { BEHAVIOR_MESSAGES } from "../engine/behaviorEngine";
import { COSMIC_EVENTS } from "../engine/cosmicEventEngine";
import { useState, useRef, useCallback, useEffect, useReducer } from "react";
import { COSMIC_ACTIONS } from "../engine/cosmicEngine";
import "./CosmicDesktop.css";
import ConeMail from "./ConeMail";
import { getUnreadCount } from "../engine/mailEngine";
import {
  DOCUMENTS,
} from "../engine/storyEngine";
import ClassifiedArchives from "./ClassifiedArchives";

import {
  CLASSIFIED_DOCUMENTS,
  SEALED_DOCUMENT,
} from "../engine/archiveEngine";

const applications = [
  { id: "music", name: "ConeTunes", icon: "♫" },
  { id: "browser", name: "ConeBrowser", icon: "⌘" },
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

const terminalApplication = { id: "terminal", name: "ConeOS Terminal", icon: "⌨" };

function CosmicDesktop({
  session, system, onSystem, systemView, social, socialState,
  audioControls,
  onAppChange, onPresenceAction, presence, presenceMessage, contamination, contaminationLevel, utilitiesBlocked, onPower, horrorSettings, intrusion, intensity, horrorNotice, corruption, pursuitStill,
  preferences, onHintDismiss,
  music, mix, onMusicVolume, musicCommunication, onDismissMusicCommunication,
  communicationId,
  anticipationEnabled,
  onPostIsolationInvestigate,
  onRendererAction,
  onChapterV, chapterBlocked,
  onDiagnosticPlay, onReferencePlay, onReferenceStop, referenceAllowed,
  onDiagnosticAnswer,
  onDiagnosticStop,
  dispatch,
  performAction,
  warning,
  cosmicState,
  displeasure,
}) {
  const [activeApp, setActiveApp] = useState(null);
  const [browser, sendBrowser] = useReducer(browserReducer, undefined, () => createBrowser(loadBookmarks()));
  useEffect(() => { saveBookmarks(browser.saved); }, [browser.saved]);
  const [taskResponse, setTaskResponse] = useState("");
  const [networkResponse, setNetworkResponse] = useState("");
  const { story, classifiedOpened, sealedOpened, sealedCorrupted, triggeredEvents, selectedArchiveId } = session;
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [readMail, setReadMail] = useState([]);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const postIsolation = triggeredEvents.includes(DREAD_EVENTS.RECOVERY);
  const selectedArchive = [SEALED_DOCUMENT, FINAL_REPORT, INCIDENT_REPORT, ...CLASSIFIED_DOCUMENTS]
    .find((document) => document.id === selectedArchiveId);
  const anticipate = useCallback((id) => dispatch({ type: "anticipate", id, now: performance.now() }), [dispatch]);
  const onAnticipate = anticipationEnabled ? anticipate : undefined;
  const availableApplications = [
    ...applications,
    ...(story.chapter >= 3 ? [terminalApplication] : []),
    ...(story.chapter >= 5 ? [
      { id: "registry", name: "Cosmic Network Registry", icon: "◇" },
      { id: "instance", name: "Instance 0 Communications", icon: "⌁" },
    ] : []),
    ...(activeApp === "origins" ? [{ id: "origins", name: "Origin Archives", icon: "▤", hidden: true }] : []),
    ...(session.renderer.investigated ? [{ id: "diagnostics", name: "Communication Diagnostics", icon: "⌁" }] : []),
  ];
  const nullZoneDiscovered = triggeredEvents.includes(COSMIC_EVENTS.NULL_ZONE_DISCOVERED);
  const disconnected = session.terminal.reconnectDeadline !== null;
  const communication = BEHAVIOR_MESSAGES[communicationId];
  const warningId = `warning-${cosmicState}`;

  function dismissCommunication(id, acknowledged = false) {
    dispatch({ type: "dismiss-communication", id, acknowledged });
  }

  const unreadCount = getUnreadCount(story.chapter, readMail, triggeredEvents);

  const [storedPosition, storePosition] = useState({ x: 0, y: 0, revision: 0 });
  const position = storedPosition.revision === system.layoutRevision ? storedPosition : { x: 0, y: 0 };
  function setPosition(next) {
    storePosition({ ...next, revision: system.layoutRevision });
  }

  const dragRef = useRef(null);
  const workspaceRef = useRef(null);

  function closeApplication() {
    if (activeApp === "diagnostics") dispatch({ type: "close-diagnostics" });
    setActiveApp(null);
    onAppChange(null);
  }

  function openApplication(id) {
    onAppChange(id);
    if (id === "origins") onChapterV({ type: "access-archive" });
    if (id === "diagnostics") dispatch({ type: "open-diagnostics" });
    else if (activeApp === "diagnostics") dispatch({ type: "close-diagnostics" });
    if (postIsolation && id === "network") dispatch({ type: "inspect-classification" });
    if (postIsolation && id === "tasks") dispatch({ type: "inspect-post-isolation-tasks" });
    if (id === "files" && archiveOpen && selectedArchiveId === NULL_ZONE_ARCHIVE_ID) {
      dispatch({ type: "resume-archive" });
    }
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
    setNetworkResponse("disconnect");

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
  if (story.recoveredDocuments.includes(document.id)) onPresenceAction(`document:${document.id}`);
  setSelectedDocument(document);

  dispatch({ type: "recover-document", id: document.id });
}

function investigateNetwork(event) {
  if (postIsolation) {
    onPostIsolationInvestigate(event.currentTarget);
    return;
  }
  dispatch({ type: "investigate-network" });

  setNetworkResponse("investigation");
}

function restoreWorkstation() {
  dispatch({ type: "restore-workstation" });
}

function openArchives() {
  if (story.chapter < 2) return;

  dispatch({ type: "access-archive" });
  setArchiveOpen(true);
  setSelectedDocument(null);
}

function readArchive(document) {
  if (classifiedOpened.includes(document.id)) onPresenceAction(`document:${document.id}`);
  dispatch({ type: "open-archive", id: document.id, now: performance.now() });
}

function closeArchive() {
  dispatch({ type: "close-archive" });
}

  function markMailAsRead(messageId) {
  dispatch({ type: "read-mail", id: messageId });
  setReadMail((previous) => {
    if (previous.includes(messageId)) {
      return previous;
    }

    return [...previous, messageId];
  });
}
  const utility = COSMIC_UTILITIES.find(([id]) => id === activeApp);
  const contaminated = presence?.frames[presence.frame]?.micro;
  const cursor = useRef(null);
  const utilityMenu = useRef(null);
  const inbox = useRef(null);
  const unreadSocial = socialState.notifications.filter(({ read }) => !read).length;

  function renderApplication() {
    if (activeApp === "services") return <ServiceTable view={systemView} onSystem={onSystem} />;
    if (activeApp === "security") return <SecurityCenter view={systemView} onSystem={onSystem} />;
    if (utility) return <CosmicUtility key={activeApp} app={activeApp} state={contamination}
      level={contaminationLevel} settings={intensity} echo={contaminated}
      systemView={systemView} clockFormat={system.firmware.clockFormat} blocked={utilitiesBlocked} onPower={onPower} onAction={onPresenceAction} onSystem={onSystem} powerBlocked={systemView.live.restrained} />;

    switch (activeApp) {
      case "browser":
        return <ConeBrowser state={browser} send={sendBrowser} access={accessFor(session)} view={systemView}
          encounter={presence} communicationId={communicationId} onBrowse={onPresenceAction} social={social} socialState={socialState}
          playSample={onReferencePlay} stopSample={onReferenceStop} sampleAllowed={referenceAllowed} />;
      case "origins":
        return <OriginArchives state={session.chapterV} dispatch={onChapterV} />;
      case "registry":
        return <CosmicRegistry state={session.chapterV} dispatch={onChapterV} />;
      case "instance":
        return <InstanceConversation session={session} dispatch={onChapterV} blocked={chapterBlocked} />;
      case "music":
        return <ConeTunes player={music} session={session} mix={mix} onVolume={onMusicVolume} />;
      case "files":
        if (archiveOpen && story.chapter >= 2) {
  return (
    <ClassifiedArchives
      classifiedOpened={classifiedOpened}
      sealedOpened={sealedOpened}
      sealedCorrupted={sealedCorrupted}
      selectedArchive={selectedArchive}
      postIsolation={postIsolation}
      reportRead={session.dread.report}
      renderer={session.renderer}
      onAnticipate={onAnticipate}
      authorizationAppendix={nullZoneDiscovered && selectedArchiveId === NULL_ZONE_ARCHIVE_ID
        ? `RESEARCH AUTHORIZATION APPENDIX\nAUTHORIZATION FRAGMENT 01: ${FRAGMENTS[0]}`
        : null}
      onRead={readArchive}
      onCloseDocument={closeArchive}
      onBack={() => {
        setArchiveOpen(false);
        closeArchive();
      }}
    />
  );
}
    return (
        <div className="file-explorer">
        <p className="system-label">
            ConeOS / Documents
        </p>

        {story.chapter >= 5 && <button className="file-item" disabled={chapterBlocked}
          onClick={() => openApplication("origins")}>Origin Archives</button>}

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

        <button
  className={`file-item ${
    story.chapter < 2 ? "restricted-file" : ""
  }`}
  disabled={story.chapter < 2}
  onClick={openArchives}
>
  {story.chapter < 2 ? "🔒" : "📁"} COSMIC_NETWORK
</button>

{story.chapter >= 2 && (
  <p className="archive-unlocked-notice">
    [ NOTICE ] Previously restricted directory detected.
  </p>
)}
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
              <span>network.exe{contaminationLevel > 0 && <small> · {CONTAMINATION_LEVELS[contaminationLevel].description}</small>}</span>
              <span>0082</span>
              <span>Running</span>
            </div>

            <div className="desktop-process protected">
              <span>mummyjaan.exe</span>
              <span>{postIsolation ? "PID: 0000" : "0000"}</span>
              <span>{postIsolation ? "STATUS: CONNECTED" : disconnected ? "Unreachable" : "Connected"}</span>
            </div>

            <ServiceTable view={systemView} onSystem={onSystem} />
            {postIsolation && <p className="system-label">ASSOCIATED OPERATOR: YOU</p>}

            <AnticipationButton cue="anticipate-termination" onAnticipate={onAnticipate}
              onPresence={story.chapter >= 3 && anticipationEnabled ? onPresenceAction : undefined}
              className="desktop-button" onClick={terminateInstance}>
              {postIsolation ? "Request Separation" : "Terminate Instance 0"}
            </AnticipationButton>

            <AnticipationButton cue="anticipate-apology" onAnticipate={onAnticipate}
              className="desktop-button" onClick={apologize}>
              Apologize
            </AnticipationButton>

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

            {postIsolation ? (
              <>
                <h3>Connection Classification</h3>
                <p>WORKSTATION CONNECTION: INDEPENDENT</p>
                <p>COSMIC CONNECTION ENDPOINT: OPERATOR</p>
                {proximityText(session.behavior.locationQueries).split("\n").map((line) => <p key={line}>{line}</p>)}
              </>
            ) : (
              <>
                <h3>Unidentified Connection</h3>

                <p>Origin: UNKNOWN</p>

                <p>Protocol: UNRECOGNIZED</p>

                <p>Instance: 0000</p>

                <p className="network-connected">
                  Status: {disconnected ? "DISCONNECTED" : "CONNECTED"}
                </p>
              </>
            )}
            <button
            className="desktop-button"
            onClick={investigateNetwork}
            >
            {postIsolation ? "Trace Operator Connection" : "Investigate Connection"}
            </button>
            <button
              className="desktop-button"
              onClick={disconnectNetwork}
            >
              Disconnect Cosmic Network
            </button>

            {postIsolation && !session.renderer.investigated && (
              <button className="desktop-button" onClick={(event) => onRendererAction("investigate-renderer", event.currentTarget)}>
                Investigate Renderer Anomaly
              </button>
            )}
            <p className="system-response">
              {networkResponse === "disconnect" && "[ ERROR ] Cosmic connection remains active."}
              {!postIsolation && networkResponse === "investigation" && "[ WARNING ] Connection origin could not be resolved."}
            </p>
          </div>
        );
      case "diagnostics":
        return <CommunicationDiagnostics renderer={session.renderer} dispatch={dispatch}
          onRestore={(event) => onRendererAction("restore-renderer", event.currentTarget)}
          onPlay={onDiagnosticPlay} onStop={onDiagnosticStop} onAnswer={onDiagnosticAnswer}
          blocked={session.authorizationSequence !== null || session.interventionDeadline !== null} />;
      case "mission":
        return <MissionControl session={session} onRestore={restoreWorkstation}
          onChapterV={() => onChapterV({ type: "begin" })} onOpenChapterApp={openApplication} chapterBlocked={chapterBlocked} />;
    case "terminal":
      return (
        <ConeTerminal
          terminal={session.terminal}
          onAnticipate={onAnticipate}
          onCommand={(input) => dispatch({ type: "terminal-command", input, now: performance.now() })}
        />
      );
    case "mail":
    return (
      <ConeMail
        chapter={story.chapter}
        triggeredEvents={triggeredEvents}
        readMail={readMail}
        onRead={markMailAsRead}
      />
    );
      default:
        return null;
    }
  }

  return (
    <main className="cosmic-desktop contaminated-desktop" data-pursuit-still={pursuitStill}
      style={{ "--pursuit-corruption": corruption, "--contamination": CONTAMINATION_LEVELS[contaminationLevel].tint,
        "--presence-dark": (presence?.frames[presence.frame]?.dark ?? 0) * (intensity.disableJumpscares ? 0.5 : 1) }}>

      <div
        className="desktop-workspace"
        ref={workspaceRef}
        onPointerMove={contaminated && !intensity.disableJumpscares ? (event) => {
          if (!cursor.current || event.pointerType === "touch") return;
          const bounds = event.currentTarget.getBoundingClientRect();
          cursor.current.style.transform = `translate(${event.clientX - bounds.left + 10}px, ${event.clientY - bounds.top + 12}px)`;
          cursor.current.hidden = false;
        } : undefined}
        onPointerLeave={() => { if (cursor.current) cursor.current.hidden = true; }}
      >
        {contaminated && !intensity.disableJumpscares && <i ref={cursor} hidden className="contamination-cursor" aria-hidden="true" />}
        {intrusion?.id === "phantom" && <HorrorPresentation active={intrusion} settings={intensity} chapter={story.chapter} />}
        <PresenceShadow active={presence} chapter={story.chapter} settings={intensity} />
        <div className="desktop-brand">
          ConeOS
          <small>{postIsolation ? "Recovery Operator 002" : "Research Workstation 001"}</small>
          {contaminationLevel >= 2 && <small>Clock association · {CONTAMINATION_LEVELS[contaminationLevel].label}</small>}
        </div>

        <div className="desktop-icons">
          {availableApplications.filter((app) => !app.hidden).map((app) => (
            <button
              key={app.id}
              className="desktop-icon"
              onClick={() => openApplication(app.id)}
            >
              <span className="desktop-icon-symbol">
              {app.icon}

              {app.id === "mail" &&
                unreadCount > 0 && (
                  <small className="desktop-notification">
                    {unreadCount}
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
              ["mail", "browser"].includes(activeApp) ? "desktop-window-wide" : ""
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
                  availableApplications.find(
                    (app) => app.id === activeApp
                  )?.name ?? utility?.[1]
                }
                {contaminated && <small style={{ color: "#66cc88", fontFamily: "Georgia, serif", fontSize: "12px" }}> · synchronized</small>}
              </div>

              <button
                className="window-close"
                onClick={closeApplication}
                aria-label="Close application"
              >
                ×
              </button>
            </header>

            <div key={activeApp} className="window-content horror-window-host">
              <div inert={intrusion?.id === "window" && intrusion.app === activeApp}
                style={intrusion?.id === "window" && intrusion.app === activeApp ? { visibility: "hidden" } : undefined}>
              {(activeApp === "terminal" || activeApp === "diagnostics" || (activeApp === "files" && archiveOpen)) &&
                <ContextHint id={activeApp === "files" ? "archives" : activeApp} preferences={preferences} onDismiss={onHintDismiss} />}
              {renderApplication()}
              </div>
              <PresenceReadout active={presence} app={activeApp} inside />
              {intrusion?.id === "window" && intrusion.app === activeApp &&
                <HorrorPresentation active={intrusion} settings={intensity} />}
            </div>
          </section>
        )}
      </div>

      <PresenceReadout active={presence} app={activeApp}
        communication={activeApp === "browser" && presence?.id.startsWith("intranet-") ? null : presenceMessage} />
      {horrorNotice}
      {musicCommunication && !communication && (
        <CosmicCommunication message={musicCommunication} onDismiss={onDismissMusicCommunication} />
      )}
      {communication ? (
        <CosmicCommunication
          key={communicationId}
          message={communication}
          onDismiss={() => dismissCommunication(communicationId)}
          onAcknowledge={communication.warning ? () => dismissCommunication(communicationId, true) : undefined}
        />
      ) : !intrusion && !musicCommunication && !session.renderer.active && session.authorizationSequence === null && displeasure > 0 && warning && (
        <CosmicCommunication
          key={warningId}
          message={warning}
          onAcknowledge={
            session.interventionDeadline === null && !session.behavior.warningsAcknowledged.includes(warningId)
              ? () => dismissCommunication(warningId, true)
              : undefined
          }
        />
      )}

      <footer className="desktop-taskbar">
        <strong>ConeOS</strong>

        <span>{postIsolation ? "Recovery Operator 002" : "Workstation 001"}</span>

        <span className="network-connected">
          ● {postIsolation ? "Operator Connected" : `Cosmic Network ${disconnected ? "Disconnected" : "Connected"}`}
        </span>
        <ConeTunesTaskbar player={music} onOpen={() => openApplication("music")} />
        <CosmicClock clock={contamination.clock} format={system.firmware.clockFormat} onOpen={() => openApplication("time")} />
        <details className="cosmic-utilities-menu" ref={utilityMenu}>
          <summary>Cosmic Utilities</summary>
          <ul>{COSMIC_UTILITIES.map(([id, label]) => <li key={id}>
            <button className="desktop-button" onClick={() => {
              utilityMenu.current.open = false;
              openApplication(id);
            }}>{label}</button>
          </li>)}</ul>
        </details>
        <details ref={inbox} className="cone-social-inbox">
          <summary>Keenchhit inbox ({unreadSocial})</summary>
          <label><input type="checkbox" checked={socialState.notificationEnabled} onChange={social.toggleNotifications} /> Keenchhit notifications</label>
          {unreadSocial > 0 && <button className="desktop-button" onClick={() => social.markRead(null)}>Mark all as read</button>}
          {socialState.notifications.length ? <ul>{socialState.notifications.map(({ id, label, url, time, read }) =>
            <li key={id}><button className="desktop-button" onClick={() => {
              social.markRead(id);
              sendBrowser({ type: "navigate", url });
              openApplication("browser");
              inbox.current.open = false;
            }}>{read ? "" : "New · "}{label}</button> <time>{time} CST</time></li>)}</ul> : <p>No Keenchhit notices.</p>}
        </details>
        {horrorSettings}
        {audioControls}
      </footer>

    </main>
  );
}

export default CosmicDesktop;