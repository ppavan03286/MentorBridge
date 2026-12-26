"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Sidebar from "../../components/Sidebar";
import { api, getUser } from "../../lib/api";

type Person = { _id: string; name: string; jobTitle?: string; company?: string };
type SessionItem = {
  _id: string;
  student?: Person;
  mentor?: Person;
  date: string;
  duration: number;
  topic?: string;
  status: "pending" | "scheduled" | "completed" | "cancelled";
};

function toLocalDateTimeValue(date: Date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function joinWindow(session: SessionItem, now = Date.now()) {
  if (session.status !== "scheduled") return false;
  const start = new Date(session.date).getTime();
  const end = start + Number(session.duration || 30) * 60_000;
  return now >= start - 5 * 60_000 && now < end;
}

function sessionEnded(session: SessionItem, now = Date.now()) {
  return now >= new Date(session.date).getTime() + Number(session.duration || 30) * 60_000;
}

export default function Sessions() {
  const router = useRouter();
  const [items, setItems] = useState<SessionItem[]>([]);
  const [mentors, setMentors] = useState<Person[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const user = getUser();

  const load = useCallback(async () => {
    setError("");
    try {
      const sessions = await api("/sessions/mine");
      setItems(sessions);
    } catch (e: any) {
      setError(e?.message || "Could not load your sessions.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!getUser()) {
      router.replace("/login");
      return;
    }
    load();
    if (user?.role === "student") {
      api("/users/mentors")
        .then(setMentors)
        .catch((e: any) => setError(e?.message || "Could not load mentors."));
    }
  }, [load, router, user?.role]);

  async function book(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = event.currentTarget;
    const formData = new FormData(form);
    try {
      await api("/sessions", {
        method: "POST",
        body: JSON.stringify({
          mentor: formData.get("mentor"),
          date: formData.get("date"),
          topic: formData.get("topic"),
          duration: Number(formData.get("duration")),
        }),
      });
      form.reset();
      await load();
    } catch (e: any) {
      setError(e?.message || "Could not book the session.");
    } finally {
      setBusy(false);
    }
  }

  async function completeSession(id: string) {
    try {
      await api(`/sessions/${id}/complete`, { method: "POST" });
      await load();
    } catch (e: any) {
      setError(e?.message || "Could not mark the session complete.");
    }
  }

  async function respondToBooking(id: string, status: "scheduled" | "cancelled") {
    try {
      setError("");
      await api(`/sessions/${id}/respond`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await load();
    } catch (e: any) {
      setError(e?.message || "Could not update this booking.");
    }
  }

  return (
    <div className="layout">
      <Sidebar />
      <main className="main">
        <div className="titleRow">
          <div>
            <h1>Sessions</h1>
            <p className="muted">Schedule mentorship sessions and join a live video call at the right time.</p>
          </div>
        </div>

        {error && <div className="error" role="alert">{error}</div>}

        {user?.role === "student" && (
          <form className="card formgrid" onSubmit={book} style={{ margin: "20px 0 28px" }}>
            <div className="full">
              <h2 style={{ margin: "0 0 4px" }}>Book a session</h2>
              <p className="muted" style={{ marginTop: 0 }}>A unique video room is created automatically for each booking.</p>
            </div>
            <div className="full">
              <label className="label" htmlFor="mentor">Mentor</label>
              <select className="select" id="mentor" name="mentor" required defaultValue="">
                <option value="" disabled>Select mentor</option>
                {mentors.map((mentor) => (
                  <option key={mentor._id} value={mentor._id}>
                    {mentor.name} — {mentor.jobTitle || "Mentor"}{mentor.company ? `, ${mentor.company}` : ""}
                  </option>
                ))}
              </select>
              {mentors.length === 0 && <small className="muted">If no mentors appear, register or sign in with a mentor account first.</small>}
            </div>
            <div>
              <label className="label" htmlFor="date">Date &amp; time</label>
              <input className="input" id="date" type="datetime-local" name="date" min={toLocalDateTimeValue(new Date(Date.now() + 60_000))} required />
            </div>
            <div>
              <label className="label" htmlFor="duration">Duration (minutes)</label>
              <select className="select" id="duration" name="duration" defaultValue="30">
                <option value="15">15 minutes</option>
                <option value="30">30 minutes</option>
                <option value="45">45 minutes</option>
                <option value="60">60 minutes</option>
                <option value="90">90 minutes</option>
                <option value="120">120 minutes</option>
              </select>
            </div>
            <div className="full">
              <label className="label" htmlFor="topic">Topic</label>
              <input className="input" id="topic" name="topic" maxLength={200} placeholder="Python roadmap / Career guidance" />
            </div>
            <button className="btn full" type="submit" disabled={busy}>
              {busy ? "Booking…" : "Book Session"}
            </button>
          </form>
        )}

        <div className="titleRow">
          <div>
            <h2 style={{ marginBottom: 4 }}>Your sessions</h2>
            <p className="muted" style={{ marginTop: 0 }}>Join opens 5 minutes before the scheduled start time.</p>
          </div>
          <button className="btn ghost" type="button" onClick={load}>Refresh</button>
        </div>

        {loading ? <div className="card empty">Loading sessions…</div> : items.length === 0 ? (
          <div className="card empty">No sessions scheduled yet.</div>
        ) : (
          <div className="grid grid2">
            {items.map((session) => {
              const canJoin = joinWindow(session, now);
              const ended = sessionEnded(session, now);
              return (
                <article className="card" key={session._id}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "start" }}>
                    <h3 style={{ marginTop: 0 }}>{session.topic || "Mentorship Session"}</h3>
                    <span className="tag">{session.status}</span>
                  </div>
                  <p className="muted">{new Date(session.date).toLocaleString()}</p>
                  <p>{user?.role === "mentor" ? "Student" : "Mentor"}: <b>{user?.role === "mentor" ? session.student?.name || "Student" : session.mentor?.name || "Mentor"}</b></p>
                  <p><span className="tag">{session.duration} min</span></p>
                  {user?.role === "mentor" && session.status === "pending" && (
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button className="btn" type="button" onClick={() => respondToBooking(session._id, "scheduled")}>Accept booking</button>
                      <button className="btn danger" type="button" onClick={() => respondToBooking(session._id, "cancelled")}>Decline</button>
                    </div>
                  )}
                  {session.status === "pending" && user?.role === "student" && (
                    <p className="muted">Waiting for the mentor to accept this booking.</p>
                  )}
                  {session.status === "scheduled" && canJoin && (
                    <Link className="btn" href={`/sessions/${session._id}`}>Join Video Call</Link>
                  )}
                  {session.status === "scheduled" && !canJoin && !ended && (
                    <button className="btn ghost" type="button" disabled>Join opens 5 minutes before</button>
                  )}
                  {session.status === "scheduled" && ended && (
                    <button className="btn secondary" type="button" onClick={() => completeSession(session._id)}>Mark as completed</button>
                  )}
                  {session.status === "completed" && <span className="muted">This session is completed.</span>}
                  {session.status === "cancelled" && <span className="muted">This session was cancelled.</span>}
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
