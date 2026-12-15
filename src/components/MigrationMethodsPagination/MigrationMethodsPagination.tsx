import type { FC } from 'react'
import { Pagination as BootstrapPagination } from 'react-bootstrap'

import './MigrationMethodsPagination.css'

interface Props {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
  disabled?: boolean
}

type PageItem = number | 'ellipsis'

const pageItems = (currentPage: number, totalPages: number): PageItem[] => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  const paginationItems: PageItem[] = [1]
  const start = Math.max(2, currentPage - 1)
  const end = Math.min(totalPages - 1, currentPage + 1)

  if (start > 2) paginationItems.push('ellipsis')
  for (let page = start; page <= end; page += 1) paginationItems.push(page)
  if (end < totalPages - 1) paginationItems.push('ellipsis')
  paginationItems.push(totalPages)

  return paginationItems
}

export const MigrationMethodsPagination: FC<Props> = ({
  currentPage,
  totalPages,
  onPageChange,
  disabled = false,
}) => {
  if (totalPages <= 1) {
    return null
  }

  const goTo = (page: number) => {
    if (!disabled && page >= 1 && page <= totalPages) {
      onPageChange(page)
    }
  }

  return (
    <BootstrapPagination className="pagination-bar pagination-sm">
      <BootstrapPagination.First
        onClick={() => goTo(1)}
        disabled={disabled || currentPage === 1}
      />
      <BootstrapPagination.Prev
        onClick={() => goTo(currentPage - 1)}
        disabled={disabled || currentPage === 1}
      />

      {pageItems(currentPage, totalPages).map((pageItem, index) =>
        pageItem === 'ellipsis' ? (
          <BootstrapPagination.Ellipsis key={`ellipsis-${index}`} disabled />
        ) : (
          <BootstrapPagination.Item
            key={pageItem}
            active={pageItem === currentPage}
            disabled={disabled}
            onClick={() => goTo(pageItem)}
          >
            {pageItem}
          </BootstrapPagination.Item>
        ),
      )}

      <BootstrapPagination.Next
        onClick={() => goTo(currentPage + 1)}
        disabled={disabled || currentPage === totalPages}
      />
      <BootstrapPagination.Last
        onClick={() => goTo(totalPages)}
        disabled={disabled || currentPage === totalPages}
      />
    </BootstrapPagination>
  )
}
