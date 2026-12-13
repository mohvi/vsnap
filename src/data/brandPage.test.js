import { describe, expect, it } from 'vitest';
import {
  brandPageFields, normalizeFacebook, normalizeInstagram, normalizeWhatsapp, promosToForm, untilToTimestamp,
} from './brandPage';

describe('página da marca', () => {
  it('normaliza o Instagram', () => {
    expect(normalizeInstagram('@bar.wimbi').value).toBe('https://instagram.com/bar.wimbi');
    expect(normalizeInstagram('https://instagram.com/x').value).toBe('https://instagram.com/x');
    expect(normalizeInstagram('').value).toBeNull();
    expect(normalizeInstagram('nome com espaço').error).toBeTruthy();
    expect(normalizeInstagram('https://example.com/x').error).toBeTruthy();
  });

  it('normaliza o WhatsApp moçambicano', () => {
    expect(normalizeWhatsapp('84 000 0000').value).toBe('258840000000');
    expect(normalizeWhatsapp('+258 87 123 4567').value).toBe('258871234567');
    expect(normalizeWhatsapp('12345').error).toBeTruthy();
  });

  it('só aceita links do Facebook', () => {
    expect(normalizeFacebook('https://facebook.com/marca').value).toBe('https://facebook.com/marca');
    expect(normalizeFacebook('facebook.com/marca').error).toBeTruthy();
  });

  it('guarda a validade da promoção no fim do dia em Maputo', () => {
    expect(new Date(untilToTimestamp('2027-01-31')).toISOString()).toBe('2027-01-31T21:59:59.000Z');
    expect(untilToTimestamp('')).toBeNull();
  });

  it('ignora promoções vazias e exige título', () => {
    const ok = brandPageFields({ about: ' Bar na praia ' }, [
      { title: '2 por 1', text: '', link: '', until: '' },
      { title: '', text: '', link: '', until: '' },
    ]);
    expect(ok.fields.about).toBe('Bar na praia');
    expect(ok.fields.promos).toEqual([{ title: '2 por 1', text: null, link: null, until: null }]);
    expect(brandPageFields({}, [{ title: '', text: 'x', link: '', until: '' }]).error).toBeTruthy();
    expect(brandPageFields({}, []).fields.promos).toBeNull();
  });

  it('volta a pôr as promoções no formulário', () => {
    const until = untilToTimestamp('2027-02-10');
    expect(promosToForm([{ title: 'A', until }])).toEqual([{ title: 'A', text: '', link: '', until: '2027-02-10' }]);
    expect(promosToForm(null)).toEqual([]);
  });
});
