import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Reset Password',
  robots: 'noindex',
}

export default function ResetPasswordLayout({ children }: { children: React.ReactNode }) {
  return children
}
