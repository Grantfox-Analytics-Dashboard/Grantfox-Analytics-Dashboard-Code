/**
 * TransactionsChart — transaction volume from Stellar Horizon public API.
 * Shows fee activity across the last 20 ledgers as a bar chart.
 */
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

const HORIZON_URL = 'https://horizon.stellar.org';

interface MetricPoint {
  timestamp: string;
  transactionCount: number;
  averageFee: number;
  successRate: number;
}

function formatTime(iso: string, locale?: string): string {
  return new Date(iso).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
}

export function TransactionsChart() {
  const { t, i18n } = useTranslation();
  const [metrics, setMetrics] = useState<MetricPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${HORIZON_URL}/ledgers?order=desc&limit=50`);
      if (!res.ok) throw new Error(`Horizon returned ${res.status}`);
      const json = await res.json();
      const ledgers: any[] = json._embedded?.records ?? [];

      const points: MetricPoint[] = ledgers.reverse().map((l: any) => ({
        timestamp: l.closed_at,
        transactionCount: (l.successful_transaction_count || 0) + (l.failed_transaction_count || 0),
        averageFee: parseFloat(l.base_fee_in_stroops || '100'),
        successRate: l.successful_transaction_count > 0
          ? (l.successful_transaction_count / ((l.successful_transaction_count || 0) + (l.failed_transaction_count || 0))) * 100
          : 100,
      }));

      setMetrics(points);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const timer = setInterval(fetchData, 30_000);
    return () => clearInterval(timer);
  }, []);

  if (loading && metrics.length === 0) {
    return (
      <section className="card" aria-busy="true">
        <p className="metric-label">{t('chart.transactionVolume24h')}</p>
        <div className="skeleton" style={{ height: '120px', borderRadius: '8px' }} />
      </section>
    );
  }

  if (error && metrics.length === 0) {
    return (
      <section className="card" role="alert">
        <p className="metric-label">{t('chart.transactionVolume24h')}</p>
        <p style={{ margin: '0 0 12px', fontSize: '13px', color: 'var(--color-error)' }}>{error}</p>
        <button className="btn" onClick={fetchData}>{t('app.retry')}</button>
      </section>
    );
  }

  if (metrics.length === 0) {
    return (
      <section className="card">
        <p className="metric-label">{t('chart.transactionVolume24h')}</p>
        <p style={{ margin: 0, fontSize: '13px', color: 'var(--color-text-tertiary)' }}>{t('chart.noData')}</p>
      </section>
    );
  }

  const maxTx = Math.max(...metrics.map((m) => m.transactionCount), 1);
  const totalTx = metrics.reduce((s, m) => s + m.transactionCount, 0);
  const avgFee = metrics.reduce((s, m) => s + m.averageFee, 0) / metrics.length;
  const avgSuccess = metrics.reduce((s, m) => s + m.successRate, 0) / metrics.length;

  return (
    <section className="card">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', gap: '12px' }}>
        <p className="metric-label" style={{ margin: 0 }}>
          {t('chart.transactionVolume24h')} <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>— last 50 ledgers (live)</span>
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {loading && <span style={{ fontSize: '11px', color: 'var(--color-text-tertiary)' }}>↻ {t('chart.updating')}</span>}
          <button className="btn" onClick={fetchData} disabled={loading} aria-label={t('chart.refreshChart')} style={{ padding: '4px 10px', fontSize: '12px' }}>↻</button>
        </div>
      </div>

      {/* Bar chart */}
      <div role="img" aria-label={`Transaction chart — ${metrics.length} ledgers`}
        style={{ display: 'flex', alignItems: 'flex-end', gap: '2px', height: '100px', padding: '0 2px' }}>
        {metrics.map((m, i) => {
          const h = Math.max((m.transactionCount / maxTx) * 100, 2);
          const color = m.successRate >= 99 ? 'var(--color-primary)'
            : m.successRate >= 95 ? 'var(--color-warning)'
            : 'var(--color-error)';
          return (
            <div key={i}
              title={`${formatTime(m.timestamp, i18n.language)}: ${m.transactionCount} txs`}
              style={{ flex: 1, height: `${h}%`, background: color, borderRadius: '2px 2px 0 0', transition: 'height 0.3s ease', minWidth: '2px' }}
            />
          );
        })}
      </div>

      {/* X-axis */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
        <span style={{ fontSize: '10px', color: 'var(--color-text-tertiary)' }}>{formatTime(metrics[0].timestamp, i18n.language)}</span>
        <span style={{ fontSize: '10px', color: 'var(--color-text-tertiary)' }}>{formatTime(metrics[metrics.length - 1].timestamp, i18n.language)}</span>
      </div>

      {/* Summary */}
      <div style={{ display: 'flex', gap: '24px', marginTop: '14px', paddingTop: '14px', borderTop: '1px solid var(--color-border)', flexWrap: 'wrap' }}>
        {[
          { label: t('chart.totalTxs'),   value: totalTx.toLocaleString(i18n.language) },
          { label: t('chart.avgFee'),      value: `${avgFee.toFixed(0)} str` },
          { label: t('chart.successRate'), value: `${avgSuccess.toFixed(1)}%` },
        ].map(({ label, value }) => (
          <div key={label}>
            <div style={{ fontSize: '11px', color: 'var(--color-text-tertiary)' }}>{label}</div>
            <div style={{ fontSize: '16px', fontWeight: 700 }}>{value}</div>
          </div>
        ))}
      </div>

      <p style={{ margin: '10px 0 0', fontSize: '10px', color: 'var(--color-text-disabled)' }}>
        Source: Stellar Horizon · {t('chart.autoRefresh')}
      </p>
    </section>
  );
}
