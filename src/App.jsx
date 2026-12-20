import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  updateDoc,
  onSnapshot,
  collection,
} from 'firebase/firestore';
import {
  Truck,
  BookOpen,
  ClipboardCheck,
  Lock,
  Unlock,
  LogOut,
  Smartphone,
  Users,
  BarChart3,
  Play,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';

const FALLBACK_CATEGORIES = [
  { id: 'vozila', name: '1. Vozila i tehnika' },
  { id: 'prevoz_robe', name: '2. Prevoz robe' },
  { id: 'tahografi', name: '3. Tahografi i radno vreme' },
  { id: 'radni_odnosi', name: '4. Radni odnosi i sigurnost' },
  { id: 'kriminal', name: '5. Kriminal i migracije' },
  { id: 'bezbednost', name: '6. Bezbednost i osiguranje' },
  { id: 'koda95', name: '7. Koda 95 pravila' },
];

const FALLBACK_QUESTIONS_DB = [
  {
    id: 'q_1_1',
    number: 1,
    page: 2,
    category: 'vozila',
    q: 'Kako se menja snaga motora, ako vozač povećava broj obrtaja motora?',
    options: [
      'Snaga motora sa povećanjem broja obrtaja prvo opada, zatim raste.',
      'Snaga motora sa povećanjem broja obrtaja postepeno raste',
      'Snaga motora sa povećanjem broja obrtaja prvo raste, i nakon postizanja određenog broja obrtaja počinje da opada',
    ],
    correct: 2,
    correctVerified: true,
    italicSourceNote: 'Fallback baza (kada ./questions.js nije učitan u preview).',
    graphic: 'torque_curve',
    exp: 'Izvor: PDF "PITANJA ZA KOD95", str. 2.',
  },
  {
    id: 'q_216_2',
    number: 216,
    page: 34,
    category: 'tahografi',
    q: 'Čemu služi odredba 561/2006/EK?',
    options: [
      'Za kontrolu primene ekološke dozvole',
      'Za kontrolu i poboljšanje radnih uslova, odn. sigurnosti vozača u Uniji',
      'Za optimiziranje međusobne veze između drumskog i železničkog saobraćaja',
    ],
    correct: 1,
    correctVerified: true,
    italicSourceNote: 'Fallback baza (kada ./questions.js nije učitan u preview).',
    graphic: null,
    exp: 'Izvor: PDF "PITANJA ZA KOD95", str. 34.',
  },
];

const FALLBACK_ANSWER_FORMAT_NOTE =
  'U preview režimu se koristi ugrađena baza pitanja (u GitHub/Vite projektu koristi src/questions.js sa svih 342 pitanja).';

let CATEGORIES = FALLBACK_CATEGORIES;
let QUESTIONS_DB = FALLBACK_QUESTIONS_DB;
let ANSWER_FORMAT_NOTE = FALLBACK_ANSWER_FORMAT_NOTE;

// Napomena: u Vite/GitHub projektu zadržavaš src/questions.js pored src/App.jsx.
// U single-file preview okruženju (esbuild stdin) izbegavamo statički import ./questions.js.
if (typeof window !== 'undefined' && window.__CPC_QUESTIONS_MODULE__) {
  const mod = window.__CPC_QUESTIONS_MODULE__;
  if (Array.isArray(mod.CATEGORIES)) CATEGORIES = mod.CATEGORIES;
  if (Array.isArray(mod.QUESTIONS_DB)) QUESTIONS_DB = mod.QUESTIONS_DB;
  if (typeof mod.ANSWER_FORMAT_NOTE === 'string') ANSWER_FORMAT_NOTE = mod.ANSWER_FORMAT_NOTE;
}

const firebaseConfig = (() => {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_FIREBASE_API_KEY) {
      return {
        apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
        authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
        projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
        storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
        messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
        appId: import.meta.env.VITE_FIREBASE_APP_ID,
      };
    }
  } catch {}
  try {
    return typeof __firebase_config !== 'undefined' && __firebase_config
      ? JSON.parse(__firebase_config)
      : {};
  } catch {
    return {};
  }
})();

const hasFirebaseConfig = Boolean(firebaseConfig && firebaseConfig.apiKey);
const app = hasFirebaseConfig ? initializeApp(firebaseConfig) : null;
const auth = hasFirebaseConfig ? getAuth(app) : null;
const db = hasFirebaseConfig ? getFirestore(app) : null;

const appId = (() => {
  try {
    const meta = import.meta;
    if (meta && meta.env && meta.env.VITE_APP_ID) return meta.env.VITE_APP_ID;
  } catch {}
  return typeof __app_id !== 'undefined' ? __app_id : 'cpc-koda95-prod';
})();

