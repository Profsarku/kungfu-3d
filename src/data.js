/**
 * Day 1 of a 10-day floor. Teach, then do.
 * Miss a detail, skip a process, or fail the attention check
 * and that step is locked until they relearn it.
 */

export const hospital = {
  name: "Riverside Medical Center",
  unit: "Emergency Department",
  desk: "Registration 1",
};

export const campaign = {
  title: "Two-week floor",
  daysTotal: 10,
  strikesToFail: 3,
  points: {
    stepClear: 100,
    quizClean: 50,
    missDetail: -100,
    missProcess: -150,
    missAttention: -75,
  },
  days: [
    { day: 1, mission: "Walk-in · Maria Soto", locked: false },
    { day: 2, mission: "Second walk-in · faster desk", locked: true },
    { day: 3, mission: "Wrong chart catch", locked: true },
    { day: 4, mission: "Two arrivals at once", locked: true },
    { day: 5, mission: "Allergy mismatch", locked: true },
    { day: 6, mission: "Night desk", locked: true },
    { day: 7, mission: "Handoff audit", locked: true },
    { day: 8, mission: "Pediatric walk-in", locked: true },
    { day: 9, mission: "Full lobby", locked: true },
    { day: 10, mission: "Sign-off shift", locked: true },
  ],
};

export const playerNurse = {
  id: "chen",
  name: "Chen, S.",
  credentials: "RN",
  role: "Registration",
  badge: "S. Chen, RN",
};

export const staff = {
  nurse: {
    id: "reyes",
    name: "Reyes, J.",
    credentials: "RN",
    role: "Triage",
    badge: "J. Reyes, RN — Triage",
    speak: "I'll take her vitals at the chair.",
  },
  float: {
    id: "patel",
    name: "Patel, R.",
    credentials: "RN",
    role: "Floor",
    badge: "R. Patel, RN — Floor",
    speak: "I'm floor, not triage. Reyes takes walk-in vitals.",
  },
  doctor: {
    id: "okonkwo",
    name: "Okonkwo, A.",
    credentials: "MD",
    role: "ED Physician",
    badge: "A. Okonkwo, MD",
    speak: "I have her chart — registration, allergies, meds, and the vitals Reyes just took.",
  },
};

export const patient = {
  mrn: "00482119",
  legalName: "Soto, Maria Elena",
  given: "Maria Elena",
  family: "Soto",
  aliases: ["maria soto", "maria elena soto", "soto, maria", "soto, maria elena"],
  dob: "03/12/1972",
  dobAliases: ["03/12/1972", "3/12/1972", "1972-03-12", "03-12-1972"],
  sex: "F",
  age: 54,
  phone: "555-0194",
  address: "1842 Cedar Lane, Apt 3",
  city: "Dayton, OH 45402",
  arrival: "Walk-in",
  chiefComplaint:
    "Fever since Thursday, productive cough, short of breath walking in from the parking lot.",
  complaintMustInclude: ["fever", "cough"],
  allergies: [{ substance: "Penicillin", reaction: "Rash" }],
  allergyAliases: ["penicillin", "pcn"],
  medications: [
    { name: "Lisinopril", dose: "10 mg daily" },
    { name: "Metformin", dose: "500 mg BID" },
  ],
  medMustInclude: ["lisinopril", "metformin"],
  emergency: {
    name: "Luis Soto",
    relationship: "Husband",
    phone: "555-0148",
    nameAliases: ["luis soto", "luis"],
    phoneAliases: ["555-0148", "5550148", "555 0148"],
  },
  insurance: {
    payer: "Blue Cross Blue Shield",
    memberId: "XQ1842219",
  },
  lines: {
    greet:
      "I need to sit down. I got short of breath just walking in from the car.",
    name: "Maria Elena Soto. Date of birth March 12, 1972.",
    complaint:
      "Fever since Thursday. This cough — and I get short of breath walking in from the parking lot.",
    allergies: "Penicillin. I get a rash.",
    meds: "Lisinopril ten milligrams every day, and metformin five hundred twice a day.",
    emergency: "My husband, Luis Soto. Same last name. 555-0148.",
    insurance: "Blue Cross. The member ID is XQ1842219.",
    seated: "Okay. I'll wait here.",
  },
  vitals: {
    takenBy: "Reyes, J. RN",
    location: "Waiting chair 2",
    tempF: 101.5,
    tempC: 38.6,
    hr: 104,
    rr: 22,
    sbp: 148,
    dbp: 88,
    spo2: 93,
    spo2Note: "room air",
    pain: 2,
    painNote: "chest wall, coughing",
  },
};

