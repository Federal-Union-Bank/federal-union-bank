import { NextResponse } from 'next/server'
import { sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { getUserId } from '@/lib/session'
import bcrypt from 'bcryptjs'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  try {
    const userId = await getUserId(request)
    const { currentPin, newPin } = await request.json()

    if (!currentPin || !/^\d{4}$/.test(String(currentPin))) {
      return NextResponse.json({ error: 'Current PIN must be exactly 4 digits.' }, { status: 400 })
    }
    if (!newPin || !/^\d{4}$/.test(String(newPin))) {
      return NextResponse.json({ error: 'New PIN must be exactly 4 digits.' }, { status: 400 })
    }
    if (String(currentPin) === String(newPin)) {
      return NextResponse.json({ error: 'New PIN must be different from your current PIN.' }, { status: 400 })
    }

    const result = await db.execute(sql`
      SELECT pin_hash FROM user_profiles WHERE user_id = ${userId}
    `)
    const row = result.rows[0] as { pin_hash: string | null } | undefined

    if (!row || !row.pin_hash) {
      return NextResponse.json({ error: 'No PIN set. Please set your transaction PIN first.' }, { status: 400 })
    }

    const match = await bcrypt.compare(String(currentPin), row.pin_hash)
    if (!match) {
      return NextResponse.json({ error: 'Incorrect current PIN.' }, { status: 400 })
    }

    const newHash = await bcrypt.hash(String(newPin), 10)
    await db.execute(sql`
      UPDATE user_profiles SET pin_hash = ${newHash}, updated_at = now()
      WHERE user_id = ${userId}
    `)

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[pin/change] error:', err)
    return NextResponse.json({ error: 'Something went wrong.' }, { status: 500 })
  }
}
