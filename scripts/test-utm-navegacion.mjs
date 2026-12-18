import assert from 'node:assert/strict';
import vm from 'node:vm';
import { guiaPage } from '../src/pages-funnel.js';

const script = [...guiaPage().matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .find(match => match[1].includes('cf_funnel_utm'))[1];
const storage = new Map();
function navigate(href, blocked = false) {
  const location = { href };
  const history = { state: null, replaceState(_state, _title, url) { location.href = url; } };
  const sessionStorage = {
    getItem(key) { if (blocked) throw Error('blocked'); return storage.get(key); },
    setItem(key, value) { if (blocked) throw Error('blocked'); storage.set(key, value); }
  };
  vm.runInNewContext(script, { URL, location, history, sessionStorage });
  return new URL(location.href);
}
navigate('https://content-fuel.com/vsl/sistema?utm_source=ig&utm_campaign=primera');
const next = navigate('https://content-fuel.com/guia?ref=x#form');
assert.equal(next.searchParams.get('utm_source'), 'ig');
assert.equal(next.searchParams.get('utm_campaign'), 'primera');
assert.equal(next.searchParams.get('ref'), 'x');
assert.equal(next.hash, '#form');
navigate('https://content-fuel.com/diagnostico?utm_source=tiktok');
const latest = navigate('https://content-fuel.com/vsl/llamada');
assert.equal(latest.searchParams.get('utm_source'), 'tiktok');
assert.equal(latest.searchParams.has('utm_campaign'), false);
assert.equal(navigate('https://content-fuel.com/guia', true).pathname, '/guia');
console.log('OK: UTM conservadas durante la sesión, nueva campaña y almacenamiento bloqueado.');
