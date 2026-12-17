import { NextResponse } from 'next/server'
import { sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { getAdminUser } from '@/lib/admin'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  const admin = await getAdminUser(request)
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  }

  const { userId, amount } = await request.json()
  const amt = Number(amount)

  if (!userId || !Number.isFinite(amt) || amt <= 0) {
    return NextResponse.json({ error: 'Provide a valid user ID and amount.' }, { status: 400 })
  }

  // Upsert: create row if missing, otherwise add to existing balance
  const result = await db.execute(sql`
    INSERT INTO user_balances (user_id, usd_balance)
    VALUES (${userId}, ${amt})
    ON CONFLICT (user_id) DO UPDATE
      SET usd_balance = user_balances.usd_balance + ${amt},
          updated_at  = now()
    RETURNING usd_balance
  `)

  return NextResponse.json({
    funded:     amt,
    newBalance: result.rows[0]?.usd_balance ?? amt,
  })
}
