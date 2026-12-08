/*
 * vt-lock.js – the optional passphrase lock of 🔐 Key vault (the locking half is in assets/common.js).
 *   VT.setup(pass, autoMin) – makes an ECDH P-256 key pair; the PRIVATE key is encrypted with AES-GCM
 *                             using a key from the passphrase (PBKDF2-SHA-256, 600 000 rounds, random salt)
 *   VT.unlock(pass)         – decrypts the private key, opens every locked box and puts the keys back
 *                             (a key typed in while locked is newer and wins)
 *   VT.change(old, new)     – new passphrase (same key pair)        VT.reset() – forget the lock and the locked keys
 * The passphrase is never stored. Wrong passphrase = AES-GCM refuses to decrypt.
 */
window.VT = window.VT || {};
(function (VT) {
  'use strict';
  const ITER = 600000, te = new TextEncoder();
  const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u)));
  const unb64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
  const passKey = async (pass, salt, iter) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter },
    await crypto.subtle.importKey('raw', te.encode(pass), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  VT.strong = p => String(p || '').length >= 10;

  async function wrap(pass, pkcs8, iter) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await passKey(pass, salt, iter), pkcs8);
    return { salt: b64(salt), iv: b64(iv), priv: b64(ct), iter };
  }
  async function privateKey(pass) {
    const L = HUB.vault.lock(); if (!L) throw new Error('No lock is set up');
    let pkcs8;
    try { pkcs8 = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(L.iv) }, await passKey(pass, unb64(L.salt), L.iter || ITER), unb64(L.priv)); }
    catch { throw new Error('Wrong passphrase'); }
    return { pkcs8, key: await crypto.subtle.importKey('pkcs8', pkcs8, { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveKey']) };
  }

  VT.setup = async (pass, autoMin) => {
    if (!VT.strong(pass)) throw new Error('Use at least 10 characters');
    const kp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey']);
    const w = await wrap(pass, await crypto.subtle.exportKey('pkcs8', kp.privateKey), ITER);
    HUB.store.set('vaultLock', Object.assign({ v: 1, pub: b64(await crypto.subtle.exportKey('raw', kp.publicKey)), autoMin: Number(autoMin) || 0, made: Date.now() }, w));
    HUB.store.set('vaultActive', Date.now());
  };
  VT.unlock = async pass => {
    const { key } = await privateKey(pass), boxes = HUB.vault.sealed();
    const out = {};
    for (const b of boxes) {
      const aes = await crypto.subtle.deriveKey({ name: 'ECDH', public: await crypto.subtle.importKey('raw', unb64(b.epk), { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, key, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      Object.assign(out, JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(b.iv) }, aes, unb64(b.ct)))));   // later boxes win
    }
    let n = 0;
    Object.entries(out).forEach(([k, v]) => { if (!HUB.vault.SEALABLE.includes(k)) return; if (!HUB.vault.present().includes(k)) { localStorage.setItem(k, v); n++; } });
    HUB.store.set('vaultSealed', []); HUB.store.set('vaultActive', Date.now());
    return n;
  };
  VT.change = async (oldPass, newPass) => {
    if (!VT.strong(newPass)) throw new Error('Use at least 10 characters');
    const { pkcs8 } = await privateKey(oldPass);
    HUB.store.set('vaultLock', Object.assign({}, HUB.vault.lock(), await wrap(newPass, pkcs8, ITER)));
  };
  VT.setAuto = min => HUB.store.set('vaultLock', Object.assign({}, HUB.vault.lock(), { autoMin: Number(min) || 0 }));
  VT.reset = () => { HUB.store.set('vaultSealed', []); try { localStorage.removeItem('hub:vaultLock'); } catch { /* ignore */ } };
})(window.VT);
