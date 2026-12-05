import { describe, expect, it } from 'vitest';
import security from '../../api/_lib/security.js';
import { isFlagged, sharedAccountUids } from './users';

const { appCheckMode, checkAppCheck, deviceConflict, deviceKey, deviceLimitOn, recordDevice, sharedAccounts } = security;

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
});

describe('um telemóvel, uma conta por desafio', () => {
  it('guarda só um hash do ID do telemóvel e recusa IDs estranhos', () => {
    const key = deviceKey('a1b2c3d4e5f60718', 'sal');
    expect(key).toMatch(/^[0-9a-f]{32}$/);
    expect(key).toBe(deviceKey('a1b2c3d4e5f60718', 'sal'));
    expect(key).not.toBe(deviceKey('a1b2c3d4e5f60718', 'outro'));
    expect(deviceKey('../../x')).toBeNull();
    expect(deviceKey('')).toBeNull();
  });

  it('só há conflito com outra conta', () => {
    expect(deviceConflict(null, 'ana')).toBe(false);
    expect(deviceConflict({ uid: 'ana' }, 'ana')).toBe(false);
    expect(deviceConflict({ uid: 'rui' }, 'ana')).toBe(true);
    expect(deviceLimitOn({})).toBe(true);
    expect(deviceLimitOn({ DEVICE_LIMIT: 'off' })).toBe(false);
  });

  it('ordena as contas do telemóvel da mais recente', () => {
    expect(sharedAccounts({ a: 1, b: 3, c: 2 })).toEqual(['b', 'c', 'a']);
  });

  it('sinaliza todas as contas quando há mais de uma no mesmo telemóvel', async () => {
    const store = { 'deviceAccounts/k': { ana: 1 } };
    let updates = null;
    const db = {
      ref: (path = '') => ({
        child: (uid) => ({ set: async (v) => { store[path] = { ...store[path], [uid]: v }; } }),
        get: async () => ({ val: () => store[path] }),
        update: async (u) => { updates = u; },
      }),
    };
    expect(await recordDevice(db, 'k', 'rui', 5)).toEqual(['rui', 'ana']);
    expect(updates).toEqual({
      'users/rui/riskFlags/sharedDevice': true,
      'users/rui/riskFlags/sharedDeviceUids': ['ana'],
      'users/ana/riskFlags/sharedDevice': true,
      'users/ana/riskFlags/sharedDeviceUids': ['rui'],
    });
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
