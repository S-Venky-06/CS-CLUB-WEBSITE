const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

// Tests never read real service credentials or send external requests.
Object.assign(process.env, { NODE_ENV: 'test', SESSION_SECRET: 'test-only-secret-with-at-least-32-characters',
  GOOGLE_SERVICE_ACCOUNT: '', GOOGLE_SPREADSHEET_ID: '', BREVO_API_KEY: '',
  CASHFREE_APP_ID: '', CASHFREE_SECRET_KEY: '', ADMIN_EMAILS: '', SUPER_ADMIN_EMAILS: '' });
const sheetsClient = require('../dist/repositories/googleSheets.client.js');
const writes = [];
let memberRole = 'admin';
let eventRows = [];
let registrationRows = [];
let settingsRows = [];
let settingsError = null;
let batchReads = 0;
const batchUpdates = [];
const activity = [];
function readRange(range) {
  if (range.startsWith('Members!')) return [['admin@example.test', 'Admin', memberRole, 'TRUE', '0']];
  if (range.startsWith('Events!')) return eventRows;
  if (range.startsWith('Settings!')) { if (settingsError) throw settingsError; return settingsRows; }
  if (range.startsWith('ActivityLog!')) return [];
  return registrationRows;
}
sheetsClient.getSheetsClient = () => ({ spreadsheets: {
  get: async () => ({ data: {} }),
  values: {
    get: async ({ range }) => ({ data: { values: readRange(range) } }),
    batchGet: async ({ ranges }) => {
      batchReads += 1;
      return { data: { valueRanges: ranges.map(range => ({ values: readRange(range) })) } };
    },
    batchUpdate: async (request) => { batchUpdates.push(request); return { data: {} }; },
    append: async (request) => { (request.range.startsWith('ActivityLog!') ? activity : writes).push(request); return { data: {} }; },
    update: async (request) => { writes.push(request); return { data: {} }; },
  },
} });
const { generateToken, verifyToken } = require('../dist/utils/token.js');
const { parseRegistrationRow } = require('../dist/repositories/registrationRow.js');
const { eventRegistrationSchema } = require('../dist/validators/registration.schema.js');
const { validate } = require('../dist/validators/validate.js');
const { registerForEvent } = require('../dist/services/registration.service.js');
const { escapeHtml } = require('../dist/utils/escapeHtml.js');
const { Cashfree } = require('cashfree-pg');
const app = require('../dist/app.js').default;
const user = { email: 'admin@example.test', name: 'Admin', picture: '', role: 'admin', loginAt: new Date().toISOString() };
let server;
let base;
before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}/api/v1`;
});
after(() => new Promise(resolve => server.close(resolve)));
const call = (path, body, token = generateToken(user)) => fetch(base + path, {
  method: body === undefined ? 'GET' : 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  ...(body === undefined ? {} : { body: JSON.stringify(body) }),
});

test('tokens reject tampering, malformed users, expiration, and future login times', () => {
  const token = generateToken(user);
  assert.deepEqual(verifyToken(token), user);
  assert.equal(verifyToken(token + 'x'), null);
  for (const payload of [{ ...user, role: 'owner' }, { ...user, loginAt: 'invalid' },
    { ...user, loginAt: new Date(Date.now() - 86400001).toISOString() },
    { ...user, loginAt: new Date(Date.now() + 60000).toISOString() }]) {
    assert.equal(verifyToken(generateToken(payload)), null);
  }
});

test('invalid bearer cannot reuse an authenticated session cookie', async () => {
  const response = await call('/auth/me');
  assert.equal(response.status, 200);
  const cookie = response.headers.get('set-cookie').split(';')[0];
  const rejected = await fetch(base + '/auth/me', { headers: { Cookie: cookie, Authorization: 'Bearer invalid' } });
  assert.equal(rejected.status, 401);
});

test('old admin token loses access when member role is demoted or unknown', async () => {
  for (const role of ['member', 'owner', 'toString', '__proto__']) {
    memberRole = role;
    assert.equal((await call('/admin/events')).status, 403);
  }
  memberRole = 'admin';
  assert.equal((await call('/admin/events')).status, 200);
});

test('new event persists its location', async () => {
  writes.length = 0;
  const response = await call('/admin/events', { eventId: 'test-event', title: 'Test event',
    description: 'Regression test event', date: '2030-01-02T10:00:00Z', deadline: '2030-01-01T10:00:00Z',
    capacity: 20, status: 'active', price: 0, location: 'Lab 42' });
  assert.equal(response.status, 201);
  assert.equal(writes.find(write => write.range === 'Events!A2:K2').requestBody.values[0][7], 'Lab 42');
});

test('request schemas apply defaults and discard unknown input', () => {
  const body = { eventId: 'event', phone: '1234567890', year: '2', section: 'A', branch: 'CSE', rollNumber: 'R1', injected: true };
  const req = { body };
  let passed = false;
  validate(eventRegistrationSchema)(req, {}, () => { passed = true; });
  assert.equal(passed, true);
  assert.equal(req.body.teamSize, 1);
  assert.deepEqual(req.body.teamMembers, []);
  assert.equal(req.body.injected, undefined);
  for (const teamSize of [0, -1, 1.5, 5, 2]) {
    assert.equal(eventRegistrationSchema.safeParse({ ...body, teamSize }).success, false);
  }
  const member = { name: 'Member', email: 'member@example.test', phone: '1234567890', rollNumber: ' r1 ', branch: 'CSE', section: 'A' };
  assert.equal(eventRegistrationSchema.safeParse({ ...body, teamSize: 2, teamMembers: [member] }).success, false);
});

test('malformed cells are isolated, email status survives and legacy attendance is preserved', () => {
  const row = ['REG1', 'evt', 'a@example.test', 'A', '', 1234567890, '2', 'A', 'CSE', 'R1', '', 'TRUE', 'FREE', '', 'NaN', '{broken', 'SENT'];
  const reg = parseRegistrationRow(row);
  assert.deepEqual(reg.teamMembers, []);
  assert.deepEqual(reg.attendedMembers, ['R1']);
  assert.equal(reg.emailStatus, 'SENT');
  assert.equal(reg.phone, '1234567890');
  assert.equal(reg.teamSize, 1);
  row[11] = '{}'; row[15] = '[null, 1, {}]';
  assert.deepEqual(parseRegistrationRow(row).attendedMembers, []);
  assert.deepEqual(parseRegistrationRow(row).teamMembers, []);
});

test('bad JSON and oversized requests return client errors', async () => {
  for (const [body, status] of [['{broken', 400], [JSON.stringify({ data: 'x'.repeat(11000) }), 413]]) {
    const response = await fetch(base + '/auth/google', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
    assert.equal(response.status, status);
    assert.equal((await response.json()).success, false);
  }
});

test('unlisted Vercel lookalike origin is denied', async () => {
  const response = await fetch(base + '/health', { headers: { Origin: 'https://cs-club-website-attacker.vercel.app' } });
  assert.equal(response.status, 403);
});

test('legacy registration rejects paid events and preserves free team details', async () => {
  eventRows = [['team-event', 'Team Event', 'An event', '2030-01-02T10:00:00Z', '100', '2030-01-01T10:00:00Z', 'active', 'Lab', '50']];
  const leader = { email: 'LEADER@example.test', name: 'Leader' };
  const member = { name: 'Member', email: 'member@example.test', phone: '1234567890', rollNumber: 'R2', branch: 'CSE', section: 'A' };
  const input = { eventId: 'team-event', phone: '1234567890', year: '2', section: 'A', branch: 'CSE', rollNumber: 'R1',
    teamSize: 2, teamName: 'Blue', teamMembers: [member] };
  await assert.rejects(registerForEvent(input, leader), /payment checkout/);
  eventRows[0][8] = '0';
  const reg = await registerForEvent(input, leader);
  assert.equal(reg.teamName, 'Blue');
  assert.equal(reg.paymentStatus, 'FREE');
  assert.equal(reg.email, 'leader@example.test');
  assert.equal(reg.teamSize, 2);
  assert.deepEqual(reg.teamMembers, [member]);
  eventRows = [];
});

test('confirmation email text cannot inject HTML', () => {
  assert.equal(escapeHtml('<img src=x> & "quoted"'), '&lt;img src=x&gt; &amp; &quot;quoted&quot;');
});

test('admin input rejects string booleans and unknown roles', async () => {
  memberRole = 'super_admin';
  const response = await call('/admin/members', { email: 'new@example.test', name: 'New', role: 'owner' });
  assert.equal(response.status, 422);
  for (const [path, method, body] of [
    ['/admin/settings', 'PATCH', { registrationOpen: 'false' }],
    ['/admin/announcements/ANN-1/active', 'PATCH', { active: 'false' }],
  ]) {
    const result = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${generateToken(user)}` }, body: JSON.stringify(body) });
    assert.equal(result.status, 422);
  }
  memberRole = 'admin';
});

