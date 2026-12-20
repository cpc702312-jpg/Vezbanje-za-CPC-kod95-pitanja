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
} from 'lucide-react';

// Fallback baza pitanja za okruženja gde ./questions.js nije direktno dostupan u bundleru
const FALLBACK_CATEGORIES = [
  { id: 'vozila', name: '1. Vozila i tehnika' },
  { id: 'prevoz_robe', name: '2. Prevoz robe' },
  { id: 'tahografi', name: '3. Tahografi i radno vreme' },
  { id: 'radni_odnosi', name: '4. Radni odnosi i sigurnost' },
  { id: 'kriminal', name: '5. Kriminal i migracije' },
  { id: 'bezbednost', name: '6. Bezbednost i osiguranje' },
  { id: 'koda95', name: '7. Koda 95 pravila' },
  { id: 'studije', name: '8. Studije slučaja' },
];

const FALLBACK_QUESTIONS_DB = [
  {
    id: 'v1',
    category: 'vozila',
    q: 'U kojem rasponu broja obrtaja motora (zelena zona) je najekonomičnije voziti savremeni teretni kamion?',
    options: ['Između 1100 i 1500 o/min', 'Između 2000 i 2500 o/min', 'Uvek na maksimalnom broju obrtaja'],
    correct: 0,
    exp: 'U zelenom polju motor ostvaruje najveći obrtni moment uz najmanju potrošnju goriva.',
  },
  {
    id: 't1',
    category: 'tahografi',
    q: 'Koliko iznosi maksimalno neprekidno vreme vožnje pre obavezne pauze od 45 minuta?',
    options: ['4 sata i 30 minuta', '5 sati', '3 sata i 30 minuta'],
    correct: 0,
    exp: 'Nakon 4,5 sata vožnje vozač mora napraviti pauzu od najmanje 45 minuta (ili 15 + 30 min).',
  },
  {
    id: 'r1',
    category: 'prevoz_robe',
    q: 'Šta je CMR tovarni list?',
    options: ['Međunarodni ugovor o drumskom prevozu robe', 'Carinska garancija za tranzit robe', 'Dozvola za prevoz opasnih materija'],
    correct: 0,
    exp: 'CMR potvrđuje ugovor o prevozu, prijem robe i odgovornost prevoznika.',
  },
  {
    id: 'c95_1',
    category: 'koda95',
    q: 'Koliko sati periodične obuke je potrebno za obnovu Kode 95 svakih 5 godina?',
    options: ['35 sati (5 modula po 7 sati)', '15 sati', '70 sati'],
    correct: 0,
    exp: 'Za obnovu kvalifikacione kartice potrebno je 35 sati obuke na svakih 5 godina.',
  },
  {
    id: 's1',
    category: 'studije',
    q: '[STUDIJA SLUČAJA] Na dugoj nizbrdici osećate miris paljevine iz točkova. Šta činite?',
    options: [
      'Bezbedno se zaustavite, ostavite motor da radi, ne polivajte diskove vodom i koristite retarder/niži stepen prenosa',
      'Polijte diskove hladnom vodom',
      'Spustite se na leru da se ohlade',
    ],
    correct: 0,
    exp: 'Hladna voda može izazvati pucanje vrelih kočionih diskova ili doboša.',
  },
];

const CATEGORIES = FALLBACK_CATEGORIES;
const QUESTIONS_DB = FALLBACK_QUESTIONS_DB;

// ============================================================================
// FIREBASE INITIALIZATION (PODRŽAVA VITE ENV I GLOBALNI CONFIG)
// ============================================================================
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

const appId =
  (() => {
    try {
      const meta = import.meta;
      if (meta && meta.env && meta.env.VITE_APP_ID) {
        return meta.env.VITE_APP_ID;
      }
    } catch {}
    return typeof __app_id !== 'undefined' ? __app_id : 'cpc-koda95-prod';
  })();

