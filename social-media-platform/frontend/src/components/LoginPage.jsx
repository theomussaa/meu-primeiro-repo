import { useState } from 'react';

export default function LoginPage({ onAuth }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const { error: authError } = mode === 'login'
        ? await onAuth.signIn(email, password)
        : await onAuth.signUp(email, password);

      if (authError) throw authError;
      if (mode === 'register') {
        setSuccess('Conta criada! Verifica o teu email para confirmar o registo.');
      }
    } catch (err) {
      setError(err.message || 'Erro de autenticação');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        {/* Logo */}
        <div style={styles.logo}>
          <span style={styles.logoIcon}>📱</span>
          <h1 style={styles.logoText}>Social Manager</h1>
        </div>
        <p style={styles.subtitle}>Gestão inteligente de redes sociais com IA</p>

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.field}>
            <label style={styles.label}>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="o-teu@email.com"
              required
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              minLength={6}
              style={styles.input}
            />
          </div>

          {error && <p style={styles.error}>{error}</p>}
          {success && <p style={styles.successMsg}>{success}</p>}

          <button type="submit" disabled={loading} style={styles.btn}>
            {loading ? 'A processar...' : mode === 'login' ? 'Entrar' : 'Criar conta'}
          </button>
        </form>

        <button
          onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}
          style={styles.toggle}
        >
          {mode === 'login' ? 'Não tens conta? Regista-te' : 'Já tens conta? Entra'}
        </button>

        {/* Features */}
        <div style={styles.features}>
          {['🤖 Sugestões de resposta com Claude AI', '📊 Análise de sentimento', '💬 Gestão de comentários e DMs', '📈 Métricas em tempo real'].map((f) => (
            <div key={f} style={styles.feature}>{f}</div>
          ))}
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', padding: '20px' },
  card: { background: '#fff', borderRadius: '16px', padding: '40px', width: '100%', maxWidth: '420px', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' },
  logo: { display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' },
  logoIcon: { fontSize: '32px' },
  logoText: { fontSize: '24px', fontWeight: 700, color: '#1e293b' },
  subtitle: { color: '#64748b', marginBottom: '32px', fontSize: '14px' },
  form: { display: 'flex', flexDirection: 'column', gap: '16px' },
  field: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: { fontSize: '14px', fontWeight: 600, color: '#374151' },
  input: { padding: '10px 14px', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '15px', outline: 'none', transition: 'border-color .2s' },
  error: { color: '#ef4444', fontSize: '14px', background: '#fef2f2', padding: '10px', borderRadius: '8px' },
  successMsg: { color: '#22c55e', fontSize: '14px', background: '#f0fdf4', padding: '10px', borderRadius: '8px' },
  btn: { padding: '12px', background: 'linear-gradient(135deg, #667eea, #764ba2)', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '15px', fontWeight: 600, cursor: 'pointer', marginTop: '4px' },
  toggle: { background: 'none', border: 'none', color: '#667eea', cursor: 'pointer', marginTop: '16px', fontSize: '14px', textDecoration: 'underline', width: '100%', textAlign: 'center' },
  features: { marginTop: '28px', borderTop: '1px solid #f1f5f9', paddingTop: '20px', display: 'flex', flexDirection: 'column', gap: '8px' },
  feature: { fontSize: '13px', color: '#64748b' },
};