// Applies recorded Sheets writes to registrationRows so multi-step payment flows see their own updates.
function applyRegistrationWrites() {
  for (const { range, requestBody } of writes.splice(0)) {
    if (!range.startsWith('Registrations!')) continue;
    const [, column, row] = range.match(/^Registrations!([A-Z])(\d+)/);
    if (range === 'Registrations!A2:R2' && !registrationRows.length) { registrationRows.push([...requestBody.values[0]]); continue; }
    requestBody.values[0].forEach((value, i) => { registrationRows[row - 2][column.charCodeAt(0) - 65 + i] = value; });
  }
}

test('payment is confirmed only when it covers the team on file', async (t) => {
  eventRows = [['paid-event', 'Paid Event', 'An event', '2030-01-02T10:00:00Z', '100', '2030-01-01T10:00:00Z', 'active', 'Lab', '50']];
  registrationRows = [];
  writes.length = 0;
  const orders = new Map();
  t.mock.method(Cashfree.prototype, 'PGCreateOrder', async (request) => {
    orders.set(request.order_id, request);
    return { data: { payment_session_id: 'session', order_id: request.order_id } };
  });
  t.mock.method(Cashfree.prototype, 'PGFetchOrder', async (id) => ({ data: { ...orders.get(id), cf_order_id: 'cf-1', order_status: 'PAID' } }));
  t.mock.method(Cashfree.prototype, 'PGVerifyWebhookSignature', () => ({}));
  t.after(() => { eventRows = []; registrationRows = []; writes.length = 0; });

  const checkout = async (teamSize) => {
    const teamMembers = Array.from({ length: teamSize - 1 }, (_, i) => ({ name: `M${i}`, email: `m${i}@example.test`,
      phone: '1234567890', rollNumber: `M${i}`, branch: 'CSE', section: 'A' }));
    const response = await call('/payments/create-order', { eventId: 'paid-event', phone: '1234567890', year: '2', section: 'A',
      branch: 'CSE', rollNumber: 'R1', teamSize, teamMembers, teamName: teamSize > 1 ? 'Team' : '' });
    assert.equal(response.status, 200);
    applyRegistrationWrites();
    return (await response.json()).data;
  };
  const verify = async ({ orderId, registrationId }) => {
    const body = await (await call('/payments/verify', { orderId, registrationId })).json();
    applyRegistrationWrites();
    return body.data.orderStatus;
  };
  const webhook = async ({ orderId }) => {
    const response = await call('/webhooks/cashfree', { type: 'PAYMENT_SUCCESS_WEBHOOK', data: {
      order: orders.get(orderId), payment: { cf_payment_id: 'cf-pay-1' } } });
    applyRegistrationWrites();
    return response.status;
  };
  const row = () => parseRegistrationRow(registrationRows[0]);

  const four = await checkout(4);
  assert.equal(orders.get(four.orderId).order_amount, 200);
  await new Promise(resolve => setTimeout(resolve, 2)); // order IDs embed a millisecond timestamp

  // Retrying with a smaller team must shrink the saved team along with the price.
  const one = await checkout(1);
  assert.equal(one.registrationId, four.registrationId);
  assert.equal(registrationRows.length, 1);
  assert.equal(orders.get(one.orderId).order_amount, 50);
  assert.equal(row().teamSize, 1);
  assert.deepEqual(row().teamMembers, []);
  assert.equal(row().teamName, '');
  await new Promise(resolve => setTimeout(resolve, 2));

  // Growing the team and then paying the older, cheaper order must not confirm it by either path.
  const three = await checkout(3);
  assert.equal(row().teamSize, 3);
  assert.equal(await verify(one), 'AMOUNT_MISMATCH');
  assert.equal(row().paymentStatus, 'PENDING');
  assert.equal(await webhook(one), 200);
  assert.equal(row().paymentStatus, 'PENDING');

  // The matching order still confirms by either path.
  assert.equal(await webhook(three), 200);
  assert.equal(row().paymentStatus, 'CONFIRMED');
  assert.equal(row().transactionId, 'cf-pay-1');
  registrationRows[0][12] = 'PENDING';
  assert.equal(await verify(three), 'PAID');
  assert.equal(row().paymentStatus, 'CONFIRMED');
  assert.equal(row().teamSize, 3);
});

