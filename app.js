const clusters = [
  { id: 'MP-181-104', issue: 'Handpump repairs repeatedly fail', service: 'Rural water supply', department: 'Public Health Engineering', district: 'Chhindwara', repeats: 86, complaints: 142, change: 46, status: 'Needs review', mark: 'W', confidence: 82, trend: [34, 39, 43, 41, 58, 68, 79, 86], rootCause: 'Repair requests appear to be closed after a temporary restoration, while the underlying pump or pipeline fault remains unresolved.', evidence: ['Repeat mentions concentrate in 4 blocks over the last 30 days.', 'Several complaints return within 10 days of a recorded closure.', 'Hindi and English descriptions map to the same repair-and-reopen pattern.'], action: 'Review closure verification and repeat-failure logs for the affected blocks; schedule a joint engineering inspection before marking repairs complete.' },
  { id: 'MP-181-088', issue: 'Ration e-KYC failures at fair-price shops', service: 'Public distribution system', department: 'Food & Civil Supplies', district: 'Satna', repeats: 71, complaints: 118, change: 31, status: 'Under review', mark: 'R', confidence: 76, trend: [29, 34, 38, 42, 47, 51, 62, 71], rootCause: 'Biometric authentication failures may be driving repeat visits, especially where an assisted or alternate verification path is unclear.', evidence: ['Repeated authentication-related terms cluster around 6 service locations.', 'Mentions rise on distribution days in the sampled period.', 'Pattern is inferred from redacted text; confirm with local service staff.'], action: 'Check device uptime and display the approved alternate authentication process at the affected shops; review complaint recurrence after the next distribution cycle.' },
  { id: 'MP-181-071', issue: 'Drain blockage returns after cleaning', service: 'Ward sanitation', department: 'Urban Administration', district: 'Bhopal', repeats: 64, complaints: 95, change: 22, status: 'Action active', mark: 'D', confidence: 88, trend: [30, 32, 39, 43, 48, 52, 59, 64], rootCause: 'Cleaning may be resolving the visible blockage without addressing the upstream choke point or disposal issue.', evidence: ['Repeat reports mention the same ward segments after a cleaning visit.', 'Clustered reports recur within two weeks of closure.', 'Location is aggregated to ward level; no household-level location is displayed.'], action: 'Inspect upstream drain segments and waste traps with ward sanitation staff; verify the location remains clear two weeks after the intervention.' },
  { id: 'MP-181-055', issue: 'Water connection applications stall', service: 'Household tap connections', department: 'Rural Development', district: 'Rewa', repeats: 49, complaints: 76, change: 18, status: 'Needs review', mark: 'T', confidence: 69, trend: [25, 28, 29, 36, 34, 40, 45, 49], rootCause: 'Applications may be waiting between field verification and approval, creating repeated status enquiries without a clear next step.', evidence: ['Status-enquiry language dominates the cluster.', 'Reports reference the same service stage, not a single applicant.', 'The inferred bottleneck needs validation against process timestamps.'], action: 'Map application hand-offs and publish a clear pending-status reason and expected next step for field teams.' },
  { id: 'MP-181-031', issue: 'Electricity bill corrections remain open', service: 'Billing and metering', department: 'Energy', district: 'Jabalpur', repeats: 42, complaints: 69, change: -8, status: 'Under review', mark: 'E', confidence: 73, trend: [54, 51, 52, 49, 47, 45, 44, 42], rootCause: 'Correction requests may be routed to field verification without a visible status update, prompting customers to reopen the issue.', evidence: ['Repeat reports mention pending meter checks and no status update.', 'The cluster is declining, but the remaining cases share a similar workflow stage.', 'Check against billing-cycle timing before interpreting this as persistent failure.'], action: 'Review the meter-check queue and send a status update at the field-verification milestone.' },
  { id: 'MP-181-022', issue: 'Pension payment status enquiries repeat', service: 'Social security pension', department: 'Rural Development', district: 'Chhindwara', repeats: 37, complaints: 58, change: 12, status: 'Needs review', mark: 'P', confidence: 67, trend: [21, 22, 24, 27, 29, 33, 35, 37], rootCause: 'Payment status may be difficult to verify at the local service point, leading to repeat enquiries before a transaction can be confirmed.', evidence: ['Descriptions share a payment-status theme across several blocks.', 'No individual beneficiary identifiers are retained in this view.', 'Check payment-file timing and local status lookup availability.'], action: 'Confirm the local status lookup process and provide frontline staff with the current escalation route for delayed transactions.' },
  { id: 'MP-181-013', issue: 'Streetlight faults recur on same route', service: 'Public lighting', department: 'Urban Administration', district: 'Bhopal', repeats: 29, complaints: 46, change: 5, status: 'Needs review', mark: 'L', confidence: 71, trend: [19, 20, 22, 23, 24, 27, 28, 29], rootCause: 'Repeated lamp failures may indicate a shared feeder or maintenance issue rather than isolated bulb faults.', evidence: ['Reports cluster at route-segment level, not individual poles.', 'Several mentions describe a fault returning shortly after replacement.', 'Validate feeder history with the local maintenance team.'], action: 'Check feeder-level maintenance history and evaluate whether repeated lamp failures have a common electrical cause.' }
];

