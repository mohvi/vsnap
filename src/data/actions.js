import { ref, get, update, increment, runTransaction, push, serverTimestamp } from 'firebase/database';
import { toast } from 'sonner';
import { ref as storageRef, deleteObject } from 'firebase/storage';
import { auth, db, storage } from '../fb';
import { DAY_MS, PARTICIPATION_SNAPS, WINNER_SNAPS } from '../config';
import { adminRequest } from '../services/adminApi';
import {
  inviteWinnerMessage, newChallengeMessage, newInviteCampaignMessage, placeMessage, warningMessage, winnerMessages,
} from './push';
import { challengePrizes, nextEligible, rankPlaces } from './prizes';
import { challengeMinAge, meetsMinAge, userAge } from './audience';

// Todas as escritas do painel ficam aqui. Regras seguidas:
//  - contadores usam increment() (sem ler-modificar-escrever → sem corridas);
//  - operações que tocam vários nós usam um único update() multi-path (atómico);
//  - mudanças de estado de um desafio usam runTransaction com guarda de estado,
//    para que dois cliques/admins não apliquem a mesma acção duas vezes.

class StaleStateError extends Error {
  constructor(message) {
    super(message);
    this.code = 'stale-state';
  }
}

async function transitionChallenge(challengeId, guard, apply, staleMessage) {
  const result = await runTransaction(ref(db, `challenges/${challengeId}`), (c) => {
    // Primeira execução pode vir com cache local vazia: devolver o mesmo
    // valor faz o SDK repetir com o valor real do servidor.
    if (c === null) return c;
    if (!guard(c)) return undefined; // aborta
    return { ...c, ...apply(c) };
  });
  if (!result.committed) throw new StaleStateError(staleMessage);
  return result.snapshot.val();
}

// ── Desafios ──

// O desafio e o acordo comercial (só admin) são gravados juntos: não fica
// um desafio patrocinado publicado sem o registo do que a marca vai pagar.
export async function createChallenge(challengeId, payload, deal = null, notifyUids = []) {
  await update(ref(db), {
    [`challenges/${challengeId}`]: payload,
    [`challengeDeals/${challengeId}`]: deal,
  });
  autoNotify(newChallengeMessage(notifyUids, challengeId, payload), { type: 'challenge', id: challengeId }, 'all');
  await logAudit('challenge.create', { type: 'challenge', id: challengeId }, { title: payload.title, type: payload.type });
}

export function newChallengeId() {
  return push(ref(db, 'challenges')).key;
}

export async function updateChallenge(challengeId, fields) {
  await update(ref(db, `challenges/${challengeId}`), { ...fields, updatedAt: Date.now() });
}

// O fecho é feito pela API para que os resultados sejam processados uma só vez no servidor.
export async function endChallenge(challengeId) {
  await adminRequest('/api/challenges/close', { challengeId, endNow: true });
  await logAudit('challenge.end', { type: 'challenge', id: challengeId });
}

export async function reactivateChallenge(challengeId, days = 7) {
  await transitionChallenge(
    challengeId,
    (c) => c.status !== 'active' && !c.processedAt,
    () => ({ status: 'active', endsAt: Date.now() + days * DAY_MS }),
    'O desafio já está activo ou já foi processado.',
  );
  await logAudit('challenge.reactivate', { type: 'challenge', id: challengeId }, { days });
}

// Desafios pagos antigos: o backend ainda pede pagamento quando type é 'paid'.
// Passá-los a Comunidade (grátis) desbloqueia as publicações.
export async function convertPaidChallengeToFree(challengeId) {
  const updates = {
    [`challenges/${challengeId}/type`]: 'free',
    [`challenges/${challengeId}/entryFee`]: 0,
    [`challenges/${challengeId}/updatedAt`]: Date.now(),
  };
  addAudit(updates, 'challenge.convert_free', { type: 'challenge', id: challengeId });
  await update(ref(db), updates);
}

// Apaga desafio + entradas + votos numa única escrita atómica.
export async function deleteChallenge(challengeId) {
  await update(ref(db), {
    [`challenges/${challengeId}`]: null,
    [`challengeDeals/${challengeId}`]: null,
    [`entries/${challengeId}`]: null,
    [`votes/${challengeId}`]: null,
  });
  await logAudit('challenge.delete', { type: 'challenge', id: challengeId });
}

