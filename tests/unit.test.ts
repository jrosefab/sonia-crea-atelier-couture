import assert from 'node:assert/strict'
import { test } from 'node:test'
import { existsSync } from 'node:fs'
import { SERVICES, validateContact } from '../functions/src/contact.ts'
import { initialContent, moveCreation, parseSiteContent, positionCreation } from '../src/data/site.ts'
import { MAX_IMAGE_SIZE, validateImage } from '../src/lib/images.ts'

const valid = {
  name: ' Un client ', email: 'client@example.com', phone: '+33 6 12 34 56 78',
  service: SERVICES[0], budget: 150.50, date: '2027-01-20',
  message: 'Une robe traditionnelle pour une cérémonie.',
  consent: true, website: '', requestId: 'b7efec80-8801-4209-a940-a3c6a03dbabd',
}

test('contact validates every service, trims text and preserves the budget', () => {
  for (const service of SERVICES) {
    assert.equal(validateContact({ ...valid, service }).service, service)
  }
  const result = validateContact(valid)
  assert.equal(result.name, 'Un client')
  assert.equal(result.budget, 150.50)
  assert.equal(validateContact({ ...valid, phone: '', date: '', budget: 0 }).budget, 0)
  assert.equal(validateContact({ ...valid, budget: 100000 }).budget, 100000)
})

test('contact rejects invalid inputs at the server boundary', () => {
  for (const patch of [
    { name: ' ' }, { email: 'invalid' }, { phone: 'not a phone' },
    { service: 'unsupported' }, { budget: -1 }, { budget: 100000.01 },
    { budget: NaN }, { budget: Infinity }, { budget: '150' }, { budget: .001 },
    { date: '2027-02-30' }, { date: 'yesterday' }, { message: 'short' },
    { message: 'x'.repeat(3001) }, { consent: false }, { website: 'spam' },
    { requestId: '../contacts' },
  ]) assert.throws(() => validateContact({ ...valid, ...patch }))
  assert.throws(() => validateContact(null))
  assert.throws(() => validateContact([]))
})

test('gallery reorder is immutable and safe at either boundary', () => {
  const moved = moveCreation(initialContent, initialContent.gallery[0].id, 1)
  assert.equal(moved.gallery[1].id, initialContent.gallery[0].id)
  assert.equal(moved.gallery[0].id, initialContent.gallery[1].id)
  assert.notEqual(moved.gallery, initialContent.gallery)
  assert.equal(moveCreation(initialContent, initialContent.gallery[0].id, -1), initialContent)
  assert.equal(moveCreation(initialContent, initialContent.gallery.at(-1)!.id, 1), initialContent)
  assert.equal(moveCreation(initialContent, 'missing', 1), initialContent)
})

test('gallery shape, unique IDs, safe URLs and referenced assets are checked', () => {
  assert.deepEqual(parseSiteContent(initialContent), initialContent)
  assert.deepEqual(parseSiteContent({ gallery: [], portrait: null }), { gallery: [], portrait: null })
  for (const item of initialContent.gallery) assert.ok(existsSync(`public${item.url}`), item.url)
  assert.ok(existsSync('public/documents/cv-sonia.pdf'))
  assert.throws(() => parseSiteContent({ gallery: [initialContent.gallery[0], initialContent.gallery[0]], portrait: null }))
  assert.throws(() => parseSiteContent({ ...initialContent, gallery: [{ ...initialContent.gallery[0], url: 'javascript:alert(1)' }] }))
  assert.throws(() => parseSiteContent({ ...initialContent, portrait: { url: 'https://unknown.example/me.jpg', storagePath: 'site/me' } }))
  assert.throws(() => parseSiteContent({ gallery: new Array(101), portrait: null }))
})

test('direct positioning shifts other images without losing their relative order', () => {
  const id = initialContent.gallery.at(-1)!.id
  const first = positionCreation(initialContent, id, 0)
  assert.equal(first.gallery[0].id, id)
  assert.deepEqual(first.gallery.slice(1), initialContent.gallery.slice(0, -1))
  assert.deepEqual(positionCreation(first, id, first.gallery.length - 1), initialContent)
  assert.equal(initialContent.gallery.at(-1)!.id, id)
  for (const target of [-1, initialContent.gallery.length, 0.5, NaN]) {
    assert.equal(positionCreation(initialContent, id, target), initialContent)
  }
  assert.equal(positionCreation(initialContent, 'missing', 0), initialContent)
  assert.equal(positionCreation(first, id, 0), first)
})

test('image validation enforces the exact 8 MiB limit and supported types', () => {
  for (const type of ['image/jpeg', 'image/png', 'image/webp']) validateImage({ type, size: MAX_IMAGE_SIZE })
  assert.throws(() => validateImage({ type: 'image/jpeg', size: MAX_IMAGE_SIZE + 1 }))
  assert.throws(() => validateImage({ type: 'image/jpeg', size: 0 }))
  assert.throws(() => validateImage({ type: 'image/svg+xml', size: 100 }))
})
