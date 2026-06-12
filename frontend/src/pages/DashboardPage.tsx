/**
 * DashboardPage
 *
 * Main dashboard: stat cards, transaction volume chart, and tabbed
 * list views for ledgers and transactions.
 */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TransactionsChart } from '../components/TransactionsChart';
import { ExportControls } from '../components/ExportControls';
import { ThemeToggle } from '../components/ThemeToggle';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { LedgersList } from '../components/LedgersList';
import { TransactionsList } from '../components/TransactionsList';
import { useDashboardData } from '../hooks/useDashboardData';
import { statsToArray } from '../utils/exportUtils';

type Tab = 'dashboard' | 'ledgers' | 'transactions';

export function DashboardPage() {
  const { data, loading, error, isOffline, retry } = useDashboardData();
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const { t } = useTranslation();

  // ── Loading (first fetch, no data yet) ────────────────────────────────
  if (loading && !data) {
    return (
      <main className="app">
        <h1 style={{ margin: '0 0 24px', fontSize: '22px', fontWeight: 700 }}>
          Grantfox Analytics
        </h1>
        <div className="grid">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <article key={i} className="card" aria-busy="true">
              <div className="skeleton-line" style={{ width: '55%', height: '12px', marginBottom: '10px' }} />
              <div className="skeleton-line" style={{ width: '40%', height: '26px' }} />
            </article>
          ))}
        </div>
      </main>
    );
  }

  const stats = data!;

  const metrics = [
    { label: t('metrics.totalLedgers'),      value: stats.totalLedgers.toLocaleString() },
    { label: t('metrics.totalTransactions'), value: stats.totalTransactions.toLocaleString() },
    { label: t('metrics.totalOperations'),   value: stats.totalOperations.toLocaleString() },
    { label: t('metrics.totalAccounts'),     value: stats.totalAccounts.toLocaleString() },
    { label: t('metrics.totalAssets'),       value: stats.totalAssets?.toLocaleString() ?? '—' },
    { label: t('metrics.activeAccounts24h'), value: stats.activeAccounts24h.toLocaleString() },
    { label: t('metrics.avgFee24h'),         value: `${stats.averageFee24h.toFixed(0)} str` },
    { label: t('metrics.successRate24h'),    value: `${stats.successRate24h.toFixed(1)}%` },
  ];

  return (
    <main className="app">
      {/* ── Header ────────────────────────────────────────────────────── */}
      <header
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '28px',
        }}
      >
        <div>
          <h1 style={{ margin: '0 0 4px', fontSize: '22px', fontWeight: 700 }}>
            Grantfox Analytics
          </h1>
          <p style={{ margin: 0, color: 'var(--color-text-secondary)', fontSize: '13px' }}>
            {t('app.network')}:{' '}
            <strong style={{ textTransform: 'capitalize' }}>{stats.network}</strong>
            {stats.latestLedger !== null && (
              <>
                &nbsp;·&nbsp;{t('app.latestLedger')}: <strong>#{stats.latestLedger}</strong>
              </>
            )}
            {loading && (
              <span
                aria-label="Refreshing data"
                style={{ marginLeft: '12px', color: 'var(--color-text-tertiary)', fontSize: '12px' }}
              >
                ↻ {t('app.refreshing')}
              </span>
            )}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <LanguageSwitcher />
          <ThemeToggle />
          <ExportControls
            data={statsToArray(stats)}
            baseFilename="dashboard-metrics"
            disabled={loading}
          />
        </div>
      </header>

      {/* ── Offline / error banner ────────────────────────────────────── */}
      {isOffline && (
        <div
          role="alert"
          style={{
            background: 'var(--color-warning-bg)',
            border: '1px solid var(--color-warning-border)',
            borderRadius: '10px',
            padding: '12px 18px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '18px' }}>⚠️</span>
            <div>
              <p style={{ margin: 0, fontWeight: 600, fontSize: '13px', color: 'var(--color-warning-text)' }}>
                API server not reachable
              </p>
              <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--color-warning-text)', opacity: 0.85 }}>
                Showing placeholder data. Start the API server at <code style={{ fontFamily: 'monospace' }}>localhost:4000</code> to see live data.
              </p>
            </div>
          </div>
          <button className="btn" onClick={retry} style={{ flexShrink: 0, fontSize: '12px' }}>
            Retry
          </button>
        </div>
      )}

      {!isOffline && error && (
        <div
          role="alert"
          style={{
            background: 'var(--color-warning-bg)',
            border: '1px solid var(--color-warning-border)',
            borderRadius: '8px',
            padding: '10px 16px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '13px',
            gap: '12px',
          }}
        >
          <span style={{ color: 'var(--color-warning-text)' }}>
            {t('errors.couldNotRefresh')}: {error.message}
          </span>
          <button className="btn" onClick={retry} style={{ flexShrink: 0 }}>
            {t('app.retry')}
          </button>
        </div>
      )}

      {/* ── Tabs ──────────────────────────────────────────────────────── */}
      <div className="tabs" role="tablist" aria-label="Dashboard sections">
        {(['dashboard', 'ledgers', 'transactions'] as Tab[]).map((tab) => (
          <button
            key={tab}
            role="tab"
            aria-selected={activeTab === tab}
            className={`tab-btn${activeTab === tab ? ' active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {t(`tabs.${tab}`)}
          </button>
        ))}
      </div>

      {/* ── Tab: Dashboard ────────────────────────────────────────────── */}
      {activeTab === 'dashboard' && (
        <>
          <div className="grid">
            {metrics.map(({ label, value }) => (
              <article key={label} className="card">
                <p className="metric-label">{label}</p>
                <p className="metric-value">{value}</p>
              </article>
            ))}
          </div>

          <div style={{ marginTop: '24px' }}>
            <TransactionsChart />
          </div>
        </>
      )}

      {/* ── Tab: Ledgers ──────────────────────────────────────────────── */}
      {activeTab === 'ledgers' && <LedgersList />}

      {/* ── Tab: Transactions ─────────────────────────────────────────── */}
      {activeTab === 'transactions' && <TransactionsList />}
    </main>
  );
}
