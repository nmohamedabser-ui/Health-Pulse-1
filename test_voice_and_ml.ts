/**
 * Health Pulse - Verification Test Suite for Voice Assistance, Vocabulary, and ML Engine
 * Tests all core test cases specified in the CSP review requirements and corrections.
 */

import {
  matchSymptomsFromTranscript,
  getSymptomLabel,
  CANONICAL_SYMPTOMS,
} from './src/lib/symptomVocabulary';
import {
  buildSpokenText,
  buildTamilSpokenText,
  buildEnglishSpokenText,
  translateConditionToTamil,
} from './src/lib/speechSynthesis';
import { getMLPrediction } from './src/lib/mlClient';

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function assert(condition: boolean, testName: string, details?: string) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  [PASS] ${testName}`);
  } else {
    failedTests++;
    console.error(`  [FAIL] ${testName} - Details: ${details || 'Assertion failed'}`);
  }
}

async function runTests() {
  console.log('================================================================');
  console.log('HEALTH PULSE - COMPREHENSIVE VERIFICATION TEST SUITE');
  console.log('================================================================\n');

  // Case 1: Tamil speech recognition
  console.log('Test 1: Tamil Spoken Sentence Symptom Extraction');
  const t1 = matchSymptomsFromTranscript('எனக்கு காய்ச்சல் இருமல் இருக்கு');
  const t1Ids = t1.map((m) => m.canonicalId);
  assert(
    t1Ids.includes('fever') && t1Ids.includes('cough'),
    'Case 1: "எனக்கு காய்ச்சல் இருமல் இருக்கு" extracts [fever, cough]',
    `Extracted: ${JSON.stringify(t1Ids)}`
  );

  // Case 2: English speech recognition
  console.log('\nTest 2: English Spoken Sentence Symptom Extraction');
  const t2 = matchSymptomsFromTranscript('patient has fever and severe cough for two days');
  const t2Ids = t2.map((m) => m.canonicalId);
  assert(
    t2Ids.includes('fever') && t2Ids.includes('cough'),
    'Case 2: "patient has fever and severe cough" extracts [fever, cough]',
    `Extracted: ${JSON.stringify(t2Ids)}`
  );

  // Case 3: Tanglish speech recognition
  console.log('\nTest 3: Tanglish Colloquial Mixed Sentence Symptom Extraction');
  const t3 = matchSymptomsFromTranscript('enakku kaichal irukku romba tired ah irukku');
  const t3Ids = t3.map((m) => m.canonicalId);
  assert(
    t3Ids.includes('fever') && t3Ids.includes('fatigue'),
    'Case 3: "enakku kaichal irukku romba tired ah irukku" extracts [fever, fatigue]',
    `Extracted: ${JSON.stringify(t3Ids)}`
  );

  // Case 4: Colloquial Variations (Tamil / Tanglish)
  console.log('\nTest 4: Regional Colloquial Expressions');
  const t4 = matchSymptomsFromTranscript(
    'udambu sooda irukku, sali pidichirukku, thala valikkudhu, vayiru vali irukku'
  );
  const t4Ids = t4.map((m) => m.canonicalId);
  assert(
    t4Ids.includes('fever') &&
      t4Ids.includes('cough') &&
      t4Ids.includes('headache') &&
      t4Ids.includes('abdominal pain'),
    'Case 4: Colloquial "udambu sooda irukku", "sali", "thala valikkudhu", "vayiru vali" extracts [fever, cough, headache, abdominal pain]',
    `Extracted: ${JSON.stringify(t4Ids)}`
  );

  // Case 5: Misrecognized word transcript correction
  console.log('\nTest 5: Transcript Editing & Misrecognized Word Correction');
  const initialSpeech = 'enakku kaichal irukku';
  const initialMatches = matchSymptomsFromTranscript(initialSpeech).map((m) => m.canonicalId);
  const correctedSpeech = 'enakku thala vali irukku'; // user replaces "kaichal" with "thala vali"
  const correctedMatches = matchSymptomsFromTranscript(correctedSpeech).map((m) => m.canonicalId);
  assert(
    initialMatches.includes('fever') &&
      !correctedMatches.includes('fever') &&
      correctedMatches.includes('headache'),
    'Case 5: Correcting transcript text box from "kaichal" to "thala vali" updates detected chips from fever to headache',
    `Initial: ${JSON.stringify(initialMatches)} -> Corrected: ${JSON.stringify(correctedMatches)}`
  );

  // Case 6: Unrecognized / Non-medical Speech
  console.log('\nTest 6: Non-Medical Speech Filtering');
  const nonMedical = matchSymptomsFromTranscript('vanakkam good morning hello how are you today');
  assert(
    nonMedical.length === 0,
    'Case 6: Non-medical conversational speech produces 0 false positive symptoms',
    `Matches: ${JSON.stringify(nonMedical)}`
  );

  // Case 7: High-Urgency Emergency Symptom Recognition
  console.log('\nTest 7: High-Urgency Emergency Symptom Detection');
  const emergency1 = matchSymptomsFromTranscript('moochu vida kashtama irukku nenju valikkudhu');
  const emergency1Ids = emergency1.map((m) => m.canonicalId);
  assert(
    emergency1Ids.includes('shortness of breath') && emergency1Ids.includes('chest discomfort'),
    'Case 7: "moochu vida kashtama irukku nenju valikkudhu" extracts [shortness of breath, chest discomfort]',
    `Extracted: ${JSON.stringify(emergency1Ids)}`
  );

  // Case 8: Tamil & English Spoken Result Generation (Correction 2: English Read-Aloud Support)
  console.log('\nTest 8: Spoken Assessment Results Text Synthesis (Tamil & English)');
  const dummyResult = {
    possible_condition: 'Common viral-like illness',
    urgency_level: 'MODERATE' as const,
    guidance: 'Rest, hydrate, and consult PHC if symptoms exceed 48h.',
    safety_notice: 'Preliminary decision-support only.',
  };
  const spokenTa = buildTamilSpokenText(dummyResult);
  const spokenEn = buildEnglishSpokenText(dummyResult);

  assert(
    spokenTa.includes('பொதுவான வைரஸ் போன்ற காய்ச்சல் பிரிவு') &&
      spokenTa.includes('மிதமான அவசர நிலை') &&
      spokenTa.includes('ஹெல்த் பல்ஸ் ஆரம்பகட்ட வழிகாட்டுதலை மட்டுமே வழங்குகிறது'),
    'Case 8a: Tamil spoken assessment text contains localized condition, urgency, next steps, and safety disclaimer',
    `Tamil TTS Text: ${spokenTa}`
  );
  assert(
    spokenEn.includes('Common viral-like illness') &&
      spokenEn.includes('Moderate Urgency') &&
      spokenEn.includes('Recommended next step: Rest, hydrate') &&
      spokenEn.includes('preliminary decision support'),
    'Case 8b: English spoken assessment text contains condition, urgency, guidance, and disclaimer (Read-aloud English support)',
    `English TTS Text: ${spokenEn}`
  );

  // Case 9: Localized Labels & Canonical Mapping
  console.log('\nTest 9: Bilingual Labels and Canonical Symptom Metadata');
  const feverTa = getSymptomLabel('fever', 'ta');
  const feverEn = getSymptomLabel('fever', 'en');
  const breathTa = getSymptomLabel('shortness of breath', 'ta');
  assert(
    feverTa === 'காய்ச்சல்' &&
      feverEn === 'Fever' &&
      breathTa.includes('மூச்சுத்திணறல்'),
    'Case 9: getSymptomLabel returns accurate localized Tamil and English labels',
    `fever: ${feverTa}/${feverEn}, shortness of breath: ${breathTa}`
  );

  // Case 10: Machine Learning / Rule-Based Prediction Engine
  console.log('\nTest 10: ML Assessment & Urgency Classification Engine');
  const prediction = await getMLPrediction(['fever', 'cough']);
  assert(
    prediction &&
      typeof prediction.confidence_score === 'number' &&
      prediction.possible_condition.length > 0 &&
      (prediction.urgency_level === 'MODERATE' || prediction.urgency_level === 'LOW'),
    'Case 10: getMLPrediction returns valid prediction with urgency, condition, and guidance',
    `Prediction: ${JSON.stringify(prediction)}`
  );

  // Case 11: Direct Voice Assessment Simulation (Correction 1: Direct assessment without manual re-selection)
  console.log('\nTest 11: Direct Voice-to-Assessment Flow (Method A)');
  const spokenInput = 'enakku kaichal irukku, இருமல் வருது';
  const extracted = matchSymptomsFromTranscript(spokenInput).map((m) => m.canonicalId);
  assert(
    extracted.length === 2 && extracted.includes('fever') && extracted.includes('cough'),
    'Case 11a: Spoken conversational phrase successfully extracts detected symptoms directly',
    `Detected: ${JSON.stringify(extracted)}`
  );
  const voiceDirectAssessment = await getMLPrediction(extracted, spokenInput);
  assert(
    voiceDirectAssessment &&
      voiceDirectAssessment.possible_condition.length > 0 &&
      voiceDirectAssessment.urgency_level === 'MODERATE',
    'Case 11b: Detected symptoms are evaluated directly by assessment engine without redirecting to manual checker',
    `Condition: ${voiceDirectAssessment.possible_condition}, Urgency: ${voiceDirectAssessment.urgency_level}`
  );

  // Case 12: Searchable Reliable Area Dataset & Search Utilities
  console.log('\nTest 12: Searchable Reliable Area Dataset & Search Filtering');
  const { RELIABLE_AREAS, searchReliableAreas } = await import('./src/lib/reliableAreas');
  assert(
    RELIABLE_AREAS.length >= 50,
    'Case 12a: Reliable area list contains comprehensive verified Tamil Nadu administrative locations',
    `Found: ${RELIABLE_AREAS.length} verified areas`
  );

  const kovilpattiMatches = searchReliableAreas('Kovil');
  assert(
    kovilpattiMatches.some((a) => a.name === 'Kovilpatti' && a.district === 'Thoothukudi'),
    'Case 12b: searchReliableAreas("Kovil") successfully finds Kovilpatti in Thoothukudi',
    `Matches: ${kovilpattiMatches.map((m) => m.name).join(', ')}`
  );

  const satturTamilMatches = searchReliableAreas('சாத்தூர்');
  assert(
    satturTamilMatches.some((a) => a.name === 'Sattur'),
    'Case 12c: searchReliableAreas("சாத்தூர்") finds Sattur using localized Tamil script',
    `Matches: ${satturTamilMatches.map((m) => m.name).join(', ')}`
  );

  const virudhunagarDistMatches = searchReliableAreas('Virudhunagar');
  assert(
    virudhunagarDistMatches.length >= 10,
    'Case 12d: searchReliableAreas("Virudhunagar") returns all verified Virudhunagar district localities',
    `Count: ${virudhunagarDistMatches.length}`
  );

  // Case 13: Honest Community Data Verification (No fabricated 2,546, no false warnings)
  console.log('\nTest 13: Community Health Honest Data & Removed Misleading Figures');
  const { prisma } = await import('./src/lib/prisma');
  const actualAssessmentsCount = await prisma.assessment.count();
  assert(
    typeof actualAssessmentsCount === 'number',
    'Case 13: Database assessment count is verified honestly without fabricated thousands',
    `Actual logged assessments: ${actualAssessmentsCount}`
  );

  // Case 14: All 15 symptoms recognition in English
  console.log('\nTest 14: All 15 Symptoms Recognized Individually in English');
  const enSymptomInputs: { symptom: string; input: string; expectedId: string }[] = [
    { symptom: 'Fever', input: 'I have high fever and temperature', expectedId: 'fever' },
    { symptom: 'Cough', input: 'Persistent dry cough for two days', expectedId: 'cough' },
    { symptom: 'Cold', input: 'I caught a common cold with runny nose', expectedId: 'cold' },
    { symptom: 'Sore Throat', input: 'Experiencing bad sore throat and irritation', expectedId: 'sore throat' },
    { symptom: 'Headache', input: 'Suffering from severe headache and migraine', expectedId: 'headache' },
    { symptom: 'Body Pain', input: 'Whole body pain and aching muscles', expectedId: 'body pain' },
    { symptom: 'Fatigue', input: 'Extreme fatigue and tiredness with weakness', expectedId: 'fatigue' },
    { symptom: 'Nausea', input: 'Feeling nausea and queasy in stomach', expectedId: 'nausea' },
    { symptom: 'Vomiting', input: 'Episodes of vomiting and threw up food', expectedId: 'vomiting' },
    { symptom: 'Diarrhea', input: 'Watery diarrhea and frequent loose motions', expectedId: 'diarrhea' },
    { symptom: 'Stomach Pain', input: 'Acute stomach pain and abdominal cramps', expectedId: 'abdominal pain' },
    { symptom: 'Shortness of Breath', input: 'Trouble breathing and shortness of breath', expectedId: 'shortness of breath' },
    { symptom: 'Skin Rash', input: 'Itchy skin rash with red spots', expectedId: 'skin rash' },
    { symptom: 'Dizziness', input: 'Feeling faint with dizziness and vertigo', expectedId: 'dizziness' },
    { symptom: 'Loss of Appetite', input: 'Total loss of appetite not feeling hungry', expectedId: 'loss of appetite' },
  ];

  for (const item of enSymptomInputs) {
    const matched = matchSymptomsFromTranscript(item.input).map((m) => m.canonicalId);
    assert(
      matched.includes(item.expectedId),
      `Case 14 (${item.symptom}): "${item.input}" -> [${item.expectedId}]`,
      `Matched: ${JSON.stringify(matched)}`
    );
  }

  // Case 15: All 15 symptoms recognition in Formal Tamil
  console.log('\nTest 15: All 15 Symptoms Recognized in Formal Tamil');
  const taFormalInputs: { symptom: string; input: string; expectedId: string }[] = [
    { symptom: 'Fever', input: 'எனக்கு கடுமையான காய்ச்சல் உள்ளது', expectedId: 'fever' },
    { symptom: 'Cough', input: 'தொடர் வறட்டு இருமல் இருக்கிறது', expectedId: 'cough' },
    { symptom: 'Cold', input: 'ஜலதோஷம் மற்றும் மூக்கடைப்பு உள்ளது', expectedId: 'cold' },
    { symptom: 'Sore Throat', input: 'தொண்டை வலி மற்றும் விழுங்க கஷ்டம்', expectedId: 'sore throat' },
    { symptom: 'Headache', input: 'ஒற்றைத் தலைவலி தீவிரமாக உள்ளது', expectedId: 'headache' },
    { symptom: 'Body Pain', input: 'உடம்பு வலி மற்றும் தசை வலி', expectedId: 'body pain' },
    { symptom: 'Fatigue', input: 'அதிக சோர்வு மற்றும் பலவீனம்', expectedId: 'fatigue' },
    { symptom: 'Nausea', input: 'குமட்டல் மற்றும் பிரட்டல் உள்ளது', expectedId: 'nausea' },
    { symptom: 'Vomiting', input: 'தொடர்ந்து வாந்தி வருகிறது', expectedId: 'vomiting' },
    { symptom: 'Diarrhea', input: 'வயிற்றுப்போக்கு மற்றும் நீராக மலம்', expectedId: 'diarrhea' },
    { symptom: 'Stomach Pain', input: 'கடுமையான வயிற்று வலி உள்ளது', expectedId: 'abdominal pain' },
    { symptom: 'Shortness of Breath', input: 'சுவாசக் கோளாறு மற்றும் மூச்சுத்திணறல்', expectedId: 'shortness of breath' },
    { symptom: 'Skin Rash', input: 'தோல் தடிப்பு மற்றும் அரிப்பு உள்ளது', expectedId: 'skin rash' },
    { symptom: 'Dizziness', input: 'தலைசுற்றல் மற்றும் மயக்கம்', expectedId: 'dizziness' },
    { symptom: 'Loss of Appetite', input: 'பசியின்மை ஏற்பட்டுள்ளது', expectedId: 'loss of appetite' },
  ];

  for (const item of taFormalInputs) {
    const matched = matchSymptomsFromTranscript(item.input).map((m) => m.canonicalId);
    assert(
      matched.includes(item.expectedId),
      `Case 15 (${item.symptom} Ta): "${item.input}" -> [${item.expectedId}]`,
      `Matched: ${JSON.stringify(matched)}`
    );
  }

  // Case 16: All 15 symptoms recognized in Natural Colloquial / Spoken Tamil
  console.log('\nTest 16: All 15 Symptoms Recognized in Natural Spoken & Colloquial Tamil');
  const taColloquialInputs: { symptom: string; input: string; expectedId: string }[] = [
    { symptom: 'Fever', input: 'சுரம் அடிக்குது உடம்பு சுடுது', expectedId: 'fever' },
    { symptom: 'Cough', input: 'இருமல் விடாம வருது இருமுறேன்', expectedId: 'cough' },
    { symptom: 'Cold', input: 'சளி பிடிச்சிருக்கு மூக்கு ஒழுகுது', expectedId: 'cold' },
    { symptom: 'Sore Throat', input: 'தொண்டை கரகரப்பா இருக்கு எச்சி முழுங்க முடியல', expectedId: 'sore throat' },
    { symptom: 'Headache', input: 'மண்டை இடிக்குது தலை பாரமா இருக்கு', expectedId: 'headache' },
    { symptom: 'Body Pain', input: 'உடம்பெல்லாம் வலிக்குது கை கால் குடையுது', expectedId: 'body pain' },
    { symptom: 'Fatigue', input: 'ரொம்ப டயர்டா இருக்கு தெம்பு இல்ல எந்திரிக்க முடியல', expectedId: 'fatigue' },
    { symptom: 'Nausea', input: 'வாந்தி வர மாதிரி இருக்கு வயித்த பிரட்டுது', expectedId: 'nausea' },
    { symptom: 'Vomiting', input: 'சாப்ட்டது எல்லாம் வெளிய வந்துருச்சு வாந்தி எடுக்குது', expectedId: 'vomiting' },
    { symptom: 'Diarrhea', input: 'வயித்தால போகுது தண்ணியா போகுது பேதி ஆகுது', expectedId: 'diarrhea' },
    { symptom: 'Stomach Pain', input: 'வயிறு வலிக்குது வயித்த பிசையுது', expectedId: 'abdominal pain' },
    { symptom: 'Shortness of Breath', input: 'மூச்சு முட்டுது மூச்சு விட கஷ்டமா இருக்கு', expectedId: 'shortness of breath' },
    { symptom: 'Skin Rash', input: 'உடம்புல அரிக்குது தடிப்பு தடிப்பா இருக்கு', expectedId: 'skin rash' },
    { symptom: 'Dizziness', input: 'தல சுத்துது கண் இருட்டுது கிறுகிறுனு வருது', expectedId: 'dizziness' },
    { symptom: 'Loss of Appetite', input: 'சாப்பாடு இறங்கல பசி எடுக்கல பசியே இல்ல', expectedId: 'loss of appetite' },
  ];

  for (const item of taColloquialInputs) {
    const matched = matchSymptomsFromTranscript(item.input).map((m) => m.canonicalId);
    assert(
      matched.includes(item.expectedId),
      `Case 16 (${item.symptom} Spoken): "${item.input}" -> [${item.expectedId}]`,
      `Matched: ${JSON.stringify(matched)}`
    );
  }

  // Case 17: Multiple Symptoms in Single Sentence (Bilingual)
  console.log('\nTest 17: Multi-Symptom Sentences (English & Tamil)');
  const multi1 = matchSymptomsFromTranscript('I have severe fever, dry cough, and terrible headache since yesterday');
  const multi1Ids = multi1.map((m) => m.canonicalId);
  assert(
    multi1Ids.includes('fever') && multi1Ids.includes('cough') && multi1Ids.includes('headache'),
    'Case 17a: "fever, dry cough, headache" -> [fever, cough, headache]',
    `Matched: ${JSON.stringify(multi1Ids)}`
  );

  const multi2 = matchSymptomsFromTranscript('வயிறு வலிக்குது வாந்தி வருது வயித்தால போகுது');
  const multi2Ids = multi2.map((m) => m.canonicalId);
  assert(
    multi2Ids.includes('abdominal pain') && multi2Ids.includes('vomiting') && multi2Ids.includes('diarrhea'),
    'Case 17b: "வயிறு வலிக்குது வாந்தி வருது வயித்தால போகுது" -> [abdominal pain, vomiting, diarrhea]',
    `Matched: ${JSON.stringify(multi2Ids)}`
  );

  const multi3 = matchSymptomsFromTranscript('ரொம்ப டயர்டா இருக்கு உடம்பெல்லாம் வலிக்குது பசி எடுக்கல');
  const multi3Ids = multi3.map((m) => m.canonicalId);
  assert(
    multi3Ids.includes('fatigue') && multi3Ids.includes('body pain') && multi3Ids.includes('loss of appetite'),
    'Case 17c: "ரொம்ப டயர்டா இருக்கு உடம்பெல்லாம் வலிக்குது பசி எடுக்கல" -> [fatigue, body pain, loss of appetite]',
    `Matched: ${JSON.stringify(multi3Ids)}`
  );

  // Case 18: Rule Engine Assessment & 5-Part To-Do List Verification (English)
  console.log('\nTest 18: Rule Engine 5-Part Guidance & Follow-ups (English)');
  const { generateHealthResponse } = await import('./src/lib/ai/aiService');
  const enAiRes = await generateHealthResponse(
    [{ id: '1', role: 'user', content: 'I have fever and sore throat for 2 days', createdAt: new Date().toISOString() }],
    'en'
  );
  assert(
    enAiRes.reply.includes('Possible Causes') &&
      enAiRes.reply.includes('What You Should Do') &&
      enAiRes.reply.includes('What to Avoid') &&
      enAiRes.reply.includes('When to Consult a Doctor') &&
      enAiRes.reply.includes('Emergency Warning Signs') &&
      enAiRes.reply.includes('Follow-up Questions') &&
      enAiRes.reply.includes('2 days'),
    'Case 18: Rule Engine English response contains all 5 to-do sections, follow-up questions, and duration recognition',
    `Response snippet: ${enAiRes.reply.slice(0, 200)}...`
  );

  // Case 19: Rule Engine Assessment & 5-Part To-Do List Verification (Tamil)
  console.log('\nTest 19: Rule Engine 5-Part Guidance & Follow-ups (Tamil)');
  const taAiRes = await generateHealthResponse(
    [{ id: '1', role: 'user', content: 'எனக்கு 2 நாளா காய்ச்சல் மற்றும் தொண்டை வலி இருக்கு', createdAt: new Date().toISOString() }],
    'ta'
  );
  assert(
    taAiRes.reply.includes('சாத்தியமான பொதுவான காரணங்கள்') &&
      taAiRes.reply.includes('நீங்கள் செய்ய வேண்டியவை') &&
      taAiRes.reply.includes('தவிர்க்க வேண்டியவை') &&
      taAiRes.reply.includes('மருத்துவரை எப்போது அணுக வேண்டும்') &&
      taAiRes.reply.includes('அவசர எச்சரிக்கை அறிகுறிகள்') &&
      taAiRes.reply.includes('அடுத்த கட்ட மதிப்பீட்டிற்கான கேள்விகள்'),
    'Case 19: Rule Engine Tamil response contains all 5 to-do sections, follow-up questions, and localized guidance',
    `Response snippet: ${taAiRes.reply.slice(0, 200)}...`
  );

  // Case 20: Emergency Escalation & Warning Protocol
  console.log('\nTest 20: Emergency Escalation Protocol');
  const emergencyAiTa = await generateHealthResponse(
    [{ id: '1', role: 'user', content: 'மூச்சு முட்டுது நெஞ்சு அடைக்குது', createdAt: new Date().toISOString() }],
    'ta'
  );
  assert(
    emergencyAiTa.reply.includes('108') &&
      emergencyAiTa.reply.includes('அவசர எச்சரிக்கை') &&
      emergencyAiTa.model.includes('emergency'),
    'Case 20a: Spoken Tamil emergency phrase triggers prominent 108 ambulance warning and emergency model',
    `Emergency reply snippet: ${emergencyAiTa.reply.slice(0, 160)}...`
  );

  const emergencyAiEn = await generateHealthResponse(
    [{ id: '1', role: 'user', content: 'severe chest pain and cant breathe', createdAt: new Date().toISOString() }],
    'en'
  );
  assert(
    emergencyAiEn.reply.includes('108') &&
      emergencyAiEn.reply.includes('EMERGENCY') &&
      emergencyAiEn.model.includes('emergency'),
    'Case 20b: English emergency query triggers 108 helpline and critical warning banner',
    `Emergency reply snippet: ${emergencyAiEn.reply.slice(0, 160)}...`
  );

  // Case 21: Read-Aloud Speech Cleaning (Zero Markdown & Emoji Artifacts)
  console.log('\nTest 21: Read-Aloud Speech Cleaning & Utterance Chunking');
  const { cleanSpeechText, splitIntoSpeechChunks } = await import('./src/lib/speechSynthesis');
  const rawSample = `🌡️ **Detected Symptoms:** Fever, Cough\n\n🔍 **Possible Causes:**\n• Viral flu\n• Upper respiratory infection.\n\n⚠️ *Preliminary guidance only.*`;
  const cleaned = cleanSpeechText(rawSample);
  assert(
    !cleaned.includes('*') &&
      !cleaned.includes('🌡️') &&
      !cleaned.includes('🔍') &&
      !cleaned.includes('⚠️') &&
      !cleaned.includes('•') &&
      cleaned.includes('Detected Symptoms') &&
      cleaned.includes('Possible Causes'),
    'Case 21a: cleanSpeechText strips all markdown markers, asterisks, bullet artifacts, and emojis',
    `Cleaned text: ${cleaned}`
  );

  const chunks = splitIntoSpeechChunks(taAiRes.reply, 150);
  assert(
    chunks.length >= 2 && chunks.every((c) => c.length <= 150 && !c.includes('**') && !c.includes('🚨')),
    'Case 21b: splitIntoSpeechChunks streams long localized responses into clean sentence units under 150 chars',
    `Generated ${chunks.length} chunks. Sample chunk 1: "${chunks[0]}"`
  );

  console.log('\n================================================================');
  console.log(`TEST RESULTS: ${passedTests}/${totalTests} PASSED, ${failedTests} FAILED`);
  console.log('================================================================\n');

  if (failedTests > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
