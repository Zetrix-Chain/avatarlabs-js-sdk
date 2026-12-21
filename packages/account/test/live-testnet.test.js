// Opt-in live check against the public Avatar testnet node (read-only GET calls).
// Run with: AVATAR_LIVE=1 npm test --workspace avatarlabs-js-account
import { describe, it, expect } from 'vitest'
import { createRequire } from 'node:module'
const account = createRequire(import.meta.url)('../lib')

const NODE = process.env.AVATAR_NODE || 'https://test-node.avatarlabs.si'
const WANT = 5 // transactions-bearing ledgers to check
const EARLY_SCAN = 60 // ledgers 1..N are scanned first (cheap, stable)
const RECENT_SCAN = 40 // then the most recent N ledgers

async function getJson (path) {
  const res = await fetch(NODE + path)
  return res.json()
}

async function ledgersWithTransactions () {
  const found = []
  const tryLedger = async (n) => {
    const body = await getJson('/getTransactionHistory?ledger_seq=' + n)
    const txs = body && body.result && body.result.transactions
    if (body.error_code === 0 && Array.isArray(txs) && txs.length) found.push({ seq: n, txs })
  }
  for (let n = 1; n <= EARLY_SCAN && found.length < WANT; n++) await tryLedger(n)
  if (found.length < WANT) {
    const ledger = await getJson('/getLedger')
    const latest = ledger.result.header.seq
    for (let n = latest; n > latest - RECENT_SCAN && n > EARLY_SCAN && found.length < WANT; n--) await tryLedger(n)
  }
  return found
}

describe.skipIf(process.env.AVATAR_LIVE !== '1')('live testnet transactions', () => {
  it('signature public keys are valid and derive the transaction source_address', async (ctx) => {
    const ledgers = await ledgersWithTransactions()
    if (!ledgers.length) return ctx.skip('no ledgers with transactions found')

    let checked = 0
    for (const { seq, txs } of ledgers) {
      for (const tx of txs) {
        // System-generated transactions carry no signatures; nothing to verify.
        if (!Array.isArray(tx.signatures) || !tx.signatures.length) continue
        const source = tx.transaction.source_address
        const derived = tx.signatures.map((s) => s.public_key)
        for (const pk of derived) {
          expect(pk.startsWith('b001'), `ledger ${seq} ${pk}`).toBe(true)
          expect(account.isPublicKey(pk), `ledger ${seq} ${pk}`).toBe(true)
        }
        // A transaction may carry several signatures (multi-signature); the source
        // account must be derivable from at least one of them.
        const addresses = derived.map((pk) => account.publicToAddress(pk))
        expect(addresses, `ledger ${seq} tx ${tx.hash}`).toContain(source)
        checked++
      }
    }
    if (!checked) return ctx.skip('no signed transactions found')
    console.log(`live check: ${checked} transactions across ledgers ${ledgers.map((l) => l.seq).join(', ')}`)
  }, 120000)
})
