/**
 * Welcome email template — sent when a new user signs up.
 */

import { wrapInBaseLayout, ctaButton, DARK_TEXT, LIGHT_TEXT, PRIMARY_COLOR } from "./base-layout";

interface WelcomeEmailData {
  displayName: string;
  cefrLevel: string | null;
  appUrl: string;
}

export function buildWelcomeEmail(data: WelcomeEmailData): string {
  const { displayName, cefrLevel, appUrl } = data;
  const greeting = displayName ? `Hi ${displayName}` : "Welcome";
  const levelDisplay = cefrLevel ?? "not set yet";

  const body = `
    <h1 style="margin: 0 0 8px; font-size: 24px; font-weight: 700; color: ${DARK_TEXT};">
      ${greeting}, welcome to LevelUp! 🎉
    </h1>
    <p style="margin: 0 0 24px; font-size: 16px; color: ${LIGHT_TEXT}; line-height: 1.6;">
      You've taken the first step toward improving your English through real conversations with real people.
    </p>

    <!-- Level Badge -->
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color: #FFF5F4; border-radius: 8px; margin-bottom: 24px;">
      <tr>
        <td style="padding: 16px 20px;">
          <p style="margin: 0 0 4px; font-size: 13px; color: ${LIGHT_TEXT}; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 600;">Your English Level</p>
          <p style="margin: 0; font-size: 22px; font-weight: 700; color: ${PRIMARY_COLOR};">${levelDisplay}</p>
        </td>
      </tr>
    </table>

    <h2 style="margin: 0 0 16px; font-size: 18px; font-weight: 600; color: ${DARK_TEXT};">
      Here's how to get started:
    </h2>

    <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
      <tr>
        <td style="padding: 8px 0; font-size: 15px; color: ${DARK_TEXT}; line-height: 1.5;">
          <strong style="color: ${PRIMARY_COLOR};">1.</strong> Take the placement test to find your exact level
        </td>
      </tr>
      <tr>
        <td style="padding: 8px 0; font-size: 15px; color: ${DARK_TEXT}; line-height: 1.5;">
          <strong style="color: ${PRIMARY_COLOR};">2.</strong> Browse practice partners at your level
        </td>
      </tr>
      <tr>
        <td style="padding: 8px 0; font-size: 15px; color: ${DARK_TEXT}; line-height: 1.5;">
          <strong style="color: ${PRIMARY_COLOR};">3.</strong> Send a call request and start practicing
        </td>
      </tr>
      <tr>
        <td style="padding: 8px 0; font-size: 15px; color: ${DARK_TEXT}; line-height: 1.5;">
          <strong style="color: ${PRIMARY_COLOR};">4.</strong> Read articles and build your vocabulary
        </td>
      </tr>
    </table>

    ${ctaButton("Find Practice Partners", `${appUrl}/community`)}

    <p style="margin: 24px 0 0; font-size: 14px; color: ${LIGHT_TEXT}; line-height: 1.5; text-align: center;">
      Tip: Set your weekly calls target in <a href="${appUrl}/settings" style="color: ${PRIMARY_COLOR};">Settings</a> to stay on track.
    </p>
  `;

  return wrapInBaseLayout(body, {
    preheaderText: "Welcome to LevelUp English! Start practicing with real people today.",
  });
}
