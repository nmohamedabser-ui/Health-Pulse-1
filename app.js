/* ==========================================================
   HealthPulse Healthcare Research Prototype — Application Engine
   ========================================================== */

// Selected Symptoms Store
const selectedSymptoms = new Set();

// Selected Symptoms Store
const selectedSymptoms = new Set();

// Active Community Data Store (Starts Clean & Empty by Default)
let isDemoModeActive = false;
let COMMUNITY_RECORDS = [];

// Controlled 8-record synthetic dataset for project review demonstration
const SYNTHETIC_DEMO_DATA = [
  { area: 'Demo Village A', symptom: 'Fever', reports: 3, period: 'Current Window', type: 'Synthetic Demo' },
  { area: 'Demo Village A', symptom: 'Body Pain', reports: 2, period: 'Current Window', type: 'Synthetic Demo' },
  { area: 'Demo Village A', symptom: 'Fatigue', reports: 2, period: 'Current Window', type: 'Synthetic Demo' },
  { area: 'Demo Village A', symptom: 'Cough', reports: 1, period: 'Current Window', type: 'Synthetic Demo' },
  { area: 'Demo Village B', symptom: 'Cough', reports: 2, period: 'Current Window', type: 'Synthetic Demo' },
  { area: 'Demo Village B', symptom: 'Shortness of Breath', reports: 1, period: 'Current Window', type: 'Synthetic Demo' },
  { area: 'Demo Village C', symptom: 'Headache', reports: 1, period: 'Current Window', type: 'Synthetic Demo' },
  { area: 'Demo Village C', symptom: 'Dizziness', reports: 1, period: 'Current Window', type: 'Synthetic Demo' }
];

function loadDemoData() {
  if (!confirm('Load a small set of synthetic demonstration records for college project review?')) return;
  COMMUNITY_RECORDS = [...SYNTHETIC_DEMO_DATA];
  isDemoModeActive = true;
  updateDemoBanner();
  renderCommunityTable();
  updateTrendDashboard();
  alert('Loaded 8 controlled synthetic demo records. Marked clearly as synthetic demo data.');
}

function clearDemoData() {
  COMMUNITY_RECORDS = [];
  isDemoModeActive = false;
  updateDemoBanner();
  renderCommunityTable();
  updateTrendDashboard();
}

function updateDemoBanner() {
  let banner = document.getElementById('demoNoticeBanner');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'demoNoticeBanner';
    banner.className = 'demo-banner-global';
    const mainContent = document.getElementById('app-main-content');
    if (mainContent && mainContent.parentNode) {
      mainContent.parentNode.insertBefore(banner, mainContent);
    }
  }
  if (isDemoModeActive && COMMUNITY_RECORDS.length > 0) {
    banner.style.display = 'block';
    banner.innerHTML = `
      <div class="container" style="display:flex; justify-content:space-between; align-items:center; padding:8px 16px; background:#fef3c7; color:#92400e; font-size:12px; font-weight:600; border-bottom:1px solid #fcd34d;">
        <span>⚠️ DEMO / SYNTHETIC DATA — FOR PROJECT DEMONSTRATION ONLY. These records are synthetic and used only to demonstrate dashboard functionality.</span>
        <button onclick="clearDemoData()" style="background:#dc2626; color:#fff; border:none; padding:4px 8px; border-radius:6px; font-size:11px; cursor:pointer; font-weight:700;">Clear Demo Data</button>
      </div>
    `;
  } else {
    banner.style.display = 'none';
  }
}

/* -----------------------------------------------------------
   1. Initialization & SPA Tab Routing
   ----------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
  initRouting();
  initSymptomSelector();
  renderCommunityTable('Example Village');
  updateTrendDashboard();
  initCanvasCharts();
});

function initRouting() {
  const hash = window.location.hash.replace('#', '') || 'home';
  switchTab(hash);

  window.addEventListener('hashchange', () => {
    const newHash = window.location.hash.replace('#', '') || 'home';
    switchTab(newHash, false);
  });
}

function switchTab(tabId, updateHash = true) {
  // Map aliases
  const targetMap = {
    'home': 'view-home',
    'assessment': 'view-assessment',
    'result': 'view-result',
    'community-data': 'view-community-data',
    'trends': 'view-trends',
    'unusual-increase': 'view-unusual-increase',
    'health-worker': 'view-health-worker',
    'about': 'view-about'
  };

  const targetViewId = targetMap[tabId] || 'view-home';

  // Toggle active view
  document.querySelectorAll('.page-view').forEach(view => {
    view.classList.remove('active');
  });

  const activeView = document.getElementById(targetViewId);
  if (activeView) {
    activeView.classList.add('active');
  }

  // Update navigation links
  document.querySelectorAll('.nav-link').forEach(link => {
    const dataTarget = link.getAttribute('data-target');
    if (dataTarget === tabId) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  if (updateHash && window.location.hash !== `#${tabId}`) {
    window.location.hash = tabId;
  }

  // If switching to trend dashboard, redraw canvas
  if (tabId === 'trends') {
    setTimeout(drawCharts, 50);
  }

  // Scroll to top
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* -----------------------------------------------------------
   2. Symptom Selection System (Fig. 2 & Fig. 3)
   ----------------------------------------------------------- */
