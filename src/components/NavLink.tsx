'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

// Enlace del menú que subraya la página en la que está el lector.
export default function NavLink({
  href,
  also,
  className,
  children,
}: {
  href: string
  also?: string // otra ruta que cuenta como la misma sección (cada capítulo → «Capítulos»)
  className: string
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const current = pathname === href || (!!also && !!pathname?.startsWith(also))

  return (
    <Link
      href={href}
      aria-current={current ? 'page' : undefined}
      className={`${className} aria-[current=page]:underline decoration-1 underline-offset-8`}
    >
      {children}
    </Link>
  )
}
