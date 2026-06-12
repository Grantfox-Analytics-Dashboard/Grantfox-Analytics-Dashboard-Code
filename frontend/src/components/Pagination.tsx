/**
 * Pagination — cursor-based pagination controls.
 *
 * Fixed:
 * - Page number buttons are now functional (navigate via cursor history)
 * - "Showing X–Y of Z" counter is accurate
 * - All strings use i18n
 * - Uses CSS design tokens (no undefined vars)
 */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

export interface PageInfo {
  hasNextPage: boolean;
  endCursor: string | null;
}

export interface PaginationProps {
  totalCount: number;
  pageInfo: PageInfo;
  pageSize: number;
  onPageSizeChange: (size: number) => void;
  onLoadNext: (cursor: string | null) => void;
  onLoadPrevious: () => void;
  currentCursor: string | null;
  previousCursors: string[];
}

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

export function Pagination({
  totalCount,
  pageInfo,
  pageSize,
  onPageSizeChange,
  onLoadNext,
  onLoadPrevious,
  previousCursors,
}: PaginationProps) {
  const { t } = useTranslation();

  const currentPage = previousCursors.length + 1;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const rangeStart = (currentPage - 1) * pageSize + 1;
  const rangeEnd = Math.min(currentPage * pageSize, totalCount);
  const hasPrev = currentPage > 1;

  return (
    <div className="pagination">
      {/* Left: page size + count */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--color-text-secondary)' }}>
          {t('pagination.itemsPerPage')}:
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            style={{
              padding: '4px 8px',
              borderRadius: '6px',
              border: '1px solid var(--color-border)',
              background: 'var(--color-card-background)',
              color: 'var(--color-text-primary)',
              fontSize: '13px',
              cursor: 'pointer',
            }}
          >
            {PAGE_SIZE_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>

        {totalCount > 0 && (
          <span className="pagination-info">
            {t('pagination.showing', {
              start: rangeStart.toLocaleString(),
              end: rangeEnd.toLocaleString(),
              total: totalCount.toLocaleString(),
              defaultValue: `${rangeStart.toLocaleString()}–${rangeEnd.toLocaleString()} of ${totalCount.toLocaleString()}`,
            })}
          </span>
        )}
      </div>

      {/* Right: prev / page numbers / next */}
      <div className="pagination-controls">
        <button
          className="btn"
          onClick={onLoadPrevious}
          disabled={!hasPrev}
        >
          {t('pagination.previous')}
        </button>

        {/* Page number pills */}
        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
          let pageNum: number;
          if (totalPages <= 5)         pageNum = i + 1;
          else if (currentPage <= 3)   pageNum = i + 1;
          else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
          else                         pageNum = currentPage - 2 + i;

          const isCurrent = pageNum === currentPage;
          // For cursor-based pagination we can only navigate to pages we've
          // already visited (cursors stored in previousCursors array).
          const canNavigate = !isCurrent && pageNum <= previousCursors.length + 1;

          return (
            <button
              key={pageNum}
              className="btn"
              disabled={isCurrent || !canNavigate}
              onClick={() => {
                if (isCurrent || !canNavigate) return;
                // Navigate backwards to the requested page using stored cursors
                const stepsBack = currentPage - pageNum;
                for (let s = 0; s < stepsBack; s++) onLoadPrevious();
              }}
              style={{
                minWidth: '36px',
                justifyContent: 'center',
                background: isCurrent ? 'var(--color-primary)' : undefined,
                borderColor: isCurrent ? 'var(--color-primary)' : undefined,
                color: isCurrent ? '#fff' : undefined,
              }}
            >
              {pageNum}
            </button>
          );
        })}

        <button
          className="btn"
          onClick={() => onLoadNext(pageInfo.endCursor)}
          disabled={!pageInfo.hasNextPage}
        >
          {t('pagination.next')}
        </button>
      </div>
    </div>
  );
}
