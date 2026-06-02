export default function Sidebar({ currentPage, onNavigate, onSignOut, user }) {
  const nav = [
    { id: 'dashboard', icon: '📊', label: 'Dashboard' },
    { id: 'inbox', icon: '📥', label: 'Inbox' },
    { id: 'posts', icon: '🖼️', label: 'Posts' },
    { id: 'conversations', icon: '💬', label: 'Mensagens' },
    { id: 'accounts', icon: '🔗', label: 'Contas' },
    { id: 'settings', icon: '⚙️', label: 'Definições' },
  ];

  return (
    <aside style={styles.sidebar}>
      <div style={styles.logo}>
        <span style={{ fontSize: '24px' }}>📱</span>
        <span style={styles.logoText}>Social Manager</span>
      </div>

      <nav style={styles.nav}>
        {nav.map(({ id, icon, label }) => (
          <button
            key={id}
            onClick={() => onNavigate(id)}
            style={{ ...styles.navItem, ...(currentPage === id ? styles.navItemActive : {}) }}
          >
            <span style={styles.navIcon}>{icon}</span>
            {label}
          </button>
        ))}
      </nav>

      <div style={styles.footer}>
        <p style={styles.userEmail}>{user?.email}</p>
        <button onClick={onSignOut} style={styles.signOutBtn}>
          🚪 Sair
        </button>
      </div>
    </aside>
  );
}

const styles = {
  sidebar: { width: '220px', background: '#1e293b', color: '#fff', display: 'flex', flexDirection: 'column', height: '100vh', position: 'fixed', left: 0, top: 0, zIndex: 100 },
  logo: { display: 'flex', alignItems: 'center', gap: '10px', padding: '24px 20px', borderBottom: '1px solid rgba(255,255,255,.1)' },
  logoText: { fontWeight: 700, fontSize: '15px', color: '#fff' },
  nav: { flex: 1, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: '4px' },
  navItem: { display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', borderRadius: '8px', border: 'none', background: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '14px', fontWeight: 500, textAlign: 'left', width: '100%', transition: 'all .15s' },
  navItemActive: { background: 'rgba(255,255,255,.12)', color: '#fff' },
  navIcon: { fontSize: '16px', width: '20px', textAlign: 'center' },
  footer: { padding: '16px 20px', borderTop: '1px solid rgba(255,255,255,.1)' },
  userEmail: { fontSize: '11px', color: '#64748b', marginBottom: '8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  signOutBtn: { background: 'none', border: '1px solid rgba(255,255,255,.2)', color: '#94a3b8', cursor: 'pointer', borderRadius: '6px', padding: '6px 12px', fontSize: '13px', width: '100%' },
};
