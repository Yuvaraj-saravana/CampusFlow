const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: process.env.EMAIL_PORT || 587,
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });
  }

  async sendEmail(to, subject, html, text = '') {
    try {
      const mailOptions = {
        from: process.env.EMAIL_USER,
        to,
        subject,
        html,
        text
      };

      const result = await this.transporter.sendMail(mailOptions);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('Email sending error:', error);
      return { success: false, error: error.message };
    }
  }

  async sendOTP(email, otp, purpose = 'verification') {
    const subject = purpose === 'verification' ? 'Email Verification OTP' : 'Password Reset OTP';
    const html = this.generateOTPTemplate(otp, purpose);
    
    return await this.sendEmail(email, subject, html);
  }

  generateOTPTemplate(otp, purpose) {
    const title = purpose === 'verification' ? 'Email Verification' : 'Password Reset';
    const message = purpose === 'verification' 
      ? 'Please use the following OTP to verify your email address:'
      : 'Please use the following OTP to reset your password:';

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${title}</title>
        <style>
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f4f4f4;
          }
          .container {
            background-color: #ffffff;
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 0 20px rgba(0,0,0,0.1);
          }
          .header {
            text-align: center;
            margin-bottom: 30px;
          }
          .logo {
            font-size: 28px;
            font-weight: bold;
            color: #4f46e5;
            margin-bottom: 10px;
          }
          .otp-container {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            padding: 20px;
            border-radius: 10px;
            text-align: center;
            margin: 30px 0;
          }
          .otp {
            font-size: 36px;
            font-weight: bold;
            color: #ffffff;
            letter-spacing: 8px;
            margin: 10px 0;
          }
          .footer {
            text-align: center;
            margin-top: 30px;
            color: #666;
            font-size: 14px;
          }
          .warning {
            color: #e74c3c;
            font-size: 14px;
            margin-top: 20px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">CampusFlow</div>
            <h2>${title}</h2>
          </div>
          
          <p>Hello,</p>
          <p>${message}</p>
          
          <div class="otp-container">
            <div class="otp">${otp}</div>
          </div>
          
          <p>This OTP will expire in <strong>10 minutes</strong>.</p>
          
          <p class="warning">
            <strong>Security Notice:</strong> Never share this OTP with anyone. 
            Our team will never ask for your OTP.
          </p>
          
          <div class="footer">
            <p>Best regards,<br>CampusFlow Team</p>
            <p>This is an automated message. Please do not reply to this email.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  async sendWelcomeEmail(email, name) {
    const subject = 'Welcome to CampusFlow!';
    const html = this.generateWelcomeTemplate(name);
    
    return await this.sendEmail(email, subject, html);
  }

  generateWelcomeTemplate(name) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Welcome to CampusFlow</title>
        <style>
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f4f4f4;
          }
          .container {
            background-color: #ffffff;
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 0 20px rgba(0,0,0,0.1);
          }
          .header {
            text-align: center;
            margin-bottom: 30px;
          }
          .logo {
            font-size: 28px;
            font-weight: bold;
            color: #4f46e5;
            margin-bottom: 10px;
          }
          .welcome-message {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 20px;
            border-radius: 10px;
            text-align: center;
            margin: 20px 0;
          }
          .features {
            margin: 30px 0;
          }
          .feature {
            padding: 15px;
            border-left: 4px solid #4f46e5;
            margin-bottom: 15px;
            background-color: #f8f9fa;
          }
          .cta-button {
            display: inline-block;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 12px 30px;
            text-decoration: none;
            border-radius: 5px;
            margin: 20px 0;
          }
          .footer {
            text-align: center;
            margin-top: 30px;
            color: #666;
            font-size: 14px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">CampusFlow</div>
            <h1>Welcome to CampusFlow!</h1>
          </div>
          
          <div class="welcome-message">
            <h2>Hello ${name}!</h2>
            <p>Your account has been successfully created and verified.</p>
          </div>
          
          <p>We're excited to have you join our campus community platform!</p>
          
          <div class="features">
            <h3>What can you do with CampusFlow?</h3>
            <div class="feature">
              <strong>🎪 Events:</strong> Discover and register for campus events
            </div>
            <div class="feature">
              <strong>🏛️ Clubs:</strong> Join clubs and committees that match your interests
            </div>
            <div class="feature">
              <strong>📚 Resources:</strong> Book rooms, labs, and equipment
            </div>
            <div class="feature">
              <strong>💬 Communication:</strong> Connect with fellow students and faculty
            </div>
          </div>
          
          <div style="text-align: center;">
            <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/dashboard" class="cta-button">
              Get Started
            </a>
          </div>
          
          <div class="footer">
            <p>Best regards,<br>CampusFlow Team</p>
            <p>This is an automated message. Please do not reply to this email.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  async sendEventNotification(email, eventName, eventDate, action = 'reminder') {
    const subject = action === 'reminder' 
      ? `Reminder: ${eventName} is coming up!`
      : `Event Update: ${eventName}`;
    
    const html = this.generateEventNotificationTemplate(eventName, eventDate, action);
    
    return await this.sendEmail(email, subject, html);
  }

  generateEventNotificationTemplate(eventName, eventDate, action) {
    const title = action === 'reminder' ? 'Event Reminder' : 'Event Update';
    const message = action === 'reminder'
      ? `This is a friendly reminder that you're registered for:`
      : `There's an update regarding your event:`;

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${title}</title>
        <style>
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f4f4f4;
          }
          .container {
            background-color: #ffffff;
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 0 20px rgba(0,0,0,0.1);
          }
          .header {
            text-align: center;
            margin-bottom: 30px;
          }
          .logo {
            font-size: 28px;
            font-weight: bold;
            color: #4f46e5;
            margin-bottom: 10px;
          }
          .event-info {
            background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
            color: white;
            padding: 20px;
            border-radius: 10px;
            margin: 20px 0;
          }
          .event-name {
            font-size: 24px;
            font-weight: bold;
            margin-bottom: 10px;
          }
          .event-date {
            font-size: 18px;
            margin-bottom: 5px;
          }
          .footer {
            text-align: center;
            margin-top: 30px;
            color: #666;
            font-size: 14px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">CampusFlow</div>
            <h2>${title}</h2>
          </div>
          
          <p>Hello,</p>
          <p>${message}</p>
          
          <div class="event-info">
            <div class="event-name">${eventName}</div>
            <div class="event-date">📅 ${new Date(eventDate).toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}</div>
          </div>
          
          <p>We look forward to seeing you there!</p>
          
          <div class="footer">
            <p>Best regards,<br>CampusFlow Team</p>
            <p>This is an automated message. Please do not reply to this email.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }
}

module.exports = new EmailService();
