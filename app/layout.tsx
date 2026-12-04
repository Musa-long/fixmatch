import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'GOALLOCK | Premium Football Predictions',
  description: 'Football match analysis and premium predictions.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
