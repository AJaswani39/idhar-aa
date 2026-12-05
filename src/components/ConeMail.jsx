import { useState } from "react";
import {
  getAvailableMail,
  getUnreadCount,
} from "../engine/mailEngine";
import { createCommunication } from "../engine/communicationEngine";
import CosmicMessage from "./CosmicMessage";
import "./ConeMail.css";

function ConeMail({ chapter, triggeredEvents, readMail, onRead }) {
  const [selectedId, setSelectedId] = useState(null);

  const messages = getAvailableMail(chapter, triggeredEvents);

  const unreadCount = getUnreadCount(chapter, readMail, triggeredEvents);

  const selectedMessage = messages.find(
    (message) => message.id === selectedId
  );

  function openMessage(message) {
    setSelectedId(message.id);
    onRead(message.id);
  }

  return (
    <div className="cone-mail">
      <header className="mail-header">
        <div>
          <h2>ConeMail</h2>
          <small>Internal Research Communications</small>
        </div>

        <span className="mail-unread-count">
          {unreadCount} unread
        </span>
      </header>

      <div className="mail-layout">
        <aside className="mail-inbox">
          <div className="mail-inbox-title">
            INBOX
          </div>

          {[...messages].reverse().map((message) => {
            const unread = !readMail.includes(message.id);

            return (
              <button
                key={message.id}
                className={[
                  "mail-item",
                  unread ? "mail-unread" : "",
                  selectedId === message.id
                    ? "mail-selected"
                    : "",
                  message.cosmic ? "mail-anomaly" : "",
                ].join(" ")}
                onClick={() => openMessage(message)}
              >
                <span className="mail-sender">
                  {unread ? "● " : ""}
                  {message.sender}
                </span>

                <span className="mail-subject">
                  {message.subject}
                </span>

                <small>{message.date}</small>
              </button>
            );
          })}
        </aside>

        <section className="mail-reader">
          {selectedMessage ? (
            <>
              <h3>{selectedMessage.subject}</h3>

              <div className="mail-metadata">
                <p>From: {selectedMessage.sender}</p>
                <p>Address: {selectedMessage.address}</p>
                <p>Received: {selectedMessage.date}</p>
              </div>

              <hr />

              {selectedMessage.cosmic ? (
                <CosmicMessage communication={createCommunication(
                  selectedMessage.id, selectedMessage.body, selectedMessage.intention, "betu"
                )} />
              ) : (
                <div className="mail-body">
                  {selectedMessage.body}
                </div>
              )}

              {selectedMessage.cosmic && !selectedMessage.quiet && (
                <p className="mail-origin-error">
                  [ WARNING ] Sender exists outside
                  recognized mail infrastructure.
                </p>
              )}
            </>
          ) : (
            <div className="mail-empty">
              Select a message to read.
            </div>
          )}
        </section>
      </div>

      <footer className="mail-footer">
        <span>● Internal mail service online</span>
        <span>{messages.length} messages</span>
      </footer>
    </div>
  );
}

export default ConeMail;