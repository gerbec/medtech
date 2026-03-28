import Link from "next/link"
import { Mail } from "lucide-react"

const navLinks = [
    { label: "Home", href: "/" },
    { label: "Vital Signs Monitor", href: "/vitals" },
    { label: "Home Blood Pressure Monitor", href: "/home-bp" },
    { label: "Glucometer", href: "/glucometer" },
    { label: "Pulse Oximeter", href: "/oximeter" },
]

export default function Footer() {
    return (
        <footer className="mt-24 border-t border-border/40">
            <div className="max-w-4xl mx-auto px-6 py-16">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-12">
                    {/* Identity */}
                    <div className="flex flex-col gap-2">
                        <p className="font-montserrat font-bold text-base text-foreground">
                            Alejandro A. Gerbec
                        </p>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Design Engineer · Front-end Developer
                            <br />
                            Buenos Aires, Argentina
                        </p>
                    </div>

                    {/* Navigation */}
                    <div className="flex flex-col gap-4">
                        <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
                            Navigation
                        </p>
                        <nav className="flex flex-col gap-3">
                            {navLinks.map((link) => (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                                >
                                    {link.label}
                                </Link>
                            ))}
                        </nav>
                    </div>

                    {/* Contact */}
                    <div className="flex flex-col gap-4">
                        <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
                            Contact
                        </p>
                        <a
                            href="mailto:gerbec.alejandro@gmail.com"
                            className="inline-flex items-center gap-2.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
                        >
                            <Mail className="w-4 h-4 shrink-0" />
                            gerbec.alejandro@gmail.com
                        </a>
                    </div>
                </div>

                {/* Bottom bar */}
                <div className="mt-16 pt-8 border-t border-border/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                    <p className="text-xs text-muted-foreground font-mono">
                        © 2026 Alejandro A. Gerbec. All rights reserved.
                    </p>
                    <p className="text-xs text-muted-foreground font-mono">
                        Designed &amp; built with Next.js, Tailwind CSS, and shadcn/ui
                    </p>
                </div>
            </div>
        </footer>
    )
}
