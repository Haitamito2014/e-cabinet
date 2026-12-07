import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signOut, updatePassword, setPersistence, inMemoryPersistence } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc, collection, query, where, onSnapshot } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

// Configuration web Firebase (publique par conception : la sécurité est assurée par les règles Firestore)
const CFG = {
  apiKey: 'AIzaSyAvLXdBbUSKavySf83ssqYObslhEjkUb3A',
  authDomain: 'e-cabinet-fbd73.firebaseapp.com',
  projectId: 'e-cabinet-fbd73',
  storageBucket: 'e-cabinet-fbd73.firebasestorage.app',
  messagingSenderId: '666581027642',
  appId: '1:666581027642:web:8abf3a02fed68e54571e03'
};
const app = initializeApp(CFG);
const auth = getAuth(app);
// Seconde instance, en mémoire seulement : sert à créer le compte d'une autre personne sans déconnecter celui qui invite
const auth2 = getAuth(initializeApp(CFG, 'creation'));
setPersistence(auth2, inMemoryPersistence).catch(() => {});
const SITE = 'https://e-cabinet.navexistech.com';
const db = getFirestore(app);
const SUPER_EMAIL = 'haitamito2014@gmail.com';

/* ---------- Outils ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const T = new Date(); T.setHours(0, 0, 0, 0);
const ymd = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
const pd = s => { if (!s) return new Date(T); const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (x, n) => { const r = new Date(x); r.setDate(r.getDate() + n); return r; };
const MOIS = T.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
const prevMonth = new Date(T.getFullYear(), T.getMonth() - 1, 1);
const PREV = prevMonth.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
const PERIODE = `${prevMonth.getFullYear()}-${String(prevMonth.getMonth() + 1).padStart(2, '0')}`;
const dim = new Date(T.getFullYear(), T.getMonth() + 1, 0).getDate();
const fd = x => x.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
const fdl = x => x.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const fmt = n => (Math.round(n * 100) / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' DH';
const toast = t => { const x = $('toast'); x.textContent = t; x.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => x.hidden = true, 2600); };
const initials = s => (s || '').split(/\s+/).filter(w => w.length > 2).slice(0, 2).map(w => w[0].toUpperCase()).join('') || (s || '?').slice(0, 2).toUpperCase();
const safe = x => String(x).replace(/[\\/:*?"<>|]/g, '').trim();
const ERR = { 'auth/invalid-credential': 'Email ou mot de passe incorrect.', 'auth/email-already-in-use': 'Un compte existe déjà avec cet email : connectez-vous.', 'auth/weak-password': 'Mot de passe trop court (8 caractères minimum conseillés).', 'auth/invalid-email': 'Email invalide.', 'auth/too-many-requests': 'Trop de tentatives, réessayez dans quelques minutes.', 'permission-denied': 'Action non autorisée pour votre compte.' };
const errMsg = e => ERR[e?.code] || 'Une erreur est survenue. Réessayez.';
async function run(p, ok) { try { const r = await p; if (ok) toast(ok); return r; } catch (e) { console.error(e); toast(errMsg(e)); throw e; } }

function words(n) {
  const u = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'], t = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];
  const b100 = n => { if (n < 20) return u[n]; const d = Math.floor(n / 10), r = n % 10; if (d === 7 || d === 9) return t[d] + (d === 7 && r === 1 ? ' et onze' : '-' + u[10 + r]); if (r === 1 && d !== 8) return t[d] + ' et un'; if (r) return t[d] + '-' + u[r]; return d === 8 ? t[d] + 's' : t[d]; };
  const b1000 = n => { const c = Math.floor(n / 100), r = n % 100; let s = ''; if (c) { s = c > 1 ? u[c] + ' cent' : 'cent'; if (!r && c > 1) s += 's'; if (r) s += ' '; } return s + (r ? b100(r) : ''); };
  if (!n) return 'zéro'; const m = Math.floor(n / 1e6), k = Math.floor(n % 1e6 / 1000), r = n % 1000; let s = '';
  if (m) s += b1000(m) + ' million' + (m > 1 ? 's' : '') + ' '; if (k) s += (k === 1 ? 'mille' : b1000(k).replace(/cents$/, 'cent') + ' mille') + ' '; if (r) s += b1000(r); return s.trim();
}
const inLetters = x => { const i = Math.floor(x + 1e-9), c = Math.round((x - i) * 100); const s = words(i) + ' dirhams' + (c ? ' et ' + words(c) + ' centimes' : ''); return s[0].toUpperCase() + s.slice(1); };

const ST = { attente: 'En attente de pièces', recues: 'Pièces reçues', traitement: 'En traitement', deposee: 'Déposée', cloturee: 'Clôturée', retard: 'En retard' };
const SC = { attente: '#e0a800', recues: '#3c7be0', traitement: '#7a5ae0', deposee: '#1f9d55', cloturee: '#9aa4ad', retard: '#d3201a' };
const MOD = { compta: 'Compta', paie: 'Paie', jur: 'Juridique', rh: 'RH' };
const DOM = { 'Commerce & distribution': '#1f5fd1', 'Hôtellerie & restauration': '#c2410c', 'Services & conseil': '#0f766e', 'Agroalimentaire & export': '#4d7c0f', 'Transport & logistique': '#7c3aed', 'BTP & immobilier': '#a16207', 'Industrie': '#be123c', 'Santé': '#0369a1', 'Autre': '#5b646c' };
const IST = { brouillon: ['Brouillon', 's-cloturee'], envoyee: ['Envoyée', 's-recues'], payee: ['Payée', 's-deposee'], retard: ['Impayée en retard', 's-retard'] };
const ETAT = { demande: ['Demande reçue', 's-attente'], paye: ['Paiement reçu', 's-recues'], actif: ['Actif', 's-deposee'], suspendu: ['Suspendu', 's-cloturee'] };
const PLANS = ['Essentiel', 'Pro'];
const DEF_ECH = [
  { nom: 'Déclaration TVA', mod: 'compta', jour: null, pieces: ['Factures de vente', "Factures d'achat", 'Relevés bancaires'] },
  { nom: 'Paie du mois', mod: 'paie', jour: null, pieces: ['Variables de paie (heures sup, absences, primes)', 'Entrées et sorties de salariés'] },
  { nom: 'Déclaration CNSS', mod: 'paie', jour: null, pieces: ['Validation des bulletins'] },
  { nom: 'Versement IR sur salaires', mod: 'paie', jour: null, pieces: ['Validation des bulletins'] },
  { nom: 'Suivi juridique du mois', mod: 'jur', jour: null, pieces: ['Actes et PV signés du mois'] },
  { nom: 'Dossiers salariés à jour', mod: 'rh', jour: null, pieces: ['Contrats et avenants du mois'] }];
const DEF_RH = [
  { nom: 'Attestation de travail', txt: "ATTESTATION DE TRAVAIL\n\nNous soussignés, {societe}, ICE {ice_societe}, représentée par {gerant}, attestons que M./Mme {nom}, titulaire de la CIN n° {cin}, est employé(e) au sein de notre société depuis le {date_embauche} en qualité de {poste}, dans le cadre d'un contrat {contrat}.\n\nCette attestation est délivrée à l'intéressé(e), sur sa demande, pour servir et valoir ce que de droit.\n\nFait à {ville}, le {date_jour}.\n\n{gerant}\nPour {societe}" },
  { nom: 'Attestation de salaire', txt: "ATTESTATION DE SALAIRE\n\nNous soussignés, {societe}, ICE {ice_societe}, attestons que M./Mme {nom}, CIN n° {cin}, immatriculé(e) à la CNSS sous le n° {cnss}, occupe le poste de {poste} depuis le {date_embauche} et perçoit un salaire mensuel brut de {salaire}.\n\nCette attestation est délivrée pour servir et valoir ce que de droit.\n\nFait à {ville}, le {date_jour}.\n\n{gerant}\nPour {societe}" },
  { nom: 'Contrat de travail CDI', txt: "CONTRAT DE TRAVAIL À DURÉE INDÉTERMINÉE\n\nEntre {societe}, ICE {ice_societe}, représentée par {gerant}, ci-après « l'employeur »,\net M./Mme {nom}, titulaire de la CIN n° {cin}, ci-après « le salarié »,\n\nil a été convenu ce qui suit :\n\nArticle 1 – Engagement\nLe salarié est engagé à compter du {date_embauche} en qualité de {poste}.\n\nArticle 2 – Rémunération\nLe salarié percevra un salaire mensuel brut de {salaire}.\n\nArticle 3 – Durée\nLe présent contrat est conclu pour une durée indéterminée.\n\nFait à {ville}, le {date_jour}, en deux exemplaires.\n\nL'employeur : {gerant}\nLe salarié : {nom}" },
  { nom: 'Attestation de congé', txt: "ATTESTATION DE CONGÉ\n\nNous soussignés, {societe}, attestons que M./Mme {nom}, CIN n° {cin}, {poste} au sein de notre société depuis le {date_embauche}, bénéficie de son congé annuel conformément à la réglementation en vigueur.\n\nFait à {ville}, le {date_jour}.\n\n{gerant}\nPour {societe}" }];
const TOK = ['nom', 'cin', 'poste', 'date_embauche', 'salaire', 'cnss', 'contrat', 'societe', 'ice_societe', 'gerant', 'ville', 'date_jour'];

/* ---------- État ---------- */
let user = null, prof = null, cab = null, cabId = null;
let view = '', sel = null, selClient = null, tab = 'Tous', expC = '0', expW = 'ech', importMode = false, impRows = [];
let draft = null, rhTab = 'gen', rhC = null, rhM = null, rhSel = [], rhOut = [], salImp = [], mEdit = null, editCab = null;
const B = {}; // seaux de données : B[nom][écouteur] = Map(id -> doc)
let unsubs = [];
const L = name => { const m = new Map(); for (const k in (B[name] || {})) for (const [id, d] of B[name][k]) m.set(id, d); return [...m.values()]; };
let rq = 0; const schedule = () => { if (rq) return; rq = requestAnimationFrame(() => { rq = 0; render(); }); };
function listen(name, key, ref, isDoc) {
  B[name] = B[name] || {}; B[name][key] = new Map();
  unsubs.push(onSnapshot(ref, snap => {
    const m = new Map();
    if (isDoc) { if (snap.exists()) m.set(snap.id, { id: snap.id, ...snap.data() }); }
    else snap.forEach(d => m.set(d.id, { id: d.id, ...d.data() }));
    B[name][key] = m; schedule();
  }, e => { console.error(name, e); }));
}
const col = n => collection(db, 'cabinets', cabId, n);
const isAdmin = () => prof?.role === 'admin';
const isStaff = () => ['admin', 'collab'].includes(prof?.role);
const allClients = () => isAdmin() || prof?.acces === 'tous';

/* Données dérivées */
const clients = () => L('clients').sort((a, b) => (a.nom || '').localeCompare(b.nom || ''));
const C = id => L('clients').find(c => c.id === id) || { nom: 'Client', contacts: [], mods: [] };
const E = () => L('echeances').map(e => ({ ...e, lim: pd(e.lim) }));
const invoices = () => L('factures').map(i => ({ ...i, date: pd(i.date), ech: pd(i.ech) }));
const salaries = () => L('salaries').map(s => ({ ...s, emb: pd(s.emb) }));
const tot = i => { const ht = (i.lignes || []).reduce((a, l) => a + (+l.q || 0) * (+l.pu || 0), 0); return { ht, tva: ht * .2, ttc: ht * 1.2 }; };
const invSt = i => i.statut === 'envoyee' && i.ech < T ? 'retard' : i.statut;
const chip = s => `<span class="chip s-${s}">${ST[s] || s}</span>`;
const domb = dm => `<span class="dom" style="background:${DOM[dm] || '#5b646c'}">${esc(dm || 'Autre')}</span>`;
const staffUsers = () => L('users').filter(u => ['admin', 'collab'].includes(u.role));
const respNom = c => c.respNom || '—';

