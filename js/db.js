(function () {
  'use strict';

  /**
   * Unified Async Storage Adapter (window.AppDB)
   * Phase 1: Local-Only (localStorage + JSON Export/Import).
   * Structured so Firebase Firestore + Google Sign-In can drop in later
   * without changing any UI code.
   */

  var STORAGE_KEY = 'kids_tasks_db_v1';
  var state = null;
  var listeners = {
    profiles: [],
    routines: [],
    tasks: [],
    progress: [],
    settings: [],
  };
  var authListeners = [];

  function clone(v) {
    return JSON.parse(JSON.stringify(v));
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function makeId(prefix) {
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function applyStarterPacks() {
    var packs = (window.KidsTasksSeed && window.KidsTasksSeed.STARTER_PACKS) || [];
    if (!packs.length) return false;
    if (!state.settings) state.settings = window.KidsTasksSeed.createInitialData().settings;
    if (!Array.isArray(state.settings.seededPacks)) state.settings.seededPacks = [];

    var changed = false;
    packs.forEach(function (pack) {
      if (state.settings.seededPacks.indexOf(pack.id) >= 0) return;

      var hasRoutine = state.routines.some(function (r) { return r.id === pack.routine.id; });
      if (!hasRoutine) {
        var rCopy = clone(pack.routine);
        rCopy.sortOrder = state.routines.length;
        state.routines.push(rCopy);
        pack.tasks.forEach(function (t) {
          if (!state.tasks.some(function (existing) { return existing.id === t.id; })) {
            state.tasks.push(clone(t));
          }
        });
      }

      state.settings.seededPacks.push(pack.id);
      changed = true;
    });

    if (changed) persist();
    return changed;
  }

  function loadState() {
    if (state) return state;
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.profiles) && Array.isArray(parsed.routines) && Array.isArray(parsed.tasks)) {
          state = {
            profiles: parsed.profiles,
            routines: parsed.routines,
            tasks: parsed.tasks,
            progress: Array.isArray(parsed.progress) ? parsed.progress : [],
            settings: parsed.settings || window.KidsTasksSeed.createInitialData().settings,
          };
          applyStarterPacks();
          return state;
        }
      }
    } catch (err) {
      console.warn('Could not read local DB, seeding defaults:', err);
    }

    state = window.KidsTasksSeed.createInitialData();
    persist();
    return state;
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Failed to save to localStorage:', err);
      throw err;
    }
  }

  function notify(collection) {
    var list = listeners[collection] || [];
    var payload = clone(state[collection]);
    for (var i = 0; i < list.length; i++) {
      try {
        list[i](payload);
      } catch (err) {
        console.error('Subscriber error (' + collection + '):', err);
      }
    }
  }

  function notifyAll() {
    notify('profiles');
    notify('routines');
    notify('tasks');
    notify('progress');
    notify('settings');
  }

  function subscribe(collection, onData) {
    loadState();
    listeners[collection].push(onData);
    setTimeout(function () {
      try {
        onData(clone(state[collection]));
      } catch (err) {
        console.error('Initial subscriber error (' + collection + '):', err);
      }
    }, 0);
    return function unsubscribe() {
      listeners[collection] = listeners[collection].filter(function (fn) {
        return fn !== onData;
      });
    };
  }

  function upsertInArray(arr, item, idPrefix) {
    var copy = clone(item);
    var ts = nowIso();
    if (!copy.id) {
      copy.id = makeId(idPrefix);
      copy.createdAt = copy.createdAt || ts;
    }
    copy.updatedAt = ts;
    var idx = -1;
    for (var i = 0; i < arr.length; i++) {
      if (arr[i].id === copy.id) {
        idx = i;
        break;
      }
    }
    if (idx >= 0) {
      arr[idx] = Object.assign({}, arr[idx], copy);
    } else {
      arr.push(copy);
    }
    return clone(copy);
  }

  function progressKey(profileId, routineId) {
    return profileId + '__' + routineId;
  }

  window.AppDB = {
    mode: 'local',

    init: function () {
      loadState();
      return Promise.resolve({ mode: 'local' });
    },

    onAuthChange: function (cb) {
      authListeners.push(cb);
      setTimeout(function () {
        cb({ user: { local: true, displayName: 'Local Mode' }, isAdmin: true });
      }, 0);
      return function () {
        authListeners = authListeners.filter(function (fn) { return fn !== cb; });
      };
    },

    signInWithGoogle: function () {
      return Promise.resolve({ user: { local: true }, isAdmin: true });
    },

    signOut: function () {
      return Promise.resolve();
    },

    /* Subscriptions */
    subscribeProfiles: function (onData) { return subscribe('profiles', onData); },
    subscribeRoutines: function (onData) { return subscribe('routines', onData); },
    subscribeTasks: function (onData) { return subscribe('tasks', onData); },
    subscribeProgress: function (onData) { return subscribe('progress', onData); },
    subscribeSettings: function (onData) { return subscribe('settings', onData); },

    /* Profiles (Kids) */
    saveProfile: function (profile) {
      loadState();
      if (typeof profile.sortOrder !== 'number') {
        profile.sortOrder = state.profiles.length;
      }
      var saved = upsertInArray(state.profiles, profile, 'kid');
      persist();
      notify('profiles');
      return Promise.resolve(saved);
    },

    deleteProfile: function (id) {
      loadState();
      state.profiles = state.profiles.filter(function (p) { return p.id !== id; });
      state.progress = state.progress.filter(function (pr) { return pr.profileId !== id; });
      state.tasks.forEach(function (t) {
        if (Array.isArray(t.profileIds) && t.profileIds.length > 0 && t.profileIds.indexOf(id) >= 0) {
          t.profileIds = t.profileIds.filter(function (pid) { return pid !== id; });
          if (t.profileIds.length === 0) {
            t.enabled = false;
          }
        }
        if (t.sortOrderByProfile && Object.prototype.hasOwnProperty.call(t.sortOrderByProfile, id)) {
          delete t.sortOrderByProfile[id];
        }
      });
      if (state.settings.activeProfileId === id && state.profiles.length > 0) {
        state.settings.activeProfileId = state.profiles[0].id;
        notify('settings');
      }
      persist();
      notify('profiles');
      notify('tasks');
      notify('progress');
      return Promise.resolve();
    },

    /* Routines */
    saveRoutine: function (routine) {
      loadState();
      if (typeof routine.sortOrder !== 'number') {
        routine.sortOrder = state.routines.length;
      }
      var saved = upsertInArray(state.routines, routine, 'routine');
      persist();
      notify('routines');
      return Promise.resolve(saved);
    },

    deleteRoutine: function (id) {
      loadState();
      state.routines = state.routines.filter(function (r) { return r.id !== id; });
      state.tasks = state.tasks.filter(function (t) { return t.routineId !== id; });
      state.progress = state.progress.filter(function (pr) { return pr.routineId !== id; });
      if (state.settings.activeRoutineId === id && state.routines.length > 0) {
        state.settings.activeRoutineId = state.routines[0].id;
        notify('settings');
      }
      persist();
      notify('routines');
      notify('tasks');
      notify('progress');
      return Promise.resolve();
    },

    /* Tasks */
    saveTask: function (task) {
      loadState();
      if (typeof task.sortOrder !== 'number') {
        var sameRoutine = state.tasks.filter(function (t) { return t.routineId === task.routineId; });
        task.sortOrder = sameRoutine.length;
      }
      var saved = upsertInArray(state.tasks, task, 'task');
      persist();
      notify('tasks');
      return Promise.resolve(saved);
    },

    saveTasksBatch: function (tasksToUpdate) {
      loadState();
      var ts = nowIso();
      for (var i = 0; i < tasksToUpdate.length; i++) {
        var item = tasksToUpdate[i];
        var found = false;
        for (var j = 0; j < state.tasks.length; j++) {
          if (state.tasks[j].id === item.id) {
            state.tasks[j] = Object.assign({}, state.tasks[j], clone(item), { updatedAt: ts });
            found = true;
            break;
          }
        }
        if (!found) {
          upsertInArray(state.tasks, item, 'task');
        }
      }
      persist();
      notify('tasks');
      return Promise.resolve();
    },

    deleteTask: function (id) {
      loadState();
      state.tasks = state.tasks.filter(function (t) { return t.id !== id; });
      state.progress.forEach(function (pr) {
        if (Array.isArray(pr.completedTaskIds)) {
          pr.completedTaskIds = pr.completedTaskIds.filter(function (tid) { return tid !== id; });
        }
      });
      persist();
      notify('tasks');
      notify('progress');
      return Promise.resolve();
    },

    /* Progress (Manual reset only) */
    toggleTaskComplete: function (profileId, routineId, taskId) {
      loadState();
      var key = progressKey(profileId, routineId);
      var doc = null;
      for (var i = 0; i < state.progress.length; i++) {
        if (state.progress[i].id === key) {
          doc = state.progress[i];
          break;
        }
      }
      var ts = nowIso();
      if (!doc) {
        doc = {
          id: key,
          profileId: profileId,
          routineId: routineId,
          completedTaskIds: [],
          celebrated: false,
          lastResetAt: ts,
          updatedAt: ts,
        };
        state.progress.push(doc);
      }
      var idx = doc.completedTaskIds.indexOf(taskId);
      var nowCompleted = false;
      if (idx >= 0) {
        doc.completedTaskIds.splice(idx, 1);
        doc.celebrated = false;
        nowCompleted = false;
      } else {
        doc.completedTaskIds.push(taskId);
        nowCompleted = true;
      }
      doc.updatedAt = ts;
      persist();
      notify('progress');
      return Promise.resolve({ completed: nowCompleted, doc: clone(doc) });
    },

    markCelebrated: function (profileId, routineId) {
      loadState();
      var key = progressKey(profileId, routineId);
      for (var i = 0; i < state.progress.length; i++) {
        if (state.progress[i].id === key) {
          state.progress[i].celebrated = true;
          state.progress[i].updatedAt = nowIso();
          persist();
          notify('progress');
          break;
        }
      }
      return Promise.resolve();
    },

    resetProgress: function (profileId, routineId) {
      loadState();
      var ts = nowIso();
      if (profileId && routineId) {
        var key = progressKey(profileId, routineId);
        var found = false;
        for (var i = 0; i < state.progress.length; i++) {
          if (state.progress[i].id === key) {
            state.progress[i].completedTaskIds = [];
            state.progress[i].celebrated = false;
            state.progress[i].lastResetAt = ts;
            state.progress[i].updatedAt = ts;
            found = true;
            break;
          }
        }
        if (!found) {
          state.progress.push({
            id: key,
            profileId: profileId,
            routineId: routineId,
            completedTaskIds: [],
            celebrated: false,
            lastResetAt: ts,
            updatedAt: ts,
          });
        }
      } else if (profileId) {
        state.progress.forEach(function (pr) {
          if (pr.profileId === profileId) {
            pr.completedTaskIds = [];
            pr.celebrated = false;
            pr.lastResetAt = ts;
            pr.updatedAt = ts;
          }
        });
      } else {
        state.progress.forEach(function (pr) {
          pr.completedTaskIds = [];
          pr.celebrated = false;
          pr.lastResetAt = ts;
          pr.updatedAt = ts;
        });
      }
      persist();
      notify('progress');
      return Promise.resolve();
    },

    /* Settings */
    saveSettings: function (patch) {
      loadState();
      state.settings = Object.assign({}, state.settings, clone(patch), {
        id: 'app_settings',
        updatedAt: nowIso(),
      });
      persist();
      notify('settings');
      return Promise.resolve(clone(state.settings));
    },

    /* Portable Backups */
    exportAllData: function () {
      loadState();
      return Promise.resolve({
        schemaVersion: 1,
        app: 'kids-tasks',
        exportedAt: nowIso(),
        profiles: clone(state.profiles),
        routines: clone(state.routines),
        tasks: clone(state.tasks),
        progress: clone(state.progress),
        settings: clone(state.settings),
      });
    },

    restoreBackup: function (bundle, mode) {
      loadState();
      if (!bundle || typeof bundle !== 'object') {
        return Promise.reject(new Error('Invalid backup file format.'));
      }
      var replace = mode === 'replace';
      if (replace) {
        var fresh = window.KidsTasksSeed.createInitialData();
        state = {
          profiles: Array.isArray(bundle.profiles) && bundle.profiles.length ? clone(bundle.profiles) : fresh.profiles,
          routines: Array.isArray(bundle.routines) && bundle.routines.length ? clone(bundle.routines) : fresh.routines,
          tasks: Array.isArray(bundle.tasks) ? clone(bundle.tasks) : fresh.tasks,
          progress: Array.isArray(bundle.progress) ? clone(bundle.progress) : [],
          settings: bundle.settings ? Object.assign({}, fresh.settings, clone(bundle.settings)) : fresh.settings,
        };
      } else {
        // Merge by ID
        var mergeCollection = function (target, incoming) {
          if (!Array.isArray(incoming)) return;
          incoming.forEach(function (item) {
            if (!item || !item.id) return;
            var idx = -1;
            for (var i = 0; i < target.length; i++) {
              if (target[i].id === item.id) { idx = i; break; }
            }
            if (idx >= 0) target[idx] = Object.assign({}, target[idx], clone(item));
            else target.push(clone(item));
          });
        };
        mergeCollection(state.profiles, bundle.profiles);
        mergeCollection(state.routines, bundle.routines);
        mergeCollection(state.tasks, bundle.tasks);
        mergeCollection(state.progress, bundle.progress);
        if (bundle.settings) {
          state.settings = Object.assign({}, state.settings, clone(bundle.settings));
        }
      }
      persist();
      notifyAll();
      return Promise.resolve();
    },

    resetToStarterDefaults: function () {
      state = window.KidsTasksSeed.createInitialData();
      persist();
      notifyAll();
      return Promise.resolve();
    },
  };
})();
