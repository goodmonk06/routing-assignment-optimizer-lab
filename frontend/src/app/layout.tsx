import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Routing Assignment Optimizer Lab',
  description: 'Vehicle Routing Problem (VRP) optimizer with visualization',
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
