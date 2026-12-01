const ACCESS_PASSWORD = 'medscribe123'
const PHYSICIANS = {
  'dr.sharma': { username: 'dr.sharma', name: 'Dr. Priya Sharma', department: 'General Medicine', initials: 'PS' },
  'dr.kumar': { username: 'dr.kumar', name: 'Dr. Rahul Kumar', department: 'Cardiology', initials: 'RK' },
  'dr.patel': { username: 'dr.patel', name: 'Dr. Anjali Patel', department: 'Endocrinology', initials: 'AP' }
}
const GENERAL_CONCERNS = [
  { id: 'cough-sore-throat', number: '01', title: 'Cough & sore throat', detail: 'Respiratory symptoms', icon: '≈' },
  { id: 'fever-nausea', number: '02', title: 'High fever & nausea', detail: 'Fever and gastrointestinal symptoms', icon: '°' },
  { id: 'weakness-dizziness', number: '03', title: 'Weakness & dizziness', detail: 'Energy and balance symptoms', icon: '↗' },
  { id: 'other', number: '04', title: 'Other', detail: 'Choose a symptom or describe it', icon: '+' }
]
const CONCERNS_BY_DEPARTMENT = {
  Cardiology: [
    { id: 'chest-pain', number: '01', title: 'Chest pain or pressure', detail: 'Discomfort, pressure or tightness', icon: '♡' },
    { id: 'shortness-of-breath', number: '02', title: 'Shortness of breath', detail: 'Breathing difficulty or reduced exercise tolerance', icon: '↗' },
    { id: 'dizziness-fainting', number: '03', title: 'Dizziness or fainting', detail: 'Light-headedness, near-syncope or syncope', icon: '◌' },
    { id: 'other', number: '04', title: 'Other', detail: 'Choose a symptom or describe it', icon: '+' }
  ],
  Endocrinology: [
    { id: 'diabetes', number: '01', title: 'Diabetes', detail: 'Glucose management or follow-up', icon: '◉' },
    { id: 'hyperthyroidism', number: '02', title: 'Hyperthyroidism', detail: 'Overactive thyroid symptoms or follow-up', icon: '↗' },
    { id: 'hormonal-imbalance', number: '03', title: 'Hormone imbalance / PCOS', detail: 'Menstrual, androgen or metabolic concerns', icon: '◇' },
    { id: 'other', number: '04', title: 'Other', detail: 'Choose a symptom or describe it', icon: '+' }
  ]
}
const OTHER_CONCERNS_BY_DEPARTMENT = {
  'General Medicine': [['headache', 'Headache'], ['dizziness', 'Dizziness'], ['acidity', 'Acidity / reflux'], ['other-symptom', 'Other symptom']],
  Cardiology: [['palpitations', 'Palpitations'], ['leg-swelling', 'Leg swelling'], ['other-symptom', 'Other symptom']],
  Endocrinology: [['weight-change', 'Unexplained weight change'], ['menstrual-irregularity', 'Menstrual irregularity'], ['palpitations', 'Palpitations / tremor'], ['other-symptom', 'Other symptom']]
}
const GUIDANCE = {
  cdcSoreThroat: { title: 'CDC · Sore throat basics', url: 'https://www.cdc.gov/sore-throat/about/index.html' },
  cdcAntibiotics: { title: 'CDC · Adult outpatient antibiotic guidance', url: 'https://www.cdc.gov/antibiotic-use/hcp/clinical-care/adult-outpatient.html' },
  emergencies: { title: 'MedlinePlus · Recognizing medical emergencies', url: 'https://medlineplus.gov/ency/article/001927.htm' },
  aha: { title: 'American Heart Association · Acute coronary syndrome', url: 'https://www.heart.org/en/health-topics/heart-attack/about-heart-attacks/acute-coronary-syndrome' },
  adaMedicine: { title: 'ADA · Standards of Care in Diabetes—2026', url: 'https://diabetesjournals.org/care/article/49/Supplement_1/S183/163934' },
  adaNutrition: { title: 'ADA · Diabetes nutrition and health behaviors', url: 'https://diabetesjournals.org/care/article/49/Supplement_1/S89/163932' },
  ata: { title: 'American Thyroid Association · Hyperthyroidism', url: 'https://www.thyroid.org/hyperthyroidism/' },
  pcos: { title: 'International evidence-based PCOS guideline (ASRM)', url: 'https://integration.asrm.org/practice-guidance/practice-committee-documents/recommendations-from-the-2023-international-evidence-based-guideline-for-the-assessment-and-management-of-polycystic-ovary-syndrome/' },
  dizziness: { title: 'MedlinePlus · Dizziness', url: 'https://medlineplus.gov/ency/article/003093.htm' }
}
const STAGES = [
  ['Reviewing visit details', 4], ['Organizing reported concerns', 7], ['Structuring note sections', 6],
  ['Checking patient context', 6], ['Reviewing source details', 7], ['Preparing clinician review', 8],
  ['Finalizing consultation note', 7], ['Ready for physician review', 0]
]
const TOTAL_SECONDS = STAGES.reduce((sum, stage) => sum + stage[1], 0)
const $ = (selector, root = document) => root.querySelector(selector)
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]))
const formatBytes = bytes => bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`
const formatClock = seconds => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`

const state = {
  physician: null, screen: 'upload', tab: 'upload', audio: null, pdf: null,
  context: { age: '', gender: '', allergies: '', current_meds: '', chief_complaint: '', other_concern: '', other_details: '', duration: '', temperature: '', blood_pressure: '', heart_rate: '', oxygen_saturation: '', blood_glucose: '', pregnancy_context: '', additional_symptoms: '' },
  labs: [], labsEditing: false, labsSaved: true, acknowledged: false, note: '', reviewedAt: null,
  sessionId: '', startedAt: 0, processingTimer: null, recorder: null, stream: null, recordStartedAt: 0, recordTimer: null, recordedSeconds: 0, toastTimer: null
}

function showToast(message) {
  const toast = $('#toast')
  toast.textContent = message
  toast.hidden = false
  clearTimeout(state.toastTimer)
  state.toastTimer = setTimeout(() => { toast.hidden = true }, 2600)
}

function signIn(username, password) {
  const physician = PHYSICIANS[username.trim().toLowerCase()]
  if (!physician || password !== ACCESS_PASSWORD) {
    $('#login-error').textContent = 'Username or password not recognized. Check your details and try again.'
    $('#login-error').hidden = false
    return
  }
  $('#login-error').hidden = true
  state.physician = physician
  sessionStorage.setItem('medscribe-physician', physician.username)
  $('#login-view').hidden = true
  $('#app-view').hidden = false
  render()
}

function logout() {
  stopProcessing()
  stopRecorder()
  sessionStorage.removeItem('medscribe-physician')
  state.physician = null
  state.screen = 'upload'
  state.audio = null
  state.pdf = null
  state.context = emptyContext()
  state.reviewedAt = null
  $('#app-view').hidden = true
  $('#login-view').hidden = false
  $('#username').value = ''
  $('#password').value = ''
}

