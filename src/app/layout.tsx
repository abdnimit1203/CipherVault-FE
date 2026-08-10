import type { Metadata, Viewport } from "next";
import { Space_Grotesk, Orbitron } from "next/font/google";
import "./globals.css";
import { AppLayout } from "@/components/layout/AppLayout";
import { AuthProvider } from "@/context/AuthContext";
import { VaultProvider } from "@/context/VaultContext";
import NextTopLoader from 'nextjs-toploader';

const spaceGrotesk = Space_Grotesk({ 
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap"
});

const orbitron = Orbitron({
  subsets: ["latin"],
  variable: "--font-orbitron",
  display: "swap"
});

export const metadata: Metadata = {
  metadataBase: new URL("https://abd-ciphervault.netlify.app"),
  title: {
    default: "ABD-CipherVault — Zero-Knowledge Password Manager by Abdullah Ibne Ali",
    template: "%s | ABD-CipherVault"
  },
  description: "ABD-CipherVault is a zero-knowledge, client-side encrypted password manager built by Abdullah Ibne Ali (ABD NIMIT). Secure your credentials with AES-256-GCM encryption, PBKDF2 key derivation, and modern glassmorphism UI.",
  keywords: [
    "ABD-CipherVault",
    "CipherVault",
    "Abdullah Ibne Ali",
    "ABD NIMIT",
    "Abdullah Ibne Ali Portfolio",
    "Zero Knowledge Password Manager",
    "Encrypted Vault",
    "AES-256 Encryption",
    "Password Generator",
    "Security Vault",
    "Netlify Password Manager",
    "Web Application Developer"
  ],
  authors: [
    { name: "Abdullah Ibne Ali (ABD NIMIT)", url: "https://abdullah-ibne-ali.netlify.app" }
  ],
  creator: "Abdullah Ibne Ali",
  publisher: "Abdullah Ibne Ali",
  manifest: "/manifest.json",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://abd-ciphervault.netlify.app",
    title: "ABD-CipherVault — Zero-Knowledge Password Manager by Abdullah Ibne Ali",
    description: "Client-side encrypted password manager built by Abdullah Ibne Ali. Your passwords are encrypted locally with zero-knowledge AES-256 security.",
    siteName: "ABD-CipherVault",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "ABD-CipherVault — Zero-Knowledge Password Manager",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ABD-CipherVault — Zero-Knowledge Password Manager by Abdullah Ibne Ali",
    description: "Client-side encrypted password manager built by Abdullah Ibne Ali.",
    images: ["/og-image.png"],
  },
  alternates: {
    canonical: "https://abd-ciphervault.netlify.app"
  }
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "ABD-CipherVault",
  alternateName: "CipherVault",
  applicationCategory: "SecurityApplication",
  operatingSystem: "Any (Web-based, PWA)",
  url: "https://abd-ciphervault.netlify.app",
  description:
    "A zero-knowledge, client-side encrypted password manager. Passwords are encrypted locally with AES-256-GCM before ever reaching the server — the backend only ever stores ciphertext.",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
  author: {
    "@type": "Person",
    name: "Abdullah Ibne Ali",
    alternateName: "ABD NIMIT",
    url: "https://abdullah-ibne-ali.netlify.app",
  },
  creator: {
    "@type": "Person",
    name: "Abdullah Ibne Ali",
    url: "https://abdullah-ibne-ali.netlify.app",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b1728",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`dark ${spaceGrotesk.variable} ${orbitron.variable}`} suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className={`${spaceGrotesk.className} antialiased`} suppressHydrationWarning>
        <NextTopLoader color="#38bdf8" showSpinner={false} />
        <AuthProvider>
          <VaultProvider>
            <AppLayout>{children}</AppLayout>
          </VaultProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