/* ---------- Authentification ---------- */
let authMode = 'login', authErr = '', authInfo = '';
function authScreen() {
  const t = { login: 'Connexion', signup: 'Créer mon compte', reset: 'Mot de passe oublié' }[authMode];
  $('root').innerHTML = `<div class="auth"><form class="abox" id="af"><div class="logo"><span class="mark">E</span><span>E-cabinet</span></div><h1>${t}</h1>
  <p class="sub">${authMode === 'signup' ? 'Utilisez l\'email sur lequel votre cabinet vous a invité.' : authMode === 'reset' ? 'Nous vous envoyons un lien pour choisir un nouveau mot de passe.' : 'Accédez à votre espace sécurisé.'}</p>
  <label for="ae">Email</label><input id="ae" type="email" autocomplete="email" required>
  ${authMode !== 'reset' ? `<label for="ap">Mot de passe</label><input id="ap" type="password" autocomplete="${authMode === 'signup' ? 'new-password' : 'current-password'}" required minlength="10">` : ''}${authMode === 'signup' ? '<p class="sub" style="font-size:13px">10 caractères minimum, avec une majuscule, une minuscule et un chiffre.</p>' : ''}
  ${authMode === 'signup' ? '<label for="ap2">Confirmer le mot de passe</label><input id="ap2" type="password" autocomplete="new-password" required minlength="8">' : ''}
  ${authErr ? `<p class="err">${esc(authErr)}</p>` : ''}${authInfo ? `<p class="sub">${esc(authInfo)}</p>` : ''}
  <button class="btn pri">${authMode === 'login' ? 'Se connecter' : authMode === 'signup' ? 'Créer mon compte' : 'Envoyer le lien'}</button>
  <p class="row" style="justify-content:space-between;margin-top:12px">${authMode !== 'login' ? '<button type="button" class="link" data-am="login">← Connexion</button>' : '<button type="button" class="link" data-am="signup">Créer mon compte</button><button type="button" class="link" data-am="reset">Mot de passe oublié</button>'}</p></form></div>`;
}
function verifyScreen() {
  $('root').innerHTML = `<div class="auth"><div class="abox"><div class="logo"><span class="mark">E</span><span>E-cabinet</span></div><h1>Vérifiez votre email</h1>
  <p class="sub">Un lien de confirmation a été envoyé à <strong>${esc(user.email)}</strong>. Cliquez dessus (pensez aux spams), puis revenez ici.</p>
  ${authErr ? `<p class="err">${esc(authErr)}</p>` : ''}
  <button class="btn pri" id="vdone">J'ai confirmé mon email</button><button class="btn" id="vsend">Renvoyer le lien</button><button class="link" id="logout" style="margin-top:10px">Se déconnecter</button></div></div>`;
}
function noAccess(msg) {
  $('root').innerHTML = `<div class="auth"><div class="abox"><div class="logo"><span class="mark">E</span><span>E-cabinet</span></div><h1>Accès non disponible</h1><p class="sub">${esc(msg)}</p><p class="sub">Compte connecté : <strong>${esc(user?.email)}</strong></p><button class="btn pri" id="retry">Réessayer</button><button class="btn" id="logout">Se déconnecter</button></div></div>`;
}
document.addEventListener('submit', async ev => {
  if (ev.target.id !== 'af') return; ev.preventDefault(); authErr = ''; authInfo = '';
  const email = $('ae').value.trim().toLowerCase(), pw = $('ap')?.value;
  try {
    if (authMode === 'login') await signInWithEmailAndPassword(auth, email, pw);
    else if (authMode === 'signup') {
      if (pw !== $('ap2').value) { authErr = 'Les deux mots de passe ne correspondent pas.'; return authScreen(); }
      if (pw.length < 10 || !/[a-z]/.test(pw) || !/[A-Z]/.test(pw) || !/\d/.test(pw)) { authErr = 'Mot de passe trop faible : 10 caractères minimum, avec une majuscule, une minuscule et un chiffre.'; return authScreen(); }
      const cr = await createUserWithEmailAndPassword(auth, email, pw);
      await sendEmailVerification(cr.user);
    } else { await sendPasswordResetEmail(auth, email); authInfo = 'Si un compte existe pour cet email, un lien vient d\'être envoyé.'; authMode = 'login'; authScreen(); }
  } catch (e) { authErr = errMsg(e); authScreen(); }
}, true);

onAuthStateChanged(auth, async u => {
  unsubs.forEach(f => f()); unsubs = []; for (const k in B) delete B[k];
  user = u; prof = null; cab = null; cabId = null;
  if (!u) return authScreen();
  if (!u.emailVerified) return verifyScreen();
  bump(); await boot();
});
async function boot() {
  $('root').innerHTML = '<div class="loading">Chargement…</div>';
  try {
    await user.getIdToken(true);
    const ref = doc(db, 'users', user.uid);
    let snap = await getDoc(ref);
    if (!snap.exists()) {
      const email = user.email.toLowerCase();
      if (email === SUPER_EMAIL) await setDoc(ref, { email: user.email, nom: 'Super-admin E-cabinet', role: 'super', cabinetId: null, acces: 'tous', clientIds: [], clientId: null });
      else {
        const inv = await getDoc(doc(db, 'invites', email)).catch(() => null);
        if (!inv || !inv.exists()) return noAccess("Aucune invitation n'est associée à cet email. Demandez à votre cabinet de vous inviter.");
        const i = inv.data();
        await setDoc(ref, { email: user.email, nom: i.nom, role: i.role, cabinetId: i.cabinetId, acces: i.acces, clientIds: i.clientIds, clientId: i.clientId, mustChange: !!i.temp });
      }
      snap = await getDoc(ref);
    }
    prof = snap.data();
    if (prof.mustChange) return pwScreen();
    if (prof.role === 'super') { view = 'cabs'; listen('cabinets', 'all', collection(db, 'cabinets')); listen('invites', 'all', collection(db, 'invites')); return render(); }
    cabId = prof.cabinetId;
    const cs = await getDoc(doc(db, 'cabinets', cabId));
    cab = cs.data();
    if (!cab || cab.etat !== 'actif') return noAccess("L'accès de votre cabinet n'est pas actif pour le moment. Contactez E-cabinet.");
    listen('cab', 'doc', doc(db, 'cabinets', cabId), true);
    if (prof.role === 'client') {
      const cid = prof.clientId;
      listen('clients', 'me', doc(db, 'cabinets', cabId, 'clients', cid), true);
      listen('echeances', 'me', query(col('echeances'), where('clientId', '==', cid)));
      listen('factures', 'me', query(col('factures'), where('clientId', '==', cid), where('statut', 'in', ['envoyee', 'payee'])));
      listen('documents', 'me', query(col('documents'), where('clientId', '==', cid)));
      view = 'home';
    } else {
      if (allClients()) {
        listen('clients', 'all', col('clients'));
        for (const n of ['echeances', 'factures', 'salaries', 'documents']) listen(n, 'all', col(n));
      } else {
        for (const cid of prof.clientIds || []) {
          listen('clients', cid, doc(db, 'cabinets', cabId, 'clients', cid), true);
          for (const n of ['echeances', 'factures', 'salaries', 'documents']) listen(n, cid, query(col(n), where('clientId', '==', cid)));
        }
      }
      listen('modelesEch', 'all', col('modelesEch'));
      listen('modelesRH', 'all', col('modelesRH'));
      if (isAdmin()) {
        listen('users', 'all', query(collection(db, 'users'), where('cabinetId', '==', cabId)));
        listen('invites', 'all', query(collection(db, 'invites'), where('cabinetId', '==', cabId)));
        setTimeout(seedModels, 2500);
      }
      view = 'dash';
    }
    render();
  } catch (e) { console.error(e); noAccess('Impossible de charger votre espace : ' + errMsg(e)); }
}
async function seedModels() {
  if (!isAdmin()) return;
  if (!L('modelesEch').length) for (const m of DEF_ECH) await addDoc(col('modelesEch'), m).catch(() => {});
  if (!L('modelesRH').length) for (const m of DEF_RH) await addDoc(col('modelesRH'), m).catch(() => {});
}

/* ---------- Déconnexion automatique après 30 minutes d'inactivité ---------- */
let idle; const IDLE = 30 * 60 * 1000;
const bump = () => { clearTimeout(idle); if (auth.currentUser) idle = setTimeout(() => { signOut(auth); authInfo = 'Vous avez été déconnecté après 30 minutes d\'inactivité.'; }, IDLE); };
['click', 'keydown', 'mousemove', 'touchstart', 'scroll'].forEach(e => document.addEventListener(e, bump, { passive: true }));

/* ---------- Coquille ---------- */
const NAV = {
  staff: [['dash', 'Tableau de bord'], ['clients', 'Clients'], ['fact', 'Facturation'], ['rh', 'Documents RH'], ['report', 'Reporting'], ['io', 'Importer / Exporter'], ['params', 'Paramètres']],
  client: [['home', 'Accueil'], ['docs', 'Mes documents'], ['msgs', 'Messages']],
  super: [['cabs', 'Cabinets']]
};
function shell() {
  const r = prof.role === 'super' ? 'super' : prof.role === 'client' ? 'client' : 'staff';
  const c = L('cab')[0] || cab || {};
  if (c.color) document.documentElement.style.setProperty('--brand', c.color);
  const cur = { detail: r === 'client' ? 'home' : 'dash', fiche: 'clients' }[view] || view;
  const items = NAV[r].filter(([k]) => k !== 'params' || isAdmin());
  return `<header class="top"><div class="logo"><span class="mark">${r === 'super' ? 'E' : initials(c.nom)}</span><span>E-cabinet</span></div><span class="cab">${r === 'super' ? 'Administration' : esc(c.nom)}</span>
  <span class="uname" style="margin-left:auto">${esc(prof.nom)} · ${{ super: 'Super-admin', admin: 'Admin', collab: 'Collaborateur', client: 'Client' }[prof.role]}</span><button class="btn sm" id="logout">Déconnexion</button></header>
  <div class="app"><nav aria-label="Navigation">${items.map(([k, l]) => `<button data-v="${k}" aria-current="${cur === k}">${l}</button>`).join('')}</nav><main id="main"></main></div>`;
}
function render() {
  if (!prof) return;
  const keep = document.activeElement?.id;
  $('root').innerHTML = shell();
  try { $('main').innerHTML = V[view](); } catch (e) { console.error(e); $('main').innerHTML = '<p class="empty">Chargement…</p>'; }
  if (keep && $(keep) && ['INPUT', 'TEXTAREA', 'SELECT'].includes($(keep).tagName) && !['ae', 'ap'].includes(keep)) { /* focus laissé volontairement */ }
}

