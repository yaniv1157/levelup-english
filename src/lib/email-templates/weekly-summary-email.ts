/**
 * Weekly progress summary email — sent every Sunday.
 */

import { wrapInBaseLayout, ctaButton, divider, DARK_TEXT, LIGHT_TEXT, PRIMARY_COLOR } from "./base-layout";

interface WeeklySummaryEmailData {
  displayName: string;
  callsCompleted: number;
  callsTarget: number;
  newVocabularyWords: number;
  streakDays: number;
  appUrl: string;
}

export function buildWeeklySummaryEmail(data: WeeklySummaryEmailData): string {
  const { displayName, callsCompleted, callsTarget, newVocabularyWords, streakDays, appUrl } = data;
  const greeting = displayName ? `Hi ${displayName}` : "Hi there";
  const progressPercent = callsTarget > 0 ? Math.min(Math.round((callsCompleted / callsTarget) * 100), 100) : 0;
  const progressBarWidth = Math.max(progressPercent, 5);

  const body = `
    <h1 style="margin: 0 0 8px; font-size: 24px; font-weight: 700; color: ${DARK_TEXT};">
      ${greeting}, here's your weekly recap
    </h1>
    <p style="margin: 0 0 28px; font-size: 16px; color: ${LIGHT_TEXT}; line-height: 1.6;">
      Let's see how your English practice went this week.
    </p>

    <!-- Stats Grid -->
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
      <tr>
        <td width="33%" style="text-align: center; padding: 16px 8px; background-color: #FFF5F4; border-radius: 8px;">
          <p style="margin: 0 0 4px; font-size: 28px; font-weight: 700; color: ${PRIMARY_COLOR};">${callsCompleted}</p>
          <p style="margin: 0; font-size: 12px; color: ${LIGHT_TEXT}; text-transform: uppercase; letter-spacing: 0.5px;">Calls</p>
        </td>
        <td width="6"></td>
        <td width="33%" style="text-align: center; padding: 16px 8px; background-color: #FFF5F4; border-radius: 8px;">
          <p style="margin: 0 0 4px; font-size: 28px; font-weight: 700; color: ${PRIMARY_COLOR};">${newVocabularyWords}</p>
          <p style="margin: 0; font-size: 12px; color: ${LIGHT_TEXT}; text-transform: uppercase; letter-spacing: 0.5px;">New Words</p>
        </td>
        <td width="6"></td>
        <td width="33%" style="text-align: center; padding: 16px 8px; background-color: #FFF5F4; border-radius: 8px;">
          <p style="margin: 0 0 4px; font-size: 28px; font-weight: 700; color: ${PRIMARY_COLOR};">${streakDays}</p>
          <p style="margin: 0; font-size: 12px; color: ${LIGHT_TEXT}; text-transform: uppercase; letter-spacing: 0.5px;">Day Streak</p>
        </td>
      </tr>
    </table>

    ${divider()}

    <!-- Progress Bar -->
    <p style="margin: 0 0 8px; font-size: 14px; font-weight: 600; color: ${DARK_TEXT};">
      Weekly Goal: ${callsCompleted} / ${callsTarget} calls
    </p>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin-bottom: 8px;">
      <tr>
        <td style="background-color: #E5E8ED; border-radius: 6px; height: 12px;">
          <table role="presentation" cellpadding="0" cellspacing="0" width="${progressBarWidth}%" style="height: 12px;">
            <tr>
              <td style="background-color: ${progressPercent >= 100 ? "#22C55E" : PRIMARY_COLOR}; border-radius: 6px; height: 12px;"></td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
    <p style="margin: 0 0 4px; font-size: 13px; color: ${LIGHT_TEXT};">
      ${progressPercent >= 100
        ? "Amazing! You crushed your goal this week! Keep it up!"
        : progressPercent >= 50
          ? `You're ${progressPercent}% there. A few more calls and you'll hit your target!`
          : "Every conversation counts. Schedule a call to keep improving!"}
    </p>

    ${ctaButton("Schedule a Call", `${appUrl}/community`)}
  `;

  return wrapInBaseLayout(body, {
    preheaderText: `Your weekly progress: ${callsCompleted}/${callsTarget} calls, ${newVocabularyWords} new words learned.`,
  });
}
