import { useState, useEffect } from 'react';
import { Language } from '../types';
import { AdminSocialStudioTab } from './AdminSocialStudioTab';

interface AdminControlModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
}

interface AdminOverviewData {
  apiFootball: {
    plan: string;
    dailyLimit: number;
    estimatedDailyUsed: number;
    configured: boolean;
    sqliteCacheActive: boolean;
  };
  brevo: {
    plan: string;
    dailyLimit: number;
    dailyUsed: number;
    configured: boolean;
    senderEmail: string;
    senderName: string;
  };
  telegram?: {
    configured: boolean;
    chatId: string;
    vipChatConfigured: boolean;
    discordConfigured: boolean;
  };
  monetization: {
    mode: string;
    stripeConfigured: boolean;
    plans: {
      id: string;
      name: string;
      priceEur: number;
      features: string[];
    }[];
  };
  users: { id: number; name: string; email: string; role: string; createdAt: string }[];
  subscribers: { id: number; email: string; createdAt: string }[];
  emailLogs: {
    id: number;
    recipient: string;
    templateType: string;
    subject: string;
    status: string;
    createdAt: string;
  }[];
  stripePayments?: {
    id: number;
    sessionId: string;
    customerEmail: string;
    planTier: string;
    amountEur: number;
    status: string;
    createdAt: string;
  }[];
}

interface TelegramSignalRecord {
  id: number;
  pickCode: string;
  fixtureId: string;
  fixture: string;
  competition: string;
  kickoffTime: string;
  market: string;
  selectionKey: string;
  selectionLabel: string;
  bookmakerOdds: number;
  fairOdds: number;
  evPercent: number;
  kellyPercent: number;
  signalKind: string;
  status: 'WON' | 'LOST' | 'PENDING';
  unitsPnl: number;
  finalScore: string;
  sentDate: string;
  createdAt: string;
}

interface TelegramLedgerData {
  autopilotEnabled: boolean;
  statsPublic: boolean;
  telegramConfigured: boolean;
  chatId: string;
  stats: {
    totalSignals: number;
    settledSignals: number;
    wonCount: number;
    lostCount: number;
    pendingCount: number;
    winRatePercent: number;
    netUnitsPnl: number;
    roiPercent: number;
    todaySentCount: number;
  };
  signals: TelegramSignalRecord[];
}

