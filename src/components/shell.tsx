"use client";

import { House, Dumbbell, UtensilsCrossed, Gem, Feather, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useMaybeData, useSaveFailed } from "@/lib/store";
import { Celebrations } from "./celebrations";
import { ToastProvider } from "./ui/toast";

const PAGES = [
  { href: "/", label: "Home", Icon: House },
  { href: "/fitness", label: "Fitness", Icon: Dumbbell },
  { href: "/nutrition", label: "Nutrition", Icon: UtensilsCrossed },
  { href: "/savings", label: "Savings", Icon: Gem },
  { href: "/journal", label: "Journal", Icon: Feather },
];

export function Shell({ children }: { children: ReactNode }) {
  const ready = useMaybeData() !== null;

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register(`/sw.js?v=${process.env.NEXT_PUBLIC_BUILD}`).catch(() => {});
    }
    // Asks the browser not to clear her entries when it needs space.
    navigator.storage?.persist?.().catch(() => {});
  }, []);

  if (!ready) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <p className="serif text-xl">sam&apos;s goal tracker</p>
      </div>
    );
  }

  return (
    <ToastProvider>
      <TopBar />
      <main className="pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:pb-20">{children}</main>
      <BottomBar />
      <SaveWarning />
      <Celebrations />
    </ToastProvider>
  );
}

function TopBar() {
  const path = usePathname();
  return (
    <header className="relative z-20 pt-[env(safe-area-inset-top)]">
      <div className="page flex h-14 items-center justify-between md:h-20">
        <Link href="/" className="serif text-[1.0625rem] md:min-w-44" aria-label="sam's goal tracker, home">
          {path === "/" ? null : "sam's goal tracker"}
        </Link>
        <nav aria-label="Main" className="hidden gap-9 md:flex">
          {PAGES.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={path === href ? "page" : undefined}
              className="relative py-3 text-[0.8125rem] text-sand transition-colors after:absolute after:inset-x-0 after:bottom-1.5 after:h-px after:origin-left after:scale-x-0 after:bg-champagne after:transition-transform after:duration-500 after:ease-quiet hover:text-ivory aria-[current]:text-ivory aria-[current]:after:scale-x-100"
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex justify-end md:min-w-44">
          <Link
            href="/settings"
            aria-label="Settings"
            className="-mr-3 grid size-11 place-items-center text-sand transition-colors hover:text-ivory"
          >
            <SlidersHorizontal size={18} strokeWidth={1.25} />
          </Link>
        </div>
      </div>
    </header>
  );
}

function BottomBar() {
  const path = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-night/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm md:hidden"
    >
      <ul className="grid grid-cols-5">
        {PAGES.map(({ href, label, Icon }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={path === href ? "page" : undefined}
              className="relative flex h-16 flex-col items-center justify-center gap-1.5 text-[0.6875rem] text-sand transition-colors before:absolute before:-top-px before:h-px before:w-8 before:scale-x-0 before:bg-champagne before:transition-transform before:duration-500 before:ease-quiet active:text-ivory aria-[current]:text-ivory aria-[current]:before:scale-x-100"
            >
              <Icon size={19} strokeWidth={1.25} aria-hidden />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function SaveWarning() {
  if (!useSaveFailed()) return null;
  return (
    <p role="alert" className="fixed inset-x-0 top-0 z-40 bg-ivory px-6 py-3 pt-[calc(0.75rem+env(safe-area-inset-top))] text-center text-sm text-night">
      This device isn&apos;t letting anything be saved. Download a backup from Settings before closing.
    </p>
  );
}
