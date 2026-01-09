import { useState, useEffect } from 'react';
import './App.css';

interface ProductSnapshot {
  product_id: string;
  title: string;
  description: string;
  revenue: number | null;
  profit_margin: number | null;
  score: number;
  acquire_listing_url: string;
  business_model: string;
  tech_stack: string[];
}

interface Analysis {
  product_id: string;
  product_summary: string;
  notion_page_id?: string;
}

interface WeeklyRun {
  run_id: string;
  run_date: string;
  listing_count: number;
  top_product_ids: string[];
  status: 'success' | 'partial' | 'failed';
}

interface DashboardData {
  last_run: WeeklyRun | null;
  top_products: ProductSnapshot[];
  analyses: Analysis[];
  history: WeeklyRun[];
}

function App() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [triggering, setTriggering] = useState(false);

  useEffect(() => {
    fetchDashboard();
  }, []);

  async function fetchDashboard() {
    try {
      setLoading(true);
      const res = await fetch('/api/dashboard');

      if (!res.ok) {
        // API not available (dev mode without vercel dev)
        console.warn('[Dashboard] API not available, using empty state');
        setData({
          last_run: null,
          top_products: [],
          analyses: [],
          history: [],
        });
        return;
      }

      const json = await res.json();

      if (json.success) {
        setData(json.data);
      } else {
        setError(json.error || 'Failed to load dashboard');
      }
    } catch (err) {
      // Network error - likely dev mode without API
      console.warn('[Dashboard] Network error, using empty state:', err);
      setData({
        last_run: null,
        top_products: [],
        analyses: [],
        history: [],
      });
    } finally {
      setLoading(false);
    }
  }

  async function triggerPipeline() {
    try {
      setTriggering(true);
      const res = await fetch('/api/trigger', { method: 'POST' });
      const json = await res.json();

      if (json.success) {
        alert('Pipeline triggered successfully! Refresh in a few minutes.');
        fetchDashboard();
      } else {
        alert(`Pipeline failed: ${json.error}`);
      }
    } catch (err) {
      alert(`Failed to trigger: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setTriggering(false);
    }
  }

  function getNotionUrl(analysis: Analysis | undefined): string | null {
    if (!analysis?.notion_page_id) return null;
    return `https://notion.so/${analysis.notion_page_id.replace(/-/g, '')}`;
  }

  if (loading) {
    return (
      <div className="container">
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <div className="error-card">
          <h2>⚠️ Error</h2>
          <p>{error}</p>
          <button onClick={fetchDashboard}>Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      {/* Header */}
      <header className="header">
        <div className="header-content">
          <div>
            <h1>🎯 Final Form</h1>
            <p className="subtitle">Market Intelligence Engine</p>
          </div>
          <button
            className="trigger-btn"
            onClick={triggerPipeline}
            disabled={triggering}
          >
            {triggering ? 'Running...' : '▶ Trigger Pipeline'}
          </button>
        </div>
      </header>

      {/* Last Run Info */}
      {data?.last_run ? (
        <section className="run-info">
          <div className="run-card">
            <div className="run-status">
              <span className={`status-badge ${data.last_run.status}`}>
                {data.last_run.status === 'success' ? '✓' : data.last_run.status === 'partial' ? '!' : '✗'}
                {' '}{data.last_run.status}
              </span>
            </div>
            <div className="run-details">
              <div className="run-stat">
                <span className="label">Last Run</span>
                <span className="value">{data.last_run.run_date}</span>
              </div>
              <div className="run-stat">
                <span className="label">Listings Analyzed</span>
                <span className="value">{data.last_run.listing_count}</span>
              </div>
              <div className="run-stat">
                <span className="label">Run ID</span>
                <span className="value mono">{data.last_run.run_id}</span>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="empty-state">
          <h2>No runs yet</h2>
          <p>Click "Trigger Pipeline" to start your first analysis</p>
        </section>
      )}

      {/* Top 3 Products */}
      {data?.top_products && data.top_products.length > 0 && (
        <section className="products-section">
          <h2>🏆 Top 3 Products</h2>
          <div className="products-grid">
            {data.top_products.map((product, index) => {
              const analysis = data.analyses.find(a => a.product_id === product.product_id);
              const notionUrl = getNotionUrl(analysis);

              return (
                <div key={product.product_id} className="product-card">
                  <div className="product-rank">#{index + 1}</div>
                  <div className="product-score">{product.score.toFixed(2)}</div>
                  <h3>{product.title}</h3>
                  <p className="product-desc">{product.description.slice(0, 150)}...</p>

                  <div className="product-stats">
                    <div className="stat">
                      <span className="stat-label">Revenue</span>
                      <span className="stat-value">
                        ${product.revenue?.toLocaleString() || 'N/A'}/mo
                      </span>
                    </div>
                    <div className="stat">
                      <span className="stat-label">Margin</span>
                      <span className="stat-value">
                        {product.profit_margin ? `${product.profit_margin}%` : 'N/A'}
                      </span>
                    </div>
                    <div className="stat">
                      <span className="stat-label">Model</span>
                      <span className="stat-value">{product.business_model}</span>
                    </div>
                  </div>

                  <div className="product-tech">
                    {product.tech_stack.slice(0, 4).map(tech => (
                      <span key={tech} className="tech-tag">{tech}</span>
                    ))}
                  </div>

                  <div className="product-actions">
                    {product.acquire_listing_url && (
                      <a
                        href={product.acquire_listing_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary"
                      >
                        View Listing →
                      </a>
                    )}
                    {notionUrl && (
                      <a
                        href={notionUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary"
                      >
                        📄 Full Analysis
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* History */}
      {data?.history && data.history.length > 0 && (
        <section className="history-section">
          <h2>📊 Run History</h2>
          <div className="history-list">
            {data.history.map(run => (
              <div key={run.run_id} className="history-item">
                <span className={`status-dot ${run.status}`}></span>
                <span className="history-date">{run.run_date}</span>
                <span className="history-count">{run.listing_count} listings</span>
                <span className="history-id">{run.run_id}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="footer">
        <p>Powered by Gemini • Built with React + Firebase</p>
      </footer>
    </div>
  );
}

export default App;