function emptyContext() {
  return { age: '', gender: '', allergies: '', current_meds: '', chief_complaint: '', other_concern: '', other_details: '', duration: '', temperature: '', blood_pressure: '', heart_rate: '', oxygen_saturation: '', blood_glucose: '', pregnancy_context: '', additional_symptoms: '' }
}

function headerMarkup() {
  const doctor = state.physician
  return `<div class="header-inner">
    <div class="header-brand"><span class="brand-mark">M</span><span class="brand-stack"><strong>MedScribe</strong><small>CLINICAL DOCUMENTATION AI</small></span><span class="header-divider"></span><span class="header-link">Consultation workspace</span></div>
    <div class="header-right"><span class="workspace-chip">PHYSICIAN WORKSPACE</span><div class="physician-menu"><span class="physician-avatar">${esc(doctor.initials)}</span><span class="physician-meta"><strong>${esc(doctor.name)}</strong><small>${esc(doctor.department)}</small></span></div><button class="logout-button" data-action="logout">Sign out</button></div>
  </div>`
}

function pageHeading(kicker, title, description, trailing = '') {
  return `<div class="page-heading"><div><div class="page-kicker">${kicker}</div><h1>${title}</h1><p>${description}</p></div>${trailing}</div>`
}

function fileCard(file, kind) {
  if (!file) return ''
  return `<div class="selected-file"><span class="file-icon">${kind === 'pdf' ? 'PDF' : 'WAV'}</span><span class="selected-file-copy"><strong>${esc(file.name)}</strong><small>${esc(file.sizeLabel)} · available for clinician reference</small></span><button type="button" class="remove-file" data-action="remove-${kind}" aria-label="Remove ${kind} file">×</button></div>`
}

function complaintOptions() {
  const selected = state.context.chief_complaint
  const concerns = CONCERNS_BY_DEPARTMENT[state.physician.department] || GENERAL_CONCERNS
  const otherConcerns = OTHER_CONCERNS_BY_DEPARTMENT[state.physician.department] || OTHER_CONCERNS_BY_DEPARTMENT['General Medicine']
  return `<div class="concern-grid" role="radiogroup" aria-label="Select the primary concern">${concerns.map(item => `<label class="concern-card ${selected === item.id ? 'selected' : ''}"><input type="radio" name="chief-complaint" value="${item.id}" ${selected === item.id ? 'checked' : ''} required /><span class="concern-top"><span class="concern-number">${item.number}</span><span class="concern-icon">${item.icon}</span></span><strong>${item.title}</strong><small>${item.detail}</small></label>`).join('')}</div>
    ${selected === 'other' ? `<div class="other-concern-fields"><label class="field"><span>Concern type</span><select data-context="other_concern" required><option value="">Choose a symptom</option>${otherConcerns.map(([value, label]) => `<option value="${value}" ${state.context.other_concern === value ? 'selected' : ''}>${label}</option>`).join('')}</select></label><label class="field"><span>Describe the concern</span><input data-context="other_details" value="${esc(state.context.other_details)}" placeholder="Symptoms, severity or relevant details" /></label></div>` : ''}`
}

function intakeFields() {
  const c = state.context
  return `<div class="concern-heading"><div><div class="field-kicker">CHIEF COMPLAINT <b>*</b></div><h3>Choose the primary concern</h3></div><span class="concern-helper">Select one primary concern</span></div>
    ${complaintOptions()}
    <div class="context-layout">
      <label class="field"><span>Age <b>*</b></span><input data-context="age" type="number" min="0" max="120" value="${esc(c.age)}" placeholder="e.g. 38" required /></label>
      <label class="field"><span>Gender <b>*</b></span><select data-context="gender" required><option value="">Select</option>${['Female', 'Male', 'Non-binary', 'Not specified'].map(item => `<option ${c.gender === item ? 'selected' : ''}>${item}</option>`).join('')}</select></label>
      <label class="field"><span>Duration / onset</span><input data-context="duration" value="${esc(c.duration)}" placeholder="e.g. 3 days" /></label>
      <label class="field"><span>Temperature <small>if measured</small></span><input data-context="temperature" value="${esc(c.temperature)}" placeholder="e.g. 38.5 °C" /></label>
      <label class="field"><span>Blood pressure <small>if measured</small></span><input data-context="blood_pressure" value="${esc(c.blood_pressure)}" placeholder="e.g. 120/80 mmHg" /></label>
      <label class="field"><span>Heart rate <small>if measured</small></span><input data-context="heart_rate" value="${esc(c.heart_rate)}" placeholder="e.g. 72 bpm" /></label>
      <label class="field"><span>Oxygen saturation <small>if measured</small></span><input data-context="oxygen_saturation" value="${esc(c.oxygen_saturation)}" placeholder="e.g. 98%" /></label>
      <label class="field"><span>Blood glucose <small>if measured</small></span><input data-context="blood_glucose" value="${esc(c.blood_glucose)}" placeholder="e.g. 110 mg/dL" /></label>
      <label class="field"><span>Allergies</span><input data-context="allergies" value="${esc(c.allergies)}" placeholder="Enter known allergies" /></label>
      <label class="field"><span>Current medications</span><input data-context="current_meds" value="${esc(c.current_meds)}" placeholder="Medication and dose" /></label>
      <label class="field field-full"><span>Pregnancy / pregnancy plans <small>if relevant</small></span><input data-context="pregnancy_context" value="${esc(c.pregnancy_context)}" placeholder="Record only when relevant to this visit" /></label>
      <label class="field field-full"><span>Associated symptoms / relevant history</span><textarea data-context="additional_symptoms" rows="2" placeholder="Add details reported by the patient">${esc(c.additional_symptoms)}</textarea></label>
    </div>`
}

