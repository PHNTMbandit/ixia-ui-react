import React from 'react'

import { cn } from '@/utils'

import type { TableOfContentsProps } from './table-of-contents.types'

interface TableOfContentsContextValue {
  inViewIds: readonly string[]
  register: (targetId: string) => () => void
  scrollToElement: (targetId: string) => void
  scrollOptions?: ScrollIntoViewOptions
}

const BEFORE = -1,
  AFTER = 1,
  NONE = 0,
  NEXT = 1,
  TableOfContentsContext = React.createContext<TableOfContentsContextValue | undefined>(undefined)

/**
 * Targets whose section is on screen. A section runs from its target to the next target, and the
 * last one to the end of its parent, so a section stays in view while its body is read even after
 * its heading has scrolled away.
 */
function findInViewIds(targetIds: Iterable<string>) {
  const targets = [...targetIds]
      .flatMap((id) => {
        const element = document.getElementById(id)
        return element ? [{ element, id }] : []
      })
      .toSorted((first, second) =>
        first.element.compareDocumentPosition(second.element) & Node.DOCUMENT_POSITION_FOLLOWING
          ? BEFORE
          : AFTER,
      ),
    viewportHeight = window.innerHeight

  return targets
    .filter(({ element }, index) => {
      const { bottom: elementBottom, top } = element.getBoundingClientRect(),
        next = targets[index + NEXT]?.element,
        bottom = next
          ? next.getBoundingClientRect().top
          : Math.max(elementBottom, element.parentElement?.getBoundingClientRect().bottom ?? NONE)

      return top < viewportHeight && bottom > NONE
    })
    .map(({ id }) => id)
}

function TableOfContents({
  className,
  children,
  ref,
  scrollOptions,
  ...props
}: TableOfContentsProps) {
  const targetIds = React.useRef(new Set<string>()),
    [inViewIds, setInViewIds] = React.useState<readonly string[]>([]),
    update = React.useCallback(() => {
      const next = findInViewIds(targetIds.current)
      setInViewIds((previous) =>
        previous.length === next.length && previous.every((id, index) => id === next[index])
          ? previous
          : next,
      )
    }, []),
    handleScrollToElement = (targetId: string) => {
      const element = document.getElementById(targetId)

      if (element) {
        element.scrollIntoView({ behavior: 'smooth', ...scrollOptions })
      }
    },
    register = React.useCallback(
      (targetId: string) => {
        targetIds.current.add(targetId)
        update()

        return () => {
          targetIds.current.delete(targetId)
          update()
        }
      },
      [update],
    )

  React.useEffect(() => {
    update()
    window.addEventListener('scroll', update, { capture: true, passive: true })
    window.addEventListener('resize', update)

    return () => {
      window.removeEventListener('scroll', update, { capture: true })
      window.removeEventListener('resize', update)
    }
  }, [update])

  return (
    <TableOfContentsContext.Provider
      value={{ inViewIds, register, scrollOptions, scrollToElement: handleScrollToElement }}
    >
      <div className={cn('', className)} ref={ref} {...props}>
        {children}
      </div>
    </TableOfContentsContext.Provider>
  )
}

function useTableOfContents() {
  const context = React.useContext(TableOfContentsContext)

  if (!context) {
    throw new Error('TableOfContents.Item must be used within a TableOfContents')
  }

  return context
}

export { TableOfContents, useTableOfContents }
