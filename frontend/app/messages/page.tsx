 "use client";

import { useEffect, useState } from "react";
import { io, type Socket } from "socket.io-client";
import Sidebar from "../../components/Sidebar";
import { api, getToken, getUser } from "../../lib/api";

const SOCKET_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api").replace(/\/api\/?$/, "");

export default function Messages() {
  const [people, setPeople] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [msgs, setMsgs] = useState<any[]>([]);
  const [messageText, setMessageText] = useState("");
  const [error, setError] = useState("");
  const [loadingPeople, setLoadingPeople] = useState(true);
  const user = getUser();
  const userId = String(user?.id || user?._id || "");

  useEffect(() => {
    let active = true;
    setLoadingPeople(true);
    api("/users/contacts")
      .then((contacts) => {
        if (active) {
          setPeople(contacts);
          setError("");
        }
      })
      .catch((e: any) => active && setError(e?.message || "Could not load contacts."))
      .finally(() => active && setLoadingPeople(false));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!selected?._id) {
      setMsgs([]);
      return;
    }
    let active = true;
    setMsgs([]);
    api(`/messages/${selected._id}`)
      .then((messages) => active && setMsgs(messages))
      .catch((e: any) => active && setError(e?.message || "Could not load this conversation."));
    return () => { active = false; };
  }, [selected?._id]);

  // The backend emits message:new to the recipient's authenticated private room.
  useEffect(() => {
    const token = getToken();
    if (!token || !userId) return;
    const socket: Socket = io(SOCKET_URL, {
      auth: { token },
      transports: ["websocket", "polling"],
    });

    const receiveMessage = (message: any) => {
      const senderId = String(message.sender?._id || message.sender || "");
      const receiverId = String(message.receiver?._id || message.receiver || "");
      const otherId = senderId === userId ? receiverId : senderId;
      if (selected?._id && String(selected._id) === otherId) {
        setMsgs((current) => current.some((m) => m._id === message._id) ? current : [...current, message]);
      }
    };

    socket.on("message:new", receiveMessage);
    socket.on("connect_error", () => setError("Live messaging connection failed. Check that the backend is running, then refresh."));
    return () => {
      socket.off("message:new", receiveMessage);
      socket.disconnect();
    };
  }, [userId, selected?._id]);

  async function send() {
    if (!selected || !messageText.trim()) return;
    setError("");
    try {
      const sent = await api("/messages", {
        method: "POST",
        body: JSON.stringify({ receiver: selected._id, text: messageText.trim() }),
      });
      setMsgs((current) => current.some((m) => m._id === sent._id) ? current : [...current, sent]);
      setMessageText("");
    } catch (e: any) {
      setError(e?.message || "Message could not be sent.");
    }
  }

  return (
    <div className="layout">
      <Sidebar />
      <main className="main">
        <h1>Messages</h1>
        <p className="muted">Direct messaging between students and mentors. New messages appear live while both users are online.</p>
        {error && <div className="error" role="alert">{error}</div>}
        <div className="grid grid2">
          <div className="card">
            <h3>{user?.role === "mentor" ? "Students" : "Mentors"}</h3>
            {loadingPeople && <p className="muted">Loading contacts...</p>}
            {people.map((person) => (
              <button
                key={person._id}
                type="button"
                onClick={() => { setError(""); setSelected(person); }}
                style={{
                  display: "block",
                  width: "100%",
                  textAlign: "left",
                  padding: 12,
                  border: 0,
                  borderBottom: "1px solid var(--line)",
                  background: selected?._id === person._id ? "var(--surface, #f0f1ff)" : "transparent",
                  color: "inherit",
                  cursor: "pointer",
                }}
              >
                <b>{person.name}</b>
                <div className="muted">{person.role === "mentor" ? (person.jobTitle || person.company || "Mentor") : "Student"}</div>
              </button>
            ))}
            {!loadingPeople && people.length === 0 && <p className="muted">No contacts found yet.</p>}
          </div>
          <div className="card" style={{ minHeight: 450, display: "flex", flexDirection: "column" }}>
            <h3>{selected ? selected.name : "Select a person"}</h3>
            <div style={{ flex: 1, overflowY: "auto", padding: "10px 0" }} aria-live="polite">
              {msgs.map((message) => {
                const senderId = String(message.sender?._id || message.sender);
                const mine = senderId === userId;
                return (
                  <div key={message._id} style={{
                    padding: 10,
                    margin: "7px 0",
                    borderRadius: 10,
                    background: mine ? "var(--primary-soft, #eef0ff)" : "var(--surface, #f8fafc)",
                    marginLeft: mine ? "25%" : 0,
                    overflowWrap: "anywhere",
                  }}>
                    <div>{message.text}</div>
                    <small className="muted">{mine ? "You" : (message.sender?.name || selected?.name)} · {message.createdAt ? new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}</small>
                  </div>
                );
              })}
              {selected && msgs.length === 0 && <p className="muted">No messages yet. Say hello!</p>}
            </div>
            {selected && (
              <form onSubmit={(event) => { event.preventDefault(); void send(); }} style={{ display: "flex", gap: 8 }}>
                <input
                  className="input"
                  value={messageText}
                  onChange={(event) => setMessageText(event.target.value)}
                  placeholder="Type a message..."
                  aria-label="Message text"
                />
                <button className="btn" type="submit" disabled={!messageText.trim()}>Send</button>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