const initialActions = [
  { id: 'ACT-004', clusterId: 'MP-181-071', title: 'Inspect upstream drain segments in affected ward', owner: 'Bhopal sanitation team', due: '2026-12-12', state: 'In progress' },
  { id: 'ACT-003', clusterId: 'MP-181-088', title: 'Verify authentication device uptime and alternate flow', owner: 'Satna PDS nodal team', due: '2026-12-09', state: 'Planned' }
];
const storageKey = 'nivaran-demo-actions-v1';
const pilotStorageKey = 'nivaran-demo-pilot-v1';
const feedbackStorageKey = 'nivaran-demo-feedback-v1';
let actions = loadActions();
let pilotState = loadLocalState(pilotStorageKey, { department: 'Public Health Engineering', duration: 10, districts: ['Chhindwara', 'Jabalpur', 'Satna'], gates: {}, alertAcknowledged: false });
let officerFeedback = loadLocalState(feedbackStorageKey, {});
let selectedClusterId = clusters[0].id;
let sortDescending = true;
const filters = { query: '', department: 'all', district: 'all', status: 'all' };
const rowsEl = document.querySelector('#clusterRows');
const detailsEl = document.querySelector('#detailPanel');

function loadLocalState(key, fallback) {
  try {
    const stored = JSON.parse(localStorage.getItem(key));
    return stored && typeof stored === 'object' && !Array.isArray(stored) ? { ...fallback, ...stored } : fallback;
  } catch {
    return fallback;
  }
}

function saveLocalState(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Continue without persistence when browser storage is unavailable. */ }
}

function loadActions() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    return Array.isArray(stored) ? [...initialActions, ...stored.filter(item => !initialActions.some(seed => seed.id === item.id))] : initialActions;
  } catch {
    return initialActions;
  }
}

function visibleClusters() {
  const query = filters.query.trim().toLowerCase();
  return clusters.filter(cluster => {
    const searchable = `${cluster.issue} ${cluster.service} ${cluster.department} ${cluster.district} ${cluster.rootCause}`.toLowerCase();
    return (!query || searchable.includes(query)) &&
      (filters.department === 'all' || cluster.department === filters.department) &&
      (filters.district === 'all' || cluster.district === filters.district) &&
      (filters.status === 'all' || cluster.status === filters.status);
  }).sort((a, b) => sortDescending ? b.repeats - a.repeats : a.repeats - b.repeats);
}

function statusClass(status) {
  if (status === 'Action active') return 'active';
  if (status === 'Under review') return 'under';
  return 'review';
}

