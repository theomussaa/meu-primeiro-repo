import { supabase } from './supabase.js';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';

async function getHeaders() {
  const { data: { session } } = await supabase.auth.getSession();
  return {
    'Content-Type': 'application/json',
    ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
  };
}

async function request(method, path, body) {
  const headers = await getHeaders();
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const data = await res.json().catch(() => ({ error: 'Resposta inválida do servidor' }));
  if (!res.ok) throw new Error(data.error || `Erro ${res.status}`);
  return data;
}

export const api = {
  // Instagram
  getInstagramAuthUrl: () => request('GET', '/api/instagram/auth'),
  getAccounts: () => request('GET', '/api/instagram/accounts'),
  getPosts: (accountId) => request('GET', `/api/instagram/accounts/${accountId}/posts`),
  getComments: (accountId, postId) => request('GET', `/api/instagram/accounts/${accountId}/posts/${postId}/comments`),
  replyToComment: (accountId, commentId, message) =>
    request('POST', `/api/instagram/accounts/${accountId}/comments/${commentId}/reply`, { message }),
  getConversations: (accountId) => request('GET', `/api/instagram/accounts/${accountId}/conversations`),
  sendDM: (accountId, recipientId, message) =>
    request('POST', `/api/instagram/accounts/${accountId}/conversations/${recipientId}/send`, { message }),
  disconnectAccount: (accountId) => request('DELETE', `/api/instagram/accounts/${accountId}`),

  // IA
  suggestReply: (commentText, postCaption, authorUsername, accountId) =>
    request('POST', '/api/ai/suggest-reply', { commentText, postCaption, authorUsername, accountId }),
  analyzeComment: (commentText) =>
    request('POST', '/api/ai/analyze-comment', { commentText }),
  getBrandSettings: (accountId) => request('GET', `/api/ai/brand-settings/${accountId}`),
  updateBrandSettings: (accountId, settings) =>
    request('PUT', `/api/ai/brand-settings/${accountId}`, settings),

  // Dashboard
  getDashboardStats: () => request('GET', '/api/dashboard/stats'),
  getInbox: () => request('GET', '/api/dashboard/inbox'),
};
