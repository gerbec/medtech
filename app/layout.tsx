import type { Metadata } from "next"
import "./globals.css"
import Footer from "@/components/Footer"

export const metadata: Metadata = {
    title: "MedTech UI",
    description: "Open-source medical device UI components built with React, Next.js, and TypeScript.",
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="en">
            <body>
                {children}
                <Footer />
            </body>
        </html>
    )
}