test('abandoned checkouts release their place and holders can retry', async (t) => {
  eventRows = [['full-event', 'Full Event', 'An event', '2030-01-02T10:00:00Z', '1', '2030-01-01T10:00:00Z', 'active', 'Lab', '50']];
  writes.length = 0;
  t.after(() => { eventRows = []; registrationRows = []; writes.length = 0; });
  let order;
  t.mock.method(Cashfree.prototype, 'PGCreateOrder', async (request) => {
    order = request;
    return { data: { payment_session_id: 'session', order_id: request.order_id } };
  });
  const minutesAgo = (minutes) => new Date(Date.now() - minutes * 60_000).toISOString();
  const reg = (email, status, minutes) => ['REG-' + email, 'full-event', email, 'Someone', minutesAgo(minutes),
    '1234567890', '2', 'A', 'CSE', 'R9', '', '[]', status, '', '1', '', '', ''];
  const checkout = async (...rows) => {
    registrationRows = rows;
    return (await call('/payments/create-order', { eventId: 'full-event', phone: '1234567890', year: '2',
      section: 'A', branch: 'CSE', rollNumber: 'R1' })).status;
  };
  const other = 'other@example.test';

  // Someone else holds the only place while they could still be paying, or once registered.
  assert.equal(await checkout(reg(other, 'PENDING', 0)), 400);
  assert.equal(await checkout(reg(other, 'PENDING', 29)), 400);
  for (const status of ['CONFIRMED', 'SUCCESS', 'FREE', '']) assert.equal(await checkout(reg(other, status, 600)), 400, status);

  // An abandoned or failed payment gives the place back.
  assert.equal(await checkout(reg(other, 'PENDING', 31)), 200);
  assert.equal(await checkout(reg(other, 'FAILED', 0)), 200);

  // The order must stop accepting payments before the 30-minute hold ends.
  const expiresIn = (Date.parse(order.order_expiry_time) - Date.now()) / 60_000;
  assert.ok(expiresIn > 18 && expiresIn < 25, `order expires in ${expiresIn} minutes`);

  // The holder of the last place can retry, which renews the hold.
  writes.length = 0;
  assert.equal(await checkout(reg(user.email, 'PENDING', 10)), 200);
  const renewed = writes.find(write => write.range === 'Registrations!A2:R2').requestBody.values[0];
  assert.ok(Date.now() - Date.parse(renewed[4]) < 60_000);

  // Once their hold has lapsed and someone else registered, they cannot take the event over capacity.
  assert.equal(await checkout(reg(user.email, 'PENDING', 31), reg(other, 'CONFIRMED', 5)), 400);

  // Free registration applies the same rule.
  eventRows[0][8] = '0';
  const args = [{ eventId: 'full-event', phone: '1234567890', year: '2', section: 'A', branch: 'CSE', rollNumber: 'R1',
    teamSize: 1, teamMembers: [] }, { email: 'leader@example.test', name: 'Leader' }];
  registrationRows = [reg(other, 'PENDING', 5)];
  await assert.rejects(registerForEvent(...args), /full capacity/);
  registrationRows = [reg(other, 'PENDING', 31)];
  assert.equal((await registerForEvent(...args)).paymentStatus, 'FREE');
});