function uploadMarkup() {
  const uploadTab = state.tab === 'upload'
  const audioInput = uploadTab
    ? `<div class="dropzone" id="dropzone"><span class="upload-icon">↑</span><strong>Drop an audio recording here</strong><p>or choose a file from this device</p><button type="button" class="button button-secondary button-small" data-action="browse-audio">Browse files</button><span class="file-types">WAV · MP3 · M4A · WEBM</span><input id="audio-file" type="file" accept=".wav,.mp3,.m4a,.webm,audio/*" hidden />${fileCard(state.audio, 'audio')}</div>`
    : `<div class="record-panel"><div><span class="record-clock">${formatClock(state.recordedSeconds)}</span><span class="record-center" style="display:block;margin-top:4px"><strong>${state.recorder ? '<i class="recording-indicator"></i>Recording in progress' : 'Record a consultation'}</strong><p>Recorded audio stays available in this browser.</p></span></div><div class="record-center"><div class="waveform ${state.recorder ? 'live' : ''}">${Array.from({ length: 24 }, (_, i) => `<i style="height:${6 + ((i * 17) % 18)}px"></i>`).join('')}</div>${state.audio?.recorded ? '<div class="empty-hint">Recording ready</div>' : ''}</div><button type="button" class="button ${state.recorder ? 'button-danger' : 'button-primary'} button-small" data-action="${state.recorder ? 'stop-recording' : 'start-recording'}">${state.recorder ? 'Stop' : 'Record'}</button></div>`
  return `${pageHeading('CONSULTATION WORKSPACE', 'New consultation', 'Capture the patient’s concern and prepare a structured note for review.', '<span class="mini-status"><i class="local-indicator"></i> New visit</span>')}
    <form id="consultation-form" novalidate>
      <section class="card section-card"><div class="section-title"><div class="section-title-main"><span class="section-number">01</span><div><h2>Consultation recording</h2><p>Add an audio source for reference during review.</p></div></div><div class="tab-switch"><button type="button" class="${uploadTab ? 'active' : ''}" data-action="tab-upload">Upload audio</button><button type="button" class="${!uploadTab ? 'active' : ''}" data-action="tab-record">Record live</button></div></div>
        <div class="upload-grid"><div>${audioInput}</div><aside class="audio-side"><div class="side-label">NOTE PREPARATION</div><h3>Start with the patient’s concern</h3><p>The structured note will reflect the selected visit reason and the details entered below. Confirm each section against the source record.</p></aside></div>
      </section>
      <section class="card section-card intake-card"><div class="section-title"><div class="section-title-main"><span class="section-number">02</span><div><h2>Patient context</h2><p>Record the primary concern and details relevant to today’s visit.</p></div></div></div>${intakeFields()}
        <div class="pdf-row"><div class="pdf-copy"><span class="file-icon">PDF</span><span><strong>Laboratory report <span class="subtle-label">(optional)</span></strong><small>Enter verified results in the note after reviewing the source file.</small></span></div><div><button type="button" class="button button-secondary button-small" data-action="browse-pdf">${state.pdf ? 'Change file' : 'Attach PDF'}</button><input id="pdf-file" type="file" accept="application/pdf,.pdf" hidden />${fileCard(state.pdf, 'pdf')}</div></div>
        <p id="intake-error" class="form-error" role="alert" hidden></p>
        <div class="workflow-actions"><span class="helper">A structured draft will be ready for clinician review.</span><button type="submit" class="button button-primary">Prepare consultation note <span aria-hidden="true">↗</span></button></div>
      </section>
    </form>`
}

function stopProcessing() { clearInterval(state.processingTimer); state.processingTimer = null }
function stopRecorder() {
  clearInterval(state.recordTimer)
  state.recordTimer = null
  if (state.recorder && state.recorder.state !== 'inactive') state.recorder.stop()
  if (state.stream) state.stream.getTracks().forEach(track => track.stop())
  state.stream = null
}

function beginProcessing() {
  if (state.recorder) return
  const c = state.context
  const age = Number(c.age)
  if (!age || age > 120 || !c.gender || !c.chief_complaint || (c.chief_complaint === 'other' && !c.other_concern)) {
    $('#intake-error').textContent = 'Select a primary concern and enter the required patient details.'
    $('#intake-error').hidden = false
    $('#consultation-form')?.reportValidity()
    return
  }
  stopProcessing()
  state.startedAt = Date.now()
  state.sessionId = `MS-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`
  state.screen = 'processing'
  render()
  state.processingTimer = setInterval(() => {
    if (Date.now() - state.startedAt >= TOTAL_SECONDS * 1000) {
      stopProcessing()
      state.screen = 'review'
    }
    render()
  }, 250)
}

function elapsedSeconds() { return Math.min(TOTAL_SECONDS, Math.floor((Date.now() - state.startedAt) / 1000)) }

function stageAt(elapsed) {
  let boundary = 0
  for (let i = 0; i < STAGES.length - 1; i++) {
    boundary += STAGES[i][1]
    if (elapsed < boundary) return i
  }
  return STAGES.length - 1
}

function processingMarkup() {
  const elapsed = elapsedSeconds()
  const current = stageAt(elapsed)
  const remaining = Math.max(0, TOTAL_SECONDS - elapsed)
  const progress = Math.min(98, Math.round(elapsed / TOTAL_SECONDS * 100))
  return `<section class="processing-wrap"><div class="processing-heading"><div class="processing-emblem">M</div><div class="page-kicker">CONSULTATION NOTE</div><h1>Preparing your note</h1><p>Organizing the visit details for physician review.</p></div>
    <div class="card processing-card"><div class="processing-stats"><div class="stat-box"><div class="stat-label">ELAPSED</div><div class="stat-value">${formatClock(elapsed)}</div></div><div class="stat-box"><div class="stat-label">ESTIMATED REMAINING</div><div class="stat-value">${remaining ? `~${formatClock(remaining)}` : 'Ready'}</div></div></div>
      <div class="progress-info"><span>${progress}%</span><strong>${STAGES[current][0]}</strong></div><div class="progress-track"><div class="progress-fill" style="width:${progress}%"></div></div><div class="session-meta"><span>Consultation ID <code>${esc(state.sessionId)}</code></span><span>Prepared for ${esc(state.physician.name)}</span></div></div>
    <div class="card stage-list">${STAGES.map((stage, i) => { const done = i < current; const active = i === current; return `<div class="stage-row ${done ? 'done' : ''} ${active ? 'current' : ''}"><span class="stage-icon">${done ? '✓' : active && i < STAGES.length - 1 ? '·' : '—'}</span><span class="stage-name">${stage[0]}</span><span class="stage-status">${done ? 'Complete' : active ? (i === STAGES.length - 1 ? 'Ready' : 'In progress') : stage[1] ? `~${stage[1]} sec` : ''}</span></div>` }).join('')}</div>
    <div class="processing-tip"><strong>Clinician review</strong><br />Review the structured concern and patient context, then confirm the note against the consultation before chart entry.</div>
    <div class="processing-controls"><button class="button button-secondary button-small" data-action="cancel-processing">Return to intake</button><button class="button button-secondary button-small" data-action="skip-processing">Continue to note</button></div></section>`
}

