import { NextResponse } from 'next/server'
import { sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { getUserId } from '@/lib/session'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  try {
    const id = await getUserId(request)

    // Ensure a balance row exists without resetting it
    await db.execute(sql`
      INSERT INTO user_balances (user_id)
      VALUES (${id})
      ON CONFLICT (user_id) DO NOTHING
    `)

    const result = await db.execute(sql`
      SELECT usd_balance, usdc_balance
      FROM user_balances
      WHERE user_id = ${id}
    `)

    const row = result.rows[0] as { usd_balance: string; usdc_balance: string } | undefined

    return NextResponse.json({
      usdBalance:  row?.usd_balance  ?? '0',
      usdcBalance: row?.usdc_balance ?? '0',
    })
  } catch (err) {
    console.error('[balance] error:', err)
    return NextResponse.json({ usdBalance: '0', usdcBalance: '0' })
  }
}