// ── Marcas ──
//  sponsors/{id}        → público (nome, logótipo, site), lido pela app;
//  sponsorPrivate/{id}  → só admin (contactos e notas);
//  challengeDeals/{cid} → só admin (valor acordado, estado do pagamento, prémio).

export function newSponsorId() {
  return push(ref(db, 'sponsors')).key;
}

// Grava a marca e propaga nome/logótipo aos desafios que a usam, numa só
// escrita: a app lê `sponsor` e `sponsorLogo` directamente do desafio.
export async function saveSponsor(sponsorId, publicFields, privateFields, challenges = {}) {
  const updates = { [`sponsors/${sponsorId}/updatedAt`]: Date.now() };
  Object.entries(publicFields).forEach(([k, v]) => { updates[`sponsors/${sponsorId}/${k}`] = v; });
  Object.entries(privateFields).forEach(([k, v]) => { updates[`sponsorPrivate/${sponsorId}/${k}`] = v; });
  Object.entries(challenges).forEach(([cid, c]) => {
    if (c?.sponsorId !== sponsorId) return;
    updates[`challenges/${cid}/sponsor`] = publicFields.name;
    updates[`challenges/${cid}/sponsorLogo`] = publicFields.logoUrl || null;
  });
  addAudit(updates, 'sponsor.save', { type: 'sponsor', id: sponsorId }, { name: publicFields.name });
  await update(ref(db), updates);
}

export async function setSponsorActive(sponsorId, active) {
  await update(ref(db, `sponsors/${sponsorId}`), { active, updatedAt: Date.now() });
  await logAudit(active ? 'sponsor.activate' : 'sponsor.deactivate', { type: 'sponsor', id: sponsorId });
}

export async function updateChallengeDeal(challengeId, fields) {
  await update(ref(db, `challengeDeals/${challengeId}`), { ...fields, updatedAt: Date.now() });
  await logAudit('deal.update', { type: 'challenge', id: challengeId }, fields);
}

// ── Vencedores ──

// Em desafios com idade mínima, quem não tem idade declarada suficiente não
// pode receber prémio: fica de fora e o prémio passa ao classificado seguinte.
async function underageUids(challenge, entries) {
  const minAge = challengeMinAge(challenge);
  if (!minAge) return [];
  const demographics = (await get(ref(db, 'userDemographics'))).val() || {};
  const uids = new Set(Object.values(entries || {}).map((e) => e?.userId).filter(Boolean));
  if (challenge?.winnerId) uids.add(challenge.winnerId);
  return [...uids].filter((uid) => !meetsMinAge(minAge, userAge(demographics, uid)));
}

// Confirma o resultado e abre uma entrega por prémio (1.º, 2.º…). O prémio só
// fica "entregue" quando o admin o marca em Prémios (com BI, se 18+).
export async function confirmWinner(challengeId) {
  const entries = (await get(ref(db, `entries/${challengeId}`)).catch(() => null))?.val() || {};
  const current = (await get(ref(db, `challenges/${challengeId}`))).val();
  const excluded = await underageUids(current, entries);
  const challenge = await transitionChallenge(
    challengeId,
    (c) => c.status === 'pending_confirmation' && !c.isTie && !!c.winnerId,
    (c) => {
      const podium = rankPlaces(entries, c, challengePrizes(c).length, excluded)
        .map((p, i) => ({ place: i + 1, uid: p.uid, entryId: p.entryId }));
      return { status: 'completed', confirmedAt: Date.now(), prizePaid: false, podium };
    },
    'Este desafio já foi confirmado ou alterado por outro admin.',
  );
  const prizes = challengePrizes(challenge);
  const places = (challenge.podium || []).map((p) => ({ ...p, prize: prizes[p.place - 1] }));
  const updates = {};
  places.forEach((p) => {
    updates[`prizeDeliveries/${challengeId}/${p.place}`] = {
      place: p.place, uid: p.uid, entryId: p.entryId || null, prize: p.prize || '', status: 'pending', createdAt: Date.now(),
    };
  });
  addAudit(updates, 'winner.confirm', { type: 'challenge', id: challengeId }, { places: places.length });
  await update(ref(db), updates);
  const awarded = new Set(places.map((p) => p.uid));
  winnerMessages(challengeId, challenge, entries, places).forEach((m) => {
    const single = m.uids.length === 1 && awarded.has(m.uids[0]);
    autoNotify(m, single ? { type: 'user', id: m.uids[0] } : { type: 'challenge', id: challengeId }, single ? 'user' : 'challenge');
  });
}

