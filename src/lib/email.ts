import { Resend } from 'resend';

let resend: Resend | null = null;

export function getResendClient(): Resend {
    if (resend) return resend;

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
        throw new Error('Missing RESEND_API_KEY environment variable');
    }

    resend = new Resend(apiKey);
    return resend;
}

export async function sendEmail(
    to: string,
    subject: string,
    html: string
): Promise<boolean> {
    const client = getResendClient();
    const from = process.env.EMAIL_FROM || 'Final Form <noreply@resend.dev>';

    try {
        const { error } = await client.emails.send({
            from,
            to: [to],
            subject,
            html,
        });

        if (error) {
            console.error('[Email] Send error:', error);
            return false;
        }

        console.log(`[Email] Sent to ${to}: ${subject}`);
        return true;
    } catch (error) {
        console.error('[Email] Failed to send:', error);
        return false;
    }
}

export async function sendWeeklyDigest(
    to: string,
    runDate: string,
    products: Array<{
        title: string;
        revenue: number | null;
        margin: number | null;
        score: number;
        notionUrl?: string;
    }>
): Promise<boolean> {
    const subject = `🎯 Final Form Weekly Digest - ${runDate}`;

    const productRows = products
        .map(
            (p, i) => `
      <tr>
        <td style="padding: 12px; border-bottom: 1px solid #333;">${i + 1}</td>
        <td style="padding: 12px; border-bottom: 1px solid #333;">
          ${p.notionUrl ? `<a href="${p.notionUrl}" style="color: #60a5fa;">${p.title}</a>` : p.title}
        </td>
        <td style="padding: 12px; border-bottom: 1px solid #333;">$${p.revenue?.toLocaleString() || 'N/A'}/mo</td>
        <td style="padding: 12px; border-bottom: 1px solid #333;">${p.margin ? `${p.margin}%` : 'N/A'}</td>
        <td style="padding: 12px; border-bottom: 1px solid #333;"><strong>${p.score}</strong></td>
      </tr>
    `
        )
        .join('');

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body style="margin: 0; padding: 0; background-color: #0f0f0f; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
    <!-- Header -->
    <div style="text-align: center; margin-bottom: 40px;">
      <h1 style="color: #fff; font-size: 28px; margin: 0;">
        🎯 Final Form
      </h1>
      <p style="color: #888; margin-top: 8px;">Weekly Market Intelligence</p>
    </div>

    <!-- Run Info -->
    <div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); border-radius: 12px; padding: 24px; margin-bottom: 24px;">
      <p style="color: #888; margin: 0 0 8px 0; font-size: 14px;">Run Date</p>
      <p style="color: #fff; margin: 0; font-size: 20px; font-weight: 600;">${runDate}</p>
    </div>

    <!-- Top 3 Table -->
    <div style="background: #1a1a1a; border-radius: 12px; overflow: hidden; margin-bottom: 24px;">
      <table style="width: 100%; border-collapse: collapse; color: #fff;">
        <thead>
          <tr style="background: #252525;">
            <th style="padding: 16px 12px; text-align: left; font-weight: 600; color: #888;">#</th>
            <th style="padding: 16px 12px; text-align: left; font-weight: 600; color: #888;">Product</th>
            <th style="padding: 16px 12px; text-align: left; font-weight: 600; color: #888;">Revenue</th>
            <th style="padding: 16px 12px; text-align: left; font-weight: 600; color: #888;">Margin</th>
            <th style="padding: 16px 12px; text-align: left; font-weight: 600; color: #888;">Score</th>
          </tr>
        </thead>
        <tbody>
          ${productRows}
        </tbody>
      </table>
    </div>

    <!-- Footer -->
    <div style="text-align: center; padding-top: 24px; border-top: 1px solid #333;">
      <p style="color: #666; font-size: 12px; margin: 0;">
        Automated by Final Form · Powered by Gemini
      </p>
    </div>
  </div>
</body>
</html>
  `;

    return sendEmail(to, subject, html);
}

export async function sendFailureAlert(
    to: string,
    runDate: string,
    error: string
): Promise<boolean> {
    const subject = `⚠️ Final Form Pipeline Failed - ${runDate}`;

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
</head>
<body style="margin: 0; padding: 0; background-color: #0f0f0f; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
    <div style="text-align: center; margin-bottom: 40px;">
      <h1 style="color: #ef4444; font-size: 28px; margin: 0;">⚠️ Pipeline Failed</h1>
      <p style="color: #888; margin-top: 8px;">Final Form encountered an error</p>
    </div>

    <div style="background: #1a1a1a; border-radius: 12px; padding: 24px; border-left: 4px solid #ef4444;">
      <p style="color: #888; margin: 0 0 8px 0; font-size: 14px;">Run Date</p>
      <p style="color: #fff; margin: 0 0 16px 0;">${runDate}</p>
      
      <p style="color: #888; margin: 0 0 8px 0; font-size: 14px;">Error</p>
      <pre style="color: #ef4444; margin: 0; white-space: pre-wrap; font-size: 13px;">${error}</pre>
    </div>
  </div>
</body>
</html>
  `;

    return sendEmail(to, subject, html);
}
