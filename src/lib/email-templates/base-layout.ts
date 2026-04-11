/**
 * Base email layout wrapper used by all LevelUp English email templates.
 * Provides consistent header, footer, and responsive styling.
 */

const PRIMARY_COLOR = "#FF4438";
const DARK_TEXT = "#313140";
const LIGHT_TEXT = "#515164";
const BG_COLOR = "#F5F6F9";
const CARD_BG = "#FFFFFF";

export interface BaseLayoutOptions {
  preheaderText?: string;
}

export function wrapInBaseLayout(
  bodyContent: string,
  options: BaseLayoutOptions = {},
): string {
  const { preheaderText = "" } = options;

  return `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <title>LevelUp English</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
  <style>
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
    body { margin: 0; padding: 0; width: 100% !important; height: 100% !important; background-color: ${BG_COLOR}; }
    a { color: ${PRIMARY_COLOR}; text-decoration: none; }
    @media only screen and (max-width: 620px) {
      .email-container { width: 100% !important; padding: 16px !important; }
      .email-content { padding: 24px 20px !important; }
      .cta-button { width: 100% !important; display: block !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: ${BG_COLOR}; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  ${preheaderText ? `<div style="display: none; font-size: 1px; color: ${BG_COLOR}; line-height: 1px; max-height: 0; max-width: 0; opacity: 0; overflow: hidden;">${preheaderText}</div>` : ""}

  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color: ${BG_COLOR};">
    <tr>
      <td align="center" style="padding: 32px 16px;">
        <table role="presentation" cellpadding="0" cellspacing="0" width="580" class="email-container" style="max-width: 580px; width: 100%;">

          <!-- Logo Header -->
          <tr>
            <td align="center" style="padding-bottom: 24px;">
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="font-size: 24px; font-weight: 700; color: ${DARK_TEXT}; letter-spacing: -0.5px;">
                    <span style="color: ${PRIMARY_COLOR};">LevelUp</span> English
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Card -->
          <tr>
            <td>
              <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color: ${CARD_BG}; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.08);">
                <tr>
                  <td class="email-content" style="padding: 40px 36px;">
                    ${bodyContent}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding-top: 24px; text-align: center;">
              <p style="margin: 0 0 8px; font-size: 13px; color: ${LIGHT_TEXT}; line-height: 1.5;">
                &copy; 2026 &middot; LevelUp English &middot; All rights reserved
              </p>
              <p style="margin: 0; font-size: 12px; color: ${LIGHT_TEXT}; line-height: 1.5;">
                <a href="{{unsubscribe_url}}" style="color: ${LIGHT_TEXT}; text-decoration: underline;">Unsubscribe</a>
                &nbsp;&middot;&nbsp;
                <a href="https://levelup-english.vercel.app/settings" style="color: ${LIGHT_TEXT}; text-decoration: underline;">Email Preferences</a>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function ctaButton(text: string, url: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin: 28px auto 0;">
  <tr>
    <td align="center" style="border-radius: 8px; background-color: ${PRIMARY_COLOR};">
      <a href="${url}" target="_blank" class="cta-button" style="display: inline-block; padding: 14px 32px; font-size: 16px; font-weight: 600; color: #FFFFFF; text-decoration: none; border-radius: 8px; background-color: ${PRIMARY_COLOR};">
        ${text}
      </a>
    </td>
  </tr>
</table>`;
}

export function divider(): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin: 24px 0;">
  <tr>
    <td style="border-top: 1px solid #E5E8ED;"></td>
  </tr>
</table>`;
}

export { PRIMARY_COLOR, DARK_TEXT, LIGHT_TEXT, BG_COLOR, CARD_BG };