const openEvent = (id, price, extra = []) => [id, 'Open Event', 'An event', '2030-01-02T10:00:00Z', '10', '2030-01-01T10:00:00Z', 'active', 'Lab', String(price), ...extra];
const soloForm = (eventId) => ({ eventId, phone: '1234567890', year: '2', section: 'A', branch: 'CSE', rollNumber: 'R1' });
function resetData() {
  eventRows = []; registrationRows = []; settingsRows = []; settingsError = null; writes.length = 0; batchUpdates.length = 0;
}

test('closing registration stops paid and free sign-ups, and an unreadable setting never reopens it', async (t) => {
  t.after(resetData);
  t.mock.method(Cashfree.prototype, 'PGCreateOrder', async (request) => ({ data: { payment_session_id: 's', order_id: request.order_id } }));
  for (const price of [0, 50]) {
    resetData();
    eventRows = [openEvent('evt', price)];
    settingsRows = [['registrationOpen', 'FALSE']];
    const closed = await call('/payments/create-order', soloForm('evt'));
    assert.equal(closed.status, 400);
    assert.match((await closed.json()).message, /closed/);
    settingsError = new Error('Quota exceeded');
    assert.equal((await call('/payments/create-order', soloForm('evt'))).status, 500);
    assert.equal(writes.length, 0);
    settingsError = new Error("Unable to parse range: Settings!A2:B100"); // The tab was never created.
    assert.ok((await call('/payments/create-order', soloForm('evt'))).ok);
  }
});