// Admin email lista za automatsku admin ulogu (promeni po želji)
const ADMIN_EMAILS = ['admin@cpc.ba', 'amer@cpc.ba', 'vlasnik@cpc.ba'];

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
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
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizTimeLeft, setQuizTimeLeft] = useState(90 * 60);
  const [quizFinished, setQuizFinished] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [stats, setStats] = useState({ testsTaken: 0, totalCorrect: 0, totalQuestions: 0 });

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
        throw new Error('Firebase konfiguracija nije podešena. Dodaj VITE_FIREBASE_* promenljive.');
      }
      const emailClean = formEmail.trim().toLowerCase();
      if (authMode === 'register') {
        if (!formIme.trim() || !formPrezime.trim()) {
          throw new Error('Unesite ime i prezime.');
        }
        const cred = await createUserWithEmailAndPassword(auth, emailClean, formPassword);
        const isAutoAdmin = ADMIN_EMAILS.includes(emailClean);
        await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'cpc_users', cred.user.uid), {
          ime: formIme.trim(),
          prezime: formPrezime.trim(),
          email: emailClean,
          status: isAutoAdmin ? 'approved' : 'pending',
          role: isAutoAdmin ? 'admin' : 'user',
          activeSessionId: localSessionId.current,
          createdAt: Date.now(),
          stats: { testsTaken: 0, totalCorrect: 0, totalQuestions: 0 },
        });
      } else {
        const cred = await signInWithEmailAndPassword(auth, emailClean, formPassword);
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'cpc_users', cred.user.uid), {
          activeSessionId: localSessionId.current,
          lastLoginAt: Date.now(),
        });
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
    const selected = shuffleArray(QUESTIONS_DB);
    setQuizQuestions(selected);
    setQuizAnswers({});
    setQuizIndex(0);
    setQuizTimeLeft(90 * 60);
    setQuizFinished(false);
    setQuizActive(true);
    setActiveTab('quiz');
  };

  const finishQuiz = async () => {
    setQuizFinished(true);
    const correctCount = quizQuestions.reduce(
      (acc, q) => acc + (quizAnswers[q.id] === q.correct ? 1 : 0),
      0
    );
    const newStats = {
      testsTaken: (stats.testsTaken || 0) + 1,
      totalCorrect: (stats.totalCorrect || 0) + correctCount,
      totalQuestions: (stats.totalQuestions || 0) + quizQuestions.length,
    };
    setStats(newStats);
    if (hasFirebaseConfig && db && firebaseUser && !firebaseUser.isAnonymous) {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'cpc_users', firebaseUser.uid), {
        stats: newStats,
      });
    }
  };

  const filteredKnowledge = useMemo(() => {
    return QUESTIONS_DB.filter((q) => {
      const matchCat = selectedCategory === 'all' || q.category === selectedCategory;
      const matchSearch =
        !searchQuery.trim() ||
        q.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.exp.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [selectedCategory, searchQuery]);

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
            <p className="text-xs text-slate-400 mt-1">Prijava nalogom (Admin / Vozač)</p>
          </div>

          <div className="p-6">
            {!hasFirebaseConfig && (
              <div className="mb-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/40 text-amber-300 text-xs">
                Nisu pronađeni Firebase ključevi. Dodaj <code>VITE_FIREBASE_*</code> u Vercel/Netlify podešavanja.
              </div>
            )}
            {sessionKickedMsg && (
              <div className="mb-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/40 text-amber-300 text-xs flex items-start gap-2">
                <Smartphone className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{sessionKickedMsg}</span>
              </div>
            )}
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
                <h2 className="text-lg font-bold text-white">
                  {userProfile?.status === 'blocked' ? 'Pristup blokiran' : 'Nalog čeka odobrenje'}
                </h2>
                <p className="text-xs text-slate-400">{userProfile?.email}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="px-3 py-2 text-xs bg-slate-800 hover:bg-slate-700 rounded-lg"
            >
              Odjavi se
            </button>
          </div>
          <p className="text-sm text-slate-300">
            Cena pristupa: <strong className="text-emerald-400">20€</strong> (PayPal: amer.paypal@cpc.ba ili lično). Nakon odobrenja u Admin panelu pristup se otključava.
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
                <Unlock className="w-3 h-3" /> {userProfile?.email}
              </div>
            </div>
          </div>

          <nav className="flex items-center gap-1.5">
            {[
              { id: 'dashboard', label: 'Početna', icon: BarChart3 },
              { id: 'quiz', label: 'Simulacija', icon: ClipboardCheck },
              { id: 'learn', label: 'Baza znanja', icon: BookOpen },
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
            <button
              onClick={handleLogout}
              className="px-3 py-2 rounded-xl text-xs bg-slate-800 hover:bg-red-900/50 text-slate-300"
              title="Odjavi se"
            >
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
                <h2 className="text-2xl font-bold text-white">Dobrodošli, {userProfile?.ime}!</h2>
                <p className="text-sm text-slate-400 mt-1">Produkcijski pristup bez test dugmeta.</p>
              </div>
              <button
                onClick={startQuiz}
                className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm flex items-center gap-2"
              >
                <Play className="w-4 h-4" /> Pokreni simulaciju
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <div className="text-xs text-slate-400">Rešenih testova</div>
                <div className="text-3xl font-extrabold mt-2">{stats.testsTaken}</div>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <div className="text-xs text-slate-400">Tačnost</div>
                <div className="text-3xl font-extrabold text-emerald-400 mt-2">{accuracy}%</div>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <div className="text-xs text-slate-400">Pitanja u bazi</div>
                <div className="text-3xl font-extrabold text-sky-400 mt-2">{QUESTIONS_DB.length}</div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'quiz' && quizActive && (
          <div className="max-w-3xl mx-auto space-y-4">
            {quizFinished ? (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center">
                <h2 className="text-2xl font-bold text-white">Test završen</h2>
                <div className="text-4xl font-black mt-2 text-emerald-400">
                  {quizQuestions.reduce((a, q) => a + (quizAnswers[q.id] === q.correct ? 1 : 0), 0)} /{' '}
                  {quizQuestions.length}
                </div>
                <button
                  onClick={startQuiz}
                  className="mt-5 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold"
                >
                  Nova simulacija
                </button>
              </div>
            ) : (
              (() => {
                const q = quizQuestions[quizIndex];
                return (
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                    <div className="flex justify-between text-xs text-slate-400 mb-3">
                      <span>
                        Pitanje {quizIndex + 1} / {quizQuestions.length}
                      </span>
                      <span className="font-mono text-amber-400">{formatTime(quizTimeLeft)}</span>
                    </div>
                    <h3 className="text-lg font-bold text-white">{q.q}</h3>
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
                      {quizIndex < quizQuestions.length - 1 ? (
                        <button
                          onClick={() => setQuizIndex((i) => i + 1)}
                          className="px-4 py-2 rounded-xl bg-blue-600 text-sm font-semibold"
                        >
                          Sledeće
                        </button>
                      ) : (
                        <button
                          onClick={finishQuiz}
                          className="px-5 py-2 rounded-xl bg-emerald-600 text-sm font-bold"
                        >
                          Završi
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
                placeholder="Pretraži pitanja..."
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
            </div>
            {filteredKnowledge.map((q) => (
              <div key={q.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <h3 className="font-bold text-white">{q.q}</h3>
                <div className="mt-2 text-sm text-emerald-400">Tačno: {q.options[q.correct]}</div>
                <p className="text-xs text-slate-400 mt-1">{q.exp}</p>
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
