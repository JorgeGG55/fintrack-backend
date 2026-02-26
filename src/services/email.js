const { BrevoClient } = require("@getbrevo/brevo");

let brevoClient = null;

if (process.env.BREVO_API_KEY) {
  try {
    brevoClient = new BrevoClient({ apiKey: process.env.BREVO_API_KEY });
    console.log("✅ Brevo email service initialized");
  } catch (error) {
    console.error("❌ Error initializing Brevo:", error.message);
  }
} else {
  console.warn("⚠️  BREVO_API_KEY not found - emails will be disabled");
}

const sendEmail = async (to, subject, html) => {
  try {
    if (!brevoClient) {
      console.error("❌ Brevo not configured - skipping email");
      return { success: false, error: "Email service not configured" };
    }
    const result = await brevoClient.transactionalEmails.sendTransacEmail({
      sender: { email: process.env.EMAIL_FROM_EMAIL || "noreply@fintrack.app", name: process.env.EMAIL_FROM_NAME || "FinTrack" },
      to: [{ email: to }],
      subject,
      htmlContent: html,
    });
    console.log(`✅ Email sent via Brevo: ${result.messageId}`);
    return { success: true, messageId: result.messageId };
  } catch (error) {
    console.error("❌ Error sending email via Brevo:", error.message);
    return { success: false, error: error.message };
  }
};

const sendWelcomeEmail = async (user, stats) => {
  const subject = `Welcome to FinTrack, ${user.name}! 🎉`;
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f5f5f5; }
        .container { background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 40px 30px; text-align: center; }
        .header h1 { margin: 0; font-size: 28px; font-weight: 600; }
        .emoji { font-size: 64px; margin-bottom: 20px; display: block; }
        .content { padding: 40px 30px; }
        .stats-box { background: #f9fafb; padding: 25px; border-radius: 8px; margin: 25px 0; border-left: 4px solid #667eea; }
        .stat-item { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #e5e7eb; }
        .stat-item:last-child { border-bottom: none; }
        .stat-label { color: #6b7280; font-size: 14px; }
        .stat-value { font-weight: 600; color: #111827; font-size: 16px; }
        .button { display: inline-block; background: #667eea; color: white !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; margin: 25px 0; font-weight: 500; font-size: 16px; }
        .footer { text-align: center; color: #6b7280; font-size: 13px; padding: 30px; background: #f9fafb; }
        .note { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; border-radius: 6px; margin: 20px 0; font-size: 14px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <span class="emoji">💰</span>
          <h1>Welcome to FinTrack!</h1>
          <p style="margin: 10px 0 0 0; opacity: 0.95;">Your personal finance assistant</p>
        </div>
        <div class="content">
          <p style="font-size: 16px;">Hi <strong>${user.name}</strong>,</p>
          <p>Your account has been successfully created! 🎉</p>
          <p>We're excited to help you take full control of your personal finances.</p>
          <h2 style="color: #667eea; margin-top: 30px;">🎁 Demo Data</h2>
          <p>We've automatically generated <strong>3 months of realistic data</strong>:</p>
          <div class="stats-box">
            <div class="stat-item">
              <span class="stat-label">📊 Transactions</span>
              <span class="stat-value">${stats.totalTransactions}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">💵 Total income</span>
              <span class="stat-value">€${stats.totalIncome.toFixed(2)}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">💸 Total expenses</span>
              <span class="stat-value">€${stats.totalExpenses.toFixed(2)}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">💰 Balance</span>
              <span class="stat-value" style="color: ${stats.balance >= 0 ? "#10b981" : "#ef4444"}">€${stats.balance.toFixed(2)}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">🎯 Budgets</span>
              <span class="stat-value">${stats.totalBudgets}</span>
            </div>
          </div>
          <center>
            <a href="${process.env.FRONTEND_URL}/dashboard" class="button">Go to Dashboard 🚀</a>
          </center>
          <div class="note">
            <strong>💡 Note:</strong> The data is fictional and editable. Explore the app and discover all its features.
          </div>
          <p style="margin-top: 30px;">Happy budgeting! 💪</p>
          <p><strong>The FinTrack Team</strong></p>
        </div>
        <div class="footer"><p style="margin: 0;">FinTrack - Portfolio Project</p></div>
      </div>
    </body>
    </html>
  `;
  return await sendEmail(user.email, subject, html);
};

const sendPasswordResetEmail = async (user, resetToken) => {
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
  const subject = "Password Reset - FinTrack 🔐";
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f5f5f5; }
        .container { background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 40px 30px; text-align: center; }
        .emoji { font-size: 64px; margin-bottom: 20px; display: block; }
        .content { padding: 40px 30px; }
        .button { display: inline-block; background: #667eea; color: white !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; margin: 25px 0; font-weight: 500; font-size: 16px; }
        .warning-box { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 20px; border-radius: 6px; margin: 25px 0; }
        .token-box { background: #f9fafb; padding: 15px; border-radius: 6px; font-family: monospace; word-break: break-all; border: 2px dashed #e5e7eb; font-size: 13px; margin: 20px 0; }
        .footer { text-align: center; color: #6b7280; font-size: 13px; padding: 30px; background: #f9fafb; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <span class="emoji">🔐</span>
          <h1>Password Reset</h1>
        </div>
        <div class="content">
          <p>Hi <strong>${user.name}</strong>,</p>
          <p>We received a request to reset your password.</p>
          <center>
            <a href="${resetUrl}" class="button">Reset Password</a>
          </center>
          <p style="color: #6b7280; font-size: 14px;">Or copy this link:</p>
          <div class="token-box">${resetUrl}</div>
          <div class="warning-box">
            <strong>⚠️ Important:</strong>
            <ul style="margin: 10px 0 0 0; padding-left: 20px;">
              <li>This link expires in <strong>1 hour</strong></li>
              <li>It can only be used once</li>
              <li>If you didn't request this, please ignore this email</li>
            </ul>
          </div>
          <p>Regards,<br><strong>The FinTrack Team</strong></p>
        </div>
        <div class="footer"><p>FinTrack © 2025</p></div>
      </div>
    </body>
    </html>
  `;
  return await sendEmail(user.email, subject, html);
};

module.exports = { sendEmail, sendWelcomeEmail, sendPasswordResetEmail };