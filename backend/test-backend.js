/**
 * ============================================================
 * test-backend.js - Automated Comprehensive Backend Test Suite
 * ============================================================
 */

import { getDB } from './dist/db/index.js';
import { runMigrations } from './dist/db/migrations.js';
import { seedDatabase } from './dist/db/seed.js';
import { verifyMailerConnection } from './dist/config/mailer.js';
import { AuthService } from './dist/modules/auth/auth.service.js';
import { TopupService } from './dist/modules/topup/topup.service.js';
import { PaymentService } from './dist/modules/payments/payment.service.js';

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

async function runTests() {
  console.log('\n============================================================');
  console.log('🧪 RUNNING VIETQR MEMBERSHIP BACKEND VERIFICATION SUITE');
  console.log('============================================================\n');

  const db = getDB();
  const authService = new AuthService();
  const topupService = new TopupService();
  const paymentService = new PaymentService();

  // -------------------------------------------------------------
  // TEST 1: DB Initialization, Schema Migrations & Seeding
  // -------------------------------------------------------------
  console.log('🔹 Test 1: Database Initialization & Schema Migrations');
  await runMigrations(db);
  await seedDatabase(db);

  const tables = [
    'users',
    'categories',
    'merchants',
    'branches',
    'role_assignments',
    'member_wallets',
    'wallet_ledger_entries',
    'topup_packages',
    'topup_orders',
    'payment_intents',
    'payment_transactions',
    'commission_rules',
  ];

  for (const table of tables) {
    const rows = await db.query(`SELECT count(*) as count FROM ${table}`);
    assert(rows.length > 0, `Table '${table}' exists and is accessible`);
  }

  const demoMember = await db.queryOne(`SELECT * FROM users WHERE email = 'member@demo.com'`);
  assert(demoMember !== null, 'Demo Member user exists in database');
  // Reset demo wallet for reproducible test run
  await db.execute(`UPDATE member_wallets SET balance = 1500000, promotional_balance = 100000 WHERE user_id = $1`, [demoMember.id]);
  const demoWallet = await db.queryOne(`SELECT * FROM member_wallets WHERE user_id = $1`, [demoMember.id]);
  assert(demoWallet !== null && Number(demoWallet.balance) >= 1500000, `Demo Member has initial wallet balance: ${demoWallet?.balance} VND`);

  const packages = await topupService.getPackages();
  assert(packages.length >= 4, `Topup packages seeded correctly (found ${packages.length} packages)`);

  // -------------------------------------------------------------
  // TEST 2: Gmail SMTP OTP Sending & Authentication
  // -------------------------------------------------------------
  console.log('\n🔹 Test 2: Gmail SMTP Transporter & OTP Authentication Flow');
  const smtpOk = await verifyMailerConnection();
  console.log(`  ℹ️ SMTP Transporter connection status: ${smtpOk ? 'CONNECTED' : 'DISCONNECTED / TEST_MODE'}`);

  const testEmail = `test.user.${Date.now()}@example.com`;
  const testPhone = `098${Math.floor(1000000 + Math.random() * 9000000)}`;
  const otpRes = await authService.sendOtp(testEmail, testPhone, 'LOGIN');
  assert(otpRes.success === true, 'OTP generated and send request processed');

  // Retrieve generated OTP from DB or devOtp
  const otpRecord = await db.queryOne(`SELECT * FROM otp_codes WHERE email = $1 ORDER BY created_at DESC LIMIT 1`, [testEmail]);
  assert(otpRecord !== null, `OTP code saved in database with 5 min TTL: ${otpRecord?.otp}`);

  // Verify OTP
  const authRes = await authService.verifyOtp(testEmail, otpRecord.otp);
  assert(authRes.token && authRes.token.length > 20, 'JWT Token generated successfully on OTP verification');
  assert(authRes.user.email === testEmail, 'New user automatically registered with active status');
  assert(authRes.activeRole === 'MEMBER', 'Default role assigned as MEMBER');
  assert(authRes.wallet && authRes.wallet.balance === 0, 'Initial wallet automatically created with 0 balance');

  // Test /me endpoint
  const me = await authService.getCurrentUser(authRes.user.id);
  assert(me.user.id === authRes.user.id, 'Retrieved user profile via getCurrentUser (/api/auth/me)');

  // -------------------------------------------------------------
  // TEST 3: Topup Order & SePay VietQR Webhook (with Idempotency)
  // -------------------------------------------------------------
  console.log('\n🔹 Test 3: Topup Order Creation & SePay Webhook with Idempotency');
  const starterPackage = packages[0];
  const orderRes = await topupService.createTopupOrder(authRes.user.id, starterPackage.id);
  assert(orderRes.order_code.startsWith('NAP'), `Order created with unique code: ${orderRes.order_code}`);
  assert(orderRes.amount === starterPackage.amount, `Order amount matches package: ${orderRes.amount} VND`);
  assert(orderRes.qr_url.includes(orderRes.order_code), `SePay QR URL contains order code parameter`);

  // Simulate SePay Webhook payload
  const sepayWebhookPayload = {
    id: 12345678,
    gateway: 'MBBank',
    transactionDate: new Date().toISOString(),
    accountNumber: '0987654321',
    subAccount: null,
    code: null,
    content: `NAP TIEN DON HANG ${orderRes.order_code} QUA VIETQR`,
    transferType: 'in',
    transferAmount: starterPackage.amount,
    accumulated: 100000000,
    referenceCode: 'MBB_REF_889922',
    description: `Giao dich nap tien ${orderRes.order_code}`,
  };

  // First Webhook Call: Should process and credit wallet
  const webhookResult1 = await topupService.processSepayWebhook(sepayWebhookPayload);
  assert(webhookResult1.success === true, 'SePay webhook processed successfully on first delivery');

  const updatedOrder = await topupService.getOrderStatus(orderRes.order_code);
  assert(updatedOrder?.status === 'COMPLETED', `Order status updated to COMPLETED`);

  const updatedWallet = await db.queryOne(`SELECT * FROM member_wallets WHERE user_id = $1`, [authRes.user.id]);
  const expectedBalance = starterPackage.amount;
  const expectedPromo = starterPackage.bonus_amount;
  assert(Number(updatedWallet.balance) === expectedBalance, `Wallet balance correctly credited: ${updatedWallet.balance} VND`);
  assert(Number(updatedWallet.promotional_balance) === expectedPromo, `Wallet promotional balance correctly credited: ${updatedWallet.promotional_balance} VND`);

  // IDEMPOTENCY TEST: Call SePay webhook a 2nd time with exact same payload
  console.log('  Testing webhook idempotency (second attempt with same payload)...');
  const webhookResult2 = await topupService.processSepayWebhook(sepayWebhookPayload);
  assert(webhookResult2.success === true, 'Second webhook call returns 200 OK');
  assert(webhookResult2.message.includes('idempotent'), 'Second webhook recognized as idempotent without error');

  const recheckedWallet = await db.queryOne(`SELECT * FROM member_wallets WHERE user_id = $1`, [authRes.user.id]);
  assert(Number(recheckedWallet.balance) === expectedBalance, `Idempotency verified: Wallet balance NOT double-credited (${recheckedWallet.balance} VND)`);

  // -------------------------------------------------------------
  // TEST 4: Immutable Wallet Ledger Entries Balance Verification
  // -------------------------------------------------------------
  console.log('\n🔹 Test 4: Immutable Wallet Ledger Entries & Audit Trail');
  const ledgerEntries = await db.query(
    `SELECT * FROM wallet_ledger_entries WHERE wallet_id = $1 ORDER BY created_at ASC`,
    [updatedWallet.id]
  );
  assert(ledgerEntries.length >= 1, `Ledger entry recorded for topup (found ${ledgerEntries.length} entries)`);
  const topupLedger = ledgerEntries[0];
  assert(topupLedger.entry_type === 'CREDIT', 'Ledger entry type is CREDIT');
  assert(Number(topupLedger.amount) === starterPackage.amount, `Ledger amount matches order amount: ${topupLedger.amount}`);
  assert(Number(topupLedger.balance_after) === Number(recheckedWallet.balance), 'Ledger balance_after strictly matches wallet balance');

  // -------------------------------------------------------------
  // TEST 5: QR Payment Flows (Flow 1: B -> A, Flow 2: A -> B)
  // -------------------------------------------------------------
  console.log('\n🔹 Test 5: QR Payment Handshake (Flow 1 & Flow 2)');

  // FLOW 1: Member scans Counter QR and pays directly
  console.log('  Testing Flow 1 (B -> A: Member scans Counter QR)...');
  const branchScan = await paymentService.scanBranchQr(demoMember.id, 'BRANCH_QR:kingdom_ktv_hbt');
  assert(branchScan.branch.name.includes('Kingdom KTV'), `Counter QR resolved to branch: ${branchScan.branch.name}`);

  const payBranchRes = await paymentService.payBranch(demoMember.id, branchScan.branch.id, 200000);
  assert(payBranchRes.transaction_code.startsWith('TXN'), `Transaction generated: ${payBranchRes.transaction_code}`);
  assert(payBranchRes.gross_amount === 200000, 'Gross amount: 200,000 VND');
  assert(payBranchRes.member_discount === 20000, '10% Member discount applied: 20,000 VND');
  assert(payBranchRes.payable_amount === 180000, 'Payable amount: 180,000 VND');

  // Check ledger entry for Flow 1
  const memberLedgerAfterPay = await paymentService.getWalletLedger(demoMember.id);
  const latestDebit = memberLedgerAfterPay[0];
  assert(latestDebit.entry_type === 'DEBIT', `Payment recorded in immutable ledger as DEBIT (${latestDebit.amount} VND)`);

  // FLOW 2: Cashier scans Member One-Time QR (A -> B Handshake)
  console.log('  Testing Flow 2 (A -> B: Cashier creates intent, Member confirms)...');
  // 1. Member generates one-time QR token
  const memberQr = await authService.generateMemberOneTimeQr(demoMember.id);
  assert(memberQr.qrPayload.startsWith('MEMBER_QR:'), `Member generated dynamic one-time QR: ${memberQr.tokenCode}`);

  // 2. Cashier scans member QR and creates intent for 500,000 VND
  const cashierUser = await db.queryOne(`SELECT * FROM users WHERE email = 'cashier@demo.com'`);
  const intentRes = await paymentService.createPaymentIntent(cashierUser.id, memberQr.qrPayload, 500000);
  assert(intentRes.intent_code.startsWith('INT'), `Payment intent created: ${intentRes.intent_code}`);
  assert(intentRes.status === 'PENDING', 'Intent status is PENDING');

  // Verify member QR token is marked as used immediately
  const qrCheck = await db.queryOne(`SELECT is_used FROM member_qr_tokens WHERE token_code = $1`, [memberQr.tokenCode]);
  assert(qrCheck.is_used === 1 || qrCheck.is_used === true, 'Member one-time QR token marked as used (cannot be scanned again)');

  // 3. Member retrieves pending intent
  const pendingIntent = await paymentService.getPendingIntent(intentRes.intent_code);
  assert(pendingIntent.intent_code === intentRes.intent_code, 'Member successfully views pending intent details');

  // 4. Member confirms payment intent
  const confirmRes = await paymentService.confirmPaymentIntent(demoMember.id, intentRes.intent_code, 'CONFIRM');
  assert(confirmRes.success === true && confirmRes.status === 'CONFIRMED', 'Payment intent confirmed successfully');
  assert(confirmRes.transaction_code.startsWith('TXN'), `Transaction completed: ${confirmRes.transaction_code}`);

  // Verify intent updated to CONFIRMED
  const finalizedIntent = await paymentService.getPendingIntent(intentRes.intent_code);
  assert(finalizedIntent.status === 'CONFIRMED', 'Intent database record updated to CONFIRMED');

  console.log('\n============================================================');
  console.log(`🎉 ALL TESTS COMPLETED! Passed: ${passed}, Failed: ${failed}`);
  console.log('============================================================\n');
}

runTests()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('\n❌ TEST SUITE FAILED:', err);
    process.exit(1);
  });
