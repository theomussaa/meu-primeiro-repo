import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { generateReplySuggestions, analyzeComment } from '../services/claude.js';
import { supabase } from '../config/supabase.js';

const router = Router();

// ──────────────────────────────────────────
// Gerar sugestões de resposta com Claude
// ──────────────────────────────────────────
router.post('/suggest-reply', requireAuth, async (req, res) => {
  const {
    commentText,
    postCaption,
    authorUsername,
    accountId,
    numSuggestions = 3,
  } = req.body;

  if (!commentText?.trim()) {
    return res.status(400).json({ error: 'Texto do comentário obrigatório' });
  }

  // Obtém configurações da marca (tom, idioma) se tiver conta selecionada
  let brandTone = 'profissional e amigável';
  let language = 'pt';

  if (accountId) {
    const { data: settings } = await supabase
      .from('brand_settings')
      .select('brand_tone, language')
      .eq('instagram_account_id', accountId)
      .eq('user_id', req.user.id)
      .single();

    if (settings) {
      brandTone = settings.brand_tone || brandTone;
      language = settings.language || language;
    }
  }

  try {
    const suggestions = await generateReplySuggestions({
      commentText,
      postCaption,
      authorUsername,
      brandTone,
      language,
      numSuggestions: Math.min(numSuggestions, 5),
    });

    // Regista o uso de IA para análise
    await supabase.from('ai_usage_log').insert({
      user_id: req.user.id,
      action: 'suggest_reply',
      input_length: commentText.length,
      output_count: suggestions.length,
    });

    res.json({ suggestions });
  } catch (err) {
    console.error('Erro Claude:', err.message);
    res.status(500).json({ error: 'Erro ao gerar sugestões: ' + err.message });
  }
});

// ──────────────────────────────────────────
// Analisar sentimento de comentário
// ──────────────────────────────────────────
router.post('/analyze-comment', requireAuth, async (req, res) => {
  const { commentText } = req.body;

  if (!commentText?.trim()) {
    return res.status(400).json({ error: 'Texto do comentário obrigatório' });
  }

  try {
    const analysis = await analyzeComment(commentText);
    res.json(analysis);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ──────────────────────────────────────────
// Configurações da marca (tom, idioma)
// ──────────────────────────────────────────
router.get('/brand-settings/:accountId', requireAuth, async (req, res) => {
  const { data, error } = await supabase
    .from('brand_settings')
    .select('*')
    .eq('instagram_account_id', req.params.accountId)
    .eq('user_id', req.user.id)
    .single();

  if (error && error.code !== 'PGRST116') return res.status(500).json({ error: error.message });

  res.json(data || {
    brand_tone: 'profissional e amigável',
    language: 'pt',
    custom_instructions: '',
  });
});

router.put('/brand-settings/:accountId', requireAuth, async (req, res) => {
  const { brand_tone, language, custom_instructions } = req.body;

  const { data, error } = await supabase
    .from('brand_settings')
    .upsert(
      {
        user_id: req.user.id,
        instagram_account_id: req.params.accountId,
        brand_tone,
        language,
        custom_instructions,
      },
      { onConflict: 'user_id,instagram_account_id' }
    )
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// ──────────────────────────────────────────
// Histórico de sugestões usadas
// ──────────────────────────────────────────
router.get('/usage', requireAuth, async (req, res) => {
  const { data, error } = await supabase
    .from('ai_usage_log')
    .select('*')
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

export default router;
