import { after, before, test } from 'node:test'
import { readFileSync } from 'node:fs'
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { deleteDoc, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore'
import { deleteObject, getBytes, ref, uploadBytes } from 'firebase/storage'

let environment: RulesTestEnvironment
before(async () => {
  environment = await initializeTestEnvironment({
    projectId: 'demo-sonia',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
    storage: { rules: readFileSync('storage.rules', 'utf8') },
  })
})
after(async () => { await environment?.cleanup() })

const password = { firebase: { sign_in_provider: 'password' } }

test('public can read site content but cannot read contacts or change content', async () => {
  const db = environment.unauthenticatedContext().firestore()
  await assertSucceeds(getDoc(doc(db, 'site/content')))
  await assertFails(getDoc(doc(db, 'contacts/test')))
  await assertFails(setDoc(doc(db, 'site/content'), { gallery: [], portrait: null }))
  await assertFails(setDoc(doc(db, 'contacts/test'), { name: 'unvalidated' }))
})

test('only password-authenticated accounts can manage the site', async () => {
  const admin = environment.authenticatedContext('sonia', password).firestore()
  const anonymous = environment.authenticatedContext('anonymous', { firebase: { sign_in_provider: 'anonymous' } }).firestore()
  await assertFails(setDoc(doc(anonymous, 'site/content'), { gallery: [], portrait: null }))
  await assertSucceeds(setDoc(doc(admin, 'site/content'), { gallery: [], portrait: null }))
  await assertFails(setDoc(doc(admin, 'site/content'), { gallery: [], portrait: null, unexpected: 'value' }))
  await assertFails(setDoc(doc(admin, 'site/content'), { gallery: new Array(101).fill('image'), portrait: null }))
  await assertFails(setDoc(doc(admin, 'private/data'), { arbitrary: true }))
})

test('admin can read, track and delete requests, but cannot alter client data or create unvalidated requests', async () => {
  await environment.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'contacts/test'), { name: 'Client', budget: 150, status: 'new' })
  })
  const db = environment.authenticatedContext('sonia', password).firestore()
  await assertSucceeds(getDoc(doc(db, 'contacts/test')))
  await assertSucceeds(updateDoc(doc(db, 'contacts/test'), { status: 'in-progress' }))
  await assertSucceeds(updateDoc(doc(db, 'contacts/test'), { status: 'completed' }))
  await assertFails(updateDoc(doc(db, 'contacts/test'), { status: 'unsupported' }))
  await assertFails(updateDoc(doc(db, 'contacts/test'), { budget: 0 }))
  await assertFails(setDoc(doc(db, 'contacts/other'), { name: 'unvalidated' }))
  await assertSucceeds(deleteDoc(doc(db, 'contacts/test')))
})

test('public images are readable, upload requires password auth and correct size/type/path', async () => {
  const admin = environment.authenticatedContext('sonia', password).storage()
  const publicStorage = environment.unauthenticatedContext().storage()
  const anonymous = environment.authenticatedContext('anonymous', { firebase: { sign_in_provider: 'anonymous' } }).storage()
  const image = new Uint8Array([1, 2, 3])
  await assertFails(uploadBytes(ref(publicStorage, 'site/public-upload'), image, { contentType: 'image/jpeg' }))
  await assertFails(uploadBytes(ref(anonymous, 'site/anonymous-upload'), image, { contentType: 'image/jpeg' }))
  await assertSucceeds(uploadBytes(ref(admin, 'site/image'), image, { contentType: 'image/jpeg' }))
  await assertSucceeds(getBytes(ref(publicStorage, 'site/image')))
  await assertFails(deleteObject(ref(publicStorage, 'site/image')))
  await assertFails(uploadBytes(ref(admin, 'site/script'), image, { contentType: 'image/svg+xml' }))
  await assertFails(uploadBytes(ref(admin, 'other/image'), image, { contentType: 'image/jpeg' }))
  await assertSucceeds(uploadBytes(ref(admin, 'site/limit'), new Uint8Array(8 * 1024 * 1024), { contentType: 'image/jpeg' }))
  await assertFails(uploadBytes(ref(admin, 'site/too-large'), new Uint8Array(8 * 1024 * 1024 + 1), { contentType: 'image/jpeg' }))
  await assertSucceeds(deleteObject(ref(admin, 'site/image')))
  await assertSucceeds(deleteObject(ref(admin, 'site/limit')))
})
