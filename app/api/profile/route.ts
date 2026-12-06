import { NextResponse } from 'next/server'
import { sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { getUserId } from '@/lib/session'

export const runtime = 'nodejs'

/** Generate a unique 9-digit routing number. */
function generateRoutingNumber(): string {
  return String(Math.floor(100_000_000 + Math.random() * 900_000_000))
}

/** Ensure the routing_number column exists — safe to call on every request. */
async function ensureRoutingNumberColumn() {
  try {
    await db.execute(sql`
      ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS routing_number TEXT NOT NULL DEFAULT ''
    `)
  } catch {
    // Column already exists or DB doesn't support IF NOT EXISTS — ignore
  }
}

export async function GET(request: Request) {
  try {
    const userId = await getUserId(request)

    // Make sure the column exists in the live DB (no-op if already there)
    await ensureRoutingNumberColumn()

    // Check admin
    let isAdmin = false
    try {
      const adminResult = await db.execute(
        sql`SELECT is_admin FROM users WHERE id = ${userId}`,
      )
      isAdmin = (adminResult.rows[0] as { is_admin: boolean } | undefined)?.is_admin ?? false
    } catch {
      try {
        const emailResult = await db.execute(
          sql`SELECT email FROM users WHERE id = ${userId}`,
        )
        const email = (emailResult.rows[0] as { email: string } | undefined)?.email ?? ''
        isAdmin = email === (process.env.ADMIN_EMAIL ?? 'admin@federalunion.com')
      } catch {}
    }

    const result = await db.execute(sql`
      SELECT account_id, routing_number, pin_hash, referral_code, phone, avatar_url
      FROM user_profiles
      WHERE user_id = ${userId}
    `)

    const row = result.rows[0] as
      | { account_id: string; routing_number: string; pin_hash: string | null; referral_code: string; phone: string | null; avatar_url: string | null }
      | undefined

    if (!row) {
      // New user — create profile with routing number
      const accountId = String(Math.floor(1_000_000_000 + Math.random() * 9_000_000_000))
      const routingNumber = generateRoutingNumber()
      const referralCode = userId.slice(0, 8).toUpperCase()

      try {
        await db.execute(sql`
          INSERT INTO user_profiles (user_id, account_id, routing_number, referral_code)
          VALUES (${userId}, ${accountId}, ${routingNumber}, ${referralCode})
          ON CONFLICT (user_id) DO NOTHING
        `)
      } catch {}

      return NextResponse.json({
        accountId,
        routingNumber,
        pinSet:       false,
        referralCode,
        phone:        null,
        avatarUrl:    null,
        isAdmin,
      })
    }

    // Existing user — generate routing number if blank and persist it
    let routingNumber = row.routing_number
    if (!routingNumber) {
      routingNumber = generateRoutingNumber()
      try {
        await db.execute(sql`
          UPDATE user_profiles
          SET routing_number = ${routingNumber}, updated_at = now()
          WHERE user_id = ${userId}
        `)
      } catch {}
    }

    return NextResponse.json({
      accountId:     row.account_id,
      routingNumber,
      pinSet:        !!row.pin_hash,
      referralCode:  row.referral_code,
      phone:         row.phone,
      avatarUrl:     row.avatar_url,
      isAdmin,
    })
  } catch (err) {
    console.error('[profile] error:', err)

    try {
      const uid = await getUserId(request)
      const adminResult = await db.execute(sql`SELECT is_admin FROM users WHERE id = ${uid}`)
      const isAdmin = (adminResult.rows[0] as { is_admin: boolean } | undefined)?.is_admin ?? false

      return NextResponse.json({
        accountId:     '',
        routingNumber: '',
        pinSet:        false,
        referralCode:  '',
        phone:         null,
        avatarUrl:     null,
        isAdmin,
      })
    } catch {
      return NextResponse.json({
        accountId:     '',
        routingNumber: '',
        pinSet:        false,
        referralCode:  '',
        phone:         null,
        avatarUrl:     null,
        isAdmin:       false,
      })
    }
  }
}
