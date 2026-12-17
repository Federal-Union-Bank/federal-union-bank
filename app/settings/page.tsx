'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import {
  ArrowLeft, Bell, ChevronRight, CreditCard, Eye, EyeOff,
  Globe, KeyRound, LogOut, Moon, Settings, ShieldCheck,
  Smartphone, Sun, Trash2, User, Wallet, Check, X,
} from 'lucide-react'
import { signOut, useSession } from '@/lib/auth-client'

// ── tiny helpers ────────────────────────────────────────────────────────────
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[#e3e8f0] bg-white">
      <h2 className="border-b border-[#e3e8f0] px-6 py-4 text-xs font-semibold uppercase tracking-widest text-[#9ca3af]">
        {title}
      </h2>
      <div className="divide-y divide-[#f0f4f8]">{children}</div>
    </section>
  )
}

function Row({
  icon, label, subtitle, right, danger, onClick, href,
}: {
  icon: React.ReactNode
  label: string
  subtitle?: string
  right?: React.ReactNode
  danger?: boolean
  onClick?: () => void
  href?: string
}) {
  const inner = (
    <div
      className={`flex items-center gap-4 px-6 py-4 transition
        ${onClick || href ? 'cursor-pointer hover:bg-[#f8fafc]' : ''}
        ${danger ? 'hover:bg-red-50' : ''}`}
      onClick={onClick}
    >
      <div className={`grid size-9 shrink-0 place-items-center rounded-xl
        ${danger ? 'bg-red-50 text-red-500' : 'bg-[#eef3ff] text-[#1b5cff]'}`}>
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-medium ${danger ? 'text-red-600' : 'text-[#172033]'}`}>{label}</p>
        {subtitle && <p className="mt-0.5 text-xs text-[#9ca3af]">{subtitle}</p>}
      </div>
      <div className="shrink-0 text-sm text-[#73809a]">
        {right ?? (onClick || href ? <ChevronRight size={16} className="text-[#c8d0dc]" /> : null)}
      </div>
    </div>
  )
  if (href) return <Link href={href}>{inner}</Link>
  return inner
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors
        ${checked ? 'bg-[#1b5cff]' : 'bg-[#d1d5db]'}`}
    >
      <span className={`inline-block size-3.5 rounded-full bg-white shadow transition-transform
        ${checked ? 'translate-x-[18px]' : 'translate-x-[3px]'}`} />
    </button>
  )
}

