import Link from "next/link"
import { ArrowUpRight, Mail } from "lucide-react"

interface Experiment {
    id: string
    title: string
    description: string
    tags: string[]
    href: string
}

const experiments: Experiment[] = [
    {
        id: "vitals",
        title: "Vital Signs Monitor",
        description:
            "ICU patient monitor UI built with React and the Canvas API. Simulates live data for heart rate, SpO₂, blood pressure, and ECG waveform with real-time alerts.",
        tags: ["React", "Canvas API", "Healthcare", "ECG"],
        href: "/vitals",
    },
    {
        id: "home-bp",
        title: "Home Blood Pressure Monitor",
        description:
            "Consumer-grade home BP monitor UI 7-segment LCD digits, vertical AHA bar indicator, dual-user memory, and a START/STOP button interaction.",
        tags: ["7-Segment LCD", "Healthcare", "Device UI", "SVG"],
        href: "/home-bp",
    },
    {
        id: "glucometer",
        title: "Glucometer",
        description:
            "Blood glucose monitor UI with 7-segment LCD display, meal indicator, strip slot tab, day/average log, and blinking LED. ADA zone classification.",
        tags: ["7-Segment LCD", "Healthcare", "Device UI", "SVG"],
        href: "/glucometer",
    },
    {
        id: "oximeter",
        title: "Pulse Oximeter",
        description:
            "Fingertip pulse oximeter UI replicating the LCD display, plethysmography signal bars, and battery indicator. Simulates live SpO₂ and pulse rate readings.",
        tags: ["7-Segment LCD", "Healthcare", "Device UI", "SVG"],
        href: "/oximeter",
    },
]

export default function HomePage() {
    return (
        <div className="max-w-4xl mx-auto px-6 py-20">
            <div className="mb-16">
                <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-4">
                    Open Source · MIT License
                </p>
                <h1 className="font-montserrat text-5xl font-bold tracking-tight leading-none mb-6">
                    MedTech UI
                </h1>
                <p className="text-base text-muted-foreground max-w-2xl leading-relaxed">
                    A collection of open-source medical device UI components built with React, Next.js,
                    TypeScript, and Tailwind CSS. Each component simulates a real device interface, designed with clinical clarity, accessibility, and attention to detail.
                </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {experiments.map((exp) => (
                    <Link
                        key={exp.id}
                        href={exp.href}
                        className="group flex flex-col gap-4 border border-border rounded-xl p-5 transition-colors hover:bg-muted/40"
                    >
                        <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
                                <span className="w-1.5 h-1.5 rounded-full bg-current" />
                                Live Demo
                            </span>
                            <ArrowUpRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                        </div>
                        <div className="flex flex-col gap-2 flex-1">
                            <h2 className="font-montserrat font-semibold text-sm text-foreground">
                                {exp.title}
                            </h2>
                            <p className="text-xs text-muted-foreground leading-relaxed flex-1">
                                {exp.description}
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                            {exp.tags.map((tag) => (
                                <span
                                    key={tag}
                                    className="text-xs font-normal px-2 py-0 border border-border rounded-md text-muted-foreground"
                                >
                                    {tag}
                                </span>
                            ))}
                        </div>
                    </Link>
                ))}
            </div>

            <div className="mt-16 grid grid-cols-1 sm:grid-cols-2 gap-8 border border-border rounded-xl p-8">
                <div className="flex flex-col gap-4">
                    <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
                        Why this exists
                    </p>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                        Between 2024 and early 2026 I was involved in several medtech projects working
                        at the intersection of hardware, clinical workflows, and software. Those
                        experiences shaped the way I think about medical interfaces: precision matters,
                        clarity saves time, and every pixel carries responsibility.
                    </p>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                        This project started as a personal exploration of those ideas rebuilding the
                        interfaces I encountered in the field, with modern web tooling and open-source
                        principles.
                    </p>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                        More components are on the way, and not just medtech. I plan to expand this
                        into other domains where specialized device UIs matter: fitness, environmental
                        monitoring, industrial, and beyond.
                    </p>
                </div>

                <div className="flex flex-col gap-4">
                    <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
                        Open to collaborate
                    </p>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                        I believe vital signs monitoring blood pressure, glucose, oxygen saturation
                        should be accessible to everyone, not just those inside a clinic. The hardware
                        exists. The mobile platforms exist. What's missing is thoughtful design that
                        bridges the gap between medical-grade accuracy and everyday usability.
                    </p>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                        If you're working on a mobile-connected medical device and want a design or
                        front-end collaborator, I'd love to hear about it.
                    </p>
                    <a
                        href="mailto:gerbec.alejandro@gmail.com"
                        className="mt-2 inline-flex items-center gap-2 text-sm text-foreground border border-border rounded-lg px-4 py-2.5 hover:bg-muted/40 transition-colors w-fit"
                    >
                        <Mail className="w-4 h-4 shrink-0" />
                        Get in touch
                    </a>
                </div>
            </div>

            <div className="mt-16 pt-8 border-t border-border/40 text-center">
                <p className="text-xs text-muted-foreground font-mono">
                    MIT License ·{" "}
                    <a
                        href="https://github.com/gerbec/medtech"
                        className="hover:text-foreground transition-colors"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        github.com/gerbec/medtech
                    </a>
                    {" · "}
                    With ❤️ and <b>CSS</b> by <a href="https://gerbec.com.ar" className="hover:text-foreground transition-colors" target="_blank" rel="noopener noreferrer">Alejandro A. Gerbec</a>
                </p>
            </div>
        </div>
    )
}