function initSymptomSelector() {
  const cards = document.querySelectorAll('.symptom-card');

  cards.forEach(card => {
    card.addEventListener('click', () => {
      const symptom = card.getAttribute('data-symptom');
      if (selectedSymptoms.has(symptom)) {
        selectedSymptoms.delete(symptom);
        card.classList.remove('selected');
      } else {
        selectedSymptoms.add(symptom);
        card.classList.add('selected');
      }
      updateSelectedPillsTray();
    });
  });
}

function updateSelectedPillsTray() {
  const countEl = document.getElementById('selectedCount');
  const trayEl = document.getElementById('selectedPillsList');

  if (countEl) countEl.textContent = selectedSymptoms.size;

  if (!trayEl) return;

  if (selectedSymptoms.size === 0) {
    trayEl.innerHTML = '<span class="no-selection-hint">No symptoms selected yet. Tap above or use voice input.</span>';
    return;
  }

  let html = '';
  selectedSymptoms.forEach(sym => {
    html += `
      <span class="active-symptom-pill">
        ${sym}
        <span class="remove-pill-btn" onclick="removeSymptom('${sym}')">&times;</span>
      </span>
    `;
  });
  trayEl.innerHTML = html;
}

function removeSymptom(sym) {
  selectedSymptoms.delete(sym);
  const card = document.querySelector(`.symptom-card[data-symptom="${sym}"]`);
  if (card) card.classList.remove('selected');
  updateSelectedPillsTray();
}

function resetAssessmentForm() {
  selectedSymptoms.clear();
  document.querySelectorAll('.symptom-card').forEach(c => c.classList.remove('selected'));
  updateSelectedPillsTray();
}

/* -----------------------------------------------------------
   3. Preliminary Assessment Logic (Fig. 4 & Fig. 5)
   ----------------------------------------------------------- */
