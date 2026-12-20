import { defineSecret } from 'firebase-functions/params';

/**
 * Optional SMS Gateway Adapter (MSG91 / Twilio)
 *
 * Primary authentication uses Firebase Phone Authentication directly from the client
 * with RecaptchaVerifier + signInWithPhoneNumber, which requires zero SMS secrets.
 *
 * If your business requires routing transactional SMS (such as order updates or
 * alternative OTP flows) through MSG91 or Twilio, configure the secrets using:
 *   firebase functions:secrets:set TWILIO_ACCOUNT_SID
 *   firebase functions:secrets:set TWILIO_AUTH_TOKEN
 *   firebase functions:secrets:set TWILIO_FROM_NUMBER
 *   firebase functions:secrets:set MSG91_AUTH_KEY
 *   firebase functions:secrets:set MSG91_SENDER_ID
 *
 * Never expose any of these values in frontend environment variables.
 */
export const twilioAccountSid = defineSecret('TWILIO_ACCOUNT_SID');
export const twilioAuthToken = defineSecret('TWILIO_AUTH_TOKEN');
export const twilioFromNumber = defineSecret('TWILIO_FROM_NUMBER');
export const msg91AuthKey = defineSecret('MSG91_AUTH_KEY');
export const msg91SenderId = defineSecret('MSG91_SENDER_ID');

export async function sendTransactionalSms(
  toPhoneE164: string,
  message: string
): Promise<{ sent: boolean; provider: string }> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;

  if (sid && token && from) {
    const authHeader = Buffer.from(`${sid}:${token}`).toString('base64');
    const body = new URLSearchParams({
      To: toPhoneE164,
      From: from,
      Body: message,
    });

    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Twilio SMS failed (${response.status}): ${errorText}`);
    }
    return { sent: true, provider: 'twilio' };
  }

  return { sent: false, provider: 'unconfigured' };
}
