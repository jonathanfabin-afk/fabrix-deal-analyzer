// Apply-form backend. Lives in a Google Sheet: Extensions > Apps Script. Deploy as Web app
// (Execute as: Me, Who has access: Anyone). Every lead is saved as a row, you get an email,
// the applicant gets a confirmation from your Gmail.
const OWNER = 'jonathan.fabin@gmail.com';

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (_) { return out({ ok: false }); }
  if (d._honey) return out({ ok: true }); // bot
  const s = (k, n) => String(d[k] || '').trim().slice(0, n);
  const name = s('name', 100), phone = s('phone', 30), email = s('email', 120),
    budget = s('budget', 60), timing = s('timing', 60), notes = s('notes', 2000);
  if (!name || phone.replace(/\D/g, '').length < 9 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return out({ ok: false });

  // ponytail: one submission per email per 10 minutes, so the form can't be used to spam an inbox
  const cache = CacheService.getScriptCache();
  if (cache.get(email.toLowerCase())) return out({ ok: true });
  cache.put(email.toLowerCase(), '1', 600);

  SpreadsheetApp.getActiveSpreadsheet().getSheets()[0].appendRow([new Date(), name, phone, email, budget, timing, notes]);

  const esc = x => x.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rows = [['שם', name], ['טלפון', phone], ['מייל', email], ['תקציב', budget], ['מתי', timing], ['הערות', notes]]
    .map(([k, v]) => `<tr><td style="padding:6px 12px;color:#666">${k}</td><td style="padding:6px 12px"><b>${esc(v)}</b></td></tr>`).join('');
  MailApp.sendEmail({ to: OWNER, replyTo: email, subject: 'מועמד חדש לתוכנית: ' + name,
    htmlBody: `<div dir="rtl"><table>${rows}</table><p><a href="https://wa.me/${phone.replace(/\D/g, '').replace(/^0/, '972')}">לפתוח וואטסאפ איתו</a></p></div>` });
  MailApp.sendEmail({ to: email, name: 'יונתן פבין', replyTo: OWNER, subject: 'הפרטים שלך נקלטו',
    htmlBody: `<div dir="rtl" style="font-size:15px;line-height:1.6">שלום ${esc(name)},<br><br>הפרטים שלך נקלטו בהצלחה. תודה שפנית!<br>אחזור אליך תוך יומיים עסקים, בטלפון או בוואטסאפ, לתיאום שיחת היכרות קצרה.<br><br>יונתן פבין</div>` });
  return out({ ok: true });
}

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
