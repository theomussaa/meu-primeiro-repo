import { useState } from 'react';
import { useAuth } from './hooks/useAuth.js';
import LoginPage from './components/LoginPage.jsx';
import Sidebar from './components/Sidebar.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Inbox from './pages/Inbox.jsx';
import Posts from './pages/Posts.jsx';
import Accounts from './pages/Accounts.jsx';
import Settings from './pages/Settings.jsx';

export default function App() {
  const { user, loading, signIn, signUp, signOut } = useAuth();
  const [page, setPage] = useState('dashboard');

  if (loading) {
    return (
      <div style={styles.loading}>
        <div style={styles.loadingSpinner}>📱</div>
        <p>A carregar...</p>
      </div>
    );
  }

  if (!user) {
    return <LoginPage onAuth={{ signIn, signUp }} />;
  }

  const pages = {
    dashboard: <Dashboard onNavigate={setPage} />,
    inbox: <Inbox />,
    posts: <Posts />,
    conversations: <ComingSoon name="Mensagens Diretas" />,
    accounts: <Accounts />,
    settings: <Settings />,
  };

  return (
    <div style={styles.app}>
      <Sidebar currentPage={page} onNavigate={setPage} onSignOut={signOut} user={user} />
      <main style={styles.main}>
        {pages[page] || pages.dashboard}
      </main>
    </div>
  );
}

function ComingSoon({ name }) {
  return (
    <div style={{ padding: '32px', textAlign: 'center' }}>
      <p style={{ fontSize: '48px', marginBottom: '16px' }}>🚧</p>
      <h2 style={{ color: '#1e293b', marginBottom: '8px' }}>{name}</h2>
      <p style={{ color: '#64748b' }}>Em breve — esta funcionalidade está a ser desenvolvida.</p>
    </div>
  );
}

const styles = {
  app: { display: 'flex', minHeight: '100vh' },
  main: { marginLeft: '220px', flex: 1, minHeight: '100vh', background: '#f8fafc' },
  loading: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', gap: '12px', color: '#64748b' },
  loadingSpinner: { fontSize: '48px', animation: 'pulse 1s infinite' },
};
