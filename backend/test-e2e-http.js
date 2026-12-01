/**
 * ============================================================
 * test-e2e-http.js - End-to-End HTTP API Server Integration Audit
 * ============================================================
 */
import { createApp } from './dist/app.js';
import { getDB } from './dist/db/index.js';
import { runMigrations } from './dist/db/migrations.js';
import { seedDatabase } from './dist/db/seed.js';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (!condition) {
    console.error(`  ❌ FAIL: ${message}`);
    failed++;
    throw new Error(`Assertion failed: ${message}`);
  } else {
    console.log(`  ✅ PASS: ${message}`);
    passed++;
  }
}

async function runHttpAudit() {
  console.log('\n============================================================');
  console.log('🌐 RUNNING END-TO-END HTTP API SERVER INTEGRATION AUDIT');
  console.log('============================================================\n');

  const db = getDB();
  await runMigrations(db);
  await seedDatabase(db);

  const app = createApp();
  const PORT = 5055;
  const server = await new Promise((resolve) => {
    const s = app.listen(PORT, () => resolve(s));
  });

  const BASE_URL = `http://127.0.0.1:${PORT}`;

  try {
    // 1. Health check
    console.log('🔹 1. Testing GET /health');
    const healthRes = await fetch(`${BASE_URL}/health`);
    const healthJson = await healthRes.json();
    assert(healthRes.status === 200, 'GET /health returns HTTP 200');
    assert(healthJson.status === 'UP', 'Health status is UP');

    // 2. Get packages
    console.log('\n🔹 2. Testing GET /api/topup/packages');
    const pkgRes = await fetch(`${BASE_URL}/api/topup/packages`);
    const pkgJson = await pkgRes.json();
    assert(pkgRes.status === 200, 'GET /api/topup/packages returns HTTP 200');
    assert(pkgJson.success === true && pkgJson.data.length >= 4, `Packages loaded from DB: found ${pkgJson.data.length} packages`);

    // 3. Get merchants & categories
    console.log('\n🔹 3. Testing GET /api/merchants & categories');
    const merchRes = await fetch(`${BASE_URL}/api/merchants`);
    const merchJson = await merchRes.json();
    assert(merchRes.status === 200, 'GET /api/merchants returns HTTP 200');
    assert(merchJson.success === true && merchJson.data.length >= 3, `Merchants loaded from DB: found ${merchJson.data.length} merchants`);

    const catRes = await fetch(`${BASE_URL}/api/merchants/categories`);
    const catJson = await catRes.json();
    assert(catRes.status === 200, 'GET /api/merchants/categories returns HTTP 200');
    assert(catJson.success === true && catJson.data.length >= 3, `Categories loaded from DB: found ${catJson.data.length} categories`);

    // 4. Auth flow: Send OTP and Verify OTP
    console.log('\n🔹 4. Testing POST /api/auth/send-otp & verify-otp');
    const testEmail = `e2e.audit.${Date.now()}@example.com`;
    const testPhone = '09' + Math.floor(10000000 + Math.random() * 90000000);
    const sendOtpRes = await fetch(`${BASE_URL}/api/auth/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, phone: testPhone }),
    });
    const sendOtpJson = await sendOtpRes.json();
    assert(sendOtpRes.status === 200, 'POST /api/auth/send-otp returns HTTP 200');
    assert(sendOtpJson.success === true, 'OTP dispatch response is success');

    // Query DB for generated OTP
    const otpRow = await db.queryOne(`SELECT otp FROM otp_codes WHERE email = $1 ORDER BY created_at DESC LIMIT 1`, [testEmail]);
    assert(otpRow !== null, `Retrieved OTP from DB: ${otpRow.otp}`);

    const verifyRes = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, otp: otpRow.otp }),
    });
    const verifyJson = await verifyRes.json();
    assert(verifyRes.status === 200, 'POST /api/auth/verify-otp returns HTTP 200');
    assert(verifyJson.success === true && verifyJson.data.token, 'JWT Token issued');
    const userToken = verifyJson.data.token;
    const userId = verifyJson.data.user.id;

    // 5. Authenticated /me
    console.log('\n🔹 5. Testing GET /api/auth/me (JWT Protected)');
    const meRes = await fetch(`${BASE_URL}/api/auth/me`, {
      headers: { 'Authorization': `Bearer ${userToken}` },
    });
    const meJson = await meRes.json();
    assert(meRes.status === 200, 'GET /api/auth/me returns HTTP 200');
    assert(meJson.data.user.id === userId, 'Retrieved authenticated user profile');

    // 6. Create Topup Order & SePay Webhook Idempotency via HTTP POST
    console.log('\n🔹 6. Testing POST /api/topup/orders & POST /api/webhooks/sepay');
    const createOrderRes = await fetch(`${BASE_URL}/api/topup/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userToken}`,
      },
      body: JSON.stringify({ package_id: pkgJson.data[0].id }),
    });
    const createOrderJson = await createOrderRes.json();
    assert(createOrderRes.status === 201, 'POST /api/topup/orders returns HTTP 201 Created');
    const orderCode = createOrderJson.data.order_code;
    const orderAmount = createOrderJson.data.amount;
    assert(orderCode.startsWith('NAP'), `Created Topup order code: ${orderCode}`);

    // Call SePay webhook via HTTP
    const sepayPayload = {
      id: Date.now(),
      gateway: 'MBBank',
      accountNumber: '0987654321',
      transferAmount: orderAmount,
      content: `NAP TIEN DON HANG ${orderCode} VIETQR`,
      referenceCode: `SEPAY_REF_${Date.now()}`,
    };

    const webhookHttpRes1 = await fetch(`${BASE_URL}/api/webhooks/sepay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sepayPayload),
    });
    const webhookHttpJson1 = await webhookHttpRes1.json();
    assert(webhookHttpRes1.status === 200, 'First SePay Webhook HTTP returns 200 OK');
    assert(webhookHttpJson1.success === true, 'SePay Webhook processed successfully');

    // Verify wallet balance after topup
    const meAfterTopupRes = await fetch(`${BASE_URL}/api/auth/me`, {
      headers: { 'Authorization': `Bearer ${userToken}` },
    });
    const meAfterTopupJson = await meAfterTopupRes.json();
    console.log('  DEBUG meAfterTopupJson:', JSON.stringify(meAfterTopupJson));
    assert(Number(meAfterTopupJson.data.wallet.balance) === orderAmount, `Wallet balance is ${orderAmount} VND`);

    // Call SePay webhook 2nd time with exact same payload (Idempotency test via HTTP)
    console.log('  Testing webhook duplicate delivery (Idempotency)...');
    const webhookHttpRes2 = await fetch(`${BASE_URL}/api/webhooks/sepay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sepayPayload),
    });
    const webhookHttpJson2 = await webhookHttpRes2.json();
    assert(webhookHttpRes2.status === 200, 'Second SePay Webhook HTTP returns 200 OK');
    assert(webhookHttpJson2.success === true, 'Second Webhook returned 200 with idempotent guard');

    const meAfterDoubleWebhook = await fetch(`${BASE_URL}/api/auth/me`, {
      headers: { 'Authorization': `Bearer ${userToken}` },
    });
    const meDoubleJson = await meAfterDoubleWebhook.json();
    assert(Number(meDoubleJson.data.wallet.balance) === orderAmount, `Wallet balance remained ${orderAmount} VND without double-credit`);

    // 7. Admin Metrics & Commission Rules
    console.log('\n🔹 7. Testing GET /api/admin/metrics & rules');
    await db.execute(
      `INSERT INTO otp_codes (id, email, otp, purpose, expires_at) VALUES ($1, 'admin@demo.com', '123456', 'LOGIN', datetime('now', '+10 minutes'))`,
      [`admin_otp_${Date.now()}`]
    );
    // Authenticate as Admin
    const adminAuthRes = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@demo.com', otp: '123456' }), // universal dev fallback
    });
    const adminAuthJson = await adminAuthRes.json();
    const adminToken = adminAuthJson.data?.token;

    const metricsRes = await fetch(`${BASE_URL}/api/admin/metrics`, {
      headers: { 'Authorization': `Bearer ${adminToken}` },
    });
    const metricsJson = await metricsRes.json();
    assert(metricsRes.status === 200, 'GET /api/admin/metrics returns HTTP 200');
    assert(metricsJson.data.total_members > 0, `Admin metrics: total_members = ${metricsJson.data.total_members}`);

    console.log('\n============================================================');
    console.log(`🎉 ALL HTTP INTEGRATION TESTS PASSED! (${passed} tests passed, 0 failed)`);
    console.log('============================================================\n');
  } finally {
    server.close();
  }
}

runHttpAudit()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('\n❌ HTTP AUDIT FAILED:', err);
    process.exit(1);
  });