function renderRows() {
  const visible = visibleClusters();
  document.querySelector('#clusterCount').textContent = visible.length;
  document.querySelector('#navClusterCount').textContent = visible.length;
  document.querySelector('#tableSummary').textContent = `Showing ${visible.length} of ${clusters.length} clusters`;
  rowsEl.innerHTML = visible.length ? visible.map(cluster => `
    <tr data-id="${cluster.id}" class="${cluster.id === selectedClusterId ? 'selected' : ''}" tabindex="0" aria-label="Open ${cluster.issue}">
      <td><div class="issue-cell"><span class="issue-mark ${cluster.mark === 'R' || cluster.mark === 'D' ? 'orange' : cluster.mark === 'E' ? 'blue' : ''}">${cluster.mark}</span><span class="issue-info"><strong>${cluster.issue}</strong><small>${cluster.id} · aggregated reports</small></span></div></td>
      <td><span class="service-cell"><strong>${cluster.district}</strong><small>${cluster.service}</small></span></td>
      <td><span class="repeat-cell">${cluster.repeats} <small>reports</small></span></td>
      <td><span class="${cluster.change > 0 ? 'change-up' : 'change-down'}">${cluster.change > 0 ? '↑' : '↓'} ${Math.abs(cluster.change)}%</span></td>
      <td><span class="status-badge ${statusClass(cluster.status)}">${cluster.status}</span></td>
      <td><span class="row-arrow" aria-hidden="true">›</span></td>
    </tr>`).join('') : '<tr><td colspan="6"><div class="empty-state">No clusters match these filters. Try broadening your search.</div></td></tr>';
  if (visible.length && !visible.some(cluster => cluster.id === selectedClusterId)) selectedClusterId = visible[0].id;
  if (visible.length) {
    detailsEl.hidden = false;
    renderDetails();
  } else {
    detailsEl.hidden = true;
  }
  renderMetrics(visible);
  renderDistricts(visible);
}

function renderMetrics(visible) {
  document.querySelector('#repeatSignals').textContent = visible.length ? visible.reduce((sum, item) => sum + item.repeats, 0).toLocaleString('en-IN') : '0';
  document.querySelector('#complaintTotal').textContent = visible.length ? visible.reduce((sum, item) => sum + item.complaints, 0).toLocaleString('en-IN') : '0';
  document.querySelector('#reviewCount').textContent = visible.filter(item => item.status === 'Needs review').length;
  const linkedActions = actions.filter(action => visible.some(cluster => cluster.id === action.clusterId));
  document.querySelector('#actionCount').textContent = linkedActions.length;
  document.querySelector('#activeActionLabel').textContent = `${linkedActions.filter(action => action.state === 'In progress').length} active in this demo`;
}

