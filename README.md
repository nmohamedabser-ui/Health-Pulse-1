# Health Pulse
### AI-Based Symptom Assessment & Community Health Trend Monitoring
**College Community Service Project (CSP) — Final Review Implementation**

> **Important Academic & Medical Notice:**  
> Health Pulse is an academic prototype developed for a college Community Service Project (CSP). It is designed for preliminary decision support, community triage assistance, and educational demonstration. It does **NOT** provide clinical diagnosis or confirm disease outbreaks. The system strictly adheres to terminology such as *"preliminary assessment"*, *"possible condition"*, *"health trend"*, and *"potential unusual increase requiring field verification"*. In any medical emergency, users are instructed to contact 108 / 104 emergency helplines or visit the nearest Primary Health Centre (PHC) immediately.

---

## 1. Project Overview & Architectural Flow

Health Pulse bridges citizen health triage with primary health centre (PHC) community monitoring while rigorously preserving privacy:

```
[ Citizen / Villager / Health Worker ]
  • Speaks or selects symptoms in Tamil (தமிழ்), Tanglish, or English
  • Real-time NLP extracts symptoms to canonical medical vocabulary
  • Editable transcript box allows fixing any misrecognized words
  • Visual symptom chips confirmed with single-click remove / add
  • ML-driven preliminary decision support (Random Forest + Clinical Rule Engine)
  • "Listen to Result" TTS reads condition, urgency, next steps & disclaimer aloud
  • Selects coarse area (e.g., Kovilpatti) with zero PII
          │
          ▼
[ Anonymous Aggregation Engine ]
  • Zero PII stored in community trends (no name, phone, Aadhaar, or GPS)
  • Aggregates into daily time-series counts per coarse area (`TrendRecord`)
          │
          ▼
[ Primary Health Centre (PHC) Surveillance Dashboard ]
  • Role-based authentication (PHC Staff & Health Workers)
  • Strict Area Isolation (Kovilpatti PHC accesses Kovilpatti surveillance data)
  • 14-day symptom volume trends, leading complaints, category distribution
  • Dynamic statistical anomaly detection (>35% above baseline period)
  • Explainable trend alerts flagged for local field verification
```

---

## 2. Tamil & English Voice Assistance

Health Pulse provides first-class bilingual voice assistance built for rural and semi-urban accessibility:

### Supported Input Modes:
- **Spoken Tamil (`ta-IN`)**: Pure Tamil sentences such as:
  - `"எனக்கு காய்ச்சல் இருமல் இருக்கு"` → Recognized: **Fever**, **Cough**
  - `"சுரமா இருக்கு, உடம்பு சூடா இருக்கு"` → Recognized: **Fever**
  - `"மூச்சுத்திணறல் இருக்கு, நெஞ்சு வலிக்குது"` → Recognized: **Shortness of Breath**, **Chest Discomfort** (Triggers High-Urgency Alert)
- **Spoken Indian English (`en-IN`)**:
  - `"Patient has fever and severe cough for two days"` → Recognized: **Fever**, **Cough**
- **Colloquial Tanglish (Tamil in English alphabet)**:
  - `"enakku kaichal irukku romba tired ah irukku"` → Recognized: **Fever**, **Fatigue**
  - `"udambu sooda irukku, sali pidichirukku, thala valikkudhu, vayiru vali"` → Recognized: **Fever**, **Cough**, **Headache**, **Abdominal Pain**
  - `"moochu vida kashtama irukku"` → Recognized: **Shortness of Breath**

### Voice Assistant Features:
1. **Real-Time Speech Recognition**: Browser Web Speech API (`ta-IN` / `en-IN`) with instant visual feedback.
2. **Editable Speech Transcript**: Spoken words appear in an editable text box. Users can correct any misrecognized word, which immediately updates the detected symptom chips in real time.
3. **Confirmed Symptom Chips**: Highlighted chips with checkmarks and one-click removal (`x`).
4. **Manual Missing Symptom Picker**: Collapsible list of all 15 canonical symptoms to add any symptom not picked up by voice.
5. **Listen to Result (Bilingual TTS)**: Spoken assessment output in Tamil and English with Play, Stop, and Replay controls. If the device lacks a native Tamil TTS voice, the interface displays an informative device notice with full Tamil text rather than speaking English gibberish.