const CARE_PROFILES = {
  'cough-sore-throat': {
    label: 'Cough & sore throat', subjective: 'Patient reports cough and throat discomfort. Onset, cough character, exposures, swallowing, and associated symptoms require confirmation.',
    assessment: 'Symptom-based assessment: cough with sore throat. No cause or diagnosis is assigned from intake alone.',
    treatment: 'Document respiratory and throat examination, exposure and infection history, and whether testing is indicated. Use supportive care when clinically appropriate.',
    medication: 'For pain or fever, a clinician may consider an appropriate single-ingredient analgesic after checking age, pregnancy, liver or kidney disease, allergies, interactions, and duplicate products. Antibiotics are not indicated for most sore throats; use only when assessment/testing supports a bacterial cause.',
    food: 'Encourage fluids as tolerated and soothing warm liquids. Tailor food advice to swallowing comfort and the patient’s needs.',
    warnings: 'Escalate urgently for difficulty breathing or swallowing, dehydration, blood in saliva/phlegm, rapidly worsening symptoms, or other severe findings.',
    followup: 'Record examination and any testing. Set follow-up based on severity and course; reassess if symptoms worsen or fail to improve.',
    references: [GUIDANCE.cdcSoreThroat, GUIDANCE.cdcAntibiotics]
  },
  'fever-nausea': {
    label: 'High fever & nausea', subjective: 'Patient reports high fever with nausea. Confirm measured temperature, onset, oral intake, urine output, exposures, pain, and associated symptoms.',
    assessment: 'Symptom-based assessment: fever with nausea. Cause and severity are not established from intake alone.',
    treatment: 'Assess vital signs, hydration, oral intake, and likely source. Choose testing and supportive treatment after examination; document ability to tolerate fluids.',
    medication: 'A clinician may consider a fever or pain reliever only after reviewing age, pregnancy, allergies, liver/kidney status, current medicines, and combination products. Antiemetic or antimicrobial treatment requires an individual assessment; no prescription is generated here.',
    food: 'Offer frequent small amounts of fluids or oral rehydration solution when appropriate and tolerated. Advance food as tolerated; individualize for comorbidities.',
    warnings: 'Urgent evaluation is warranted for confusion, breathing difficulty, fainting, severe or persistent abdominal pain, inability to keep fluids down, very low urine output, or clinical deterioration.',
    followup: 'Document measured observations, hydration, examination, and any tests. Specify the reassessment interval and return precautions based on findings.',
    references: [GUIDANCE.emergencies]
  },
  'weakness-dizziness': {
    label: 'Weakness & dizziness', subjective: 'Patient reports weakness with dizziness. Clarify onset, positional triggers, duration, falls, oral intake, medicines, neurologic symptoms, and prior episodes.',
    assessment: 'Symptom-based assessment: weakness and dizziness. Etiology is undetermined; do not infer a cardiac, neurologic, or metabolic diagnosis from this selection.',
    treatment: 'Check vital signs including orthostatic measurements when indicated, focused neurologic and cardiovascular examination, hydration, medication history, and glucose when appropriate.',
    medication: 'No empiric medicine is suggested before the cause is assessed. Review whether current medicines, dehydration, glucose changes, or another condition may contribute.',
    food: 'Review hydration and recent intake; tailor advice to the examination and any fluid or dietary restrictions already prescribed.',
    warnings: 'Urgent evaluation for fainting, chest pain, shortness of breath, new one-sided weakness, speech or vision change, severe headache, confusion, or inability to keep fluids down.',
    followup: 'Document focused examination and relevant measurements or tests. Arrange prompt reassessment for first, new, persistent, or worsening symptoms.',
    references: [GUIDANCE.dizziness, GUIDANCE.emergencies]
  },
  'chest-pain': {
    label: 'Chest pain or pressure', subjective: 'Patient reports chest discomfort or pressure. Clarify onset, duration, exertional pattern, radiation, severity, associated symptoms, cardiac history, and risk factors.',
    assessment: 'Potentially time-sensitive symptom. The cause is not established by this intake; acute coronary and other emergencies must be assessed by a clinician.',
    treatment: 'If symptoms are new, severe, ongoing, or accompanied by breathlessness, sweating, nausea, faintness, or collapse, arrange emergency evaluation now. Otherwise document vitals, focused examination, ECG and investigations per local chest-pain pathway.',
    medication: 'No medication is selected from this symptom alone. Do not delay emergency evaluation to try a medicine; clinician-directed treatment depends on assessment, contraindications, and local protocol.',
    food: 'Food advice is not a substitute for urgent assessment. After the cause is established, tailor cardiovascular risk-reduction advice to the patient.',
    warnings: 'Emergency warning: call the local emergency number for persistent or severe chest pain/pressure, difficulty breathing, fainting, collapse, or sudden deterioration.',
    followup: 'Document symptom timeline, vital signs, ECG/test results and disposition. Record explicit safety-net instructions and follow-up after the acute cause is evaluated.',
    references: [GUIDANCE.aha, GUIDANCE.emergencies]
  },
  'shortness-of-breath': {
    label: 'Shortness of breath', subjective: 'Patient reports breathlessness. Clarify sudden versus gradual onset, rest/exertion, orthopnea, chest discomfort, cough/fever, swelling, prior episodes, and relevant history.',
    assessment: 'Potentially time-sensitive symptom. No cause is assigned from intake; cardiopulmonary and other causes require assessment.',
    treatment: 'Assess severity, oxygen saturation, respiratory rate, vital signs, and focused cardiopulmonary findings. Sudden or severe symptoms require emergency evaluation; testing and disposition follow the clinical findings.',
    medication: 'No empiric medicine is recommended from symptom selection alone. Treatment depends on the cause and must be clinician-directed.',
    food: 'No specific food plan is indicated before the cause is known. Review existing fluid or salt advice only when relevant to an established condition.',
    warnings: 'Emergency evaluation for severe or sudden breathing difficulty, chest pain/pressure, fainting, blue lips, confusion, or rapid deterioration.',
    followup: 'Record oxygen saturation and other measured observations, examination, investigations, and disposition. Set reassessment and return precautions based on findings.',
    references: [GUIDANCE.aha, GUIDANCE.emergencies]
  },
  'dizziness-fainting': {
    label: 'Dizziness or fainting', subjective: 'Patient reports dizziness, near-fainting, or fainting. Clarify whether loss of consciousness occurred, triggers, duration, recovery, palpitations, chest pain, injury, and prior episodes.',
    assessment: 'Symptom-based assessment: dizziness or syncope. Cause and risk are not established from intake alone.',
    treatment: 'Assess vital signs, orthostatic symptoms when appropriate, cardiovascular and neurologic examination, medication history, and ECG/testing according to presentation.',
    medication: 'No empiric medication is suggested. Review current medicines and treat only after the cause and safety profile are assessed.',
    food: 'Review hydration and recent intake; do not advise extra fluids or salt when a cardiac, renal, or other restriction may apply.',
    warnings: 'Urgent evaluation for fainting with chest pain, shortness of breath, injury, irregular heartbeat, persistent altered alertness, new weakness, or speech/vision changes.',
    followup: 'Document witness history if available, event timeline, recovery, vital signs, ECG and disposition. Arrange timely follow-up for new or recurrent episodes.',
    references: [GUIDANCE.dizziness, GUIDANCE.emergencies]
  },
  diabetes: {
    label: 'Diabetes', subjective: 'Diabetes is the selected visit concern. Confirm diabetes type, duration, symptoms, glucose pattern, treatment use, complications, and the patient’s goals.',
    assessment: 'Diabetes history reported; type, current control, complications, and individualized targets are not established by this intake.',
    treatment: 'Review glucose and A1C history, kidney and cardiovascular status, hypoglycemia, access, self-management needs, and patient priorities before agreeing on a plan.',
    medication: 'Medication selection is individualized. ADA guidance emphasizes comorbidities, benefits, adverse effects, hypoglycemia risk, cost/access, and preferences; metformin or other glucose-lowering classes may be considered only when appropriate to the confirmed type and clinical context. Verify renal function, pregnancy context, interactions, and current therapy; no dose or change is prescribed here.',
    food: 'Offer individualized nutrition therapy, ideally with a diabetes care dietitian. Build a sustainable eating and activity plan; align carbohydrate intake with insulin only when relevant to the prescribed regimen.',
    warnings: 'Review low-glucose risk and the patient’s agreed response plan. During illness, document individualized sick-day instructions and when urgent care is needed; do not change insulin or other medicines from this note.',
    followup: 'Reconcile medicines and allergies; review A1C/glucose, kidney function, blood pressure, lipids, foot and eye care as appropriate. Set monitoring interval from results and current guidelines.',
    references: [GUIDANCE.adaMedicine, GUIDANCE.adaNutrition]
  },
  hyperthyroidism: {
    label: 'Hyperthyroidism (overactive thyroid)', subjective: 'Overactive thyroid is the selected concern. Confirm symptoms, onset, prior thyroid results/treatment, supplements or iodine exposure, and pregnancy context where relevant.',
    assessment: 'Hyperthyroidism concern reported; biochemical status and cause are not confirmed from intake.',
    treatment: 'Confirm thyroid function and determine the cause before selecting treatment. Record examination, relevant tests, specialist input, and the patient’s preferences.',
    medication: 'For confirmed hyperthyroidism, options may include antithyroid medicine (methimazole is generally used; PTU may be selected in specific situations such as early pregnancy), radioactive iodine, or surgery. Choice depends on cause, pregnancy context, risks, and shared decision-making; no drug or dose is prescribed here.',
    food: 'Use a balanced diet and review supplements or high-iodine products with the clinician. No universal diet or supplement plan treats hyperthyroidism.',
    warnings: 'Prompt assessment for marked palpitations, chest pain, shortness of breath, fainting, fever with severe illness, or confusion. Confirm pregnancy status before treatment decisions when relevant.',
    followup: 'Document thyroid test results, cause evaluation, treatment discussion, safety checks, and a clinician-set monitoring interval.',
    references: [GUIDANCE.ata]
  },
  'hormonal-imbalance': {
    label: 'Hormone imbalance / possible PCOS', subjective: 'Patient reports a hormonal concern or possible PCOS. Clarify menstrual pattern, acne or excess hair growth, fertility goals, weight changes, medicines, and relevant history.',
    assessment: 'Hormonal imbalance/possible PCOS reported; PCOS is not confirmed from this selection. Consider differential diagnoses and apply accepted diagnostic criteria.',
    treatment: 'Assess the patient’s main goal and relevant metabolic, menstrual, and reproductive history. Offer sustainable lifestyle support and individualized screening; avoid assuming weight loss is the only goal.',
    medication: 'For confirmed PCOS, combined oral contraceptives may be considered for irregular cycles or hyperandrogenic symptoms when safe and consistent with goals; metformin is mainly considered for metabolic indications. Check pregnancy plans, contraindications, interactions, and patient preference. Fertility treatment requires a separate assessment; no prescription or dose is generated here.',
    food: 'Recommend healthy eating and regular activity individualized to the patient. The international guideline does not identify one specific diet as best for PCOS; offer support without weight stigma.',
    warnings: 'Review pregnancy possibility and fertility goals before treatment. Escalate unusual heavy bleeding, severe pelvic pain, or rapid virilizing changes for prompt clinical evaluation.',
    followup: 'Document the diagnostic work-up, metabolic risk assessment, treatment goals, and patient-selected follow-up interval.',
    references: [GUIDANCE.pcos]
  }
}