function renderDetails() {
  const cluster = clusters.find(item => item.id === selectedClusterId);
  if (!cluster) return;
  detailsEl.innerHTML = `
    <div class="detail-topline"><span>CLUSTER DETAIL</span><span class="detail-id">${cluster.id}</span></div>
    <h2 class="detail-title">${cluster.issue}</h2>
    <p class="detail-meta">${cluster.department}<br>${cluster.district} · ${cluster.service}</p>
    <div class="detail-stats"><div class="detail-stat"><strong>${cluster.repeats}</strong><span>repeat reports · 30 days</span></div><div class="detail-stat"><strong>${cluster.change > 0 ? '+' : ''}${cluster.change}%</strong><span>vs. prior 30 days</span></div></div>
    <section class="detail-section"><div class="detail-section-heading">LIKELY ROOT CAUSE · HYPOTHESIS</div><div class="root-cause">${cluster.rootCause}</div></section>
    <section class="detail-section"><div class="detail-section-heading">WHY THIS PATTERN WAS FLAGGED</div><ul class="evidence-list">${cluster.evidence.map(item => `<li>${item}</li>`).join('')}</ul><div class="language-pills"><span>Hindi + English</span><span>Near-duplicate cluster</span><span>Aggregated location</span></div></section>
    <section class="detail-section"><div class="detail-section-heading">MODEL CONFIDENCE · NOT A DECISION</div><div class="confidence-row"><span>Pattern strength</span><strong>${cluster.confidence}%</strong></div><div class="confidence-track"><span style="width:${cluster.confidence}%"></span></div><p class="confidence-note">Confidence reflects similarity and recurrence signals only. It is not proof of cause or individual responsibility.</p></section>
    <section class="feedback-box"><div class="detail-section-heading">OFFICER FEEDBACK · DEMO ONLY</div><p>Does this root-cause hypothesis match what your team sees?</p><div class="feedback-options" role="group" aria-label="Root cause feedback"><button type="button" data-feedback="agree">Yes, useful</button><button type="button" data-feedback="uncertain">Not sure</button><button type="button" data-feedback="disagree">No, revise</button></div><span class="feedback-status" id="feedbackStatus">${officerFeedback[cluster.id] ? `Saved locally: ${officerFeedback[cluster.id]}` : 'Feedback helps prioritize human review; it does not train a live model.'}</span></section>
    <section class="intervention-box"><div class="detail-section-heading">SUGGESTED PREVENTIVE CHECK</div><h3>Address the service failure, not the reporter</h3><p>${cluster.action}</p></section>
    <div class="detail-actions"><button class="button button-primary" id="createActionButton" type="button">Log an action <span>→</span></button><button class="button button-outline" id="reviewButton" type="button">Mark reviewed</button></div>
    <p class="review-note" id="reviewNote">Officer review is required before acting. No automated action will be taken against any person.</p>`;
  document.querySelector('#reviewButton').addEventListener('click', event => {
    event.currentTarget.textContent = 'Reviewed ✓';
    event.currentTarget.disabled = true;
    document.querySelector('#reviewNote').textContent = 'Review recorded locally for this demo only. Confirm the hypothesis with department staff.';
  });
  document.querySelector('#createActionButton').addEventListener('click', () => openActionDialog(cluster));
  detailsEl.querySelectorAll('[data-feedback]').forEach(button => button.addEventListener('click', () => {
    officerFeedback[cluster.id] = button.dataset.feedback;
    saveLocalState(feedbackStorageKey, officerFeedback);
    renderDetails();
    const status = document.querySelector('#feedbackStatus');
    if (status) status.textContent = `Saved locally: ${officerFeedback[cluster.id]}. Confirm with service staff before using this signal.`;
  }));
}

function renderDistricts(visible) {
  const counts = new Map();
  visible.forEach(cluster => counts.set(cluster.district, (counts.get(cluster.district) || 0) + cluster.repeats));
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const max = Math.max(1, ...sorted.map(item => item[1]));
  document.querySelector('#districtBars').innerHTML = sorted.length ? sorted.map(([district, count]) => `<div class="district-row"><span class="district-name">${district}</span><div class="bar-track"><div class="bar-fill" style="width:${Math.max(3, count / max * 100)}%"></div></div><span class="district-count">${count}</span></div>`).join('') : '<div class="empty-state">No district signals</div>';
}

function renderTrend() {
  const svg = document.querySelector('#trendChart');
  const values = [42, 47, 50, 58, 61, 76, 82, 93];
  const width = 640, height = 152, pad = 5, max = 120;
  const points = values.map((value, index) => ({ x: pad + index * (width - pad * 2) / (values.length - 1), y: height - value / max * height }));
  const path = points.map((point, index) => `${index ? 'L' : 'M'}${point.x},${point.y}`).join(' ');
  const area = `${path} L${points[points.length - 1].x},${height} L${points[0].x},${height} Z`;
  const grid = [0, 1, 2, 3].map(index => `<line x1="0" y1="${index * height / 3}" x2="${width}" y2="${index * height / 3}" stroke="#edf1eb" stroke-width="1"/>`).join('');
  svg.innerHTML = `${grid}<path d="${area}" fill="url(#trendFill)"/><defs><linearGradient id="trendFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#78b482" stop-opacity=".2"/><stop offset="100%" stop-color="#78b482" stop-opacity="0"/></linearGradient></defs><path d="${path}" fill="none" stroke="#438e5d" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>${points.map((point, index) => `<circle cx="${point.x}" cy="${point.y}" r="${index === points.length - 1 ? 4 : 2.5}" fill="${index === points.length - 1 ? '#fff' : '#438e5d'}" stroke="#438e5d" stroke-width="${index === points.length - 1 ? 2 : 0}"/>`).join('')}`;
  document.querySelector('#trendGrowth').textContent = '+27%';
}

