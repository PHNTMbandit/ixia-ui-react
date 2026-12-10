import React from 'react'

import { cn } from '@/utils'

import { useTableOfContents } from './table-of-contents'
import { tableOfContentsItemVariants } from './table-of-contents.types'
import type { TableOfContentsItemProps } from './table-of-contents.types'

export function TableOfContentsItem({
  depth,
  targetId,
  className,
  children,
  ref,
  onClick,
  ...props
}: TableOfContentsItemProps) {
  const { inViewIds, register, scrollToElement } = useTableOfContents()

  React.useEffect(() => {
    if (!document.getElementById(targetId)) {
      console.warn(`TableOfContents.Item could not find a target with ID "${targetId}"`)
    }

    return register(targetId)
  }, [register, targetId])

  return (
    <button
      type="button"
      data-in-view={inViewIds.includes(targetId)}
      className={cn(tableOfContentsItemVariants({ depth }), className)}
      ref={ref}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) {
          scrollToElement(targetId)
        }
      }}
      {...props}
    >
      {children}
    </button>
  )
}