function genericOtherProfile() {
  const c = state.context
  const lists = OTHER_CONCERNS_BY_DEPARTMENT[state.physician.department] || OTHER_CONCERNS_BY_DEPARTMENT['General Medicine']
  const label = lists.find(([value]) => value === c.other_concern)?.[1] || c.other_details.trim() || 'Other concern'
  const detail = c.other_details.trim()
  const subtype = c.other_concern
  const isUrgentSpecialty = state.physician.department === 'Cardiology'
  const medication = subtype === 'acidity'
    ? 'Medication depends on the cause and patient history. A clinician may consider an acid-relieving option after reviewing pregnancy, other medicines, duration, and alarm features; no dose is suggested.'
    : subtype === 'headache'
      ? 'No cause-specific medicine is selected. A clinician may consider an appropriate analgesic only after checking red flags, age, pregnancy, allergies, comorbidities, and current medicines.'
      : 'No empiric medication is suggested from an unspecified symptom. Reconcile current medicines and allergies, assess the cause, and then select treatment if indicated.'
  const warnings = isUrgentSpecialty
    ? 'Urgent evaluation for chest pain/pressure, shortness of breath, fainting, severe palpitations, confusion, or sudden deterioration.'
    : subtype === 'dizziness' || subtype === 'palpitations'
      ? 'Urgent evaluation for fainting, chest pain, shortness of breath, new weakness, confusion, or sudden deterioration.'
      : 'Escalate for severe or rapidly worsening symptoms, breathing difficulty, fainting, confusion, severe pain, or inability to maintain hydration.'
  return {
    label,
    subjective: `Patient reports ${detail || label.toLowerCase()}. Onset, severity, associated symptoms, relevant history, and patient priorities require confirmation.`,
    assessment: `${label}. Symptom-based documentation only; no diagnosis is assigned from intake.`,
    treatment: 'Clarify the concern and complete a focused history and examination. Add testing or referrals only when supported by the clinical assessment.',
    medication,
    food: 'No condition-specific food plan is inferred. Review hydration, usual diet, and any existing medical restrictions; tailor advice after assessment.',
    warnings,
    followup: 'Document examination, any testing, clinical impression, and a clinician-set follow-up plan with clear return precautions.',
    references: subtype === 'dizziness' || subtype === 'palpitations' ? [GUIDANCE.dizziness, GUIDANCE.emergencies] : [GUIDANCE.emergencies]
  }
}

function concernProfile() {
  const c = state.context
  if (c.chief_complaint === 'other') return genericOtherProfile()
  return CARE_PROFILES[c.chief_complaint] || genericOtherProfile()
}

function contextDetails() {
  const c = state.context
  return [c.duration && `Duration / onset: ${c.duration}`, c.pregnancy_context && `Pregnancy / plans, if relevant: ${c.pregnancy_context}`, c.additional_symptoms && `Associated symptoms / history: ${c.additional_symptoms}`].filter(Boolean)
}

