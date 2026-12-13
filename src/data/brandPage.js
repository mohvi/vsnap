// Campos públicos da página da marca na app (sponsors/{id}): descrição,
// redes sociais e promoções. Valida e normaliza o que o painel grava.

export const ABOUT_MAX = 280;
export const PROMOS_MAX = 3;

const isUrl = (v) => /^https?:\/\/\S+$/i.test(v);

// "@marca", "marca" ou um link do Instagram → link completo.
export function normalizeInstagram(raw) {
  const v = (raw || '').trim();
  if (!v) return { value: null };
  if (isUrl(v)) {
    return /instagram\.com\//i.test(v) ? { value: v } : { error: 'O Instagram tem de ser @nome ou um link do instagram.com.' };
  }
  const handle = v.replace(/^@/, '');
  if (!/^[A-Za-z0-9._]{1,30}$/.test(handle)) return { error: 'O Instagram tem de ser @nome (letras, números, . e _).' };
  return { value: `https://instagram.com/${handle}` };
}

export function normalizeFacebook(raw) {
  const v = (raw || '').trim();
  if (!v) return { value: null };
  if (!isUrl(v) || !/(facebook|fb)\.(com|me)\//i.test(v)) return { error: 'O Facebook tem de ser um link (https://facebook.com/...).' };
  return { value: v };
}

// Número de Moçambique → só dígitos com 258 (formato do wa.me).
export function normalizeWhatsapp(raw) {
  const digits = (raw || '').replace(/\D/g, '');
  if (!digits) return { value: null };
  const local = digits.startsWith('258') ? digits.slice(3) : digits;
  if (!/^8[2-7]\d{7}$/.test(local)) return { error: 'O WhatsApp tem de ser um número moçambicano (ex: 84 000 0000).' };
  return { value: `258${local}` };
}

// "2027-01-31" → fim desse dia em Maputo (UTC+2), em milissegundos.
export function untilToTimestamp(date) {
  if (!date) return null;
  const t = Date.parse(`${date}T23:59:59+02:00`);
  return Number.isFinite(t) ? t : null;
}

function timestampToDate(ms) {
  if (!Number.isFinite(ms)) return '';
  return new Date(ms + 2 * 3600 * 1000).toISOString().slice(0, 10);
}

// Promoções gravadas (lista ou objecto) → linhas do formulário.
export function promosToForm(promos) {
  const list = Array.isArray(promos) ? promos : Object.values(promos || {});
  return list.filter(Boolean).slice(0, PROMOS_MAX).map(p => ({
    title: p.title || '', text: p.text || '', link: p.link || '', until: timestampToDate(p.until),
  }));
}

// Formulário → campos a gravar em sponsors/{id}, ou o primeiro erro encontrado.
export function brandPageFields(form, promos = []) {
  const about = (form.about || '').trim();
  if (about.length > ABOUT_MAX) return { error: `O "Sobre" tem no máximo ${ABOUT_MAX} letras.` };
  const instagram = normalizeInstagram(form.instagram);
  if (instagram.error) return { error: instagram.error };
  const facebook = normalizeFacebook(form.facebook);
  if (facebook.error) return { error: facebook.error };
  const whatsapp = normalizeWhatsapp(form.whatsapp);
  if (whatsapp.error) return { error: whatsapp.error };

  const cleanPromos = [];
  for (const p of promos.slice(0, PROMOS_MAX)) {
    const title = (p.title || '').trim();
    const text = (p.text || '').trim();
    const link = (p.link || '').trim();
    if (!title && !text && !link) continue; // linha vazia: ignora
    if (!title) return { error: 'Cada promoção precisa de um título.' };
    if (link && !isUrl(link)) return { error: 'O link da promoção tem de começar por http:// ou https://' };
    cleanPromos.push({
      title: title.slice(0, 60), text: text.slice(0, 200) || null, link: link || null, until: untilToTimestamp(p.until),
    });
  }

  return {
    fields: {
      about: about || null,
      instagram: instagram.value,
      facebook: facebook.value,
      whatsapp: whatsapp.value,
      promos: cleanPromos.length ? cleanPromos : null,
    },
  };
}
