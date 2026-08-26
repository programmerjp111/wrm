export function formatEmailBodyHtml(html = '') {
  if (!html) return '';
  // Remove inline background / background-color declarations (e.g. from copy-pasting white webpage/word text)
  let formatted = html
    .replace(/(background-color|background)\s*:\s*[^;"]+;?/gi, '')
    .replace(/color\s*:\s*(windowtext|black|#000000|#000|rgb\(\s*0\s*,\s*0\s*,\s*0\s*\))\s*;?/gi, 'color:#ffffff;');

  // Make content images 100% responsive
  formatted = formatted.replace(/<img(\s+[^>]*)?>/gi, (match, attrs) => {
    if (attrs && attrs.includes('style=')) {
      return match.replace(/style="([^"]*)"/i, 'style="max-width:100% !important; height:auto !important; display:block; margin:10px auto; $1"');
    }
    return match.replace('<img', '<img style="max-width:100% !important; height:auto !important; display:block; margin:10px auto;"');
  });

  // Style <p> tags with margin: 0 0 12px 0 & padding: 0 so email output matches editor line spacing 1-to-1
  formatted = formatted.replace(/<p(\s+[^>]*)?>/gi, (match, attrs) => {
    if (attrs && attrs.includes('style=')) {
      return match.replace(/style="([^"]*)"/i, 'style="margin:0 0 12px 0; padding:0; color:#ffffff; line-height:1.65; $1"');
    }
    return '<p style="margin:0 0 12px 0; padding:0; color:#ffffff; line-height:1.65;">';
  });
  return formatted;
}

export function renderEmailTemplate(bodyContent = '', options = {}) {
  const {
    companyName = 'WILHELMINA ROCKY MOUNTAINS',
    websiteText = 'WILHELMINAROCKYMOUNTAINS.COM',
    headerLogoUrl = '/assets/media/email/logo_header.png',
    watermarkUrl = '/assets/media/email/watermark_w.png',
    address = '',
  } = typeof options === 'object' ? options : {};

  // Format and sanitize body HTML content
  const formattedBody = formatEmailBodyHtml(bodyContent);
  const formattedAddress = address ? String(address).trim().replace(/\n/g, '<br/>') : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Wilhelmina Email</title>
</head>
<body style="margin:0; padding:0;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="width:100%; background-color:#000000; border:0; overflow:hidden;">
          
          <!-- White Header Bar with Logo -->
          <tr>
            <td align="center" style="background-color:#ffffff; padding:10px;">
              <img src="${headerLogoUrl}" alt="${companyName}" style="max-width:145px; width:100%; height:auto; display:block; margin:0 auto; border:0;" />
            </td>
          </tr>

          <!-- Main Black Body Container with Responsive Background Watermark -->
          <tr>
            <td align="center" background="${watermarkUrl}" style="background-color:#000000; background-image:url('${watermarkUrl}'); background-repeat:no-repeat; background-position:center center; background-size:85% auto; padding:45px 45px; color:#ffffff;">
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="color:#ffffff; font-size:15px; line-height:1.65; font-family:'Helvetica Neue', Helvetica, Arial, sans-serif; text-align:left;">
                    <div style="color:#ffffff !important;">
                      ${formattedBody}
                    </div>
                    ${formattedAddress ? `<div style="color:#fffff; font-size:13px; font-weight:700; text-decoration:none; letter-spacing:1.5px; text-transform:uppercase; font-family:'Helvetica Neue', Helvetica, Arial, sans-serif;">${formattedAddress}</div>` : ''}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- White Footer Bar -->
          <tr>
            <td align="center" style="background-color:#ffffff; padding:10px 15px; text-align:center;">
              <div style="margin-bottom:${formattedAddress ? '4px' : '0'};">
                <a href="https://${websiteText.toLowerCase()}" target="_blank" style="text-decoration:none; color:#0f172a;">
                  ${websiteText}
                </a>
              </div>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// Backward compatibility alias
export const generateWilhelminaEmailHTML = renderEmailTemplate;

