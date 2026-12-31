import assert from 'node:assert/strict'
import test from 'node:test'
import { LEGACY_REDIRECTS } from '../../apps/web/src/legacy-redirects.ts'
import { legacyRedirectRoutes, resolveLegacyRedirects } from '../../apps/web/src/redirects.ts'

const slugRedirect = (fromPath: string, toPath: string) => ({
  id: fromPath,
  entityType: 'product' as const,
  entityId: null,
  fromPath,
  toPath,
  statusCode: 301 as const,
  createdAt: '2026-01-01T00:00:00Z',
})

test('legacy sources are old-shop paths and targets are never the homepage or another source', () => {
  const entries = Object.entries(LEGACY_REDIRECTS)
  assert.equal(entries.length, 310)
  for (const [from, to] of entries) {
    assert.match(from, /^\/(product|product-category|product-tag)\/[^?#]*[^/]$|^\/about-3$/)
    assert.match(to, /^\/(shop\/[a-z0-9-]+|grades\/grade-[3-7]|packages|about)$/)
    assert.ok(!(to in LEGACY_REDIRECTS), `${from} would chain through ${to}`)
  }
})

test('grade products keep their grade', () => {
  for (const [from, to] of Object.entries(LEGACY_REDIRECTS)) {
    const grade = /grade-\d/.exec(from)?.[0]
    if (grade && to !== '/packages') assert.ok(to.includes(grade), `${from} -> ${to}`)
  }
})

test('a renamed target is followed and a missing target is skipped', () => {
  const { active, skipped } = resolveLegacyRedirects(
    { '/product/a': '/shop/a', '/product/b': '/shop/b', '/product/c': '/shop/c' },
    [slugRedirect('/shop/b', '/shop/b-2027')],
    ['/shop/a', '/shop/b-2027'],
  )
  assert.deepEqual(active, [
    { fromPath: '/product/a', toPath: '/shop/a' },
    { fromPath: '/product/b', toPath: '/shop/b-2027' },
  ])
  assert.deepEqual(skipped, ['/product/c'])
})

test('routes match with and without a trailing slash, and nothing longer', () => {
  const [route] = legacyRedirectRoutes([{ fromPath: '/product/a', toPath: '/shop/a' }])
  assert.equal(route.status, 301)
  assert.deepEqual(route.headers, { Location: '/shop/a' })
  const src = new RegExp(route.src!)
  assert.ok(src.test('/product/a'))
  assert.ok(src.test('/product/a/'))
  assert.ok(!src.test('/product/a-2'))
  assert.ok(!src.test('/product/a/feed/'))
})
