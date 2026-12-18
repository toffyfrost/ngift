/**
 * ngift — Google Apps Script Email Sender (Web App)
 *
 * วิธีติดตั้ง:
 * 1. เข้า https://script.google.com/ กด "New project"
 * 2. วางโค้ดนี้แทนที่ Code.gs แล้วกด Save
 * 3. (แนะนำ) ไปที่ Project Settings -> Script Properties -> Add script property:
 *    - Property: GAS_MAIL_SECRET
 *    - Value:    ตั้งรหัสลับสุ่มยาวๆ ของคุณเอง (ต้องตรงกับค่าใน Netlify Env)
 * 4. กด Deploy -> New deployment -> Select type: Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. คัดลอก Web app URL ไปใส่ใน Netlify Environment Variables:
 *    - GAS_MAIL_WEBHOOK_URL = <Web app URL>
 *    - GAS_MAIL_SECRET      = <รหัสลับเดียวกับข้อ 3>
 *    - MAIL_SENDER_NAME     = ngift Team (ไม่บังคับ)
 */

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var data = JSON.parse(raw);

    var expectedSecret = PropertiesService.getScriptProperties().getProperty('GAS_MAIL_SECRET') || '';
    if (expectedSecret && data.secret !== expectedSecret) {
      return jsonResponse({ ok: false, error: 'Invalid secret' });
    }

    var to = (data.to || '').trim();
    var subject = (data.subject || '').trim();
    var html = data.html || '';
    var text = data.text || '';
    var senderName = data.senderName || 'ngift Team';

    if (!to || !subject) {
      return jsonResponse({ ok: false, error: 'Missing to or subject' });
    }

    GmailApp.sendEmail(to, subject, text || subject, {
      htmlBody: html,
      name: senderName,
    });

    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function doGet() {
  return jsonResponse({ ok: true, service: 'ngift-gas-mail' });
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
