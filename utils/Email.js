import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  Verification_Email_Template,
  Welcome_Email_Template,
  Reset_Password_Email_Template,
  Password_Change_Success_Template,
  Reset_Password_OTP_Template,
  Login_Alert_Email_Template,
  New_Device_Alert_Email_Template,
  Account_Deleted_Email_Template,
  renderEmailTemplate,
  stripHTMLToText,
} from "./EmailTemplate.js";
import { resend, transporter } from "./Email.config.js";
import { dashboardUrl } from "../consts.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const AISA_LOGO_PATH = path.join(__dirname, "../assets/aisa-logo.png");
const AISA_LOGO_BUFFER = fs.existsSync(AISA_LOGO_PATH)
  ? fs.readFileSync(AISA_LOGO_PATH)
  : null;

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getSenderAddress(displayName = "AISA™") {
  const emailAddr = (process.env.EMAIL || "verification@ai-mall.in").trim();
  return `${displayName} <${emailAddr}>`;
}

async function sendBrandedEmail({
  to,
  subject,
  html,
  replyTo,
  senderName = "AISA™",
  throwOnError = false,
}) {
  const from = getSenderAddress(senderName);
  const recipients = Array.isArray(to) ? to : [to];
  const resendAttachments = AISA_LOGO_BUFFER
    ? [
        {
          filename: "aisa-logo.png",
          content: AISA_LOGO_BUFFER,
          contentId: "aisa-logo",
        },
      ]
    : undefined;

  let lastError = null;

  if (process.env.RESEND_API_KEY) {
    try {
      const response = await resend.emails.send({
        from,
        to: recipients,
        subject,
        html,
        text: stripHTMLToText(html),
        replyTo: replyTo || undefined,
        attachments: resendAttachments,
      });

      if (response?.error) {
        lastError = new Error(
          response.error.message || JSON.stringify(response.error)
        );
        console.warn("[Email] Resend API returned error:", lastError.message);
      } else {
        console.log(`[Email] Sent "${subject}" via Resend to ${recipients.join(", ")}:`, response?.data?.id || "ok");
        return response;
      }
    } catch (err) {
      lastError = err;
      console.warn("[Email] Resend throw:", err?.message || err);
    }
  }

  if (transporter) {
    try {
      const info = await transporter.sendMail({
        from,
        to: recipients.join(", "),
        subject,
        html,
        text: stripHTMLToText(html),
        replyTo: replyTo || undefined,
        attachments: AISA_LOGO_BUFFER
          ? [
              {
                filename: "aisa-logo.png",
                content: AISA_LOGO_BUFFER,
                cid: "aisa-logo",
              },
            ]
          : undefined,
      });
      console.log(`[Email] Sent "${subject}" via SMTP to ${recipients.join(", ")}:`, info?.messageId || "ok");
      return info;
    } catch (smtpErr) {
      lastError = smtpErr;
      console.warn("[Email] SMTP send error:", smtpErr?.message || smtpErr);
    }
  }

  if (!process.env.RESEND_API_KEY && !transporter) {
    console.warn(`⚠️ No email provider configured. Skipped "${subject}" to ${recipients.join(", ")}`);
  }

  if (throwOnError && lastError) {
    throw lastError;
  }
  return null;
}

export const sendVerificationEmail = async (email, name, verificationCode) => {
  const html = renderEmailTemplate(Verification_Email_Template, {
    name: escapeHtml(name || "User"),
    verificationCode: escapeHtml(verificationCode),
  });
  return sendBrandedEmail({
    to: email,
    subject: "Verify Your Email — AISA™",
    html,
  });
};

export const welcomeEmail = async (name, email) => {
  const html = renderEmailTemplate(Welcome_Email_Template, {
    name: escapeHtml(name || "User"),
    dashboardUrl: escapeHtml(dashboardUrl),
  });
  return sendBrandedEmail({
    to: email,
    subject: `Welcome to AISA™, ${name || "Friend"}!`,
    html,
  });
};

export const sendResetPasswordEmail = async (email, name, resetUrl) => {
  const html = renderEmailTemplate(Reset_Password_Email_Template, {
    name: escapeHtml(name || "User"),
    resetUrl: escapeHtml(resetUrl),
  });
  return sendBrandedEmail({
    to: email,
    subject: "Reset Your Password — AISA™",
    html,
  });
};

