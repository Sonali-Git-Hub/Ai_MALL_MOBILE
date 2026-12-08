import crypto from "crypto";
import { sendLoginAlertEmail, sendNewDeviceAlertEmail } from "./Email.js";

function parseDeviceLabel(req) {
  const explicitLabel = req.headers["x-device-label"];
  if (typeof explicitLabel === "string" && explicitLabel.trim()) {
    return explicitLabel.trim().slice(0, 80);
  }

  const ua = String(req.headers["user-agent"] || "").trim();
  const fp = String(req.headers["x-device-fingerprint"] || "").trim();

  if (fp.startsWith("aimall-android-")) return "AISA Android App";
  if (fp.startsWith("aimall-ios-")) return "AISA iOS App";
  if (fp.startsWith("aimall-web-")) return "Web Browser";

  if (/android/i.test(ua)) return "Android Device";
  if (/iphone|ipad|ipod/i.test(ua)) return "iOS Device";
  if (/windows/i.test(ua)) return "Windows Browser";
  if (/macintosh|mac os/i.test(ua)) return "Mac Browser";
  if (/linux/i.test(ua)) return "Linux Browser";
  if (ua) return ua.slice(0, 60);
  return "Unknown Device";
}

function extractClientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  const raw =
    typeof forwarded === "string" && forwarded.trim()
      ? forwarded.split(",")[0].trim()
      : req.ip || req.socket?.remoteAddress || "";
  return String(raw).replace(/^::ffff:/, "") || "Unavailable";
}

export function extractDeviceInfo(req) {
  const explicitFp = String(req.headers["x-device-fingerprint"] || "").trim();
  const ua = String(req.headers["user-agent"] || "").trim();
  const ip = extractClientIp(req);
  const fingerprint =
    explicitFp ||
    `ua-${crypto.createHash("sha1").update(`${ua}|${ip}`).digest("hex").slice(0, 16)}`;

  return {
    fingerprint,
    hasExplicitFingerprint: Boolean(explicitFp),
    deviceLabel: parseDeviceLabel(req),
    ip,
    timestamp:
      new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) + " IST",
  };
}

/**
 * Tracks a user's device fingerprint and dispatches either a standard login
 * confirmation email or a highlighted New Device Sign-In Alert when the
 * account is accessed from another device.
 */
export async function recordDeviceAndNotify(
  user,
  req,
  { isSignup = false, onlyIfNewDevice = false } = {}
) {
  if (!user || !user.email) return;

  const info = extractDeviceInfo(req);
  const list = Array.isArray(user.knownDevices) ? user.knownDevices : [];
  const hadPriorDevices = list.length > 0;
  const existingIdx = list.findIndex((d) => d.fingerprint === info.fingerprint);
  const isNewDevice = existingIdx === -1;

  if (onlyIfNewDevice && (!info.hasExplicitFingerprint || !hadPriorDevices || !isNewDevice)) {
    return;
  }

  const now = new Date();
  if (existingIdx >= 0) {
    list[existingIdx].lastSeen = now;
    list[existingIdx].label = info.deviceLabel;
    list[existingIdx].ip = info.ip;
  } else {
    list.push({
      fingerprint: info.fingerprint,
      label: info.deviceLabel,
      ip: info.ip,
      firstSeen: now,
      lastSeen: now,
    });
    if (list.length > 20) {
      list.splice(0, list.length - 20);
    }
  }

  user.knownDevices = list;
  await user.save();

  if (isSignup) return;

  if (hadPriorDevices && isNewDevice) {
    void sendNewDeviceAlertEmail(user.email, user.name, info).catch((err) =>
      console.warn("[DeviceTrack] New device email failed:", err?.message || err)
    );
  } else if (!onlyIfNewDevice) {
    void sendLoginAlertEmail(user.email, user.name, info).catch((err) =>
      console.warn("[DeviceTrack] Login alert email failed:", err?.message || err)
    );
  }
}

