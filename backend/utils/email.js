import nodemailer from 'nodemailer';

// Helper to create transport
const getMailTransport = async () => {
  // Use configured environment variables if available
  if (process.env.SMTP_HOST && process.env.SMTP_USER) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }

  // Fallback to Ethereal test account for hackathon demo convenience
  try {
    const testAccount = await nodemailer.createTestAccount();
    console.log(`Generated Ethereal Mail Test Account: User = ${testAccount.user}`);
    return nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass
      }
    });
  } catch (error) {
    console.error('Failed to create test email account, using mock carrier.', error.message);
    // Return mock transport that just logs sent status
    return {
      sendMail: async (options) => {
        console.log(`[MOCK EMAIL SENT] To: ${options.to}, Subject: ${options.subject}`);
        return { messageId: 'mock-id-12345' };
      }
    };
  }
};

export const sendProcurementEmail = async (to, subject, text, attachments = []) => {
  try {
    const transport = await getMailTransport();
    
    const mailOptions = {
      from: '"VendorBridge ERP" <no-reply@vendorbridge.com>',
      to,
      subject,
      text,
      attachments
    };

    const info = await transport.sendMail(mailOptions);
    console.log(`Message sent: ${info.messageId}`);
    
    // Log Ethereal URL if applicable
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      console.log(`Email Preview URL: ${previewUrl}`);
    }

    return info;
  } catch (error) {
    console.error('Error sending email:', error);
    // Don't fail the backend route even if email fails, to avoid disrupting user testing
    return { messageId: 'mock-fail-safe' };
  }
};