/* ---------- Vues ---------- */
function ech(list, opts = {}) {
  if (!list.length) return '<p class="empty">Aucune échéance.</p>';
  return `<div class="scroll"><table><thead><tr>${opts.noClient ? '' : '<th>Client</th>'}<th>Échéance</th><th>Date limite</th><th>Statut</th><th>Pièces</th><th></th></tr></thead><tbody>${[...list].sort((a, b) => a.lim - b.lim).map(e => { const m = (e.pieces || []).filter(p => !p.recu).length; return `<tr class="click" data-e="${e.id}">${opts.noClient ? '' : `<td>${esc(C(e.clientId).nom)}</td>`}<td>${esc(e.nom)} <span class="mod">${MOD[e.mod] || ''}</span></td><td class="nw">${fd(e.lim)}</td><td>${chip(e.statut)}</td><td class="nw">${m ? m + ' manquante' + (m > 1 ? 's' : '') : 'Complet'}</td><td>${isStaff() ? `<button class="btn sm" data-mail="${e.id}">✉ Email</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div>`;
}
function strip(list) {
  const days = []; for (let i = 1; i <= dim; i++) { const it = list.filter(e => e.lim.getMonth() === T.getMonth() && e.lim.getDate() === i); days.push(`<div class="day ${i === T.getDate() ? 'today' : ''}" title="${i} : ${it.length} échéance(s)"><span>${i}</span>${it.map(e => `<i style="background:${SC[e.statut]}"></i>`).join('')}</div>`); }
  return `<div class="strip" style="grid-template-columns:repeat(${dim},minmax(0,1fr))">${days.join('')}</div><div class="legend">${Object.keys(ST).map(s => `<span><i style="background:${SC[s]}"></i>${ST[s]}</span>`).join('')}<span>Cadre noir : aujourd'hui</span></div>`;
}
function genPreview() {
  const ms = L('modelesEch'); const sansJour = ms.filter(m => !m.jour);
  let n = 0; const ids = new Set(L('echeances').map(e => e.id));
  for (const c of clients()) for (const m of ms) if (m.jour && (c.mods || []).includes(m.mod) && !ids.has(`${c.id}_${m.id}_${PERIODE}`)) n++;
  return { n, sansJour };
}
const V = {
  dash() {
    const l = E(); const n = s => l.filter(e => e.statut === s).length; const manq = l.reduce((a, e) => a + (e.pieces || []).filter(p => !p.recu).length, 0);
    const tabs = ['Tous', 'À relancer', 'En retard', 'À traiter', 'Terminées'];
    const f = { 'Tous': () => true, 'À relancer': e => e.statut === 'attente', 'En retard': e => e.statut === 'retard', 'À traiter': e => ['recues', 'traitement'].includes(e.statut), 'Terminées': e => ['deposee', 'cloturee'].includes(e.statut) }[tab];
    const g = isAdmin() ? genPreview() : null;
    return `<div class="head"><div><h1>Échéances de ${MOIS}</h1><p class="sub">${allClients() ? 'Tous les clients du cabinet' : clients().length + ' client(s) assigné(s)'} · ${n('retard')} en retard</p></div>
    ${g ? `<button class="btn pri" id="genE" ${g.n ? '' : 'disabled'}>Générer les échéances (${g.n})</button>` : ''}</div>
    ${g && g.sansJour.length ? `<div class="lock" style="margin-bottom:14px">ℹ️ ${g.sansJour.length} modèle(s) d'échéance sans jour limite (${g.sansJour.map(m => esc(m.nom)).join(', ')}). Renseignez-les dans Paramètres pour qu'ils soient générés.</div>` : ''}
    ${isAdmin() && (L('cab')[0] || cab)?.demo && !clients().length ? `<div class="card"><h2>Cabinet de démonstration</h2><p class="sub">Chargez des clients, échéances, factures et salariés fictifs pour faire vos démos.</p><button class="btn pri" id="seed">Charger les données de démonstration</button></div>` : ''}
    ${!clients().length ? `<div class="card"><h2>Bienvenue</h2><p class="sub">Commencez par ajouter vos clients (menu Clients) ou importez-les depuis Excel (menu Importer / Exporter).</p></div>` : ''}
    <div class="kpis"><div class="kpi alert"><strong>${n('retard')}</strong><span>En retard</span></div><div class="kpi"><strong>${n('attente')}</strong><span>En attente de pièces</span></div><div class="kpi"><strong>${manq}</strong><span>Pièces manquantes</span></div><div class="kpi"><strong>${n('deposee') + n('cloturee')}</strong><span>Déposées ou clôturées</span></div></div>
    <div class="card"><h2>Le mois en un coup d'œil</h2>${strip(l)}</div>
    <div class="card"><div class="tabs">${tabs.map(t => `<button data-tab="${t}" aria-pressed="${t === tab}">${t}</button>`).join('')}</div>${ech(l.filter(f))}</div>`;
  },
  clients() {
    const l = clients();
    return `<div class="head"><div><h1>Clients</h1><p class="sub">${l.length} dossier(s)</p></div>${isAdmin() ? '<button class="btn pri" id="addc">Ajouter un client</button>' : ''}</div><div id="addform"></div>
    <div class="card">${l.length ? `<div class="scroll"><table><thead><tr><th>Raison sociale</th><th>Domaine</th><th>Contact principal</th><th>Email</th><th>Modules</th><th class="r">Salariés</th><th>Responsable</th></tr></thead><tbody>${l.map(c => `<tr class="click" data-c="${c.id}"><td>${esc(c.nom)}</td><td>${domb(c.dom)}</td><td>${esc(c.contacts?.[0]?.nom)}<br><span class="badge">${esc(c.contacts?.[0]?.fn)}</span></td><td>${esc(c.email)}</td><td>${(c.mods || []).map(m => `<span class="mod">${MOD[m]}</span>`).join('')}</td><td class="r">${+c.sal || 0}</td><td class="nw">${esc(respNom(c))}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">Aucun client pour le moment.</p>'}</div>`;
  },
  fiche() {
    const c = C(selClient); const invs = L('invites').filter(i => i.clientId === c.id); const us = L('users').filter(u => u.clientId === c.id);
    return `<button class="back" data-v="clients">← Clients</button><div class="head"><div><h1>${esc(c.nom)}</h1><p class="sub">${domb(c.dom)} · Responsable : ${esc(respNom(c))}</p></div>${isAdmin() ? `<button class="btn sm del" id="delc">Supprimer le client</button>` : ''}</div>
    <div class="grid2"><div><div class="card"><h2>Profil</h2><dl class="dl"><dt>ICE</dt><dd>${esc(c.ice)}</dd><dt>Email général</dt><dd>${esc(c.email)}</dd><dt>Ville</dt><dd>${esc(c.ville)}</dd><dt>Périodicité</dt><dd>Mensuelle</dd><dt>Salariés</dt><dd>${+c.sal || 0}</dd><dt>Modules</dt><dd>${(c.mods || []).map(m => MOD[m]).join(', ')}</dd></dl></div>
    <div class="card"><h2>Personnes de contact</h2>${(c.contacts || []).map((x, i) => `<div class="contact"><strong>${esc(x.nom)}</strong> <span class="badge">${esc(x.fn)}${i === 0 ? ' · destinataire des emails' : ''}</span><br>${esc(x.email)} · <span class="nw">${esc(x.tel)}</span></div>`).join('') || '<p class="empty">Aucun contact.</p>'}
    <form id="ctf" class="row" style="margin-top:10px"><input id="ctn" placeholder="Nom" required><input id="ctfn" placeholder="Fonction"><input id="cte" type="email" placeholder="Email" required><input id="ctt" placeholder="Téléphone"><button class="btn">Ajouter</button></form></div>
    ${isAdmin() ? `<div class="card"><h2>Accès client à E-cabinet</h2>${us.map(u => `<p>✓ ${esc(u.nom)} <span class="badge">${esc(u.email)}</span></p>`).join('')}${invs.filter(i => !us.some(u => u.email.toLowerCase() === i.id)).map(i => `<p>✉ ${esc(i.nom)} <span class="badge">${esc(i.id)} · invitation en attente</span></p>`).join('')}
    <form id="icf" class="row" style="margin-top:8px"><input id="icn" placeholder="Nom" required><input id="ice" type="email" placeholder="Email" required><button class="btn pri">Inviter</button></form><p class="sub" style="font-size:13px">Un email d'invitation avec mot de passe temporaire s'ouvre ; la personne voit uniquement les dossiers de ${esc(c.nom)}.</p></div>` : ''}</div>
    <div class="card"><h2>Échéances</h2>${ech(E().filter(e => e.clientId === c.id), { noClient: true })}</div></div>`;
  },
  detail() {
    const e = E().find(x => x.id === sel); if (!e) return '<p class="empty">Échéance introuvable.</p>';
    const back = prof.role === 'client' ? 'home' : 'dash'; const docs = L('documents').filter(d => d.echeanceId === e.id);
    return `<button class="back" data-v="${back}">← Retour</button><div class="head"><div><h1>${esc(e.nom)}</h1><p class="sub">${esc(C(e.clientId).nom)} · ${esc(e.periodeLabel || '')} · limite le ${fd(e.lim)}</p></div><div class="row">${chip(e.statut)}${isStaff() ? `<button class="btn pri" data-mail="${e.id}">✉ Générer l'email</button>` : ''}</div></div>
    <div class="grid2"><div class="card"><h2>Pièces demandées</h2><div class="pieces">${(e.pieces || []).map((p, i) => isStaff() ? `<label><input type="checkbox" data-p="${i}" ${p.recu ? 'checked' : ''}> ${esc(p.nom)}</label>` : `<label>${p.recu ? '✓' : '○'} ${esc(p.nom)} ${p.recu ? '' : `<label class="btn sm">Déposer<input type="file" data-up="${i}" hidden></label>`}</label>`).join('')}</div>
    ${isStaff() ? `<p class="row" style="margin-top:14px"><label for="st">Statut</label><select id="st">${Object.keys(ST).map(s => `<option value="${s}" ${s === e.statut ? 'selected' : ''}>${ST[s]}</option>`).join('')}</select></p>` : ''}
    <h2 style="margin-top:16px">Documents</h2>${docs.length ? docs.map(x => `<p>📄 <button class="link" data-dl="${x.id}">${esc(x.nom)}</button> <span class="badge">${x.par === 'cabinet' ? 'déposé par le cabinet' : 'déposé par le client'}</span></p>`).join('') : '<p class="empty">Aucun document.</p>'}
    <label class="btn">${isStaff() ? 'Déposer un livrable' : 'Ajouter un fichier'}<input type="file" id="file" hidden></label><p class="sub" style="font-size:13px">Fichiers jusqu'à 700 Ko (PDF, image, Excel…).</p></div>
    <div class="card"><h2>Discussion</h2>${(e.msgs || []).map(m => `<div class="msg ${(m.de === 'Cabinet') === isStaff() ? 'me' : ''}"><small>${esc(m.de)}${m.par ? ' · ' + esc(m.par) : ''}</small>${esc(m.t)}</div>`).join('') || '<p class="empty">Pas encore de message.</p>'}
    <form id="mf" class="row"><input id="mt" placeholder="Écrire un message" style="flex:1"><button class="btn pri">Envoyer</button></form></div></div>`;
  },
  report() {
    const l = E(), cl = clients(); const doms = [...new Set(cl.map(c => c.dom || 'Autre'))];
    if (!l.length) return `<div class="head"><div><h1>Reporting</h1></div></div><p class="empty">Le reporting apparaîtra dès que des échéances seront générées.</p>`;
    const row = dm => { const ids = cl.filter(c => (c.dom || 'Autre') === dm).map(c => c.id); const es = l.filter(e => ids.includes(e.clientId)); const tot = es.length || 1; const parts = ['deposee', 'cloturee', 'recues', 'traitement', 'attente', 'retard'].map(s => [s, es.filter(e => e.statut === s).length]);
      return `<p><span>${domb(dm)}<br><span class="badge">${ids.length} client(s)</span></span><span class="track">${parts.map(([s, n]) => n ? `<i style="width:${n / tot * 100}%;background:${SC[s]}" title="${ST[s]} : ${n}"></i>` : '').join('')}</span><span class="r nw">${Math.round(es.filter(e => ['deposee', 'cloturee', 'recues', 'traitement'].includes(e.statut)).length / tot * 100)} %</span></p>`; };
    const worst = doms.map(dm => { const ids = cl.filter(c => (c.dom || 'Autre') === dm).map(c => c.id); return [dm, l.filter(e => ids.includes(e.clientId) && ['retard', 'attente'].includes(e.statut)).length]; }).sort((a, b) => b[1] - a[1])[0];
    const urow = u => { const ids = cl.filter(c => c.resp === u.id).map(c => c.id); const es = l.filter(e => ids.includes(e.clientId)); const r = es.filter(e => e.statut === 'retard').length; return `<tr><td>${esc(u.nom)}</td><td class="r">${ids.length}</td><td class="r">${es.length}</td><td class="r">${es.filter(e => !['deposee', 'cloturee'].includes(e.statut)).length}</td><td class="r" style="color:${r ? 'var(--red)' : 'inherit'}">${r}</td></tr>`; };
    return `<div class="head"><div><h1>${worst && worst[1] ? `${esc(worst[0])} : le domaine qui bloque le plus` : 'Tous les domaines sont à jour'}</h1><p class="sub">Avancement des échéances par domaine d'activité.</p></div></div>
    <div class="card bars"><h2>Par domaine d'activité</h2>${doms.map(row).join('')}<div class="legend" style="margin:6px 0 0">${['deposee', 'recues', 'traitement', 'attente', 'retard'].map(s => `<span><i style="background:${SC[s]}"></i>${ST[s]}</span>`).join('')}</div></div>
    ${isAdmin() ? `<div class="card"><h2>Charge par collaborateur</h2><div class="scroll"><table><thead><tr><th>Collaborateur</th><th class="r">Clients</th><th class="r">Échéances</th><th class="r">Ouvertes</th><th class="r">En retard</th></tr></thead><tbody>${staffUsers().map(urow).join('')}</tbody></table></div></div>` : ''}`;
  },
  io() {
    const cl = clients(); const W = expData();
    return `<div class="head"><div><h1>Importer / Exporter</h1><p class="sub">Pour échanger avec Excel, Sage, Khabir, Cegid ou EBP sans ressaisie.</p></div></div>
    <div class="tabs"><button data-io="exp" aria-pressed="${!importMode}">Exporter</button>${isAdmin() ? `<button data-io="imp" aria-pressed="${importMode}">Importer des clients</button>` : ''}</div>
    ${importMode && isAdmin() ? `<div class="steps"><div class="step"><p><b>1</b>Téléchargez le modèle Excel et remplissez-le.</p><button class="btn" id="tpl" style="width:100%;margin-top:8px">⬇ Modèle Excel</button></div>
    <div class="step"><p><b>2</b>Choisissez votre fichier Excel.</p><input type="file" id="csv" accept=".xlsx,.xls,.csv,.txt"></div>
    <div class="step"><p><b>3</b>Vérifiez l'aperçu, puis validez.</p></div></div>
    <div class="card"><textarea id="csvt" placeholder="Ou collez ici : Raison sociale;ICE;Domaine;Email;Salariés"></textarea><p><button class="btn" id="prev">Voir l'aperçu</button></p>${impRows.length ? `<div class="scroll"><table><thead><tr><th>Raison sociale</th><th>ICE</th><th>Domaine</th><th>Email</th><th class="r">Salariés</th></tr></thead><tbody>${impRows.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td>${esc(r[3])}</td><td class="r">${esc(r[4])}</td></tr>`).join('')}</tbody></table></div><p><button class="btn pri" id="imp">Importer ces ${impRows.length} clients</button></p>` : ''}</div>`
    : `<div class="steps"><div class="step"><p><b>1</b>Quel client ?</p><select id="expc"><option value="0">Tous les clients</option>${cl.map(c => `<option value="${c.id}" ${c.id === expC ? 'selected' : ''}>${esc(c.nom)}</option>`).join('')}</select></div>
    <div class="step"><p><b>2</b>Quelles données ?</p><select id="expw"><option value="ech" ${expW === 'ech' ? 'selected' : ''}>Échéances et statuts</option><option value="manq" ${expW === 'manq' ? 'selected' : ''}>Pièces manquantes</option><option value="cl" ${expW === 'cl' ? 'selected' : ''}>Fiche clients</option><option value="fact" ${expW === 'fact' ? 'selected' : ''}>Factures</option></select></div>
    <div class="step"><p><b>3</b>Téléchargez le fichier Excel.</p><button class="btn pri" id="xls" style="width:100%;margin-top:8px" ${W[2].length ? '' : 'disabled'}>⬇ Télécharger l'Excel (${W[2].length} ligne${W[2].length > 1 ? 's' : ''})</button></div></div>
    <div class="card"><h2>Aperçu : ${W[0]}</h2>${W[2].length ? `<div class="scroll"><table><thead><tr>${W[1].map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${W[2].slice(0, 200).map(r => `<tr>${r.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="empty">Rien à exporter pour ce choix.</p>'}</div>`}`;
  },
  fact() {
    const l = invoices(); const sum = f => l.filter(f).reduce((a, i) => a + tot(i).ttc, 0);
    const form = draft ? `<div class="card"><h2>Nouvelle facture</h2>
    <p class="row"><label for="dc">Client</label><select id="dc">${clients().map(c => `<option value="${c.id}" ${c.id === draft.clientId ? 'selected' : ''}>${esc(c.nom)}</option>`).join('')}</select><label for="de">Échéance</label><select id="de"><option value="30" ${draft.days === 30 ? 'selected' : ''}>30 jours</option><option value="15" ${draft.days === 15 ? 'selected' : ''}>15 jours</option><option value="0" ${draft.days === 0 ? 'selected' : ''}>À réception</option></select></p>
    <div class="scroll lines"><table><thead><tr><th>Désignation</th><th style="width:6em">Qté</th><th style="width:9em">PU HT (DH)</th><th class="r">Total HT</th><th></th></tr></thead><tbody>${draft.lignes.map((x, k) => `<tr><td><input data-ld="${k}" value="${esc(x.des)}"></td><td><input type="number" min="0" data-lq="${k}" value="${x.q}"></td><td><input type="number" min="0" step="0.01" data-lp="${k}" value="${x.pu}"></td><td class="r nw">${fmt(x.q * x.pu)}</td><td><button class="btn sm del" data-lrm="${k}" aria-label="Supprimer la ligne">✕</button></td></tr>`).join('')}</tbody></table></div>
    <p class="row"><button class="btn sm" id="ladd">+ Ajouter une ligne</button></p>
    <p class="r">Total HT <strong class="nw">${fmt(tot(draft).ht)}</strong> · TVA 20 % <strong class="nw">${fmt(tot(draft).tva)}</strong> · TTC <strong class="nw">${fmt(tot(draft).ttc)}</strong></p>
    <p class="row" style="justify-content:flex-end"><button class="btn" id="dcancel">Annuler</button><button class="btn" id="dsave">Enregistrer en brouillon</button><button class="btn pri" id="dsend">Créer et envoyer</button></p></div>` : '';
    return `<div class="head"><div><h1>Facturation des honoraires</h1><p class="sub">${l.filter(i => invSt(i) === 'retard').length} facture(s) impayée(s) en retard</p></div>${draft || !clients().length ? '' : '<button class="btn pri" id="dnew">Nouvelle facture</button>'}</div>
    <div class="kpis"><div class="kpi"><strong>${fmt(sum(i => i.statut !== 'brouillon'))}</strong><span>Facturé TTC</span></div><div class="kpi"><strong>${fmt(sum(i => i.statut === 'payee'))}</strong><span>Encaissé</span></div><div class="kpi"><strong>${fmt(sum(i => invSt(i) === 'envoyee'))}</strong><span>En attente, dans les délais</span></div><div class="kpi alert"><strong>${fmt(sum(i => invSt(i) === 'retard'))}</strong><span>Impayé en retard</span></div></div>
    ${form}<div class="card">${l.length ? `<div class="scroll"><table><thead><tr><th>N°</th><th>Client</th><th>Date</th><th>Échéance</th><th class="r">TTC</th><th>Statut</th><th></th></tr></thead><tbody>${[...l].sort((a, b) => b.date - a.date || (b.num || '').localeCompare(a.num || '')).map(i => `<tr class="click" data-inv="${i.id}"><td class="nw">${esc(i.num)}</td><td>${esc(C(i.clientId).nom)}</td><td class="nw">${fd(i.date)}</td><td class="nw">${fd(i.ech)}</td><td class="r nw">${fmt(tot(i).ttc)}</td><td><span class="chip ${IST[invSt(i)][1]}">${IST[invSt(i)][0]}</span></td><td><button class="btn sm" data-imail="${i.id}">✉ Email</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">Aucune facture pour le moment.</p>'}</div>
    <p class="sub" style="font-size:13px">Prix, mentions et TVA à vérifier par le cabinet. Les informations du cabinet (ICE, IF, RC, adresse) sont renseignées par E-cabinet.</p>`;
  },
  rh() {
    const cl = clients(); if (!rhC || !cl.find(c => c.id === rhC)) rhC = cl[0]?.id;
    if (!cl.length) return `<div class="head"><div><h1>Documents RH</h1></div></div><p class="empty">Ajoutez d'abord un client.</p>`;
    const sal = salaries().filter(s => s.clientId === rhC); const ms = L('modelesRH').sort((a, b) => a.nom.localeCompare(b.nom)); const m = ms.find(x => x.id === rhM) || ms[0];
    const tabs = `<div class="tabs"><button data-rht="gen" aria-pressed="${rhTab === 'gen'}">Générer des documents</button><button data-rht="sal" aria-pressed="${rhTab === 'sal'}">Salariés</button>${isAdmin() ? `<button data-rht="mod" aria-pressed="${rhTab === 'mod'}">Modèles</button>` : ''}</div>`;
    const csel = `<select id="rhc">${cl.map(c => `<option value="${c.id}" ${c.id === rhC ? 'selected' : ''}>${esc(c.nom)}</option>`).join('')}</select>`;
    const nSel = rhSel.filter(id => sal.some(s => s.id === id)).length; let body = '';
    if (rhTab === 'gen') body = `<div class="steps"><div class="step"><p><b>1</b>Client</p>${csel}</div><div class="step"><p><b>2</b>Modèle</p><select id="rhm">${ms.map(x => `<option value="${x.id}" ${x.id === m?.id ? 'selected' : ''}>${esc(x.nom)}</option>`).join('')}</select></div>
    <div class="step"><p><b>3</b>Salariés <button class="btn sm" id="rsall" style="float:right">Tous</button></p>${sal.length ? sal.map(s => `<label class="chk" style="display:flex;margin-top:6px"><input type="checkbox" data-rs="${s.id}" ${rhSel.includes(s.id) ? 'checked' : ''}>${esc(s.nom)}</label>`).join('') : '<p class="empty">Aucun salarié : importez la liste dans l\'onglet Salariés.</p>'}</div></div>
    <p class="row"><button class="btn pri" id="gen" ${nSel && m ? '' : 'disabled'}>Générer ${nSel} document(s)</button><span class="sub">Les informations viennent de la fiche salarié et de la fiche client.</span></p>
    ${rhOut.length ? `<div class="head" style="margin-top:20px"><div><h2>${rhOut.length} document(s) prêt(s)</h2><p class="sub">Cliquez dans un document pour le modifier avant de l'envoyer.</p></div><button class="btn pri" id="push">Déposer dans l'espace du client</button></div>${rhOut.map((o, k) => `<p class="row"><strong>${esc(o.titre)}</strong><button class="btn sm" data-cpd="${k}">Copier</button></p><div class="paper" contenteditable="true" id="doc${k}">${esc(o.txt)}</div>`).join('')}` : ''}`;
    else if (rhTab === 'sal') body = `<p class="row"><label for="rhc">Client</label>${csel}</p><div class="card"><h2>Salariés de ${esc(C(rhC).nom)}</h2>${sal.length ? `<div class="scroll"><table><thead><tr><th>Nom</th><th>CIN</th><th>Poste</th><th>Embauche</th><th>Contrat</th><th class="r">Salaire brut</th><th>CNSS</th><th></th></tr></thead><tbody>${sal.map(s => `<tr><td>${esc(s.nom)}</td><td>${esc(s.cin)}</td><td>${esc(s.poste)}</td><td class="nw">${s.emb.toLocaleDateString('fr-FR')}</td><td>${esc(s.contrat)}</td><td class="r nw">${fmt(+s.sal || 0)}</td><td>${esc(s.cnss)}</td><td><button class="btn sm del" data-srm="${s.id}" aria-label="Supprimer">✕</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">Aucun salarié pour ce client.</p>'}</div>
    <div class="card"><h2>Importer la liste des salariés</h2><p class="sub">Colonnes : Nom ; CIN ; Poste ; Date d'embauche (jj/mm/aaaa) ; Salaire brut ; N° CNSS ; Contrat</p><p class="row"><button class="btn" id="stpl">⬇ Modèle Excel</button><input type="file" id="scsv" accept=".xlsx,.xls,.csv,.txt"></p><textarea id="stxt" placeholder="Ou collez les lignes ici"></textarea><p><button class="btn" id="sprev">Voir l'aperçu</button></p>${salImp.length ? `<div class="scroll"><table><thead><tr><th>Nom</th><th>CIN</th><th>Poste</th><th>Embauche</th><th class="r">Salaire</th><th>CNSS</th><th>Contrat</th></tr></thead><tbody>${salImp.map(r => `<tr>${r.slice(0, 7).map((x, k) => `<td class="${k === 4 ? 'r' : ''}">${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p><button class="btn pri" id="simp">Importer ces ${salImp.length} salariés</button></p>` : ''}</div>`;
    else { const me2 = ms.find(x => x.id === mEdit) || ms[0]; body = me2 ? `<div class="grid2"><div class="card"><h2>Modèles</h2>${ms.map(x => `<p><button class="btn ${x.id === me2.id ? 'pri' : ''}" data-med="${x.id}" style="width:100%;justify-content:flex-start">${esc(x.nom)}</button></p>`).join('')}<button class="btn" id="mnew">+ Nouveau modèle</button><p class="sub" style="font-size:13px">Modèles de départ, à faire valider par le cabinet avant usage.</p></div>
    <div class="card"><h2>Modifier le modèle</h2><p><input id="mname" value="${esc(me2.nom)}" style="width:100%"></p><p class="sub">Cliquez sur un champ pour l'insérer.</p><div>${TOK.map(k => `<button class="tok" data-tok="${k}">{${k}}</button>`).join('')}</div><textarea id="mtxt" style="min-height:320px">${esc(me2.txt)}</textarea><p class="row"><button class="btn pri" id="msave" data-id="${me2.id}">Enregistrer</button><button class="btn del" id="mdel" data-id="${me2.id}">Supprimer</button></p></div></div>` : '<p class="empty">Chargement des modèles…</p>'; }
    return `<div class="head"><div><h1>Documents RH</h1><p class="sub">Attestations et contrats générés à partir de la liste des salariés.</p></div></div>${tabs}${body}`;
  },
  params() {
    const c = L('cab')[0] || cab; const us = L('users'); const pend = L('invites').filter(i => !us.some(u => u.email.toLowerCase() === i.id) && i.role !== 'client'); const cl = clients();
    return `<div class="head"><div><h1>Paramètres du cabinet</h1><p class="sub">Réservé à l'admin du cabinet</p></div></div>
    <div class="card"><h2>Identité du cabinet</h2><div class="row" style="margin-bottom:10px"><span class="mark" style="background:${esc(c.color)}">${initials(c.nom)}</span><strong>${esc(c.nom)}</strong><span class="badge">ICE ${esc(c.ice)} · IF ${esc(c.if)} · RC ${esc(c.rc)}</span></div><div class="lock">🔒 Le nom, la couleur et les informations légales sont gérés par E-cabinet. Pour un changement, contactez le support.</div></div>
    <div class="card"><h2>Collaborateurs et droits d'accès</h2><div class="scroll"><table><thead><tr><th>Nom</th><th>Rôle</th><th>Peut voir</th><th></th></tr></thead><tbody>${us.filter(u => u.role !== 'client').map(u => { const self = u.id === user.uid; return `<tr><td>${esc(u.nom)}<br><span class="badge">${esc(u.email)}</span></td>
    <td><select data-role="${u.id}" ${self ? 'disabled' : ''}><option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option><option value="collab" ${u.role === 'collab' ? 'selected' : ''}>Collaborateur</option></select></td>
    <td>${u.role === 'admin' ? 'Tous les clients' : `<select data-acc="${u.id}"><option value="tous" ${u.acces === 'tous' ? 'selected' : ''}>Tous les clients</option><option value="selection" ${u.acces === 'selection' ? 'selected' : ''}>Clients choisis</option></select>${u.acces === 'selection' ? `<div style="margin-top:6px">${cl.map(x => `<label class="chk"><input type="checkbox" data-uc="${u.id}|${x.id}" ${(u.clientIds || []).includes(x.id) ? 'checked' : ''}>${esc(x.nom)}</label>`).join('')}</div>` : ''}`}</td>
    <td>${self ? '<span class="badge">Vous</span>' : `<button class="btn sm del" data-rm="${u.id}">Retirer l'accès</button>`}</td></tr>`; }).join('')}
    ${pend.map(i => `<tr><td>${esc(i.nom)}<br><span class="badge">${esc(i.id)}</span></td><td>${i.role === 'admin' ? 'Admin' : 'Collaborateur'}</td><td><span class="chip s-attente">Invitation en attente</span></td><td><button class="btn sm del" data-irm="${esc(i.id)}">Annuler</button></td></tr>`).join('')}</tbody></table></div>
    <h3 style="margin:16px 0 8px">Inviter un collaborateur</h3><form id="uf" class="row"><input id="un" placeholder="Nom complet" required><input id="ue" type="email" placeholder="Email" required><select id="ur"><option value="collab">Collaborateur</option><option value="admin">Admin</option></select><select id="ua"><option value="tous">Voit tous les clients</option><option value="selection">Clients choisis ensuite</option></select><button class="btn pri">Inviter</button></form>
    <p class="sub" style="font-size:13px">Le compte est créé avec un mot de passe temporaire et un email d'invitation prêt à envoyer s'ouvre. La personne confirme son email puis choisit son mot de passe à la première connexion.</p></div>
    <div class="card"><h2>Modèles d'échéances mensuelles</h2><p class="sub">Indiquez le jour limite de chaque échéance dans le mois. Les échéances sont générées pour chaque client selon ses modules.</p><div class="scroll"><table><thead><tr><th>Échéance</th><th>Module</th><th>Jour limite</th><th>Pièces demandées (séparées par « ; »)</th><th></th></tr></thead><tbody>${L('modelesEch').sort((a, b) => a.nom.localeCompare(b.nom)).map(m => `<tr><td><input data-men="${m.id}" value="${esc(m.nom)}"></td><td><select data-mem="${m.id}">${Object.entries(MOD).map(([k, v]) => `<option value="${k}" ${m.mod === k ? 'selected' : ''}>${v}</option>`).join('')}</select></td><td><input type="number" min="1" max="31" style="width:5em" data-mej="${m.id}" value="${m.jour || ''}" placeholder="?"></td><td><input data-mep="${m.id}" value="${esc((m.pieces || []).join(' ; '))}" style="width:100%"></td><td><button class="btn sm del" data-merm="${m.id}" aria-label="Supprimer">✕</button></td></tr>`).join('')}</tbody></table></div><p><button class="btn" id="meadd">+ Ajouter un modèle</button></p></div>`;
  },
  home() {
    const l = E(); const todo = l.filter(e => (e.pieces || []).some(p => !p.recu)); const c = C(prof.clientId);
    return `<div class="head"><div><h1>Bonjour ${esc((prof.nom || '').split(' ')[0])}</h1><p class="sub">${esc(c.nom)} · ${todo.length ? todo.length + ' échéance(s) attendent vos pièces' : 'tout est à jour'}</p></div></div>
    <div class="card"><h2>À déposer</h2>${todo.length ? todo.map(e => `<p class="row"><strong>${esc(e.nom)}</strong> <span class="sub">avant le ${fd(e.lim)} · ${(e.pieces || []).filter(p => !p.recu).map(p => esc(p.nom)).join(', ')}</span> <button class="btn pri sm" data-e="${e.id}">Déposer</button></p>`).join('') : '<p class="empty">Tout est à jour, merci.</p>'}</div>
    <div class="card"><h2>Suivi de vos dossiers</h2>${ech(l, { noClient: true })}</div>`;
  },
  docs() {
    const inv = invoices(); const d = L('documents').sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    return `<div class="head"><div><h1>Mes documents</h1></div></div>
    <div class="card"><h2>Factures du cabinet</h2>${inv.length ? `<div class="scroll"><table><tbody>${inv.map(i => `<tr class="click" data-inv="${i.id}"><td class="nw">${esc(i.num)}</td><td class="nw">${fd(i.date)}</td><td class="r nw">${fmt(tot(i).ttc)}</td><td><span class="chip ${IST[invSt(i)][1]}">${IST[invSt(i)][0]}</span></td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">Aucune facture.</p>'}</div>
    <div class="card"><h2>Documents</h2>${d.length ? d.map(x => `<p>📄 <button class="link" data-dl="${x.id}">${esc(x.nom)}</button> <span class="badge">${x.par === 'cabinet' ? 'du cabinet' : 'envoyé par vous'}${x.date ? ' · ' + pd(x.date).toLocaleDateString('fr-FR') : ''}</span></p>`).join('') : '<p class="empty">Les bulletins, déclarations et documents du cabinet apparaîtront ici.</p>'}</div>`;
  },
  msgs() {
    const l = E().filter(e => (e.msgs || []).length);
    return `<div class="head"><div><h1>Messages</h1></div></div>${l.map(e => `<div class="card"><h2>${esc(e.nom)}</h2>${e.msgs.map(m => `<div class="msg ${m.de === 'Client' ? 'me' : ''}"><small>${esc(m.de)}</small>${esc(m.t)}</div>`).join('')}<button class="btn" data-e="${e.id}">Répondre</button></div>`).join('') || '<p class="empty">Aucun message.</p>'}`;
  },
  cabs() {
    const cs = L('cabinets').sort((a, b) => (a.nom || '').localeCompare(b.nom || '')); const n = s => cs.filter(c => c.etat === s).length;
    const ed = editCab ? (editCab === 'new' ? { nom: '', ville: '', contactNom: '', contactEmail: '', plan: 'Essentiel', color: '#1f5fd1', ice: '', if: '', rc: '', adresse: '', tel: '' } : cs.find(c => c.id === editCab)) : null;
    const F = (k, l, t = 'text') => `<label>${l}<input id="cf_${k}" type="${t}" value="${esc(ed[k] ?? '')}"></label>`;
    const hasDemo = cs.some(c => c.demo);
    return `<div class="head"><div><h1>Cabinets</h1><p class="sub">${n('actif')} actif(s) · ${n('demande') + n('paye')} en attente de validation</p></div><div class="row">${hasDemo ? '' : '<button class="btn" id="cdemo">Créer le cabinet de démonstration</button>'}<button class="btn pri" id="cnew">Nouveau cabinet</button></div></div>
    ${hasDemo ? '' : `<div class="card" id="demoform" hidden><h2>Cabinet de démonstration</h2><p class="sub">Un cabinet « Cabinet Démo » actif est créé, avec un compte admin (mot de passe temporaire) pour l'email ci-dessous. Astuce : utilisez <strong>haitamito2014+demo@gmail.com</strong>, qui arrive dans votre boîte Gmail mais compte comme un autre compte.</p><form id="dmf" class="row"><input id="dme" type="email" value="haitamito2014+demo@gmail.com" required style="min-width:18em"><button class="btn pri">Créer</button></form></div>`}
    <div class="steps"><div class="step"><p><b>1</b>Demande reçue</p><p class="sub">Vous créez la fiche du cabinet.</p></div><div class="step"><p><b>2</b>Paiement reçu</p><p class="sub">Vous confirmez le règlement.</p></div><div class="step"><p><b>3</b>Validation</p><p class="sub">Vous activez : l'admin du cabinet reçoit son invitation.</p></div></div>
    ${ed ? `<div class="card"><h2>${editCab === 'new' ? 'Nouveau cabinet' : 'Modifier : ' + esc(ed.nom)}</h2><form id="cf"><div class="f2">${F('nom', 'Nom du cabinet')}${F('ville', 'Ville')}${F('contactNom', "Nom de l'admin du cabinet")}${F('contactEmail', "Email de l'admin", 'email')}<label>Formule<select id="cf_plan">${PLANS.map(p => `<option ${ed.plan === p ? 'selected' : ''}>${p}</option>`).join('')}</select></label><label>Couleur<input id="cf_color" type="color" value="${esc(ed.color || '#1f5fd1')}"></label>${F('ice', 'ICE')}${F('if', 'IF')}${F('rc', 'RC')}${F('adresse', 'Adresse')}${F('tel', 'Téléphone')}</div><p class="row" style="margin-top:12px"><button type="button" class="btn" id="ccancel">Annuler</button><button class="btn pri">Enregistrer</button></p></form></div>` : ''}
    <div class="card">${cs.length ? `<div class="scroll"><table><thead><tr><th>Cabinet</th><th>Admin</th><th>Formule</th><th>Statut</th><th>Action</th></tr></thead><tbody>${cs.map(c => `<tr><td><span class="row"><span class="mark" style="background:${esc(c.color)};width:28px;height:28px;font-size:12px">${initials(c.nom)}</span>${esc(c.nom)}</span><span class="badge">${esc(c.ville)}</span></td><td>${esc(c.contactNom)}<br><span class="badge">${esc(c.contactEmail)}</span>${c.etat === 'actif' ? (L('invites').some(i => i.id === (c.contactEmail || '').toLowerCase() && i.cabinetId === c.id) ? '<br><span class="badge">✓ Invitation admin active</span>' : `<br><button class="link" data-reinv="${c.id}">Créer l'invitation admin</button>`) : ''}</td><td>${esc(c.plan)}</td><td><span class="chip ${ETAT[c.etat]?.[1]}">${ETAT[c.etat]?.[0]}</span>${c.demo ? ' <span class="mod">Démo</span>' : ''}</td>
    <td class="nw">${{ demande: `<button class="btn sm" data-pay="${c.id}">Paiement reçu</button>`, paye: `<button class="btn sm pri" data-val="${c.id}">Valider et activer</button>`, actif: `<button class="btn sm del" data-sus="${c.id}">Suspendre</button>`, suspendu: `<button class="btn sm" data-sus="${c.id}">Réactiver</button>` }[c.etat] || ''} <button class="btn sm" data-edit="${c.id}">Modifier</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">Aucun cabinet. Créez le premier avec « Nouveau cabinet ».</p>'}</div>
    <p class="sub" style="font-size:13px">À l'activation, le compte de l'admin est créé avec un mot de passe temporaire et l'email d'invitation s'ouvre, prêt à envoyer depuis Gmail ou Outlook.</p>`;
  }
};

/* ---------- Emails ---------- */
function mail(e) {
  const c = C(e.clientId), ct = c.contacts?.[0] || { nom: '', email: c.email || '' }, manq = (e.pieces || []).filter(p => !p.recu).map(p => p.nom); const civ = (ct.nom || '').split(' ')[0] || 'Madame, Monsieur'; const sig = `${prof.nom}\n${(L('cab')[0] || cab).nom}`; const per = e.periodeLabel || PREV; let su, b;
  if (['attente', 'retard'].includes(e.statut) && manq.length) { const late = e.statut === 'retard'; su = `${late ? 'Relance urgente' : 'Pièces à transmettre'} : ${e.nom} de ${per} – ${c.nom}`; b = `Bonjour ${civ},\n\n${late ? `La date limite du ${fd(e.lim)} pour la ${e.nom.toLowerCase()} de ${per} est dépassée, et nous n'avons pas encore reçu toutes les pièces nécessaires.\n\nPièces manquantes :` : `Pour préparer la ${e.nom.toLowerCase()} de ${per}, dont la date limite est le ${fd(e.lim)}, nous avons besoin des pièces suivantes :`}\n\n${manq.map(p => '- ' + p).join('\n')}\n\nVous pouvez les déposer directement sur votre espace E-cabinet, ou nous les envoyer en réponse à cet email.\n\n${late ? "Merci de nous les transmettre dès aujourd'hui afin de limiter les pénalités de retard." : 'Merci de nous les transmettre au plus tard 3 jours avant la date limite.'}\n\nBien cordialement,\n\n${sig}`; }
  else if (['recues', 'traitement'].includes(e.statut)) { su = `Bien reçu : ${e.nom} de ${per} – ${c.nom}`; b = `Bonjour ${civ},\n\nNous avons bien reçu toutes les pièces pour la ${e.nom.toLowerCase()} de ${per}. Le dossier est en cours de traitement et sera finalisé avant le ${fd(e.lim)}.\n\nVous serez notifié dès que le document sera disponible sur votre espace E-cabinet.\n\nBien cordialement,\n\n${sig}`; }
  else { su = `${e.nom} de ${per} déposée – ${c.nom}`; b = `Bonjour ${civ},\n\nNous vous confirmons que la ${e.nom.toLowerCase()} de ${per} a bien été déposée. Le justificatif est disponible sur votre espace E-cabinet, rubrique « Mes documents ».\n\nN'hésitez pas à revenir vers nous pour toute question.\n\nBien cordialement,\n\n${sig}`; }
  return { to: ct.email || c.email || '', cc: (c.contacts || []).slice(1).map(x => x.email).filter(Boolean).join(', '), su, b };
}
function invMail(i) {
  const c = C(i.clientId), ct = c.contacts?.[0] || { nom: '', email: c.email || '' }, t = tot(i), late = invSt(i) === 'retard'; const cn = (L('cab')[0] || cab).nom;
  return { to: ct.email || c.email || '', cc: (c.contacts || []).slice(1).map(x => x.email).filter(Boolean).join(', '), su: `${late ? 'Rappel : facture impayée' : 'Facture'} ${i.num} – ${cn}`, b: `Bonjour ${(ct.nom || '').split(' ')[0] || 'Madame, Monsieur'},\n\n${late ? `Sauf erreur de notre part, la facture ${i.num} du ${fdl(i.date)}, d'un montant de ${fmt(t.ttc)} TTC, arrivée à échéance le ${fdl(i.ech)}, reste impayée à ce jour.\n\nNous vous remercions de bien vouloir procéder à son règlement dans les meilleurs délais. Notre RIB figure en pièce jointe.` : `Veuillez trouver ci-joint notre facture ${i.num} du ${fdl(i.date)}, d'un montant de ${fmt(t.ttc)} TTC, payable au plus tard le ${fdl(i.ech)}.\n\nVous la retrouverez également dans votre espace E-cabinet, rubrique « Mes documents ». Notre RIB figure en pièce jointe.`}\n\nBien cordialement,\n\n${prof.nom}\n${cn}` };
}
function showMail(m) {
  const q = encodeURIComponent;
  const gm = `https://mail.google.com/mail/?view=cm&fs=1&to=${q(m.to)}&cc=${q(m.cc)}&su=${q(m.su)}&body=${q(m.b)}`;
  const ol = `https://outlook.office.com/mail/deeplink/compose?to=${q(m.to)}&cc=${q(m.cc)}&subject=${q(m.su)}&body=${q(m.b)}`;
  const mt = `mailto:${m.to}?cc=${q(m.cc)}&subject=${q(m.su)}&body=${q(m.b)}`;
  $('modal').innerHTML = `<div class="modal" id="mbg"><div class="mbox" role="dialog" aria-label="Email prêt"><div class="head"><h2>Email prêt à envoyer</h2><button class="btn sm" id="mclose">Fermer</button></div>
  <div class="f"><label>À</label><input id="mto" value="${esc(m.to)}"></div><div class="f"><label>Cc</label><input id="mcc" value="${esc(m.cc)}"></div><div class="f"><label>Objet</label><input id="msu" value="${esc(m.su)}"></div><textarea id="mbody">${esc(m.b)}</textarea>
  <p class="row" style="margin-top:12px"><a class="btn pri" target="_blank" rel="noopener" href="${esc(gm)}">Ouvrir dans Gmail</a><a class="btn pri" target="_blank" rel="noopener" href="${esc(ol)}">Ouvrir dans Outlook</a><a class="btn" href="${esc(mt)}">Outlook bureau</a><button class="btn" id="mcopy">Copier le mail</button></p></div></div>`;
}
function paperInv(i) {
  const c = C(i.clientId), t = tot(i), k = L('cab')[0] || cab;
  return `<div class="paper inv"><div class="pt"><div><span class="mark" style="background:${esc(k.color)};margin-bottom:8px">${initials(k.nom)}</span><strong>${esc(k.nom)}</strong><br>${esc(k.adresse)}<br>${k.tel ? 'Tél. ' + esc(k.tel) : ''}</div><div style="text-align:right"><h3>Facture ${esc(i.num)}</h3>Date : ${fdl(i.date)}<br>Échéance : ${fdl(i.ech)}</div></div>
  <div style="margin-bottom:18px"><strong>Facturé à</strong><br>${esc(c.nom)}<br>ICE : ${esc(c.ice)}<br>${esc(c.ville)}</div>
  <div class="scroll"><table><thead><tr><th>Désignation</th><th class="r">Qté</th><th class="r">PU HT</th><th class="r">Total HT</th></tr></thead><tbody>${(i.lignes || []).map(l => `<tr><td>${esc(l.des)}</td><td class="r">${l.q}</td><td class="r nw">${fmt(+l.pu)}</td><td class="r nw">${fmt(l.q * l.pu)}</td></tr>`).join('')}</tbody></table></div>
  <div class="tot"><p><span>Total HT</span><span class="nw">${fmt(t.ht)}</span></p><p><span>TVA 20 %</span><span class="nw">${fmt(t.tva)}</span></p><p><strong>Total TTC</strong><strong class="nw">${fmt(t.ttc)}</strong></p></div>
  <p style="margin-top:16px">Arrêtée la présente facture à la somme de : <strong>${inLetters(t.ttc)} TTC</strong>.</p>
  <div class="foot">${esc(k.nom)} · ICE ${esc(k.ice)} · IF ${esc(k.if)} · RC ${esc(k.rc)} · Règlement par virement, RIB joint à l'envoi.</div></div>`;
}
function openInv(id) {
  const i = invoices().find(x => x.id === id); if (!i) return;
  $('modal').innerHTML = `<div class="modal" id="mbg"><div class="mbox" style="width:min(760px,100%)"><div class="head"><h2>Facture ${esc(i.num)}</h2><button class="btn sm" id="mclose">Fermer</button></div>${paperInv(i)}<p class="row">${isStaff() ? `<button class="btn pri" data-imail="${i.id}">✉ Envoyer par email</button>${i.statut !== 'payee' ? `<button class="btn" data-ipay="${i.id}">Marquer payée</button>` : ''}${i.statut === 'brouillon' ? `<button class="btn del" data-idel="${i.id}">Supprimer le brouillon</button>` : ''}` : ''}</p></div></div>`;
}

/* ---------- Excel ---------- */
function expData() {
  const cl = clients(); const list = expC === '0' ? cl : cl.filter(c => c.id === expC); const ids = list.map(c => c.id);
  return {
    ech: ['Échéances', ['Client', 'Échéance', 'Date limite', 'Statut', 'Responsable'], E().filter(e => ids.includes(e.clientId)).map(e => [C(e.clientId).nom, e.nom, e.lim.toLocaleDateString('fr-FR'), ST[e.statut], respNom(C(e.clientId))])],
    manq: ['Pièces manquantes', ['Client', 'Échéance', 'Pièce manquante', 'Date limite'], E().filter(e => ids.includes(e.clientId)).flatMap(e => (e.pieces || []).filter(p => !p.recu).map(p => [C(e.clientId).nom, e.nom, p.nom, e.lim.toLocaleDateString('fr-FR')]))],
    cl: ['Fiche clients', ['Client', 'ICE', 'Domaine', 'Email', 'Contact', 'Salariés'], list.map(c => [c.nom, c.ice, c.dom, c.email, c.contacts?.[0]?.nom || '', +c.sal || 0])],
    fact: ['Factures', ['N°', 'Client', 'Date', 'Échéance', 'HT', 'TVA', 'TTC', 'Statut'], invoices().filter(i => ids.includes(i.clientId)).map(i => { const t = tot(i); return [i.num, C(i.clientId).nom, i.date.toLocaleDateString('fr-FR'), i.ech.toLocaleDateString('fr-FR'), t.ht, t.tva, t.ttc, IST[invSt(i)][0]]; })]
  }[expW];
}
function saveXlsx(name, head, rows, sheet) {
  if (!window.XLSX) return toast('Excel indisponible, rechargez la page');
  const ws = XLSX.utils.aoa_to_sheet([head, ...rows]); ws['!cols'] = head.map((h, k) => ({ wch: Math.min(45, Math.max(h.length, ...rows.map(r => String(r[k] ?? '').length)) + 2) }));
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, sheet.slice(0, 31)); XLSX.writeFile(wb, name); toast('Fichier Excel téléchargé');
}
async function readSheet(f) {
  if (/\.xlsx?$/i.test(f.name) && window.XLSX) { const wb = XLSX.read(await f.arrayBuffer(), { type: 'array', cellDates: true }); return XLSX.utils.sheet_to_csv(wb.Sheets[wb.SheetNames[0]], { FS: ';', blankrows: false, dateNF: 'dd/mm/yyyy' }); }
  return f.text();
}
const parseRows = t => t.split(/\r?\n/).map(l => l.split(';').map(s => s.trim())).filter(r => r[0] && !/^(raison sociale|nom)$/i.test(r[0]));
const parseD = s => { const [a, b, c] = (s || '').split('/').map(Number); return a && b && c ? ymd(new Date(c, b - 1, a)) : ymd(T); };

/* ---------- Fichiers (stockés dans Firestore, 700 Ko max) ---------- */
async function uploadFile(f, e, par) {
  if (f.size > 700 * 1024) { toast('Fichier trop lourd (700 Ko maximum)'); return false; }
  const data = await new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsDataURL(f); });
  const fr = await run(addDoc(col('fichiers'), { clientId: e.clientId, data }));
  await run(addDoc(col('documents'), { clientId: e.clientId, echeanceId: e.id, nom: f.name, par, fichierId: fr.id, date: ymd(new Date()) }), 'Fichier déposé');
  return true;
}
async function downloadDoc(id) {
  const d = L('documents').find(x => x.id === id); if (!d) return;
  let url;
  if (d.texte) url = URL.createObjectURL(new Blob([d.texte], { type: 'text/plain;charset=utf-8' }));
  else { const s = await run(getDoc(doc(db, 'cabinets', cabId, 'fichiers', d.fichierId))); if (!s.exists()) return toast('Fichier introuvable'); url = s.data().data; }
  const a = document.createElement('a'); a.href = url; a.download = d.texte ? d.nom.replace(/\.pdf$/i, '') + '.txt' : d.nom; document.body.appendChild(a); a.click(); a.remove();
}

/* ---------- Factures et RH ---------- */
const PRIX = { compta: ['Tenue comptable – ' + PREV, 1, 0], paie: ['Gestion de la paie – bulletins', 0, 0], jur: ['Suivi juridique du mois', 1, 0], rh: ['Gestion administrative RH', 1, 0] };
const autoLines = c => (c.mods || []).map(m => { const [des, q, pu] = PRIX[m]; return { des, q: m === 'paie' ? (+c.sal || 1) : q, pu }; });
async function saveDraft(st) {
  const y = T.getFullYear(); const nums = invoices().map(i => i.num).filter(n => n?.startsWith(`F-${y}-`)).map(n => +n.split('-')[2] || 0);
  const num = `F-${y}-${String((nums.length ? Math.max(...nums) : 0) + 1).padStart(4, '0')}`;
  const i = { clientId: draft.clientId, num, date: ymd(T), ech: ymd(addDays(T, draft.days)), lignes: draft.lignes.filter(l => l.des.trim()).map(l => ({ des: l.des, q: +l.q || 0, pu: +l.pu || 0 })), statut: st };
  const r = await run(addDoc(col('factures'), i), st === 'brouillon' ? 'Brouillon enregistré' : 'Facture créée'); draft = null; render();
  return { id: r.id, ...i, date: pd(i.date), ech: pd(i.ech) };
}
const fill = (txt, s) => { const c = C(s.clientId); const v = { nom: s.nom, cin: s.cin, poste: s.poste, date_embauche: fdl(s.emb), salaire: fmt(+s.sal || 0), cnss: s.cnss, contrat: s.contrat, societe: c.nom, ice_societe: c.ice, gerant: c.contacts?.[0]?.nom || c.nom, ville: c.ville, date_jour: fdl(T) }; return txt.replace(/\{(\w+)\}/g, (m, k) => k in v ? v[k] : m); };
async function genEcheances() {
  const ms = L('modelesEch').filter(m => m.jour); const ids = new Set(L('echeances').map(e => e.id)); let n = 0;
  for (const c of clients()) for (const m of ms) {
    if (!(c.mods || []).includes(m.mod)) continue; const id = `${c.id}_${m.id}_${PERIODE}`; if (ids.has(id)) continue;
    const lim = new Date(T.getFullYear(), T.getMonth(), Math.min(+m.jour, dim));
    await setDoc(doc(db, 'cabinets', cabId, 'echeances', id), { clientId: c.id, modeleId: m.id, nom: m.nom, mod: m.mod, periode: PERIODE, periodeLabel: PREV, lim: ymd(lim), statut: 'attente', pieces: (m.pieces || []).map(p => ({ nom: p, recu: false })), msgs: [] }).then(() => n++).catch(e => console.error(e));
  }
  toast(n + ' échéance(s) générée(s)');
}

/* ---------- Données de démonstration (cabinet démo uniquement) ---------- */
async function seedDemo() {
  const me = prof.nom, uid = user.uid;
  const CL = [
    { nom: 'Atlas Distribution SARL', ice: '001234567000089', dom: 'Commerce & distribution', email: 'contact@atlas-distribution.ma', contacts: [{ nom: 'Karim Alaoui', fn: 'Gérant', email: 'k.alaoui@atlas-distribution.ma', tel: '06 61 00 11 22' }, { nom: 'Leila Amrani', fn: 'Comptable interne', email: 'l.amrani@atlas-distribution.ma', tel: '06 62 33 44 55' }], mods: ['compta', 'paie'], sal: 14, respNom: 'Sara Bennani' },
    { nom: 'Riad Bleu Hôtellerie', ice: '002345678000012', dom: 'Hôtellerie & restauration', email: 'admin@riadbleu.ma', contacts: [{ nom: 'Hicham Berrada', fn: 'Directeur', email: 'h.berrada@riadbleu.ma', tel: '06 70 12 34 56' }], mods: ['compta', 'paie', 'rh'], sal: 32, respNom: 'Youssef Kadiri' },
    { nom: 'Nour Conseil SARL AU', ice: '003456789000045', dom: 'Services & conseil', email: 'hello@nourconseil.ma', contacts: [{ nom: 'Salma Idrissi', fn: 'Gérante', email: 'salma@nourconseil.ma', tel: '06 55 66 77 88' }], mods: ['compta'], sal: 0, respNom: 'Imane Tazi' },
    { nom: 'Ocean Fresh Export', ice: '004567890000071', dom: 'Agroalimentaire & export', email: 'finance@oceanfresh.ma', contacts: [{ nom: 'Omar Chraibi', fn: 'DAF', email: 'o.chraibi@oceanfresh.ma', tel: '06 61 98 76 54' }, { nom: 'Hajar Ziani', fn: 'RH', email: 'h.ziani@oceanfresh.ma', tel: '06 63 21 43 65' }], mods: ['compta', 'paie'], sal: 48, respNom: 'Sara Bennani' },
    { nom: 'Bati Moderne SARL', ice: '005678901000033', dom: 'BTP & immobilier', email: 'contact@batimoderne.ma', contacts: [{ nom: 'Rachid Tahiri', fn: 'Gérant', email: 'r.tahiri@batimoderne.ma', tel: '06 66 11 22 33' }], mods: ['compta', 'jur'], sal: 19, respNom: 'Imane Tazi' },
    { nom: 'Transports Sahel', ice: '006789012000056', dom: 'Transport & logistique', email: 'compta@transsahel.ma', contacts: [{ nom: 'Mounir Saadi', fn: 'Gérant', email: 'm.saadi@transsahel.ma', tel: '06 77 88 99 00' }], mods: ['compta', 'paie'], sal: 21, respNom: 'Youssef Kadiri' }];
  const ids = [];
  for (const c of CL) { const r = await addDoc(col('clients'), { ...c, ville: 'Casablanca', resp: uid }); ids.push(r.id); }
  const M = { tva: ['Déclaration TVA', 'compta', ['Factures de vente', "Factures d'achat", 'Relevés bancaires']], paie: ['Paie du mois', 'paie', ['Variables de paie (heures sup, absences, primes)', 'Entrées et sorties de salariés']], cnss: ['Déclaration CNSS', 'paie', ['Validation des bulletins']], ir: ['Versement IR sur salaires', 'paie', ['Validation des bulletins']], jur: ['Suivi juridique du mois', 'jur', ['Actes et PV signés du mois']], rh: ['Dossiers salariés à jour', 'rh', ['Contrats et avenants du mois']] };
  const plan = [[0, 'tva', 'attente', 5], [0, 'paie', 'recues', 3], [0, 'cnss', 'traitement', 9], [1, 'tva', 'retard', -2], [1, 'paie', 'traitement', 4], [1, 'rh', 'attente', 12], [2, 'tva', 'deposee', -1], [3, 'tva', 'attente', 2], [3, 'paie', 'retard', -1], [3, 'cnss', 'recues', 9], [4, 'jur', 'attente', 14], [4, 'tva', 'cloturee', -5], [5, 'tva', 'traitement', 6], [5, 'paie', 'attente', 4], [5, 'ir', 'deposee', -3], [3, 'ir', 'attente', 11]];
  for (const [ci, mk, st, o] of plan) {
    const [nom, mod, pcs] = M[mk]; let lim = addDays(T, o); if (lim.getMonth() !== T.getMonth()) lim = new Date(T.getFullYear(), T.getMonth(), o < 0 ? 1 : dim);
    await setDoc(doc(db, 'cabinets', cabId, 'echeances', `${ids[ci]}_demo-${mk}_${PERIODE}`), { clientId: ids[ci], modeleId: 'demo-' + mk, nom, mod, periode: PERIODE, periodeLabel: PREV, lim: ymd(lim), statut: st, pieces: pcs.map((p, i) => ({ nom: p, recu: !['attente', 'retard'].includes(st) || (i === 0 && pcs.length > 1) })), msgs: ci === 0 && mk === 'tva' ? [{ de: 'Cabinet', par: 'Sara Bennani', t: "Bonjour, il nous manque encore les factures d'achat." }, { de: 'Client', par: 'Karim Alaoui', t: 'Je vous les envoie demain matin.' }] : [] });
  }
  const F = [[0, -6, 24, [['Tenue comptable – ' + PREV, 1, 3500], ['Gestion de la paie – bulletins', 14, 120]], 'envoyee'], [1, -38, -8, [['Tenue comptable et déclarations fiscales', 1, 5000], ['Gestion de la paie – bulletins', 32, 110]], 'envoyee'], [3, -35, -5, [['Forfait comptabilité et paie', 1, 9500]], 'payee'], [5, -40, -10, [['Tenue comptable', 1, 4000], ['Gestion de la paie – bulletins', 21, 120]], 'payee']];
  let k = 1; for (const [ci, dd, de, lg, st] of F) await addDoc(col('factures'), { clientId: ids[ci], num: `F-${T.getFullYear()}-${String(k++).padStart(4, '0')}`, date: ymd(addDays(T, dd)), ech: ymd(addDays(T, de)), lignes: lg.map(([des, q, pu]) => ({ des, q, pu })), statut: st });
  const S = [[0, 'Mohamed Ait Lahcen', 'BE123456', 'Responsable des ventes', '2019-03-01', 14500, '112233445', 'CDI'], [0, 'Fatima Zahra Bennis', 'BK654321', 'Assistante administrative', '2022-09-15', 6800, '223344556', 'CDI'], [0, 'Ayoub Lamrani', 'BH987654', 'Chauffeur livreur', '2024-01-08', 5200, '334455667', 'CDD'], [3, 'Khadija Ouazzani', 'J456789', 'Responsable qualité', '2020-05-04', 12000, '445566778', 'CDI'], [3, 'Said El Amrani', 'JA112233', "Chef d'équipe conditionnement", '2018-11-12', 8900, '556677889', 'CDI']];
  for (const [ci, nom, cin, poste, emb, sal, cnss, contrat] of S) await addDoc(col('salaries'), { clientId: ids[ci], nom, cin, poste, emb, sal, cnss, contrat });
  await addDoc(col('documents'), { clientId: ids[2], echeanceId: `${ids[2]}_demo-tva_${PERIODE}`, nom: 'Accusé de dépôt TVA', par: 'cabinet', texte: 'Accusé de dépôt (document fictif de démonstration).', date: ymd(T) });
  toast('Données de démonstration chargées');
}

async function inviteAdmin(c, oldEmail) {
  const em = (c.contactEmail || '').trim().toLowerCase(); if (!em) return toast("Renseignez l'email de l'admin du cabinet");
  await invite(em, { nom: c.contactNom || em, role: 'admin', cabinetId: c.id, acces: 'tous', clientIds: [], clientId: null }, c.nom);
  const old = (oldEmail || '').trim().toLowerCase();
  if (old && old !== em) await deleteDoc(doc(db, 'invites', old)).catch(() => {});
}

/* ---------- Comptes créés par invitation, avec mot de passe temporaire ---------- */
function genPw() {
  const sets = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnpqrstuvwxyz', '23456789', '!@#$%*?'];
  const r = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
  const all = sets.join(''); const c = sets.map(x => x[r(x.length)]);
  while (c.length < 14) c.push(all[r(all.length)]);
  for (let i = c.length - 1; i > 0; i--) { const j = r(i + 1); [c[i], c[j]] = [c[j], c[i]]; }
  return c.join('');
}
async function createAccount(email) {
  const pw = genPw();
  try {
    const cr = await createUserWithEmailAndPassword(auth2, email, pw);
    await sendEmailVerification(cr.user).catch(() => {});
    await signOut(auth2);
    return { pw };
  } catch (e) { if (e.code === 'auth/email-already-in-use') return { existed: true }; throw e; }
}
// Crée l'invitation (droits), le compte (mot de passe temporaire) et prépare l'email d'invitation
async function invite(email, data, cabNom) {
  email = email.trim().toLowerCase();
  let acc; try { acc = await createAccount(email); } catch (e) { toast(errMsg(e)); return; }
  await run(setDoc(doc(db, 'invites', email), { ...data, temp: !acc.existed }));
  const prenom = (data.nom || '').split(' ')[0] || 'Madame, Monsieur';
  const role = { admin: 'administrateur', collab: 'collaborateur', client: 'client' }[data.role] || 'utilisateur';
  const body = acc.existed
    ? `Bonjour ${prenom},\n\nVotre accès E-cabinet (${cabNom}) est prêt, en tant que ${role}.\n\nAdresse : ${SITE}\nIdentifiant : ${email}\n\nUn compte existe déjà pour cette adresse : connectez-vous avec votre mot de passe habituel. Si vous ne l'avez plus, utilisez « Mot de passe oublié » sur la page de connexion.\n\nBien cordialement,\n\n${prof.nom}`
    : `Bonjour ${prenom},\n\nVotre accès E-cabinet (${cabNom}) est prêt, en tant que ${role}.\n\nAdresse : ${SITE}\nIdentifiant : ${email}\nMot de passe temporaire : ${acc.pw}\n\nPour activer votre accès :\n1. Confirmez votre adresse email avec le lien que vous recevez dans un message séparé (expéditeur noreply@e-cabinet-fbd73.firebaseapp.com, pensez à vérifier vos spams).\n2. Connectez-vous avec le mot de passe temporaire ci-dessus.\n3. Choisissez votre mot de passe personnel : il vous est demandé dès la première connexion.\n\nPour votre sécurité, ne transférez pas cet email et supprimez-le après votre première connexion.\n\nBien cordialement,\n\n${prof.nom}`;
  showMail({ to: email, cc: '', su: `Votre accès E-cabinet – ${cabNom}`, b: body });
  toast(acc.existed ? 'Invitation créée (compte déjà existant)' : 'Compte créé avec un mot de passe temporaire');
}
function pwScreen() {
  $('root').innerHTML = `<div class="auth"><form class="abox" id="pwf"><div class="logo"><span class="mark">E</span><span>E-cabinet</span></div><h1>Choisissez votre mot de passe</h1>
  <p class="sub">Première connexion : remplacez le mot de passe temporaire par un mot de passe personnel.</p>
  <label for="np">Nouveau mot de passe</label><input id="np" type="password" autocomplete="new-password" required minlength="10">
  <label for="np2">Confirmer</label><input id="np2" type="password" autocomplete="new-password" required minlength="10">
  <p class="sub" style="font-size:13px">10 caractères minimum, avec une majuscule, une minuscule et un chiffre.</p>${authErr ? `<p class="err">${esc(authErr)}</p>` : ''}
  <button class="btn pri">Enregistrer et continuer</button><button type="button" class="link" id="logout" style="margin-top:10px">Se déconnecter</button></form></div>`;
}
document.addEventListener('submit', async ev => {
  if (ev.target.id !== 'pwf') return; ev.preventDefault(); ev.stopImmediatePropagation(); authErr = '';
  const pw = $('np').value;
  if (pw !== $('np2').value) { authErr = 'Les deux mots de passe ne correspondent pas.'; return pwScreen(); }
  if (pw.length < 10 || !/[a-z]/.test(pw) || !/[A-Z]/.test(pw) || !/\d/.test(pw)) { authErr = 'Mot de passe trop faible.'; return pwScreen(); }
  try { await updatePassword(auth.currentUser, pw); await updateDoc(doc(db, 'users', user.uid), { mustChange: false }); toast('Mot de passe enregistré'); boot(); }
  catch (e) { authErr = e.code === 'auth/requires-recent-login' ? 'Pour des raisons de sécurité, reconnectez-vous puis réessayez.' : errMsg(e); pwScreen(); }
}, true);

/* ---------- Événements ---------- */
document.addEventListener('click', async ev => {
  const t = ev.target.closest('button,a,[data-e],[data-c],[data-inv],#mbg'); if (!t) return;
  const d = t.dataset;
  if (d.am) { authMode = d.am; authErr = ''; authInfo = ''; return authScreen(); }
  if (t.id === 'logout') { $('modal').innerHTML = ''; return signOut(auth); }
  if (t.id === 'vsend') { await sendEmailVerification(user).then(() => { authErr = ''; toast('Lien renvoyé'); }).catch(e => { authErr = errMsg(e); verifyScreen(); }); return; }
  if (t.id === 'vdone') { await user.reload(); if (auth.currentUser.emailVerified) { user = auth.currentUser; return boot(); } authErr = "L'email n'est pas encore confirmé. Cliquez sur le lien reçu, puis réessayez."; return verifyScreen(); }
  if (t.id === 'retry') return boot();
  if (!prof) return;
  if (t.id === 'mbg') { if (ev.target === t) $('modal').innerHTML = ''; return; }
  if (d.mail) { ev.stopPropagation(); const e = E().find(x => x.id === d.mail); if (e) showMail(mail(e)); return; }
  if (d.imail) { ev.stopPropagation(); const i = invoices().find(x => x.id === d.imail); if (i.statut === 'brouillon') { await run(updateDoc(doc(db, 'cabinets', cabId, 'factures', i.id), { statut: 'envoyee' })); i.statut = 'envoyee'; } showMail(invMail(i)); return; }
  if (d.inv) return openInv(d.inv);
  if (d.ipay) { await run(updateDoc(doc(db, 'cabinets', cabId, 'factures', d.ipay), { statut: 'payee' }), 'Facture marquée payée'); $('modal').innerHTML = ''; return; }
  if (d.idel) { await run(deleteDoc(doc(db, 'cabinets', cabId, 'factures', d.idel)), 'Brouillon supprimé'); $('modal').innerHTML = ''; return; }
  if (t.id === 'mclose') { $('modal').innerHTML = ''; return; }
  if (t.id === 'mcopy') { navigator.clipboard?.writeText(`À : ${$('mto').value}\nCc : ${$('mcc').value}\nObjet : ${$('msu').value}\n\n${$('mbody').value}`).then(() => toast('Email copié')); return; }
  if (d.dl) return downloadDoc(d.dl);
  if (d.v) { view = d.v; draft = null; return render(); }
  if (d.e && t.tagName !== 'INPUT') { sel = d.e; view = 'detail'; return render(); }
  if (d.c) { selClient = d.c; view = 'fiche'; return render(); }
  if (d.tab) { tab = d.tab; return render(); }
  if (d.io) { importMode = d.io === 'imp'; return render(); }
  if (t.id === 'genE') { t.disabled = true; return genEcheances(); }
  if (t.id === 'addc') {
    $('addform').innerHTML = `<div class="card"><h2>Nouveau client</h2><form id="ncf"><div class="f2"><label>Raison sociale<input id="nn" required></label><label>ICE<input id="ni"></label><label>Domaine<select id="nd">${Object.keys(DOM).map(x => `<option>${x}</option>`).join('')}</select></label><label>Ville<input id="nv" value="Casablanca"></label><label>Email général<input id="nm" type="email"></label><label>Contact principal<input id="ncn" required></label><label>Fonction du contact<input id="ncf2" value="Gérant"></label><label>Email du contact<input id="nce" type="email" required></label><label>Téléphone<input id="nct"></label><label>Nombre de salariés<input id="ns" type="number" min="0" value="0"></label><label>Responsable<select id="nr">${staffUsers().map(u => `<option value="${u.id}" ${u.id === user.uid ? 'selected' : ''}>${esc(u.nom)}</option>`).join('')}</select></label></div>
    <p style="margin-top:10px">${Object.entries(MOD).map(([k, v]) => `<label class="chk"><input type="checkbox" data-nmod="${k}" ${['compta'].includes(k) ? 'checked' : ''}>${v}</label>`).join('')}</p><p><button class="btn pri">Créer le client</button></p></form></div>`; return;
  }
  if (t.id === 'delc') { if (t.dataset.ok) { await run(deleteDoc(doc(db, 'cabinets', cabId, 'clients', selClient)), 'Client supprimé'); view = 'clients'; return render(); } t.dataset.ok = 1; t.textContent = 'Confirmer la suppression'; return; }
  if (t.id === 'dnew') { const c = clients()[0]; draft = { clientId: c.id, days: 30, lignes: autoLines(c) }; return render(); }
  if (t.id === 'dcancel') { draft = null; return render(); }
  if (t.id === 'ladd') { draft.lignes.push({ des: '', q: 1, pu: 0 }); return render(); }
  if (d.lrm) { draft.lignes.splice(+d.lrm, 1); return render(); }
  if (t.id === 'dsave') return saveDraft('brouillon');
  if (t.id === 'dsend') { const i = await saveDraft('envoyee'); return showMail(invMail(i)); }
  if (d.rht) { rhTab = d.rht; return render(); }
  if (t.id === 'rsall') { rhSel = salaries().filter(s => s.clientId === rhC).map(s => s.id); return render(); }
  if (t.id === 'gen') { const ms = L('modelesRH'); const m = ms.find(x => x.id === rhM) || ms.sort((a, b) => a.nom.localeCompare(b.nom))[0]; rhOut = salaries().filter(s => s.clientId === rhC && rhSel.includes(s.id)).map(s => ({ titre: m.nom + ' – ' + s.nom, txt: fill(m.txt, s) })); return render(); }
  if (d.cpd) { navigator.clipboard?.writeText($('doc' + d.cpd).innerText).then(() => toast('Document copié')); return; }
  if (t.id === 'push') { const outs = rhOut.map((o, k) => ({ ...o, txt: $('doc' + k)?.innerText ?? o.txt })); for (const o of outs) await run(addDoc(col('documents'), { clientId: rhC, nom: o.titre, par: 'cabinet', texte: o.txt, date: ymd(new Date()) })); toast(outs.length + ' document(s) déposé(s)'); rhOut = []; return render(); }
  if (t.id === 'sprev') { salImp = parseRows($('stxt').value); return render(); }
  if (t.id === 'simp') { for (const r of salImp) await run(addDoc(col('salaries'), { clientId: rhC, nom: r[0], cin: r[1] || '', poste: r[2] || '', emb: parseD(r[3]), sal: +String(r[4] || 0).replace(/\s/g, '').replace(',', '.') || 0, cnss: r[5] || '', contrat: r[6] || 'CDI' })); toast(salImp.length + ' salarié(s) importé(s)'); salImp = []; return render(); }
  if (t.id === 'stpl') return saveXlsx('E-cabinet - Modele salaries.xlsx', ['Nom', 'CIN', 'Poste', "Date d'embauche", 'Salaire brut', 'N° CNSS', 'Contrat'], [], 'Salariés');
  if (d.srm) return run(deleteDoc(doc(db, 'cabinets', cabId, 'salaries', d.srm)), 'Salarié supprimé');
  if (d.med) { mEdit = d.med; return render(); }
  if (t.id === 'mnew') { const r = await run(addDoc(col('modelesRH'), { nom: 'Nouveau modèle', txt: 'TITRE DU DOCUMENT\n\nNous soussignés, {societe}, attestons que M./Mme {nom}…\n\nFait à {ville}, le {date_jour}.\n\n{gerant}' })); mEdit = r.id; return; }
  if (t.id === 'msave') return run(updateDoc(doc(db, 'cabinets', cabId, 'modelesRH', d.id), { nom: $('mname').value, txt: $('mtxt').value }), 'Modèle enregistré');
  if (t.id === 'mdel') { mEdit = null; return run(deleteDoc(doc(db, 'cabinets', cabId, 'modelesRH', d.id)), 'Modèle supprimé'); }
  if (d.tok) { const a = $('mtxt'); a.focus(); a.setRangeText('{' + d.tok + '}', a.selectionStart, a.selectionEnd, 'end'); return; }
  if (t.id === 'xls') { const W = expData(); return saveXlsx(safe(`E-cabinet - ${W[0]} - ${expC === '0' ? 'Tous les clients' : C(expC).nom}.xlsx`), W[1], W[2], W[0]); }
  if (t.id === 'tpl') return saveXlsx('E-cabinet - Modele import clients.xlsx', ['Raison sociale', 'ICE', 'Domaine', 'Email', 'Salariés'], [], 'Clients');
  if (t.id === 'prev') { impRows = parseRows($('csvt').value); return render(); }
  if (t.id === 'imp') { const me = L('users').find(u => u.id === user.uid); for (const r of impRows) await run(addDoc(col('clients'), { nom: r[0], ice: r[1] || '', dom: DOM[r[2]] ? r[2] : 'Autre', email: r[3] || '', sal: +r[4] || 0, ville: 'Casablanca', contacts: [], mods: ['compta'], resp: user.uid, respNom: me?.nom || prof.nom })); toast(impRows.length + ' client(s) importé(s)'); impRows = []; importMode = false; view = 'clients'; return render(); }
  if (d.rm) { if (t.dataset.ok) return run(deleteDoc(doc(db, 'users', d.rm)), 'Accès retiré'); t.dataset.ok = 1; t.textContent = 'Confirmer'; return; }
  if (d.irm) return run(deleteDoc(doc(db, 'invites', d.irm)), 'Invitation annulée');
  if (t.id === 'meadd') return run(addDoc(col('modelesEch'), { nom: 'Nouvelle échéance', mod: 'compta', jour: null, pieces: [] }));
  if (d.merm) return run(deleteDoc(doc(db, 'cabinets', cabId, 'modelesEch', d.merm)), 'Modèle supprimé');
  // Super-admin
  if (t.id === 'cnew') { editCab = 'new'; return render(); }
  if (t.id === 'cdemo') { $('demoform').hidden = false; $('dme').focus(); return; }
  if (t.id === 'seed') { t.disabled = true; t.textContent = 'Chargement…'; return seedDemo(); }
  if (t.id === 'ccancel') { editCab = null; return render(); }
  if (d.edit) { editCab = d.edit; return render(); }
  if (d.pay) return run(updateDoc(doc(db, 'cabinets', d.pay), { etat: 'paye' }), 'Paiement enregistré');
  if (d.sus) { const c = L('cabinets').find(x => x.id === d.sus); return run(updateDoc(doc(db, 'cabinets', c.id), { etat: c.etat === 'actif' ? 'suspendu' : 'actif' }), c.etat === 'actif' ? 'Cabinet suspendu' : 'Cabinet réactivé'); }
  if (d.val) {
    const c = L('cabinets').find(x => x.id === d.val);
    if (!(c.contactEmail || '').trim()) return toast("Renseignez d'abord l'email de l'admin du cabinet");
    await inviteAdmin(c);
    return run(updateDoc(doc(db, 'cabinets', c.id), { etat: 'actif' }), 'Cabinet activé');
  }
  if (d.reinv) return inviteAdmin(L('cabinets').find(x => x.id === d.reinv));
});
document.addEventListener('change', async ev => {
  const t = ev.target, d = t.dataset; if (!prof) return;
  if (t.id === 'dc') { draft.clientId = t.value; draft.lignes = autoLines(C(t.value)); return render(); }
  if (t.id === 'de') { draft.days = +t.value; return; }
  if (d.ld !== undefined) { draft.lignes[+d.ld].des = t.value; return; }
  if (d.lq !== undefined || d.lp !== undefined) { const k = +(d.lq ?? d.lp); draft.lignes[k][d.lq !== undefined ? 'q' : 'pu'] = +t.value || 0; return render(); }
  if (t.id === 'rhc') { rhC = t.value; rhSel = salaries().filter(s => s.clientId === rhC).map(s => s.id); rhOut = []; return render(); }
  if (t.id === 'rhm') { rhM = t.value; rhOut = []; return render(); }
  if (d.rs) { rhSel = t.checked ? [...rhSel, d.rs] : rhSel.filter(x => x !== d.rs); return render(); }
  if (t.id === 'scsv' && t.files[0]) { $('stxt').value = await readSheet(t.files[0]); salImp = parseRows($('stxt').value); return render(); }
  if (t.id === 'csv' && t.files[0]) { $('csvt').value = await readSheet(t.files[0]); impRows = parseRows($('csvt').value); return render(); }
  if (t.id === 'expc') { expC = t.value; return render(); }
  if (t.id === 'expw') { expW = t.value; return render(); }
  if (d.p !== undefined) { const e = L('echeances').find(x => x.id === sel); const pieces = e.pieces.map((p, i) => i === +d.p ? { ...p, recu: t.checked } : p); return run(updateDoc(doc(db, 'cabinets', cabId, 'echeances', sel), { pieces })); }
  if (t.id === 'st') return run(updateDoc(doc(db, 'cabinets', cabId, 'echeances', sel), { statut: t.value }), 'Statut mis à jour');
  if (t.id === 'file' && t.files[0]) { const e = L('echeances').find(x => x.id === sel); return uploadFile(t.files[0], e, isStaff() ? 'cabinet' : 'client'); }
  if (d.up !== undefined && t.files?.[0]) {
    const e = L('echeances').find(x => x.id === sel); if (!(await uploadFile(t.files[0], e, 'client'))) return;
    const pieces = e.pieces.map((p, i) => i === +d.up ? { ...p, recu: true } : p); const all = pieces.every(p => p.recu);
    return run(updateDoc(doc(db, 'cabinets', cabId, 'echeances', sel), { pieces, statut: all && ['attente', 'retard'].includes(e.statut) ? 'recues' : e.statut }), 'Pièce déposée, le cabinet est prévenu');
  }
  if (d.role) return run(updateDoc(doc(db, 'users', d.role), { role: t.value }), 'Rôle mis à jour');
  if (d.acc) return run(updateDoc(doc(db, 'users', d.acc), { acces: t.value }));
  if (d.uc) { const [u, c] = d.uc.split('|'); const x = L('users').find(y => y.id === u); const ids = t.checked ? [...new Set([...(x.clientIds || []), c])] : (x.clientIds || []).filter(i => i !== c); return run(updateDoc(doc(db, 'users', u), { clientIds: ids })); }
  if (d.men) return run(updateDoc(doc(db, 'cabinets', cabId, 'modelesEch', d.men), { nom: t.value }));
  if (d.mem) return run(updateDoc(doc(db, 'cabinets', cabId, 'modelesEch', d.mem), { mod: t.value }));
  if (d.mej) return run(updateDoc(doc(db, 'cabinets', cabId, 'modelesEch', d.mej), { jour: Math.min(31, Math.max(1, +t.value)) || null }), 'Jour limite enregistré');
  if (d.mep) return run(updateDoc(doc(db, 'cabinets', cabId, 'modelesEch', d.mep), { pieces: t.value.split(';').map(s => s.trim()).filter(Boolean) }));
});
document.addEventListener('submit', async ev => {
  const f = ev.target; if (f.id === 'af' || !prof) return; ev.preventDefault();
  if (f.id === 'mf') { const v = $('mt').value.trim(); if (!v) return; const e = L('echeances').find(x => x.id === sel); return run(updateDoc(doc(db, 'cabinets', cabId, 'echeances', sel), { msgs: [...(e.msgs || []), { de: isStaff() ? 'Cabinet' : 'Client', par: prof.nom, t: v, at: new Date().toISOString() }] })); }
  if (f.id === 'ctf') { const c = C(selClient); return run(updateDoc(doc(db, 'cabinets', cabId, 'clients', selClient), { contacts: [...(c.contacts || []), { nom: $('ctn').value, fn: $('ctfn').value, email: $('cte').value.trim(), tel: $('ctt').value }] }), 'Contact ajouté'); }
  if (f.id === 'ncf') {
    const mods = [...document.querySelectorAll('[data-nmod]')].filter(x => x.checked).map(x => x.dataset.nmod); const r = $('nr').value; const ru = L('users').find(u => u.id === r);
    await run(addDoc(col('clients'), { nom: $('nn').value.trim(), ice: $('ni').value.trim(), dom: $('nd').value, ville: $('nv').value.trim(), email: $('nm').value.trim(), sal: +$('ns').value || 0, mods, resp: r, respNom: ru?.nom || '', contacts: [{ nom: $('ncn').value.trim(), fn: $('ncf2').value.trim(), email: $('nce').value.trim(), tel: $('nct').value.trim() }] }), 'Client créé');
    return render();
  }
  if (f.id === 'icf') return invite($('ice').value, { nom: $('icn').value.trim(), role: 'client', cabinetId: cabId, acces: 'tous', clientIds: [], clientId: selClient }, (L('cab')[0] || cab).nom);
  if (f.id === 'uf') return invite($('ue').value, { nom: $('un').value.trim(), role: $('ur').value, cabinetId: cabId, acces: $('ua').value, clientIds: [], clientId: null }, (L('cab')[0] || cab).nom);
  if (f.id === 'dmf') {
    const em = $('dme').value.trim().toLowerCase();
    const r = await run(addDoc(collection(db, 'cabinets'), { nom: 'Cabinet Démo', ville: 'Casablanca', contactNom: 'Admin Démo', contactEmail: em, plan: 'Pro', color: '#1f5fd1', ice: '001122334000055', if: '40123456', rc: 'Casablanca 456789', adresse: '45, bd Zerktouni, Casablanca', tel: '05 22 00 00 00', etat: 'actif', demo: true }));
    return invite(em, { nom: 'Admin Démo', role: 'admin', cabinetId: r.id, acces: 'tous', clientIds: [], clientId: null }, 'Cabinet Démo');
  }
  if (f.id === 'cf') {
    const g = k => $('cf_' + k).value.trim(); const data = { nom: g('nom'), ville: g('ville'), contactNom: g('contactNom'), contactEmail: g('contactEmail').toLowerCase(), plan: g('plan'), color: g('color'), ice: g('ice'), if: g('if'), rc: g('rc'), adresse: g('adresse'), tel: g('tel') };
    if (editCab === 'new') await run(addDoc(collection(db, 'cabinets'), { ...data, etat: 'demande' }), 'Cabinet créé');
    else {
      const before = L('cabinets').find(c => c.id === editCab);
      await run(updateDoc(doc(db, 'cabinets', editCab), data), 'Cabinet mis à jour');
      if (before?.etat === 'actif' && data.contactEmail && data.contactEmail !== before.contactEmail) await inviteAdmin({ ...before, ...data }, before.contactEmail);
    }
    editCab = null; return render();
  }
});
