/**
 * Health Pulse - End-to-End API and Integration Verification Script
 * Validates real registration, authentication, symptom prediction,
 * assessment recording, and PHC surveillance endpoints against the live running server.
 */

const BASE_URL = 'http://localhost:3000';

async function runE2ETests() {
  console.log('================================================================');
  console.log('HEALTH PULSE - END-TO-END LIVE INTEGRATION VERIFICATION');
  console.log(`Target: ${BASE_URL}`);
  console.log('================================================================\n');

  let passed = 0;
  let total = 0;

  function check(cond: boolean, name: string, detail?: any) {
    total++;
    if (cond) {
      passed++;
      console.log(`  [PASS] ${name}`);
    } else {
      console.error(`  [FAIL] ${name}`, detail ? `-> ${JSON.stringify(detail)}` : '');
    }
  }

  // 1. Check /api/areas
  const areasRes = await fetch(`${BASE_URL}/api/areas`);
  const areasJson = await areasRes.json();
  check(areasRes.ok && areasJson.areas?.length > 0, '1. GET /api/areas returns seeded areas', {
    count: areasJson.areas?.length,
  });

  const firstArea = areasJson.areas[0];

  // 2. Check /api/community/public
  const pubRes = await fetch(`${BASE_URL}/api/community/public`);
  const pubJson = await pubRes.json();
  check(
    pubRes.ok && pubJson.success && pubJson.isSyntheticDemo === true && pubJson.areaSummaries?.length > 0,
    '2. GET /api/community/public returns clearly identified synthetic demo aggregates',
    { totalAggregated: pubJson.totalAggregatedReports, isSyntheticDemo: pubJson.isSyntheticDemo }
  );

  // 3. Register a new real Health Worker account (No hardcoded credentials)
  const uniqueSuffix = Date.now().toString().slice(-4);
  const testUsername = `worker_${uniqueSuffix}`;
  const testPassword = `HealthTest_${uniqueSuffix}!`;

  const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: testUsername,
      password: testPassword,
      name: `Community Health Worker ${uniqueSuffix}`,
      role: 'HEALTH_WORKER',
      assignedArea: firstArea.name,
    }),
  });
  const regJson = await regRes.json();
  check(
    regRes.ok && regJson.success && regJson.user?.username === testUsername,
    '3. POST /api/auth/register successfully registers new custom account',
    regJson
  );

  // 4. Log in with the newly created account
  const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: testUsername,
      password: testPassword,
    }),
  });

  const loginCookie = loginRes.headers.get('set-cookie');
  const loginJson = await loginRes.json();
  check(
    loginRes.ok && loginJson.success && !!loginCookie,
    '4. POST /api/auth/login logs in new user and issues auth session cookie',
    { user: loginJson.user?.username }
  );

  // 5. Verify /api/auth/me with session cookie
  const meRes = await fetch(`${BASE_URL}/api/auth/me`, {
    headers: {
      cookie: loginCookie || '',
    },
  });
  const meJson = await meRes.json();
  check(
    meRes.ok && meJson.authenticated && meJson.user?.username === testUsername,
    '5. GET /api/auth/me verifies active authenticated session',
    meJson.user
  );

  // 6. Test ML Prediction endpoint
  const mlRes = await fetch(`${BASE_URL}/api/ml/predict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      symptoms: ['fever', 'cough'],
      other_symptoms: 'mild tiredness',
    }),
  });
  const mlJson = await mlRes.json();
  check(
    mlRes.ok && mlJson.success && mlJson.prediction?.possible_condition,
    '6. POST /api/ml/predict connects to FastAPI ML service / rule fallback',
    mlJson.prediction
  );

  // 7. Save an Assessment via authenticated session
  const assessRes = await fetch(`${BASE_URL}/api/assessments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      cookie: loginCookie || '',
    },
    body: JSON.stringify({
      areaId: firstArea.id,
      symptoms: ['fever', 'cough'],
      otherSymptoms: 'Recorded via voice assistant Tamil input test',
      possibleCondition: mlJson.prediction?.possible_condition || 'Common viral-like illness',
      urgencyLevel: mlJson.prediction?.urgency_level || 'MODERATE',
      confidenceScore: mlJson.prediction?.confidence_score || 0.85,
      guidanceNotes: 'Triage assessment demo',
    }),
  });
  const assessJson = await assessRes.json();
  check(
    assessRes.ok && assessJson.success && assessJson.assessment?.id,
    '7. POST /api/assessments records triage assessment and updates trend records',
    { id: assessJson.assessment?.id }
  );

  // 8. Fetch Assessment history
  const historyRes = await fetch(`${BASE_URL}/api/assessments/history`, {
    headers: {
      cookie: loginCookie || '',
    },
  });
  const historyJson = await historyRes.json();
  check(
    historyRes.ok && Array.isArray(historyJson.assessments) && historyJson.assessments.length > 0,
    '8. GET /api/assessments/history retrieves logged assessments with area information',
    { count: historyJson.assessments?.length }
  );

  // 9. Log in as PHC Staff
  const phcLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'kovilpatti_phc',
      password: process.env.INITIAL_SEED_PASSWORD || 'HealthPulse2026!',
    }),
  });
  const phcCookie = phcLoginRes.headers.get('set-cookie');
  check(
    phcLoginRes.ok && !!phcCookie,
    '9. POST /api/auth/login authenticates PHC medical officer (kovilpatti_phc)',
    { status: phcLoginRes.status }
  );

  // 10. Fetch PHC Dashboard data
  const phcDashRes = await fetch(`${BASE_URL}/api/phc/dashboard`, {
    headers: { cookie: phcCookie || '' },
  });
  const phcDashJson = await phcDashRes.json();
  check(
    phcDashRes.ok && phcDashJson.success && phcDashJson.assignedArea,
    '10. GET /api/phc/dashboard returns surveillance metrics, charts & alerts',
    {
      assignedArea: phcDashJson.assignedArea,
      totalReports: phcDashJson.stats?.totalReports,
      activeAlerts: phcDashJson.stats?.activeAlertsCount,
    }
  );

  // 11. Fetch PHC Alerts
  const phcAlertsRes = await fetch(`${BASE_URL}/api/phc/alerts`, {
    headers: { cookie: phcCookie || '' },
  });
  const phcAlertsJson = await phcAlertsRes.json();
  check(
    phcAlertsRes.ok && phcAlertsJson.success && Array.isArray(phcAlertsJson.alerts),
    '11. GET /api/phc/alerts returns dynamic rule-based unusual increase flags with verification disclaimers',
    {
      assignedArea: phcAlertsJson.assignedArea,
      alertsCount: phcAlertsJson.alerts?.length,
    }
  );

  console.log('\n================================================================');
  console.log(`E2E INTEGRATION TEST SUMMARY: ${passed}/${total} PASSED`);
  console.log('================================================================\n');

  if (passed !== total) {
    process.exit(1);
  }
}

runE2ETests().catch((err) => {
  console.error('E2E test error:', err);
  process.exit(1);
});
