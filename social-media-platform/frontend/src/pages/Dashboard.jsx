import { useState, useEffect } from 'react';
import { api } from '../lib/api.js';

export default function Dashboard({ onNavigate }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getDashboardStats()
      .then(setStats)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={styles.loading}>A carregar estatísticas...</div>;

  const cards = stats ? [
    { icon: '🔗', label: 'Contas Instagram', value: stats.accounts, color: '#8b5cf6' },
    { icon: '💬', label: 'Comentários', value: stats.totalComments, color: '#3b82f6' },
    { icon: '📥', label: 'Aguardam resposta', value: stats.pendingReplies, color: '#f59e0b', urgent: stats.pendingReplies > 0 },
    { icon: '✉️', label: 'Respostas enviadas', value: stats.totalResponsesSent, color: '#10b981' },
    { icon: '🤖', label: 'Sugestões IA usadas', value: stats.aiSuggestionsGenerated, color: '#6366f1' },
  ] : [];

  return (
    <div style={styles.page}>
      <h1 style={styles.title}>Dashboard</h1>
      <p style={styles.subtitle}>Visão geral da tua presença nas redes sociais</p>

      {error && <div style={styles.error}>{error}</div>}

      {/* Cards de estatísticas */}
      <div style={styles.grid}>
        {cards.map(({ icon, label, value, color, urgent }) => (
          <div key={label} style={{ ...styles.card, ...(urgent ? styles.cardUrgent : {}) }}>
            <div style={{ ...styles.cardIcon, background: color + '20', color }}>{icon}</div>
            <div>
              <p style={styles.cardValue}>{value ?? '—'}</p>
              <p style={styles.cardLabel}>{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Análise de sentimentos */}
      {stats?.sentiments && (
        <div style={styles.section}>
          <h2 style={styles.sectionTitle}>Análise de Sentimentos</h2>
          <div style={styles.sentimentGrid}>
            {[
              { key: 'positivo', label: '😊 Positivo', color: '#10b981' },
              { key: 'negativo', label: '😠 Negativo', color: '#ef4444' },
              { key: 'neutro', label: '😐 Neutro', color: '#64748b' },
              { key: 'misto', label: '🤔 Misto', color: '#f59e0b' },
            ].map(({ key, label, color }) => {
              const count = stats.sentiments[key] || 0;
              const total = Object.values(stats.sentiments).reduce((a, b) => a + b, 0);
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <div key={key} style={styles.sentimentCard}>
                  <p style={{ ...styles.sentimentLabel, color }}>{label}</p>
                  <p style={styles.sentimentCount}>{count}</p>
                  <div style={styles.progressBar}>
                    <div style={{ ...styles.progressFill, width: `${pct}%`, background: color }} />
                  </div>
                  <p style={styles.sentimentPct}>{pct}%</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Acções rápidas */}
      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>Acções rápidas</h2>
        <div style={styles.actionsGrid}>
          {[
            { icon: '📥', label: 'Ver inbox', desc: 'Responder a comentários pendentes', action: 'inbox' },
            { icon: '🖼️', label: 'Ver posts', desc: 'Gerir posts e comentários', action: 'posts' },
            { icon: '🔗', label: 'Ligar conta', desc: 'Adicionar conta Instagram', action: 'accounts' },
          ].map(({ icon, label, desc, action }) => (
            <button key={action} onClick={() => onNavigate(action)} style={styles.actionCard}>
              <span style={styles.actionIcon}>{icon}</span>
              <p style={styles.actionLabel}>{label}</p>
              <p style={styles.actionDesc}>{desc}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: { padding: '32px' },
  loading: { padding: '32px', color: '#64748b' },
  title: { fontSize: '28px', fontWeight: 700, color: '#1e293b', marginBottom: '4px' },
  subtitle: { color: '#64748b', marginBottom: '28px' },
  error: { background: '#fef2f2', color: '#ef4444', padding: '12px', borderRadius: '8px', marginBottom: '20px' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '16px', marginBottom: '32px' },
  card: { background: '#fff', borderRadius: '12px', padding: '20px', display: 'flex', alignItems: 'center', gap: '16px', boxShadow: '0 1px 4px rgba(0,0,0,.06)', border: '1px solid #f1f5f9' },
  cardUrgent: { border: '1px solid #fbbf24', background: '#fffbeb' },
  cardIcon: { width: '44px', height: '44px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', flexShrink: 0 },
  cardValue: { fontSize: '26px', fontWeight: 700, color: '#1e293b', lineHeight: 1 },
  cardLabel: { fontSize: '12px', color: '#64748b', marginTop: '4px' },
  section: { background: '#fff', borderRadius: '12px', padding: '24px', marginBottom: '24px', boxShadow: '0 1px 4px rgba(0,0,0,.06)', border: '1px solid #f1f5f9' },
  sectionTitle: { fontSize: '16px', fontWeight: 600, color: '#1e293b', marginBottom: '20px' },
  sentimentGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '16px' },
  sentimentCard: { textAlign: 'center' },
  sentimentLabel: { fontSize: '13px', fontWeight: 600, marginBottom: '8px' },
  sentimentCount: { fontSize: '24px', fontWeight: 700, color: '#1e293b', marginBottom: '8px' },
  progressBar: { height: '6px', background: '#f1f5f9', borderRadius: '3px', overflow: 'hidden', marginBottom: '4px' },
  progressFill: { height: '100%', borderRadius: '3px', transition: 'width .3s' },
  sentimentPct: { fontSize: '12px', color: '#64748b' },
  actionsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px' },
  actionCard: { background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '20px', cursor: 'pointer', textAlign: 'left', transition: 'all .15s' },
  actionIcon: { fontSize: '24px', display: 'block', marginBottom: '8px' },
  actionLabel: { fontWeight: 600, color: '#1e293b', marginBottom: '4px' },
  actionDesc: { fontSize: '12px', color: '#64748b' },
};