export function AdminControlModal({ isOpen, onClose }: AdminControlModalProps) {
  const [activeTab, setActiveTab] = useState<
    'telegram_autopilot' | 'social_studio' | 'monetization' | 'brevo' | 'api_ovh' | 'users'
  >('social_studio');
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [tgLedger, setTgLedger] = useState<TelegramLedgerData | null>(null);
  const [signalStatusFilter, setSignalStatusFilter] = useState<'ALL' | 'PENDING' | 'WON' | 'LOST'>('ALL');
  const [lastTriggeredPreview, setLastTriggeredPreview] = useState<string | null>(null);
  const [previewType, setPreviewType] = useState<'welcome' | 'password_reset' | 'ev_digest'>(
    'welcome'
  );
  const [previewHtml, setPreviewHtml] = useState<string>('');
  const [testDigestEmail, setTestDigestEmail] = useState<string>('golemboi9@gmail.com');
  const [statusToast, setStatusToast] = useState<string | null>(null);

  const loadOverview = () => {
    fetch('/api/admin/overview')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setOverview(data);
      })
      .catch(() => {});
    fetch('/api/telegram/signals-ledger')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.ok) {
          setTgLedger(data);
          window.dispatchEvent(new CustomEvent('oddspira-tg-stats-updated'));
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (!isOpen) return;
    loadOverview();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || activeTab !== 'brevo') return;
    fetch(`/api/admin/brevo/preview/${previewType}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.html) setPreviewHtml(data.html);
      })
      .catch(() => {});
  }, [isOpen, activeTab, previewType]);

  if (!isOpen) return null;

  const handleToggleMonetization = async (newMode: string) => {
    try {
      await fetch('/api/admin/monetization', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: newMode }),
      });
      setStatusToast(
        newMode === 'EARLY_ACCESS_FREE'
          ? '✓ Активиран режим: Early Access (Всичко безплатно за привличане на трафик)'
          : '✓ Активиран режим: Live Monetization Paywall (Free / Pro 19€ / VIP 49€)'
      );
      loadOverview();
      setTimeout(() => setStatusToast(null), 3500);
    } catch {
      // ignore
    }
  };

  const handleSendTestDigest = async () => {
    try {
      const res = await fetch('/api/admin/brevo/send-digest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testDigestEmail }),
      });
      const data = await res.json();
      setStatusToast(
        `✓ Brevo +EV Digest заявка: ${data.status} (Използвани днес: ${data.dailyUsed}/300)`
      );
      loadOverview();
      setTimeout(() => setStatusToast(null), 4000);
    } catch {
      // ignore
    }
  };

  const currentMode = overview?.monetization?.mode || 'EARLY_ACCESS_FREE';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#0b0f19] border border-[#43f08a]/50 rounded-2xl max-w-5xl w-full p-5 sm:p-6 space-y-5 shadow-[0_24px_80px_rgba(0,0,0,0.9)] max-h-[90vh] overflow-y-auto text-[#f7f8fb]"
      >
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1c283d] pb-3.5">
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#43f08a]">
              ODDSPIRA COMMAND CENTER • ADMIN, MONETIZATION, BREVO &amp; OVHCLOUD
            </span>
            <h2 className="text-lg sm:text-xl font-black text-white mt-0.5">
              Администраторски Панел &amp; Монетизация
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-[#141e30] hover:bg-[#1e2d47] text-xs font-mono text-[#94a3b8] hover:text-white cursor-pointer"
          >
            ✕ Затвори
          </button>
        </div>

        {statusToast && (
          <div className="px-4 py-2.5 rounded-xl bg-[#092618] border border-[#43f08a] text-xs font-mono text-[#43f08a]">
            {statusToast}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 bg-[#080c14] p-1.5 rounded-xl border border-[#1a2436]">
          {[
            {
              id: 'social_studio',
              label: '📸 Социално Студио (Auto-Post Графики & TikTok Видео)',
            },
            {
              id: 'telegram_autopilot',
              label: `✈️ Telegram Автопилот & Сигнали (${tgLedger?.stats?.wonCount ?? 0}W - ${tgLedger?.stats?.lostCount ?? 0}L)`,
            },
            {
              id: 'monetization',
              label: '💳 Монетизация, Планове & Банкови Плащания (Stripe)',
            },
            {
              id: 'brevo',
              label: '✉️ Brevo Email Engine (300/ден & HTML Шаблони)',
            },
            {
              id: 'api_ovh',
              label: '🚀 API-Football (19€) & Качване на OVHcloud VPS',
            },
            {
              id: 'users',
              label: `👥 Потребители (${overview?.users?.length || 0}) & Абонати (${overview?.subscribers?.length || 0})`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`px-3.5 py-2 rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#43f08a] text-[#04130a]'
                  : 'text-[#8f9cae] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'social_studio' && <AdminSocialStudioTab />}

        {/* ===================================================================
            TAB 1: MONETIZATION, FREE VS PAID TIERS & STRIPE BANKING GATEWAY
           =================================================================== */}
        {activeTab === 'monetization' && (
          <div className="space-y-4">
            <div className="bg-[#0e1422] border border-[#1d293d] rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[10px] font-mono uppercase text-[#43f08a] font-bold">
                  ТЕКУЩ РЕЖИМ НА САЙТА (ПРЕВКЛЮЧВАНЕ С 1 КЛИК)
                </span>
                <h3 className="text-base font-bold text-white">
                  {currentMode === 'EARLY_ACCESS_FREE'
                    ? '🟢 EARLY ACCESS (Всички функции са безплатни за бързо събиране на потребители)'
                    : '🔒 LIVE PAYWALL (Разделение на Безплатни и Платени Pro/VIP функции)'}
                </h3>
                <p className="text-xs text-[#8f9cae]">
                  Препоръка: Дръж сайта в <strong>Early Access</strong> през първите 1–2 месеца, докато натрупаш регистрации и имейли, след което превключи на <strong>Live Paywall</strong> със Stripe.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleMonetization('EARLY_ACCESS_FREE')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-mono font-bold border cursor-pointer ${
                    currentMode === 'EARLY_ACCESS_FREE'
                      ? 'bg-[#43f08a] text-[#04130a] border-[#43f08a]'
                      : 'bg-[#080c14] text-[#8f9cae] border-[#1f2c42]'
                  }`}
                >
                  Early Access (0€)
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleMonetization('LIVE_MONETIZATION_PAYWALL')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-mono font-bold border cursor-pointer ${
                    currentMode === 'LIVE_MONETIZATION_PAYWALL'
                      ? 'bg-[#43f08a] text-[#04130a] border-[#43f08a]'
                      : 'bg-[#080c14] text-[#8f9cae] border-[#1f2c42]'
                  }`}
                >
                  Live Paywall (Stripe)
                </button>
              </div>
            </div>

            {/* 3-Tier Pricing & Entitlement Architecture (What is Free vs Paid) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Tier 1: Free */}
              <div className="bg-[#0e1422] border border-[#1d293d] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-[#94a3b8] uppercase">
                    1. БЕЗПЛАТЕН ПЛАН (FREE)
                  </span>
                  <span className="text-lg font-mono font-black text-white">0 € / мес.</span>
                </div>
                <p className="text-[11px] text-[#8f9cae]">
                  Цел: Да привлича трафик от Google и да кара хората да се регистрират.
                </p>
                <ul className="space-y-1.5 text-xs text-[#cbd5e1] font-mono">
                  <li>✓ Мачове на живо (Live) и Класирания (Leagues)</li>
                  <li>✓ Базови коефициенти 1X2 и H2H статистика</li>
                  <li>✓ До 3 детайлни прегледа на мач на ден</li>
                  <li>✓ Базов калкулатор за марж в Инструменти</li>
                  <li className="text-[#64748b]">✕ Без 9-панелния /analysis терминал</li>
                  <li className="text-[#64748b]">✕ Без Падащи коефициенти и Корнери/Картони</li>
                </ul>
              </div>

              {/* Tier 2: Pro Quant */}
              <div className="bg-[#0e1422] border border-[#43f08a]/50 rounded-xl p-4 space-y-3 shadow-[0_0_25px_rgba(67,240,138,0.1)]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-[#43f08a] uppercase">
                    2. PRO QUANT TRADER
                  </span>
                  <span className="text-lg font-mono font-black text-[#43f08a]">19 € / мес.</span>
                </div>
                <p className="text-[11px] text-[#8f9cae]">
                  Основният източник на месечен абонаментен доход (при 100 абоната = 1 900 €/мес.).
                </p>
                <ul className="space-y-1.5 text-xs text-white font-mono">
                  <li>✓ Пълен достъп до терминала за Анализ (/analysis)</li>
                  <li>✓ Поасон + Диксън-Коулс + Модели за Корнери и Картони</li>
                  <li>✓ Матрица за сравнение на 5 букмейкъра (Best Price)</li>
                  <li>✓ Пълен тракер „Моите залози“ с Кели управление</li>
                  <li>✓ Ежедневен +EV Имейл Бюлетин през Brevo</li>
                </ul>
              </div>

              {/* Tier 3: Institutional VIP */}
              <div className="bg-[#0e1422] border border-amber-400/40 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-amber-300 uppercase">
                    3. INSTITUTIONAL VIP
                  </span>
                  <span className="text-lg font-mono font-black text-amber-300">49 € / мес.</span>
                </div>
                <p className="text-[11px] text-[#8f9cae]">
                  За сериозни играчи, които търсят автоматичен Telegram/Discord Бот, Steam Moves и T-60 състави.
                </p>
                <ul className="space-y-1.5 text-xs text-white font-mono">
                  <li>✓ Всичко от план Pro Quant Trader</li>
                  <li>✓ Автоматичен VIP Telegram &amp; Discord Бот (&gt;5% EV)</li>
                  <li>✓ Радар за Падащи Коефициенти &amp; Steam Moves в реално време</li>
                  <li>✓ Моментни известия 60 мин. преди мача (T-60 Lineups)</li>
                  <li>✓ Приоритетен VIP Сигнал на Деня</li>
                </ul>
              </div>
            </div>

            {/* Live Status & 1-Click Test Bar for Telegram Bot & Stripe Checkout */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs">
              <div className="bg-[#0e1422] border border-[#1d293d] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-cyan-300 uppercase">
                    ✈️ TELEGRAM BOT &amp; СОЦИАЛНИ МРЕЖИ
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      overview?.telegram?.configured
                        ? 'bg-[#092618] text-[#43f08a] border border-[#43f08a]/40'
                        : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                    }`}
                  >
                    {overview?.telegram?.configured
                      ? `🟢 СВЪРЗАН (${overview.telegram.chatId})`
                      : '🟡 ЧАКА TELEGRAM_BOT_TOKEN В .ENV'}
                  </span>
                </div>
                <p className="text-[11px] text-[#8f9cae] leading-relaxed">
                  За да активираш автоматичното публикуване в Telegram, създай бот чрез <code>@BotFather</code>, направи го администратор в твоя канал (напр. <code>@oddspira</code>) и добави <code>TELEGRAM_BOT_TOKEN</code> и <code>TELEGRAM_CHAT_ID</code> във файла <code>/var/www/oddspira/.env</code>.
                </p>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await fetch('/api/social/telegram-broadcast', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          text: '🔥 ODDSPIRA LIVE TEST SIGNAL 🔥\n✅ Връзката между oddspira.com и Telegram бота работи успешно!',
                        }),
                      });
                      const data = await res.json();
                      if (data?.ok) {
                        setStatusToast('✓ Тестовият сигнал беше публикуван успешно в Telegram канала!');
                      } else {
                        setStatusToast(
                          `⚠️ Telegram статус: ${
                            data?.message || data?.result?.description || 'Провери TELEGRAM_BOT_TOKEN и правата на бота в канала'
                          }`
                        );
                      }
                      setTimeout(() => setStatusToast(null), 5000);
                    } catch {
                      setStatusToast('⚠️ Грешка при тест на Telegram бота.');
                    }
                  }}
                  className="w-full py-2 rounded-lg bg-cyan-400/15 border border-cyan-400/50 hover:bg-cyan-400/25 text-cyan-200 font-bold cursor-pointer transition-colors"
                >
                  📲 Изпрати Тестов Пост към Telegram Канала →
                </button>
              </div>

              <div className="bg-[#0e1422] border border-[#1d293d] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#43f08a] uppercase">
                    💳 STRIPE ПЛАТЕЖЕН ТЕРМИНАЛ (19€ / 49€)
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      overview?.monetization?.stripeConfigured
                        ? 'bg-[#092618] text-[#43f08a] border border-[#43f08a]/40'
                        : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                    }`}
                  >
                    {overview?.monetization?.stripeConfigured
                      ? '🟢 LIVE STRIPE CHECKOUT АКТИВЕН'
                      : '🟡 SANDBOX РЕЖИМ (ЧАКА STRIPE_SECRET_KEY)'}
                  </span>
                </div>
                <p className="text-[11px] text-[#8f9cae] leading-relaxed">
                  Модулът за картови плащания (<code>/api/stripe/create-checkout-session</code> и <code>/api/stripe/webhook</code>) е вече вграден в сървъра! Когато сложиш своя <code>STRIPE_SECRET_KEY</code> в <code>.env</code>, бутоните автоматично отварят реалната платежна страница на Stripe.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch('/api/stripe/create-checkout-session', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ planId: 'pro', email: 'golemboi9@gmail.com' }),
                      });
                      const data = await res.json();
                      if (data?.liveStripe && data?.checkoutUrl) {
                        window.location.href = data.checkoutUrl;
                        return;
                      }
                      setStatusToast(`✓ Тест на Pro (19€): ${data?.message || 'OK'}`);
                      loadOverview();
                      setTimeout(() => setStatusToast(null), 5000);
                    }}
                    className="flex-1 py-2 rounded-lg bg-[#43f08a] hover:bg-[#56f498] text-[#04130a] font-bold cursor-pointer transition-colors"
                  >
                    💳 Тест Pro (19€)
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch('/api/stripe/create-checkout-session', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ planId: 'vip', email: 'golemboi9@gmail.com' }),
                      });
                      const data = await res.json();
                      if (data?.liveStripe && data?.checkoutUrl) {
                        window.location.href = data.checkoutUrl;
                        return;
                      }
                      setStatusToast(`✓ Тест на VIP (49€): ${data?.message || 'OK'}`);
                      loadOverview();
                      setTimeout(() => setStatusToast(null), 5000);
                    }}
                    className="flex-1 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#120b02] font-bold cursor-pointer transition-colors"
                  >
                    👑 Тест VIP (49€)
                  </button>
                </div>
              </div>
            </div>

            {/* How Banking / Stripe Works Explanation */}
            <div className="bg-[#080c14] border border-[#1a2436] rounded-xl p-4 space-y-2 text-xs text-[#cbd5e1]">
              <h4 className="font-mono font-bold text-[#43f08a] uppercase">
                🏦 Как се свързва с твоята банка за приемане на плащания с карти?
              </h4>
              <p>
                <strong>1. Stripe (Препоръчителен световен стандарт за SaaS сайтове):</strong> Регистрираш безплатен акаунт в <code>stripe.com</code> и въвеждаш своя банков <strong>IBAN</strong> (българска банка, Revolut Business или Wise). Потребителите плащат в сайта с <strong>Visa, Mastercard, Apple Pay или Google Pay</strong>, а Stripe автоматично превежда парите директно по твоята банкова сметка всяка седмица. В <code>.env</code> файла на OVHcloud само поставяш <code>STRIPE_SECRET_KEY</code>.
              </p>
              <p>
                <strong>2. Партньорски (Affiliate) комисионни от букмейкъри (Втори поток от приходи без такса за потребителя):</strong> Когато потребител кликне върху коефициент на <em>bet365 / Unibet / 1xBet</em> в твоята таблица за сравнение на коефициенти, можеш да сложиш свой партньорски линк (Affiliate ID) и да получаваш комисионна от букмейкъра.
              </p>
            </div>
          </div>
        )}

        {/* ===================================================================
            TAB 2: BREVO EMAIL ENGINE (300/DAY LIMIT & HTML TEMPLATES PREVIEW)
           =================================================================== */}
        {activeTab === 'brevo' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-xs">
              <div className="bg-[#0e1422] border border-[#1d293d] rounded-xl p-3.5">
                <span className="text-[10px] text-[#8f9cae] block">BREVO FREE TIER QUOTA</span>
                <strong className="text-base text-[#43f08a]">
                  {overview?.brevo?.dailyUsed || 0} / 300 имейла днес
                </strong>
                <div className="text-[10px] text-[#64748b] mt-1">
                  Автоматичен дневен ограничител (Rate-Limiter)
                </div>
              </div>
              <div className="bg-[#0e1422] border border-[#1d293d] rounded-xl p-3.5">
                <span className="text-[10px] text-[#8f9cae] block">SENDER IDENTITY</span>
                <strong className="text-white">
                  {overview?.brevo?.senderName || 'Oddspira Quant'}
                </strong>
                <div className="text-[10px] text-[#93c5fd] mt-1">
                  {overview?.brevo?.senderEmail || 'quant@oddspira.com'}
                </div>
              </div>
              <div className="bg-[#0e1422] border border-[#1d293d] rounded-xl p-3.5">
                <span className="text-[10px] text-[#8f9cae] block">BREVO API STATUS</span>
                <strong className="text-white">
                  {overview?.brevo?.configured
                    ? '🟢 LIVE BREVO SMTP API'
                    : '🟡 SQLITE QUEUE (Готов за BREVO_API_KEY)'}
                </strong>
                <div className="text-[10px] text-[#64748b] mt-1">
                  3 Dark-Terminal HTML шаблона (#0b0f19)
                </div>
              </div>
            </div>

            {/* Template Selector & Dispatch Test */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0e1422] border border-[#1d293d] rounded-xl p-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono text-[#8f9cae]">Преглед на HTML шаблон:</span>
                {[
                  { id: 'welcome', label: '1. Welcome & Activation' },
                  { id: 'password_reset', label: '2. Password Reset Token' },
                  { id: 'ev_digest', label: '3. Daily +EV Match Digest' },
                ].map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setPreviewType(tpl.id as typeof previewType)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold cursor-pointer ${
                      previewType === tpl.id
                        ? 'bg-[#43f08a] text-[#04130a]'
                        : 'bg-[#080c14] text-[#cbd5e1] border border-[#1f2c42]'
                    }`}
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="email"
                  value={testDigestEmail}
                  onChange={(e) => setTestDigestEmail(e.target.value)}
                  className="bg-[#080c14] border border-[#223049] rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
                  placeholder="Имейл за тест..."
                />
                <button
                  type="button"
                  onClick={handleSendTestDigest}
                  className="px-3.5 py-1.5 rounded-lg bg-[#43f08a] hover:bg-[#56f498] text-[#04130a] text-xs font-mono font-bold cursor-pointer"
                >
                  Изпрати +EV Digest →
                </button>
              </div>
            </div>

            {/* Live HTML Email Preview Box */}
            <div className="bg-[#080c14] border border-[#1a2436] rounded-xl p-3">
              <div className="text-[10px] font-mono text-[#8f9cae] mb-2">
                LIVE HTML EMAIL RENDER PREVIEW (DARK TERMINAL #0B0F19 + #10B981):
              </div>
              <div
                className="rounded-lg overflow-hidden border border-[#1e293b] max-h-[320px] overflow-y-auto"
                dangerouslySetInnerHTML={{ __html: previewHtml }}
              />
            </div>
          </div>
        )}

        {/* ===================================================================
            TAB 3: API-FOOTBALL ($19/MO) & OVHCLOUD DEPLOYMENT PLAYBOOK
           =================================================================== */}
        {activeTab === 'api_ovh' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-xs">
              <div className="bg-[#0e1422] border border-[#1d293d] rounded-xl p-3.5">
                <span className="text-[10px] text-[#8f9cae] block">
                  L1 MEMORY + L2 SQLITE CACHE
                </span>
                <strong className="text-base text-[#43f08a]">45s Live / 5m Stats / 6h Tables</strong>
                <div className="text-[10px] text-[#64748b] mt-1">
                  1,000 потребители = 1 заявка към API-Football
                </div>
              </div>
              <div className="bg-[#0e1422] border border-[#1d293d] rounded-xl p-3.5">
                <span className="text-[10px] text-[#8f9cae] block">
                  SQLITE WAL MODE &amp; HOT BACKUP
                </span>
                <strong className="text-white">PRAGMA journal_mode = WAL</strong>
                <div className="text-[10px] text-[#93c5fd] mt-1">
                  Автоматичен VACUUM INTO бекъп на всеки 6ч
                </div>
              </div>
              <div className="bg-[#0e1422] border border-[#1d293d] rounded-xl p-3.5">
                <span className="text-[10px] text-[#8f9cae] block">
                  IP RATE-LIMIT &amp; BOT SHIELD
                </span>
                <strong className="text-[#43f08a]">12 req/15m Auth · 90 req/m API</strong>
                <div className="text-[10px] text-[#64748b] mt-1">
                  Пази 300-те имейла на Brevo и API квотата
                </div>
              </div>
            </div>

            {/* 1-Click Live SQLite Hot Backup + Brevo SPF/DKIM/DMARC DNS Records */}
            <div className="bg-[#0e1422] border border-[#1d293d] rounded-xl p-4 space-y-3 font-mono text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-[#43f08a] font-bold uppercase">
                    🛡️ Production Hardening: SQLite Онлайн Бекъп &amp; DNS Записи (SPF / DKIM / DMARC)
                  </h4>
                  <p className="text-[11px] text-[#8f9cae]">
                    Атомарен бекъп без спиране на сървъра (<code>VACUUM INTO data/backups/</code>) + DNS конфигурация против Spam.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await fetch('/api/admin/system/backup', { method: 'POST' });
                      const data = await res.json();
                      if (data?.ok) {
                        setStatusToast(
                          `✓ Създаден онлайн SQLite бекъп: ${data.fileName} (${(
                            data.sizeBytes / 1024
                          ).toFixed(1)} KB · Общо пазени: ${data.totalBackups}/14)`
                        );
                        setTimeout(() => setStatusToast(null), 4500);
                      }
                    } catch {
                      // ignore
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#43f08a] hover:bg-[#56f498] text-[#04130a] text-xs font-mono font-bold cursor-pointer shrink-0"
                >
                  💾 Създай Hot Backup сега →
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
                <div className="p-2.5 rounded-lg bg-[#080c14] border border-[#1a2436]">
                  <div className="text-[10px] text-[#43f08a] font-bold">1. SPF RECORD (TXT)</div>
                  <div className="text-[10px] text-white mt-0.5 break-all">
                    Host: <code>@</code> → <code>v=spf1 include:spf.brevo.com mx ~all</code>
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#080c14] border border-[#1a2436]">
                  <div className="text-[10px] text-[#43f08a] font-bold">2. DKIM RECORD (TXT)</div>
                  <div className="text-[10px] text-white mt-0.5 break-all">
                    Host: <code>mail._domainkey</code> → копира се от Brevo Senders &amp; IP
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#080c14] border border-[#1a2436]">
                  <div className="text-[10px] text-[#43f08a] font-bold">
                    3. DMARC RECORD + LIST-UNSUBSCRIBE
                  </div>
                  <div className="text-[10px] text-white mt-0.5 break-all">
                    Host: <code>_dmarc</code> → <code>v=DMARC1; p=quarantine; pct=100</code>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[#080c14] border border-[#1a2436] rounded-xl p-4 space-y-3 font-mono text-xs text-[#cbd5e1]">
              <h4 className="text-[#43f08a] font-bold uppercase">
                Пълен График: Кога, Къде и Как качваме на OVHcloud VPS
              </h4>
              <div className="space-y-2 leading-relaxed">
                <div>
                  <strong className="text-white">СТЪПКА 1 (GitHub Desktop):</strong> Сваляш проекта от AI Studio на компютъра си, отваряш GitHub Desktop и го качваш в твое Private хранилище <code>oddspira</code>.
                </div>
                <div>
                  <strong className="text-white">СТЪПКА 2 (API-Football &amp; Brevo ключове):</strong> Влизаш в <code>dashboard.api-football.com</code> (взимаш плана от 19$/мес.) и в <code>brevo.com</code> (взимаш безплатния SMTP API ключ за 300 имейла/ден).
                </div>
                <div>
                  <strong className="text-white">СТЪПКА 3 (На твоя OVHcloud VPS терминал):</strong>
                  <pre className="mt-1.5 p-3 rounded-lg bg-[#05080f] border border-[#1e293b] text-[#43f08a] overflow-x-auto text-[11px]">
{`git clone https://github.com/ТВОЯТ_ПРОФИЛ/oddspira.git
cd oddspira
npm install
cp .env.example .env
nano .env   # Поставяш FOOTBALL_API_KEY и BREVO_API_KEY
npm run build
NODE_ENV=production pm2 start npm --name "oddspira" -- start`}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================
            TAB 4: REGISTERED USERS & NEWSLETTER SUBSCRIBERS IN SQLITE
           =================================================================== */}
        {activeTab === 'users' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs">
            <div className="bg-[#0e1422] border border-[#1d293d] rounded-xl p-4 space-y-2.5">
              <h4 className="text-[#43f08a] font-bold uppercase">
                Регистрирани Потребители ({overview?.users?.length || 0})
              </h4>
              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                {overview?.users && overview.users.length > 0 ? (
                  overview.users.map((u) => (
                    <div
                      key={u.id}
                      className="flex items-center justify-between bg-[#080c14] border border-[#1a2436] rounded-lg px-3 py-2"
                    >
                      <div>
                        <strong className="text-white">{u.name}</strong>
                        <div className="text-[10px] text-[#8f9cae]">{u.email}</div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-[#082416] text-[#43f08a] text-[10px] font-bold">
                        {u.role}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="text-[#64748b] py-4">
                    Все още няма регистрирани потребители. Тествай чрез бутона JOIN ODDSPIRA!
                  </div>
                )}
              </div>
            </div>

            <div className="bg-[#0e1422] border border-[#1d293d] rounded-xl p-4 space-y-2.5">
              <h4 className="text-[#43f08a] font-bold uppercase">
                Имейл Лог на Brevo ({overview?.emailLogs?.length || 0})
              </h4>
              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                {overview?.emailLogs && overview.emailLogs.length > 0 ? (
                  overview.emailLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between bg-[#080c14] border border-[#1a2436] rounded-lg px-3 py-2"
                    >
                      <div>
                        <strong className="text-white">{log.recipient}</strong>
                        <div className="text-[10px] text-[#8f9cae]">{log.templateType}</div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-[#111c2d] text-[#93c5fd] text-[10px]">
                        {log.status}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="text-[#64748b] py-4">
                    Няма изпратени имейли днес. Натисни „Изпрати +EV Digest“ в таб Brevo!
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================
            TAB 0: 24/7 AUTONOMOUS TELEGRAM AUTOPILOT & SIGNAL SCOREBOARD
           =================================================================== */}
        {activeTab === 'telegram_autopilot' && (
          <div className="space-y-4 font-mono text-xs">
            {/* Top 5 KPI Scoreboard: Общо Сигнали / Спечелени / Загубени / Успеваемост / Печалба */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="bg-[#0e1422] border border-[#1d293d] rounded-xl p-3.5">
                <div className="text-[10px] text-[#8f9cae] uppercase">ОБЩО СИГНАЛИ</div>
                <div className="text-2xl font-black text-white mt-1">
                  {tgLedger?.stats?.totalSignals ?? 0}
                </div>
                <div className="text-[10px] text-cyan-300 mt-0.5">
                  ⏳ Чакащи: {tgLedger?.stats?.pendingCount ?? 0}
                </div>
              </div>

              <div className="bg-[#092216] border border-[#43f08a]/40 rounded-xl p-3.5">
                <div className="text-[10px] text-[#43f08a] uppercase font-bold">
                  ✅ СПЕЧЕЛЕНИ (WON)
                </div>
                <div className="text-2xl font-black text-[#43f08a] mt-1">
                  {tgLedger?.stats?.wonCount ?? 0}
                </div>
                <div className="text-[10px] text-[#86efac] mt-0.5">Автоматично отчетени</div>
              </div>

              <div className="bg-[#241016] border border-rose-500/40 rounded-xl p-3.5">
                <div className="text-[10px] text-rose-300 uppercase font-bold">
                  ❌ ЗАГУБЕНИ (LOST)
                </div>
                <div className="text-2xl font-black text-rose-400 mt-1">
                  {tgLedger?.stats?.lostCount ?? 0}
                </div>
                <div className="text-[10px] text-rose-300/80 mt-0.5">По краен резултат (FT)</div>
              </div>

              <div className="bg-[#0e1422] border border-[#1d293d] rounded-xl p-3.5">
                <div className="text-[10px] text-[#8f9cae] uppercase">🎯 УСПЕВАЕМОСТ</div>
                <div className="text-2xl font-black text-cyan-300 mt-1">
                  {tgLedger?.stats?.winRatePercent ?? 0}%
                </div>
                <div className="text-[10px] text-[#8f9cae] mt-0.5">
                  От {tgLedger?.stats?.settledSignals ?? 0} приключили
                </div>
              </div>

              <div className="bg-[#0e1422] border border-[#43f08a]/30 rounded-xl p-3.5 col-span-2 sm:col-span-1">
                <div className="text-[10px] text-[#8f9cae] uppercase">💶 НЕТНА ПЕЧАЛБА</div>
                <div className="text-2xl font-black text-[#43f08a] mt-1">
                  {(tgLedger?.stats?.netUnitsPnl ?? 0) >= 0 ? '+' : ''}
                  {tgLedger?.stats?.netUnitsPnl ?? 0}u
                </div>
                <div className="text-[10px] text-[#43f08a] mt-0.5">
                  ROI: {(tgLedger?.stats?.roiPercent ?? 0) >= 0 ? '+' : ''}
                  {tgLedger?.stats?.roiPercent ?? 0}% (0.25x Kelly)
                </div>
              </div>
            </div>

            {/* 2 Master Control Switches: (1) Autopilot ON/OFF, (2) Stats Visibility: Admin-Only vs Public Website */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Switch 1: Autonomous Telegram Bot ON / OFF */}
              <div className="bg-[#0e1422] border border-[#1d293d] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] text-cyan-300 font-bold uppercase">
                      1. АВТОМАТИЧЕН TELEGRAM БОТ (AUTOPILOT 24/7)
                    </span>
                    <h4 className="text-sm font-bold text-white mt-0.5">
                      {tgLedger?.autopilotEnabled !== false
                        ? '🟢 АВТОПИЛОТЪТ Е ВКЛЮЧЕН (ON)'
                        : '⏸ АВТОПИЛОТЪТ Е НА ПАУЗА (OFF)'}
                    </h4>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch('/api/admin/telegram-autopilot/settings', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ autopilotEnabled: true }),
                        });
                        const data = await res.json();
                        if (data?.ok) {
                          setTgLedger(data);
                          setStatusToast('✓ Telegram Автопилотът е ВКЛЮЧЕН (24/7 автоматичен режим)');
                          setTimeout(() => setStatusToast(null), 3500);
                        }
                      }}
                      className={`px-3 py-1.5 rounded-lg font-bold border cursor-pointer ${
                        tgLedger?.autopilotEnabled !== false
                          ? 'bg-[#43f08a] text-[#04130a] border-[#43f08a]'
                          : 'bg-[#080c14] text-[#8f9cae] border-[#1f2c42]'
                      }`}
                    >
                      ON
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch('/api/admin/telegram-autopilot/settings', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ autopilotEnabled: false }),
                        });
                        const data = await res.json();
                        if (data?.ok) {
                          setTgLedger(data);
                          setStatusToast('⏸ Telegram Автопилотът е поставен на ПАУЗА');
                          setTimeout(() => setStatusToast(null), 3500);
                        }
                      }}
                      className={`px-3 py-1.5 rounded-lg font-bold border cursor-pointer ${
                        tgLedger?.autopilotEnabled === false
                          ? 'bg-rose-500 text-white border-rose-500'
                          : 'bg-[#080c14] text-[#8f9cae] border-[#1f2c42]'
                      }`}
                    >
                      OFF
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-[#8f9cae] leading-relaxed">
                  Когато е <strong>ON</strong>, ботът публикува на <strong>английски език (EN)</strong> по БГ време: <strong>09:00 ч. сутринта</strong> 24-часов Отчет за предишния ден (09:00–09:00) + Топ 3 +EV Сигнала за деня (мачове от 09:00 днес до 07:00 утре сутрин) • <strong>На всеки 2 часа</strong> (11:00, 13:00, 15:00... до 05:00) по 1 сигнал за още незапочнал мач (ако няма подходящ — пропуск!).
                </p>
              </div>

              {/* Switch 2: Where to display Total / Won / Lost Stats (Admin Only vs Public Website) */}
              <div className="bg-[#0e1422] border border-[#1d293d] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] text-[#43f08a] font-bold uppercase">
                      2. КОЙ ВИЖДА „ОБЩО СИГНАЛИ — СПЕЧЕЛЕНИ / ЗАГУБЕНИ“?
                    </span>
                    <h4 className="text-sm font-bold text-white mt-0.5">
                      {tgLedger?.statsPublic
                        ? '🌍 ПУБЛИЧНО НА САЙТА + ЗА МЕН В АДМИН'
                        : '🔒 САМО ЗА МЕН (СКРИТО ОТ ПОСЕТИТЕЛИТЕ НА САЙТА)'}
                    </h4>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch('/api/admin/telegram-autopilot/settings', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ statsPublic: false }),
                      });
                      const data = await res.json();
                      if (data?.ok) {
                        setTgLedger(data);
                        window.dispatchEvent(new CustomEvent('oddspira-tg-stats-updated'));
                        setStatusToast(
                          '🔒 Статистиката „Спечелени / Загубени“ вече е видима САМО ЗА ТЕБ в Админ Панела!'
                        );
                        setTimeout(() => setStatusToast(null), 4000);
                      }
                    }}
                    className={`flex-1 py-2 px-3 rounded-lg font-bold border cursor-pointer text-center ${
                      !tgLedger?.statsPublic
                        ? 'bg-[#43f08a] text-[#04130a] border-[#43f08a]'
                        : 'bg-[#080c14] text-[#8f9cae] border-[#1f2c42]'
                    }`}
                  >
                    🔒 Само за мен (Админ)
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch('/api/admin/telegram-autopilot/settings', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ statsPublic: true }),
                      });
                      const data = await res.json();
                      if (data?.ok) {
                        setTgLedger(data);
                        window.dispatchEvent(new CustomEvent('oddspira-tg-stats-updated'));
                        setStatusToast(
                          '🌍 Статистиката „Общо Сигнали: Спечелени / Загубени“ вече е ПУБЛИЧНА и на сайта!'
                        );
                        setTimeout(() => setStatusToast(null), 4000);
                      }
                    }}
                    className={`flex-1 py-2 px-3 rounded-lg font-bold border cursor-pointer text-center ${
                      tgLedger?.statsPublic
                        ? 'bg-[#43f08a] text-[#04130a] border-[#43f08a]'
                        : 'bg-[#080c14] text-[#8f9cae] border-[#1f2c42]'
                    }`}
                  >
                    🌍 Публикувай и на Сайта
                  </button>
                </div>
                <p className="text-[11px] text-[#8f9cae] leading-relaxed">
                  Можеш да я държиш <strong>Само за мен</strong> в началото и когато натрупаш отлична серия, с 1 клик да включиш <strong>Публикувай и на Сайта</strong> за привличане на доверие и трафик!
                </p>
              </div>
            </div>

            {/* 1-Click Manual Trigger Bar for the 3 Automated Telegram Templates */}
            <div className="bg-[#0e1422] border border-cyan-500/30 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] text-cyan-300 font-bold uppercase">
                    ⚡ ТЕСТ И МОМЕНТАЛНО ПУСКАНЕ В КАНАЛА ({tgLedger?.chatId || '@oddspira'} • ENGLISH)
                  </span>
                  <p className="text-[11px] text-[#8f9cae] mt-0.5">
                    Натисни който и да е от 3-те бутона, за да изпратиш автоматичния пост на английски веднага в Telegram канала:
                  </p>
                </div>
                <span className="text-[10px] px-2.5 py-1 rounded bg-[#080c14] border border-[#1d293d] text-[#94a3b8]">
                  Формула за залог: 0.25x Kelly = 0.25 × (EV% / (Коеф. - 1))
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={async () => {
                    const res = await fetch('/api/admin/telegram-autopilot/trigger', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ kind: 'MORNING_DIGEST' }),
                    });
                    const data = await res.json();
                    if (data?.ok) {
                      setTgLedger(data.ledger);
                      setLastTriggeredPreview(data.result?.messageText || null);
                      window.dispatchEvent(new CustomEvent('oddspira-tg-stats-updated'));
                      setStatusToast(
                        data.result?.delivery?.liveSent
                          ? '✓ Top 3 +EV Signals of the Day (EN) е изпратен на живо в Telegram канала!'
                          : `✓ Статус: ${data.result?.action || 'Готов'}`
                      );
                      setTimeout(() => setStatusToast(null), 4500);
                    }
                  }}
                  className="py-2.5 px-3 rounded-lg bg-[#092618] hover:bg-[#0d3521] border border-[#43f08a]/50 text-[#43f08a] font-bold cursor-pointer transition-colors text-left"
                >
                  <div>🌅 1. Пусни Топ 3 Сигнала за Деня (EN)</div>
                  <div className="text-[10px] text-[#8f9cae] font-normal mt-0.5">
                    Автоматично в 09:00 ч. БГ време (мачове 09:00 → 07:00)
                  </div>
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    const res = await fetch('/api/admin/telegram-autopilot/trigger', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ kind: 'HIGH_EDGE_SINGLE' }),
                    });
                    const data = await res.json();
                    if (data?.ok) {
                      setTgLedger(data.ledger);
                      setLastTriggeredPreview(data.result?.messageText || null);
                      window.dispatchEvent(new CustomEvent('oddspira-tg-stats-updated'));
                      setStatusToast(
                        data.result?.delivery?.liveSent
                          ? '✓ Единичният +EV Сигнал (EN) за незапочнал мач е изпратен в Telegram!'
                          : `✓ Статус: ${data.result?.action || 'Пропуск (няма нов незапочнал мач)'}`
                      );
                      setTimeout(() => setStatusToast(null), 4500);
                    }
                  }}
                  className="py-2.5 px-3 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/50 text-cyan-200 font-bold cursor-pointer transition-colors text-left"
                >
                  <div>🚨 2. Пусни #1 Единичен Сигнал (EN)</div>
                  <div className="text-[10px] text-[#8f9cae] font-normal mt-0.5">
                    На всеки 2 часа след 09:00 ч. (само незапочнал мач или Пропуск)
                  </div>
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    const res = await fetch('/api/admin/telegram-autopilot/trigger', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ kind: 'EVENING_RECAP' }),
                    });
                    const data = await res.json();
                    if (data?.ok) {
                      setTgLedger(data.ledger);
                      setLastTriggeredPreview(data.result?.messageText || null);
                      window.dispatchEvent(new CustomEvent('oddspira-tg-stats-updated'));
                      setStatusToast(
                        data.result?.delivery?.liveSent
                          ? '✓ 24-часовият Отчет (09:00–09:00 EN) е изпратен в Telegram канала!'
                          : `✓ 24-часовият Отчет е генериран (${data.result?.delivery?.description || 'Готов'})`
                      );
                      setTimeout(() => setStatusToast(null), 4500);
                    }
                  }}
                  className="py-2.5 px-3 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/50 text-amber-200 font-bold cursor-pointer transition-colors text-left"
                >
                  <div>📊 3. Пусни 24ч Отчет (09:00–09:00 EN)</div>
                  <div className="text-[10px] text-[#8f9cae] font-normal mt-0.5">
                    Автоматично всяка сутрин в 09:00 ч. БГ време
                  </div>
                </button>
              </div>

              {lastTriggeredPreview && (
                <div className="bg-[#070a11] border border-[#1d293d] rounded-lg p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] text-[#43f08a]">
                    <span>ПРЕГЛЕД НА ПОСЛЕДНОТО ИЗПРАТЕНО TELEGRAM СЪОБЩЕНИЕ:</span>
                    <button
                      type="button"
                      onClick={() => setLastTriggeredPreview(null)}
                      className="text-[#8f9cae] hover:text-white cursor-pointer"
                    >
                      ✕ Скрий
                    </button>
                  </div>
                  <pre className="text-[11px] text-[#e2e8f0] whitespace-pre-wrap leading-relaxed font-mono">
                    {lastTriggeredPreview.replace(/<\/?b>/g, '').replace(/&amp;/g, '&')}
                  </pre>
                </div>
              )}
            </div>

            {/* Signals History & Manual 1-Click Settlement Table */}
            <div className="bg-[#0e1422] border border-[#1d293d] rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-white uppercase">
                    📋 Дневник на Всички Реални Telegram Сигнали (Автоматично + Ръчно Отчитане)
                  </h4>
                  <p className="text-[11px] text-[#8f9cae]">
                    Тук виждаш всички прогнози, изпратени в Telegram. Сървърът проверява и вчерашните късни мачове по ID/дата в API-Football и сам ги урежда при краен резултат (FT).
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch('/api/telegram/signals-ledger');
                      const data = await res.json();
                      if (data?.ok) {
                        setTgLedger(data);
                        window.dispatchEvent(new CustomEvent('oddspira-tg-stats-updated'));
                        setStatusToast(
                          data.newlySettledCount > 0
                            ? `✓ Автоматично уредени ${data.newlySettledCount} чакащи мача от API-Football!`
                            : '✓ Проверено с API-Football: Всички завършили мачове са уредени!'
                        );
                        setTimeout(() => setStatusToast(null), 4000);
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#092618] hover:bg-[#0e3a25] border border-[#43f08a]/50 text-[#43f08a] text-[11px] font-bold cursor-pointer"
                  >
                    🔄 Провери и Уреди Чакащите (API-Football)
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch('/api/admin/telegram-autopilot/grade', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ status: 'RESET_ALL' }),
                      });
                      const data = await res.json();
                      if (data?.ok) {
                        setTgLedger(data.ledger);
                        window.dispatchEvent(new CustomEvent('oddspira-tg-stats-updated'));
                        setStatusToast('🧹 Броячът е нулиран на 0! Оттук нататък се записват само новите реални сигнали.');
                        setTimeout(() => setStatusToast(null), 4000);
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 text-[11px] font-bold cursor-pointer"
                  >
                    🧹 Нулирай на 0
                  </button>
                </div>
              </div>

              {/* Filter Tabs: Всички / Чакащи (Неуредени) / Спечелени / Загубени */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {[
                  {
                    id: 'ALL' as const,
                    label: `Всички (${tgLedger?.stats?.totalSignals ?? 0})`,
                  },
                  {
                    id: 'PENDING' as const,
                    label: `⏳ Чакащи / Неуредени (${tgLedger?.stats?.pendingCount ?? 0})`,
                  },
                  {
                    id: 'WON' as const,
                    label: `✅ Спечелени (${tgLedger?.stats?.wonCount ?? 0})`,
                  },
                  {
                    id: 'LOST' as const,
                    label: `❌ Загубени (${tgLedger?.stats?.lostCount ?? 0})`,
                  },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSignalStatusFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                      signalStatusFilter === f.id
                        ? 'bg-[#43f08a] text-[#04130a] border-[#43f08a]'
                        : 'bg-[#080c14] text-[#8f9cae] border-[#1f2c42] hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#1d293d] text-[10px] text-[#8f9cae] uppercase">
                      <th className="py-2 pr-2">Мач / Лига</th>
                      <th className="py-2 px-2">Прогноза &amp; Коеф.</th>
                      <th className="py-2 px-2">+EV / 0.25x Kelly</th>
                      <th className="py-2 px-2">Статус / Резултат</th>
                      <th className="py-2 pl-2 text-right">Управление (1-Клик)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#162032]">
                    {(tgLedger?.signals || [])
                      .filter((sig) =>
                        signalStatusFilter === 'ALL' ? true : sig.status === signalStatusFilter
                      )
                      .map((sig) => (
                      <tr key={sig.id} className="hover:bg-[#11192b]/60">
                        <td className="py-2.5 pr-2">
                          <div className="font-bold text-white">{sig.fixture}</div>
                          <div className="text-[10px] text-[#8f9cae]">
                            {sig.competition} • {sig.sentDate} ({sig.kickoffTime})
                          </div>
                        </td>
                        <td className="py-2.5 px-2">
                          <div className="text-cyan-300 font-bold">{sig.selectionLabel}</div>
                          <div className="text-[10px] text-[#8f9cae]">
                            Коеф. @{sig.bookmakerOdds.toFixed(2)} (Fair @{sig.fairOdds.toFixed(2)})
                          </div>
                        </td>
                        <td className="py-2.5 px-2">
                          <div className="text-[#43f08a] font-bold">+{sig.evPercent.toFixed(1)}% EV</div>
                          <div className="text-[10px] text-[#cbd5e1]">
                            Kelly: {sig.kellyPercent.toFixed(1)}% ({sig.kellyPercent.toFixed(1)}u)
                          </div>
                        </td>
                        <td className="py-2.5 px-2">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                              sig.status === 'WON'
                                ? 'bg-[#092618] text-[#43f08a] border border-[#43f08a]/40'
                                : sig.status === 'LOST'
                                ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                                : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                            }`}
                          >
                            {sig.status === 'WON'
                              ? `✅ СПЕЧЕЛЕН (+${sig.unitsPnl}u)`
                              : sig.status === 'LOST'
                              ? `❌ ЗАГУБЕН (${sig.unitsPnl}u)`
                              : '⏳ ЧАКАЩ'}
                            {sig.finalScore ? ` [${sig.finalScore}]` : ''}
                          </span>
                        </td>
                        <td className="py-2.5 pl-2 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              title="Маркирай като Спечелен"
                              onClick={async () => {
                                const res = await fetch('/api/admin/telegram-autopilot/grade', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ id: sig.id, status: 'WON' }),
                                });
                                const data = await res.json();
                                if (data?.ok) {
                                  setTgLedger(data.ledger);
                                  window.dispatchEvent(new CustomEvent('oddspira-tg-stats-updated'));
                                }
                              }}
                              className="px-2 py-1 rounded bg-[#092618] hover:bg-[#0e3a25] text-[#43f08a] border border-[#43f08a]/30 text-[10px] font-bold cursor-pointer"
                            >
                              ✅ W
                            </button>
                            <button
                              type="button"
                              title="Маркирай като Загубен"
                              onClick={async () => {
                                const res = await fetch('/api/admin/telegram-autopilot/grade', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ id: sig.id, status: 'LOST' }),
                                });
                                const data = await res.json();
                                if (data?.ok) {
                                  setTgLedger(data.ledger);
                                  window.dispatchEvent(new CustomEvent('oddspira-tg-stats-updated'));
                                }
                              }}
                              className="px-2 py-1 rounded bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 text-[10px] font-bold cursor-pointer"
                            >
                              ❌ L
                            </button>
                            <button
                              type="button"
                              title="Върни като Чакащ"
                              onClick={async () => {
                                const res = await fetch('/api/admin/telegram-autopilot/grade', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ id: sig.id, status: 'PENDING' }),
                                });
                                const data = await res.json();
                                if (data?.ok) {
                                  setTgLedger(data.ledger);
                                  window.dispatchEvent(new CustomEvent('oddspira-tg-stats-updated'));
                                }
                              }}
                              className="px-2 py-1 rounded bg-[#141e30] hover:bg-[#1e2d47] text-[#94a3b8] text-[10px] cursor-pointer"
                            >
                              ⏳
                            </button>
                            <button
                              type="button"
                              title="Изтрий сигнала"
                              onClick={async () => {
                                const res = await fetch('/api/admin/telegram-autopilot/grade', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ id: sig.id, status: 'DELETE' }),
                                });
                                const data = await res.json();
                                if (data?.ok) {
                                  setTgLedger(data.ledger);
                                  window.dispatchEvent(new CustomEvent('oddspira-tg-stats-updated'));
                                }
                              }}
                              className="px-2 py-1 rounded bg-[#141e30] hover:bg-rose-900/50 text-[#94a3b8] hover:text-rose-200 text-[10px] cursor-pointer"
                            >
                              🗑
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
