import type { Metadata } from 'next';
import { AuthProvider } from '@/contexts/AuthContext';
import { OrgProvider } from '@/contexts/OrgContext';
import { ToasterProvider } from '@/components/ToasterProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'GrowSkill Admin',
  description: 'Admin portal for GrowSkill LMS',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <AuthProvider>
          <OrgProvider>
            {children}
            <ToasterProvider />
          </OrgProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
