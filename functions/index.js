const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
initializeApp();
const db = getFirestore();

// Cinco denúncias de contas distintas encaminham a publicação para análise.
// A publicação não é apagada automaticamente: a decisão final é do administrador.
exports.reviewReportedMemory = onDocumentCreated('memories/{memoryId}/reports/{reporterUid}', async (event) => {
  const memoryRef = db.collection('memories').doc(event.params.memoryId);
  const [reports, memory] = await Promise.all([memoryRef.collection('reports').get(), memoryRef.get()]);
  if (!memory.exists) return;
  const update = { reportCount: reports.size, updatedAt: FieldValue.serverTimestamp() };
  if (reports.size >= 5 && memory.data().moderationStatus === 'approved') update.moderationStatus = 'pending_review';
  await memoryRef.update(update);
});

const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { defineString } = require('firebase-functions/params');
const webApiKey = defineString('FIREBASE_WEB_API_KEY');

// Autentica @usuario sem expor o e-mail cadastrado ao aplicativo.
exports.loginWithUsername = onCall(async (request) => {
  const username = String(request.data?.username || '').trim().toLowerCase();
  const password = String(request.data?.password || '');
  if (!username || !password) throw new HttpsError('invalid-argument', 'Informe usuário e senha.');
  let usernameDoc = await db.collection('usernames').doc(username).get();
  let uid = usernameDoc.exists ? usernameDoc.data().uid : null;
  // Compatibilidade com contas antigas que possuem username no perfil, mas ainda não têm /usernames/{username}.
  if (!uid) {
    const legacy = await db.collection('users').where('username', '==', username).limit(1).get();
    if (!legacy.empty) uid = legacy.docs[0].id;
  }
  if (!uid) throw new HttpsError('unauthenticated', 'Usuário ou senha incorretos.');
  const user = await getAuthUser(uid);
  if (!user.email) throw new HttpsError('unauthenticated', 'Usuário ou senha incorretos.');
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${webApiKey.value()}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: user.email, password, returnSecureToken: true }),
  });
  const credentials = await response.json();
  if (!response.ok) throw new HttpsError('unauthenticated', 'Usuário ou senha incorretos.');
  const profile = await db.collection('users').doc(user.uid).get();
  if (profile.data()?.emailVerificationRequired === true && credentials.emailVerified !== true) throw new HttpsError('failed-precondition', 'Confirme seu e-mail antes de entrar.');
  return { token: await getAuth().createCustomToken(user.uid) };
});

async function getAuthUser(uid) { return getAuth().getUser(uid); }


// A lista de termos é verificada também no servidor, evitando depender apenas do app.
async function findBlockedTerm(value) {
  const snapshot = await db.collection('blockedWords').get();
  const normalized = String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  for (const item of snapshot.docs) {
    const word = String(item.data().word || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    if (word && new RegExp(`(^|[^a-z0-9])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`, 'i').test(normalized)) return word;
  }
  return null;
}

exports.reviewNewMemoryText = onDocumentCreated('memories/{memoryId}', async (event) => {
  const data = event.data.data();
  const term = await findBlockedTerm(`${data.title || ''} ${data.story || ''} ${data.learnings || ''}`);
  if (term) await event.data.ref.update({ moderationStatus: 'pending_review', moderationReason: 'Termo bloqueado detectado', updatedAt: FieldValue.serverTimestamp() });
});

exports.removeBlockedComments = onDocumentCreated('comments/{commentId}', async (event) => {
  const data = event.data.data();
  const term = await findBlockedTerm(data.text || '');
  if (term) await event.data.ref.delete();
});
