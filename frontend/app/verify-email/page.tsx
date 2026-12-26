
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "../../lib/api";

export default function VerifyEmail() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const emailFromUrl = new URLSearchParams(
      window.location.search
    ).get("email");

    setEmail(emailFromUrl || "");
  }, []);

  async function verify(e: any) {
    e.preventDefault();

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const d = await api("/auth/verify-email", {
        method: "POST",
        body: JSON.stringify({ email, otp }),
      });

      setNotice(d.message || "Email verified successfully!");

      setTimeout(() => {
        router.push("/login");
      }, 900);
    } catch (x: any) {
      setError(x.message || "Verification failed");
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setError("");
    setNotice("");

    try {
      const d = await api("/auth/resend-verification", {
        method: "POST",
        body: JSON.stringify({ email }),
      });

      setNotice(d.message || "Verification code sent!");
    } catch (x: any) {
      setError(x.message || "Could not resend OTP");
    }
  }

  return (
    <main className="authShell">
      <div className="authCard">
        <div className="authMark">MB</div>

        <span className="eyebrow">ACCOUNT SECURITY</span>

        <h1>Verify your email</h1>

        <p className="muted">
          Enter the six-digit code sent to your email address.
          The code expires in 10 minutes.
        </p>

        {error && <div className="error">{error}</div>}
        {notice && <div className="notice">{notice}</div>}

        <form onSubmit={verify}>
          <label className="label">Email address</label>

          <input
            className="input"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <label className="label" style={{ marginTop: 15 }}>
            6-digit OTP
          </label>

          <input
            className="input otpInput"
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            value={otp}
            onChange={(e) =>
              setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
            }
            placeholder="000000"
          />

          <button
            className="btn authButton"
            disabled={busy || otp.length !== 6}
          >
            {busy ? "Verifying..." : "Verify email"}
          </button>
        </form>

        <button className="textButton" onClick={resend}>
          Resend verification code
        </button>

        <p className="muted authFoot">
          <Link href="/login">Back to sign in</Link>
        </p>
      </div>
    </main>
  );
}