export const steps = [
  {
    id: "identify",
    label: "Identify — name and date of birth",
    interact: "computer",
    teach: "At the window, ask legal name and date of birth. Type exactly what she says — not what you assume.",
    facts: ["Maria Elena Soto", "Date of birth March 12, 1972 (03/12/1972)"],
    do: "Use the computer. Ask, then type her name and DOB.",
    quiz: {
      q: "What is her date of birth?",
      options: ["03/12/1972", "12/03/1972", "03/21/1972"],
      answer: 0,
    },
  },
  {
    id: "complaint",
    label: "Chief complaint in her words",
    interact: "computer",
    teach: "The complaint is why she came, in her words. Not a diagnosis. Not 'flu'.",
    facts: ["Fever since Thursday", "Productive cough", "Short of breath walking in from the parking lot"],
    do: "Ask why she is here. Type her words, including fever and cough.",
    quiz: {
      q: "Which chief complaint is legal to enter?",
      options: [
        "Fever since Thursday, cough, short of breath from the parking lot",
        "Pneumonia",
        "Rule out COVID",
      ],
      answer: 0,
    },
  },
  {
    id: "allergies-meds",
    label: "Allergies and home medications",
    interact: "computer",
    teach: "Allergies first, then home meds. Miss penicillin and the next nurse can harm her.",
    facts: ["Penicillin → rash", "Lisinopril 10 mg daily", "Metformin 500 mg BID"],
    do: "Ask allergies, then meds. Both have to be on the record.",
    quiz: {
      q: "What is her drug allergy?",
      options: ["None", "Penicillin — rash", "Sulfa — hives"],
      answer: 1,
    },
  },
  {
    id: "emergency",
    label: "Emergency contact",
    interact: "computer",
    teach: "Name, relationship, phone. This is who we call if she gets worse in the chair.",
    facts: ["Luis Soto", "Husband", "555-0148"],
    do: "Ask who we call. Type Luis Soto and 555-0148.",
    quiz: {
      q: "What is the emergency phone?",
      options: ["555-0194 (hers)", "555-0148 (Luis)", "555-0418"],
      answer: 1,
    },
  },
  {
    id: "seat",
    label: "Seat her in waiting",
    interact: "chair",
    teach: "She does not wait on her feet at the window. Walk to an empty chair and place her there.",
    facts: ["Any empty waiting-room chair", "She sits. Then vitals can happen."],
    do: "Walk to a waiting chair. Press E to seat her.",
    quiz: {
      q: "Where does she wait?",
      options: ["Standing at the window", "A waiting-room chair", "Straight to the doctor"],
      answer: 1,
    },
  },
  {
    id: "nurse",
    label: "Assign Reyes for vitals",
    interact: "nurse",
    teach: "Reyes, RN is triage. Patel is floor — she does not take this walk-in's vitals.",
    facts: ["Reyes, RN — Triage", "Temp, HR, RR, BP, SpO2, pain at the chair"],
    do: "Walk to Reyes at triage. Press E. Do not send Patel.",
    quiz: {
      q: "Who takes walk-in vitals?",
      options: ["Patel, RN — Floor", "Reyes, RN — Triage", "Okonkwo, MD"],
      answer: 1,
    },
  },
  {
    id: "doctor",
    label: "Give Okonkwo the chart",
    interact: "doctor",
    teach: "The physician sees everything you entered plus Reyes's vitals. Not before vitals. Not a verbal hallway recap.",
    facts: ["Okonkwo, MD", "Chart = registration + vitals"],
    do: "Walk to Okonkwo. Press E. He opens the chart.",
    quiz: {
      q: "When can the doctor see her?",
      options: [
        "As soon as she walks in",
        "After registration, a chair, and Reyes's vitals",
        "After you tell him the story",
      ],
      answer: 1,
    },
  },
];

export const checklist = steps;

export function stepById(id) {
  return steps.find((s) => s.id === id);
}

export function stepIndex(id) {
  return steps.findIndex((s) => s.id === id);
}

export function norm(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[.,]/g, "")
    .replace(/\s+/g, " ");
}

export function hasAll(text, words) {
  const n = norm(text);
  return words.every((w) => n.includes(norm(w)));
}

export function matchesAny(text, list) {
  const n = norm(text);
  return list.some((item) => n === norm(item) || n.includes(norm(item)));
}

export function phoneDigits(text) {
  return String(text ?? "").replace(/\D/g, "");
}