export const sendResetPasswordOTP = async (email, name, otpCode) => {
  const html = renderEmailTemplate(Reset_Password_OTP_Template, {
    name: escapeHtml(name || "User"),
    otpCode: escapeHtml(otpCode),
  });
  return sendBrandedEmail({
    to: email,
    subject: "Your Password Reset OTP — AISA™",
    html,
    throwOnError: true,
  });
};

export const sendPasswordChangeSuccessEmail = async (email, name) => {
  const html = renderEmailTemplate(Password_Change_Success_Template, {
    name: escapeHtml(name || "User"),
  });
  return sendBrandedEmail({
    to: email,
    subject: "Password Updated Successfully — AISA™",
    html,
  });
};

export const sendLoginAlertEmail = async (
  email,
  name,
  { deviceLabel = "Unknown Device", ip = "Unavailable", timestamp } = {}
) => {
  const timeText = timestamp || new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) + " IST";
  const html = renderEmailTemplate(Login_Alert_Email_Template, {
    name: escapeHtml(name || "User"),
    deviceLabel: escapeHtml(deviceLabel),
    ip: escapeHtml(ip || "Unavailable"),
    timestamp: escapeHtml(timeText),
  });
  return sendBrandedEmail({
    to: email,
    subject: "New Sign-In to Your AISA™ Account",
    html,
  });
};

export const sendNewDeviceAlertEmail = async (
  email,
  name,
  { deviceLabel = "New Device", ip = "Unavailable", timestamp } = {}
) => {
  const timeText = timestamp || new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) + " IST";
  const html = renderEmailTemplate(New_Device_Alert_Email_Template, {
    name: escapeHtml(name || "User"),
    deviceLabel: escapeHtml(deviceLabel),
    ip: escapeHtml(ip || "Unavailable"),
    timestamp: escapeHtml(timeText),
  });
  return sendBrandedEmail({
    to: email,
    subject: "New Device Sign-In Alert — AISA™",
    html,
  });
};

export const sendAccountDeletedEmail = async (email, name, timestamp) => {
  const timeText =
    timestamp ||
    new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) + " IST";
  const html = renderEmailTemplate(Account_Deleted_Email_Template, {
    name: escapeHtml(name || "User"),
    email: escapeHtml(email || ""),
    timestamp: escapeHtml(timeText),
  });
  return sendBrandedEmail({
    to: email,
    subject: "Your AISA™ Account Has Been Deleted",
    html,
  });
};