// ── PIN input (4 dots) ───────────────────────────────────────────────────────
function PinInput({
  value, onChange, label, show, onToggleShow,
}: {
  value: string
  onChange: (v: string) => void
  label: string
  show: boolean
  onToggleShow: () => void
}) {
  return (
    <label className="block text-sm font-medium text-[#374151]">
      {label}
      <div className="relative mt-1.5">
        <input
          type={show ? 'text' : 'password'}
          inputMode="numeric"
          maxLength={4}
          value={value}
          onChange={e => onChange(e.target.value.replace(/\D/g, '').slice(0, 4))}
          placeholder="••••"
          className="w-full rounded-xl border border-[#dfe5ee] px-4 py-2.5 pr-10 text-sm tracking-[0.4em] outline-none focus:border-[#1b5cff] focus:ring-2 focus:ring-[#1b5cff]/20"
        />
        <button
          type="button"
          onClick={onToggleShow}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9ca3af] hover:text-[#506078]"
        >
          {show ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
      </div>
    </label>
  )
}

// ── page ─────────────────────────────────────────────────────────────────────
export default function SettingsPage() {
  const router = useRouter()
  const { data: session, isPending } = useSession()

  // profile form
  const [name, setName]         = useState('')
  const [email, setEmail]       = useState('')
  const [editProfile, setEdit]  = useState(false)
  const [saving, setSaving]     = useState(false)
  const [savedMsg, setSavedMsg] = useState('')

  // change PIN
  const [pinOpen, setPinOpen]           = useState(false)
  const [currentPin, setCurrentPin]     = useState('')
  const [newPin, setNewPin]             = useState('')
  const [confirmPin, setConfirmPin]     = useState('')
  const [showCurrent, setShowCurrent]   = useState(false)
  const [showNew, setShowNew]           = useState(false)
  const [showConfirm, setShowConfirm]   = useState(false)
  const [pinLoading, setPinLoading]     = useState(false)
  const [pinError, setPinError]         = useState('')
  const [pinSuccess, setPinSuccess]     = useState(false)
  const [pinSet, setPinSet]             = useState(false)   // whether user already has a PIN

  // preferences
  const [theme, setTheme]             = useState<'light' | 'dark' | 'system'>('system')
  const [currency, setCurrency]       = useState('USD')
  const [hideBalance, setHideBalance] = useState(false)

  // notifications
  const [notifTrade,    setNotifTrade]    = useState(true)
  const [notifTransfer, setNotifTransfer] = useState(true)
  const [notifPromo,    setNotifPromo]    = useState(false)
  const [notifSecurity, setNotifSecurity] = useState(true)

  // sign-out
  const [confirmLogout, setConfirmLogout] = useState(false)
  const [loggingOut, setLoggingOut]       = useState(false)

  useEffect(() => {
    if (!isPending && !session) router.push('/login?next=/settings')
  }, [session, isPending, router])

  useEffect(() => {
    if (session?.user) {
      setName(session.user.name ?? '')
      setEmail(session.user.email ?? '')
    }
  }, [session])

  // Fetch whether a PIN is already set
  useEffect(() => {
    if (!session) return
    fetch('/api/profile')
      .then(r => r.json())
      .then(d => { if (typeof d.pinSet === 'boolean') setPinSet(d.pinSet) })
      .catch(() => {})
  }, [session])

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#signout') {
      setConfirmLogout(true)
      setTimeout(() => {
        document.getElementById('signout-section')?.scrollIntoView({ behavior: 'smooth' })
      }, 100)
    }
  }, [])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    await new Promise(r => setTimeout(r, 800))
    setSaving(false)
    setEdit(false)
    setSavedMsg('Profile updated successfully.')
    setTimeout(() => setSavedMsg(''), 3000)
  }

  function openPinModal() {
    setCurrentPin('')
    setNewPin('')
    setConfirmPin('')
    setPinError('')
    setPinSuccess(false)
    setShowCurrent(false)
    setShowNew(false)
    setShowConfirm(false)
    setPinOpen(true)
  }

  async function handleChangePin(e: React.FormEvent) {
    e.preventDefault()
    setPinError('')

    if (pinSet && currentPin.length !== 4) {
      setPinError('Enter your current 4-digit PIN.')
      return
    }
    if (newPin.length !== 4) {
      setPinError('New PIN must be exactly 4 digits.')
      return
    }
    if (newPin !== confirmPin) {
      setPinError('New PINs do not match.')
      return
    }
    if (pinSet && newPin === currentPin) {
      setPinError('New PIN must differ from your current PIN.')
      return
    }

    setPinLoading(true)
    try {
      // If no PIN set yet, use /api/pin/set; otherwise use /api/pin/change
      const endpoint = pinSet ? '/api/pin/change' : '/api/pin/set'
      const body = pinSet
        ? { currentPin, newPin }
        : { pin: newPin }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()

      if (data.error) {
        setPinError(data.error)
      } else {
        setPinSuccess(true)
        setPinSet(true)
        setTimeout(() => {
          setPinOpen(false)
          setPinSuccess(false)
          setSavedMsg('Transaction PIN updated successfully.')
          setTimeout(() => setSavedMsg(''), 3000)
        }, 1500)
      }
    } catch {
      setPinError('Something went wrong. Please try again.')
    } finally {
      setPinLoading(false)
    }
  }

  async function handleSignOut() {
    setLoggingOut(true)
    await signOut()
    router.push('/login')
  }

  const userName  = session?.user?.name ?? ''
  const userEmail = session?.user?.email ?? ''
  const initials  = userName.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase() || '?'

  if (isPending || !session) {
    return <div className="flex min-h-screen items-center justify-center bg-[#f7f9fc] text-[#73809a]">Loading…</div>
  }

  return (
    <main className="min-h-screen bg-[#f7f9fc] text-[#172033]">

      {/* ── Header ─────────────────────────────────────────────────── */}
      <header className="flex h-20 items-center justify-between border-b border-[#e7ebf2] bg-white px-6 sm:px-8">
        <div className="flex items-center gap-3">
          <Image src="/logo.png" alt="Federal Union Banking" width={220} height={70} className="w-48 object-contain" />
        </div>
        <Link
          href="/dashboard"
          className="flex items-center gap-2 rounded-lg border border-[#e0e6ef] bg-white px-3 py-2 text-sm font-medium text-[#506078] hover:bg-slate-50"
        >
          <ArrowLeft size={15} />
          Dashboard
        </Link>
      </header>

      <div className="mx-auto max-w-[720px] px-4 py-8 sm:px-6">

        {/* Page title */}
        <div className="mb-6 flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-[#eef3ff] text-[#1b5cff]">
            <Settings size={20} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Settings</h1>
            <p className="text-sm text-[#73809a]">Manage your account and preferences.</p>
          </div>
        </div>

        {savedMsg && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
            <Check size={15} className="shrink-0" /> {savedMsg}
          </div>
        )}

        <div className="flex flex-col gap-5">

          {/* ── Profile ──────────────────────────────────────────── */}
          <Section title="Profile">
            <div className="flex items-center gap-4 px-6 py-5">
              <div className="grid size-14 place-items-center rounded-full bg-[#dfe8ff] text-xl font-bold text-[#1b5cff]">
                {initials}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-[#172033] truncate">{userName}</p>
                <p className="text-sm text-[#73809a] truncate">{userEmail}</p>
              </div>
              <button
                onClick={() => setEdit(v => !v)}
                className="shrink-0 rounded-lg border border-[#e0e6ef] px-3 py-1.5 text-xs font-semibold text-[#506078] hover:bg-slate-50"
              >
                {editProfile ? 'Cancel' : 'Edit'}
              </button>
            </div>

            {editProfile && (
              <form onSubmit={handleSave} className="border-t border-[#f0f4f8] px-6 py-5">
                <div className="flex flex-col gap-4">
                  <label className="text-sm font-medium text-[#374151]">
                    Full name
                    <input
                      value={name}
                      onChange={e => setName(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#dfe5ee] px-4 py-2.5 text-sm outline-none focus:border-[#1b5cff] focus:ring-2 focus:ring-[#1b5cff]/20"
                    />
                  </label>
                  <label className="text-sm font-medium text-[#374151]">
                    Email address
                    <input
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#dfe5ee] px-4 py-2.5 text-sm outline-none focus:border-[#1b5cff] focus:ring-2 focus:ring-[#1b5cff]/20"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full rounded-xl bg-[#1b5cff] py-2.5 text-sm font-semibold text-white hover:bg-[#1549d1] disabled:opacity-60"
                  >
                    {saving ? 'Saving…' : 'Save changes'}
                  </button>
                </div>
              </form>
            )}
          </Section>

          {/* ── Security ─────────────────────────────────────────── */}
          <Section title="Security">
            <Row
              icon={<KeyRound size={17} />}
              label={pinSet ? 'Change transaction PIN' : 'Set transaction PIN'}
              subtitle={pinSet ? 'Update your 4-digit transaction PIN' : 'Create a PIN to authorize transfers'}
              onClick={openPinModal}
            />
            <Row
              icon={<Smartphone size={17} />}
              label="Two-factor authentication"
              subtitle="Not enabled"
              right={
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
                  Off
                </span>
              }
            />
            <Row
              icon={<Globe size={17} />}
              label="Active sessions"
              subtitle="View and revoke other sessions"
            />
          </Section>

          {/* ── Wallet ───────────────────────────────────────────── */}
          <Section title="Wallet & payments">
            <Row
              icon={<Wallet size={17} />}
              label="USDC wallet address"
              subtitle="View your deposit address"
              href="/usdc"
            />
            <Row
              icon={<CreditCard size={17} />}
              label="Account & routing numbers"
              subtitle="View your Federal Union Bank account details"
              href="/dashboard"
            />
            <Row
              icon={<EyeOff size={17} />}
              label="Hide balances by default"
              subtitle="Balances will be masked on load"
              right={<Toggle checked={hideBalance} onChange={setHideBalance} />}
              onClick={() => setHideBalance(v => !v)}
            />
          </Section>

          {/* ── Notifications ────────────────────────────────────── */}
          <Section title="Notifications">
            <Row
              icon={<Bell size={17} />}
              label="Trade confirmations"
              subtitle="Email when a buy or sell completes"
              right={<Toggle checked={notifTrade} onChange={setNotifTrade} />}
              onClick={() => setNotifTrade(v => !v)}
            />
            <Row
              icon={<Bell size={17} />}
              label="Transfer alerts"
              subtitle="Email when USDC is sent or received"
              right={<Toggle checked={notifTransfer} onChange={setNotifTransfer} />}
              onClick={() => setNotifTransfer(v => !v)}
            />
            <Row
              icon={<ShieldCheck size={17} />}
              label="Security alerts"
              subtitle="New login or password change"
              right={<Toggle checked={notifSecurity} onChange={setNotifSecurity} />}
              onClick={() => setNotifSecurity(v => !v)}
            />
            <Row
              icon={<Bell size={17} />}
              label="Promotions & news"
              subtitle="Product updates and offers"
              right={<Toggle checked={notifPromo} onChange={setNotifPromo} />}
              onClick={() => setNotifPromo(v => !v)}
            />
          </Section>

          {/* ── Preferences ──────────────────────────────────────── */}
          <Section title="Preferences">
            <div className="flex items-center gap-4 px-6 py-4">
              <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#eef3ff] text-[#1b5cff]">
                {theme === 'dark' ? <Moon size={17} /> : <Sun size={17} />}
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-[#172033]">Theme</p>
                <p className="text-xs text-[#9ca3af]">Choose your display preference</p>
              </div>
              <div className="flex rounded-lg border border-[#e3e8f0] bg-[#f7f9fc] p-0.5 text-xs font-semibold">
                {(['light', 'system', 'dark'] as const).map(t => (
                  <button
                    key={t}
                    onClick={() => setTheme(t)}
                    className={`rounded-md px-3 py-1.5 capitalize transition
                      ${theme === t ? 'bg-white text-[#1b5cff] shadow-sm' : 'text-[#73809a] hover:text-[#172033]'}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-4 px-6 py-4">
              <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#eef3ff] text-[#1b5cff]">
                <Globe size={17} />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-[#172033]">Display currency</p>
                <p className="text-xs text-[#9ca3af]">Fiat currency for balance display</p>
              </div>
              <select
                value={currency}
                onChange={e => setCurrency(e.target.value)}
                className="rounded-lg border border-[#dfe5ee] bg-white px-3 py-1.5 text-sm text-[#172033] outline-none focus:border-[#1b5cff]"
              >
                {['USD', 'EUR', 'GBP'].map(c => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
          </Section>

          {/* ── Account / danger zone ─────────────────────────────── */}
          <Section title="Account">
            <Row
              icon={<Trash2 size={17} />}
              label="Close account"
              subtitle="Permanently delete your account and data"
              danger
            />
            <div id="signout-section">
              {!confirmLogout ? (
                <Row
                  icon={<LogOut size={17} />}
                  label="Sign out"
                  subtitle="Sign out of this device"
                  danger
                  onClick={() => setConfirmLogout(true)}
                />
              ) : (
                <div className="flex items-center gap-3 bg-red-50 px-6 py-4">
                  <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-red-100 text-red-500">
                    <LogOut size={17} />
                  </div>
                  <p className="flex-1 text-sm font-medium text-red-700">Sure you want to sign out?</p>
                  <button
                    onClick={() => setConfirmLogout(false)}
                    className="rounded-lg border border-[#e0e6ef] bg-white px-3 py-1.5 text-xs font-semibold text-[#506078] hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSignOut}
                    disabled={loggingOut}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                  >
                    {loggingOut ? 'Signing out…' : 'Sign out'}
                  </button>
                </div>
              )}
            </div>
          </Section>

          <p className="pb-4 text-center text-xs text-[#b0b8c8]">
            Federal Union Bank · v0.1.0
          </p>
        </div>
      </div>

      {/* ── Change PIN modal ───────────────────────────────────────────────── */}
      {pinOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => !pinLoading && setPinOpen(false)} />
          <div className="relative w-full max-w-sm rounded-2xl border border-[#e3e8f0] bg-white p-7 shadow-xl">

            {/* Close button */}
            <button
              onClick={() => !pinLoading && setPinOpen(false)}
              className="absolute right-4 top-4 grid size-7 place-items-center rounded-full text-[#9ca3af] hover:bg-[#f1f4f8] hover:text-[#506078]"
            >
              <X size={15} />
            </button>

            {/* Success state */}
            {pinSuccess ? (
              <div className="flex flex-col items-center gap-3 py-4">
                <div className="grid size-14 place-items-center rounded-full bg-green-100 text-green-600">
                  <Check size={28} />
                </div>
                <p className="text-lg font-bold text-[#172033]">PIN updated!</p>
                <p className="text-sm text-[#73809a]">Your transaction PIN has been changed successfully.</p>
              </div>
            ) : (
              <>
                <div className="mb-5 flex items-center gap-3">
                  <div className="grid size-10 place-items-center rounded-xl bg-[#eef3ff] text-[#1b5cff]">
                    <KeyRound size={20} />
                  </div>
                  <div>
                    <h2 className="font-bold text-[#172033]">
                      {pinSet ? 'Change transaction PIN' : 'Set transaction PIN'}
                    </h2>
                    <p className="text-xs text-[#73809a]">
                      {pinSet ? 'Enter your current PIN, then choose a new one.' : 'Create a 4-digit PIN to authorize transfers.'}
                    </p>
                  </div>
                </div>

                <form onSubmit={handleChangePin} className="flex flex-col gap-4">
                  {pinSet && (
                    <PinInput
                      label="Current PIN"
                      value={currentPin}
                      onChange={setCurrentPin}
                      show={showCurrent}
                      onToggleShow={() => setShowCurrent(v => !v)}
                    />
                  )}
                  <PinInput
                    label="New PIN"
                    value={newPin}
                    onChange={setNewPin}
                    show={showNew}
                    onToggleShow={() => setShowNew(v => !v)}
                  />
                  <PinInput
                    label="Confirm new PIN"
                    value={confirmPin}
                    onChange={setConfirmPin}
                    show={showConfirm}
                    onToggleShow={() => setShowConfirm(v => !v)}
                  />

                  {pinError && (
                    <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
                      {pinError}
                    </p>
                  )}

                  <div className="flex gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setPinOpen(false)}
                      disabled={pinLoading}
                      className="flex-1 rounded-xl border border-[#e0e6ef] py-3 text-sm font-semibold text-[#506078] hover:bg-slate-50 disabled:opacity-60"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={pinLoading}
                      className="flex-1 rounded-xl bg-[#1b5cff] py-3 text-sm font-semibold text-white hover:bg-[#1549d1] disabled:opacity-60"
                    >
                      {pinLoading ? 'Saving…' : pinSet ? 'Change PIN' : 'Set PIN'}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </main>
  )
}
