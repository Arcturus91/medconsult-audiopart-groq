import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Groq Audio Transcription',
  description: 'Real-time audio transcription using Groq Whisper API with 10-second segment analysis',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-gray-100 min-h-screen">
        {children}
      </body>
    </html>
  );
}
