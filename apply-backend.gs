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
    budget = s('budget', 60), timing = s('timing', 60), notes = s('notes', 2000), source = s('source', 60), utm = s('utm', 60);
  if (!name || phone.replace(/\D/g, '').length < 9 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return out({ ok: false });

  // every submission is saved; only the emails are skipped for a repeat within 10 minutes (anti-spam)
  SpreadsheetApp.getActiveSpreadsheet().getSheets()[0].appendRow([new Date(), name, phone, email, budget, timing, notes, source, utm]);
  const cache = CacheService.getScriptCache(), key = email.toLowerCase();
  if (cache.get(key)) return out({ ok: true });
  cache.put(key, '1', 600);

  const esc = x => x.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rows = [['שם', name], ['טלפון', phone], ['מייל', email], ['תקציב', budget], ['מתי', timing], ['הערות', notes], ['איך הגיע', source + (utm ? ' (' + utm + ')' : '')]]
    .map(([k, v]) => `<tr><td style="padding:6px 12px;color:#666">${k}</td><td style="padding:6px 12px"><b>${esc(v)}</b></td></tr>`).join('');
  MailApp.sendEmail({ to: OWNER, replyTo: email, subject: 'מועמד חדש לתוכנית: ' + name,
    htmlBody: `<div dir="rtl"><table>${rows}</table><p><a href="https://wa.me/${phone.replace(/\D/g, '').replace(/^0/, '972')}">לפתוח וואטסאפ איתו</a></p></div>` });
  MailApp.sendEmail({ to: email, name: 'יונתן פבין', replyTo: OWNER, subject: 'הפרטים שלך נקלטו',
    htmlBody: `<div dir="rtl" style="font-size:15px;line-height:1.6">שלום ${esc(name)},<br><br>הפרטים שלך נקלטו בהצלחה. תודה שפנית!<br>אחזור אליך תוך שני ימי עסקים, בטלפון או בוואטסאפ, לתיאום שיחת היכרות קצרה.<br><br>יונתן פבין</div>` });
  return out({ ok: true });
}

// Property lookup relay for the calculator: realtor.com's GraphQL answers no browser CORS, so the page asks here.
// GET ?id=<realtor property id from the address suggest>. One property per call: its details, then the rentals in its zip.
const RDC = 'https://www.realtor.com/frontdoor/graphql';
const RDC_HEADERS = { 'rdc-client-name': 'RDC_WEB_DETAILS_PAGE', 'rdc-client-version': '3.0.2561' };
const DAILY_CAP = 30; // ponytail: protects the relay from strangers; raise it if you analyze more per day

// Run once from the editor (pick "authorize" and press Run) so Google asks for the external-request permission.
function authorize() { UrlFetchApp.fetch('https://www.realtor.com/', { muteHttpExceptions: true }); }

function rdc(body) {
  const r = UrlFetchApp.fetch(RDC, { method: 'post', contentType: 'application/json', headers: RDC_HEADERS, payload: JSON.stringify(body), muteHttpExceptions: true });
  return r.getResponseCode() === 200 ? JSON.parse(r.getContentText()).data : null;
}

function doGet(e) {
  const id = String((e && e.parameter && e.parameter.id) || '');
  if (!/^\d{5,15}$/.test(id)) return out({ ok: false, error: 'bad_id' });
  const cache = CacheService.getScriptCache(), hit = cache.get('t' + id);
  if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);

  const props = PropertiesService.getScriptProperties(), day = 'n' + new Date().toISOString().slice(0, 10);
  const used = Number(props.getProperty(day) || 0);
  if (used >= DAILY_CAP) return out({ ok: false, error: 'cap' });
  props.setProperty(day, String(used + 1));

  const d = rdc({ operationName: 'HomeDetail', variables: { property_id: id },
    query: 'query HomeDetail($property_id: ID!){home(property_id:$property_id){property_id status list_price last_sold_price ' +
      'description{beds baths sqft year_built type} location{address{line city state_code postal_code}} ' +
      'tax_history{year tax} hoa{fee} estimates{current_values{estimate source{name}}} photos(limit:80, https:true){href tags{label probability}} description{text} details{category text} mortgage{estimate{monthly_payment_details{type amount}}}}}' });
  const home = d && d.home;
  if (!home) return out({ ok: false, error: 'not_found' });

  const zip = home.location && home.location.address && home.location.address.postal_code;
  const s = zip && rdc({ operationName: 'ConsumerSearchQuery', variables: { limit: 50, offset: 0, client_data: { device_data: { device_type: 'web' } },
    query: { primary: true, status: ['for_rent'], search_location: { location: zip } } },
    query: 'query ConsumerSearchQuery($query: HomeSearchCriteria!, $limit: Int, $offset: Int, $client_data: JSON){home_search(query:$query, limit:$limit, offset:$offset, client_data:$client_data){results{list_price description{beds}}}}' });
  const rents = ((s && s.home_search && s.home_search.results) || []).filter(r => r.list_price).map(r => [r.description && r.description.beds, r.list_price]);

  const json = JSON.stringify({ ok: true, home, rents });
  cache.put('t' + id, json, 21600);
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