function noteSections() {
  const c = state.context
  const profile = concernProfile()
  const details = contextDetails()
  return [
    { letter: 'S', title: 'Subjective', body: `Primary concern: ${profile.label}. ${profile.subjective}${details.length ? `\n\n${details.join('\n')}` : ''}`, confidence: 'Intake-derived' },
    { letter: 'O', title: 'Objective', body: `Temperature: ${c.temperature || 'Not provided'}.\nBlood pressure: ${c.blood_pressure || 'Not provided'}.\nHeart rate: ${c.heart_rate || 'Not provided'}.\nOxygen saturation: ${c.oxygen_saturation || 'Not provided'}.\nBlood glucose: ${c.blood_glucose || 'Not provided'}.\nPhysical examination: Not documented in intake.`, confidence: 'Needs examination' },
    { letter: 'A', title: 'Assessment', body: `${profile.assessment}\n\nICD-10: Not assigned.`, confidence: 'Clinician to complete' },
    { letter: 'T', title: 'Treatment considerations', body: profile.treatment, confidence: 'Confirm clinically' },
    { letter: 'M', title: 'Medication considerations', body: profile.medication, confidence: 'No prescription generated' },
    { letter: 'L', title: 'Food & lifestyle', body: profile.food, confidence: 'Individualize to patient' },
    { letter: '!', title: 'Warnings & escalation', body: profile.warnings, confidence: 'Review with patient' },
    { letter: 'F', title: 'Investigations & follow-up', body: profile.followup, confidence: 'Clinician to complete' }
  ]
}

function patientFact(label, value, wide = false) {
  return `<div class="patient-fact ${wide ? 'patient-fact-wide' : ''}"><span>${label}</span><strong>${esc(value || 'Not provided')}</strong></div>`
}

function sectionCard(section) {
  return `<article class="card report-card"><div class="report-card-heading"><div class="report-title-group"><span class="section-letter">${section.letter}</span><h3>${section.title}</h3></div><span class="confidence">${section.confidence}</span></div><div class="report-body">${esc(section.body)}</div></article>`
}

function labMarkup() {
  if (!state.labs.length && !state.labsEditing) return `<div class="empty-hint">${state.pdf ? `Attached: ${esc(state.pdf.name)}. Review the document and add verified results here.` : 'No laboratory report attached.'}</div>`
  return `<table class="labs-table"><thead><tr><th>Test</th><th>Result</th><th>Units</th><th>Source</th><th></th></tr></thead><tbody>${state.labs.map((lab, index) => `<tr><td>${state.labsEditing ? `<input class="lab-input" data-lab-index="${index}" data-lab-key="name" aria-label="Test name" value="${esc(lab.name)}" placeholder="Test name" />` : esc(lab.name)}</td><td>${state.labsEditing ? `<input class="lab-input" data-lab-index="${index}" data-lab-key="value" aria-label="Result" value="${esc(lab.value)}" placeholder="Result" />` : esc(lab.value)}</td><td>${state.labsEditing ? `<input class="lab-input" data-lab-index="${index}" data-lab-key="unit" aria-label="Units" value="${esc(lab.unit)}" placeholder="Units" />` : esc(lab.unit)}</td><td>${esc(lab.source || 'Entered by physician')}</td><td>${state.labsEditing ? `<button class="remove-file" data-action="remove-lab" data-index="${index}" aria-label="Remove lab result">×</button>` : ''}</td></tr>`).join('')}</tbody></table>${state.labsEditing ? `<div class="workflow-actions"><button class="button button-secondary button-small" data-action="add-lab">Add a result</button><button class="button button-primary button-small" data-action="save-labs">Save results</button></div>` : ''}`
}

function noteText() {
  const c = state.context
  const sections = noteSections()
  return ['MedScribe · Consultation note', '', `Consultation ID: ${state.sessionId}`, `Physician: ${state.physician.name} · ${state.physician.department}`, `Age: ${c.age}`, `Gender: ${c.gender}`, `Primary concern: ${concernProfile().label}`, `Duration / onset: ${c.duration || 'Not provided'}`, `Temperature: ${c.temperature || 'Not provided'}`, `Blood pressure: ${c.blood_pressure || 'Not provided'}`, `Heart rate: ${c.heart_rate || 'Not provided'}`, `Oxygen saturation: ${c.oxygen_saturation || 'Not provided'}`, `Blood glucose: ${c.blood_glucose || 'Not provided'}`, `Pregnancy / plans, if relevant: ${c.pregnancy_context || 'Not provided'}`, `Allergies: ${c.allergies || 'Not provided'}`, `Current medications: ${c.current_meds || 'Not provided'}`, `Associated symptoms / history: ${c.additional_symptoms || 'Not provided'}`, '', ...sections.flatMap(section => [section.title.toUpperCase(), section.body, '']), `Recording: ${state.audio?.name || 'None attached'} · refer to source during review`, `Laboratory report: ${state.pdf?.name || 'None attached'}`, `References: ${concernProfile().references.map(reference => reference.url).join(' · ')}`, state.note.trim() ? `\nPhysician note\n${state.note.trim()}` : '', '', 'Confirm all details and examination findings against the source record before chart entry. Medication considerations require independent clinician review; no prescription was generated.'].filter(Boolean).join('\n')
}

function completenessMarkup() {
  const c = state.context
  const fields = [
    ['Patient demographics', Boolean(c.age && c.gender)], ['Primary concern', Boolean(c.chief_complaint && (c.chief_complaint !== 'other' || c.other_concern))],
    ['Allergy review', Boolean(c.allergies)], ['Medication review', Boolean(c.current_meds)], ['Source recording', Boolean(state.audio)]
  ]
  return `<div class="checks-list">${fields.map(([label, complete]) => `<div class="check-item"><span>${label}</span><span class="check-ok ${complete ? '' : 'pending'}"><i>${complete ? '✓' : '·'}</i>${complete ? 'Entered' : 'Review'}</span></div>`).join('')}</div><div class="empty-hint">Completeness reflects intake fields only.</div>`
}

