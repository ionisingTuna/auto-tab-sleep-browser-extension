import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, normaliseSites, validateSettings, sleepBlocker } from './policy.mjs';
const tab = { url: 'https://example.org/', status: 'complete', lastAccessed: 1000 };

test('protects pinned, audible, discarded, active and unavailable tabs', () => {
  for (const override of [{ pinned: true }, { audible: true }, { discarded: true }, { active: true },
    { incognito: true }, { autoDiscardable: false }, { status: 'loading' }, { pendingUrl: 'https://new.test' },
    { url: 'about:blank' }, { url: '' }]) assert.ok(sleepBlocker({ ...tab, ...override }, DEFAULTS));
  assert.equal(sleepBlocker({ ...tab, active: true }, DEFAULTS, { allowActive: true }), null);
  assert.ok(sleepBlocker({ ...tab, active: true, pinned: true }, DEFAULTS, { allowActive: true }));
});

test('sleep candidates must meet the configured idle timeout', () => {
  const options = { automatic: true, now: 1000 + 30 * 60_000 };
  assert.equal(sleepBlocker(tab, DEFAULTS, options), null);
  assert.ok(sleepBlocker(tab, DEFAULTS, { ...options, now: options.now - 1 }));
  assert.ok(sleepBlocker({ ...tab, lastAccessed: NaN }, DEFAULTS, options));
  assert.ok(sleepBlocker(tab, { ...DEFAULTS, enabled: false }, options));
  assert.equal(sleepBlocker(tab, { ...DEFAULTS, enabled: false }), null);
});

test('keep-awake matches exact hosts and subdomains, not suffix collisions', () => {
  const options = { ...DEFAULTS, sites: ['example.org'] };
  for (const host of ['example.org', 'jobs.example.org', 'jobs.example.org.']) {
    assert.equal(sleepBlocker({ ...tab, url: `https://${host}` }, options), 'On your keep-awake list');
  }
  for (const host of ['notexample.org', 'example.org.other.test']) {
    assert.equal(sleepBlocker({ ...tab, url: `https://${host}` }, options), null);
  }
});

test('settings normalise hostnames and reject invalid values', () => {
  assert.deepEqual(normaliseSites(' *.Example.org\nexample.org., münchen.example '), ['example.org', 'xn--mnchen-3ya.example']);
  for (const value of ['https://example.org', 'evil.org@google.com', 'example.org:9000', '-example.org', 'example..org']) {
    assert.throws(() => normaliseSites(value));
  }
  for (const minutes of [0, 1441, 1.5, NaN]) {
    assert.throws(() => validateSettings({ minutes, siteText: '' }));
  }
});
