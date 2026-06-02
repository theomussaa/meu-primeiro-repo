import { useState, useEffect } from 'react';
import { api } from '../lib/api.js';

export default function Posts() {
  const [accounts, setAccounts] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState('');
  const [posts, setPosts] = useState([]);
  const [selectedPost, setSelectedPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingComments, setLoadingComments] = useState(false);

  useEffect(() => {
    api.getAccounts().then((data) => {
      setAccounts(data);
      if (data.length > 0) setSelectedAccount(data[0].id);
    });
  }, []);

  useEffect(() => {
    if (!selectedAccount) return;
    setLoading(true);
    api.getPosts(selectedAccount)
      .then(setPosts)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [selectedAccount]);

  async function loadComments(post) {
    setSelectedPost(post);
    setLoadingComments(true);
    try {
      const data = await api.getComments(selectedAccount, post.id);
      setComments(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingComments(false);
    }
  }

  return (
    <div style={s.page}>
      <h1 style={s.title}>Posts</h1>

      {/* Seletor de conta */}
      {accounts.length > 1 && (
        <select value={selectedAccount} onChange={(e) => setSelectedAccount(e.target.value)} style={s.select}>
          {accounts.map((a) => <option key={a.id} value={a.id}>@{a.username}</option>)}
        </select>
      )}

      {accounts.length === 0 && (
        <div style={s.empty}>Nenhuma conta ligada. Vai a <strong>Contas</strong> para adicionar.</div>
      )}

      <div style={s.layout}>
        {/* Grid de posts */}
        <div style={s.postsGrid}>
          {loading && <p style={s.loadingText}>A carregar posts...</p>}
          {posts.map((post) => (
            <button
              key={post.id}
              onClick={() => loadComments(post)}
              style={{ ...s.postCard, ...(selectedPost?.id === post.id ? s.postCardActive : {}) }}
            >
              {(post.media_url || post.thumbnail_url) ? (
                <img
                  src={post.thumbnail_url || post.media_url}
                  alt=""
                  style={s.postImg}
                  onError={(e) => { e.target.style.display = 'none'; }}
                />
              ) : (
                <div style={s.postImgPlaceholder}>🖼️</div>
              )}
              <div style={s.postInfo}>
                <p style={s.postCaption}>{post.caption || '(sem legenda)'}</p>
                <div style={s.postStats}>
                  <span>❤️ {post.like_count || 0}</span>
                  <span>💬 {post.comments_count || 0}</span>
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Painel de comentários */}
        {selectedPost && (
          <div style={s.commentsPanel}>
            <h2 style={s.commentsTitle}>Comentários</h2>
            <p style={s.commentsSubtitle}>@{selectedPost.caption?.slice(0, 40) || 'Post'}</p>

            {loadingComments && <p style={s.loadingText}>A carregar comentários e analisar com IA...</p>}

            {comments.map((c) => (
              <div key={c.id} style={s.commentCard}>
                <div style={s.commentHeader}>
                  <strong style={s.commentUser}>@{c.username}</strong>
                  {c.analysis && (
                    <span style={{ ...s.sentimentBadge, background: getSentimentColor(c.analysis.sentiment) + '20', color: getSentimentColor(c.analysis.sentiment) }}>
                      {c.analysis.sentiment}
                    </span>
                  )}
                </div>
                <p style={s.commentText}>{c.text}</p>
                {c.analysis && (
                  <div style={s.analysisRow}>
                    <span style={s.analysisPill}>{c.analysis.category}</span>
                    <span style={s.analysisPill}>prioridade: {c.analysis.priority}</span>
                    {c.analysis.requiresResponse && <span style={s.requiresResponseBadge}>⚡ Requer resposta</span>}
                  </div>
                )}
                {/* Respostas */}
                {c.replies?.data?.map((reply) => (
                  <div key={reply.id} style={s.reply}>
                    <strong>@{reply.username}:</strong> {reply.text}
                  </div>
                ))}
              </div>
            ))}

            {!loadingComments && comments.length === 0 && (
              <p style={s.noComments}>Nenhum comentário neste post.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function getSentimentColor(sentiment) {
  const map = { positivo: '#10b981', negativo: '#ef4444', neutro: '#64748b', misto: '#f59e0b' };
  return map[sentiment] || '#64748b';
}

const s = {
  page: { padding: '32px' },
  title: { fontSize: '28px', fontWeight: 700, color: '#1e293b', marginBottom: '20px' },
  select: { padding: '8px 14px', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '14px', marginBottom: '20px' },
  empty: { background: '#fff7ed', padding: '16px', borderRadius: '8px', color: '#92400e', marginBottom: '20px' },
  layout: { display: 'grid', gridTemplateColumns: selectedPost => selectedPost ? '1fr 380px' : '1fr', gap: '20px' },
  postsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px', alignContent: 'start' },
  loadingText: { color: '#64748b', fontSize: '14px', gridColumn: '1/-1', padding: '20px 0' },
  postCard: { background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden', cursor: 'pointer', textAlign: 'left', padding: 0, transition: 'all .15s' },
  postCardActive: { border: '2px solid #667eea' },
  postImg: { width: '100%', height: '160px', objectFit: 'cover', display: 'block' },
  postImgPlaceholder: { width: '100%', height: '160px', background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '32px' },
  postInfo: { padding: '12px' },
  postCaption: { fontSize: '12px', color: '#475569', marginBottom: '8px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' },
  postStats: { display: 'flex', gap: '12px', fontSize: '12px', color: '#94a3b8' },
  commentsPanel: { background: '#fff', borderRadius: '12px', padding: '20px', border: '1px solid #e2e8f0', maxHeight: '80vh', overflow: 'auto' },
  commentsTitle: { fontSize: '16px', fontWeight: 600, color: '#1e293b', marginBottom: '4px' },
  commentsSubtitle: { fontSize: '12px', color: '#94a3b8', marginBottom: '16px' },
  commentCard: { background: '#f8fafc', borderRadius: '8px', padding: '12px', marginBottom: '10px', border: '1px solid #e2e8f0' },
  commentHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' },
  commentUser: { fontSize: '13px', color: '#1e293b' },
  sentimentBadge: { fontSize: '11px', fontWeight: 600, padding: '2px 8px', borderRadius: '20px' },
  commentText: { fontSize: '13px', color: '#475569', marginBottom: '8px' },
  analysisRow: { display: 'flex', gap: '6px', flexWrap: 'wrap' },
  analysisPill: { fontSize: '11px', background: '#f1f5f9', color: '#64748b', padding: '2px 8px', borderRadius: '20px' },
  requiresResponseBadge: { fontSize: '11px', background: '#fef3c7', color: '#d97706', padding: '2px 8px', borderRadius: '20px' },
  reply: { marginTop: '8px', paddingTop: '8px', borderTop: '1px solid #e2e8f0', fontSize: '12px', color: '#64748b' },
  noComments: { color: '#94a3b8', fontSize: '13px', textAlign: 'center', padding: '20px 0' },
};
