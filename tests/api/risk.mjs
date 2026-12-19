// Run against a fresh, isolated test DB and a mail catcher. This suite creates orders.
// API_URL=http://127.0.0.1:8000 node tests/api/risk.mjs
import assert from 'node:assert/strict'

import {existsSync} from 'node:fs'
const t5=existsSync('final-api/shop/orders.php')
const api = (process.env.API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')
const shipping = {
  receiver_name: 'Khách thử nghiệm',
  phone: '0900000000',
  address: 'Địa chỉ thử nghiệm',
  note: 'Kiểm thử giao dịch',
}

// Each client owns a distinct PHP session, even when two admins share a login.
async function browser(_,index) {
  const origin = [2,3].includes(index) ? process.env.API_SECOND_URL || api : api
  let cookie, csrf
  async function request(path, body, token = csrf) {
    const headers = { Accept: 'application/json' }
    if (cookie) headers.Cookie = cookie
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json'
      if (token) headers['X-CSRF-Token'] = token
    }
    const res = await fetch(origin + path, {
      headers,
      method: body === undefined ? 'GET' : 'POST',
      body: JSON.stringify(body),
      redirect: 'error',
      signal: AbortSignal.timeout(30000),
    })
    for (const line of res.headers.getSetCookie()) {
      if (line.startsWith('PHPSESSID=')) cookie = line.split(';')[0]
    }
    assert.match(res.headers.get('content-type') || '', /application\/json/i, path)
    const json = await res.json()
    assert.equal(json.code, res.status, path)
    assert.equal(json.success, res.ok, path)
    assert.equal(typeof json.message, 'string', path)
    assert.ok(json.errors && typeof json.errors === 'object' && !Array.isArray(json.errors), path)
    if (res.ok && (path === '/session.php' || path === '/login.php')) {
      csrf = json.data.csrf
      assert.ok(cookie && csrf, 'Expected a session cookie and CSRF token')
    }
    return { ...json, path }
  }
  const ok = async (...args) => {
    const result = await request(...args)
    assert.ok(result.success, `${result.path} HTTP ${result.code}: ${result.message}`)
    return result.data
  }
  await ok('/session.php')
  return {
    request,
    ok,
    login: (login, password) => ok('/login.php', { login, password }),
    cart: async () => (await ok('/shop/cart.php')).items,
    add: (product_id, quantity) => ok('/shop/cart.php', { action: 'add', product_id, quantity }),
    prepare: () => ok('/shop/checkout.php', {...shipping,preview:true}),
    checkout: (version) => request('/shop/checkout.php', {...shipping,version}),
    detail: (id) => ok('/shop/orders.php?id=' + id),
    cancel: (id) => request('/shop/order_cancel.php', { id, cancel_reason: 'Đặt nhầm' }),
    change: (id, status, action) =>
      request('/admin/order.php', { id, status, action, note: 'test', cancel_reason: 'test' }),
  }
}

function reject(result, statuses) {
  assert.ok(
    !result.success && statuses.includes(result.code),
    `${result.path} expected ${statuses}, got ${result.code}: ${result.message}`,
  )
}

function oneWinner(results) {
  assert.equal(
    results.filter((r) => r.success).length,
    1,
    results.map((r) => `${r.path} ${r.code} ${r.message}`).join(' | '),
  )
  const index = results.findIndex((r) => r.success)
  reject(results[1 - index], [400, 409, 422])
  return index
}

const [guest, admin, secondAdmin, first, second] = await Promise.all(
  Array.from({ length: 5 }, browser),
)
async function stock() {
  const items = new Map()
  let page = 1
  while (true) {
    const data = await guest.ok('/shop/products.php?q=&per_page=20&page=' + page)
    for (const product of data.items) items.set(Number(product.id), Number(product.quantity))
    if (items.has(1) && items.has(2)) return [items.get(1), items.get(2)]
    if (!(page < Number(data.pagination?.total_pages))) assert.fail('Missing seed products 1 and 2')
    page++
  }
}

async function checkHistory(owner, id, expected) {
  const order = t5 ? await owner.detail(id) : await admin.ok('/admin/order.php?id='+id)
  assert.equal(Number(order.status), expected.at(-1))
  const actual = order.history.map((event) => Number(event.to_status))
  // The API can list newest or oldest events first.
  assert.deepEqual(actual[0] === 1 ? actual : actual.reverse(), expected)
}

