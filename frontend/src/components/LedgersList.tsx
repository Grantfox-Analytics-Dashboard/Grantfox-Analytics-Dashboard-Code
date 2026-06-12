/**
 * LedgersList — live ledger data from Stellar Horizon public API.
 */
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

const HORIZON_URL = 'https://horizon.stellar.org';

interface Ledger {
  id: string;
  sequence: number;
  successful_transaction_count: number;
  failed_transaction_count: number;
  operation_count: number;
  closed_at: string;
}

export function LedgersList() {
  const { t, i18n } = useTranslation();
  const [ledgers, setLedgers] = useState<Ledger[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pageSize, setPageSize] = useState(25);
  const [cursor, setCursor] = useState<string | null>(null);
  const [prevCursors, setPrevCursors] = useState<string[]>([]);

  const fetchLedgers = async (after?: string, limit = pageSize) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        order: 'desc',
        limit: String(limit),
        ...(after ? { cursor: after } : {}),
      });
      const res = await fetch(`${HORIZON_URL}/ledgers?${params}`);
      if (!res.ok) throw new Error(`Horizon returned ${res.status}`);
      const json = await res.json();
      setLedgers(json._embedded?.records ?? []);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLedgers(); }, [pageSize]);

  const formatDate = (iso: string) => new Date(iso).toLocaleString(i18n.language);

  if (loading && ledgers.length === 0) {
    return (
      <section className="card" aria-busy="true">
        <h3 style={{ margin: '0 0 16px', fontSize: '16px', fontWeight: 700 }}>
          {t('ledgers.title')}
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton-line" style={{ height: '36px', borderRadius: '6px' }} />
          ))}
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="card" role="alert">
        <h3 style={{ margin: '0 0 8px', fontSize: '16px', fontWeight: 700 }}>
          {t('ledgers.title')}
        </h3>
        <p style={{ margin: 0, fontSize: '13px', color: 'var(--color-error)' }}>{error}</p>
        <button className="btn" style={{ marginTop: '12px' }} onClick={() => fetchLedgers()}>Retry</button>
      </section>
    );
  }

  return (
    <section className="card">
      <h3 style={{ margin: '0 0 16px', fontSize: '16px', fontWeight: 700 }}>
        {t('ledgers.title')}
      </h3>

      <div className="overflow-table">
        <table className="data-table">
          <thead>
            <tr>
              <th>{t('ledgers.sequence')}</th>
              <th>{t('ledgers.successfulTx')}</th>
              <th>{t('ledgers.failedTx')}</th>
              <th>{t('ledgers.operations')}</th>
              <th>{t('ledgers.closedAt')}</th>
            </tr>
          </thead>
          <tbody>
            {ledgers.map((ledger) => (
              <tr key={ledger.id}>
                <td style={{ fontVariantNumeric: 'tabular-nums' }}>
                  #{ledger.sequence.toLocaleString()}
                </td>
                <td style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {ledger.successful_transaction_count.toLocaleString()}
                </td>
                <td style={{
                  fontVariantNumeric: 'tabular-nums',
                  color: ledger.failed_transaction_count > 0 ? 'var(--color-error)' : undefined,
                }}>
                  {ledger.failed_transaction_count.toLocaleString()}
                </td>
                <td style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {ledger.operation_count.toLocaleString()}
                </td>
                <td style={{ color: 'var(--color-text-secondary)' }}>
                  {formatDate(ledger.closed_at)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="pagination" style={{ marginTop: '16px' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--color-text-secondary)' }}>
          Rows:
          <select
            value={pageSize}
            onChange={(e) => { setPrevCursors([]); setCursor(null); setPageSize(Number(e.target.value)); }}
            style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid var(--color-border)', background: 'var(--color-card-background)', color: 'var(--color-text-primary)', fontSize: '13px' }}
          >
            {[10, 25, 50].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <div className="pagination-controls">
          <button
            className="btn"
            disabled={prevCursors.length === 0}
            onClick={() => {
              const prev = prevCursors.slice(0, -1);
              setPrevCursors(prev);
              const c = prev[prev.length - 1] ?? null;
              setCursor(c);
              fetchLedgers(c ?? undefined);
            }}
          >
            Previous
          </button>
          <button
            className="btn"
            disabled={ledgers.length < pageSize}
            onClick={() => {
              const last = ledgers[ledgers.length - 1];
              if (!last) return;
              const newCursor = last.sequence.toString();
              setPrevCursors([...prevCursors, cursor ?? '']);
              setCursor(newCursor);
              fetchLedgers(newCursor);
            }}
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}