// Marca um prémio como entregue. Em desafios 18+ o BI tem de ter sido verificado.
// A foto só fica pública (app e relatório) se o vencedor autorizou.
export async function markPrizeDelivered(challengeId, place, { idChecked, notes, photoUrl, photoPublic }, challenge) {
  const minAge = challenge?.alcohol ? 18 : Number(challenge?.minAge) || 0;
  if (minAge && !idChecked) throw new Error(`Desafio ${minAge}+: confirma que verificaste o BI antes de entregar.`);
  const base = `prizeDeliveries/${challengeId}/${place}`;
  const updates = {
    [`${base}/status`]: 'delivered',
    [`${base}/deliveredAt`]: Date.now(),
    [`${base}/idChecked`]: !!idChecked,
    [`${base}/notes`]: notes?.trim() || null,
    [`${base}/photoUrl`]: photoUrl || null,
    [`${base}/photoPublic`]: !!(photoUrl && photoPublic),
    [`${base}/deliveredBy`]: auth.currentUser?.uid || null,
  };
  // Na app (secção Vencedores) mostra-se "Prémio entregue" e, se autorizada, a foto.
  updates[`challenges/${challengeId}/podium/${place - 1}/delivered`] = true;
  if (photoUrl && photoPublic) updates[`challenges/${challengeId}/podium/${place - 1}/deliveryPhotoUrl`] = photoUrl;
  if (place === 1) updates[`challenges/${challengeId}/prizePaid`] = true;
  addAudit(updates, 'prize.deliver', { type: 'challenge', id: challengeId }, { place, idChecked: !!idChecked });
  await update(ref(db), updates);
}

// O premiado não pode receber (idade, não levantou no prazo…): o prémio passa
// ao classificado seguinte que ainda não ganhou nada, que é avisado.
export async function forfeitPrize(challengeId, place, reason, challenge, deliveries) {
  const current = deliveries?.[place];
  if (!current || current.status !== 'pending') throw new StaleStateError('Esta entrega já foi alterada.');
  const entries = (await get(ref(db, `entries/${challengeId}`))).val() || {};
  const taken = Object.values(deliveries || {}).flatMap((d) => [d.uid, ...(d.history || []).map((h) => h.uid)]);
  const next = nextEligible(entries, [...taken, ...(await underageUids(challenge, entries))]);
  const base = `prizeDeliveries/${challengeId}/${place}`;
  const record = {
    ...current,
    history: [...(current.history || []), { uid: current.uid, entryId: current.entryId || null, reason, at: Date.now() }],
  };
  if (next) Object.assign(record, { uid: next.uid, entryId: next.entryId, status: 'pending', createdAt: Date.now() });
  else Object.assign(record, { status: 'forfeited' });
  const updates = { [base]: record };
  if (next) updates[`challenges/${challengeId}/podium/${place - 1}`] = { place, uid: next.uid, entryId: next.entryId };
  addAudit(updates, 'prize.forfeit', { type: 'challenge', id: challengeId }, { place, reason, nextUid: next?.uid || null });
  await update(ref(db), updates);
  if (next) autoNotify(placeMessage(next.uid, place, challengeId, challenge, current.prize), { type: 'user', id: next.uid }, 'user');
  return next;
}

// Resolve um empate numa única escrita: vencedor, Snaps e registo entram juntos
// ou não entra nada. A regra de `tieResolvedAt` só aceita a primeira resolução
// de um desafio empatado, por isso um segundo clique (ou admin) é recusado.
export async function resolveTie(challengeId, entry) {
  const updates = {
    [`challenges/${challengeId}/winnerId`]: entry.userId,
    [`challenges/${challengeId}/winnerEntryId`]: entry.id,
    [`challenges/${challengeId}/winnerVotes`]: entry.votes || 0,
    [`challenges/${challengeId}/isTie`]: false,
    [`challenges/${challengeId}/tieResolvedAt`]: serverTimestamp(),
    // O vencedor já tinha recebido os Snaps de participação: recebe a diferença.
    [`users/${entry.userId}/snaps`]: increment(WINNER_SNAPS - PARTICIPATION_SNAPS),
    [`users/${entry.userId}/wins`]: increment(1),
  };
  addAudit(updates, 'winner.tie', { type: 'challenge', id: challengeId }, { winnerId: entry.userId, entryId: entry.id });
  try {
    await update(ref(db), updates);
  } catch (err) {
    if (/permission/i.test(err?.code || err?.message || '')) throw new StaleStateError('O empate já foi resolvido.');
    throw err;
  }
}

