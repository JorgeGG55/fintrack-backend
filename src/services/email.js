const { BrevoClient } = require("@getbrevo/brevo");

// Configurar cliente de Brevo
let brevoClient = null;

// Inicializar solo si existe la API key
if (process.env.BREVO_API_KEY) {
  try {
    brevoClient = new BrevoClient({
      apiKey: process.env.BREVO_API_KEY,
    });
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
      sender: {
        email: process.env.EMAIL_FROM_EMAIL || "noreply@fintrack.app",
        name: process.env.EMAIL_FROM_NAME || "FinTrack",
      },
      to: [{ email: to }],
      subject: subject,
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
  const subject = `¡Bienvenido a FinTrack, ${user.name}! 🎉`;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
          line-height: 1.6;
          color: #333;
          max-width: 600px;
          margin: 0 auto;
          padding: 20px;
          background-color: #f5f5f5;
        }
        .container {
          background: white;
          border-radius: 10px;
          overflow: hidden;
          box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .header {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 40px 30px;
          text-align: center;
        }
        .header h1 {
          margin: 0;
          font-size: 28px;
          font-weight: 600;
        }
        .emoji {
          font-size: 64px;
          margin-bottom: 20px;
          display: block;
        }
        .content {
          padding: 40px 30px;
        }
        .stats-box {
          background: #f9fafb;
          padding: 25px;
          border-radius: 8px;
          margin: 25px 0;
          border-left: 4px solid #667eea;
        }
        .stat-item {
          display: flex;
          justify-content: space-between;
          padding: 12px 0;
          border-bottom: 1px solid #e5e7eb;
        }
        .stat-item:last-child {
          border-bottom: none;
        }
        .stat-label {
          color: #6b7280;
          font-size: 14px;
        }
        .stat-value {
          font-weight: 600;
          color: #111827;
          font-size: 16px;
        }
        .button {
          display: inline-block;
          background: #667eea;
          color: white !important;
          padding: 14px 32px;
          text-decoration: none;
          border-radius: 8px;
          margin: 25px 0;
          font-weight: 500;
          font-size: 16px;
        }
        .footer {
          text-align: center;
          color: #6b7280;
          font-size: 13px;
          padding: 30px;
          background: #f9fafb;
        }
        .note {
          background: #fef3c7;
          border-left: 4px solid #f59e0b;
          padding: 15px;
          border-radius: 6px;
          margin: 20px 0;
          font-size: 14px;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <span class="emoji">💰</span>
          <h1>¡Bienvenido a FinTrack!</h1>
          <p style="margin: 10px 0 0 0; opacity: 0.95;">Tu asistente personal de finanzas</p>
        </div>
        
        <div class="content">
          <p style="font-size: 16px;">Hola <strong>${user.name}</strong>,</p>
          
          <p>¡Tu cuenta ha sido creada exitosamente! 🎉</p>
          
          <p>Estamos emocionados de ayudarte a tomar control total de tus finanzas personales.</p>
          
          <h2 style="color: #667eea; margin-top: 30px;">🎁 Datos de Demostración</h2>
          <p>Hemos generado automáticamente <strong>3 meses de datos realistas</strong>:</p>
          
          <div class="stats-box">
            <div class="stat-item">
              <span class="stat-label">📊 Transacciones</span>
              <span class="stat-value">${stats.totalTransactions}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">💵 Ingresos totales</span>
              <span class="stat-value">€${stats.totalIncome.toFixed(2)}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">💸 Gastos totales</span>
              <span class="stat-value">€${stats.totalExpenses.toFixed(2)}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">💰 Balance</span>
              <span class="stat-value" style="color: ${stats.balance >= 0 ? "#10b981" : "#ef4444"}">
                €${stats.balance.toFixed(2)}
              </span>
            </div>
            <div class="stat-item">
              <span class="stat-label">🎯 Presupuestos</span>
              <span class="stat-value">${stats.totalBudgets}</span>
            </div>
          </div>
          
          <center>
            <a href="${process.env.FRONTEND_URL}/dashboard" class="button">
              Ver Dashboard 🚀
            </a>
          </center>
          
          <div class="note">
            <strong>💡 Nota:</strong> Los datos son ficticios y editables. Explora la app y descubre todas sus funcionalidades.
          </div>
          
          <p style="margin-top: 30px;">¡Feliz gestión financiera! 💪</p>
          <p><strong>El equipo de FinTrack</strong></p>
        </div>
        
        <div class="footer">
          <p style="margin: 0;">FinTrack - Portfolio Project</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return await sendEmail(user.email, subject, html);
};

const sendPasswordResetEmail = async (user, resetToken) => {
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
  const subject = "Recuperación de contraseña - FinTrack 🔐";

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          line-height: 1.6;
          color: #333;
          max-width: 600px;
          margin: 0 auto;
          padding: 20px;
          background-color: #f5f5f5;
        }
        .container {
          background: white;
          border-radius: 10px;
          overflow: hidden;
          box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .header {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 40px 30px;
          text-align: center;
        }
        .emoji {
          font-size: 64px;
          margin-bottom: 20px;
          display: block;
        }
        .content {
          padding: 40px 30px;
        }
        .button {
          display: inline-block;
          background: #667eea;
          color: white !important;
          padding: 14px 32px;
          text-decoration: none;
          border-radius: 8px;
          margin: 25px 0;
          font-weight: 500;
          font-size: 16px;
        }
        .warning-box {
          background: #fef3c7;
          border-left: 4px solid #f59e0b;
          padding: 20px;
          border-radius: 6px;
          margin: 25px 0;
        }
        .token-box {
          background: #f9fafb;
          padding: 15px;
          border-radius: 6px;
          font-family: monospace;
          word-break: break-all;
          border: 2px dashed #e5e7eb;
          font-size: 13px;
          margin: 20px 0;
        }
        .footer {
          text-align: center;
          color: #6b7280;
          font-size: 13px;
          padding: 30px;
          background: #f9fafb;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <span class="emoji">🔐</span>
          <h1>Recuperación de Contraseña</h1>
        </div>
        
        <div class="content">
          <p>Hola <strong>${user.name}</strong>,</p>
          
          <p>Recibimos una solicitud para restablecer tu contraseña.</p>
          
          <center>
            <a href="${resetUrl}" class="button">
              Restablecer Contraseña
            </a>
          </center>
          
          <p style="color: #6b7280; font-size: 14px;">O copia este enlace:</p>
          <div class="token-box">${resetUrl}</div>
          
          <div class="warning-box">
            <strong>⚠️ Importante:</strong>
            <ul style="margin: 10px 0 0 0; padding-left: 20px;">
              <li>Este enlace expira en <strong>1 hora</strong></li>
              <li>Solo puedes usarlo una vez</li>
              <li>Si no solicitaste esto, ignora este email</li>
            </ul>
          </div>
          
          <p>Saludos,<br><strong>El equipo de FinTrack</strong></p>
        </div>
        
        <div class="footer">
          <p>FinTrack © 2025</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return await sendEmail(user.email, subject, html);
};

module.exports = {
  sendEmail,
  sendWelcomeEmail,
  sendPasswordResetEmail,
};