test('repeating a free registration after a lost reply succeeds without a second row', async (t) => {
  t.after(resetData);
  eventRows = [openEvent('evt', 0)];
  const first = await (await call('/payments/create-order', soloForm('evt'))).json();
  applyRegistrationWrites();
  settingsRows = [['registrationOpen', 'FALSE']];
  const again = await call('/payments/create-order', soloForm('evt'));
  assert.equal(again.status, 201);
  assert.equal((await again.json()).data.registrationId, first.data.registrationId);
  assert.equal(writes.length, 0);
});

test('team size limits come from the event and default to 1 to 4', async (t) => {
  t.after(resetData);
  eventRows = [openEvent('evt', 0, ['3', '4'])];
  const response = await call('/payments/create-order', soloForm('evt'));
  assert.equal(response.status, 400);
  assert.match((await response.json()).message, /teams of 3 to 4/);
  eventRows = [openEvent('evt', 0)];
  assert.equal((await call('/payments/create-order', soloForm('evt'))).status, 201);
});

test('orders fit provider limits and return people to the events page', async (t) => {
  t.after(resetData);
  let order;
  t.mock.method(Cashfree.prototype, 'PGCreateOrder', async (request) => { order = request; return { data: { payment_session_id: 's', order_id: request.order_id } }; });
  eventRows = [openEvent('evt', 50)];
  const longEmail = `${'long.name'.repeat(6)}@example.test`;
  const response = await call('/payments/create-order', soloForm('evt'), generateToken({ ...user, email: longEmail }));
  assert.equal(response.status, 200);
  assert.ok(order.customer_details.customer_id.length <= 50);
  assert.match(order.customer_details.customer_id, /^[a-z0-9]+$/);
  assert.match(order.order_meta.return_url, /^https?:\/\/[^,]+\/events\?order_id=\{order_id\}$/);
});

