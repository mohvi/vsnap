import { describe, expect, it } from 'vitest';
import security from '../../api/_lib/security.js';
import { isFlagged, sharedAccountUids } from './users';

const { appCheckMode, checkAppCheck, forwardHeaders } = security;

const ok = async () => ({ appId: 'x' });
const bad = async () => { throw new Error('inválido'); };

describe('App Check na porta de participar e votar', () => {
  it('lê o modo da Vercel, com "monitor" por omissão', () => {
    expect(appCheckMode({})).toBe('monitor');
    expect(appCheckMode({ APP_CHECK_MODE: 'ENFORCE' })).toBe('enforce');
    expect(appCheckMode({ APP_CHECK_MODE: 'xyz' })).toBe('monitor');
  });

  it('em "monitor" nunca recusa, mas diz o que encontrou', async () => {
    expect(await checkAppCheck(undefined, ok, 'monitor')).toEqual({ ok: true, reason: 'missing' });
    expect(await checkAppCheck('t', bad, 'monitor')).toEqual({ ok: true, reason: 'invalid' });
  });

  it('em "enforce" recusa sem token ou com token falso', async () => {
    expect(await checkAppCheck(undefined, ok, 'enforce')).toEqual({ ok: false, reason: 'missing' });
    expect(await checkAppCheck('t', bad, 'enforce')).toEqual({ ok: false, reason: 'invalid' });
    expect(await checkAppCheck('t', ok, 'enforce')).toEqual({ ok: true, reason: 'valid' });
    expect(await checkAppCheck(undefined, bad, 'off')).toEqual({ ok: true, reason: 'off' });
  });

  it('passa ao backend só os cabeçalhos de segurança com formato válido', () => {
    expect(forwardHeaders({
      'x-firebase-appcheck': 'eyJ.abc-_.def', 'x-device-id': 'a1b2c3d4', authorization: 'Bearer x',
    })).toEqual({ 'x-firebase-appcheck': 'eyJ.abc-_.def', 'x-device-id': 'a1b2c3d4' });
    expect(forwardHeaders({ 'x-device-id': 'a b\r\nX: y' })).toEqual({});
    expect(forwardHeaders()).toEqual({});
  });
});

describe('risco no painel', () => {
  it('junta as contas do mesmo aparelho e do mesmo telemóvel', () => {
    const user = {
      uid: 'ana',
      riskFlags: { sharedPushToken: true, sharedWithUids: ['rui'], sharedDevice: true, sharedDeviceUids: ['rui', 'eva', 'ana'] },
    };
    expect(isFlagged(user)).toBe(true);
    expect(sharedAccountUids(user)).toEqual(['rui', 'eva']);
    expect(isFlagged({ riskFlags: {} })).toBe(false);
  });
});
