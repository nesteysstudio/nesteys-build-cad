/* ==========================================================================
   Nesteys Build — Облачная синхронизация CAD с Supabase (js/cad-cloud.js) v1.0
   Подключается в cad.html ПОСЛЕ js/auth.js и ДО js/cad.js.
   Автоматически синхронизирует прогресс шагов, чек-листы и дизайн материалов
   между localStorage (для гостей) и таблицей cad_progress (для аккаунта).
   ========================================================================== */

(function () {
  "use strict";

  const PROG_PREFIX = "nesteys-progress:";
  const DESIGN_PREFIX = "nesteys-design:";

  let isApplyingFromCloud = false;
  let syncTimer = null;
  let indexCache = null;
  let lastPulledKey = "";

  const origSetItem = Storage.prototype.setItem;
  const origRemoveItem = Storage.prototype.removeItem;

  function safeJsonParse(raw, fallback) {
    try {
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === "object" ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  async function loadIndexBlueprints() {
    if (Array.isArray(indexCache)) return indexCache;
    try {
      const res = await fetch(`data/index.json?_=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) return [];
      const data = await res.json();
      indexCache = Array.isArray(data?.blueprints) ? data.blueprints : [];
      return indexCache;
    } catch (_) {
      return [];
    }
  }

  async function resolveActiveProjectId() {
    const reqId = new URLSearchParams(window.location.search).get("id");
    if (reqId) return reqId;
    const list = await loadIndexBlueprints();
    return list[0]?.id || "";
  }

  function readLocalState(projectId) {
    const rawProg = window.localStorage.getItem(PROG_PREFIX + projectId);
    const rawDesign = window.localStorage.getItem(DESIGN_PREFIX + projectId);
    const p = safeJsonParse(rawProg, {});
    const progress = {
      completedSteps: p.completedSteps && typeof p.completedSteps === "object" ? p.completedSteps : {},
      checklist: p.checklist && typeof p.checklist === "object" ? p.checklist : {}
    };
    const design = safeJsonParse(rawDesign, {});
    return { progress, design };
  }

  function computeMetaFromDom(projectId, progress) {
    const titleEl = document.getElementById("projectTitle");
    const domTitle = titleEl?.textContent?.trim() || "";
    const bpEntry = Array.isArray(indexCache) ? indexCache.find((b) => b.id === projectId) : null;
    const title = (domTitle && domTitle !== "Нет проекта") ? domTitle : (bpEntry?.title || projectId);

    const sumText = document.getElementById("progressSummary")?.textContent || "";
    const m = /(\d+)\s*\/\s*(\d+)/.exec(sumText);
    const doneSteps = m ? Number(m[1]) : Object.keys(progress.completedSteps || {}).length;
    const totalSteps = m ? Number(m[2]) : Number(bpEntry?.stepsCount || 0);
    const doneChecks = Object.keys(progress.checklist || {}).length;

    const percent = totalSteps > 0 ? Math.min(100, Math.round((doneSteps / totalSteps) * 100)) : 0;
    const status = (totalSteps > 0 && doneSteps >= totalSteps)
      ? "done"
      : (doneSteps > 0 || doneChecks > 0 ? "building" : "planned");

    return { title, status, percent, doneSteps, doneChecks };
  }

  function scheduleCloudPush(projectId) {
    const auth = window.NesteysAuth;
    if (!auth?.getUser?.() || !projectId) return;

    clearTimeout(syncTimer);
    syncTimer = setTimeout(async () => {
      if (!window.NesteysAuth?.getUser?.()) return;
      const { progress, design } = readLocalState(projectId);
      const meta = computeMetaFromDom(projectId, progress);
      const hasDesign = Object.keys(design).length > 0;

      if (meta.doneSteps === 0 && meta.doneChecks === 0 && !hasDesign && window.NesteysAuth.deleteCadProgress) {
        await window.NesteysAuth.deleteCadProgress(projectId).catch(() => {});
        return;
      }

      if (window.NesteysAuth.saveCadProgress) {
        await window.NesteysAuth.saveCadProgress(projectId, progress, design, {
          title: meta.title,
          status: meta.status,
          percent: meta.percent
        }).catch(() => {});
      }
    }, 650);
  }

  // Перехватываем записи cad.js в localStorage, не меняя сам файл js/cad.js
  Storage.prototype.setItem = function (key, value) {
    origSetItem.apply(this, arguments);
    if (this === window.localStorage && !isApplyingFromCloud && typeof key === "string") {
      if (key.startsWith(PROG_PREFIX)) scheduleCloudPush(key.slice(PROG_PREFIX.length));
      else if (key.startsWith(DESIGN_PREFIX)) scheduleCloudPush(key.slice(DESIGN_PREFIX.length));
    }
  };

  Storage.prototype.removeItem = function (key) {
    origRemoveItem.apply(this, arguments);
    if (this === window.localStorage && !isApplyingFromCloud && typeof key === "string") {
      if (key.startsWith(PROG_PREFIX)) scheduleCloudPush(key.slice(PROG_PREFIX.length));
      else if (key.startsWith(DESIGN_PREFIX)) scheduleCloudPush(key.slice(DESIGN_PREFIX.length));
    }
  };

  async function syncFromCloudOnAuth(user) {
    const auth = window.NesteysAuth;
    if (!user || !auth?.loadCadProgress) return;

    const projectId = await resolveActiveProjectId();
    if (!projectId) return;

    const pullKey = `${user.id}:${projectId}`;
    if (lastPulledKey === pullKey) return;
    lastPulledKey = pullKey;

    const { data, error } = await auth.loadCadProgress(projectId);
    if (error) return;

    const local = readLocalState(projectId);

    if (data) {
      const cp = data.progress && typeof data.progress === "object" ? data.progress : {};
      const cloudProgress = {
        completedSteps: cp.completedSteps && typeof cp.completedSteps === "object" ? cp.completedSteps : {},
        checklist: cp.checklist && typeof cp.checklist === "object" ? cp.checklist : {}
      };
      const cloudDesign = data.design && typeof data.design === "object" ? data.design : {};

      const progChanged = JSON.stringify(cloudProgress) !== JSON.stringify(local.progress);
      const designChanged = JSON.stringify(cloudDesign) !== JSON.stringify(local.design);

      if (progChanged || designChanged) {
        isApplyingFromCloud = true;
        try {
          origSetItem.call(window.localStorage, PROG_PREFIX + projectId, JSON.stringify(cloudProgress));
          if (Object.keys(cloudDesign).length > 0) {
            origSetItem.call(window.localStorage, DESIGN_PREFIX + projectId, JSON.stringify(cloudDesign));
          } else {
            origRemoveItem.call(window.localStorage, DESIGN_PREFIX + projectId);
          }
        } catch (_) {}
        isApplyingFromCloud = false;

        const reloadMark = `nb_cad_pulled:${pullKey}`;
        try {
          if (!window.sessionStorage.getItem(reloadMark)) {
            window.sessionStorage.setItem(reloadMark, "1");
            window.location.reload();
          }
        } catch (_) {}
      }
      return;
    }

    // Если в облаке ещё пусто, но локально уже есть прогресс или дизайн — выгружаем их в аккаунт
    const hasLocal =
      Object.keys(local.progress.completedSteps).length > 0 ||
      Object.keys(local.progress.checklist).length > 0 ||
      Object.keys(local.design).length > 0;

    if (hasLocal) {
      scheduleCloudPush(projectId);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    const auth = window.NesteysAuth;
    if (!auth?.subscribe) return;
    auth.subscribe(({ user, initialized }) => {
      if (!initialized) return;
      if (user) syncFromCloudOnAuth(user);
      else lastPulledKey = "";
    });
    if (auth.isInitialized?.() && auth.getUser?.()) {
      syncFromCloudOnAuth(auth.getUser());
    }
  });
})();