test('a payment is confirmed once, and only bad signatures are refused for good', async (t) => {
  t.after(resetData);
  eventRows = [openEvent('evt', 50)];
  const row = (status) => ['REG-EVT-1', 'evt', user.email, 'A', new Date().toISOString(), '1234567890', '2', 'A', 'CSE', 'R1', '', '[]', status, '', '1', '', '', ''];
  const paid = { type: 'PAYMENT_SUCCESS_WEBHOOK', data: { order: { order_id: 'ORDER_REG-EVT-1_1', order_amount: 50, order_currency: 'INR' }, payment: { cf_payment_id: 'p1' } } };
  assert.equal((await call('/webhooks/cashfree', paid)).status, 400);

  t.mock.method(Cashfree.prototype, 'PGVerifyWebhookSignature', () => ({}));
  registrationRows = [row('PENDING')];
  assert.equal((await call('/webhooks/cashfree', paid)).status, 200);
  assert.equal(writes.length, 1);
  registrationRows = [row('CONFIRMED')];
  writes.length = 0;
  assert.equal((await call('/Webhooks/cashfree', paid)).status, 200); // Express ignores case, so raw parsing must too.
  assert.equal(writes.length, 0);
  registrationRows = [];
  assert.equal((await call('/webhooks/cashfree', paid)).status, 500);
});

test('the featured event is null when none is open and otherwise reports places left', async (t) => {
  t.after(resetData);
  const none = await fetch(base + '/events/featured');
  assert.equal(none.status, 200);
  assert.equal((await none.json()).data, null);
  // The website keeps its own copy. A second one here made admin changes show up late and out of step.
  for (const path of ['/events/featured', '/events/past', '/announcements']) {
    assert.match((await fetch(base + path)).headers.get('cache-control'), /no-store/);
  }

  eventRows = [['old', 'Past deadline', 'x', '2020-01-02T10:00:00Z', '5', '2020-01-01T10:00:00Z', 'active', '', '0'], openEvent('evt', 50, ['1', '2'])];
  registrationRows = [['REG-1', 'evt', 'a@example.test', 'A', '', '', '', '', '', '', '', '[]', 'CONFIRMED']];
  settingsRows = [['registrationOpen', 'FALSE']];
  batchReads = 0;
  const { data } = await (await fetch(base + '/events/featured')).json();
  assert.equal(data.eventId, 'evt');
  assert.equal(data.placesLeft, 9);
  assert.equal(data.registrationOpen, false);
  assert.deepEqual([data.teamMin, data.teamMax], [1, 2]);
  assert.equal(batchReads, 1);
});

test('an event past its closing date stays open until an admin marks it finished', async (t) => {
  t.after(resetData);
  const late = openEvent('evt', 0);
  late[3] = late[5] = '2020-01-01T10:00:00Z';
  eventRows = [late];
  const { data } = await (await fetch(base + '/events/featured')).json();
  assert.equal(data.eventId, 'evt');
  assert.equal((await call('/registrations', soloForm('evt'))).status, 201);

  late[6] = 'completed';
  registrationRows = [];
  assert.equal((await (await fetch(base + '/events/featured')).json()).data, null);
  assert.equal((await call('/registrations', soloForm('evt'))).status, 400);
});

test('people sharing one campus address are not signed out or blocked by each other', async () => {
  const student = (i) => generateToken({ ...user, email: `student${i}@example.test`, role: 'member' });
  const statuses = await Promise.all(Array.from({ length: 150 }, (_, i) => call('/auth/me', undefined, student(i)).then(response => response.status)));
  assert.deepEqual([...new Set(statuses)], [200]);
});