function runPreliminaryAssessment() {
  if (selectedSymptoms.size === 0) {
    alert('Please select at least one reported symptom or use Voice Assistance before analyzing.');
    return;
  }

  const ageGroup = document.getElementById('assess-age-group')?.value || 'Adult';
  const gender = document.getElementById('assess-gender')?.value || 'Prefer not to say';
  const village = document.getElementById('assess-village')?.value || 'Example Village';

  const symptomsList = Array.from(selectedSymptoms);

  // Prototype Decision Support Logic (Sample Rules)
  let conditionCategory = 'Common Cold / Mild Respiratory Condition';
  let urgencyLevel = 'Low';
  let urgencyClass = 'badge-low-urgency';
  let conditionDetails = 'Reported symptoms are consistent with mild upper respiratory patterns.';
  let urgencyAdvice = 'Consider routine medical consultation if symptoms persist or worsen.';
  let nextStepText = 'Consult a certified local health worker, visit your nearest Primary Health Center (PHC), or access eSanjeevani telemedicine for physician consultation.';

  const hasBreathing = selectedSymptoms.has('Breathing Difficulty');
  const hasFever = selectedSymptoms.has('Fever');
  const hasCough = selectedSymptoms.has('Cough');
  const hasBodyPain = selectedSymptoms.has('Body Pain');
  const hasHeadache = selectedSymptoms.has('Headache');
  const hasVomiting = selectedSymptoms.has('Vomiting');
  const hasDiarrhea = selectedSymptoms.has('Diarrhea');

  if (hasBreathing || selectedSymptoms.size >= 5) {
    conditionCategory = 'Respiratory Concern — Prompt Medical Attention Recommended';
    urgencyLevel = 'High';
    urgencyClass = 'badge-high-urgency';
    conditionDetails = 'Reported breathing difficulty or multi-symptom manifestation requires direct clinical evaluation.';
    urgencyAdvice = 'Prompt medical attention recommended. Please visit the nearest Primary Health Center (PHC) or emergency care provider immediately.';
    nextStepText = 'Prompt medical attention recommended. Contact local health personnel or emergency services.';
  } else if (hasVomiting && hasDiarrhea) {
    conditionCategory = 'Gastrointestinal Condition Category';
    urgencyLevel = 'Moderate';
    urgencyClass = 'badge-moderate-urgency';
    conditionDetails = 'Symptoms indicate gastrointestinal discomfort common with food/waterborne seasonal changes.';
    urgencyAdvice = 'Maintain active oral hydration (ORS). Consider routine medical consultation if symptoms persist over 24 hours.';
    nextStepText = 'Start clean fluid hydration and consult with an ASHA worker or PHC nurse.';
  } else if (hasFever && (hasBodyPain || hasHeadache)) {
    conditionCategory = 'Fever-Related Condition Category';
    urgencyLevel = 'Moderate';
    urgencyClass = 'badge-moderate-urgency';
    conditionDetails = 'Symptom pattern is consistent with febrile illness observed in recent community surveillance.';
    urgencyAdvice = 'Rest, adequate fluid intake, and temperature monitoring recommended. Seek health-worker review if fever persists.';
    nextStepText = 'Monitor temperature every 6 hours and schedule a consultation at the local health clinic.';
  } else if (hasFever && (hasCough || selectedSymptoms.has('Sore Throat'))) {
    conditionCategory = 'Respiratory Infection Category';
    urgencyLevel = 'Moderate';
    urgencyClass = 'badge-moderate-urgency';
    conditionDetails = 'Consistent with seasonal viral respiratory infection pattern.';
    urgencyAdvice = 'Consider routine medical consultation if symptoms persist or worsen beyond 3 days.';
    nextStepText = 'Rest and hydrate. Visit your PHC if cough worsens or difficulty breathing occurs.';
  } else {
    conditionCategory = 'Common Cold / Mild Respiratory Condition';
    urgencyLevel = 'Low';
    urgencyClass = 'badge-low-urgency';
    conditionDetails = 'Mild symptoms reported. Routine home rest and hydration typically support recovery.';
    urgencyAdvice = 'Consider routine medical consultation if symptoms persist or worsen.';
    nextStepText = 'Practice routine self-care and contact a health worker if symptoms do not resolve.';
  }

  // Populate Result View Elements
  const resCat = document.getElementById('resConditionCategory');
  const resDet = document.getElementById('resConditionDetails');
  const resBadge = document.getElementById('resUrgencyBadge');
  const resAdv = document.getElementById('resUrgencyAdvice');
  const resNext = document.getElementById('resNextStepText');
  const resAge = document.getElementById('resAgeGroup');
  const resGen = document.getElementById('resGender');
  const resVil = document.getElementById('resVillage');
  const resTags = document.getElementById('resSymptomsTags');

  if (resCat) resCat.textContent = conditionCategory;
  if (resDet) resDet.textContent = conditionDetails;
  if (resBadge) {
    resBadge.textContent = urgencyLevel;
    resBadge.className = `urgency-main-badge ${urgencyClass}`;
  }
  if (resAdv) resAdv.textContent = urgencyAdvice;
  if (resNext) resNext.textContent = nextStepText;
  if (resAge) resAge.textContent = ageGroup;
  if (resGen) resGen.textContent = gender;
  if (resVil) resVil.textContent = village;

  if (resTags) {
    resTags.innerHTML = symptomsList.map(s => `<span class="tag-item">${s}</span>`).join('');
  }

  // Navigate to Result View
  switchTab('result');
}

/* -----------------------------------------------------------
   4. AI Voice Assistance Prototype (Fig. 10)
   ----------------------------------------------------------- */
function openVoiceModal() {
  const modal = document.getElementById('voiceModal');
  if (modal) {
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    // Reset state
    const label = document.getElementById('micStatusLabel');
    const text = document.getElementById('voiceRecognizedText');
    const bars = document.getElementById('soundWaveBars');
    const micBtn = document.getElementById('voiceBigMicBtn');

    if (label) label.textContent = 'Tap to speak';
    if (text) text.textContent = '"Example: I have fever and cough."';
    if (bars) bars.classList.remove('active');
    if (micBtn) micBtn.classList.remove('recording');
  }
}

