import nodemailer from "nodemailer";

let transporter;
function getTransporter() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    throw new Error("Email service is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and MAIL_FROM in backend/.env.");
  }
  if (!transporter) transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE || "false") === "true",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transporter;
}
export async function sendOtpEmail({ to, name, otp, purpose }) {
  const subject = purpose === "verify" ? "Verify your MentorBridge email" : "Reset your MentorBridge password";
  await getTransporter().sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to,
    subject,
    text: `Hi ${name || "there"}, your MentorBridge verification code is ${otp}. It expires in 10 minutes. If you did not request this, ignore this email.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:28px;border:1px solid #e5e7eb;border-radius:16px"><h2 style="color:#5556c9">MentorBridge</h2><p>Hi ${String(name || "there").replace(/[<>]/g,"")},</p><p>Your one-time verification code is:</p><div style="font-size:32px;font-weight:700;letter-spacing:8px;padding:18px;background:#f2f1ff;border-radius:12px;text-align:center">${otp}</div><p>This code expires in 10 minutes. Never share it with anyone.</p></div>`
  });
}