function renderActions() {
  const list = document.querySelector('#actionList');
  list.innerHTML = actions.length ? actions.slice().sort((a, b) => a.due.localeCompare(b.due)).map(action => {
    const cluster = clusters.find(item => item.id === action.clusterId);
    return `<div class="action-row"><div class="action-name">${action.title}<small>${cluster ? cluster.district + ' · ' + cluster.issue : action.clusterId}</small></div><span class="action-owner">${action.owner}</span><span class="action-date">Review by ${formatDate(action.due)}</span><span class="action-state ${action.state === 'Planned' ? 'planned' : ''}">${action.state}</span></div>`;
  }).join('') : '<div class="empty-actions">No actions logged yet. Select a cluster and record a preventive check.</div>';
}

function formatDate(value) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function openActionDialog(cluster) {
  document.querySelector('#actionClusterId').value = cluster.id;
  document.querySelector('#actionTitle').value = `Review: ${cluster.issue}`;
  document.querySelector('#actionOwner').value = cluster.department;
  const date = new Date();
  date.setDate(date.getDate() + 14);
  document.querySelector('#actionDue').value = date.toISOString().slice(0, 10);
  document.querySelector('#actionDialog').showModal();
}

function exportCsv() {
  const headers = ['cluster_id', 'issue', 'department', 'district', 'repeat_reports_30d', 'change_percent', 'review_status', 'root_cause_hypothesis'];
  const escape = value => `"${String(value).replaceAll('"', '""')}"`;
  const content = [headers, ...visibleClusters().map(cluster => [cluster.id, cluster.issue, cluster.department, cluster.district, cluster.repeats, cluster.change, cluster.status, cluster.rootCause])].map(row => row.map(escape).join(',')).join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
  link.download = 'nivaran-synthetic-cluster-view.csv';
  link.click();
  URL.revokeObjectURL(link.href);
}

const phaseWork = [
  { title: 'Governance & baseline', detail: 'Confirm the department owner, CM Helpline data steward and district focal points. Request current baseline counts directly; agree definitions for repeat, reopen and resolved complaints before looking at trends.' },
  { title: 'Data & validation', detail: 'Redact identifiers, map grievance categories to the service taxonomy and rules, review Hindi/English samples, test near-duplicate clusters, and have officers label a stratified validation sample.' },
  { title: 'Shadow-mode trial', detail: 'Run alerts and root-cause summaries without changing live case handling. Officers review evidence, submit feedback and log service-focused actions; compare signal timeliness with existing workflows.' },
  { title: 'Evaluate & decide', detail: 'Measure F1, root-cause acceptance, time-to-signal, action closure and repeat-rate movement against the approved baseline and comparison areas. Document limitations and make a human go/no-go decision.' }
];

function phaseDurations() {
  return { 8: [2, 2, 2, 2], 10: [2, 2, 3, 3], 12: [2, 3, 4, 3] }[Number(pilotState.duration)] || [2, 2, 3, 3];
}

