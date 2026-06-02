import { useState, useEffect } from 'react';
import { api } from '../lib/api.js';

export default function Accounts() {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    api.getAccounts()
      .then(setAccounts)
      .catch(console.error)
      .finally(() => setLoading(false));

    // Verifica parâmetros de retorno do OAuth
    const params = new URLSearchParams(window.location.search);
    if (params.get('connected')) {
      setStatus(`✅ ${params.get('accounts') || 1} conta(s) Instagram ligada(s) com sucesso!`);
      window.history.replaceState({}, '', window.location.pathname);
      api.getAccounts().then(setAccounts);
    } else if (params.get('error')) {
      setStatus('❌ Erro ao ligar conta Instagram. Tenta novamente.');
    }
  }, []);

  async function connectInstagram() {
    setConnecting(true);
    try {
      const { authUrl } = await api.getInstagramAuthUrl();
      window.location.href = authUrl;
    } catch (e) {
      setStatus('Erro: ' + e.message);
      setConnecting(false);
    }
  }

  async function disconnectAccount(accountId) {
    if (!confirm('Tens a certeza? Vais perder o acesso a esta conta.')) return;
    await api.disconnectAccount(accountId);
    setAccounts((prev) => prev.filter((a) => a.id !== accountId));
  }

  if (loading) return <div style={s.loading}>A carregar contas...</div>;

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div>
          <h1 style={s.title}>Contas Instagram</h1>
          <p style={s.subtitle}>Gere as tuas contas Instagram Business</p>
        </div>
        <button onClick={connectInstagram} disabled={connecting} style={s.connectBtn}>
          {connecting ? 'A redirecionar...' : '➕ Ligar conta Instagram'}
        </button>
      </div>

      {status && (
        <div style={{ ...s.statusMsg, background: status.startsWith('✅') ? '#f0fdf4' : '#fef2f2', color: status.startsWith('✅') ? '#22c55e' : '#ef4444' }}>
          {status}
        </div>
      )}

      {accounts.length === 0 ? (
        <div style={s.empty}>
          <p style={{ fontSize: '48px', marginBottom: '16px' }}>📱</p>
          <h2 style={s.emptyTitle}>Nenhuma conta ligada</h2>
          <p style={s.emptyText}>Liga a tua conta Instagram Business para começares a gerir comentários e mensagens com IA.</p>
          <button onClick={connectInstagram} style={s.connectBtnLarge}>
            Ligar Instagram
          </button>
        </div>
      ) : (
        <div style={s.grid}>
          {accounts.map((acc) => (
            <div key={acc.id} style={s.card}>
              <div style={s.cardHeader}>
                {acc.profile_picture_url ? (
                  <img src={acc.profile_picture_url} alt="" style={s.avatar} />
                ) : (
                  <div style={s.avatarPlaceholder}>📷</div>
                )}
                <div>
                  <p style={s.accountName}>{acc.name || acc.username}</p>
                  <p style={s.accountUsername}>@{acc.username}</p>
                </div>
              </div>

              <div style={s.stats}>
                <div style={s.stat}>
                  <p style={s.statValue}>{(acc.followers_count || 0).toLocaleString()}</p>
                  <p style={s.statLabel}>seguidores</p>
                </div>
              </div>

              <div style={s.cardFooter}>
                <span style={s.activeBadge}>✅ Ativa</span>
                <button onClick={() => disconnectAccount(acc.id)} style={s.disconnectBtn}>
                  Desligar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Instruções Meta API */}
      <div style={s.infoBox}>
        <h3 style={s.infoTitle}>ℹ️ Requisitos para ligar o Instagram</h3>
        <ul style={s.infoList}>
          <li>Conta Instagram <strong>Business</strong> ou <strong>Creator</strong></li>
          <li>Conta Facebook Page associada</li>
          <li>App Meta com permissões: <code>instagram_basic</code>, <code>instagram_manage_comments</code>, <code>instagram_manage_messages</code></li>
          <li>Configura o <strong>INSTAGRAM_APP_ID</strong> e <strong>INSTAGRAM_APP_SECRET</strong> no ficheiro <code>.env</code></li>
        </ul>
      </div>
    </div>
  );
}

const s = {
  page: { padding: '32px' },
  loading: { padding: '32px', color: '#64748b' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' },
  title: { fontSize: '28px', fontWeight: 700, color: '#1e293b' },
  subtitle: { color: '#64748b' },
  connectBtn: { background: 'linear-gradient(135deg, #667eea, #764ba2)', color: '#fff', border: 'none', borderRadius: '8px', padding: '10px 20px', cursor: 'pointer', fontWeight: 600, fontSize: '14px' },
  statusMsg: { padding: '12px', borderRadius: '8px', marginBottom: '20px', fontSize: '14px' },
  empty: { textAlign: 'center', background: '#fff', borderRadius: '16px', padding: '60px 40px', border: '1px solid #e2e8f0' },
  emptyTitle: { fontSize: '20px', fontWeight: 600, color: '#1e293b', marginBottom: '8px' },
  emptyText: { color: '#64748b', marginBottom: '24px', maxWidth: '360px', margin: '0 auto 24px' },
  connectBtnLarge: { background: 'linear-gradient(135deg, #667eea, #764ba2)', color: '#fff', border: 'none', borderRadius: '8px', padding: '14px 28px', cursor: 'pointer', fontWeight: 600, fontSize: '15px' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px', marginBottom: '24px' },
  card: { background: '#fff', borderRadius: '12px', padding: '20px', border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,.06)' },
  cardHeader: { display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' },
  avatar: { width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover' },
  avatarPlaceholder: { width: '48px', height: '48px', borderRadius: '50%', background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' },
  accountName: { fontWeight: 600, color: '#1e293b' },
  accountUsername: { color: '#64748b', fontSize: '13px' },
  stats: { display: 'flex', gap: '20px', marginBottom: '16px', paddingBottom: '16px', borderBottom: '1px solid #f1f5f9' },
  stat: { textAlign: 'center' },
  statValue: { fontWeight: 700, color: '#1e293b', fontSize: '18px' },
  statLabel: { fontSize: '11px', color: '#94a3b8' },
  cardFooter: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  activeBadge: { fontSize: '12px', color: '#22c55e', background: '#f0fdf4', padding: '3px 10px', borderRadius: '20px' },
  disconnectBtn: { background: 'none', border: '1px solid #fca5a5', color: '#ef4444', borderRadius: '6px', padding: '4px 12px', cursor: 'pointer', fontSize: '12px' },
  infoBox: { background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: '12px', padding: '20px' },
  infoTitle: { fontSize: '14px', fontWeight: 600, color: '#0284c7', marginBottom: '12px' },
  infoList: { paddingLeft: '20px', color: '#0369a1', fontSize: '13px', lineHeight: 2 },
};
