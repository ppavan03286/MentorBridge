"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  roomName: string;
  onLeave?: () => void;
};

declare global {
  interface Window {
    JitsiMeetExternalAPI?: new (
      domain: string,
      options: Record<string, unknown>
    ) => {
      dispose: () => void;
      addEventListener?: (event: string, callback: () => void) => void;
    };
  }
}

export default function VideoMeeting({ roomName, onLeave }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let api: { dispose: () => void; addEventListener?: (event: string, callback: () => void) => void } | undefined;
    let cancelled = false;
    let script: HTMLScriptElement | null = null;

    const startMeeting = () => {
      if (cancelled || !containerRef.current || !window.JitsiMeetExternalAPI) return;
      try {
        api = new window.JitsiMeetExternalAPI("meet.jit.si", {
          roomName,
          parentNode: containerRef.current,
          width: "100%",
          height: 620,
          configOverwrite: {
            prejoinPageEnabled: true,
            startWithAudioMuted: false,
            startWithVideoMuted: false,
          },
          interfaceConfigOverwrite: {
            TOOLBAR_BUTTONS: [
              "microphone", "camera", "desktop", "chat", "raisehand",
              "tileview", "fullscreen", "hangup",
            ],
          },
        });
        api.addEventListener?.("readyToClose", () => onLeave?.());
      } catch {
        setError("The video meeting could not be started. Check your internet connection and try again.");
      }
    };

    if (window.JitsiMeetExternalAPI) {
      startMeeting();
    } else {
      script = document.createElement("script");
      script.src = "https://meet.jit.si/external_api.js";
      script.async = true;
      script.onload = startMeeting;
      script.onerror = () => setError("Unable to load the video service. Please check your internet connection.");
      document.head.appendChild(script);
    }

    return () => {
      cancelled = true;
      api?.dispose();
      // Do not remove a shared script while another meeting component may use it.
    };
  }, [roomName, onLeave]);

  return (
    <section className="card">
      <div className="titleRow">
        <div>
          <h2 style={{ margin: 0 }}>Live mentoring session</h2>
          <p className="muted" style={{ marginBottom: 0 }}>
            Allow camera and microphone access when your browser asks.
          </p>
        </div>
      </div>
      {error ? (
        <div className="error" role="alert">{error}</div>
      ) : (
        <div ref={containerRef} style={{ width: "100%", minHeight: 420, overflow: "hidden", borderRadius: 12 }} />
      )}
      <p className="muted" style={{ fontSize: 13 }}>
        Use the meeting controls to mute your microphone, turn your camera on or off, share your screen, or leave.
      </p>
    </section>
  );
}