reject(await guest.request('/admin/categories.php'), [401, 403])
reject(await guest.request('/shop/cart.php'), [401, 403])
reject(await guest.request('/login.php', { login: 'admin001', password: 'User123!' }), [400, 401, 403, 422])
await Promise.all([
  admin.login('admin001', 'Admin123!'),
  secondAdmin.login('admin001', 'Admin123!'),
  first.login('user1@example.test', 'User123!'),
  second.login('user2@example.test', 'User123!'),
])
await admin.ok('/admin/categories.php')
reject(await first.request('/admin/categories.php'), [401, 403])
reject(await admin.request('/shop/cart.php'), [401, 403])
assert.deepEqual(await stock(), [1, 9], 'Use a fresh test DB with the supplied fixtures')
for (const token of [null, 'invalid-csrf-token']) {
  reject(await first.request('/shop/cart.php', { action: 'add', product_id: 1, quantity: 1 }, token), [403, 419])
}
assert.deepEqual(await first.cart(), [])
assert.deepEqual(await second.cart(), [])
console.log('PASS  Sessions, wrong password, role boundaries and CSRF')

const users = [first, second]
await Promise.all(users.map((user) => user.add(1, 1)))
assert.deepEqual(await stock(), [1, 9], 'Cart operations cannot reserve stock')
const offers=await Promise.all(users.map(user=>user.prepare()))
// Same products and delivery fields, but each preview must be usable only by its buyer.
assert.notEqual(offers[0].version, offers[1].version, 'Confirmation must belong to a specific buyer')
const snapshot = async () => ({
  carts: await Promise.all(users.map(user => user.cart())),
  inventory: await stock(),
  orders: await admin.ok('/admin/order.php?status=all'),
})
const initial = await snapshot()
reject(await second.checkout(offers[0].version), [409])
reject(await first.checkout(offers[1].version), [409])
reject(await first.request('/shop/checkout.php', {
  ...shipping, address: 'Địa chỉ khác', version: offers[0].version,
}), [409])
assert.deepEqual(await snapshot(), initial, 'Rejected previews must not change either cart, inventory or orders')
console.log('PASS  Identical carts, cross-buyer versions and changed delivery address rejected with 409')
reject(await first.checkout(),[409])
reject(await first.checkout('old'),[409])
const purchases = await Promise.all(users.map((user,i) => user.checkout(offers[i].version)))
const win = oneWinner(purchases)
const owner = users[win]
const other = users[1 - win]
const id = Number(purchases[win].data.id)
assert.ok(Number.isSafeInteger(id) && id > 0)
assert.deepEqual(await stock(), [0, 9])
assert.deepEqual(await owner.cart(), [])
assert.equal((await other.cart()).length, 1)
if(t5)reject(await other.request('/shop/orders.php?id=' + id), [403, 404])
if(t5)reject(await other.cancel(id), [403, 404, 409, 422])
reject(await owner.change(id, 1, 'next'), [401, 403])
await checkHistory(owner, id, [1])
assert.deepEqual(await stock(), [0, 9])
console.log('PASS  Last unit sold once, buyer and order ownership enforced')

oneWinner(await Promise.all([t5?owner.cancel(id):secondAdmin.change(id,1,'cancel'), (t5&&win===1?secondAdmin:admin).change(id, 1, 'cancel')]))
if(t5)reject(await owner.cancel(id), [400, 409, 422])
await checkHistory(owner, id, [1, 9])
assert.deepEqual(await stock(), [1, 9])
console.log('PASS  Concurrent cancellation restores stock exactly once')

// The failed buyer still has product 1. Product 2 becomes insufficient only
// after the cart is ready, so partial stock deductions must be rolled back.
await other.add(2, 9)
const before = await other.cart()
assert.equal(before.length, 2)
await owner.add(2, 1)
const old = await other.prepare()
const order = await owner.ok('/shop/checkout.php', {...shipping,version:(await owner.prepare()).version})
assert.deepEqual(await stock(), [1, 8])
const staleCart = await other.cart()
reject(await other.request('/shop/checkout.php',{...shipping,preview:true}),[409])
reject(await other.checkout(old.version), [400, 409, 422])
assert.deepEqual(await stock(), [1, 8])
assert.deepEqual(await other.cart(), staleCart)
console.log('PASS  Insufficient stock leaves the entire cart and inventory unchanged')

await admin.ok('/admin/order.php', { id: order.id, status: 1, action: 'next', note: 'test' })
if(t5)reject(await owner.cancel(order.id), [400, 409, 422])
await checkHistory(owner, order.id, [1, 2])
const terminal = oneWinner(await Promise.all([
  admin.change(order.id, 2, 'next'),
  secondAdmin.change(order.id, 2, 'cancel'),
]))
reject(await admin.change(order.id, 2, 'cancel'), [400, 409, 422])
await checkHistory(owner, order.id, [1, 2, terminal === 0 ? 3 : 9])
assert.deepEqual(await stock(), [1, terminal === 0 ? 8 : 9])
console.log('PASS  Only one terminal transition, history and stock agree')
