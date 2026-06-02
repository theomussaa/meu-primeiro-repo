import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { supabase } from '../config/supabase.js';
import {
  getAuthUrl,
  exchangeCodeForToken,
  getInstagramAccounts,
  getRecentPosts,
  getPostComments,
  replyToComment,
  getConversations,
  sendDirectMessage,
  getPostInsights,
} from '../services/instagram.js';
import { analyzeComment } from '../services/claude.js';
import { env } from '../config/env.js';
import crypto from 'crypto';

const router = Router();

// ──────────────────────────────────────────
// OAuth - Iniciar ligação ao Instagram
// ──────────────────────────────────────────
router.get('/auth', requireAuth, (req, res) => {
  // Estado para prevenir CSRF - associado ao utilizador
  const state = Buffer.from(
    JSON.stringify({ userId: req.user.id, nonce: crypto.randomBytes(16).toString('hex') })
  ).toString('base64');

  res.json({ authUrl: getAuthUrl(state) });
});

// ──────────────────────────────────────────
// OAuth Callback - Instagram redireciona aqui
// ──────────────────────────────────────────
router.get('/callback', async (req, res) => {
  try {
    const { code, state, error } = req.query;

    if (error) {
      return res.redirect(`${env.frontendUrl}/dashboard?error=instagram_denied`);
    }

    const stateData = JSON.parse(Buffer.from(state, 'base64').toString());
    const userId = stateData.userId;

    const { accessToken, expiresIn } = await exchangeCodeForToken(code);
    const accounts = await getInstagramAccounts(accessToken);

    // Guarda cada conta Instagram na base de dados
    for (const account of accounts) {
      await supabase.from('instagram_accounts').upsert(
        {
          user_id: userId,
          instagram_account_id: account.instagram.id,
          username: account.instagram.username,
          name: account.instagram.name,
          profile_picture_url: account.instagram.profile_picture_url,
          followers_count: account.instagram.followers_count,
          page_id: account.pageId,
          page_name: account.pageName,
          access_token: account.pageAccessToken,
          token_expires_at: new Date(Date.now() + expiresIn * 1000).toISOString(),
          is_active: true,
        },
        { onConflict: 'instagram_account_id' }
      );
    }

    res.redirect(`${env.frontendUrl}/dashboard?connected=true&accounts=${accounts.length}`);
  } catch (err) {
    console.error('Erro no callback Instagram:', err.message);
    res.redirect(`${env.frontendUrl}/dashboard?error=instagram_error`);
  }
});

