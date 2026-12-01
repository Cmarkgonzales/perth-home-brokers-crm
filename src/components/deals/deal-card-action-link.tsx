import type { ComponentProps } from 'react'
import { ButtonLink } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/** Card header navigation — visible fill, not ghost-on-hover only */
export const dealCardActionLinkClass =
  'border-phb-yellow/40 bg-phb-yellow/15 text-text-primary shadow-none hover:border-phb-yellow/55 hover:bg-phb-yellow/25'

export function DealCardActionLink ({
  className,
  size = 'sm',
  variant = 'outline',
  ...props
}: ComponentProps<typeof ButtonLink>) {
  return (
    <ButtonLink
      variant={variant}
      size={size}
      className={cn(dealCardActionLinkClass, className)}
      {...props}
    />
  )
}