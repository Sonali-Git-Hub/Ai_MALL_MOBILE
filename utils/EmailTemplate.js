const AISA_EMAIL_YEAR = new Date().getFullYear();

function wrapAisaEmail({ title, heading, subtitle, bodyHtml, headerGradient = 'linear-gradient(135deg, #5B46F6 0%, #7C3AED 100%)' }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background-color:#F3EEFF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;color:#1E1B4B;line-height:1.6;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F3EEFF;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#FFFFFF;border-radius:20px;overflow:hidden;border:1.5px solid #DDD6FE;box-shadow:0 12px 30px rgba(91,70,246,0.12);">
          <tr>
            <td align="center" style="background:${headerGradient};padding:28px 24px 24px;color:#FFFFFF;">
              <img src="cid:aisa-logo" alt="AISA™" width="56" height="56" style="display:block;margin:0 auto 10px;border:0;" />
              <div style="font-size:13px;font-weight:800;letter-spacing:1.4px;text-transform:uppercase;opacity:0.95;margin-bottom:6px;">
                AISA<sup style="font-size:9px;vertical-align:super;">TM</sup>
              </div>
              <h1 style="margin:0;font-size:23px;font-weight:800;color:#FFFFFF;line-height:1.25;">${heading}</h1>
              ${subtitle ? `<p style="margin:6px 0 0;font-size:14px;color:#EDE9FE;">${subtitle}</p>` : ''}
            </td>
          </tr>
          <tr>
            <td style="padding:28px 26px;color:#312E59;font-size:15px;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td align="center" style="background-color:#FAF8FF;padding:18px 22px;border-top:1px solid #EDE9FE;color:#64748B;font-size:12px;">
              <p style="margin:0 0 4px;"><strong style="color:#4F46E5;">AISA™</strong> — Your Intelligent AI Assistant</p>
              <p style="margin:0;">&copy; ${AISA_EMAIL_YEAR} AISA™. All rights reserved.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export const Verification_Email_Template = wrapAisaEmail({
  title: 'Verify Your Email - AISA™',
  heading: 'Verify Your Email',
  subtitle: 'Complete your AISA™ account registration',
  bodyHtml: `
    <p style="margin:0 0 14px;font-size:16px;color:#1E1B4B;">Hello <strong>{name}</strong>,</p>
    <p style="margin:0 0 18px;color:#475569;">
      Thank you for creating an account with <strong>AISA™</strong>. Use the verification code below to confirm your email address:
    </p>
    <div style="margin:22px 0;padding:18px;background-color:#F5F3FF;border:2px dashed #6D4AFF;border-radius:14px;text-align:center;">
      <span style="font-size:32px;font-weight:800;letter-spacing:6px;color:#5B46F6;font-family:'Courier New',monospace;">{verificationCode}</span>
    </div>
    <div style="background-color:#FAF5FF;border-left:4px solid #7C3AED;padding:12px 14px;border-radius:6px;margin:18px 0;font-size:13.5px;color:#4B5563;">
      This verification code expires in <strong>15 minutes</strong>.
    </div>
    <p style="margin:16px 0 0;font-size:13px;color:#64748B;">
      If you did not sign up for AISA™, you can safely ignore this email.
    </p>
  `,
});

export const Welcome_Email_Template = wrapAisaEmail({
  title: 'Welcome to AISA™',
  heading: 'Welcome to AISA™',
  subtitle: 'Your Intelligent AI Assistant is Ready',
  bodyHtml: `
    <p style="margin:0 0 14px;font-size:16px;color:#1E1B4B;">Hello <strong>{name}</strong>,</p>
    <p style="margin:0 0 18px;color:#475569;">
      Your <strong>AISA™</strong> account is verified and ready! Start chatting, analyzing photos and documents, using live voice commands, and exploring specialized AI assistants.
    </p>
    <div style="background-color:#F5F3FF;border:1px solid #DDD6FE;border-radius:14px;padding:16px 18px;margin:18px 0;">
      <p style="margin:0 0 10px;font-weight:700;color:#5B46F6;">What you can do with AISA™:</p>
      <ul style="margin:0;padding-left:18px;color:#475569;font-size:14px;">
        <li style="margin-bottom:6px;">Ask questions, brainstorm ideas, and write faster with AI chat.</li>
        <li style="margin-bottom:6px;">Upload images or documents directly for instant analysis.</li>
        <li>Use live voice input and manage reminders seamlessly.</li>
      </ul>
    </div>
    <div style="text-align:center;margin:24px 0 8px;">
      <a href="{dashboardUrl}" style="display:inline-block;padding:13px 28px;background:linear-gradient(135deg,#5B46F6 0%,#7C3AED 100%);color:#FFFFFF;text-decoration:none;border-radius:12px;font-weight:700;font-size:15px;">Open AISA™</a>
    </div>
  `,
});

export const Reset_Password_OTP_Template = wrapAisaEmail({
  title: 'Reset Your Password - AISA™',
  heading: 'Reset Your Password',
  subtitle: 'One-Time Password (OTP)',
  bodyHtml: `
    <p style="margin:0 0 14px;font-size:16px;color:#1E1B4B;">Hello <strong>{name}</strong>,</p>
    <p style="margin:0 0 18px;color:#475569;">
      We received a request to reset the password for your <strong>AISA™</strong> account. Enter this OTP code in the app to continue:
    </p>
    <div style="margin:22px 0;padding:18px;background-color:#F5F3FF;border:2px dashed #6D4AFF;border-radius:14px;text-align:center;">
      <span style="font-size:32px;font-weight:800;letter-spacing:6px;color:#5B46F6;font-family:'Courier New',monospace;">{otpCode}</span>
    </div>
    <div style="background-color:#FAF5FF;border-left:4px solid #7C3AED;padding:12px 14px;border-radius:6px;margin:18px 0;font-size:13.5px;color:#4B5563;">
      This OTP expires in <strong>10 minutes</strong>. If you didn't request a password reset, please ignore this email.
    </div>
  `,
});

export const Reset_Password_Email_Template = wrapAisaEmail({
  title: 'Reset Your Password - AISA™',
  heading: 'Reset Your Password',
  subtitle: 'Password Recovery Request',
  bodyHtml: `
    <p style="margin:0 0 14px;font-size:16px;color:#1E1B4B;">Hello <strong>{name}</strong>,</p>
    <p style="margin:0 0 18px;color:#475569;">
      Click the button below to choose a new password for your <strong>AISA™</strong> account:
    </p>
    <div style="text-align:center;margin:24px 0;">
      <a href="{resetUrl}" style="display:inline-block;padding:13px 28px;background:linear-gradient(135deg,#5B46F6 0%,#7C3AED 100%);color:#FFFFFF;text-decoration:none;border-radius:12px;font-weight:700;font-size:15px;">Reset Password</a>
    </div>
    <p style="margin:0;font-size:13px;color:#64748B;">
      If you did not request a password reset, you can safely disregard this message.
    </p>
  `,
});

export const Password_Change_Success_Template = wrapAisaEmail({
  title: 'Password Updated - AISA™',
  heading: 'Password Updated',
  subtitle: 'Account Security Confirmation',
  bodyHtml: `
    <p style="margin:0 0 14px;font-size:16px;color:#1E1B4B;">Hello <strong>{name}</strong>,</p>
    <p style="margin:0 0 16px;color:#475569;">
      Your <strong>AISA™</strong> account password has been successfully updated.
    </p>
    <div style="background-color:#F5F3FF;border-left:4px solid #6D4AFF;padding:12px 14px;border-radius:6px;font-size:13.5px;color:#4B5563;">
      If you did not make this change, please reset your password immediately or contact AISA™ support.
    </div>
  `,
});

export const Login_Alert_Email_Template = wrapAisaEmail({
  title: 'Sign-In Activity - AISA™',
  heading: 'New Sign-In to AISA™',
  subtitle: 'Account Activity Notification',
  bodyHtml: `
    <p style="margin:0 0 14px;font-size:16px;color:#1E1B4B;">Hello <strong>{name}</strong>,</p>
    <p style="margin:0 0 16px;color:#475569;">
      Your <strong>AISA™</strong> account was just signed in. Here are the sign-in details:
    </p>
    <div style="background-color:#F5F3FF;border:1px solid #DDD6FE;border-radius:14px;padding:14px 16px;margin:16px 0;font-size:14px;color:#312E59;">
      <p style="margin:0 0 6px;"><strong>Device:</strong> {deviceLabel}</p>
      <p style="margin:0 0 6px;"><strong>IP Address:</strong> {ip}</p>
      <p style="margin:0;"><strong>Time:</strong> {timestamp}</p>
    </div>
    <p style="margin:0;font-size:13px;color:#64748B;">
      If this was you, no further action is needed. If you didn't sign in, please reset your password right away.
    </p>
  `,
});

export const New_Device_Alert_Email_Template = wrapAisaEmail({
  title: 'New Device Sign-In Alert - AISA™',
  heading: 'New Device Sign-In Detected',
  subtitle: 'Security Alert for Your AISA™ Account',
  headerGradient: 'linear-gradient(135deg, #4F46E5 0%, #9333EA 100%)',
  bodyHtml: `
    <p style="margin:0 0 14px;font-size:16px;color:#1E1B4B;">Hello <strong>{name}</strong>,</p>
    <p style="margin:0 0 16px;color:#475569;">
      Your <strong>AISA™</strong> account was just opened on a <strong>new or unrecognized device</strong>:
    </p>
    <div style="background-color:#FAF5FF;border:1.5px solid #C4B5FD;border-radius:14px;padding:14px 16px;margin:16px 0;font-size:14px;color:#312E59;">
      <p style="margin:0 0 6px;"><strong>Device:</strong> {deviceLabel}</p>
      <p style="margin:0 0 6px;"><strong>IP Address:</strong> {ip}</p>
      <p style="margin:0;"><strong>Time:</strong> {timestamp}</p>
    </div>
    <div style="background-color:#FEF2F2;border-left:4px solid #EF4444;padding:12px 14px;border-radius:6px;margin:16px 0 0;font-size:13.5px;color:#7F1D1D;">
      <strong>Wasn't you?</strong> Please reset your AISA™ password immediately to secure your account.
    </div>
  `,
});

export const Account_Deleted_Email_Template = wrapAisaEmail({
  title: 'Account Deleted - AISA™',
  heading: 'Account Deleted',
  subtitle: 'Confirmation for Your AISA™ Account',
  bodyHtml: `
    <p style="margin:0 0 14px;font-size:16px;color:#1E1B4B;">Hello <strong>{name}</strong>,</p>
    <p style="margin:0 0 16px;color:#475569;">
      This confirms that your <strong>AISA™</strong> account (<strong>{email}</strong>) and associated chat data have been permanently deleted.
    </p>
    <div style="background-color:#F5F3FF;border:1px solid #DDD6FE;border-radius:14px;padding:14px 16px;margin:16px 0;font-size:14px;color:#312E59;">
      <p style="margin:0 0 6px;"><strong>Account:</strong> {email}</p>
      <p style="margin:0;"><strong>Deleted At:</strong> {timestamp}</p>
    </div>
    <div style="background-color:#FAF5FF;border-left:4px solid #7C3AED;padding:12px 14px;border-radius:6px;margin:16px 0 0;font-size:13.5px;color:#4B5563;">
      Thank you for using AISA™. You are always welcome to create a new account anytime.
    </div>
  `,
});

export const renderEmailTemplate = (template, data) => {
  let rendered = template;
  Object.keys(data).forEach((key) => {
    const placeholder = new RegExp(`{${key}}`, 'g');
    rendered = rendered.replace(placeholder, data[key] || '');
  });
  return rendered;
};

export const stripHTMLToText = (html) => {
  return html
    .replace(/<style[^>]*>.*?<\/style>/gi, '')
    .replace(/<script[^>]*>.*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
};
