// Rótulos do registo de acções (adminAudit). Chave = `action` gravada em actions.js.
export const AUDIT_ACTIONS = {
  'user.ban': { label: 'Baniu', group: 'Utilizadores' },
  'user.unban': { label: 'Levantou banimento de', group: 'Utilizadores' },
  'user.warn': { label: 'Avisou', group: 'Utilizadores' },
  'user.snaps': { label: 'Acertou Snaps de', group: 'Utilizadores' },
  'user.note': { label: 'Adicionou nota a', group: 'Utilizadores' },
  'user.note_delete': { label: 'Apagou nota de', group: 'Utilizadores' },
  'auth.revoke': { label: 'Terminou as sessões de', group: 'Contas de acesso' },
  'auth.delete': { label: 'Apagou a conta de acesso', group: 'Contas de acesso' },
  'challenge.create': { label: 'Criou o desafio', group: 'Desafios' },
  'challenge.end': { label: 'Encerrou o desafio', group: 'Desafios' },
  'challenge.reactivate': { label: 'Reactivou o desafio', group: 'Desafios' },
  'challenge.delete': { label: 'Apagou o desafio', group: 'Desafios' },
  'challenge.convert_free': { label: 'Tornou gratuito o desafio', group: 'Desafios' },
  'winner.confirm': { label: 'Confirmou o vencedor de', group: 'Vencedores' },
  'winner.tie': { label: 'Resolveu o empate de', group: 'Vencedores' },
  'winner.revert': { label: 'Reverteu o desafio', group: 'Vencedores' },
  'prize.deliver': { label: 'Entregou um prémio de', group: 'Vencedores' },
  'prize.forfeit': { label: 'Passou ao seguinte um prémio de', group: 'Vencedores' },
  'sponsor.save': { label: 'Guardou a marca', group: 'Marcas' },
  'sponsor.activate': { label: 'Activou a marca', group: 'Marcas' },
  'sponsor.deactivate': { label: 'Desactivou a marca', group: 'Marcas' },
  'deal.update': { label: 'Alterou o acordo de', group: 'Marcas' },
  'report.dismiss': { label: 'Arquivou a denúncia', group: 'Moderação' },
  'report.remove_entry': { label: 'Removeu publicação de', group: 'Moderação' },
  'invite.create': { label: 'Iniciou o desafio de convites', group: 'Convites' },
  'invite.end': { label: 'Encerrou o desafio de convites', group: 'Convites' },
  'invite.void': { label: 'Anulou um convite de', group: 'Convites' },
  'push.send': { label: 'Enviou notificação a', group: 'Notificações' },
  'company.save': { label: 'Actualizou os dados da', group: 'Marcas' },
};

const PUSH_AUDIENCE_LABELS = { all: 'todos os utilizadores', inactive: 'utilizadores inactivos', warned: 'utilizadores avisados' };

export const AUDIT_GROUPS = [...new Set(Object.values(AUDIT_ACTIONS).map((a) => a.group))];

// Nome legível do alvo de um registo, a partir dos dados já carregados.
export function auditTargetLabel(target, { users = {}, challenges = {}, sponsors = {}, inviteCampaigns = {} }) {
  if (!target?.id) return '—';
  if (target.type === 'user') return users[target.id]?.username ? `@${users[target.id].username}` : target.id;
  if (target.type === 'challenge') return challenges[target.id]?.title ? `"${challenges[target.id].title}"` : target.id;
  if (target.type === 'sponsor') return sponsors[target.id]?.name || target.id;
  if (target.type === 'invite') return inviteCampaigns[target.id]?.title ? `"${inviteCampaigns[target.id].title}"` : target.id;
  if (target.type === 'push') return PUSH_AUDIENCE_LABELS[target.id] || target.id;
  if (target.type === 'company') return 'VotaSnap';
  return target.id;
}

export function auditTargetLink(target, { challenges = {} } = {}) {
  if (!target?.id) return null;
  if (target.type === 'user') return `/ul/${target.id}`;
  if (target.type === 'sponsor') return `/marcas/${target.id}`;
  if (target.type === 'invite') return '/convites';
  if (target.type === 'push') return '/notificacoes';
  if (target.type === 'challenge' && challenges[target.id]) return `/cl?q=${encodeURIComponent(challenges[target.id].title || '')}`;
  return null;
}

// Resumo dos detalhes guardados (motivo, valor, prazo).
export function auditDetails(entry) {
  const d = entry.details || {};
  const parts = [];
  if (d.account) parts.push(d.account);
  if (d.amount != null) parts.push(`${d.amount > 0 ? '+' : ''}${d.amount} Snaps`);
  if (d.reason) parts.push(d.reason);
  if (entry.action === 'push.send') parts.push(`"${d.title || ''}" · ${d.sent ?? 0} entregue(s)${d.failed ? `, ${d.failed} falhada(s)` : ''}`);
  if (entry.action === 'user.ban') parts.push(d.until ? `até ${new Date(d.until).toLocaleDateString('pt-MZ')}` : 'permanente');
  if (d.amountMzn != null) parts.push(`${d.amountMzn} MZN`);
  if (d.paymentStatus) parts.push(d.paymentStatus === 'paid' ? 'pago' : 'por pagar');
  return parts.join(' · ');
}