const ADMIN_EMAILS = ['admin@cpc.ba', 'amer@cpc.ba', 'vlasnik@cpc.ba'];

const EXAM_CONFIG = {
  questionsCount: 40,
  questionPoints: 1,
  caseStudiesCount: 4,
  caseStudyPoints: 10,
  passThresholdPercent: 75,
};

const CASE_STUDIES_POOL = [
  {
    id: 'cs_1',
    title: 'Studija slučaja #1 — Tahograf i radno vreme (561/2006/EK)',
    scenario:
      'Vozač je vozio 4h 30m, napravio pauzu od 45 minuta, zatim vozio još 4h 30m (ukupno 9h). Sledećeg dana želi da vozi 10h, a ima 9h skraćenog dnevnog odmora.',
    options: [
      'Dozvoljeno je: dnevna vožnja može se produžiti na 10h do 2 puta nedeljno, uz važeći dnevni odmor.',
      'Zabranjeno je: dnevna vožnja nikako ne sme preći 9h u toku nedelje.',
      'Dozvoljeno je samo ako se pauza od 45 minuta nadoknadi na kraju dana.',
    ],
    correct: 0,
  },
  {
    id: 'cs_2',
    title: 'Studija slučaja #2 — Raspored i pričvršćivanje tereta',
    scenario:
      'Na utovaru su palete teške robe ostavile prazninu od 40 cm do prednjeg zida i bočnih stranica. Viljuškarista predlaže da se krene bez dodatnih gurtne/blokada jer je put ravan.',
    options: [
      'Krenuti uz smanjenje brzine na autoputu.',
      'Odbiti polazak dok se praznine ne popune/blokiraju i teret pravilno ne osigura (odgovornost i vozača/prevoznika).',
      'Samo upisati napomenu u CMR i nastaviti normalno.',
    ],
    correct: 1,
  },
  {
    id: 'cs_3',
    title: 'Studija slučaja #3 — Kočenje na nizbrdici i ABS/retarder',
    scenario:
      'Spuštate se niz dugu nizbrdicu od 8% sa punim opterećenjem. Pritisak u vazdušnim rezervoarima počinje blago da opada usled učestalog kočenja radnom kočnicom.',
    options: [
      'Nastaviti kočenje isključivo radnom kočnicom u višoj brzini.',
      'Ubaciti u ler radi hlađenja motora.',
      'Prebaciti u niži stepen prenosa i koristiti motornu kočnicu / retarder da se sačuva radna kočnica i pritisak.',
    ],
    correct: 2,
  },
  {
    id: 'cs_4',
    title: 'Studija slučaja #4 — Nezgoda, CMR i bezbednost',
    scenario:
      'Prilikom zaustavljanja na odmorištu u inostranstvu uočavate oštećenu plombu i sumnju na neovlašćeni ulazak, dok na istovaru primalac reklamira oštećenu ambalažu.',
    options: [
      'Odmah obavestiti policiju/nadležne organe kod sumnje na ilegalan ulazak, a oštećenje robe evidentirati u zapisniku/CMR-u.',
      'Ukloniti plombu i nastaviti vožnju do sledeće granice.',
      'Odbiti potpisivanje bilo kakvih dokumenata i otići bez zapisnika.',
    ],
    correct: 0,
  },
];

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function QuestionGraphic({ type }) {
  if (!type) return null;

  if (type === 'torque_curve') {
    return (
      <div className="my-4 p-3 rounded-xl bg-slate-950 border border-slate-800">
        <div className="text-[11px] text-slate-400 mb-2 font-semibold">
          Dijagram obrtnog momenta (Nm) — max na 1200 o/min, na 2000 o/min ≈ 930 Nm
        </div>
        <svg viewBox="0 0 420 180" className="w-full h-auto">
          <line x1="50" y1="20" x2="50" y2="150" stroke="#475569" strokeWidth="1.5" />
          <line x1="50" y1="150" x2="400" y2="150" stroke="#475569" strokeWidth="1.5" />
          {[800, 900, 1000, 1100].map((v, i) => {
            const y = 150 - i * 40;
            return (
              <g key={v}>
                <line x1="50" y1={y} x2="400" y2={y} stroke="#1e293b" strokeDasharray="3 3" />
                <text x="8" y={y + 4} fill="#94a3b8" fontSize="10">{v}</text>
              </g>
            );
          })}
          <path
            d="M50 70 Q135 45 200 56 T395 125"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="3"
          />
          <circle cx="135" cy="52" r="4" fill="#34d399" />
          <text x="115" y="40" fill="#34d399" fontSize="10">MAX 1200</text>
          <circle cx="335" cy="96" r="4" fill="#38bdf8" />
          <text x="305" y="86" fill="#38bdf8" fontSize="10">2000 → ~930</text>
          <text x="180" y="172" fill="#94a3b8" fontSize="11">Broj obrtaja [1/min]</text>
        </svg>
      </div>
    );
  }

  if (type === 'engine_curves') {
    return (
      <div className="my-4 p-3 rounded-xl bg-slate-950 border border-slate-800">
        <div className="text-[11px] text-slate-400 mb-2 font-semibold">
          Karakteristike motora: Snaga (max 2200 o/min), Obrtni momenat (2100 o/min ≈ 800 Nm), Potrošnja
        </div>
        <svg viewBox="0 0 420 170" className="w-full h-auto">
          <rect x="45" y="14" width="355" height="65" fill="#0f172a" stroke="#1e293b" />
          <path d="M55 68 Q190 36 330 20 L395 30" fill="none" stroke="#38bdf8" strokeWidth="2.5" />
          <circle cx="330" cy="20" r="4" fill="#34d399" />
          <text x="52" y="27" fill="#38bdf8" fontSize="10">Snaga (kW) — max 2200/min</text>

          <rect x="45" y="88" width="355" height="58" fill="#0f172a" stroke="#1e293b" />
          <path d="M55 130 Q140 94 230 98 T395 135" fill="none" stroke="#f59e0b" strokeWidth="2.5" />
          <circle cx="315" cy="112" r="4" fill="#f59e0b" />
          <text x="275" y="104" fill="#fbbf24" fontSize="10">2100 → ~800 Nm</text>
        </svg>
      </div>
    );
  }

  if (type === 'tire_pressure') {
    return (
      <div className="my-4 p-3 rounded-xl bg-slate-950 border border-slate-800">
        <div className="text-[11px] text-slate-400 mb-2 font-semibold">
          Porast potrošnje goriva (%) u zavisnosti od pritiska u gumama (% od propisanog)
        </div>
        <svg viewBox="0 0 420 165" className="w-full h-auto">
          <line x1="50" y1="20" x2="50" y2="135" stroke="#475569" strokeWidth="1.5" />
          <line x1="50" y1="110" x2="400" y2="110" stroke="#64748b" strokeDasharray="4 4" />
          <path d="M60 116 L130 118 L200 110 L270 90 L385 32" fill="none" stroke="#f97316" strokeWidth="3" />
          <text x="188" y="152" fill="#94a3b8" fontSize="10">100% (propisano) → 90% → 60%</text>
          <text x="335" y="28" fill="#fb923c" fontSize="10">60% ≈ +6%</text>
        </svg>
      </div>
    );
  }

  if (type === 'grip_circle') {
    return (
      <div className="my-4 p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-4">
        <svg viewBox="0 0 220 120" className="w-48 h-auto">
          <ellipse cx="110" cy="65" rx="90" ry="42" fill="#1e293b" stroke="#64748b" />
          <line x1="110" y1="65" x2="110" y2="15" stroke="#34d399" strokeWidth="2.5" />
          <line x1="110" y1="65" x2="195" y2="65" stroke="#f59e0b" strokeWidth="2.5" />
          <line x1="110" y1="65" x2="25" y2="65" stroke="#f59e0b" strokeWidth="2.5" />
          <text x="116" y="22" fill="#34d399" fontSize="10">Uzdužna</text>
          <text x="155" y="82" fill="#fbbf24" fontSize="10">Bočna</text>
        </svg>
        <div className="text-xs text-slate-300">
          Krug prijanjanja: sile deluju i u pravcu kretanja i bočno.
        </div>
      </div>
    );
  }

  if (type === 'brake_lateral_force') {
    return (
      <div className="my-4 p-3 rounded-xl bg-slate-950 border border-slate-800">
        <div className="text-[11px] text-slate-400 mb-2 font-semibold">
          Kočiona sila vs. bočno vođenje — pri 70% bočnog prianjanja ostaje ~50% kočione sile
        </div>
        <svg viewBox="0 0 380 140" className="w-full h-auto">
          <line x1="50" y1="15" x2="50" y2="115" stroke="#475569" strokeWidth="1.5" />
          <line x1="50" y1="115" x2="350" y2="115" stroke="#475569" strokeWidth="1.5" />
          <path d="M55 22 Q200 32 320 112" fill="none" stroke="#38bdf8" strokeWidth="3" />
          <line x1="220" y1="115" x2="220" y2="85" stroke="#f59e0b" strokeDasharray="3 3" />
          <line x1="50" y1="85" x2="220" y2="85" stroke="#f59e0b" strokeDasharray="3 3" />
          <text x="195" y="130" fill="#fbbf24" fontSize="10">70% bočno</text>
          <text x="8" y="88" fill="#38bdf8" fontSize="10">~50%</text>
        </svg>
      </div>
    );
  }

  if (type.startsWith('schedule_') || type.startsWith('team_driving')) {
    return (
      <div className="my-3 p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-amber-300 font-mono">
        Grafički prikaz tahografskog rasporeda (561/2006/EK) — proveri pauze (45 min) i odmore (9h/11h).
      </div>
    );
  }

  return (
    <div className="my-3 p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-sky-300 font-mono">
      Tahograf / bezbednosni simbol ({type}) — PDF str. referenca.
    </div>
  );
}

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [sessionKickedMsg, setSessionKickedMsg] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [authMode, setAuthMode] = useState('login');
  const [formEmail, setFormEmail] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formIme, setFormIme] = useState('');
  const [formPrezime, setFormPrezime] = useState('');

  // Lokalne potvrde tačnih odgovora (kurziv iz PDF-a)
  const [customCorrectMap, setCustomCorrectMap] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cpc_verified_correct_v1') || '{}');
    } catch {
      return {};
    }
  });

  const localSessionId = useRef(
    (() => {
      try {
        let sid = localStorage.getItem('cpc_device_session_id');
        if (!sid) {
          sid = crypto.randomUUID ? crypto.randomUUID() : `sess-${Date.now()}-${Math.random()}`;
          localStorage.setItem('cpc_device_session_id', sid);
        }
        return sid;
      } catch {
        return `sess-${Date.now()}`;
      }
    })()
  );

  const [activeTab, setActiveTab] = useState('dashboard');
  const [quizActive, setQuizActive] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [quizCaseStudies, setQuizCaseStudies] = useState([]);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [caseAnswers, setCaseAnswers] = useState({});
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizTimeLeft, setQuizTimeLeft] = useState(90 * 60);
  const [quizFinished, setQuizFinished] = useState(false);
  const [lastExamResult, setLastExamResult] = useState(null);

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyUnverified, setOnlyUnverified] = useState(false);
  const [stats, setStats] = useState({ testsTaken: 0, totalCorrect: 0, totalQuestions: 0 });

  const enrichedQuestions = useMemo(() => {
    return QUESTIONS_DB.map((q) => {
      const override = customCorrectMap[q.id];
      if (typeof override === 'number') {
        return {
          ...q,
          correct: override,
          correctVerified: true,
          italicSourceNote: 'Tačan odgovor ručno potvrđen i uključen u bodovanje.',
        };
      }
      return q;
    });
  }, [customCorrectMap]);

  const verifiedCount = useMemo(
    () => enrichedQuestions.filter((q) => q.correctVerified).length,
    [enrichedQuestions]
  );

  const setVerifiedAnswer = (qId, optionIdx) => {
    setCustomCorrectMap((prev) => {
      const next = { ...prev, [qId]: optionIdx };
      try {
        localStorage.setItem('cpc_verified_correct_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  useEffect(() => {
    if (!hasFirebaseConfig || !auth) return;
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else if (!auth.currentUser) {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error('Auth init error:', err);
      }
    };
    initAuth();
    const unsub = onAuthStateChanged(auth, (u) => setFirebaseUser(u));
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!hasFirebaseConfig || !db || !firebaseUser || firebaseUser.isAnonymous) {
      setUserProfile(null);
      return;
    }
    const userDocRef = doc(db, 'artifacts', appId, 'public', 'data', 'cpc_users', firebaseUser.uid);
    const unsub = onSnapshot(userDocRef, (snap) => {
      if (!snap.exists()) return;
      const data = snap.data();
      if (data.activeSessionId && data.activeSessionId !== localSessionId.current) {
        setSessionKickedMsg('Nalog je prijavljen na drugom uređaju. Dozvoljen je pristup samo sa 1 uređaja.');
        signOut(auth);
        setUserProfile(null);
        return;
      }
      setUserProfile({ id: snap.id, ...data });
      if (data.stats) setStats(data.stats);
    });
    return () => unsub();
  }, [firebaseUser]);

  const isAdmin =
    (userProfile?.email && ADMIN_EMAILS.includes(userProfile.email.toLowerCase())) ||
    userProfile?.role === 'admin';

  useEffect(() => {
    if (!hasFirebaseConfig || !db || !firebaseUser || !isAdmin) return;
    const colRef = collection(db, 'artifacts', appId, 'public', 'data', 'cpc_users');
    const unsub = onSnapshot(colRef, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setAllUsers(list);
    });
    return () => unsub();
  }, [firebaseUser, isAdmin]);

  useEffect(() => {
    if (!quizActive || quizFinished) return;
    const timer = setInterval(() => {
      setQuizTimeLeft((prev) => {
        if (prev <= 1) {
          setQuizFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [quizActive, quizFinished]);

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setSessionKickedMsg('');
    setAuthLoading(true);
    try {
      if (!hasFirebaseConfig || !auth || !db) {
        throw new Error('Firebase konfiguracija nije podešena.');
      }
      const emailClean = formEmail.trim().toLowerCase();
      if (authMode === 'register') {
        if (!formIme.trim() || !formPrezime.trim()) {
          throw new Error('Unesite ime i prezime.');
        }
        const cred = await createUserWithEmailAndPassword(auth, emailClean, formPassword);
        const isAutoAdmin = ADMIN_EMAILS.includes(emailClean);
        await setDoc(
          doc(db, 'artifacts', appId, 'public', 'data', 'cpc_users', cred.user.uid),
          {
            ime: formIme.trim(),
            prezime: formPrezime.trim(),
            email: emailClean,
            status: isAutoAdmin ? 'approved' : 'pending',
            role: isAutoAdmin ? 'admin' : 'user',
            activeSessionId: localSessionId.current,
            createdAt: Date.now(),
            stats: { testsTaken: 0, totalCorrect: 0, totalQuestions: 0 },
          },
          { merge: true }
        );
      } else {
        const cred = await signInWithEmailAndPassword(auth, emailClean, formPassword);
        const isAutoAdmin = ADMIN_EMAILS.includes(emailClean);
        await setDoc(
          doc(db, 'artifacts', appId, 'public', 'data', 'cpc_users', cred.user.uid),
          {
            email: emailClean,
            status: isAutoAdmin ? 'approved' : 'pending',
            role: isAutoAdmin ? 'admin' : 'user',
            activeSessionId: localSessionId.current,
            lastLoginAt: Date.now(),
          },
          { merge: true }
        );
      }
    } catch (err) {
      setAuthError(err.message || 'Greška pri prijavi.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    if (hasFirebaseConfig && auth) await signOut(auth);
    setFirebaseUser(null);
    setUserProfile(null);
    setQuizActive(false);
    setActiveTab('dashboard');
  };

  const adminUpdateUser = async (uid, updates) => {
    if (!hasFirebaseConfig || !db) return;
    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'cpc_users', uid), updates);
  };

  const startQuiz = () => {
    const pool =
      selectedCategory === 'all'
        ? enrichedQuestions
        : enrichedQuestions.filter((q) => q.category === selectedCategory);
    const selectedQuestions = shuffleArray(pool).slice(0, EXAM_CONFIG.questionsCount);
    const selectedCases = shuffleArray(CASE_STUDIES_POOL).slice(0, EXAM_CONFIG.caseStudiesCount);

    setQuizQuestions(selectedQuestions);
    setQuizCaseStudies(selectedCases);
    setQuizAnswers({});
    setCaseAnswers({});
    setQuizIndex(0);
    setQuizTimeLeft(90 * 60);
    setQuizFinished(false);
    setLastExamResult(null);
    setQuizActive(true);
    setActiveTab('quiz');
  };

  const finishQuiz = async () => {
    const questionsCorrect = quizQuestions.reduce(
      (acc, q) => acc + (quizAnswers[q.id] === q.correct ? 1 : 0),
      0
    );
    const casesCorrect = quizCaseStudies.reduce(
      (acc, cs) => acc + (caseAnswers[cs.id] === cs.correct ? 1 : 0),
      0
    );

    const questionPointsEarned = questionsCorrect * EXAM_CONFIG.questionPoints;
    const casePointsEarned = casesCorrect * EXAM_CONFIG.caseStudyPoints;
    const totalPointsEarned = questionPointsEarned + casePointsEarned;

    const maxQuestionPoints = quizQuestions.length * EXAM_CONFIG.questionPoints;
    const maxCasePoints = quizCaseStudies.length * EXAM_CONFIG.caseStudyPoints;
    const maxTotalPoints = maxQuestionPoints + maxCasePoints;

    const percentage = maxTotalPoints > 0 ? Math.round((totalPointsEarned / maxTotalPoints) * 100) : 0;
    const passed = percentage >= EXAM_CONFIG.passThresholdPercent;

    const resultSummary = {
      questionsCorrect,
      questionsTotal: quizQuestions.length,
      questionPointsEarned,
      maxQuestionPoints,
      casesCorrect,
      casesTotal: quizCaseStudies.length,
      casePointsEarned,
      maxCasePoints,
      totalPointsEarned,
      maxTotalPoints,
      percentage,
      passed,
    };

    setLastExamResult(resultSummary);
    setQuizFinished(true);

    const newStats = {
      testsTaken: (stats.testsTaken || 0) + 1,
      totalCorrect: (stats.totalCorrect || 0) + totalPointsEarned,
      totalQuestions: (stats.totalQuestions || 0) + maxTotalPoints,
    };
    setStats(newStats);
    if (hasFirebaseConfig && db && firebaseUser && !firebaseUser.isAnonymous) {
      await setDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'cpc_users', firebaseUser.uid),
        { stats: newStats, lastExamResult: resultSummary },
        { merge: true }
      );
    }
  };

  const filteredKnowledge = useMemo(() => {
    return enrichedQuestions.filter((q) => {
      const matchCat = selectedCategory === 'all' || q.category === selectedCategory;
      const matchVer = !onlyUnverified || !q.correctVerified;
      const matchSearch =
        !searchQuery.trim() ||
        q.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
        String(q.number).includes(searchQuery.trim());
      return matchCat && matchVer && matchSearch;
    });
  }, [enrichedQuestions, selectedCategory, onlyUnverified, searchQuery]);

  const isLoggedIn = firebaseUser && !firebaseUser.isAnonymous && userProfile;
  const isApproved = isLoggedIn && userProfile?.status === 'approved';
  const accuracy =
    stats.totalQuestions > 0 ? Math.round((stats.totalCorrect / stats.totalQuestions) * 100) : 0;

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-4">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-blue-900 via-slate-900 to-indigo-950 p-6 border-b border-slate-800 text-center">
            <div className="w-14 h-14 mx-auto bg-amber-500/15 border border-amber-500/40 rounded-2xl flex items-center justify-center mb-3">
              <Truck className="w-8 h-8 text-amber-400" />
            </div>
            <h1 className="text-xl font-bold text-white">CPC & Koda 95</h1>
            <p className="text-xs text-slate-400 mt-1">Svih 342 pitanja + grafikoni + bodovanje</p>
          </div>
          <div className="p-6">
            {authError && (
              <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/40 text-red-300 text-xs">
                {authError}
              </div>
            )}
            <div className="flex bg-slate-800 p-1 rounded-xl mb-5">
              <button
                type="button"
                onClick={() => setAuthMode('login')}
                className={`flex-1 py-2 text-sm font-medium rounded-lg ${
                  authMode === 'login' ? 'bg-blue-600 text-white' : 'text-slate-400'
                }`}
              >
                Prijava
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('register')}
                className={`flex-1 py-2 text-sm font-medium rounded-lg ${
                  authMode === 'register' ? 'bg-blue-600 text-white' : 'text-slate-400'
                }`}
              >
                Registracija
              </button>
            </div>
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authMode === 'register' && (
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={formIme}
                    onChange={(e) => setFormIme(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white"
                    placeholder="Ime"
                  />
                  <input
                    type="text"
                    required
                    value={formPrezime}
                    onChange={(e) => setFormPrezime(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white"
                    placeholder="Prezime"
                  />
                </div>
              )}
              <input
                type="email"
                required
                value={formEmail}
                onChange={(e) => setFormEmail(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white"
                placeholder="Email adresa"
              />
              <input
                type="password"
                required
                minLength={6}
                value={formPassword}
                onChange={(e) => setFormPassword(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white"
                placeholder="Lozinka"
              />
              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm"
              >
                {authLoading ? 'Sačekajte...' : authMode === 'login' ? 'Prijavi se' : 'Registruj nalog'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  if (!isApproved && !isAdmin) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-4">
        <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Lock className="w-6 h-6 text-amber-400" />
              <div>
                <h2 className="text-lg font-bold text-white">Nalog čeka odobrenje</h2>
                <p className="text-xs text-slate-400">{userProfile?.email}</p>
              </div>
            </div>
            <button onClick={handleLogout} className="px-3 py-2 text-xs bg-slate-800 rounded-lg">
              Odjavi se
            </button>
          </div>
          <p className="text-sm text-slate-300">
            Cena pristupa: <strong className="text-emerald-400">20€</strong>. Nakon odobrenja u Admin panelu pristup se otključava.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <header className="sticky top-0 z-30 bg-slate-900/95 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Truck className="w-6 h-6 text-amber-400" />
            <div>
              <h1 className="text-sm font-bold text-white">CPC & Koda 95</h1>
              <div className="text-[11px] text-emerald-400 flex items-center gap-1">
                <Unlock className="w-3 h-3" /> {verifiedCount} / {enrichedQuestions.length} potvrđeno
              </div>
            </div>
          </div>
          <nav className="flex items-center gap-1.5">
            {[
              { id: 'dashboard', label: 'Početna', icon: BarChart3 },
              { id: 'quiz', label: 'Simulacija', icon: ClipboardCheck },
              { id: 'learn', label: 'Baza (342)', icon: BookOpen },
              ...(isAdmin ? [{ id: 'admin', label: 'Admin', icon: Users }] : []),
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${
                    activeTab === item.id ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden sm:inline">{item.label}</span>
                </button>
              );
            })}
            <button onClick={handleLogout} className="px-3 py-2 rounded-xl text-xs bg-slate-800 text-slate-300">
              <LogOut className="w-4 h-4" />
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-white">Dobrodošli, {userProfile?.ime || 'Admin'}!</h2>
                <p className="text-xs text-amber-300 mt-1 italic">{ANSWER_FORMAT_NOTE}</p>
              </div>
              <button
                onClick={startQuiz}
                className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm flex items-center gap-2"
              >
                <Play className="w-4 h-4" /> Pokreni simulaciju (40 + 4 studije)
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <div className="text-xs text-slate-400">Rešenih testova</div>
                <div className="text-3xl font-extrabold mt-2">{stats.testsTaken}</div>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <div className="text-xs text-slate-400">Tačnost (bodovanje)</div>
                <div className="text-3xl font-extrabold text-emerald-400 mt-2">{accuracy}%</div>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <div className="text-xs text-slate-400">Potvrđeni odgovori (kurziv)</div>
                <div className="text-3xl font-extrabold text-sky-400 mt-2">
                  {verifiedCount} / {enrichedQuestions.length}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'quiz' && quizActive && (
          <div className="max-w-3xl mx-auto space-y-4">
            {quizFinished && lastExamResult ? (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center space-y-5">
                <div
                  className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-bold ${
                    lastExamResult.passed
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40'
                      : 'bg-red-500/15 text-red-300 border border-red-500/40'
                  }`}
                >
                  {lastExamResult.passed ? 'POLOŽENO (≥ 75%)' : 'NIJE POLOŽENO (< 75%)'}
                </div>
                <h2 className="text-2xl font-bold text-white">Zvanično CPC ocenjivanje</h2>
                <div className="text-4xl font-black text-emerald-400">
                  {lastExamResult.totalPointsEarned} / {lastExamResult.maxTotalPoints} poena ({lastExamResult.percentage}%)
                </div>
                <p className="text-xs text-slate-400">
                  Prag za prolaz: 75% ({Math.ceil(lastExamResult.maxTotalPoints * 0.75)} poena)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="text-xs text-slate-400">Test pitanja (1 poen)</div>
                    <div className="text-lg font-bold text-white mt-1">
                      {lastExamResult.questionsCorrect} / {lastExamResult.questionsTotal} tačnih (
                      {lastExamResult.questionPointsEarned} / {lastExamResult.maxQuestionPoints} poena)
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="text-xs text-slate-400">Studije slučaja (10 poena)</div>
                    <div className="text-lg font-bold text-amber-300 mt-1">
                      {lastExamResult.casesCorrect} / {lastExamResult.casesTotal} tačnih (
                      {lastExamResult.casePointsEarned} / {lastExamResult.maxCasePoints} poena)
                    </div>
                  </div>
                </div>
                <button
                  onClick={startQuiz}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold"
                >
                  Nova simulacija
                </button>
              </div>
            ) : quizIndex < quizQuestions.length ? (
              (() => {
                const q = quizQuestions[quizIndex];
                return (
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                    <div className="flex justify-between text-xs text-slate-400 mb-2">
                      <span>
                        Test pitanje #{q.number} ({quizIndex + 1} / {quizQuestions.length}) • 1 poen
                      </span>
                      <span className="font-mono text-amber-400">{formatTime(quizTimeLeft)}</span>
                    </div>
                    <h3 className="text-lg font-bold text-white">{q.q}</h3>
                    <QuestionGraphic type={q.graphic} />
                    <div className="space-y-2.5 mt-4">
                      {q.options.map((opt, i) => (
                        <button
                          key={i}
                          onClick={() => setQuizAnswers((p) => ({ ...p, [q.id]: i }))}
                          className={`w-full text-left p-3.5 rounded-xl border text-sm ${
                            quizAnswers[q.id] === i
                              ? 'bg-blue-600/20 border-blue-500 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-300'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    <div className="flex justify-between mt-6">
                      <button
                        disabled={quizIndex === 0}
                        onClick={() => setQuizIndex((i) => i - 1)}
                        className="px-4 py-2 rounded-xl bg-slate-800 disabled:opacity-40 text-sm"
                      >
                        Prethodno
                      </button>
                      <button
                        onClick={() => setQuizIndex((i) => i + 1)}
                        className="px-4 py-2 rounded-xl bg-blue-600 text-sm font-semibold"
                      >
                        {quizIndex === quizQuestions.length - 1 ? 'Prelazak na studije slučaja' : 'Sledeće'}
                      </button>
                    </div>
                  </div>
                );
              })()
            ) : (
              (() => {
                const caseIdx = quizIndex - quizQuestions.length;
                const cs = quizCaseStudies[caseIdx];
                const isLast = caseIdx >= quizCaseStudies.length - 1;
                return (
                  <div className="bg-slate-900 border border-amber-500/40 rounded-2xl p-6">
                    <div className="flex justify-between text-xs text-amber-300 mb-2">
                      <span>
                        Studija slučaja ({caseIdx + 1} / {quizCaseStudies.length}) • 10 poena
                      </span>
                      <span className="font-mono">{formatTime(quizTimeLeft)}</span>
                    </div>
                    <h3 className="text-lg font-bold text-white">{cs.title}</h3>
                    <p className="text-sm text-slate-300 mt-2 p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                      {cs.scenario}
                    </p>
                    <div className="space-y-2.5 mt-4">
                      {cs.options.map((opt, i) => (
                        <button
                          key={i}
                          onClick={() => setCaseAnswers((p) => ({ ...p, [cs.id]: i }))}
                          className={`w-full text-left p-3.5 rounded-xl border text-sm ${
                            caseAnswers[cs.id] === i
                              ? 'bg-amber-500/20 border-amber-400 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-300'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    <div className="flex justify-between mt-6">
                      <button
                        onClick={() => setQuizIndex((i) => i - 1)}
                        className="px-4 py-2 rounded-xl bg-slate-800 text-sm"
                      >
                        Prethodno
                      </button>
                      {!isLast ? (
                        <button
                          onClick={() => setQuizIndex((i) => i + 1)}
                          className="px-4 py-2 rounded-xl bg-blue-600 text-sm font-semibold"
                        >
                          Sledeća studija slučaja
                        </button>
                      ) : (
                        <button
                          onClick={finishQuiz}
                          className="px-5 py-2 rounded-xl bg-emerald-600 text-sm font-bold"
                        >
                          Završi i oceni (80 poena)
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()
            )}
          </div>
        )}

        {activeTab === 'learn' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Pretraži po broju ili tekstu..."
                className="flex-1 px-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white"
              />
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white"
              >
                <option value="all">Sve kategorije</option>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setOnlyUnverified((v) => !v)}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold border ${
                  onlyUnverified
                    ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                    : 'bg-slate-900 border-slate-800 text-slate-300'
                }`}
              >
                Samo nepotvrđeni
              </button>
            </div>

            {filteredKnowledge.map((q) => (
              <div key={q.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-white">
                    #{q.number}. {q.q}
                  </h3>
                  {q.correctVerified ? (
                    <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shrink-0">
                      <CheckCircle2 className="w-3 h-3" /> Tačan (kurziv)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 shrink-0">
                      <AlertTriangle className="w-3 h-3" /> Proveri kurziv
                    </span>
                  )}
                </div>

                <QuestionGraphic type={q.graphic} />

                <div className="space-y-1.5 pt-1">
                  {q.options.map((opt, idx) => {
                    const isCorrect = q.correct === idx;
                    return (
                      <div
                        key={idx}
                        className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border text-sm ${
                          isCorrect
                            ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200 italic font-semibold'
                            : 'bg-slate-950 border-slate-800 text-slate-300'
                        }`}
                      >
                        <span>
                          {String.fromCharCode(97 + idx)}) {opt}
                        </span>
                        <button
                          type="button"
                          onClick={() => setVerifiedAnswer(q.id, idx)}
                          className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-blue-600 text-white not-italic shrink-0"
                        >
                          {isCorrect ? 'Označeno ✓' : 'Označi tačno'}
                        </button>
                      </div>
                    );
                  })}
                </div>
                <p className="text-xs text-slate-400 pt-1">{q.italicSourceNote}</p>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'admin' && isAdmin && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-950 border-b border-slate-800 text-xs text-slate-400">
                <tr>
                  <th className="p-4">Korisnik</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Akcije</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {allUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="p-4">
                      <div className="font-semibold text-white">
                        {u.ime} {u.prezime}
                      </div>
                      <div className="text-xs text-slate-400">{u.email}</div>
                    </td>
                    <td className="p-4 text-xs">{u.status}</td>
                    <td className="p-4 text-right space-x-2">
                      <button
                        onClick={() => adminUpdateUser(u.id, { status: 'approved' })}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs"
                      >
                        Odobri
                      </button>
                      <button
                        onClick={() => adminUpdateUser(u.id, { status: 'blocked' })}
                        className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs"
                      >
                        Blokiraj
                      </button>
                      <button
                        onClick={() => adminUpdateUser(u.id, { activeSessionId: null })}
                        className="px-3 py-1.5 rounded-lg bg-slate-700 text-white text-xs"
                      >
                        Reset uređaj
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
