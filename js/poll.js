/* ==========================================================================
   Nesteys Build — Голосование за следующий чертёж на Supabase (js/poll.js) v1.0
   Подключается на blueprints.html (или chertoga.html) ПОСЛЕ js/auth.js.
   Контейнер на странице: <div id="nbBlueprintPoll"></div>
   Для нового голосования достаточно сменить pollId и options ниже.
   ========================================================================== */

(function () {
  "use strict";

  const POLL_CONFIG = {
    pollId: "next-bp-2027-01",
    eyebrow: "// ГОЛОСОВАНИЕ СООБЩЕСТВА · 1 ГОЛОС НА АККАУНТ",
    title: "КАКОЙ ЧЕРТЁЖ ДЕЛАЕМ СЛЕДУЮЩИМ?",
    subtitle: "Выбирай, какую постройку разобрать по шагам в 2D/3D CAD после 1-464. Свой голос можно изменить в любой момент.",
    options: [
      {
        id: "series-ii-49",
        tag: "Жилой дом · 9 этажей",
        title: "Панельная 9-этажка (серия II-49)",
        desc: "Классическая брежневка с лифтовой шахтой, балконами и типовым подъездом 1:1."
      },
      {
        id: "series-1-515",
        tag: "Жилой дом · 5 этажей",
        title: "Хрущёвка (серия 1-515 / кирпич)",
        desc: "Тёплый кирпичный фасад, скатная крыша и планировка под старые кварталы Чертоги."
      },
      {
        id: "shop-pyaterochka",
        tag: "Инфраструктура · Район",
        title: "Районный супермаркет + парковка",
        desc: "Типовой магазин у дома с витринами, зоной разгрузки, вывеской и разметкой."
      },
      {
        id: "tram-stop-pack",
        tag: "Улицы · Детали 1:1",
        title: "Трамвайная остановка и уличный пак",
        desc: "Павильон, пути, фонари, лавочки, мусорки и мелочи для оживления дворов и проспектов."
      }
    ]
  };

  const state = {
    counts: {},
    total: 0,
    myVote: null,
    loading: true,
    voting: false,
    error: ""
  };

  const auth = () => window.NesteysAuth || null;
  let rootEl = null;

  function escapeHtml(str) {
    return String(str || "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
  }

  function pluralVotes(n) {
    const abs = Math.abs(Number(n) || 0) % 100;
    const mod = abs % 10;
    if (abs > 10 && abs < 20) return "голосов";
    if (mod === 1) return "голос";
    if (mod >= 2 && mod <= 4) return "голоса";
    return "голосов";
  }

  function injectStyles() {
    if (document.getElementById("nbPollStyles")) return;
    const st = document.createElement("style");
    st.id = "nbPollStyles";
    st.textContent = `
      .nb-poll-card {
        position: relative;
        padding: 26px;
        border-radius: var(--radius-lg, 16px);
        border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.12));
        background: var(--bg-panel, #14161c);
        display: flex;
        flex-direction: column;
        gap: 18px;
      }
      .nb-poll-head {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 14px;
      }
      .nb-poll-title {
        margin: 6px 0 0;
        font-family: var(--font-display, "Montserrat", system-ui, sans-serif);
        font-weight: 900;
        font-size: clamp(20px, 2.4vw, 28px);
        line-height: 1.15;
        text-transform: uppercase;
        color: var(--text-main, #ffffff);
      }
      .nb-poll-sub {
        margin: 8px 0 0;
        font-size: 13.5px;
        color: var(--text-muted, #8a92a3);
        max-width: 640px;
        line-height: 1.55;
      }
      .nb-poll-total {
        padding: 6px 12px;
        border-radius: 99px;
        border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.14));
        background: var(--bg-surface, #1a1d26);
        font-family: var(--font-mono, monospace);
        font-size: 11px;
        font-weight: 700;
        color: var(--text-main, #ffffff);
        white-space: nowrap;
      }
      .nb-poll-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      .nb-poll-opt {
        position: relative;
        overflow: hidden;
        padding: 16px 18px;
        border-radius: var(--radius-md, 12px);
        border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.12));
        background: var(--bg-surface, #1a1d26);
        color: var(--text-main, #ffffff);
        text-align: left;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        gap: 8px;
        transition: border-color 0.16s ease, transform 0.16s ease, background 0.16s ease;
      }
      .nb-poll-opt:hover:not(:disabled) {
        border-color: rgba(229, 25, 43, 0.55);
        transform: translateY(-2px);
      }
      .nb-poll-opt:disabled {
        opacity: 0.72;
        cursor: wait;
      }
      .nb-poll-opt.is-selected {
        border-color: var(--accent-red, #e5192b);
        box-shadow: 0 0 0 1px rgba(229, 25, 43, 0.35), 0 10px 26px rgba(229, 25, 43, 0.16);
      }
      .nb-poll-opt__fill {
        position: absolute;
        inset: 0 auto 0 0;
        background: linear-gradient(90deg, rgba(229, 25, 43, 0.18) 0%, rgba(229, 25, 43, 0.06) 100%);
        pointer-events: none;
        transition: width 0.35s ease;
      }
      .nb-poll-opt:not(.is-selected) .nb-poll-opt__fill {
        background: linear-gradient(90deg, rgba(255, 255, 255, 0.06) 0%, rgba(255, 255, 255, 0.02) 100%);
      }
      .nb-poll-opt__content {
        position: relative;
        z-index: 1;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .nb-poll-opt__top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .nb-poll-opt__tag {
        font-family: var(--font-mono, monospace);
        font-size: 10.5px;
        text-transform: uppercase;
        color: var(--text-muted, #8a92a3);
      }
      .nb-poll-opt__badge {
        padding: 2px 8px;
        border-radius: 99px;
        background: var(--accent-red, #e5192b);
        color: #ffffff;
        font-family: var(--font-mono, monospace);
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
      }
      .nb-poll-opt__title {
        margin: 0;
        font-family: var(--font-display, "Montserrat", system-ui, sans-serif);
        font-size: 15px;
        font-weight: 800;
        line-height: 1.25;
      }
      .nb-poll-opt__desc {
        margin: 0;
        font-size: 12.5px;
        color: var(--text-muted, #8a92a3);
        line-height: 1.45;
      }
      .nb-poll-opt__bar-row {
        margin-top: 6px;
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .nb-poll-opt__track {
        flex: 1;
        height: 6px;
        border-radius: 99px;
        background: rgba(255, 255, 255, 0.08);
        overflow: hidden;
      }
      .nb-poll-opt__bar {
        display: block;
        height: 100%;
        border-radius: 99px;
        background: rgba(255, 255, 255, 0.36);
        transition: width 0.35s ease;
      }
      .nb-poll-opt.is-selected .nb-poll-opt__bar {
        background: var(--accent-red, #e5192b);
      }
      .nb-poll-opt__stat {
        font-family: var(--font-mono, monospace);
        font-size: 11.5px;
        font-weight: 700;
        color: var(--text-main, #ffffff);
        white-space: nowrap;
      }
      .nb-poll-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
        padding-top: 4px;
        font-size: 12.5px;
        color: var(--text-muted, #8a92a3);
      }
      .nb-poll-status {
        margin: 0;
      }
      .nb-poll-status.is-error {
        color: #fca5a5;
      }
      @media (max-width: 760px) {
        .nb-poll-card { padding: 18px; }
        .nb-poll-grid { grid-template-columns: 1fr; }
      }
    `;
    document.head.appendChild(st);
  }

  async function fetchPollData() {
    const ae = auth();
    const sb = ae?.getClient?.();
    if (!sb) {
      state.loading = false;
      state.error = "Модуль авторизации Supabase не подключён.";
      render();
      return;
    }

    state.loading = true;
    state.error = "";
    render();

    try {
      const { data: rows, error: rpcErr } = await sb.rpc("get_poll_results", {
        p_poll_id: POLL_CONFIG.pollId
      });

      if (rpcErr) {
        state.loading = false;
        state.error = "Голосование готовится к запуску (выполни SQL-скрипт таблицы blueprint_votes в Supabase).";
        render();
        return;
      }

      const counts = {};
      let total = 0;
      (rows || []).forEach((r) => {
        const c = Number(r.votes) || 0;
        counts[r.option_id] = c;
        total += c;
      });
      state.counts = counts;
      state.total = total;

      const user = ae.getUser?.();
      if (user) {
        const { data: mine } = await sb
          .from("blueprint_votes")
          .select("option_id")
          .eq("poll_id", POLL_CONFIG.pollId)
          .eq("user_id", user.id)
          .maybeSingle();
        state.myVote = mine?.option_id || null;
      } else {
        state.myVote = null;
      }
    } catch (_) {
      state.error = "Не удалось загрузить результаты голосования. Проверь подключение к интернету.";
    } finally {
      state.loading = false;
      render();
    }
  }

  async function submitVote(optionId) {
    const ae = auth();
    const sb = ae?.getClient?.();
    if (!sb || state.voting) return;

    const user = ae.getUser?.();
    if (!user) {
      ae.openAuthModal?.("signin");
      return;
    }

    if (state.myVote === optionId) return;

    state.voting = true;
    state.error = "";
    render();

    try {
      const { error } = await sb
        .from("blueprint_votes")
        .upsert(
          {
            poll_id: POLL_CONFIG.pollId,
            user_id: user.id,
            option_id: optionId,
            updated_at: new Date().toISOString()
          },
          { onConflict: "poll_id,user_id" }
        );

      if (error) {
        state.error = "Не удалось сохранить голос: " + error.message;
      } else {
        state.myVote = optionId;
        await fetchPollData();
        return;
      }
    } catch (_) {
      state.error = "Ошибка сети при отправке голоса.";
    } finally {
      state.voting = false;
      render();
    }
  }

  function render() {
    if (!rootEl) return;
    const user = auth()?.getUser?.();
    const total = state.total;

    const optsHtml = POLL_CONFIG.options.map((opt) => {
      const count = state.counts[opt.id] || 0;
      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
      const isMine = state.myVote === opt.id;

      return `
        <button type="button" class="nb-poll-opt ${isMine ? "is-selected" : ""}" data-poll-opt="${escapeHtml(opt.id)}" ${state.voting ? "disabled" : ""} aria-pressed="${String(isMine)}">
          <span class="nb-poll-opt__fill" style="width:${pct}%;"></span>
          <div class="nb-poll-opt__content">
            <div class="nb-poll-opt__top">
              <span class="nb-poll-opt__tag">${escapeHtml(opt.tag)}</span>
              ${isMine ? `<span class="nb-poll-opt__badge">✓ Твой голос</span>` : ""}
            </div>
            <h3 class="nb-poll-opt__title">${escapeHtml(opt.title)}</h3>
            <p class="nb-poll-opt__desc">${escapeHtml(opt.desc)}</p>
            <div class="nb-poll-opt__bar-row">
              <span class="nb-poll-opt__track"><span class="nb-poll-opt__bar" style="width:${pct}%;"></span></span>
              <span class="nb-poll-opt__stat">${pct}% · ${count}</span>
            </div>
          </div>
        </button>
      `;
    }).join("");

    let footText = "";
    if (state.error) {
      footText = `<p class="nb-poll-status is-error">${escapeHtml(state.error)}</p>`;
    } else if (state.loading) {
      footText = `<p class="nb-poll-status">Загружаем текущие результаты…</p>`;
    } else if (user && state.myVote) {
      footText = `<p class="nb-poll-status">Голос учтён! Можешь нажать на другой вариант, чтобы изменить выбор.</p>`;
    } else if (user) {
      footText = `<p class="nb-poll-status">Нажми на нужную карточку, чтобы отдать голос (1 голос на аккаунт).</p>`;
    } else {
      footText = `<p class="nb-poll-status">Чтобы проголосовать, войди в аккаунт Nesteys Build (Яндекс ID, Google, GitHub или почта).</p>`;
    }

    rootEl.innerHTML = `
      <div class="nb-poll-card">
        <div class="nb-poll-head">
          <div>
            <span class="mono-label">${escapeHtml(POLL_CONFIG.eyebrow)}</span>
            <h2 class="nb-poll-title">${escapeHtml(POLL_CONFIG.title)}</h2>
            <p class="nb-poll-sub">${escapeHtml(POLL_CONFIG.subtitle)}</p>
          </div>
          <span class="nb-poll-total">Всего: ${total} ${pluralVotes(total)}</span>
        </div>

        <div class="nb-poll-grid">${optsHtml}</div>

        <div class="nb-poll-foot">
          ${footText}
          ${!user ? `<button type="button" class="btn btn--small btn--primary" id="nbPollLoginBtn">Войти и проголосовать</button>` : ""}
        </div>
      </div>
    `;

    rootEl.querySelectorAll("[data-poll-opt]").forEach((btn) => {
      btn.addEventListener("click", () => submitVote(btn.dataset.pollOpt));
    });
    rootEl.querySelector("#nbPollLoginBtn")?.addEventListener("click", () => {
      auth()?.openAuthModal?.("signin");
    });
  }

  function init() {
    rootEl = document.getElementById("nbBlueprintPoll");
    if (!rootEl) return;
    injectStyles();
    render();

    const ae = auth();
    if (ae?.subscribe) {
      ae.subscribe((snap) => {
        if (snap.initialized) fetchPollData();
      });
      if (ae.isInitialized?.()) fetchPollData();
    } else {
      fetchPollData();
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