function renderPilot() {
  const duration = Number(pilotState.duration) || 10;
  const department = pilotState.department || 'Public Health Engineering';
  const districts = Array.isArray(pilotState.districts) ? pilotState.districts : ['Chhindwara', 'Jabalpur', 'Satna'];
  document.querySelector('#pilotDepartment').value = department;
  document.querySelector('#pilotDuration').value = String(duration);
  document.querySelectorAll('#pilotDistricts input').forEach(input => { input.checked = districts.includes(input.value); });
  document.querySelector('#districtSelectionCount').textContent = `${districts.length} districts selected`;
  document.querySelector('#pilotWindowLabel').textContent = `${districts.length} districts · ${duration} weeks`;
  document.querySelector('#pilotPlanTitle').textContent = `${duration}-WEEK DELIVERY PLAN`;
  const durations = phaseDurations();
  let start = 1;
  document.querySelectorAll('.phase-item').forEach((button, index) => {
    const end = start + durations[index] - 1;
    button.querySelector('.phase-weeks').textContent = `Weeks ${start}–${end}`;
    start = end + 1;
  });
  const done = document.querySelectorAll('#readinessList input:checked').length;
  const total = document.querySelectorAll('#readinessList input').length;
  document.querySelector('#readinessProgress').textContent = `${done} / ${total} complete`;
  document.querySelector('#readinessProgress').classList.toggle('ready', done === total);
  document.querySelector('#trendAlert').classList.toggle('acknowledged', Boolean(pilotState.alertAcknowledged));
  document.querySelector('#acknowledgeAlert').textContent = pilotState.alertAcknowledged ? 'Acknowledged ✓' : 'Acknowledge';
  document.querySelector('#acknowledgeAlert').disabled = Boolean(pilotState.alertAcknowledged);
  renderPhaseDetail(Number(document.querySelector('.phase-item.selected')?.dataset.phase || 0));
}

function renderPhaseDetail(index) {
  const durations = phaseDurations();
  let start = 1;
  for (let current = 0; current < index; current += 1) start += durations[current];
  const end = start + durations[index] - 1;
  document.querySelector('#phaseDetail').innerHTML = `<span>WEEK ${start}${end === start ? '' : `–${end}`}</span><p>${phaseWork[index].detail}</p>`;
  document.querySelectorAll('.phase-item').forEach((button, buttonIndex) => button.classList.toggle('selected', buttonIndex === index));
}