// Volta a abrir o desafio por mais `days` dias. Os Snaps já distribuídos
// são mantidos; `revertCount` permite às Cloud Functions não voltar a pagar
// a participação quando o desafio for reprocessado.
export async function revertChallenge(challengeId, days = 3) {
  await transitionChallenge(
    challengeId,
    (c) => c.status === 'pending_confirmation' && !c.processedAt,
    (c) => ({
      status: 'active',
      endsAt: Date.now() + days * DAY_MS,
      winnerId: null,
      winnerEntryId: null,
      winnerVotes: null,
      isTie: false,
      // Um novo resultado pode voltar a ser confirmado ou desempatado.
      tieResolvedAt: null,
      confirmedAt: null,
      revertedAt: Date.now(),
      revertCount: (c.revertCount || 0) + 1,
    }),
    'O desafio já não está a aguardar confirmação ou já foi processado.',
  );
  await logAudit('winner.revert', { type: 'challenge', id: challengeId }, { days });
}

// ── Utilizadores ──
// Cada acção sobre contas grava a alteração e o registo de auditoria na mesma escrita.

// `uids` aceita um ou vários utilizadores (acções em massa). `until` null = permanente.
export async function banUsers(uids, reason, until = null) {
  const now = Date.now();
  const banReason = reason?.trim() || 'Violação dos termos de uso';
  const updates = {};
  uids.forEach((uid) => {
    Object.assign(updates, {
      [`users/${uid}/banned`]: true,
      [`users/${uid}/bannedAt`]: now,
      [`users/${uid}/bannedUntil`]: until,
      [`users/${uid}/banReason`]: banReason,
    });
    addAudit(updates, 'user.ban', { type: 'user', id: uid }, { reason: banReason, until });
  });
  await update(ref(db), updates);
}

// `auto` marca no registo os banimentos temporários levantados por terem expirado.
export async function unbanUsers(uids, { auto = false } = {}) {
  const updates = {};
  uids.forEach((uid) => {
    Object.assign(updates, {
      [`users/${uid}/banned`]: false,
      [`users/${uid}/bannedAt`]: null,
      [`users/${uid}/bannedUntil`]: null,
      [`users/${uid}/banReason`]: null,
    });
    addAudit(updates, 'user.unban', { type: 'user', id: uid }, auto ? { reason: 'Prazo do banimento terminou' } : null);
  });
  await update(ref(db), updates);
}

// O aviso fica em users/{uid}/warnings, que o próprio utilizador pode ler.
export async function warnUsers(uids, reason) {
  const text = reason.trim();
  const updates = {};
  uids.forEach((uid) => {
    const id = push(ref(db, `users/${uid}/warnings`)).key;
    updates[`users/${uid}/warnings/${id}`] = { reason: text, createdAt: Date.now(), by: adminLabel() };
    updates[`users/${uid}/warningsCount`] = increment(1);
    addAudit(updates, 'user.warn', { type: 'user', id: uid }, { reason: text });
  });
  await update(ref(db), updates);
  // A app ainda não mostra os avisos: a notificação é a forma de o utilizador saber.
  autoNotify(warningMessage(uids, text), uids.length === 1 ? { type: 'user', id: uids[0] } : { type: 'push', id: 'warned' }, 'warned');
}

// Acerto manual de Snaps: saldo e histórico na mesma escrita, sempre com motivo.
export async function adjustSnaps(uid, amount, reason) {
  const id = push(ref(db, `snaps_history/${uid}`)).key;
  const updates = {
    [`users/${uid}/snaps`]: increment(amount),
    [`snaps_history/${uid}/${id}`]: {
      amount, type: 'admin_adjustment', reason: reason.trim(), createdAt: Date.now(), by: adminLabel(),
    },
  };
  addAudit(updates, 'user.snaps', { type: 'user', id: uid }, { amount, reason: reason.trim() });
  await update(ref(db), updates);
}

// Notas internas: adminNotes/{uid} só é legível por admins.
export async function addAdminNote(uid, text) {
  const id = push(ref(db, `adminNotes/${uid}`)).key;
  const updates = { [`adminNotes/${uid}/${id}`]: { text: text.trim(), createdAt: Date.now(), by: adminLabel() } };
  addAudit(updates, 'user.note', { type: 'user', id: uid });
  await update(ref(db), updates);
}

