import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { supabase } from '../config/supabase.js';

const router = Router();

// ──────────────────────────────────────────
// Estatísticas gerais do dashboard
// ──────────────────────────────────────────
router.get('/stats', requireAuth, async (req, res) => {
  const userId = req.user.id;

  const [accountsRes, commentsRes, responsesRes, aiUsageRes] = await Promise.all([
    supabase
      .from('instagram_accounts')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('is_active', true),

    supabase
      .from('instagram_comments')
      .select('id, sentiment, requires_response', { count: 'exact' })
      .in(
        'instagram_account_id',
        (await supabase
          .from('instagram_accounts')
          .select('id')
          .eq('user_id', userId)
          .eq('is_active', true)).data?.map((a) => a.id) || []
      ),

    supabase
      .from('responses_sent')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId),

    supabase
      .from('ai_usage_log')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId),
  ]);

  const comments = commentsRes.data || [];
  const sentiments = {
    positivo: comments.filter((c) => c.sentiment === 'positivo').length,
    negativo: comments.filter((c) => c.sentiment === 'negativo').length,
    neutro: comments.filter((c) => c.sentiment === 'neutro').length,
    misto: comments.filter((c) => c.sentiment === 'misto').length,
  };

  res.json({
    accounts: accountsRes.count || 0,
    totalComments: commentsRes.count || 0,
    pendingReplies: comments.filter((c) => c.requires_response).length,
    totalResponsesSent: responsesRes.count || 0,
    aiSuggestionsGenerated: aiUsageRes.count || 0,
    sentiments,
  });
});

// ──────────────────────────────────────────
// Comentários que requerem resposta (inbox)
// ──────────────────────────────────────────
router.get('/inbox', requireAuth, async (req, res) => {
  const { data: accounts } = await supabase
    .from('instagram_accounts')
    .select('id')
    .eq('user_id', req.user.id)
    .eq('is_active', true);

  if (!accounts?.length) return res.json([]);

  const accountIds = accounts.map((a) => a.id);

  const { data, error } = await supabase
    .from('instagram_comments')
    .select(`
      *,
      instagram_accounts(username, profile_picture_url)
    `)
    .in('instagram_account_id', accountIds)
    .eq('requires_response', true)
    .order('priority', { ascending: false })
    .order('commented_at', { ascending: false })
    .limit(50);

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

export default router;
