import { useState, useEffect } from 'react';
import { api } from '../lib/api.js';

const PRIORITY_COLOR = { alta: '#ef4444', média: '#f59e0b', baixa: '#10b981' };
const SENTIMENT_EMOJI = { positivo: '😊', negativo: '😠', neutro: '😐', misto: '🤔' };

export default function Inbox() {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    api.getInbox()
      .then(setComments)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  async function loadSuggestions(comment) {
    setSelected(comment);
    setSuggestions([]);
    setReplyText('');
    setStatus('');
    setLoadingSuggestions(true);
    try {
      const { suggestions: s } = await api.suggestReply(
        comment.text,
        '',
        comment.author_username,
        comment.instagram_account_id
      );
      setSuggestions(s);
    } catch (e) {
      setStatus('Erro ao gerar sugestões: ' + e.message);
    } finally {
      setLoadingSuggestions(false);
    }
  }

  async function sendReply() {
    if (!replyText.trim() || !selected) return;
    setSending(true);
    try {
      await api.replyToComment(selected.instagram_account_id, selected.comment_id, replyText);
      setStatus('✅ Resposta enviada com sucesso!');
      setComments((prev) => prev.filter((c) => c.id !== selected.id));
      setSelected(null);
    } catch (e) {
      setStatus('Erro: ' + e.message);
    } finally {
      setSending(false);
    }
  }

  if (loading) return <div style={s.loading}>A carregar inbox...</div>;

  return (
    <div style={s.page}>
      <h1 style={s.title}>Inbox</h1>
      <p style={s.subtitle}>{comments.length} comentários aguardam resposta</p>

      <div style={s.layout}>
        {/* Lista de comentários */}
        <div style={s.list}>
          {comments.length === 0 && (
            <div style={s.empty}>
              <p style={{ fontSize: '40px' }}>✅</p>
              <p>Sem comentários pendentes!</p>
            </div>
          )}
          {comments.map((c) => (
            <button
              key={c.id}
              onClick={() => loadSuggestions(c)}
              style={{ ...s.commentCard, ...(selected?.id === c.id ? s.commentCardActive : {}) }}
            >
              <div style={s.commentHeader}>
                <span style={s.username}>@{c.author_username}</span>
                <span style={{ ...s.priorityBadge, background: PRIORITY_COLOR[c.priority] + '20', color: PRIORITY_COLOR[c.priority] }}>
                  {c.priority}
                </span>
              </div>
              <p style={s.commentText}>{c.text}</p>
              <div style={s.commentMeta}>
                <span>{SENTIMENT_EMOJI[c.sentiment] || '—'} {c.sentiment || '—'}</span>
                <span style={s.category}>{c.category || '—'}</span>
              </div>
            </button>
          ))}
        </div>

        {/* Painel de resposta */}
        <div style={s.panel}>
          {!selected ? (
            <div style={s.panelEmpty}>
              <p style={{ fontSize: '40px' }}>👈</p>
              <p>Seleciona um comentário para responder</p>
            </div>
          ) : (
            <>
              <div style={s.selectedComment}>
                <p style={s.selectedUsername}>@{selected.author_username}</p>
                <p style={s.selectedText}>"{selected.text}"</p>
              </div>

              {/* Sugestões da IA */}
              <div style={s.suggestionsSection}>
                <p style={s.sectionLabel}>💡 Sugestões do Claude AI</p>
                {loadingSuggestions && <p style={s.loadingText}>A gerar sugestões...</p>}
                {suggestions.map((sug, i) => (
                  <button key={i} onClick={() => setReplyText(sug.text)} style={s.suggestionBtn}>
                    <div style={s.suggestionHeader}>
                      <span style={s.suggestionTone}>{sug.tone}</span>
                    </div>
                    <p style={s.suggestionText}>{sug.text}</p>
                    <p style={s.suggestionReason}>{sug.reasoning}</p>
                  </button>
                ))}
              </div>

              {/* Editor de resposta */}
              <div style={s.replySection}>
                <p style={s.sectionLabel}>✏️ A tua resposta</p>
                <textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Escreve ou seleciona uma sugestão acima..."
                  rows={4}
                  style={s.textarea}
                />
                <div style={s.replyActions}>
                  <span style={s.charCount}>{replyText.length}/2200</span>
                  <button onClick={sendReply} disabled={sending || !replyText.trim()} style={s.sendBtn}>
                    {sending ? 'A enviar...' : '📤 Enviar resposta'}
                  </button>
                </div>
              </div>

              {status && <p style={s.status}>{status}</p>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

const s = {
  page: { padding: '32px' },
  loading: { padding: '32px', color: '#64748b' },
  title: { fontSize: '28px', fontWeight: 700, color: '#1e293b', marginBottom: '4px' },
  subtitle: { color: '#64748b', marginBottom: '28px' },
  layout: { display: 'grid', gridTemplateColumns: '340px 1fr', gap: '24px', alignItems: 'start' },
  list: { display: 'flex', flexDirection: 'column', gap: '8px' },
  empty: { textAlign: 'center', padding: '40px', color: '#64748b', background: '#fff', borderRadius: '12px' },
  commentCard: { background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px', cursor: 'pointer', textAlign: 'left', width: '100%', transition: 'all .15s' },
  commentCardActive: { border: '1px solid #667eea', background: '#f5f3ff' },
  commentHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' },
  username: { fontWeight: 600, fontSize: '13px', color: '#1e293b' },
  priorityBadge: { fontSize: '11px', fontWeight: 600, padding: '2px 8px', borderRadius: '20px' },
  commentText: { fontSize: '13px', color: '#475569', marginBottom: '8px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' },
  commentMeta: { display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#94a3b8' },
  category: { textTransform: 'capitalize' },
  panel: { background: '#fff', borderRadius: '12px', padding: '24px', border: '1px solid #e2e8f0', minHeight: '500px' },
  panelEmpty: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '400px', color: '#94a3b8', gap: '12px', textAlign: 'center' },
  selectedComment: { background: '#f8fafc', borderRadius: '8px', padding: '16px', marginBottom: '20px', borderLeft: '3px solid #667eea' },
  selectedUsername: { fontWeight: 600, color: '#667eea', marginBottom: '6px', fontSize: '13px' },
  selectedText: { color: '#475569', fontStyle: 'italic' },
  suggestionsSection: { marginBottom: '20px' },
  sectionLabel: { fontWeight: 600, color: '#374151', marginBottom: '10px', fontSize: '13px' },
  loadingText: { color: '#94a3b8', fontSize: '13px', padding: '12px 0' },
  suggestionBtn: { width: '100%', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px', cursor: 'pointer', textAlign: 'left', marginBottom: '8px', transition: 'all .15s' },
  suggestionHeader: { display: 'flex', justifyContent: 'space-between', marginBottom: '6px' },
  suggestionTone: { fontSize: '11px', fontWeight: 600, color: '#667eea', textTransform: 'capitalize', background: '#ede9fe', padding: '2px 8px', borderRadius: '20px' },
  suggestionText: { fontSize: '13px', color: '#1e293b', marginBottom: '4px' },
  suggestionReason: { fontSize: '11px', color: '#94a3b8', fontStyle: 'italic' },
  replySection: {},
  textarea: { width: '100%', padding: '12px', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '14px', resize: 'vertical', outline: 'none', fontFamily: 'inherit' },
  replyActions: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' },
  charCount: { fontSize: '12px', color: '#94a3b8' },
  sendBtn: { background: 'linear-gradient(135deg, #667eea, #764ba2)', color: '#fff', border: 'none', borderRadius: '8px', padding: '10px 20px', cursor: 'pointer', fontWeight: 600, fontSize: '14px' },
  status: { marginTop: '12px', padding: '10px', borderRadius: '8px', background: '#f0fdf4', color: '#22c55e', fontSize: '14px' },
};