export async function deleteAdminNote(uid, noteId) {
  const updates = { [`adminNotes/${uid}/${noteId}`]: null };
  addAudit(updates, 'user.note_delete', { type: 'user', id: uid });
  await update(ref(db), updates);
}

// ── Auditoria ──
//  adminAudit/{id} → { action, target: {type, id}, details, by: {uid, email}, at }
// Só admin (regra da raiz). Acções de utilizador gravam-no atomicamente;
// as restantes registam depois de concluídas (melhor esforço).

function currentAdmin() {
  const u = auth.currentUser;
  return { uid: u?.uid || null, email: u?.email || null };
}

// Nome guardado em avisos, notas e movimentos de Snaps (a regra exige texto).
const adminLabel = () => currentAdmin().email || currentAdmin().uid || 'admin';

// `at` usa a hora do servidor: a regra de adminAudit exige-a e recusa registos
// com autor diferente da sessão, por isso não é possível forjar quem fez o quê.
function auditRecord(action, target, details) {
  return { action, target, details: details || null, by: currentAdmin(), at: serverTimestamp() };
}

function addAudit(updates, action, target, details) {
  const id = push(ref(db, 'adminAudit')).key;
  updates[`adminAudit/${id}`] = auditRecord(action, target, details);
}

async function logAudit(action, target, details) {
  try {
    await push(ref(db, 'adminAudit'), auditRecord(action, target, details));
  } catch (err) {
    console.warn('Não foi possível registar a auditoria:', err);
  }
}

// ── Moderação ──

export async function dismissReport(reportId) {
  await update(ref(db, `reports/${reportId}`), { status: 'dismissed', resolvedAt: Date.now() });
  await logAudit('report.dismiss', { type: 'report', id: reportId });
}

// Remove a entrada denunciada e mantém os contadores coerentes, numa só escrita:
//  - apaga entries/{c}/{e} e os votos que apontavam para ela (os votantes
//    podem voltar a votar noutra entrada);
//  - decrementa totalParticipants/totalVotes do desafio;
//  - fecha todas as denúncias pendentes sobre a mesma entrada.
// O ficheiro no Storage é apagado a seguir (melhor esforço).
export async function removeReportedEntry(report, { entries, votes, reports }) {
  const { challengeId, entryId } = report;
  const now = Date.now();
  const updates = {};

  const entry = entries?.[challengeId]?.[entryId];
  if (entry) {
    updates[`entries/${challengeId}/${entryId}`] = null;
    updates[`challenges/${challengeId}/totalParticipants`] = increment(-1);

    const voters = Object.entries(votes?.[challengeId] || {})
      .filter(([, v]) => v?.entryId === entryId)
      .map(([uid]) => uid);
    voters.forEach((uid) => { updates[`votes/${challengeId}/${uid}`] = null; });
    if (voters.length) updates[`challenges/${challengeId}/totalVotes`] = increment(-voters.length);
  }

  Object.entries(reports || {}).forEach(([rid, r]) => {
    if (rid === report.id || (r.status === 'pending' && r.challengeId === challengeId && r.entryId === entryId)) {
      updates[`reports/${rid}/status`] = 'removed';
      updates[`reports/${rid}/resolvedAt`] = now;
    }
  });

  addAudit(updates, 'report.remove_entry', { type: 'user', id: entry?.userId || report.reportedUserId || null }, { challengeId, entryId });
  await update(ref(db), updates);

  const mediaUrl = entry?.mediaUrl || report.mediaUrl;
  if (mediaUrl) {
    try {
      await deleteObject(storageRef(storage, mediaUrl));
    } catch (err) {
      // Não bloqueia: a entrada já foi removida da base de dados.
      console.warn('Não foi possível apagar o ficheiro do Storage:', err);
    }
  }
}

// ── Desafio de convites ──
//  inviteCampaigns/{id} → público; a app só conta convites enquanto status
//  for 'active' e endsAt não tiver passado (regras).

export async function createInviteCampaign(payload, notifyUids = []) {
  const id = push(ref(db, 'inviteCampaigns')).key;
  const updates = { [`inviteCampaigns/${id}`]: { ...payload, createdBy: adminLabel() } };
  addAudit(updates, 'invite.create', { type: 'invite', id }, { title: payload.title });
  await update(ref(db), updates);
  autoNotify(newInviteCampaignMessage(notifyUids, payload), { type: 'invite', id }, 'all');
  return id;
}