function exportPilotBrief() {
  const districts = [...document.querySelectorAll('#pilotDistricts input:checked')].map(input => input.value);
  const gates = [...document.querySelectorAll('#readinessList input')].map(input => `${input.checked ? '[x]' : '[ ]'} ${input.parentElement.textContent.trim()}`);
  const durations = phaseDurations();
  let start = 1;
  const phases = phaseWork.map((phase, index) => {
    const end = start + durations[index] - 1;
    const line = `Weeks ${start}-${end}: ${phase.title}\n${phase.detail}`;
    start = end + 1;
    return line;
  });
  const brief = [
    'NIVARAN | GRIEVANCE ROOT-CAUSE INTELLIGENCE PILOT',
    'DRAFT FOR DEPARTMENT REVIEW · ALL DASHBOARD DATA IS SYNTHETIC',
    '', `Proposed department: ${pilotState.department || 'Public Health Engineering'}`, `Proposed duration: ${pilotState.duration} weeks`, `Proposed districts: ${districts.join(', ') || 'None selected'}`,
    '', 'DELIVERY PLAN', ...phases,
    '', 'DATA & GOVERNANCE GATES', ...gates,
    '', 'PROPOSED TARGETS (confirm with department before launch)',
    'Taxonomy F1 >= 0.80 on officer-reviewed sample', 'Root-cause review acceptance >= 70%',
    'Emerging signal time <= 7 days', 'Preventive action closure >= 75%',
    'Repeat complaint rate: downward trend against approved baseline and comparison areas',
    '', 'GO / NO-GO: Remain in shadow mode until privacy, quality and officer-review thresholds are met.',
    'No automated adverse action against complainants or officers. Request current CM Helpline baseline directly.'
  ].join('\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([brief], { type: 'text/plain;charset=utf-8' }));
  link.download = 'nivaran-pilot-plan-draft.txt';
  link.click();
  URL.revokeObjectURL(link.href);
}

document.querySelector('#departmentFilter').addEventListener('change', event => { filters.department = event.target.value; renderRows(); });
document.querySelector('#districtFilter').addEventListener('change', event => { filters.district = event.target.value; renderRows(); });
document.querySelector('#statusFilter').addEventListener('change', event => { filters.status = event.target.value; renderRows(); });
document.querySelector('#searchInput').addEventListener('input', event => { filters.query = event.target.value; renderRows(); });
document.querySelector('#resetFilters').addEventListener('click', () => {
  filters.query = ''; filters.department = 'all'; filters.district = 'all'; filters.status = 'all';
  document.querySelector('#searchInput').value = '';
  document.querySelector('#departmentFilter').value = 'all';
  document.querySelector('#districtFilter').value = 'all';
  document.querySelector('#statusFilter').value = 'all';
  renderRows();
});
document.querySelector('#sortButton').addEventListener('click', event => {
  sortDescending = !sortDescending;
  event.currentTarget.innerHTML = `Sort: repeat volume <span>${sortDescending ? '↕' : '↑'}</span>`;
  renderRows();
});
rowsEl.addEventListener('click', event => {
  const row = event.target.closest('tr[data-id]');
  if (!row) return;
  selectedClusterId = row.dataset.id;
  renderRows();
});
rowsEl.addEventListener('keydown', event => {
  if (event.key === 'Enter' || event.key === ' ') {
    const row = event.target.closest('tr[data-id]');
    if (!row) return;
    event.preventDefault(); selectedClusterId = row.dataset.id; renderRows();
  }
});
document.querySelector('#exportButton').addEventListener('click', exportCsv);
document.querySelector('#pilotDuration').addEventListener('change', event => {
  pilotState.duration = Number(event.target.value);
  saveLocalState(pilotStorageKey, pilotState);
  renderPilot();
});
document.querySelector('#pilotDepartment').addEventListener('change', event => {
  pilotState.department = event.target.value;
  saveLocalState(pilotStorageKey, pilotState);
  renderPilot();
});
document.querySelector('#pilotDistricts').addEventListener('change', event => {
  if (!event.target.matches('input[type="checkbox"]')) return;
  const selected = [...document.querySelectorAll('#pilotDistricts input:checked')].map(input => input.value);
  if (selected.length < 3 || selected.length > 5) {
    event.target.checked = !event.target.checked;
    document.querySelector('#districtSelectionCount').textContent = 'Choose between 3 and 5 districts';
    return;
  }
  pilotState.districts = selected;
  saveLocalState(pilotStorageKey, pilotState);
  renderPilot();
});
document.querySelector('#readinessList').addEventListener('change', event => {
  if (!event.target.matches('input[type="checkbox"]')) return;
  pilotState.gates = { ...pilotState.gates, [event.target.dataset.gate]: event.target.checked };
  saveLocalState(pilotStorageKey, pilotState);
  renderPilot();
});
document.querySelector('#phaseList').addEventListener('click', event => {
  const button = event.target.closest('.phase-item');
  if (button) renderPhaseDetail(Number(button.dataset.phase));
});
document.querySelector('#acknowledgeAlert').addEventListener('click', () => {
  pilotState.alertAcknowledged = true;
  saveLocalState(pilotStorageKey, pilotState);
  renderPilot();
});
document.querySelector('#exportPilot').addEventListener('click', exportPilotBrief);
document.querySelector('#closeDialog').addEventListener('click', () => document.querySelector('#actionDialog').close());
document.querySelector('#cancelDialog').addEventListener('click', () => document.querySelector('#actionDialog').close());
document.querySelector('#actionForm').addEventListener('submit', event => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const newAction = {
    id: `ACT-${String(Date.now()).slice(-5)}`,
    clusterId: document.querySelector('#actionClusterId').value,
    title: document.querySelector('#actionTitle').value.trim(),
    owner: document.querySelector('#actionOwner').value.trim(),
    due: document.querySelector('#actionDue').value,
    state: 'Planned'
  };
  actions.push(newAction);
  try { localStorage.setItem(storageKey, JSON.stringify(actions.filter(action => !initialActions.some(seed => seed.id === action.id)))); } catch { /* The action remains available for this session. */ }
  document.querySelector('#actionDialog').close();
  renderActions(); renderMetrics(visibleClusters());
});

renderTrend();
renderActions();
document.querySelectorAll('#readinessList input').forEach(input => { input.checked = Boolean(pilotState.gates?.[input.dataset.gate]); });
renderPilot();
renderRows();