function reportMarkup() {
  const c = state.context
  const profile = concernProfile()
  const approved = Boolean(state.reviewedAt)
  const concernText = profile.label + (c.duration ? ` · ${c.duration}` : '')
  const sectionCards = noteSections().map(sectionCard).join('')
  return `${pageHeading('CONSULTATION REVIEW', approved ? 'Note reviewed' : 'Review consultation note', 'Confirm the patient details and complete the clinical assessment before chart entry.', `<div class="page-actions"><button class="button button-secondary button-small" data-action="new-consultation">New consultation</button></div>`)}
    <div class="review-banner"><div><h2>${approved ? 'NOTE MARKED REVIEWED' : 'PHYSICIAN REVIEW REQUIRED'}</h2><p>${approved ? `Reviewed by ${esc(state.physician.name)} · ${esc(state.reviewedAt)}` : `Prepared for ${esc(state.physician.name)} · ${esc(state.physician.department)}`}</p></div><div class="review-badges"><span class="badge">Intake-derived note</span><span class="badge badge-blue">${esc(state.sessionId)}</span></div></div>
    <div class="report-layout"><div class="report-main">
      <section class="card report-card"><div class="report-card-heading"><div><div class="report-title-group"><span class="section-letter">P</span><h3>Patient context</h3></div><div class="report-title-meta">Recorded for this consultation</div></div><button class="inline-edit-button" data-action="edit-context">Edit intake</button></div><div class="patient-grid">${patientFact('Age', `${c.age} years`)}${patientFact('Gender', c.gender)}${patientFact('Allergies', c.allergies || 'Not recorded')}${patientFact('Current medications', c.current_meds || 'Not recorded')}${patientFact('Primary concern', concernText, true)}${patientFact('Blood pressure', c.blood_pressure)}${patientFact('Heart rate', c.heart_rate)}${patientFact('Oxygen saturation', c.oxygen_saturation)}${patientFact('Blood glucose', c.blood_glucose)}${patientFact('Pregnancy / plans, if relevant', c.pregnancy_context, true)}${patientFact('Additional symptoms / history', c.additional_symptoms, true)}</div></section>
      ${sectionCards}
      <section class="card report-card"><div class="report-card-heading"><div class="report-title-group"><span class="section-letter">L</span><h3>Laboratory results</h3></div><button class="inline-edit-button" data-action="toggle-labs">${state.labsEditing ? 'Close editor' : 'Enter results'}</button></div>${labMarkup()}</section>
      <section class="card report-card"><div class="report-card-heading"><div class="report-title-group"><span class="section-letter">N</span><h3>Physician note</h3></div><span class="subtle-label">Optional</span></div><div style="padding-top:11px"><textarea class="note-input" id="physician-note" placeholder="Add a clinical observation or plan…">${esc(state.note)}</textarea></div></section>
    </div><aside class="report-aside">
      <div class="review-caution"><span class="note-icon">!</span><div><strong>Verify against the source record</strong><br />This structured note uses the selected concern and intake details. Refer to the recording and confirm all findings with the patient.</div></div>
      <section class="card report-card"><div class="qa-heading"><h3>Intake completeness</h3><span class="qa-pass">Review checklist</span></div>${completenessMarkup()}</section>
      <section class="card report-card"><div class="report-card-heading"><div class="report-title-group"><span class="section-letter">!</span><h3>Clinical safety</h3></div></div><div class="safety-empty safety-review" style="margin-top:12px"><span class="safety-icon">!</span><div><strong>Requires clinician assessment</strong><p>Medication considerations are not prescriptions. Confirm diagnosis, allergies, interactions, contraindications, pregnancy context, and local guidance before treatment.</p></div></div></section>
      <section class="card report-card"><div class="report-card-heading"><div class="report-title-group"><span class="section-letter">R</span><h3>Clinical references</h3></div></div>${profile.references.map(source => `<a class="citation" href="${source.url}" target="_blank" rel="noopener noreferrer"><span class="citation-mark">↗</span><span><strong>${esc(source.title)}</strong><small>Open source guidance</small></span></a>`).join('')}</section>
      <section class="card report-card"><div class="report-card-heading"><div class="report-title-group"><span class="section-letter">↗</span><h3>Source trace</h3></div></div><div class="provenance-list"><div class="provenance-item"><i class="provenance-dot"></i><span><strong>${esc(profile.label)}</strong><br />Selected visit reason</span></div>${c.duration ? `<div class="provenance-item"><i class="provenance-dot"></i><span><strong>${esc(c.duration)}</strong><br />Duration entered in patient context</span></div>` : ''}${c.temperature ? `<div class="provenance-item"><i class="provenance-dot"></i><span><strong>${esc(c.temperature)}</strong><br />Temperature entered at intake</span></div>` : ''}<div class="provenance-item"><i class="provenance-dot"></i><span><strong>${state.audio ? esc(state.audio.name) : 'No recording attached'}</strong><br />Source for clinician verification</span></div></div></section>
    </aside></div>
    ${approved ? `<div class="review-footer"><div class="review-footer-copy"><strong>Review recorded for this session</strong><small>No chart entry was created from this browser session.</small></div><div class="review-footer-actions"><button class="button button-secondary button-small" data-action="copy-note">Copy note</button><button class="button button-secondary button-small" data-action="download-note">Download text</button><button class="button button-primary button-small" data-action="print-note">Print / save PDF</button></div></div>` : `<div class="review-footer"><label class="check-row" style="margin:0;max-width:390px"><input id="review-ack" type="checkbox" ${state.acknowledged ? 'checked' : ''} /><span>I verified the structured note against the source and patient context.</span></label><div class="review-footer-actions"><button class="button button-secondary button-small" data-action="copy-note">Copy note</button><button class="button button-primary button-small" data-action="approve" ${!state.acknowledged || !state.labsSaved ? 'disabled' : ''}>Mark reviewed</button></div></div>`}`
}

function approvalMarkup() {
  return `${pageHeading('REVIEW RECORDED', 'Consultation reviewed', 'The review status is recorded for this browser session.', `<div class="page-actions"><button class="button button-secondary button-small" data-action="new-consultation">Start new</button></div>`)}
    <section class="card approval-card"><div class="approval-success-icon">✓</div><h1>Review complete</h1><p class="approval-intro">You marked this note as reviewed. Confirm the final documentation in your clinical record before saving.</p><div class="approval-meta">
      ${[['Consultation ID', state.sessionId], ['Physician', state.physician.name], ['Department', state.physician.department], ['Review time', state.reviewedAt], ['Primary concern', concernProfile().label], ['Patient details', `${state.context.age} · ${state.context.gender}`]].map(([label, value]) => `<div class="approval-fact"><span>${label}</span><strong>${esc(value)}</strong></div>`).join('')}
    </div><div class="approval-actions"><button class="button button-secondary" data-action="review-approved">View note</button><button class="button button-secondary" data-action="copy-note">Copy note</button><button class="button button-primary" data-action="print-note">Print / save PDF</button></div></section>`
}

function render() {
  if (!state.physician) return
  $('#app-header').innerHTML = headerMarkup()
  const content = $('#app-content')
  if (state.screen === 'processing') content.innerHTML = processingMarkup()
  else if (state.screen === 'review') content.innerHTML = reportMarkup()
  else if (state.screen === 'approved') content.innerHTML = approvalMarkup()
  else content.innerHTML = uploadMarkup()
}

function acceptAudio(file) {
  if (!file) return
  if (!/\.(wav|mp3|m4a|webm)$/i.test(file.name) && !file.type.startsWith('audio/')) { showToast('Choose a WAV, MP3, M4A or WEBM audio file.'); return }
  state.audio = { name: file.name, sizeLabel: formatBytes(file.size), file }
  render()
}