export async function endInviteCampaign(campaignId, winnerUid = null, campaign = null) {
  const updates = {
    [`inviteCampaigns/${campaignId}/status`]: 'ended',
    [`inviteCampaigns/${campaignId}/endedAt`]: serverTimestamp(),
    [`inviteCampaigns/${campaignId}/winnerUid`]: winnerUid,
  };
  addAudit(updates, 'invite.end', { type: 'invite', id: campaignId }, winnerUid ? { winnerId: winnerUid } : null);
  await update(ref(db), updates);
  if (winnerUid) autoNotify(inviteWinnerMessage(winnerUid, campaign), { type: 'user', id: winnerUid }, 'user');
}

// Anula um convite suspeito: o convidador perde 1; o número continua marcado
// como usado, por isso não volta a contar para ninguém.
export async function voidInviteAttribution(campaignId, inviteeUid, inviterUid, reason) {
  const updates = {
    [`inviteAttributions/${campaignId}/${inviteeUid}`]: null,
    [`inviteProgress/${campaignId}/${inviterUid}/count`]: increment(-1),
    [`inviteVoided/${campaignId}/${inviteeUid}`]: { inviterUid, reason: reason?.trim() || null, at: serverTimestamp(), by: adminLabel() },
  };
  addAudit(updates, 'invite.void', { type: 'user', id: inviterUid }, { reason: reason?.trim() || null, inviteeUid });
  await update(ref(db), updates);
}

// ── Notificações push ──
// O envio passa pela função /api/push (a Expo não aceita pedidos do navegador
// e os tokens só são legíveis por admins). O registo fica na auditoria.

export async function sendPushNotification({ uids, title, body, url }, auditTarget, audience) {
  const user = auth.currentUser;
  if (!user) throw new Error('Sessão expirada.');
  const token = await user.getIdToken();
  const response = await fetch('/api/push', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ uids, title, body, url }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'Não foi possível enviar as notificações.');
  await logAudit('push.send', auditTarget, { title, audience, sent: result.sent ?? 0, failed: result.failed ?? 0 });
  return result;
}

// Envia sem bloquear nem fazer falhar a acção principal (que já foi gravada).
// Se o envio falhar, o admin vê um aviso e pode reenviar em Notificações.
function autoNotify(msg, auditTarget, audience) {
  if (!msg?.uids?.length) return;
  sendPushNotification(msg, auditTarget, audience).catch((err) => {
    console.warn('Notificação automática falhou:', err);
    toast.warning('A acção foi feita, mas a notificação não foi enviada', { description: err?.message });
  });
}

// ── Contas de acesso (Firebase Auth) ──
// Só o servidor pode ler e mexer no Auth: passa pela função /api/admin-auth.

async function adminAuthRequest(query = '', body = null) {
  const user = auth.currentUser;
  if (!user) throw new Error('Sessão expirada.');
  const token = await user.getIdToken();
  const response = await fetch(`/api/admin-auth${query}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'Não foi possível falar com o Firebase Auth.');
  return result;
}

export const fetchAuthAccounts = () => adminAuthRequest();

export async function fetchAuthAccount(uid) {
  return (await adminAuthRequest(`?uid=${encodeURIComponent(uid)}`)).account;
}

const accountLabel = (a) => a?.email || a?.phone || a?.uid;

export async function revokeAuthSessions(account) {
  await adminAuthRequest('?action=revoke', { uid: account.uid });
  await logAudit('auth.revoke', { type: 'user', id: account.uid }, { account: accountLabel(account) });
}

export async function deleteAuthAccount(account) {
  await adminAuthRequest('?action=delete', { uid: account.uid });
  await logAudit('auth.delete', { type: 'user', id: account.uid }, { account: accountLabel(account) });
}

// ── Dados da empresa (relatórios) ──

export async function saveCompanySettings(fields) {
  const updates = {};
  Object.entries(fields).forEach(([k, v]) => { updates[`adminSettings/company/${k}`] = v; });
  updates['adminSettings/company/updatedAt'] = Date.now();
  addAudit(updates, 'company.save', { type: 'company', id: 'votasnap' }, null);
  await update(ref(db), updates);
}
