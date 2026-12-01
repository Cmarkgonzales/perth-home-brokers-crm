import Link from 'next/link'
import { Fragment } from 'react'

export interface PageBreadcrumbItem {
  label: string
  href?: string
}

interface PageBreadcrumbProps {
  items: PageBreadcrumbItem[]
}

export function PageBreadcrumb ({ items }: PageBreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-2 text-sm text-text-tertiary">
        {items.map((item, index) => (
          <Fragment key={`${item.label}-${index}`}>
            {index > 0 ? <li aria-hidden>/</li> : null}
            <li className={item.href ? undefined : 'text-text-secondary'}>
              {item.href ? (
                <Link href={item.href} className="hover:text-text-primary">
                  {item.label}
                </Link>
              ) : (
                item.label
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  )
}