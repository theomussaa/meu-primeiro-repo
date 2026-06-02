import { useState, useEffect } from 'react';
import { api } from '../lib/api.js';

const TONES = ['profissional e amigável', 'descontraído e divertido', 'formal e corporativo', 'empático e próximo', 'energético e entusiasta'];
const LANGUAGES = [{ value: 'pt', label: 'Português' }, { value: 'en', label: 'English' }, { value: 'es', label: 'Español' }];

export default function Settings() {
  const [accounts, setAccounts] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState('');
  const [settings, setSettings] = useState({ brand_tone: 'profissional e amigável', language: 'pt', custom_instructions: '' });
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    api.getAccounts().then((data) => {
      setAccounts(data);
      if (data.length > 0) setSelectedAccount(data[0].id);
    });
  }, []);

  useEffect(() => {
    if (!selectedAccount) return;
    api.getBrandSettings(selectedAccount).then(setSettings).catch(console.error);
  }, [selectedAccount]);

  async function save() {
    setSaving(true);
    setStatus('');
    try {
      await api.updateBrandSettings(selectedAccount, settings);
      setStatus('✅ Definições guardadas!');
    } catch (e) {
      setStatus('❌ Erro: ' + e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={s.page}>
      <h1 style={s.title}>Definições de Marca</h1>
      <p style={s.subtitle}>Personaliza o tom e comportamento do Claude AI para cada conta</p>

      {accounts.length > 0 && (
        <div style={s.card}>
          {/* Selecionar conta */}
          <div style={s.field}>
            <label style={s.label}>Conta Instagram</label>
            <select value={selectedAccount} onChange={(e) => setSelectedAccount(e.target.value)} style={s.select}>
              {accounts.map((a) => <option key={a.id} value={a.id}>@{a.username}</option>)}
            </select>
          </div>

          {/* Tom da marca */}
          <div style={s.field}>
            <label style={s.label}>Tom da Marca</label>
            <p style={s.hint}>Determina como o Claude sugere as respostas</p>
            <div style={s.toneGrid}>
              {TONES.map((tone) => (
                <button
                  key={tone}
                  onClick={() => setSettings({ ...settings, brand_tone: tone })}
                  style={{ ...s.toneBtn, ...(settings.brand_tone === tone ? s.toneBtnActive : {}) }}
                >
                  {tone}
                </button>
              ))}
              <input
                type="text"
                placeholder="Tom personalizado..."
                value={!TONES.includes(settings.brand_tone) ? settings.brand_tone : ''}
                onChange={(e) => setSettings({ ...settings, brand_tone: e.target.value })}
                style={s.customToneInput}
              />
            </div>
          </div>

          {/* Idioma */}
          <div style={s.field}>
            <label style={s.label}>Idioma das respostas</label>
            <div style={s.langGrid}>
              {LANGUAGES.map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => setSettings({ ...settings, language: value })}
                  style={{ ...s.langBtn, ...(settings.language === value ? s.langBtnActive : {}) }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Instruções personalizadas */}
          <div style={s.field}>
            <label style={s.label}>Instruções adicionais para o Claude</label>
            <p style={s.hint}>Ex: "Nunca mencionar produtos concorrentes", "Sempre incluir um emoji no final"</p>
            <textarea
              value={settings.custom_instructions || ''}
              onChange={(e) => setSettings({ ...settings, custom_instructions: e.target.value })}
              placeholder="Adiciona instruções específicas para a tua marca..."
              rows={4}
              style={s.textarea}
            />
          </div>

          {status && (
            <p style={{ ...s.status, color: status.startsWith('✅') ? '#22c55e' : '#ef4444', background: status.startsWith('✅') ? '#f0fdf4' : '#fef2f2' }}>
              {status}
            </p>
          )}

          <button onClick={save} disabled={saving || !selectedAccount} style={s.saveBtn}>
            {saving ? 'A guardar...' : '💾 Guardar definições'}
          </button>
        </div>
      )}

      {accounts.length === 0 && (
        <div style={s.empty}>Adiciona uma conta Instagram primeiro nas <strong>Contas</strong>.</div>
      )}

      {/* Preview do prompt */}
      <div style={s.previewCard}>
        <h3 style={s.previewTitle}>🤖 Como o Claude vai responder</h3>
        <div style={s.preview}>
          <p style={s.previewLabel}>Tom:</p>
          <p style={s.previewValue}>{settings.brand_tone}</p>
          <p style={s.previewLabel}>Idioma:</p>
          <p style={s.previewValue}>{LANGUAGES.find(l => l.value === settings.language)?.label || settings.language}</p>
          {settings.custom_instructions && <>
            <p style={s.previewLabel}>Instruções extras:</p>
            <p style={s.previewValue}>{settings.custom_instructions}</p>
          </>}
        </div>
      </div>
    </div>
  );
}

const s = {
  page: { padding: '32px', maxWidth: '720px' },
  title: { fontSize: '28px', fontWeight: 700, color: '#1e293b', marginBottom: '4px' },
  subtitle: { color: '#64748b', marginBottom: '28px' },
  card: { background: '#fff', borderRadius: '12px', padding: '28px', border: '1px solid #e2e8f0', marginBottom: '20px' },
  field: { marginBottom: '24px' },
  label: { display: 'block', fontWeight: 600, color: '#374151', marginBottom: '6px' },
  hint: { fontSize: '12px', color: '#94a3b8', marginBottom: '10px' },
  select: { padding: '10px 14px', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '14px', width: '100%' },
  toneGrid: { display: 'flex', flexWrap: 'wrap', gap: '8px' },
  toneBtn: { padding: '8px 16px', border: '1px solid #e2e8f0', borderRadius: '20px', background: '#f8fafc', cursor: 'pointer', fontSize: '13px', color: '#475569', transition: 'all .15s' },
  toneBtnActive: { border: '1px solid #667eea', background: '#ede9fe', color: '#667eea', fontWeight: 600 },
  customToneInput: { padding: '8px 14px', border: '1px dashed #e2e8f0', borderRadius: '20px', fontSize: '13px', outline: 'none', width: '180px' },
  langGrid: { display: 'flex', gap: '8px' },
  langBtn: { padding: '8px 20px', border: '1px solid #e2e8f0', borderRadius: '8px', background: '#f8fafc', cursor: 'pointer', fontSize: '14px', transition: 'all .15s' },
  langBtnActive: { border: '1px solid #667eea', background: '#ede9fe', color: '#667eea', fontWeight: 600 },
  textarea: { width: '100%', padding: '12px', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '14px', resize: 'vertical', outline: 'none', fontFamily: 'inherit' },
  status: { padding: '10px', borderRadius: '8px', fontSize: '14px', marginBottom: '16px' },
  saveBtn: { background: 'linear-gradient(135deg, #667eea, #764ba2)', color: '#fff', border: 'none', borderRadius: '8px', padding: '12px 24px', cursor: 'pointer', fontWeight: 600, fontSize: '15px' },
  empty: { background: '#fff7ed', padding: '16px', borderRadius: '8px', color: '#92400e' },
  previewCard: { background: '#f8fafc', borderRadius: '12px', padding: '20px', border: '1px solid #e2e8f0' },
  previewTitle: { fontSize: '14px', fontWeight: 600, color: '#374151', marginBottom: '12px' },
  preview: { display: 'grid', gridTemplateColumns: '120px 1fr', gap: '8px', fontSize: '13px' },
  previewLabel: { color: '#94a3b8', fontWeight: 600 },
  previewValue: { color: '#1e293b' },
};
