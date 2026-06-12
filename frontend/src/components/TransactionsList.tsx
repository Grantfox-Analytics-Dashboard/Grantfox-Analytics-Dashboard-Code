/**
 * TransactionsList — live transaction data from Stellar Horizon public API.
 */
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

const HORIZON_URL = 'https://horizon.stellar.org';

interface Transaction {
  id: string;
  hash: string;
  successful: boolean;
  ledger: number;
  created_at: string;
  source_account: string;
  fee_charged: string;
  operation_count: number;
}

function truncate(str: string, head = 8, tail = 8) {
  if (str.length <= head + tail + 3) return str;
  return `${str.slice(0, head)}…${str.slice(-tail)}`;
}

export function TransactionsList() {
  const { t, i18n } = useTranslation();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pageSize, setPageSize] = useState(25);
  const [cursor, setCursor] = useState<string | null>(null);
  const [prevCursors, setPrevCursors] = useState<string[]>([]);
  const [copied, setCopied] = useState<string | null>(null);

  const fetchTxs = async (after?: string, limit = pageSize) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        order: 'desc',
        limit: String(limit),
        ...(after ? { cursor: after } : {}),
      });
      const res = await fetch(`${HORIZON_URL}/transactions?${params}`);
      if (!res.ok) throw new Error(`Horizon returned ${res.status}`);
      const json = await res.json();
      setTransactions(json._embedded?.records ?? []);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTxs(); }, [pageSize]);

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      setTimeout(() => setCopied(null), 1500);
    } catch { /* ignore */ }
  };

  const formatDate = (iso: string) => new Date(iso).toLocaleString(i18n.language);
  const formatFee = (stroops: string) => (parseInt(stroops) / 10_000_000).toFixed(7) + ' XLM';

  if (loading && transactions.length === 0) {
    return (
      <section className="card" aria-busy="true">
        <h3 style={{ margin: '0 0 16px', fontSize: '16px', fontWeight: 700 }}>
          {t('transactions.title')}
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
          {t('transactions.title')}
        </h3>
        <p style={{ margin: 0, fontSize: '13px', color: 'var(--color-error)' }}>{error}</p>
        <button className="btn" style={{ marginTop: '12px' }} onClick={() => fetchTxs()}>Retry</button>
      </section>
    );
  }

  return (
    <section className="card">
      <h3 style={{ margin: '0 0 16px', fontSize: '16px', fontWeight: 700 }}>
        {t('transactions.title')}
      </h3>

      <div className="overflow-table">
        <table className="data-table">
          <thead>
            <tr>
              <th>{t('transactions.hash')}</th>
              <th>{t('transactions.status')}</th>
              <th>{t('transactions.ledger')}</th>
              <th>{t('transactions.sourceAccount')}</th>
              <th>{t('transactions.fee')}</th>
              <th>{t('transactions.operations')}</th>
              <th>{t('transactions.createdAt')}</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((tx) => (
              <tr key={tx.id}>
                <td>
                  <button
                    className="monospace"
                    onClick={() => copyToClipboard(tx.hash)}
                    title={copied === tx.hash ? 'Copied!' : tx.hash}
                    style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0, color: 'var(--color-primary)', fontSize: '13px', textDecoration: 'underline dotted' }}
                  >
                    {copied === tx.hash ? '✓ copied' : truncate(tx.hash)}
                  </button>
                </td>
                <td>
                  <span className={`badge ${tx.successful ? 'badge-success' : 'badge-error'}`}>
                    {tx.successful ? t('transactions.success') : t('transactions.failed')}
                  </span>
                </td>
                <td style={{ fontVariantNumeric: 'tabular-nums' }}>
                  #{tx.ledger.toLocaleString()}
                </td>
                <td>
                  <button
                    className="monospace"
                    onClick={() => copyToClipboard(tx.source_account)}
                    title={copied === tx.source_account ? 'Copied!' : tx.source_account}
                    style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0, color: 'var(--color-text-secondary)', fontSize: '13px' }}
                  >
                    {copied === tx.source_account ? '✓ copied' : truncate(tx.source_account)}
                  </button>
                </td>
                <td style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {formatFee(tx.fee_charged)}
                </td>
                <td style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {tx.operation_count}
                </td>
                <td style={{ color: 'var(--color-text-secondary)' }}>
                  {formatDate(tx.created_at)}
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
              fetchTxs(c ?? undefined);
            }}
          >
            Previous
          </button>
          <button
            className="btn"
            disabled={transactions.length < pageSize}
            onClick={() => {
              const last = transactions[transactions.length - 1];
              if (!last) return;
              const newCursor = last.paging_token ?? last.id;
              setPrevCursors([...prevCursors, cursor ?? '']);
              setCursor(newCursor);
              fetchTxs(newCursor);
            }}
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}
