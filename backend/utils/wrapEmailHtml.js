const path = require('path');
const fs = require('fs');

/**
 * Formats email body HTML to ensure line spacing matches the rich text editor 1-to-1.
 */
function formatEmailBodyHtml(html = '') {
  if (!html) return '';
  let formatted = html;

  // 1. Remove all inline background & background-color declarations (from Word / copy-pasting / CKEditor)
  formatted = formatted
    .replace(/(?:background-color|background)\s*:\s*[^;"]+;?/gi, '')
    .replace(/color\s*:\s*(windowtext|black|#000000|#000|#111|#222|#333|#444|rgb\(\s*0\s*,\s*0\s*,\s*0\s*\))\s*;?/gi, 'color:#ffffff;');

  // 2. Remove inline background attributes like background="..."
  formatted = formatted.replace(/\sbackground=["'][^"']*["']/gi, '');

  // 3. Make content images 100% responsive
  formatted = formatted.replace(/<img(\s+[^>]*)?>/gi, (match, attrs) => {
    if (attrs && attrs.includes('style=')) {
      return match.replace(/style="([^"]*)"/i, 'style="max-width:100% !important; height:auto !important; display:block; margin:10px auto; $1"');
    }
    return match.replace('<img', '<img style="max-width:100% !important; height:auto !important; display:block; margin:10px auto;"');
  });

  // 4. Style <p> tags with margin: 0 0 12px 0 & padding: 0 so email output matches editor line spacing 1-to-1
  formatted = formatted.replace(/<p(\s+[^>]*)?>/gi, (match, attrs) => {
    if (attrs && attrs.includes('style=')) {
      return match.replace(/style="([^"]*)"/i, 'style="margin:0 0 12px 0; padding:0; color:#ffffff; line-height:1.65; $1"');
    }
    return '<p style="margin:0 0 12px 0; padding:0; color:#ffffff; line-height:1.65;">';
  });

  // 5. Override any <a> tags in body to white, no underline
  formatted = formatted.replace(/<a(\s+[^>]*)?>/gi, (match, attrs) => {
    if (attrs && attrs.includes('style=')) {
      return match.replace(/style="([^"]*)"/i, 'style="color:#ffffff !important; text-decoration:none !important; $1"');
    }
    return match.replace(/^<a/, '<a style="color:#ffffff !important; text-decoration:none !important;"');
  });

  // 6. Clean up any empty style="" attributes
  formatted = formatted.replace(/style="\s*;?\s*"/gi, '');

  return formatted;
}

const AgencyDetail = require('../models/AgencyDetail');

/**
 * Wraps any email body content into the Wilhelmina branded HTML email layout.
 * Uses CID attachments ('cid:logo_header', 'cid:watermark_w') for 100% Gmail & webmail rendering.
 */
async function wrapEmailHtml(bodyContent = '', options = {}) {
  const {
    companyName = 'WILHELMINA ROCKY MOUNTAINS',
    websiteText = 'WILHELMINAROCKYMOUNTAINS.COM',
  } = options;

  let address = options.address;
  if (!address) {
    try {
      const agency = await AgencyDetail.findOne();
      if (agency && agency.address) address = agency.address;
    } catch (e) {
      // ignore
    }
  }

  const formattedAddress = address ? String(address).trim().replace(/\n/g, '<br/>') : '';
  let content = bodyContent || '';

  // If the bodyContent is already a full HTML document (e.g. sent from frontend preview)
  if (content.trim().toLowerCase().startsWith('<!doctype') || content.trim().toLowerCase().startsWith('<html')) {
    // Strip white background inline styles from inner text elements (p, span, div)
    let sanitizedHtml = content
      .replace(/(<p[^>]*style="[^"]*)\b(?:background-color|background)\s*:\s*[^;"]+;?/gi, '$1')
      .replace(/(<span[^>]*style="[^"]*)\b(?:background-color|background)\s*:\s*[^;"]+;?/gi, '$1')
      .replace(/(<div[^>]*style="[^"]*)\b(?:background-color|background)\s*:\s*[^;"]+;?/gi, '$1')
      .replace(/color\s*:\s*(windowtext|black|#000000|#000|#111|#222|#333|rgb\(\s*0\s*,\s*0\s*,\s*0\s*\))\s*;?/gi, 'color:#ffffff;')
      // Ensure image URLs use CID attachments for 100% Gmail rendering
      .replace(/src=["'][^"']*logo_header\.png["']/gi, 'src="cid:logo_header"')
      .replace(/background=["'][^"']*watermark_w\.png["']/gi, 'background="cid:watermark_w"')
      .replace(/url\(["']?[^"')]*watermark_w\.png["']?\)/gi, "url('cid:watermark_w')");

    return {
      html: sanitizedHtml,
      attachments: getEmailAttachments(),
    };
  }

  // Format and sanitize body HTML content for standard body text
  const formattedBody = formatEmailBodyHtml(content);

  const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Wilhelmina Email</title>
  <style>
    a { color: inherit !important; text-decoration: none !important; }
  </style>
</head>
<body style="margin:0; padding:0; background-color:#E7E7E7; font-family:'Helvetica Neue', Helvetica, Arial, sans-serif; -webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#E7E7E7; padding:30px 10px; table-layout:fixed;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width:600px; width:100%; background-color:#000000; border:0; overflow:hidden;">
          
          <!-- White Header Bar with Logo -->
          <tr>
            <td align="center" style="background-color:#ffffff; padding:10px;">
              <img src="cid:logo_header" alt="${companyName}" style="max-width:145px; width:100%; height:auto; display:block; margin:0 auto; border:0;" />
            </td>
          </tr>

          <!-- Main Black Body Container with Responsive Background Watermark -->
          <tr>
            <td align="center" background="cid:watermark_w" style="background-color:#000000; background-image:url('cid:watermark_w'); background-repeat:no-repeat; background-position:center center; background-size:85% auto; padding:45px 45px; color:#ffffff;">
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="color:#ffffff; font-size:15px; line-height:1.65; font-family:'Helvetica Neue', Helvetica, Arial, sans-serif; text-align:left;">
                    <div style="color:#ffffff !important;">
                      ${formattedBody}
                    </div>
                    ${formattedAddress ? `<div style="color:#ffffff; font-size:13px; font-weight:700; letter-spacing:1.5px; text-transform:uppercase; font-family:'Helvetica Neue', Helvetica, Arial, sans-serif;"><a style="color:#ffffff !important; text-decoration:none !important; pointer-events:none;">${formattedAddress}</a></div>` : ''}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- White Footer Bar -->
          <tr>
            <td align="center" style="background-color:#ffffff; padding:10px 15px; text-align:center;">
              <div style="margin-bottom:${formattedAddress ? '4px' : '0'};">
                <a href="https://${websiteText.toLowerCase()}" target="_blank" style="color:#000000; font-size:13px; font-weight:700; text-decoration:none; letter-spacing:1.5px; text-transform:uppercase; font-family:'Helvetica Neue', Helvetica, Arial, sans-serif;">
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

  return {
    html: fullHtml,
    attachments: getEmailAttachments(),
  };
}

function getEmailAttachments() {
  const assetsDir = path.join(__dirname, '../storage/app/public/email-assets');
  const logoPath = path.join(assetsDir, 'logo_header.png');
  const watermarkPath = path.join(assetsDir, 'watermark_w.png');

  const attachments = [];

  if (fs.existsSync(logoPath)) {
    attachments.push({
      filename: 'logo_header.png',
      path: logoPath,
      cid: 'logo_header',
    });
  }

  if (fs.existsSync(watermarkPath)) {
    attachments.push({
      filename: 'watermark_w.png',
      path: watermarkPath,
      cid: 'watermark_w',
    });
  }

  return attachments;
}

module.exports = { wrapEmailHtml, getEmailAttachments };