function acceptPdf(file) {
  if (!file) return
  if (!(file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf'))) { showToast('Choose a PDF laboratory report.'); return }
  state.pdf = { name: file.name, sizeLabel: formatBytes(file.size), file }
  render()
}

async function startRecording() {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { showToast('Microphone recording is unavailable in this browser.'); return }
  try {
    state.stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    const chunks = []
    state.recorder = new MediaRecorder(state.stream)
    state.recorder.ondataavailable = event => { if (event.data?.size) chunks.push(event.data) }
    state.recorder.onstop = () => {
      const blob = new Blob(chunks, { type: state.recorder?.mimeType || 'audio/webm' })
      const name = `consultation-recording.${blob.type.includes('mp4') ? 'm4a' : 'webm'}`
      state.audio = { name, sizeLabel: formatBytes(blob.size), file: new File([blob], name, { type: blob.type }), recorded: true }
      state.recorder = null
      if (state.stream) state.stream.getTracks().forEach(track => track.stop())
      state.stream = null
      clearInterval(state.recordTimer)
      state.recordTimer = null
      render()
      showToast('Recording ready for reference.')
    }
    state.recordStartedAt = Date.now()
    state.recordedSeconds = 0
    state.recorder.start(500)
    state.recordTimer = setInterval(() => { state.recordedSeconds = Math.floor((Date.now() - state.recordStartedAt) / 1000); render() }, 1000)
    render()
  } catch (error) {
    state.recorder = null
    state.stream = null
    showToast(error?.name === 'NotAllowedError' ? 'Microphone permission was not granted.' : 'Could not start microphone recording.')
  }
}

function copyNote() {
  const text = noteText()
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => showToast('Consultation note copied.')).catch(() => fallbackCopy(text))
  else fallbackCopy(text)
}

function fallbackCopy(text) {
  const input = document.createElement('textarea')
  input.value = text
  input.style.position = 'fixed'
  input.style.opacity = '0'
  document.body.append(input)
  input.select()
  try { document.execCommand('copy'); showToast('Consultation note copied.') } catch { showToast('Copy is unavailable in this browser.') }
  input.remove()
}

function downloadNote() {
  const blob = new Blob([noteText()], { type: 'text/plain;charset=utf-8' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `medscribe-${state.sessionId.toLowerCase()}.txt`
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

function printNote() {
  if (state.screen === 'approved') state.screen = 'review'
  render()
  setTimeout(() => window.print(), 150)
}

function newConsultation() {
  stopProcessing()
  if (state.recorder) stopRecorder()
  state.screen = 'upload'
  state.tab = 'upload'
  state.audio = null
  state.pdf = null
  state.context = emptyContext()
  state.labs = []
  state.labsEditing = false
  state.labsSaved = true
  state.acknowledged = false
  state.note = ''
  state.reviewedAt = null
  state.sessionId = ''
  render()
}

$('#login-form').addEventListener('submit', event => {
  event.preventDefault()
  signIn($('#username').value, $('#password').value)
})

document.addEventListener('click', event => {
  const profile = event.target.closest('[data-profile]')
  if (profile) { $('#username').value = profile.dataset.profile; $('#password').value = ACCESS_PASSWORD; $('#login-error').hidden = true; $('#password').focus(); return }
  const button = event.target.closest('[data-action]')
  if (!button) return
  const action = button.dataset.action
  if (action === 'logout') logout()
  else if (action === 'tab-upload') { state.tab = 'upload'; render() }
  else if (action === 'tab-record') { state.tab = 'record'; render() }
  else if (action === 'browse-audio') $('#audio-file').click()
  else if (action === 'browse-pdf') $('#pdf-file').click()
  else if (action === 'remove-audio') { state.audio = null; render() }
  else if (action === 'remove-pdf') { state.pdf = null; render() }
  else if (action === 'start-recording') startRecording()
  else if (action === 'stop-recording') stopRecorder()
  else if (action === 'choose-complaint') { state.context.chief_complaint = button.dataset.value; state.context.other_concern = ''; render() }
  else if (action === 'cancel-processing') { stopProcessing(); state.screen = 'upload'; render() }
  else if (action === 'skip-processing') { stopProcessing(); state.screen = 'review'; render() }
  else if (action === 'new-consultation') newConsultation()
  else if (action === 'edit-context') { state.screen = 'upload'; render(); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  else if (action === 'toggle-labs') { state.labsEditing = !state.labsEditing; if (state.labsEditing && state.labs.length === 0) state.labs.push({ name: '', value: '', unit: '', source: 'Entered by physician' }); render() }
  else if (action === 'add-lab') { state.labs.push({ name: '', value: '', unit: '', source: 'Entered by physician' }); render() }
  else if (action === 'remove-lab') { state.labs.splice(Number(button.dataset.index), 1); state.labsSaved = state.labs.length === 0; render() }
  else if (action === 'save-labs') { if (state.labs.some(lab => !lab.name.trim() || !lab.value.trim())) { showToast('Enter a test name and result before saving.'); return } state.labsEditing = false; state.labsSaved = true; render(); showToast('Laboratory results saved.') }
  else if (action === 'approve') { if (!state.acknowledged || !state.labsSaved) return; state.reviewedAt = new Date().toLocaleString(); state.screen = 'approved'; render() }
  else if (action === 'review-approved') { state.screen = 'review'; render() }
  else if (action === 'copy-note') copyNote()
  else if (action === 'download-note') downloadNote()
  else if (action === 'print-note') printNote()
})

document.addEventListener('change', event => {
  if (event.target.id === 'audio-file') acceptAudio(event.target.files?.[0])
  else if (event.target.id === 'pdf-file') acceptPdf(event.target.files?.[0])
  else if (event.target.name === 'chief-complaint') { state.context.chief_complaint = event.target.value; state.context.other_concern = ''; render() }
  else if (event.target.id === 'review-ack') { state.acknowledged = event.target.checked; const approve = $('[data-action="approve"]'); if (approve) approve.disabled = !state.acknowledged || !state.labsSaved }
  else if (event.target.dataset.context === 'other_concern') { state.context.other_concern = event.target.value }
})

document.addEventListener('input', event => {
  const key = event.target.dataset.context
  if (key) state.context[key] = event.target.value
  else if (event.target.id === 'physician-note') state.note = event.target.value
  else if (event.target.dataset.labIndex !== undefined) { const row = state.labs[Number(event.target.dataset.labIndex)]; row[event.target.dataset.labKey] = event.target.value; state.labsSaved = false; const approve = $('[data-action="approve"]'); if (approve) approve.disabled = true }
})

document.addEventListener('submit', event => {
  if (event.target.id === 'consultation-form') { event.preventDefault(); beginProcessing() }
})
document.addEventListener('dragover', event => { if (event.target.closest('#dropzone')) { event.preventDefault(); $('#dropzone')?.classList.add('dragover') } })
document.addEventListener('dragleave', event => { if (event.target.closest('#dropzone')) $('#dropzone')?.classList.remove('dragover') })
document.addEventListener('drop', event => { if (event.target.closest('#dropzone')) { event.preventDefault(); $('#dropzone')?.classList.remove('dragover'); acceptAudio(event.dataTransfer?.files?.[0]) } })

$('#toggle-password').addEventListener('click', event => {
  const password = $('#password')
  const show = password.type === 'password'
  password.type = show ? 'text' : 'password'
  event.currentTarget.textContent = show ? 'Hide' : 'Show'
  event.currentTarget.setAttribute('aria-label', show ? 'Hide password' : 'Show password')
})

const storedPhysician = sessionStorage.getItem('medscribe-physician')
if (storedPhysician && PHYSICIANS[storedPhysician]) {
  state.physician = PHYSICIANS[storedPhysician]
  $('#login-view').hidden = true
  $('#app-view').hidden = false
  render()
}
