import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'

export async function POST(request: Request) {
  const { passcode } = await request.json()

  if (passcode !== process.env.APP_PASSCODE) {
    return NextResponse.json({ error: 'Wrong passcode' }, { status: 401 })
  }

  // Set auth cookie for 90 days
  const cookieStore = cookies()
  cookieStore.set('knowher-auth', 'authenticated', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 90,
    sameSite: 'lax',
    path: '/',
  })

  return NextResponse.json({ success: true })
}

export async function DELETE() {
  const cookieStore = cookies()
  cookieStore.delete('knowher-auth')
  return NextResponse.json({ success: true })
}
