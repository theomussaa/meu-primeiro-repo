import axios from 'axios';
import { env } from '../config/env.js';

const GRAPH_API_BASE = 'https://graph.facebook.com/v21.0';

/**
 * Cria a URL de autorização OAuth do Instagram
 */
export function getAuthUrl(state) {
  const params = new URLSearchParams({
    client_id: env.instagramAppId,
    redirect_uri: env.instagramRedirectUri,
    scope: [
      'instagram_basic',
      'instagram_manage_comments',
      'instagram_manage_messages',
      'instagram_content_publish',
      'pages_read_engagement',
    ].join(','),
    response_type: 'code',
    state,
  });
  return `https://www.facebook.com/v21.0/dialog/oauth?${params}`;
}

/**
 * Troca o código de autorização por um access token de longa duração
 */
export async function exchangeCodeForToken(code) {
  // 1. Obtém token de curta duração
  const shortLived = await axios.get(`${GRAPH_API_BASE}/oauth/access_token`, {
    params: {
      client_id: env.instagramAppId,
      client_secret: env.instagramAppSecret,
      redirect_uri: env.instagramRedirectUri,
      code,
    },
  });

  // 2. Troca por token de longa duração (60 dias)
  const longLived = await axios.get(`${GRAPH_API_BASE}/oauth/access_token`, {
    params: {
      grant_type: 'fb_exchange_token',
      client_id: env.instagramAppId,
      client_secret: env.instagramAppSecret,
      fb_exchange_token: shortLived.data.access_token,
    },
  });

  return {
    accessToken: longLived.data.access_token,
    expiresIn: longLived.data.expires_in,
  };
}

/**
 * Obtém as contas Instagram Business ligadas ao utilizador
 */
export async function getInstagramAccounts(accessToken) {
  const pagesRes = await axios.get(`${GRAPH_API_BASE}/me/accounts`, {
    params: { access_token: accessToken, fields: 'id,name,access_token' },
  });

  const accounts = [];
  for (const page of pagesRes.data.data) {
    try {
      const igRes = await axios.get(`${GRAPH_API_BASE}/${page.id}`, {
        params: {
          access_token: page.access_token,
          fields: 'instagram_business_account{id,name,username,profile_picture_url,followers_count}',
        },
      });
      if (igRes.data.instagram_business_account) {
        accounts.push({
          pageId: page.id,
          pageName: page.name,
          pageAccessToken: page.access_token,
          instagram: igRes.data.instagram_business_account,
        });
      }
    } catch {
      // Página sem conta Instagram Business associada
    }
  }
  return accounts;
}

/**
 * Obtém posts recentes de uma conta Instagram
 */
export async function getRecentPosts(instagramAccountId, accessToken, limit = 20) {
  const res = await axios.get(`${GRAPH_API_BASE}/${instagramAccountId}/media`, {
    params: {
      access_token: accessToken,
      fields: 'id,caption,media_type,media_url,thumbnail_url,timestamp,like_count,comments_count,permalink',
      limit,
    },
  });
  return res.data.data || [];
}

/**
 * Obtém comentários de um post
 */
export async function getPostComments(mediaId, accessToken) {
  const res = await axios.get(`${GRAPH_API_BASE}/${mediaId}/comments`, {
    params: {
      access_token: accessToken,
      fields: 'id,text,username,timestamp,like_count,replies{id,text,username,timestamp}',
    },
  });
  return res.data.data || [];
}

/**
 * Publica uma resposta a um comentário
 */
export async function replyToComment(commentId, message, accessToken) {
  const res = await axios.post(
    `${GRAPH_API_BASE}/${commentId}/replies`,
    null,
    {
      params: { access_token: accessToken, message },
    },
  );
  return res.data;
}

/**
 * Obtém mensagens diretas (conversas) da conta
 */
export async function getConversations(instagramAccountId, accessToken) {
  const res = await axios.get(
    `${GRAPH_API_BASE}/${instagramAccountId}/conversations`,
    {
      params: {
        access_token: accessToken,
        platform: 'instagram',
        fields: 'id,participants,messages{id,message,from,created_time}',
      },
    },
  );
  return res.data.data || [];
}

/**
 * Envia uma mensagem direta
 */
export async function sendDirectMessage(recipientId, message, accessToken, instagramAccountId) {
  const res = await axios.post(`${GRAPH_API_BASE}/${instagramAccountId}/messages`, {
    recipient: { id: recipientId },
    message: { text: message },
    access_token: accessToken,
  });
  return res.data;
}

/**
 * Obtém métricas de insights de um post
 */
export async function getPostInsights(mediaId, accessToken) {
  const res = await axios.get(`${GRAPH_API_BASE}/${mediaId}/insights`, {
    params: {
      access_token: accessToken,
      metric: 'impressions,reach,saved,video_views',
    },
  });
  return res.data.data || [];
}
