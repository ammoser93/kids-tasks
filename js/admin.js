(function () {
  'use strict';

  /**
   * Parent Admin View (#admin)
   * Collapsible Kindle-style cards for maintaining Steps (All Kids or Per-Person),
   * Routines, Kids Profiles, Reset & Options, and Backup & Restore.
   */

  var PROFILE_COLORS = [
    '#3B5368', // twilight slate
    '#6C5268', // soft plum
    '#46664C', // forest sage
    '#8C4A32', // warm terracotta
    '#9A6B26', // ochre gold
    '#3E6B6B', // deep teal
  ];

  var openSections = { tasks: true };
  var selectedRoutineId = null;
  var selectedProfileFilter = 'all'; // 'all' | profileId
  var unlockedThisVisit = false;
  var holdTimer = null;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function isTaskActiveForKid(task, kidId) {
    if (task.enabled === false) return false;
    if (!Array.isArray(task.profileIds) || task.profileIds.length === 0) return true;
    return task.profileIds.indexOf(kidId) >= 0;
  }

  function getTaskOrderForView(task, profileFilter) {
    if (
      profileFilter !== 'all' &&
      task.sortOrderByProfile &&
      typeof task.sortOrderByProfile[profileFilter] === 'number'
    ) {
      return task.sortOrderByProfile[profileFilter];
    }
    return typeof task.sortOrder === 'number' ? task.sortOrder : 0;
  }

  function hasCustomOrderForKid(tasks, kidId) {
    return tasks.some(function (t) {
      return t.sortOrderByProfile && typeof t.sortOrderByProfile[kidId] === 'number';
    });
  }

  function toggleTaskForKidPayload(task, kidId, profiles) {
    var activeIds = profiles
      .filter(function (p) { return isTaskActiveForKid(task, p.id); })
      .map(function (p) { return p.id; });

    var idx = activeIds.indexOf(kidId);
    var turnedOn = false;
    if (idx >= 0) {
      activeIds.splice(idx, 1);
      turnedOn = false;
    } else {
      activeIds.push(kidId);
      turnedOn = true;
    }

    var patch;
    if (activeIds.length === 0) {
      patch = { enabled: false, profileIds: [] };
    } else if (activeIds.length >= profiles.length) {
      patch = { enabled: true, profileIds: [] };
    } else {
      patch = { enabled: true, profileIds: activeIds };
    }

    return {
      turnedOn: turnedOn,
      task: Object.assign({}, task, patch),
    };
  }

  function compressImageFile(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('Could not read file')); };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error('Invalid image file')); };
        img.onload = function () {
          var maxDim = 512;
          var size = Math.min(img.width, img.height);
          var sx = Math.floor((img.width - size) / 2);
          var sy = Math.floor((img.height - size) / 2);
          var canvas = document.createElement('canvas');
          canvas.width = maxDim;
          canvas.height = maxDim;
          var ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FDFBF7';
          ctx.fillRect(0, 0, maxDim, maxDim);
          ctx.drawImage(img, sx, sy, size, size, 0, 0, maxDim, maxDim);

          var quality = 0.84;
          var dataUrl = canvas.toDataURL('image/jpeg', quality);
          while (dataUrl.length > 520000 && quality > 0.45) {
            quality -= 0.1;
            dataUrl = canvas.toDataURL('image/jpeg', quality);
          }
          resolve(dataUrl);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function resetVisitState() {
    openSections = { tasks: true };
    unlockedThisVisit = false;
    clearHold();
  }

  function clearHold() {
    if (holdTimer) {
      clearTimeout(holdTimer);
      holdTimer = null;
    }
  }

  function render(container, ctx) {
    var state = ctx.state;
    var settings = state.settings || {};

    if (settings.parentLock && !unlockedThisVisit) {
      renderParentLock(container, ctx);
      return;
    }

    var routines = state.routines.slice().sort(function (a, b) { return (a.sortOrder || 0) - (b.sortOrder || 0); });
    var profiles = state.profiles.slice().sort(function (a, b) { return (a.sortOrder || 0) - (b.sortOrder || 0); });

    if (!selectedRoutineId || !routines.some(function (r) { return r.id === selectedRoutineId; })) {
      selectedRoutineId = (routines[0] && routines[0].id) || '';
    }
    if (selectedProfileFilter !== 'all' && !profiles.some(function (p) { return p.id === selectedProfileFilter; })) {
      selectedProfileFilter = 'all';
    }

    var activeKidObj = selectedProfileFilter !== 'all'
      ? profiles.find(function (p) { return p.id === selectedProfileFilter; })
      : null;

    var routineTasks = state.tasks
      .filter(function (t) { return t.routineId === selectedRoutineId; })
      .sort(function (a, b) {
        var diff = getTaskOrderForView(a, selectedProfileFilter) - getTaskOrderForView(b, selectedProfileFilter);
        if (diff !== 0) return diff;
        return (a.sortOrder || 0) - (b.sortOrder || 0);
      });

    var activeCountForKid = activeKidObj
      ? routineTasks.filter(function (t) { return isTaskActiveForKid(t, activeKidObj.id); }).length
      : routineTasks.filter(function (t) { return t.enabled !== false; }).length;

    var html = [];
    html.push('<div class="view-reading">');
    html.push(
      '<div class="page-header">' +
        '<div>' +
          '<h1 class="page-title">Admin &amp; Routines</h1>' +
          '<p class="page-sub">Customize steps for all kids or individually per child, add routines, or back up your data.</p>' +
        '</div>' +
        '<a href="#checklist" class="btn">Back to Checklist</a>' +
      '</div>'
    );

    /* ---------- 1. Steps Card (All Kids + Per-Person Controls) ---------- */
    html.push('<details class="admin-card" data-section="tasks"' + (openSections.tasks ? ' open' : '') + '>');
    html.push(
      '<summary>' +
        '<span class="admin-summary-left"><span class="chevron">▸</span> Routine Steps</span>' +
        '<span class="count-badge">' + activeCountForKid + ' / ' + routineTasks.length + '</span>' +
      '</summary>'
    );
    html.push('<div class="admin-card-body">');

    // Routine selector + Add Step button
    html.push('<div class="admin-toolbar">');
    html.push(
      '<label style="display:inline-flex;align-items:center;gap:0.5rem;">' +
        '<span class="form-label" style="margin:0;">Routine:</span>' +
        '<select id="admin-routine-select" class="admin-select">' +
          routines.map(function (r) {
            return '<option value="' + esc(r.id) + '"' + (r.id === selectedRoutineId ? ' selected' : '') + '>' + esc(r.name) + '</option>';
          }).join('') +
        '</select>' +
      '</label>'
    );
    html.push(
      '<button type="button" class="btn btn-primary" id="btn-add-task">' +
        (activeKidObj ? '+ Add for ' + esc(activeKidObj.name) : '+ Add Step') +
      '</button>'
    );
    html.push('</div>');

    // Per-Person Filter Strip (All Kids | Emerson | Eden)
    html.push('<div class="admin-scope-bar">');
    html.push('<div class="admin-scope-pills" role="tablist" aria-label="Filter steps by child">');
    html.push(
      '<button type="button" role="tab" aria-selected="' + (selectedProfileFilter === 'all' ? 'true' : 'false') + '" ' +
        'class="scope-pill' + (selectedProfileFilter === 'all' ? ' is-active' : '') + '" data-admin-kid="all">' +
        'All Kids' +
      '</button>'
    );
    profiles.forEach(function (kid) {
      var isSel = selectedProfileFilter === kid.id;
      var kidActive = routineTasks.filter(function (t) { return isTaskActiveForKid(t, kid.id); }).length;
      html.push(
        '<button type="button" role="tab" aria-selected="' + (isSel ? 'true' : 'false') + '" ' +
          'class="scope-pill' + (isSel ? ' is-active' : '') + '" data-admin-kid="' + esc(kid.id) + '">' +
          '<span class="scope-dot" style="background:' + esc(kid.color || '#3B5368') + ';"></span>' +
          '<span>' + esc(kid.name) + '</span>' +
          '<span class="scope-count">' + kidActive + '</span>' +
        '</button>'
      );
    });
    html.push('</div>');

    if (activeKidObj && hasCustomOrderForKid(routineTasks, activeKidObj.id)) {
      html.push(
        '<button type="button" class="btn btn-sm" id="btn-reset-kid-order" title="Use the shared default step order">' +
          'Reset ' + esc(activeKidObj.name) + '\'s order' +
        '</button>'
      );
    }
    html.push('</div>');

    html.push(
      '<p class="admin-scope-hint">' +
        (activeKidObj
          ? 'Showing <strong>' + esc(activeKidObj.name) + '\'s</strong> list (' + activeCountForKid + ' of ' + routineTasks.length + ' active). Toggle steps on/off or reorder ↑↓ just for ' + esc(activeKidObj.name) + '.'
          : 'Tap a child\'s name on any step to turn it on or off for that child, or pick a child above to customize their order.') +
      '</p>'
    );

    if (routineTasks.length === 0) {
      html.push('<div class="empty-card"><p>No steps in this routine yet. Tap <strong>+ Add Step</strong> to create one.</p></div>');
    } else {
      html.push('<div class="admin-list">');
      routineTasks.forEach(function (task, idx) {
        var imgSrc = task.imageDataUrl || task.image || '';
        var isRowActive = activeKidObj
          ? isTaskActiveForKid(task, activeKidObj.id)
          : task.enabled !== false;

        // Per-row quick kid pills (in All Kids mode) or single kid toggle (in per-kid mode)
        var kidControlHtml = '';
        if (activeKidObj) {
          kidControlHtml =
            '<button type="button" class="switch-btn' + (isRowActive ? ' is-on' : '') + '" ' +
              'data-toggle-kid-task="' + esc(task.id) + '" data-kid-id="' + esc(activeKidObj.id) + '" ' +
              'title="' + (isRowActive ? 'Hide for ' + esc(activeKidObj.name) : 'Show for ' + esc(activeKidObj.name)) + '">' +
              (isRowActive ? 'On' : 'Off') +
            '</button>';
        } else {
          kidControlHtml =
            '<div class="kid-toggle-group" role="group" aria-label="Assigned kids">' +
              profiles.map(function (kid) {
                var on = isTaskActiveForKid(task, kid.id);
                return (
                  '<button type="button" class="kid-chip-btn' + (on ? ' is-on' : '') + '" ' +
                    'aria-pressed="' + (on ? 'true' : 'false') + '" ' +
                    'data-toggle-kid-task="' + esc(task.id) + '" data-kid-id="' + esc(kid.id) + '" ' +
                    'title="' + (on ? 'Turn off for ' : 'Turn on for ') + esc(kid.name) + '">' +
                    '<span class="kid-chip-dot" style="background:' + esc(kid.color || '#3B5368') + ';"></span>' +
                    '<span>' + esc(kid.name) + '</span>' +
                  '</button>'
                );
              }).join('') +
            '</div>';
        }

        html.push(
          '<div class="admin-row' + (isRowActive ? '' : ' is-disabled') + '">' +
            (imgSrc
              ? '<img class="admin-thumb" src="' + esc(imgSrc) + '" alt="">'
              : '<div class="admin-thumb" style="display:flex;align-items:center;justify-content:center;color:var(--accent);font-weight:700;">★</div>') +
            '<div class="admin-row-main">' +
              '<div class="admin-row-title">' +
                '<span>' + esc(task.title) + '</span>' +
                (!isRowActive
                  ? '<span class="tag-pill is-muted">' + (activeKidObj ? 'Off for ' + esc(activeKidObj.name) : 'Hidden') + '</span>'
                  : '') +
              '</div>' +
              (task.hint ? '<div class="admin-row-meta">' + esc(task.hint) + '</div>' : '') +
              (!activeKidObj ? '<div class="admin-kid-chips-row">' + kidControlHtml + '</div>' : '') +
            '</div>' +
            '<div class="admin-row-actions">' +
              (activeKidObj ? kidControlHtml : '') +
              '<button type="button" class="btn btn-sm" data-move-task="' + esc(task.id) + '" data-dir="-1" aria-label="Move up"' + (idx === 0 ? ' disabled' : '') + '>↑</button>' +
              '<button type="button" class="btn btn-sm" data-move-task="' + esc(task.id) + '" data-dir="1" aria-label="Move down"' + (idx === routineTasks.length - 1 ? ' disabled' : '') + '>↓</button>' +
              '<button type="button" class="btn btn-sm" data-edit-task="' + esc(task.id) + '">Edit</button>' +
              '<button type="button" class="btn btn-sm btn-danger" data-delete-task="' + esc(task.id) + '">Delete</button>' +
            '</div>' +
          '</div>'
        );
      });
      html.push('</div>');
    }
    html.push('</div></details>');

    /* ---------- 2. Routines Card ---------- */
    html.push('<details class="admin-card" data-section="routines"' + (openSections.routines ? ' open' : '') + '>');
    html.push(
      '<summary>' +
        '<span class="admin-summary-left"><span class="chevron">▸</span> Routines</span>' +
        '<span class="count-badge">' + routines.length + '</span>' +
      '</summary>'
    );
    html.push('<div class="admin-card-body">');
    html.push(
      '<div class="admin-toolbar">' +
        '<span class="admin-row-meta">Add Morning, After School, or Chores routines whenever you are ready.</span>' +
        '<button type="button" class="btn btn-primary" id="btn-add-routine">+ Add Routine</button>' +
      '</div>'
    );
    html.push('<div class="admin-list">');
    routines.forEach(function (routine) {
      var count = state.tasks.filter(function (t) { return t.routineId === routine.id; }).length;
      html.push(
        '<div class="admin-row">' +
          '<div class="admin-row-main">' +
            '<div class="admin-row-title">' + esc(routine.name) + ' <span class="tag-pill">' + count + ' steps</span></div>' +
            (routine.subtitle ? '<div class="admin-row-meta">' + esc(routine.subtitle) + '</div>' : '') +
          '</div>' +
          '<div class="admin-row-actions">' +
            '<button type="button" class="btn btn-sm" data-edit-routine="' + esc(routine.id) + '">Edit</button>' +
            (routines.length > 1
              ? '<button type="button" class="btn btn-sm btn-danger" data-delete-routine="' + esc(routine.id) + '">Delete</button>'
              : '') +
          '</div>' +
        '</div>'
      );
    });
    html.push('</div></div></details>');

    /* ---------- 3. Kids (Profiles) Card ---------- */
    html.push('<details class="admin-card" data-section="profiles"' + (openSections.profiles ? ' open' : '') + '>');
    html.push(
      '<summary>' +
        '<span class="admin-summary-left"><span class="chevron">▸</span> Kids Profiles</span>' +
        '<span class="count-badge">' + profiles.length + '</span>' +
      '</summary>'
    );
    html.push('<div class="admin-card-body">');
    html.push(
      '<div class="admin-toolbar">' +
        '<span class="admin-row-meta">Each child keeps their own checklist progress with 1-tap switching.</span>' +
        '<button type="button" class="btn btn-primary" id="btn-add-profile">+ Add Kid</button>' +
      '</div>'
    );
    html.push('<div class="admin-list">');
    profiles.forEach(function (kid, idx) {
      var initial = (kid.name || '?').trim().charAt(0).toUpperCase();
      html.push(
        '<div class="admin-row">' +
          '<span class="profile-avatar" style="background:' + esc(kid.color || '#3B5368') + ';">' + esc(initial) + '</span>' +
          '<div class="admin-row-main">' +
            '<div class="admin-row-title">' + esc(kid.name) + '</div>' +
          '</div>' +
          '<div class="admin-row-actions">' +
            '<button type="button" class="btn btn-sm" data-move-profile="' + esc(kid.id) + '" data-dir="-1" aria-label="Move up"' + (idx === 0 ? ' disabled' : '') + '>↑</button>' +
            '<button type="button" class="btn btn-sm" data-move-profile="' + esc(kid.id) + '" data-dir="1" aria-label="Move down"' + (idx === profiles.length - 1 ? ' disabled' : '') + '>↓</button>' +
            '<button type="button" class="btn btn-sm" data-edit-profile="' + esc(kid.id) + '">Edit</button>' +
            (profiles.length > 1
              ? '<button type="button" class="btn btn-sm btn-danger" data-delete-profile="' + esc(kid.id) + '">Delete</button>'
              : '') +
          '</div>' +
        '</div>'
      );
    });
    html.push('</div></div></details>');

    /* ---------- 4. Reset & Options Card ---------- */
    html.push('<details class="admin-card" data-section="options"' + (openSections.options ? ' open' : '') + '>');
    html.push(
      '<summary>' +
        '<span class="admin-summary-left"><span class="chevron">▸</span> Reset &amp; Options</span>' +
        '<span class="count-badge">Controls</span>' +
      '</summary>'
    );
    html.push('<div class="admin-card-body">');
    html.push(
      '<div class="setting-row">' +
        '<div>' +
          '<div class="setting-title">Celebration &amp; Tap Sounds</div>' +
          '<div class="setting-desc">Play a gentle chime during fireworks and soft pop when tapping steps.</div>' +
        '</div>' +
        '<button type="button" class="switch-btn' + (settings.soundEnabled !== false ? ' is-on' : '') + '" id="btn-opt-sound">' +
          (settings.soundEnabled !== false ? 'On' : 'Muted') +
        '</button>' +
      '</div>'
    );
    html.push(
      '<div class="setting-row">' +
        '<div>' +
          '<div class="setting-title">Parent Hold-to-Unlock for Admin</div>' +
          '<div class="setting-desc">Requires holding a button for 1.5 seconds before opening Admin so little hands do not edit steps.</div>' +
        '</div>' +
        '<button type="button" class="switch-btn' + (settings.parentLock ? ' is-on' : '') + '" id="btn-opt-lock">' +
          (settings.parentLock ? 'On' : 'Off') +
        '</button>' +
      '</div>'
    );
    html.push('<div class="admin-actions-grid">');
    profiles.forEach(function (kid) {
      html.push('<button type="button" class="btn" data-reset-kid="' + esc(kid.id) + '">Reset ' + esc(kid.name) + '</button>');
    });
    html.push('<button type="button" class="btn" id="btn-reset-all-progress">Reset All Kids</button>');
    html.push('<button type="button" class="btn btn-danger" id="btn-restore-defaults">Restore Starter Defaults</button>');
    html.push('</div></div></details>');

    /* ---------- 5. Backup & Restore Card ---------- */
    html.push('<details class="admin-card" data-section="backup"' + (openSections.backup ? ' open' : '') + '>');
    html.push(
      '<summary>' +
        '<span class="admin-summary-left"><span class="chevron">▸</span> Backup &amp; Restore</span>' +
        '<span class="count-badge">JSON</span>' +
      '</summary>'
    );
    html.push('<div class="admin-card-body">');
    html.push('<p class="admin-row-meta" style="margin-top:0.85rem;">Saved locally on this device (Firebase-ready). Export a JSON backup anytime to move routines to another phone or tablet.</p>');
    html.push(
      '<div class="admin-actions-grid">' +
        '<button type="button" class="btn btn-primary" id="btn-export-json">Export JSON Backup</button>' +
        '<button type="button" class="btn" id="btn-import-merge">Merge Import</button>' +
        '<button type="button" class="btn" id="btn-import-replace">Replace Import</button>' +
        '<input type="file" id="input-import-file" accept="application/json,.json" hidden>' +
      '</div>'
    );
    html.push('</div></details>');

    html.push('</div>');
    container.innerHTML = html.join('');
    bindAdminEvents(container, ctx, routines, profiles, routineTasks, activeKidObj);
  }

  function renderParentLock(container, ctx) {
    container.innerHTML =
      '<div class="view-reading">' +
        '<div class="lock-card">' +
          '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="var(--accent)" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="margin:0 auto;">' +
            '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>' +
            '<path d="M7 11V7a5 5 0 0 1 10 0v4"></path>' +
          '</svg>' +
          '<h2>Parent Admin</h2>' +
          '<p>Press and hold the button below for 1.5 seconds to open Admin.</p>' +
          '<button type="button" id="btn-hold-unlock" class="btn btn-primary lock-hold-btn">Hold to Unlock</button>' +
        '</div>' +
      '</div>';

    var btn = container.querySelector('#btn-hold-unlock');
    if (!btn) return;

    function startHold() {
      clearHold();
      btn.textContent = 'Keep holding…';
      holdTimer = setTimeout(function () {
        unlockedThisVisit = true;
        render(container, ctx);
      }, 1400);
    }

    function cancelHold() {
      clearHold();
      if (btn) btn.textContent = 'Hold to Unlock';
    }

    btn.addEventListener('pointerdown', startHold);
    btn.addEventListener('pointerup', cancelHold);
    btn.addEventListener('pointerleave', cancelHold);
    btn.addEventListener('pointercancel', cancelHold);
    btn.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        unlockedThisVisit = true;
        render(container, ctx);
      }
    });
  }

  function bindAdminEvents(container, ctx, routines, profiles, routineTasks, activeKidObj) {
    // Track open state of <details> during active edits
    container.querySelectorAll('details[data-section]').forEach(function (el) {
      el.addEventListener('toggle', function () {
        openSections[el.getAttribute('data-section')] = el.open;
      });
    });

    // Routine dropdown
    var routineSel = container.querySelector('#admin-routine-select');
    if (routineSel) {
      routineSel.addEventListener('change', function () {
        selectedRoutineId = routineSel.value;
        render(container, ctx);
      });
    }

    // Per-person filter pills (All Kids | Emerson | Eden)
    container.querySelectorAll('[data-admin-kid]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectedProfileFilter = btn.getAttribute('data-admin-kid') || 'all';
        render(container, ctx);
      });
    });

    // Reset per-kid custom order back to shared default order
    var resetOrderBtn = container.querySelector('#btn-reset-kid-order');
    if (resetOrderBtn && activeKidObj) {
      resetOrderBtn.addEventListener('click', function () {
        var updates = routineTasks.map(function (t) {
          var nextMap = Object.assign({}, t.sortOrderByProfile || {});
          delete nextMap[activeKidObj.id];
          return Object.assign({}, t, { sortOrderByProfile: nextMap });
        });
        window.AppDB.saveTasksBatch(updates).then(function () {
          ctx.toast('Reset ' + activeKidObj.name + '\'s order to default');
        });
      });
    }

    // Add step (pre-targets active kid if filtering by a specific child)
    var addTaskBtn = container.querySelector('#btn-add-task');
    if (addTaskBtn) {
      addTaskBtn.addEventListener('click', function () {
        openTaskModal(null, selectedRoutineId, ctx, activeKidObj ? [activeKidObj.id] : null);
      });
    }

    // 1-tap toggle step on/off for a specific kid
    container.querySelectorAll('[data-toggle-kid-task]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-toggle-kid-task');
        var kidId = btn.getAttribute('data-kid-id');
        var task = ctx.state.tasks.find(function (t) { return t.id === id; });
        var kid = profiles.find(function (p) { return p.id === kidId; });
        if (!task || !kid) return;

        var res = toggleTaskForKidPayload(task, kidId, profiles);
        window.AppDB.saveTask(res.task).then(function () {
          ctx.toast(res.turnedOn
            ? '"' + task.title + '" turned on for ' + kid.name
            : '"' + task.title + '" turned off for ' + kid.name);
        });
      });
    });

    // Move task up/down (shared order in All Kids mode, or per-kid order in Kid mode!)
    container.querySelectorAll('[data-move-task]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-move-task');
        var dir = parseInt(btn.getAttribute('data-dir'), 10);
        var idx = routineTasks.findIndex(function (t) { return t.id === id; });
        var swapIdx = idx + dir;
        if (idx < 0 || swapIdx < 0 || swapIdx >= routineTasks.length) return;

        var reordered = routineTasks.slice();
        var tmp = reordered[idx];
        reordered[idx] = reordered[swapIdx];
        reordered[swapIdx] = tmp;

        var updates = reordered.map(function (t, i) {
          if (activeKidObj) {
            var nextMap = Object.assign({}, t.sortOrderByProfile || {});
            nextMap[activeKidObj.id] = i;
            return Object.assign({}, t, { sortOrderByProfile: nextMap });
          }
          return Object.assign({}, t, { sortOrder: i });
        });
        window.AppDB.saveTasksBatch(updates);
      });
    });

    // Edit task
    container.querySelectorAll('[data-edit-task]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-edit-task');
        var task = ctx.state.tasks.find(function (t) { return t.id === id; });
        if (task) openTaskModal(task, task.routineId, ctx, null);
      });
    });

    // Delete task (with confirm + Undo)
    container.querySelectorAll('[data-delete-task]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-delete-task');
        var task = ctx.state.tasks.find(function (t) { return t.id === id; });
        if (!task) return;
        ctx.confirm({
          title: 'Delete "' + task.title + '"?',
          message: 'Tip: If this step is temporary or only for one child, you can toggle each child\'s pill instead of deleting it.',
          confirmLabel: 'Delete Step',
          danger: true,
          onConfirm: function () {
            var snapshot = JSON.parse(JSON.stringify(task));
            window.AppDB.deleteTask(task.id).then(function () {
              ctx.toast('Deleted "' + snapshot.title + '"', {
                undoLabel: 'Undo',
                onUndo: function () {
                  window.AppDB.saveTask(snapshot);
                },
              });
            });
          },
        });
      });
    });

    // Add / Edit / Delete Routines
    var addRoutineBtn = container.querySelector('#btn-add-routine');
    if (addRoutineBtn) {
      addRoutineBtn.addEventListener('click', function () {
        openRoutineModal(null, ctx);
      });
    }
    container.querySelectorAll('[data-edit-routine]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var r = routines.find(function (item) { return item.id === btn.getAttribute('data-edit-routine'); });
        if (r) openRoutineModal(r, ctx);
      });
    });
    container.querySelectorAll('[data-delete-routine]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var r = routines.find(function (item) { return item.id === btn.getAttribute('data-delete-routine'); });
        if (!r) return;
        ctx.confirm({
          title: 'Delete "' + r.name + '" routine?',
          message: 'This also removes all steps belonging to "' + r.name + '".',
          confirmLabel: 'Delete Routine',
          danger: true,
          onConfirm: function () {
            window.AppDB.deleteRoutine(r.id).then(function () {
              ctx.toast('Deleted "' + r.name + '"');
            });
          },
        });
      });
    });

    // Add / Edit / Move / Delete Profiles
    var addProfileBtn = container.querySelector('#btn-add-profile');
    if (addProfileBtn) {
      addProfileBtn.addEventListener('click', function () {
        openProfileModal(null, ctx);
      });
    }
    container.querySelectorAll('[data-edit-profile]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var p = profiles.find(function (item) { return item.id === btn.getAttribute('data-edit-profile'); });
        if (p) openProfileModal(p, ctx);
      });
    });
    container.querySelectorAll('[data-move-profile]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-move-profile');
        var dir = parseInt(btn.getAttribute('data-dir'), 10);
        var idx = profiles.findIndex(function (p) { return p.id === id; });
        var swapIdx = idx + dir;
        if (idx < 0 || swapIdx < 0 || swapIdx >= profiles.length) return;
        var a = Object.assign({}, profiles[idx], { sortOrder: swapIdx });
        var b = Object.assign({}, profiles[swapIdx], { sortOrder: idx });
        Promise.all([window.AppDB.saveProfile(a), window.AppDB.saveProfile(b)]);
      });
    });
    container.querySelectorAll('[data-delete-profile]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var p = profiles.find(function (item) { return item.id === btn.getAttribute('data-delete-profile'); });
        if (!p) return;
        ctx.confirm({
          title: 'Remove "' + p.name + '"?',
          message: 'This removes ' + p.name + '\'s profile and checklist progress.',
          confirmLabel: 'Remove Kid',
          danger: true,
          onConfirm: function () {
            window.AppDB.deleteProfile(p.id).then(function () {
              ctx.toast('Removed "' + p.name + '"');
            });
          },
        });
      });
    });

    // Options
    var soundBtn = container.querySelector('#btn-opt-sound');
    if (soundBtn) {
      soundBtn.addEventListener('click', function () {
        var next = ctx.state.settings.soundEnabled === false;
        window.AppDB.saveSettings({ soundEnabled: next }).then(function () {
          ctx.toast(next ? 'Sounds turned on' : 'Sounds muted');
        });
      });
    }

    var lockBtn = container.querySelector('#btn-opt-lock');
    if (lockBtn) {
      lockBtn.addEventListener('click', function () {
        var next = !ctx.state.settings.parentLock;
        unlockedThisVisit = true;
        window.AppDB.saveSettings({ parentLock: next }).then(function () {
          ctx.toast(next ? 'Parent hold-to-unlock enabled' : 'Parent lock turned off');
        });
      });
    }

    container.querySelectorAll('[data-reset-kid]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var kidId = btn.getAttribute('data-reset-kid');
        var kid = profiles.find(function (p) { return p.id === kidId; });
        if (!kid) return;
        window.AppDB.resetProgress(kid.id).then(function () {
          ctx.toast('Reset all checkmarks for ' + kid.name);
        });
      });
    });

    var resetAllBtn = container.querySelector('#btn-reset-all-progress');
    if (resetAllBtn) {
      resetAllBtn.addEventListener('click', function () {
        ctx.confirm({
          title: 'Reset all kids\' checkmarks?',
          message: 'Everyone\'s routines will start fresh unchecked.',
          confirmLabel: 'Reset All',
          onConfirm: function () {
            window.AppDB.resetProgress().then(function () {
              ctx.toast('Reset checkmarks for all kids');
            });
          },
        });
      });
    }

    var defaultsBtn = container.querySelector('#btn-restore-defaults');
    if (defaultsBtn) {
      defaultsBtn.addEventListener('click', function () {
        ctx.confirm({
          title: 'Restore starter defaults?',
          message: 'This resets profiles, routines, and steps back to the starter Bedtime and House Chores routines.',
          confirmLabel: 'Restore Defaults',
          danger: true,
          onConfirm: function () {
            window.AppDB.resetToStarterDefaults().then(function () {
              ctx.toast('Restored starter routines');
            });
          },
        });
      });
    }

    // Export / Import JSON
    var exportBtn = container.querySelector('#btn-export-json');
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        window.AppDB.exportAllData().then(function (bundle) {
          var blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          var stamp = new Date().toISOString().slice(0, 10);
          a.href = url;
          a.download = 'kids-tasks-backup-' + stamp + '.json';
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
          ctx.toast('Downloaded JSON backup');
        });
      });
    }

    var importMode = 'merge';
    var fileInput = container.querySelector('#input-import-file');
    var mergeBtn = container.querySelector('#btn-import-merge');
    var replaceBtn = container.querySelector('#btn-import-replace');

    if (mergeBtn && fileInput) {
      mergeBtn.addEventListener('click', function () {
        importMode = 'merge';
        fileInput.value = '';
        fileInput.click();
      });
    }
    if (replaceBtn && fileInput) {
      replaceBtn.addEventListener('click', function () {
        importMode = 'replace';
        fileInput.value = '';
        fileInput.click();
      });
    }
    if (fileInput) {
      fileInput.addEventListener('change', function () {
        var file = fileInput.files && fileInput.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var parsed = JSON.parse(reader.result);
            window.AppDB.restoreBackup(parsed, importMode).then(function () {
              ctx.toast(importMode === 'replace' ? 'Replaced data from backup' : 'Merged backup data');
            }).catch(function (err) {
              ctx.toast('Import failed: ' + err.message);
            });
          } catch (err) {
            ctx.toast('Could not read JSON file');
          }
        };
        reader.readAsText(file);
      });
    }
  }

  /* ---------- Modals ---------- */

  function openTaskModal(existingTask, defaultRoutineId, ctx, defaultProfileIds) {
    var isNew = !existingTask;
    var routines = ctx.state.routines.slice().sort(function (a, b) { return (a.sortOrder || 0) - (b.sortOrder || 0); });
    var profiles = ctx.state.profiles.slice().sort(function (a, b) { return (a.sortOrder || 0) - (b.sortOrder || 0); });
    var gallery = (window.KidsTasksSeed && window.KidsTasksSeed.BUILTIN_ARTWORK) || [];

    var selectedArt = existingTask ? (existingTask.image || '') : (gallery[0] ? gallery[0].src : '');
    var customDataUrl = existingTask ? (existingTask.imageDataUrl || '') : '';

    var bodyHtml =
      '<form id="form-task">' +
        '<div class="form-field">' +
          '<label class="form-label" for="tf-title">Step Name</label>' +
          '<input id="tf-title" class="form-input" type="text" required maxlength="60" placeholder="e.g., Wash face" value="' + esc(existingTask ? existingTask.title : '') + '">' +
        '</div>' +
        '<div class="form-field">' +
          '<label class="form-label" for="tf-hint">Short Note (optional)</label>' +
          '<input id="tf-hint" class="form-input" type="text" maxlength="90" placeholder="e.g., Warm water and towel" value="' + esc(existingTask ? existingTask.hint : '') + '">' +
        '</div>' +
        '<div class="form-field">' +
          '<label class="form-label" for="tf-routine">Routine</label>' +
          '<select id="tf-routine" class="form-input">' +
            routines.map(function (r) {
              var sel = (existingTask ? existingTask.routineId : defaultRoutineId) === r.id;
              return '<option value="' + esc(r.id) + '"' + (sel ? ' selected' : '') + '>' + esc(r.name) + '</option>';
            }).join('') +
          '</select>' +
        '</div>' +
        '<div class="form-field">' +
          '<span class="form-label">Show for Kids (uncheck everyone to pause/hide)</span>' +
          '<div class="kid-checks">' +
            profiles.map(function (kid) {
              var checked;
              if (existingTask) {
                checked = isTaskActiveForKid(existingTask, kid.id);
              } else if (Array.isArray(defaultProfileIds) && defaultProfileIds.length > 0) {
                checked = defaultProfileIds.indexOf(kid.id) >= 0;
              } else {
                checked = true;
              }
              return '<label class="kid-check-label">' +
                '<input type="checkbox" name="tf-kid" value="' + esc(kid.id) + '"' + (checked ? ' checked' : '') + '>' +
                '<span>' + esc(kid.name) + '</span>' +
              '</label>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="form-field">' +
          '<span class="form-label">Picture (Storybook Gallery or Custom Photo)</span>' +
          '<div class="art-picker-grid" id="tf-art-grid">' +
            gallery.map(function (art) {
              var isSel = !customDataUrl && selectedArt === art.src;
              return '<button type="button" class="art-choice' + (isSel ? ' is-selected' : '') + '" data-pick-art="' + esc(art.src) + '">' +
                '<img src="' + esc(art.src) + '" alt="">' +
                '<span>' + esc(art.label) + '</span>' +
              '</button>';
            }).join('') +
          '</div>' +
          '<div class="upload-row">' +
            '<label class="btn btn-sm" for="tf-photo-upload">Upload Custom Photo</label>' +
            '<input id="tf-photo-upload" type="file" accept="image/*" hidden>' +
            '<img id="tf-upload-preview" class="upload-preview" alt="Custom photo preview"' + (customDataUrl ? ' src="' + esc(customDataUrl) + '"' : ' hidden') + '>' +
            '<button type="button" class="btn btn-sm" id="tf-clear-upload"' + (customDataUrl ? '' : ' hidden') + '>Use Gallery Instead</button>' +
          '</div>' +
        '</div>' +
        '<div class="modal-actions">' +
          '<button type="button" class="btn" data-close-modal="1">Cancel</button>' +
          '<button type="submit" class="btn btn-primary">' + (isNew ? 'Add Step' : 'Save Changes') + '</button>' +
        '</div>' +
      '</form>';

    ctx.openModal(isNew ? 'Add Step' : 'Edit Step', bodyHtml, function (modalBody) {
      var form = modalBody.querySelector('#form-task');
      var preview = modalBody.querySelector('#tf-upload-preview');
      var clearBtn = modalBody.querySelector('#tf-clear-upload');
      var uploadInput = modalBody.querySelector('#tf-photo-upload');

      function refreshGallerySelection() {
        modalBody.querySelectorAll('[data-pick-art]').forEach(function (btn) {
          var isSel = !customDataUrl && btn.getAttribute('data-pick-art') === selectedArt;
          btn.classList.toggle('is-selected', isSel);
        });
      }

      modalBody.querySelectorAll('[data-pick-art]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          selectedArt = btn.getAttribute('data-pick-art');
          customDataUrl = '';
          preview.hidden = true;
          clearBtn.hidden = true;
          refreshGallerySelection();
        });
      });

      uploadInput.addEventListener('change', function () {
        var file = uploadInput.files && uploadInput.files[0];
        if (!file) return;
        compressImageFile(file).then(function (dataUrl) {
          customDataUrl = dataUrl;
          preview.src = dataUrl;
          preview.hidden = false;
          clearBtn.hidden = false;
          refreshGallerySelection();
        }).catch(function () {
          ctx.toast('Could not process that image');
        });
      });

      clearBtn.addEventListener('click', function () {
        customDataUrl = '';
        preview.hidden = true;
        clearBtn.hidden = true;
        refreshGallerySelection();
      });

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var title = modalBody.querySelector('#tf-title').value.trim();
        if (!title) return;
        var hint = modalBody.querySelector('#tf-hint').value.trim();
        var routineId = modalBody.querySelector('#tf-routine').value;

        var checkedKids = Array.prototype.slice.call(modalBody.querySelectorAll('input[name="tf-kid"]:checked'))
          .map(function (el) { return el.value; });

        var enabled = checkedKids.length > 0;
        var profileIds = (checkedKids.length === 0 || checkedKids.length >= profiles.length) ? [] : checkedKids;

        var payload = Object.assign({}, existingTask || {}, {
          title: title,
          hint: hint,
          routineId: routineId,
          image: selectedArt,
          imageDataUrl: customDataUrl,
          profileIds: profileIds,
          enabled: enabled,
        });

        selectedRoutineId = routineId;
        window.AppDB.saveTask(payload).then(function () {
          ctx.closeModal();
          ctx.toast(isNew ? 'Added "' + title + '"' : 'Saved "' + title + '"');
        });
      });
    });
  }

  function openRoutineModal(existingRoutine, ctx) {
    var isNew = !existingRoutine;
    var bodyHtml =
      '<form id="form-routine">' +
        '<div class="form-field">' +
          '<label class="form-label" for="rf-name">Routine Name</label>' +
          '<input id="rf-name" class="form-input" type="text" required maxlength="40" placeholder="e.g., Morning, After School" value="' + esc(existingRoutine ? existingRoutine.name : '') + '">' +
        '</div>' +
        '<div class="form-field">' +
          '<label class="form-label" for="rf-sub">Short Subtitle (optional)</label>' +
          '<input id="rf-sub" class="form-input" type="text" maxlength="80" placeholder="e.g., Get ready for the day" value="' + esc(existingRoutine ? existingRoutine.subtitle : '') + '">' +
        '</div>' +
        '<div class="modal-actions">' +
          '<button type="button" class="btn" data-close-modal="1">Cancel</button>' +
          '<button type="submit" class="btn btn-primary">' + (isNew ? 'Add Routine' : 'Save Routine') + '</button>' +
        '</div>' +
      '</form>';

    ctx.openModal(isNew ? 'Add Routine' : 'Edit Routine', bodyHtml, function (modalBody) {
      var form = modalBody.querySelector('#form-routine');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var name = modalBody.querySelector('#rf-name').value.trim();
        if (!name) return;
        var subtitle = modalBody.querySelector('#rf-sub').value.trim();
        var payload = Object.assign({}, existingRoutine || {}, {
          name: name,
          subtitle: subtitle,
          active: true,
        });
        window.AppDB.saveRoutine(payload).then(function (saved) {
          selectedRoutineId = saved.id;
          ctx.closeModal();
          ctx.toast(isNew ? 'Created "' + name + '"' : 'Updated "' + name + '"');
        });
      });
    });
  }

  function openProfileModal(existingProfile, ctx) {
    var isNew = !existingProfile;
    var chosenColor = (existingProfile && existingProfile.color) || PROFILE_COLORS[0];

    var bodyHtml =
      '<form id="form-profile">' +
        '<div class="form-field">' +
          '<label class="form-label" for="pf-name">Kid\'s Name</label>' +
          '<input id="pf-name" class="form-input" type="text" required maxlength="30" placeholder="e.g., Emerson" value="' + esc(existingProfile ? existingProfile.name : '') + '">' +
        '</div>' +
        '<div class="form-field">' +
          '<span class="form-label">Badge Color</span>' +
          '<div class="color-swatches">' +
            PROFILE_COLORS.map(function (hex) {
              return '<button type="button" class="color-swatch' + (hex === chosenColor ? ' is-selected' : '') + '" style="background:' + hex + ';" data-pick-color="' + hex + '" aria-label="Color ' + hex + '"></button>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="modal-actions">' +
          '<button type="button" class="btn" data-close-modal="1">Cancel</button>' +
          '<button type="submit" class="btn btn-primary">' + (isNew ? 'Add Kid' : 'Save Changes') + '</button>' +
        '</div>' +
      '</form>';

    ctx.openModal(isNew ? 'Add Kid Profile' : 'Edit Kid Profile', bodyHtml, function (modalBody) {
      modalBody.querySelectorAll('[data-pick-color]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          chosenColor = btn.getAttribute('data-pick-color');
          modalBody.querySelectorAll('[data-pick-color]').forEach(function (b) {
            b.classList.toggle('is-selected', b === btn);
          });
        });
      });

      var form = modalBody.querySelector('#form-profile');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var name = modalBody.querySelector('#pf-name').value.trim();
        if (!name) return;
        var payload = Object.assign({}, existingProfile || {}, {
          name: name,
          color: chosenColor,
        });
        window.AppDB.saveProfile(payload).then(function () {
          ctx.closeModal();
          ctx.toast(isNew ? 'Added ' + name : 'Saved ' + name);
        });
      });
    });
  }

  window.KidsAdmin = {
    render: render,
    resetVisitState: resetVisitState,
  };
})();