---

## 3. Technology Stack

- **Frontend**: Next.js 14.2 (App Router), React 18, TypeScript, Tailwind CSS, Lucide React, Recharts
- **Backend API**: Next.js Server API Routes with HTTP-only JWT cookies (`jose`), `bcryptjs` password hashing
- **Database & ORM**: SQLite (`prisma/dev.db`) with Prisma ORM (full PostgreSQL/Supabase schema in `database/schema.sql`)
- **Machine Learning Microservice**: Python FastAPI (`ml-service/app.py`), scikit-learn (Random Forest Classifier, 100 estimators), joblib, pandas, numpy
- **Speech Engine**: Web Speech API (`webkitSpeechRecognition` & `SpeechSynthesis`) with localized Tamil/Tanglish dictionary normalization

---

## 4. How to Run the Project

### Prerequisites:
- Node.js 18+ (tested on Node v20)
- Python 3.10+ (virtual environment configured in `ml-service/.venv`)

### Step 1: Start the Python ML Service
In your first terminal:
```bash
# Windows
ml-service\.venv\Scripts\python.exe -m uvicorn app:app --app-dir ml-service --port 8000 --host 127.0.0.1

# Linux / macOS
ml-service/.venv/bin/uvicorn app:app --app-dir ml-service --port 8000 --host 127.0.0.1
```
The ML microservice will start on `http://127.0.0.1:8000`.

### Step 2: Initialize Database (if needed)
```bash
cmd /c npx prisma db push
cmd /c npx tsx prisma/seed.ts
```

### Step 3: Start the Next.js Web Application
In your second terminal:
```bash
# Production mode (recommended)
cmd /c npm run build
cmd /c npm run start -- -p 3000

# Or development mode
cmd /c npm run dev
```
Open **`http://localhost:3000`** in your browser.

---

## 5. Verification Test Suites

Two automated verification suites are included in the repository:

### Test Suite 1: Voice Assistance & Vocabulary Tests
Run:
```bash
cmd /c npx tsx test_voice_and_ml.ts
```
**Tests Covered (11/11 Passed):**
1. Pure Tamil speech extraction (`"எனக்கு காய்ச்சல் இருமல் இருக்கு"`)
2. English speech extraction (`"patient has fever and severe cough"`)
3. Tanglish speech extraction (`"enakku kaichal irukku romba tired ah irukku"`)
4. Colloquial variations (`"udambu sooda irukku"`, `"sali"`, `"thala valikkudhu"`, `"vayiru vali"`)
5. Misrecognized transcript correction (editing text box immediately updates chips)
6. Non-medical conversational speech filtering (0 false positives)
7. Emergency symptom detection (`"moochu vida kashtama irukku nenju valikkudhu"`)
8. Tamil and English spoken assessment text builder with disclaimers
9. Localized bilingual symptom metadata labels
10. ML decision support integration

### Test Suite 2: End-to-End Live API Tests
With the server running on `http://localhost:3000`, run:
```bash
cmd /c npx tsx test_e2e_api.ts
```
**Tests Covered (11/11 Passed):**
1. Seeded areas retrieval (`/api/areas`)
2. Anonymous public community aggregates (`/api/community/public`)
3. Self-registration of new Health Worker account (`/api/auth/register`)
4. Authentication & JWT session cookie issuance (`/api/auth/login`)
5. Session verification (`/api/auth/me`)
6. ML prediction endpoint connection (`/api/ml/predict`)
7. Assessment submission & trend aggregation (`/api/assessments`)
8. Assessment history retrieval (`/api/assessments/history`)
9. PHC Medical Officer login (`kovilpatti_phc`)
10. PHC dashboard surveillance metrics & trends (`/api/phc/dashboard`)
11. Statistical anomaly detection alerts with verification disclaimer (`/api/phc/alerts`)