// ──────────────────────────────────────────
// Listar contas Instagram do utilizador
// ──────────────────────────────────────────
router.get('/accounts', requireAuth, async (req, res) => {
  const { data, error } = await supabase
    .from('instagram_accounts')
    .select('id, instagram_account_id, username, name, profile_picture_url, followers_count, is_active, created_at')
    .eq('user_id', req.user.id)
    .eq('is_active', true);

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// ──────────────────────────────────────────
// Posts de uma conta
// ──────────────────────────────────────────
router.get('/accounts/:accountId/posts', requireAuth, async (req, res) => {
  const { accountId } = req.params;

  // Verifica que a conta pertence ao utilizador
  const { data: account, error: accErr } = await supabase
    .from('instagram_accounts')
    .select('*')
    .eq('id', accountId)
    .eq('user_id', req.user.id)
    .single();

  if (accErr || !account) return res.status(404).json({ error: 'Conta não encontrada' });

  try {
    const posts = await getRecentPosts(account.instagram_account_id, account.access_token);

    // Sincroniza posts na BD para histórico
    for (const post of posts) {
      await supabase.from('instagram_posts').upsert(
        {
          instagram_account_id: accountId,
          post_id: post.id,
          caption: post.caption,
          media_type: post.media_type,
          media_url: post.media_url,
          thumbnail_url: post.thumbnail_url,
          permalink: post.permalink,
          like_count: post.like_count,
          comments_count: post.comments_count,
          posted_at: post.timestamp,
        },
        { onConflict: 'post_id' }
      );
    }

    res.json(posts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ──────────────────────────────────────────
// Comentários de um post
// ──────────────────────────────────────────
router.get('/accounts/:accountId/posts/:postId/comments', requireAuth, async (req, res) => {
  const { accountId, postId } = req.params;

  const { data: account } = await supabase
    .from('instagram_accounts')
    .select('*')
    .eq('id', accountId)
    .eq('user_id', req.user.id)
    .single();

  if (!account) return res.status(404).json({ error: 'Conta não encontrada' });

  try {
    const comments = await getPostComments(postId, account.access_token);

    // Analisa sentimento de cada comentário e guarda na BD
    const analyzed = await Promise.all(
      comments.slice(0, 10).map(async (comment) => {
        const analysis = await analyzeComment(comment.text).catch(() => null);

        if (analysis) {
          await supabase.from('instagram_comments').upsert(
            {
              instagram_account_id: accountId,
              comment_id: comment.id,
              post_id: postId,
              author_username: comment.username,
              text: comment.text,
              sentiment: analysis.sentiment,
              category: analysis.category,
              priority: analysis.priority,
              requires_response: analysis.requiresResponse,
              commented_at: comment.timestamp,
            },
            { onConflict: 'comment_id' }
          );
        }

        return { ...comment, analysis };
      })
    );

    // Comentários restantes sem análise
    const rest = comments.slice(10).map((c) => ({ ...c, analysis: null }));
    res.json([...analyzed, ...rest]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ──────────────────────────────────────────
// Responder a um comentário
// ──────────────────────────────────────────
router.post('/accounts/:accountId/comments/:commentId/reply', requireAuth, async (req, res) => {
  const { accountId, commentId } = req.params;
  const { message } = req.body;

  if (!message?.trim()) return res.status(400).json({ error: 'Mensagem obrigatória' });

  const { data: account } = await supabase
    .from('instagram_accounts')
    .select('*')
    .eq('id', accountId)
    .eq('user_id', req.user.id)
    .single();

  if (!account) return res.status(404).json({ error: 'Conta não encontrada' });

  try {
    const result = await replyToComment(commentId, message, account.access_token);

    // Regista a resposta na BD
    await supabase.from('responses_sent').insert({
      user_id: req.user.id,
      instagram_account_id: accountId,
      comment_id: commentId,
      message,
      type: 'comment_reply',
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ──────────────────────────────────────────
// Conversas (DMs)
// ──────────────────────────────────────────
router.get('/accounts/:accountId/conversations', requireAuth, async (req, res) => {
  const { accountId } = req.params;

  const { data: account } = await supabase
    .from('instagram_accounts')
    .select('*')
    .eq('id', accountId)
    .eq('user_id', req.user.id)
    .single();

  if (!account) return res.status(404).json({ error: 'Conta não encontrada' });

  try {
    const conversations = await getConversations(account.instagram_account_id, account.access_token);
    res.json(conversations);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ──────────────────────────────────────────
// Enviar mensagem direta
// ──────────────────────────────────────────
router.post('/accounts/:accountId/conversations/:recipientId/send', requireAuth, async (req, res) => {
  const { accountId, recipientId } = req.params;
  const { message } = req.body;

  if (!message?.trim()) return res.status(400).json({ error: 'Mensagem obrigatória' });

  const { data: account } = await supabase
    .from('instagram_accounts')
    .select('*')
    .eq('id', accountId)
    .eq('user_id', req.user.id)
    .single();

  if (!account) return res.status(404).json({ error: 'Conta não encontrada' });

  try {
    const result = await sendDirectMessage(recipientId, message, account.access_token, account.instagram_account_id);

    await supabase.from('responses_sent').insert({
      user_id: req.user.id,
      instagram_account_id: accountId,
      recipient_id: recipientId,
      message,
      type: 'direct_message',
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ──────────────────────────────────────────
// Insights de um post
// ──────────────────────────────────────────
router.get('/accounts/:accountId/posts/:postId/insights', requireAuth, async (req, res) => {
  const { accountId, postId } = req.params;

  const { data: account } = await supabase
    .from('instagram_accounts')
    .select('*')
    .eq('id', accountId)
    .eq('user_id', req.user.id)
    .single();

  if (!account) return res.status(404).json({ error: 'Conta não encontrada' });

  try {
    const insights = await getPostInsights(postId, account.access_token);
    res.json(insights);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ──────────────────────────────────────────
// Desligar conta Instagram
// ──────────────────────────────────────────
router.delete('/accounts/:accountId', requireAuth, async (req, res) => {
  const { accountId } = req.params;

  const { error } = await supabase
    .from('instagram_accounts')
    .update({ is_active: false })
    .eq('id', accountId)
    .eq('user_id', req.user.id);

  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

export default router;