export const sendFeedbackEmail = async (feedback) => {
  const isUp = feedback.type === "thumbs_up";
  const recipient =
    process.env.FEEDBACK_EMAIL ||
    process.env.SUPPORT_EMAIL ||
    "ai.mall@uwo24.com";
  const ratingLabel = isUp
    ? "👍 Good (User liked this response)"
    : "👎 Bad (User disliked this response)";
  const userName = feedback.userName || "App User";
  const userEmail = feedback.userEmail || "";
  const promptPreview = feedback.prompt
    ? String(feedback.prompt).slice(0, 800)
    : "";
  const responsePreview = feedback.responseText
    ? String(feedback.responseText).slice(0, 1500)
    : "";

  const html = `
    <div style="font-family:sans-serif;padding:20px;background:#F3EEFF;border-radius:12px;">
      <div style="background:#FFFFFF;padding:22px;border:1px solid #DDD6FE;border-radius:12px;">
        <h2 style="color:${isUp ? "#10b981" : "#ef4444"};margin-top:0;">${ratingLabel}</h2>
        <p><strong>User:</strong> ${escapeHtml(userName)}${userEmail ? ` (${escapeHtml(userEmail)})` : ""}</p>
        <p><strong>Session ID:</strong> ${escapeHtml(feedback.sessionId)}</p>
        <p><strong>Message ID:</strong> ${escapeHtml(feedback.messageId)}</p>
        ${feedback.categories?.length ? `<p><strong>Categories:</strong> ${escapeHtml(feedback.categories.join(", "))}</p>` : ""}
        ${feedback.details ? `<p><strong>Details:</strong> ${escapeHtml(feedback.details)}</p>` : ""}
        ${
          promptPreview
            ? `<div style="margin:14px 0;"><p style="margin:0 0 6px;"><strong>User Prompt:</strong></p><blockquote style="background:#F5F3FF;padding:12px;border-left:4px solid #6D4AFF;margin:0;color:#1E1B3A;">${escapeHtml(promptPreview).replace(/\n/g, "<br />")}</blockquote></div>`
            : ""
        }
        ${
          responsePreview
            ? `<div style="margin:14px 0;"><p style="margin:0 0 6px;"><strong>AI Response Rated:</strong></p><blockquote style="background:#F8FAFC;padding:12px;border-left:4px solid ${isUp ? "#10b981" : "#ef4444"};margin:0;color:#1E293B;">${escapeHtml(responsePreview).replace(/\n/g, "<br />")}</blockquote></div>`
            : ""
        }
        <hr style="border:none;border-top:1px solid #EDE9FE;margin:16px 0;" />
        <p style="font-size:12px;color:#64748B;margin-bottom:0;">Generated by AISA™ Feedback System</p>
      </div>
    </div>
  `;
  return sendBrandedEmail({
    to: recipient,
    replyTo: userEmail || undefined,
    subject: `[AISA™ Feedback] ${isUp ? "👍 Good Response" : "👎 Bad Response"} — ${userName}`,
    html,
    senderName: "AISA™ Feedback",
  });
};

export const sendResetPasswordOTPEmail = sendResetPasswordOTP;
export const sendPasswordResetSuccessEmail = sendPasswordChangeSuccessEmail;

export const sendSupportTicketEmail = async (data) => {
  const recipient = process.env.SUPPORT_EMAIL || "ai.mall@uwo24.com";
  const html = `
    <div style="font-family:sans-serif;padding:20px;background:#F3EEFF;border-radius:12px;">
      <div style="background:#FFFFFF;padding:20px;border:1px solid #DDD6FE;border-radius:12px;">
        <h2 style="color:#5B46F6;margin-top:0;">New AISA™ Support Ticket</h2>
        <p><strong>Ticket ID:</strong> ${escapeHtml(data.ticketId || "N/A")}</p>
        <p><strong>From Name:</strong> ${escapeHtml(data.senderName || "App User")}</p>
        <p><strong>From Email:</strong> ${escapeHtml(data.email)}</p>
        <p><strong>Issue Type:</strong> ${escapeHtml(data.issueType)}</p>
        <p><strong>Subject:</strong> ${escapeHtml(data.subject || data.issueType)}</p>
        <p><strong>Message:</strong></p>
        <blockquote style="background:#F5F3FF;padding:12px;border-left:4px solid #6D4AFF;margin:8px 0;">
          ${escapeHtml(data.message).replace(/\n/g, "<br />")}
        </blockquote>
      </div>
    </div>
  `;
  return sendBrandedEmail({
    to: recipient,
    replyTo: data.email || undefined,
    subject: `[AISA™ Support] ${data.issueType || "General Inquiry"}`,
    html,
    senderName: "AISA™ Support",
  });
};

export const sendContactAdminEmail = async (data) => {
  const html = `
    <div style="font-family:sans-serif;padding:20px;background:#F3EEFF;border-radius:12px;">
      <div style="background:#FFFFFF;padding:20px;border:1px solid #DDD6FE;border-radius:12px;">
        <h2 style="color:#5B46F6;margin-top:0;">New Vendor Inquiry</h2>
        <p><strong>Name:</strong> ${escapeHtml(data.name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(data.email)}</p>
        <p><strong>Subject:</strong> ${escapeHtml(data.subject)}</p>
        <p><strong>Message:</strong></p>
        <blockquote style="background:#F5F3FF;padding:12px;border-left:4px solid #6D4AFF;margin:8px 0;">
          ${escapeHtml(data.message)}
        </blockquote>
      </div>
    </div>
  `;
  return sendBrandedEmail({
    to: "admin@uwo24.com",
    subject: `AISA™ Vendor Contact: ${data.subject}`,
    html,
    senderName: "AISA™",
  });
};
