/**
 * Call request notification email — sent to the callee when someone requests a call.
 */

import { wrapInBaseLayout, ctaButton, DARK_TEXT, LIGHT_TEXT, PRIMARY_COLOR } from "./base-layout";

interface CallRequestEmailData {
  calleeName: string;
  callerName: string;
  callerLevel: string | null;
  conversationType: string;
  appUrl: string;
}

export function buildCallRequestEmail(data: CallRequestEmailData): string {
  const { calleeName, callerName, callerLevel, conversationType, appUrl } = data;
  const greeting = calleeName ? `Hi ${calleeName}` : "Hey there";
  const typeLabel = conversationType === "video" ? "Video Call" : conversationType === "voice" ? "Voice Call" : "Text Chat";

  const body = `
    <h1 style="margin: 0 0 8px; font-size: 24px; font-weight: 700; color: ${DARK_TEXT};">
      ${greeting}, you have a practice request!
    </h1>
    <p style="margin: 0 0 24px; font-size: 16px; color: ${LIGHT_TEXT}; line-height: 1.6;">
      <strong style="color: ${DARK_TEXT};">${callerName}</strong> wants to practice English with you!
    </p>

    <!-- Request Details -->
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color: #FFF5F4; border-radius: 8px; margin-bottom: 24px;">
      <tr>
        <td style="padding: 20px;">
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td style="padding: 4px 0;">
                <span style="font-size: 13px; color: ${LIGHT_TEXT}; display: inline-block; width: 100px;">Partner</span>
                <span style="font-size: 15px; font-weight: 600; color: ${DARK_TEXT};">${callerName}</span>
              </td>
            </tr>
            ${callerLevel ? `<tr>
              <td style="padding: 4px 0;">
                <span style="font-size: 13px; color: ${LIGHT_TEXT}; display: inline-block; width: 100px;">Level</span>
                <span style="font-size: 15px; font-weight: 600; color: ${PRIMARY_COLOR};">${callerLevel}</span>
              </td>
            </tr>` : ""}
            <tr>
              <td style="padding: 4px 0;">
                <span style="font-size: 13px; color: ${LIGHT_TEXT}; display: inline-block; width: 100px;">Type</span>
                <span style="font-size: 15px; font-weight: 600; color: ${DARK_TEXT};">${typeLabel}</span>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    ${ctaButton("Open LevelUp", appUrl)}

    <p style="margin: 24px 0 0; font-size: 14px; color: ${LIGHT_TEXT}; line-height: 1.5; text-align: center;">
      Don't keep them waiting — the best conversations happen when everyone's warmed up!
    </p>
  `;

  return wrapInBaseLayout(body, {
    preheaderText: `${callerName} wants to practice English with you on LevelUp!`,
  });
}