---

## 6. Live Demonstration Flow for Reviewers

### Demo Scenario 1: Citizen / Villager Voice Assessment
1. Open `http://localhost:3000`.
2. Notice the top prototype banner and bilingual language toggle (EN / தமிழ்).
3. Click **"Check Your Symptoms"** (`/symptom-checker`).
4. Click the prominent **"Voice Input (தமிழ் / English)"** button.
5. In the modal:
   - Select **தமிழ் (Tamil)** or **English (en-IN)**.
   - Speak or paste: `"எனக்கு காய்ச்சல் இருக்கு, இருமல் வருது, ரொம்ப டயர்டா இருக்கு"`.
   - Observe real-time detection of **காய்ச்சல் (fever)**, **இருமல் (cough)**, and **சோர்வு (fatigue)** chips.
   - Click the editable transcript box, add `"thala vali"`, and see the **தலைவலி (headache)** chip appear automatically.
   - Click **"Confirm & Apply Symptoms"**.
6. Select your town/community (e.g., **Kovilpatti**).
7. Click **"Analyze Symptoms"**.
8. View the **Preliminary Health Assessment**:
   - Suggested Condition: *Common viral-like illness*
   - Urgency Level: *MODERATE*
   - Model Confidence: *~85-89%*
   - Click **"Listen to Result"** to hear spoken audio in Tamil/English with Play/Stop/Replay controls.
9. Click **"Share Anonymous Health Trend"** to contribute non-PII data to the community monitor.

### Demo Scenario 2: Emergency Symptom Red-Flag Detection
1. In the Symptom Checker or Voice Assistant, select or speak **"மூச்சுத்திணறல்" / "Shortness of breath"** or **"நெஞ்சு வலி" / "Chest discomfort"**.
2. Notice the high-visibility **Emergency Guidance Alert Banner**:
   - Instructs immediate medical attention.
   - Provides 108 (Ambulance) and 104 (Health Helpline) emergency guidance.
   - Urgency classification immediately escalates to **HIGH / EMERGENCY**.

### Demo Scenario 3: Anonymous Public Community Transparency
1. Navigate to **"Community Health"** (`/community-health`).
2. Review aggregated metrics across monitored communities (Kovilpatti, Rajapalayam, Sivakasi).
3. Verify that zero personal data (PII) is displayed or stored.

### Demo Scenario 4: Primary Health Centre (PHC) Surveillance
1. Navigate to **"PHC / Worker Portal"** (`/login`).
2. Either register a new custom Health Worker account via **"Register Here"** (`/register`), or log in as a PHC Medical Officer:
   - **Username:** `kovilpatti_phc`
   - **Password:** `HealthPulse2026!`
3. View the **PHC Surveillance Dashboard** (`/phc-dashboard`):
   - Active Area Badge: `Kovilpatti` (strictly isolated by JWT session).
   - 14-Day Symptom Volume Trend (interactive line chart).
   - Most Common Symptoms bar chart and Category Distribution donut chart.
   - Historical comparison (Current week vs previous 4-week baseline).
   - **Automated Trend Alert**: Explains that Fever reports are elevated above baseline with a clear disclaimer: *"This automated indicator is not an epidemiological diagnosis or outbreak confirmation. It serves as an early decision-support flag for local PHC field verification."*

---

## 7. Seed Accounts

| Role | Username | Assigned Area | Initial Password |
| :--- | :--- | :--- | :--- |
| PHC Medical Officer | `kovilpatti_phc` | Kovilpatti | `HealthPulse2026!` |
| PHC Medical Officer | `rajapalayam_phc` | Rajapalayam | `HealthPulse2026!` |
| Community Health Worker | `healthworker` | Kovilpatti | `HealthPulse2026!` |
| Public Health Admin | `admin` | Regional | `HealthPulse2026!` |

*(Note: Custom accounts can also be created freely through the registration portal at `/register`.)*
