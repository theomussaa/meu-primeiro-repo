import Anthropic from '@anthropic-ai/sdk';
import { env } from '../config/env.js';

const anthropic = new Anthropic({ apiKey: env.anthropicApiKey });

/**
 * Gera sugestões de resposta para um comentário ou mensagem do Instagram
 * usando o Claude com adaptive thinking para melhor qualidade.
 */
export async function generateReplySuggestions({
  commentText,
  postCaption = '',
  authorUsername = '',
  brandTone = 'profissional e amigável',
  language = 'pt',
  numSuggestions = 3,
}) {
  const languageLabel = language === 'pt' ? 'português europeu' : language;

  const systemPrompt = `És um especialista em gestão de redes sociais e comunicação de marca.
O teu trabalho é gerar respostas autênticas, envolventes e no tom da marca para comentários e mensagens do Instagram.

Tom da marca: ${brandTone}
Idioma das respostas: ${languageLabel}

Regras:
- As respostas devem ser naturais, não robóticas
- Usa emojis com moderação quando apropriado
- Adapta o tom ao contexto do comentário
- Evita respostas genéricas
- Cada sugestão deve ser diferente em abordagem
- Mantém as respostas concisas (máximo 3 frases)`;

  const userMessage = `Gera ${numSuggestions} sugestões de resposta para este comentário do Instagram.

Legenda do post: ${postCaption || '(não disponível)'}
Utilizador: @${authorUsername}
Comentário: "${commentText}"

Responde APENAS com um JSON válido no seguinte formato:
{
  "suggestions": [
    {
      "text": "texto da resposta",
      "tone": "descontraído|profissional|empático|entusiasmado",
      "reasoning": "breve explicação da abordagem"
    }
  ]
}`;

  const response = await anthropic.messages.create({
    model: 'claude-opus-4-8',
    max_tokens: 1024,
    thinking: { type: 'adaptive' },
    system: systemPrompt,
    messages: [{ role: 'user', content: userMessage }],
  });

  const textBlock = response.content.find((b) => b.type === 'text');
  if (!textBlock) throw new Error('Claude não retornou texto');

  // Extrai JSON da resposta (Claude pode incluir texto antes/depois)
  const jsonMatch = textBlock.text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Formato de resposta inválido do Claude');

  const parsed = JSON.parse(jsonMatch[0]);
  return parsed.suggestions;
}

/**
 * Analisa o sentimento e categoriza um comentário
 */
export async function analyzeComment(commentText) {
  const response = await anthropic.messages.create({
    model: 'claude-opus-4-8',
    max_tokens: 256,
    messages: [
      {
        role: 'user',
        content: `Analisa este comentário do Instagram e responde APENAS com JSON válido:

Comentário: "${commentText}"

Formato:
{
  "sentiment": "positivo|negativo|neutro|misto",
  "category": "elogio|reclamação|pergunta|spam|outro",
  "priority": "alta|média|baixa",
  "requiresResponse": true/false
}`,
      },
    ],
  });

  const textBlock = response.content.find((b) => b.type === 'text');
  if (!textBlock) throw new Error('Claude não retornou texto');

  const jsonMatch = textBlock.text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Formato de resposta inválido do Claude');

  return JSON.parse(jsonMatch[0]);
}
