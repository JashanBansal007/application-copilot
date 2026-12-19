import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Application copilot',
  description: 'Paste a job posting, see what it asks for, and draft answers grounded in a verified profile.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
