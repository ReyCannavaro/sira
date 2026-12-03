import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Workshop',
  description: 'Editor kode HTML, CSS, JavaScript, dan Python interaktif di SIRA Academy.',
}

export default function WorkshopLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
