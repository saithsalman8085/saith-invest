import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import CustomerSupport from "@/components/CustomerSupport";
import ServiceWorkerRegistration from "@/components/ServiceWorkerRegistration";
import AdminPushNotifications from "@/components/AdminPushNotifications";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://cloudinvest.site"),

  title: "CloudInvest | Digital Finance Platform",

  description:
    "Welcome to CloudInvest. Explore our digital finance platform, available plans and services.",

      icons: {
    icon: "/cloudinvest-logo.svg",
    shortcut: "/cloudinvest-logo.svg",
    apple: "/cloudinvest-logo.svg",
  },

  openGraph: {
    title: "CloudInvest | Digital Finance Platform",
    description:
      "Explore CloudInvest and discover our digital finance platform.",
    url: "https://cloudinvest.site",
    siteName: "CloudInvest",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "CloudInvest",
        type: "image/png",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "CloudInvest | Digital Finance Platform",
    description:
      "Explore CloudInvest and discover our digital finance platform.",
    images: ["/og-image.png"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <CustomerSupport />
        <ServiceWorkerRegistration />
        <AdminPushNotifications />
      </body>
    </html>
  );
}