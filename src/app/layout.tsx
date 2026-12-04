import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "EOD Portal | Daily Sales, Lead & Disbursal Tracking",
    template: "%s | EOD Portal",
  },
  description:
    "Enterprise End-of-Day (EOD) reporting portal for Agents, Managers, and Admins — track daily leads, follow-ups, bank logins, and loan disbursals in real time.",
  applicationName: "EOD Portal",
  keywords: [
    "EOD Portal",
    "Daily Sales Tracking",
    "Loan Disbursal CRM",
    "Lead Management",
    "Follow-up Tracker",
  ],
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
  openGraph: {
    title: "EOD Portal | Daily Sales, Lead & Disbursal Tracking",
    description:
      "Real-time End-of-Day (EOD) reporting, lead pipeline tracking, and loan disbursal analytics for Agents, Managers, and Admins.",
    type: "website",
    siteName: "EOD Portal",
  },
  twitter: {
    card: "summary",
    title: "EOD Portal | Daily Sales, Lead & Disbursal Tracking",
    description:
      "Real-time End-of-Day (EOD) reporting, lead pipeline tracking, and loan disbursal analytics.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
