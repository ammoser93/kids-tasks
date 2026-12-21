(function () {
  'use strict';

  /**
   * Kids Tasks — Main Controller
   * Hash router (#checklist, #admin, #guide), 1-tap kid profile switcher,
   * picture-first checklist, fireworks trigger, live Aa settings, and PWA updates.
   */

  var state = {
    profiles: [],
    routines: [],
    tasks: [],
    progress: [],
    settings: {
      activeProfileId: 'kid_emerson',
      activeRoutineId: 'routine_bedtime',
      soundEnabled: true,
      parentLock: false,
    },
    ready: {
      profiles: false,
      routines: false,
      tasks: false,
      progress: false,
      settings: false,
    },
  };

  var currentRoute = 'checklist';
  var isModalOpen = false;
  var scrollSaveTimer = null;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ---------- Toast / Undo Snackbar ---------- */
  function showToast(message, options) {
    options = options || {};
    var region = document.getElementById('toast-region');
    if (!region) return;
    var el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = '<span>' + esc(message) + '</span>' +
      (options.undoLabel ? '<button type="button" class="toast-undo">' + esc(options.undoLabel) + '</button>' : '');
    region.appendChild(el);

    var dismissed = false;
    function dismiss() {
      if (dismissed) return;
      dismissed = true;
      el.remove();
    }

    if (options.undoLabel && options.onUndo) {
      el.querySelector('.toast-undo').addEventListener('click', function () {
        options.onUndo();
        dismiss();
      });
    }

    setTimeout(dismiss, options.undoLabel ? 5500 : 2800);
  }

  /* ---------- Modal Helper ---------- */
  function openModal(title, bodyHtml, onReady) {
    var backdrop = document.getElementById('modal-backdrop');
    var titleEl = document.getElementById('modal-title');
    var bodyEl = document.getElementById('modal-body');
    if (!backdrop || !titleEl || !bodyEl) return;

    titleEl.textContent = title;
    bodyEl.innerHTML = bodyHtml;
    backdrop.hidden = false;
    isModalOpen = true;

    bodyEl.querySelectorAll('[data-close-modal]').forEach(function (btn) {
      btn.addEventListener('click', closeModal);
    });

    if (onReady) onReady(bodyEl);
    var firstInput = bodyEl.querySelector('input:not([type="hidden"]), select, button');
    if (firstInput) setTimeout(function () { firstInput.focus(); }, 40);
  }

  function closeModal() {
    var backdrop = document.getElementById('modal-backdrop');
    if (!backdrop) return;
    backdrop.hidden = true;
    isModalOpen = false;
  }

  function openConfirm(opts) {
    var html =
      '<p style="margin:0;color:var(--ink-secondary);">' + esc(opts.message || '') + '</p>' +
      '<div class="modal-actions">' +
        '<button type="button" class="btn" data-close-modal="1">Cancel</button>' +
        '<button type="button" class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + '" id="btn-confirm-ok">' + esc(opts.confirmLabel || 'Confirm') + '</button>' +
      '</div>';
    openModal(opts.title || 'Confirm', html, function (bodyEl) {
      bodyEl.querySelector('#btn-confirm-ok').addEventListener('click', function () {
        closeModal();
        if (opts.onConfirm) opts.onConfirm();
      });
    });
  }

  /* ---------- Live Aa Display Settings ---------- */
  function applyDisplayPrefs(theme, size, spacing) {
    var html = document.documentElement;
    if (theme) {
      html.setAttribute('data-theme', theme);
      try { localStorage.setItem('kt_theme', theme); } catch (e) {}
      var meta = document.getElementById('meta-theme-color');
      if (meta) {
        meta.setAttribute('content', theme === 'night' ? '#191816' : theme === 'sepia' ? '#EFE5D1' : '#F6F2E9');
      }
    }
    if (size) {
      html.setAttribute('data-size', size);
      try { localStorage.setItem('kt_size', size); } catch (e) {}
    }
    if (spacing) {
      html.setAttribute('data-spacing', spacing);
      try { localStorage.setItem('kt_spacing', spacing); } catch (e) {}
    }
    syncAaButtons();
  }

  function syncAaButtons() {
    var html = document.documentElement;
    var theme = html.getAttribute('data-theme') || 'paper';
    var size = html.getAttribute('data-size') || 'standard';
    var spacing = html.getAttribute('data-spacing') || 'standard';

    document.querySelectorAll('[data-set-theme]').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-set-theme') === theme);
    });
    document.querySelectorAll('[data-set-size]').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-set-size') === size);
    });
    document.querySelectorAll('[data-set-spacing]').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-set-spacing') === spacing);
    });
  }

  function initAaControls() {
    var btn = document.getElementById('btn-aa');
    var pop = document.getElementById('aa-popover');
    if (!btn || !pop) return;

    function toggle(force) {
      var open = typeof force === 'boolean' ? force : pop.hidden;
      pop.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      toggle();
    });

    pop.querySelectorAll('[data-set-theme]').forEach(function (b) {
      b.addEventListener('click', function () { applyDisplayPrefs(b.getAttribute('data-set-theme'), null, null); });
    });
    pop.querySelectorAll('[data-set-size]').forEach(function (b) {
      b.addEventListener('click', function () { applyDisplayPrefs(null, b.getAttribute('data-set-size'), null); });
    });
    pop.querySelectorAll('[data-set-spacing]').forEach(function (b) {
      b.addEventListener('click', function () { applyDisplayPrefs(null, null, b.getAttribute('data-set-spacing')); });
    });

    document.addEventListener('pointerdown', function (e) {
      if (!pop.hidden && !pop.contains(e.target) && e.target !== btn) {
        toggle(false);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (!pop.hidden) toggle(false);
        if (isModalOpen) closeModal();
      }
    });

    syncAaButtons();
  }

  /* ---------- Sound Toggle ---------- */
  function syncSoundButton() {
    var on = state.settings.soundEnabled !== false;
    var onIcon = document.getElementById('icon-sound-on');
    var offIcon = document.getElementById('icon-sound-off');
    var btn = document.getElementById('btn-sound-toggle');
    if (onIcon) onIcon.hidden = !on;
    if (offIcon) offIcon.hidden = on;
    if (btn) btn.setAttribute('aria-label', on ? 'Mute celebration sounds' : 'Turn on celebration sounds');
  }

  function initSoundButton() {
    var btn = document.getElementById('btn-sound-toggle');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var next = state.settings.soundEnabled === false;
      window.AppDB.saveSettings({ soundEnabled: next }).then(function () {
        showToast(next ? 'Sounds on' : 'Sounds muted');
      });
    });
  }

  /* ---------- Helpers for Active Profile / Routine / Progress ---------- */
  function sortedProfiles() {
    return state.profiles.slice().sort(function (a, b) { return (a.sortOrder || 0) - (b.sortOrder || 0); });
  }

  function sortedRoutines() {
    return state.routines.slice().sort(function (a, b) { return (a.sortOrder || 0) - (b.sortOrder || 0); });
  }

  function getActiveProfile() {
    var list = sortedProfiles();
    return list.find(function (p) { return p.id === state.settings.activeProfileId; }) || list[0] || null;
  }

  function getActiveRoutine() {
    var list = sortedRoutines();
    return list.find(function (r) { return r.id === state.settings.activeRoutineId; }) || list[0] || null;
  }

  function getTaskSortOrder(task, profileId) {
    if (
      profileId &&
      task.sortOrderByProfile &&
      typeof task.sortOrderByProfile[profileId] === 'number'
    ) {
      return task.sortOrderByProfile[profileId];
    }
    return typeof task.sortOrder === 'number' ? task.sortOrder : 0;
  }

  function getTasksFor(profileId, routineId) {
    return state.tasks
      .filter(function (t) {
        if (t.routineId !== routineId) return false;
        if (t.enabled === false) return false;
        if (Array.isArray(t.profileIds) && t.profileIds.length > 0) {
          return t.profileIds.indexOf(profileId) >= 0;
        }
        return true;
      })
      .sort(function (a, b) {
        var diff = getTaskSortOrder(a, profileId) - getTaskSortOrder(b, profileId);
        if (diff !== 0) return diff;
        return (a.sortOrder || 0) - (b.sortOrder || 0);
      });
  }

  function getCompletedIds(profileId, routineId) {
    var key = profileId + '__' + routineId;
    var doc = state.progress.find(function (pr) { return pr.id === key; });
    return (doc && Array.isArray(doc.completedTaskIds)) ? doc.completedTaskIds : [];
  }

  /* ---------- Render Checklist View ---------- */
  function renderChecklist(root) {
    var profiles = sortedProfiles();
    var routines = sortedRoutines();
    var activeKid = getActiveProfile();
    var activeRoutine = getActiveRoutine();

    if (!activeKid || !activeRoutine) {
      root.innerHTML = '<div class="empty-card"><h2>Ready to set up</h2><p>Open <a href="#admin">Admin</a> to add a child and routine.</p></div>';
      return;
    }

    var tasks = getTasksFor(activeKid.id, activeRoutine.id);
    var completedIds = getCompletedIds(activeKid.id, activeRoutine.id);
    var completedCount = tasks.filter(function (t) { return completedIds.indexOf(t.id) >= 0; }).length;
    var totalCount = tasks.length;
    var isAllDone = totalCount > 0 && completedCount === totalCount;
    var pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    var html = [];

    // 1-Tap Profile Switcher Bar (Emerson / Eden)
    html.push('<div class="profile-bar">');
    html.push('<div class="profile-switcher" role="tablist" aria-label="Switch child">');
    profiles.forEach(function (kid) {
      var kidTasks = getTasksFor(kid.id, activeRoutine.id);
      var kidDoneIds = getCompletedIds(kid.id, activeRoutine.id);
      var kidDoneCount = kidTasks.filter(function (t) { return kidDoneIds.indexOf(t.id) >= 0; }).length;
      var kidAllDone = kidTasks.length > 0 && kidDoneCount === kidTasks.length;
      var isActive = kid.id === activeKid.id;
      var initial = (kid.name || '?').trim().charAt(0).toUpperCase();

      html.push(
        '<button type="button" role="tab" aria-selected="' + (isActive ? 'true' : 'false') + '" ' +
          'class="profile-pill' + (isActive ? ' is-active' : '') + (kidAllDone ? ' is-done' : '') + '" ' +
          'data-switch-kid="' + esc(kid.id) + '">' +
          '<span class="profile-avatar" style="background:' + esc(kid.color || '#3B5368') + ';">' + esc(initial) + '</span>' +
          '<span>' + esc(kid.name) + '</span>' +
          '<span class="profile-count">' + (kidAllDone ? '★ Done' : kidDoneCount + '/' + kidTasks.length) + '</span>' +
        '</button>'
      );
    });
    html.push('</div>');
    html.push('</div>');

    // Routine Strip (shown when 2+ routines exist)
    if (routines.length > 1) {
      html.push('<div class="routine-strip" role="tablist" aria-label="Choose routine">');
      routines.forEach(function (r) {
        var isAct = r.id === activeRoutine.id;
        html.push(
          '<button type="button" role="tab" aria-selected="' + (isAct ? 'true' : 'false') + '" ' +
            'class="routine-pill' + (isAct ? ' is-active' : '') + '" data-switch-routine="' + esc(r.id) + '">' +
            esc(r.name) +
          '</button>'
        );
      });
      html.push('</div>');
    }

    // Checklist Header + Progress Bar + Manual Reset Button
    html.push(
      '<section class="checklist-header" aria-label="Routine progress">' +
        '<div class="checklist-header-info">' +
          '<div class="checklist-title-row">' +
            '<h1 class="checklist-title">' + esc(activeKid.name) + '\'s ' + esc(activeRoutine.name) + '</h1>' +
            '<span class="checklist-fraction">' + completedCount + ' of ' + totalCount + ' done</span>' +
          '</div>' +
          '<div class="progress-track" role="progressbar" aria-valuenow="' + completedCount + '" aria-valuemin="0" aria-valuemax="' + totalCount + '">' +
            '<div class="progress-fill' + (isAllDone ? ' is-complete' : '') + '" style="width:' + pct + '%;"></div>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="btn" id="btn-manual-reset"' + (completedCount === 0 ? ' disabled' : '') + '>Reset</button>' +
      '</section>'
    );

    // All-Done Celebration Card
    if (isAllDone) {
      html.push(
        '<section class="celebration-card" aria-live="polite">' +
          '<div class="celebration-main">' +
            '<span class="celebration-star" aria-hidden="true">' +
              '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">' +
                '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"></path>' +
              '</svg>' +
            '</span>' +
            '<div>' +
              '<h2 class="celebration-title">Way to go, ' + esc(activeKid.name) + '!</h2>' +
              '<p class="celebration-sub">All ' + esc(activeRoutine.name) + ' steps are finished.</p>' +
            '</div>' +
          '</div>' +
          '<div class="celebration-actions">' +
            '<button type="button" class="btn btn-primary" id="btn-replay-fireworks">Fireworks!</button>' +
            '<button type="button" class="btn" id="btn-celebration-reset">Start Over</button>' +
          '</div>' +
        '</section>'
      );
    }

    // Picture-First Task Cards Grid
    if (tasks.length === 0) {
      html.push(
        '<div class="empty-card">' +
          '<h2>No active steps</h2>' +
          '<p>All steps are hidden or empty. Open <a href="#admin">Admin</a> to show or add steps.</p>' +
        '</div>'
      );
    } else {
      html.push('<div class="task-grid" role="list">');
      tasks.forEach(function (task) {
        var done = completedIds.indexOf(task.id) >= 0;
        var imgSrc = task.imageDataUrl || task.image || '';

        html.push(
          '<button type="button" role="listitem" class="task-card' + (done ? ' is-done' : '') + '" ' +
            'aria-pressed="' + (done ? 'true' : 'false') + '" data-task-id="' + esc(task.id) + '">' +
            '<div class="task-art-wrap">' +
              (imgSrc
                ? '<img class="task-art" src="' + esc(imgSrc) + '" alt="' + esc(task.title) + '" loading="eager">'
                : '<svg class="task-fallback-icon" viewBox="0 0 24 24" width="64" height="64" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"></path></svg>') +
              '<span class="task-check-badge" aria-hidden="true">' +
                '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' +
                  '<polyline points="20 6 9 17 4 12"></polyline>' +
                '</svg>' +
              '</span>' +
              '<span class="task-done-overlay" aria-hidden="true">' +
                '<span class="task-done-circle">' +
                  '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' +
                    '<polyline points="20 6 9 17 4 12"></polyline>' +
                  '</svg>' +
                '</span>' +
              '</span>' +
            '</div>' +
            '<div class="task-caption">' +
              '<span class="task-name">' + esc(task.title) + '</span>' +
              (task.hint ? '<span class="task-hint">' + esc(task.hint) + '</span>' : '') +
            '</div>' +
          '</button>'
        );
      });
      html.push('</div>');
    }

    root.innerHTML = html.join('');

    // Bind Kid Switcher
    root.querySelectorAll('[data-switch-kid]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var kidId = btn.getAttribute('data-switch-kid');
        if (kidId === activeKid.id) return;
        window.KidsFireworks.stop();
        window.AppDB.saveSettings({ activeProfileId: kidId });
      });
    });

    // Bind Routine Switcher
    root.querySelectorAll('[data-switch-routine]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var rId = btn.getAttribute('data-switch-routine');
        if (rId === activeRoutine.id) return;
        window.KidsFireworks.stop();
        window.AppDB.saveSettings({ activeRoutineId: rId });
      });
    });

    // Bind Task Toggles + Fireworks trigger when final step completes
    root.querySelectorAll('[data-task-id]').forEach(function (card) {
      card.addEventListener('click', function () {
        var taskId = card.getAttribute('data-task-id');
        var wasAllDone = isAllDone;
        window.AppDB.toggleTaskComplete(activeKid.id, activeRoutine.id, taskId).then(function (res) {
          var nextIds = (res.doc && res.doc.completedTaskIds) || [];
          var nowDoneCount = tasks.filter(function (t) { return nextIds.indexOf(t.id) >= 0; }).length;
          var nowAllDone = tasks.length > 0 && nowDoneCount === tasks.length;

          if (nowAllDone && !wasAllDone) {
            window.KidsFireworks.launch({ sound: state.settings.soundEnabled !== false });
            window.AppDB.markCelebrated(activeKid.id, activeRoutine.id);
          } else if (res.completed && state.settings.soundEnabled !== false) {
            window.KidsFireworks.playCheckPop();
          }
        });
      });
    });

    // Bind Manual Reset
    function promptReset() {
      openConfirm({
        title: 'Reset ' + activeKid.name + '\'s ' + activeRoutine.name + '?',
        message: 'This clears ' + activeKid.name + '\'s checkmarks so you can start fresh.',
        confirmLabel: 'Reset',
        onConfirm: function () {
          window.KidsFireworks.stop();
          window.AppDB.resetProgress(activeKid.id, activeRoutine.id).then(function () {
            showToast('Reset ' + activeKid.name + '\'s ' + activeRoutine.name);
          });
        },
      });
    }

    var resetBtn = root.querySelector('#btn-manual-reset');
    if (resetBtn) resetBtn.addEventListener('click', promptReset);

    var celebResetBtn = root.querySelector('#btn-celebration-reset');
    if (celebResetBtn) celebResetBtn.addEventListener('click', promptReset);

    var replayBtn = root.querySelector('#btn-replay-fireworks');
    if (replayBtn) {
      replayBtn.addEventListener('click', function () {
        window.KidsFireworks.launch({ sound: state.settings.soundEnabled !== false });
      });
    }
  }

  /* ---------- Routing & View Rendering ---------- */
  function parseRoute() {
    var hash = (window.location.hash || '#checklist').replace(/^#/, '').split('/')[0];
    if (hash === 'admin' || hash === 'guide' || hash === 'checklist') return hash;
    return 'checklist';
  }

  function updateNavHighlight(route) {
    document.querySelectorAll('[data-nav]').forEach(function (link) {
      link.classList.toggle('is-active', link.getAttribute('data-nav') === route);
    });
  }

  function renderCurrentView() {
    var ready = state.ready;
    if (!ready.profiles || !ready.routines || !ready.tasks || !ready.progress || !ready.settings) {
      return;
    }

    var root = document.getElementById('view-root');
    if (!root) return;

    updateNavHighlight(currentRoute);
    syncSoundButton();

    if (currentRoute === 'admin') {
      window.KidsAdmin.render(root, {
        state: state,
        toast: showToast,
        openModal: openModal,
        closeModal: closeModal,
        confirm: openConfirm,
      });
    } else if (currentRoute === 'guide') {
      root.innerHTML = '<div class="view-reading" id="guide-slot"></div>';
      window.AppGuide.render(root.querySelector('#guide-slot'), showToast);
    } else {
      renderChecklist(root);
    }
  }

  function handleRouteChange() {
    var nextRoute = parseRoute();
    if (currentRoute === 'admin' && nextRoute !== 'admin') {
      window.KidsAdmin.resetVisitState();
    }
    if (currentRoute !== nextRoute) {
      window.KidsFireworks.stop();
    }
    currentRoute = nextRoute;
    renderCurrentView();

    // Restore saved scroll position per route
    try {
      var savedY = sessionStorage.getItem('kt_scroll_' + currentRoute);
      window.scrollTo(0, savedY ? parseInt(savedY, 10) : 0);
    } catch (e) {
      window.scrollTo(0, 0);
    }
  }

  /* ---------- Footer Version, Commit Link & Safe One-Tap Update ---------- */
  function initFooterAndUpdates() {
    var info = window.APP_BUILD_INFO || { version: 'v1.0', updatedAt: '' };
    var versionLink = document.getElementById('footer-version-link');
    var updateBtn = document.getElementById('btn-check-update');

    if (versionLink) {
      var shortDate = info.updatedAt ? info.updatedAt.replace(/,\s*\d{4}/, '') : '';
      versionLink.textContent = shortDate ? (info.version + ' · ' + shortDate) : info.version;
      versionLink.title = info.notes || info.version;
    }

    // Optional GitHub Pages Jekyll version.json commit link
    fetch('./version.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (data && data.repoUrl && data.fullSha && data.fullSha.indexOf('{{') === -1 && versionLink) {
          versionLink.href = data.repoUrl.replace(/\/$/, '') + '/commit/' + data.fullSha;
          versionLink.target = '_blank';
          versionLink.rel = 'noopener noreferrer';
          versionLink.title = 'Commit ' + data.sha + (info.notes ? ' — ' + info.notes : '');
        }
      })
      .catch(function () {});

    // Strip ?updated= query param & show post-update toast
    try {
      var params = new URLSearchParams(window.location.search);
      if (params.has('updated')) {
        var prevVer = sessionStorage.getItem('kt_prev_version');
        sessionStorage.removeItem('kt_prev_version');
        params.delete('updated');
        var cleanUrl = window.location.pathname + (params.toString() ? '?' + params.toString() : '') + window.location.hash;
        window.history.replaceState({}, '', cleanUrl);
        if (prevVer && prevVer !== info.version) {
          showToast('Updated to ' + info.version);
        } else {
          showToast('Up to date (' + info.version + ')');
        }
      }
    } catch (e) {}

    if (updateBtn) {
      updateBtn.addEventListener('click', function () {
        updateBtn.disabled = true;
        updateBtn.textContent = 'Checking…';

        // 1. Offline-safe online probe before touching cache
        fetch('./js/version.js?t=' + Date.now(), { cache: 'no-store' })
          .then(function (res) {
            if (!res.ok) throw new Error('offline');
            try { sessionStorage.setItem('kt_prev_version', info.version); } catch (e) {}

            var clearCaches = ('caches' in window)
              ? caches.keys().then(function (keys) {
                  return Promise.all(keys.map(function (k) { return caches.delete(k); }));
                })
              : Promise.resolve();

            var unregSw = ('serviceWorker' in navigator)
              ? navigator.serviceWorker.getRegistrations().then(function (regs) {
                  return Promise.all(regs.map(function (r) { return r.unregister(); }));
                })
              : Promise.resolve();

            return Promise.all([clearCaches, unregSw]).then(function () {
              var base = window.location.pathname + '?updated=' + Date.now() + window.location.hash;
              window.location.replace(base);
            });
          })
          .catch(function () {
            updateBtn.textContent = 'Offline';
            showToast('Offline — using saved app');
            setTimeout(function () {
              updateBtn.textContent = 'Update';
              updateBtn.disabled = false;
            }, 1800);
          });
      });
    }
  }

  /* ---------- Service Worker Registration ---------- */
  function initServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
      .then(function (reg) {
        reg.update().catch(function () {});
      })
      .catch(function (err) {
        console.warn('Service Worker registration skipped:', err);
      });

    var refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (refreshing || isModalOpen) return;
      refreshing = true;
      window.location.reload();
    });
  }

  /* ---------- Boot ---------- */
  function init() {
    initAaControls();
    initSoundButton();
    initFooterAndUpdates();
    initServiceWorker();

    var modalClose = document.getElementById('modal-close');
    var modalBackdrop = document.getElementById('modal-backdrop');
    if (modalClose) modalClose.addEventListener('click', closeModal);
    if (modalBackdrop) {
      modalBackdrop.addEventListener('pointerdown', function (e) {
        if (e.target === modalBackdrop) closeModal();
      });
    }

    window.addEventListener('hashchange', handleRouteChange);
    window.addEventListener('scroll', function () {
      clearTimeout(scrollSaveTimer);
      scrollSaveTimer = setTimeout(function () {
        try { sessionStorage.setItem('kt_scroll_' + currentRoute, String(window.scrollY)); } catch (e) {}
      }, 120);
    }, { passive: true });

    window.AppDB.init().then(function () {
      window.AppDB.subscribeProfiles(function (data) {
        state.profiles = data;
        state.ready.profiles = true;
        renderCurrentView();
      });
      window.AppDB.subscribeRoutines(function (data) {
        state.routines = data;
        state.ready.routines = true;
        renderCurrentView();
      });
      window.AppDB.subscribeTasks(function (data) {
        state.tasks = data;
        state.ready.tasks = true;
        renderCurrentView();
      });
      window.AppDB.subscribeProgress(function (data) {
        state.progress = data;
        state.ready.progress = true;
        renderCurrentView();
      });
      window.AppDB.subscribeSettings(function (data) {
        state.settings = data;
        state.ready.settings = true;
        renderCurrentView();
      });

      currentRoute = parseRoute();
      updateNavHighlight(currentRoute);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