test('settings are saved in one write and admin actions are still logged', async (t) => {
  t.after(resetData);
  settingsRows = [['clubName', 'Old'], ['registrationOpen', 'TRUE']];
  activity.length = 0;
  const response = await fetch(base + '/admin/settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${generateToken(user)}` },
    body: JSON.stringify({ clubName: 'New', registrationOpen: false, clubGithub: 'https://github.com/example' }) });
  assert.equal(response.status, 200);
  assert.equal(batchUpdates.length, 1);
  assert.deepEqual(batchUpdates[0].requestBody.data, [{ range: 'Settings!B2', values: [['New']] }, { range: 'Settings!B3', values: [['FALSE']] }]);
  assert.deepEqual(writes.map(write => write.requestBody.values), [[['clubGithub', 'https://github.com/example']]]);
  assert.equal(activity.length, 1);
});

test('check-in marks one person without undoing the rest of the team', async (t) => {
  t.after(resetData);
  const mates = JSON.stringify([{ name: 'B', email: 'b@example.test', phone: '1234567890', rollNumber: 'R2', branch: 'CSE', section: 'A' }]);
  registrationRows = [['REG-A', 'e', 'a@example.test', 'A', '', '', '', '', '', 'R1', '', '["R1"]', 'CONFIRMED', '', '2', mates]];
  batchUpdates.length = 0;
  const response = await call('/admin/attendance', { marks: [
    { registrationId: 'REG-A', rollNumber: 'R2', present: true }, { registrationId: 'REG-A', rollNumber: 'R9', present: true }] });
  assert.equal(response.status, 200);
  const { data } = await response.json();
  assert.deepEqual([data.saved.length, data.unknown.length], [1, 1]);
  assert.deepEqual(batchUpdates[0].requestBody.data, [{ range: 'Registrations!L2', values: [['["R1","R2"]']] }]);
  assert.equal((await call('/admin/attendance', { marks: [] })).status, 422);
  assert.equal((await call('/admin/attendance', { marks: [{ registrationId: 'REG-A', rollNumber: 'R2', present: 'yes' }] })).status, 422);
});

test('the summary counts people, unpaid places and failed emails', async (t) => {
  t.after(resetData);
  const mates = JSON.stringify([{ name: 'B', email: 'b@example.test', phone: '1234567890', rollNumber: 'R2', branch: 'CSE', section: 'A' }]);
  eventRows = [openEvent('sum', 50)];
  registrationRows = [
    ['REG-A', 'sum', 'a@example.test', 'A', '', '', '', '', '', 'R1', '', '["R1"]', 'CONFIRMED', '', '2', mates, 'FAILED'],
    ['REG-B', 'sum', 'c@example.test', 'C', new Date().toISOString(), '', '', '', '', 'R3', '', '[]', 'PENDING', '', '1', '', ''],
  ];
  const { data } = await (await call('/admin/summary')).json();
  assert.equal(data.failedEmails, 1);
  assert.deepEqual((({ placesTaken, registered, people, present, unpaid }) => ({ placesTaken, registered, people, present, unpaid }))(data.activeEvents[0]),
    { placesTaken: 2, registered: 1, people: 2, present: 1, unpaid: 1 });
});

test('resending an email reports failure instead of claiming success', async (t) => {
  t.after(resetData);
  eventRows = [openEvent('mail', 0)];
  registrationRows = [['REG-M', 'mail', 'm@example.test', 'M', '', '', '', '', '', 'R1', '', '[]', 'FREE', '', '1', '', 'FAILED']];
  // No email key is set in tests, so nothing can be sent.
  assert.equal((await call('/admin/registrations/REG-M/resend-email', {})).status, 502);
  const { data } = await (await call('/admin/registrations/resend-failed-emails', {})).json();
  assert.deepEqual(data, { sentIds: [], remaining: 1, stopped: true });
});
