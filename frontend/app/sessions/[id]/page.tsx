"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import Sidebar from "../../../components/Sidebar";
import VideoMeeting from "../../../components/VideoMeeting";
import { api, getUser } from "../../../lib/api";

type Meeting = {
  sessionId: string;
  roomName: string;
  scheduledAt: string;
  duration: number;
  topic: string;
};

export default function SessionMeetingPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadMeeting = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (!getUser()) {
        router.replace("/login");
        return;
      }
      const data = await api(`/sessions/${params.id}/meeting`);
      setMeeting(data);
    } catch (e: any) {
      setError(e?.message || "Unable to join this session.");
    } finally {
      setLoading(false);
    }
  }, [params.id, router]);

  useEffect(() => {
    loadMeeting();
  }, [loadMeeting]);

  const leaveMeeting = useCallback(() => {
    router.push("/sessions");
  }, [router]);

  return (
    <div className="layout">
      <Sidebar />
      <main className="main">
        <div className="titleRow">
          <div>
            <h1>MentorBridge Video Session</h1>
            <p className="muted">Connect with your mentor in real time.</p>
          </div>
          <Link className="btn ghost" href="/sessions">Back to sessions</Link>
        </div>

        {loading && <div className="card empty">Checking your session and preparing the meeting…</div>}
        {!loading && error && (
          <div className="card">
            <div className="error" role="alert">{error}</div>
            <p className="muted">
              You can join from 5 minutes before the scheduled start time until the session duration ends.
              Only the booked student and mentor can request access through MentorBridge.
            </p>
            <button className="btn" onClick={loadMeeting}>Try again</button>{" "}
            <Link className="btn ghost" href="/sessions">Return to sessions</Link>
          </div>
        )}
        {!loading && meeting && (
          <>
            <div className="card" style={{ marginBottom: 18 }}>
              <h2 style={{ marginTop: 0 }}>{meeting.topic || "Mentorship Session"}</h2>
              <p className="muted">
                Scheduled for {new Date(meeting.scheduledAt).toLocaleString()} · {meeting.duration} minutes
              </p>
            </div>
            <VideoMeeting roomName={meeting.roomName} onLeave={leaveMeeting} />
          </>
        )}
      </main>
    </div>
  );
}
