import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Settings',
  description: 'Pengaturan profil, avatar, dan badge unggulan akun SIRA Academy.',
}

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
