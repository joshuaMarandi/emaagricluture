"use client";

import Link from "@/components/i18n/Link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, ShoppingBag, X } from "lucide-react";
import { nav } from "@/lib/site";
import { useCart, cartCount } from "@/lib/cart-store";
import { cn } from "@/lib/format";
import { useHydrated } from "@/lib/use-hydrated";
import { Logo } from "./Logo";
import { useI18n } from "@/components/i18n/I18nProvider";
import { LocaleSwitcher } from "@/components/i18n/LocaleSwitcher";
import { fmt, stripLocale } from "@/lib/i18n/config";

export function Header() {
  const fullPath = usePathname();
  const pathname = stripLocale(fullPath);
  const { t } = useI18n();
  const links = nav.map((item) => ({ href: item.href, label: t.common.nav[item.key] }));
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const items = useCart((s) => s.items);
  const setCartOpen = useCart((s) => s.setOpen);
  const mounted = useHydrated();
  const count = mounted ? cartCount(items) : 0;

  // close the mobile menu when the route changes (derived-state pattern, no effect)
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setMenuOpen(false);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = menuOpen ? "hidden" : "";
  }, [menuOpen]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4">
      <div
        className={cn(
          "mx-auto flex h-16 max-w-[82rem] items-center justify-between gap-4 rounded-full px-4 transition-all duration-500 sm:px-6",
          scrolled || menuOpen ? "glass" : "bg-transparent",
        )}
      >
        <Link href="/" aria-label={t.common.home} className="shrink-0">
          <Logo className="h-10 w-auto sm:h-11" />
        </Link>

        <nav aria-label={t.common.mainNav} className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {links.map((item) => {
              const active = pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      "relative rounded-full px-4 py-2 text-[0.92rem] font-medium transition-colors",
                      active ? "text-forest-deep" : "text-ink/70 hover:text-forest-deep",
                    )}
                    aria-current={active ? "page" : undefined}
                  >
                    {active && (
                      <motion.span
                        layoutId="nav-pill"
                        className="absolute inset-0 -z-10 rounded-full bg-leaf-100"
                        transition={{ type: "spring", stiffness: 400, damping: 34 }}
                      />
                    )}
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <Link href="/wholesale" className="btn btn-ghost hidden !min-h-10 !px-4 text-sm xl:inline-flex">
            {t.common.wholesaleExport}
          </Link>
          <LocaleSwitcher className="max-lg:hidden" />
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="relative grid size-11 place-items-center rounded-full bg-white/80 text-forest-deep shadow-soft transition hover:bg-white"
            aria-label={count === 1 ? t.common.openCartOne : fmt(t.common.openCart, { count })}
          >
            <ShoppingBag className="size-5" aria-hidden />
            {count > 0 && (
              <span className="absolute -end-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-gold px-1 text-[0.7rem] font-bold text-forest-deep">
                {count}
              </span>
            )}
          </button>
          <button
            type="button"
            className="grid size-11 place-items-center rounded-full bg-white/80 text-forest-deep shadow-soft lg:hidden"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? t.common.closeMenu : t.common.openMenu}
          >
            {menuOpen ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            id="mobile-menu"
            aria-label={t.common.mobileNav}
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="glass !bg-cream/95 mx-auto mt-2 max-h-[calc(100svh-6.5rem)] max-w-[82rem] overflow-y-auto rounded-[1.75rem] p-3 lg:hidden"
            data-lenis-prevent
          >
            <ul className="grid gap-1">
              {[...links, { href: "/wholesale", label: t.common.wholesaleExport }].map((item, i) => (
                <motion.li
                  key={item.href}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.03 * i }}
                >
                  <Link
                    href={item.href}
                    className="flex items-center justify-between rounded-2xl px-4 py-3.5 font-display text-xl text-forest-deep hover:bg-leaf-50"
                  >
                    {item.label}
                    <span aria-hidden className="text-leaf-600 rtl:-scale-x-100">→</span>
                  </Link>
                </motion.li>
              ))}
            </ul>
            <LocaleSwitcher inline className="mt-2" />
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