function closeVoiceModal() {
  const modal = document.getElementById('voiceModal');
  if (modal) {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }
}

function simulateVoiceRecording() {
  const label = document.getElementById('micStatusLabel');
  const text = document.getElementById('voiceRecognizedText');
  const bars = document.getElementById('soundWaveBars');
  const micBtn = document.getElementById('voiceBigMicBtn');

  if (!micBtn) return;

  micBtn.classList.add('recording');
  if (bars) bars.classList.add('active');
  if (label) label.textContent = 'Listening to speech...';
  if (text) text.textContent = 'Analyzing spoken audio in regional dialect...';

  setTimeout(() => {
    micBtn.classList.remove('recording');
    if (bars) bars.classList.remove('active');
    if (label) label.textContent = 'Voice Input Recognized!';
    if (text) text.innerHTML = '<strong class="text-cyan">Voice input example: Fever and cough</strong>';
  }, 1200);
}

function applyVoiceSymptoms() {
  closeVoiceModal();

  // Reset and select Fever & Cough
  resetAssessmentForm();

  const feverCard = document.querySelector('.symptom-card[data-symptom="Fever"]');
  const coughCard = document.querySelector('.symptom-card[data-symptom="Cough"]');

  if (feverCard) {
    selectedSymptoms.add('Fever');
    feverCard.classList.add('selected');
  }
  if (coughCard) {
    selectedSymptoms.add('Cough');
    coughCard.classList.add('selected');
  }

  updateSelectedPillsTray();
  switchTab('assessment');
}

/* -----------------------------------------------------------
   5. Anonymous Community Health Data Table (Fig. 6)
   ----------------------------------------------------------- */
function filterCommunityTable() {
  const filter = document.getElementById('dataVillageFilter')?.value || 'ALL';
  renderCommunityTable(filter);
}

