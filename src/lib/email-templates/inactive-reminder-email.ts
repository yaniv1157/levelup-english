/**
 * Inactive user reminder email — sent to users who haven't been active in 7+ days.
 */

import { wrapInBaseLayout, ctaButton, DARK_TEXT, LIGHT_TEXT, PRIMARY_COLOR } from "./base-layout";

interface InactiveReminderEmailData {
  displayName: string;
  onlineUsersAtLevel: number;
  cefrLevel: string | null;
  daysSinceActive: number;
  appUrl: string;
}

export function buildInactiveReminderEmail(data: InactiveReminderEmailData): string {
  const { displayName, onlineUsersAtLevel, cefrLevel, daysSinceActive, appUrl } = data;
  const greeting = displayName ? `Hey ${displayName}` : "Hey there";
  const levelText = cefrLevel ? ` at the ${cefrLevel} level` : "";

  const body = `
    <h1 style="margin: 0 0 8px; font-size: 24px; font-weight: 700; color: ${DARK_TEXT};">
      ${greeting}, we miss you!
    </h1>
    <p style="margin: 0 0 24px; font-size: 16px; color: ${LIGHT_TEXT}; line-height: 1.6;">
      It's been ${daysSinceActive} days since your last practice session. Your English skills are waiting for you to come back!
    </p>

    <!-- Activity Card -->
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color: #FFF5F4; border-radius: 8px; margin-bottom: 24px;">
      <tr>
        <td style="padding: 24px; text-align: center;">
          <p style="margin: 0 0 4px; font-size: 36px; font-weight: 700; color: ${PRIMARY_COLOR};">${onlineUsersAtLevel}</p>
          <p style="margin: 0; font-size: 15px; color: ${DARK_TEXT}; line-height: 1.5;">
            users${levelText} are practicing right now
          </p>
        </td>
      </tr>
    </table>

    <p style="margin: 0 0 8px; font-size: 15px; color: ${DARK_TEXT}; line-height: 1.6;">
      Here's what you can do in just 15 minutes:
    </p>

    <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
      <tr>
        <td style="padding: 6px 0; font-size: 15px; color: ${DARK_TEXT}; line-height: 1.5;">
          &#x2022;&nbsp; Have a quick voice call with a practice partner
        </td>
      </tr>
      <tr>
        <td style="padding: 6px 0; font-size: 15px; color: ${DARK_TEXT}; line-height: 1.5;">
          &#x2022;&nbsp; Read an article and learn 5 new words
        </td>
      </tr>
      <tr>
        <td style="padding: 6px 0; font-size: 15px; color: ${DARK_TEXT}; line-height: 1.5;">
          &#x2022;&nbsp; Review your vocabulary bank
        </td>
      </tr>
    </table>

    ${ctaButton("Come Back & Practice", `${appUrl}/community`)}

    <p style="margin: 24px 0 0; font-size: 13px; color: ${LIGHT_TEXT}; line-height: 1.5; text-align: center;">
      Consistency beats intensity. Even 10 minutes a day makes a difference.
    </p>
  `;

  return wrapInBaseLayout(body, {
    preheaderText: `We miss you! ${onlineUsersAtLevel} users${levelText} are practicing right now.`,
  });
}
