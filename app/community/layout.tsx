import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Community',
  description: 'Gabung Squad dan komunitas Sekolah untuk belajar coding bersama di SIRA Academy.',
}

export default function CommunityLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