function renderCommunityTable(filterVillage = 'ALL') {
  const tbody = document.getElementById('communityDataTbody');
  if (!tbody) return;

  let records = COMMUNITY_RECORDS;
  if (filterVillage && filterVillage !== 'ALL') {
    records = COMMUNITY_RECORDS.filter(item => item.area === filterVillage);
  }

  if (records.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" style="text-align: center; padding: 24px; color: var(--text-muted);">
          <strong style="display:block; color:var(--text-main); margin-bottom:4px;">No community records available yet.</strong>
          <span style="font-size:0.8rem;">New assessments will appear here after they are submitted.</span>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = records.map(r => `
    <tr>
      <td><strong>${r.area}</strong></td>
      <td>${r.symptom}</td>
      <td><strong>${r.reports}</strong></td>
      <td><span class="sample-badge">${r.period}</span></td>
      <td><span style="color: var(--brand-primary); font-size: 0.8rem;">${r.type}</span></td>
    </tr>
  `).join('');
}

/* -----------------------------------------------------------
   6. Community Health Trend Dashboard (Fig. 7) & Canvas Charts
   ----------------------------------------------------------- */
function updateTrendDashboard() {
  const areaSelect = document.getElementById('trendAreaSelect');
  const selectedArea = areaSelect ? areaSelect.value : 'Demo Village A';

  const sumTotal = document.getElementById('sumTotalReports');
  const sumMost = document.getElementById('sumMostReported');
  const sumAlerts = document.getElementById('sumAlertsCount');

  let matching = COMMUNITY_RECORDS;
  if (selectedArea && selectedArea !== 'ALL') {
    matching = COMMUNITY_RECORDS.filter(r => r.area === selectedArea);
  }

  const totalReports = matching.reduce((sum, r) => sum + (r.reports || 1), 0);

  // Find top symptom
  const symTotals = {};
  matching.forEach(r => {
    symTotals[r.symptom] = (symTotals[r.symptom] || 0) + (r.reports || 1);
  });

  let topSym = 'None';
  let topCount = 0;
  Object.entries(symTotals).forEach(([sym, count]) => {
    if (count > topCount) {
      topCount = count;
      topSym = `${sym} (${count})`;
    }
  });

  if (sumTotal) sumTotal.textContent = totalReports;
  if (sumMost) sumMost.textContent = topSym;
  if (sumAlerts) {
    if (totalReports < 3) {
      sumAlerts.textContent = 'Not enough data';
    } else if (topSym.includes('Fever') && topCount >= 3) {
      sumAlerts.textContent = '1 Potential Increase';
    } else {
      sumAlerts.textContent = '0 Alerts (Normal)';
    }
  }

  drawCharts();
}

function initCanvasCharts() {
  window.addEventListener('resize', drawCharts);
  drawCharts();
}

function drawCharts() {
  drawBarChart();
  drawLineChart();
}

function drawBarChart() {
  const canvas = document.getElementById('barChartCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const width = (canvas.width = canvas.parentElement.clientWidth || 480);
  const height = (canvas.height = 240);

  ctx.clearRect(0, 0, width, height);

  const areaSelect = document.getElementById('trendAreaSelect');
  const selectedArea = areaSelect ? areaSelect.value : 'Example Village';
  const dataset = AREA_DATASETS[selectedArea] || AREA_DATASETS['Example Village'];
  const items = dataset.symptoms;

  const paddingBottom = 40;
  const paddingTop = 30;
  const paddingLeft = 40;
  const paddingRight = 20;

  const chartHeight = height - paddingTop - paddingBottom;
  const chartWidth = width - paddingLeft - paddingRight;

  const maxVal = Math.max(...items.map(i => i.count), 20);

  // Draw horizontal grid lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 1;
  ctx.fillStyle = '#64748b';
  ctx.font = '11px sans-serif';

  const gridSteps = 4;
  for (let i = 0; i <= gridSteps; i++) {
    const y = paddingTop + (chartHeight / gridSteps) * i;
    const val = Math.round(maxVal - (maxVal / gridSteps) * i);
    ctx.beginPath();
    ctx.moveTo(paddingLeft, y);
    ctx.lineTo(width - paddingRight, y);
    ctx.stroke();
    ctx.fillText(val, 10, y + 4);
  }

  // Draw Bars
  const barWidth = Math.min(38, (chartWidth / items.length) * 0.55);
  const barSpacing = chartWidth / items.length;

  items.forEach((item, index) => {
    const barHeight = (item.count / maxVal) * chartHeight;
    const x = paddingLeft + index * barSpacing + (barSpacing - barWidth) / 2;
    const y = paddingTop + chartHeight - barHeight;

    // Gradient bar
    const grad = ctx.createLinearGradient(x, y, x, y + barHeight);
    grad.addColorStop(0, item.color || '#06b6d4');
    grad.addColorStop(1, 'rgba(6, 182, 212, 0.2)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, barWidth, barHeight, [4, 4, 0, 0]);
    ctx.fill();

    // Value text on top
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(item.count, x + barWidth / 2, y - 6);

    // Label below
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px sans-serif';
    ctx.fillText(item.name, x + barWidth / 2, height - 12);
  });

  // Legend
  const legendEl = document.getElementById('barChartLegend');
  if (legendEl) {
    legendEl.innerHTML = items.map(i => `
      <span class="legend-item"><span class="legend-dot" style="background:${i.color}"></span> ${i.name}</span>
    `).join('');
  }
}

function drawLineChart() {
  const canvas = document.getElementById('lineChartCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const width = (canvas.width = canvas.parentElement.clientWidth || 480);
  const height = (canvas.height = 240);

  ctx.clearRect(0, 0, width, height);

  const areaSelect = document.getElementById('trendAreaSelect');
  const selectedArea = areaSelect ? areaSelect.value : 'Example Village';
  const dataset = AREA_DATASETS[selectedArea] || AREA_DATASETS['Example Village'];
  const dataPoints = dataset.feverTrend || [4, 5, 6, 18];
  const labels = ['Week 1', 'Week 2', 'Week 3', 'Week 4'];

  const paddingBottom = 40;
  const paddingTop = 30;
  const paddingLeft = 40;
  const paddingRight = 30;

  const chartHeight = height - paddingTop - paddingBottom;
  const chartWidth = width - paddingLeft - paddingRight;

  const maxVal = 20;

  // Grid
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 1;
  ctx.fillStyle = '#64748b';
  ctx.font = '11px sans-serif';

  const gridSteps = 4;
  for (let i = 0; i <= gridSteps; i++) {
    const y = paddingTop + (chartHeight / gridSteps) * i;
    const val = Math.round(maxVal - (maxVal / gridSteps) * i);
    ctx.beginPath();
    ctx.moveTo(paddingLeft, y);
    ctx.lineTo(width - paddingRight, y);
    ctx.stroke();
    ctx.fillText(val, 10, y + 4);
  }

  // Calculate coordinates
  const coords = dataPoints.map((val, idx) => {
    const x = paddingLeft + (idx / (dataPoints.length - 1)) * chartWidth;
    const y = paddingTop + chartHeight - (val / maxVal) * chartHeight;
    return { x, y, val, label: labels[idx] };
  });

  // Area Fill under curve
  ctx.beginPath();
  ctx.moveTo(coords[0].x, paddingTop + chartHeight);
  coords.forEach(pt => ctx.lineTo(pt.x, pt.y));
  ctx.lineTo(coords[coords.length - 1].x, paddingTop + chartHeight);
  ctx.closePath();

  const areaGrad = ctx.createLinearGradient(0, paddingTop, 0, paddingTop + chartHeight);
  areaGrad.addColorStop(0, 'rgba(6, 182, 212, 0.35)');
  areaGrad.addColorStop(1, 'rgba(6, 182, 212, 0.0)');
  ctx.fillStyle = areaGrad;
  ctx.fill();

  // Line
  ctx.beginPath();
  ctx.strokeStyle = '#06b6d4';
  ctx.lineWidth = 3;
  coords.forEach((pt, idx) => {
    if (idx === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  });
  ctx.stroke();

  // Points & Labels
  coords.forEach(pt => {
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#f59e0b';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Value on top
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(pt.val, pt.x, pt.y - 10);

    // Label below
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px sans-serif';
    ctx.fillText(pt.label, pt.x, height - 12);
  });
}

/* -----------------------------------------------------------
   7. Health Worker / ASHA Mode (Section 8)
   ----------------------------------------------------------- */
function openAshaModal() {
  const modal = document.getElementById('ashaModal');
  if (modal) {
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }
}

function closeAshaModal() {
  const modal = document.getElementById('ashaModal');
  if (modal) {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }
}

function handleAshaLogin(e) {
  e.preventDefault();
  const loginStep = document.getElementById('ashaLoginStep');
  const entryStep = document.getElementById('ashaCaseEntryStep');

  if (loginStep && entryStep) {
    loginStep.style.display = 'none';
    entryStep.style.display = 'block';
  }
}

function logoutAsha() {
  const loginStep = document.getElementById('ashaLoginStep');
  const entryStep = document.getElementById('ashaCaseEntryStep');

  if (loginStep && entryStep) {
    loginStep.style.display = 'block';
    entryStep.style.display = 'none';
  }
}

function submitAshaCase() {
  const village = document.getElementById('ashaVillageSelect')?.value || 'Example Village';
  const ageGroup = document.getElementById('ashaAgeGroup')?.value || 'Adult';
  const gender = document.getElementById('ashaGender')?.value || 'Female';

  // Gather checked symptoms from ASHA modal
  const checkboxes = document.querySelectorAll('#ashaSymptomTags input[type="checkbox"]:checked');
  resetAssessmentForm();

  checkboxes.forEach(cb => {
    const sym = cb.value;
    selectedSymptoms.add(sym);
    const card = document.querySelector(`.symptom-card[data-symptom="${sym}"]`);
    if (card) card.classList.add('selected');
  });

  updateSelectedPillsTray();
  closeAshaModal();

  // Populate assessment fields
  const assessVillage = document.getElementById('assess-village');
  const assessAge = document.getElementById('assess-age-group');
  const assessGen = document.getElementById('assess-gender');

  if (assessVillage) assessVillage.value = village;
  if (assessAge) assessAge.value = ageGroup;
  if (assessGen) assessGen.value = gender;

  // Run assessment and show results
  runPreliminaryAssessment();
}

/* -----------------------------------------------------------
   8. PHC Trend Review & Summary Modals
   ----------------------------------------------------------- */
function openReviewModal(symptom, area, prevCount, currCount) {
  const modal = document.getElementById('reviewModal');
  if (modal) {
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');

    const s = document.getElementById('revModalSymptom');
    const a = document.getElementById('revModalArea');
    const c = document.getElementById('revModalChange');

    if (s) s.textContent = symptom;
    if (a) a.textContent = area;
    if (c) c.textContent = `${prevCount} reports ➔ ${currCount} reports`;
  }
}

function closeReviewModal() {
  const modal = document.getElementById('reviewModal');
  if (modal) {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }
}

function saveReviewAction() {
  alert('Review action logged successfully into PHC Surveillance Log (Prototype Demonstration).');
  closeReviewModal();
}

function openAssessmentSummaryModal() {
  const modal = document.getElementById('summaryModal');
  if (modal) {
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }
}

function closeSummaryModal() {
  const modal = document.getElementById('summaryModal');
  if (modal) {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }
}
