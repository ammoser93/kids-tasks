(function () {
  'use strict';

  var NOW = '2026-12-18T21:00:00.000Z';

  /**
   * Built-in storybook artwork gallery available in Admin when creating or editing tasks.
   */
  var BUILTIN_ARTWORK = [
    { id: 'pick-up-toys', label: 'Pick up toys', src: './assets/tasks/pick-up-toys.jpg' },
    { id: 'go-potty', label: 'Go potty', src: './assets/tasks/go-potty.jpg' },
    { id: 'put-on-pajamas', label: 'Put on pajamas', src: './assets/tasks/put-on-pajamas.jpg' },
    { id: 'take-medicine', label: 'Take medicine', src: './assets/tasks/take-medicine.jpg' },
    { id: 'floss-teeth', label: 'Floss teeth', src: './assets/tasks/floss-teeth.jpg' },
    { id: 'brush-teeth', label: 'Brush teeth', src: './assets/tasks/brush-teeth.jpg' },
    { id: 'nose-spray', label: 'Nose spray', src: './assets/tasks/nose-spray.jpg' },
    { id: 'tongue-workout', label: 'Tongue workout', src: './assets/tasks/tongue-workout.jpg' },
    { id: 'pick-a-book', label: 'Pick a book', src: './assets/tasks/pick-a-book.jpg' },
  ];

  var DEFAULT_PROFILES = [
    {
      id: 'kid_emerson',
      name: 'Emerson',
      color: '#3B5368',
      sortOrder: 0,
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'kid_eden',
      name: 'Eden',
      color: '#6C5268',
      sortOrder: 1,
      createdAt: NOW,
      updatedAt: NOW,
    },
  ];

  var DEFAULT_ROUTINES = [
    {
      id: 'routine_bedtime',
      name: 'Bedtime',
      subtitle: 'Tap each picture when finished',
      icon: 'moon',
      sortOrder: 0,
      active: true,
      createdAt: NOW,
      updatedAt: NOW,
    },
  ];

  var DEFAULT_TASKS = [
    {
      id: 'task_pick_up_toys',
      routineId: 'routine_bedtime',
      title: 'Pick up toys',
      hint: 'Put toys away in the basket',
      image: './assets/tasks/pick-up-toys.jpg',
      imageDataUrl: '',
      sortOrder: 0,
      enabled: true,
      profileIds: [],
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'task_go_potty',
      routineId: 'routine_bedtime',
      title: 'Go potty',
      hint: 'Use the bathroom and wash hands',
      image: './assets/tasks/go-potty.jpg',
      imageDataUrl: '',
      sortOrder: 1,
      enabled: true,
      profileIds: [],
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'task_put_on_pajamas',
      routineId: 'routine_bedtime',
      title: 'Put on pajamas',
      hint: 'Get cozy in your PJs',
      image: './assets/tasks/put-on-pajamas.jpg',
      imageDataUrl: '',
      sortOrder: 2,
      enabled: true,
      profileIds: [],
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'task_take_medicine',
      routineId: 'routine_bedtime',
      title: 'Take medicine',
      hint: 'Gut pill and droppers',
      image: './assets/tasks/take-medicine.jpg',
      imageDataUrl: '',
      sortOrder: 3,
      enabled: true,
      profileIds: [],
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'task_floss_teeth',
      routineId: 'routine_bedtime',
      title: 'Floss teeth',
      hint: 'Clean between every tooth',
      image: './assets/tasks/floss-teeth.jpg',
      imageDataUrl: '',
      sortOrder: 4,
      enabled: true,
      profileIds: [],
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'task_brush_teeth',
      routineId: 'routine_bedtime',
      title: 'Brush teeth',
      hint: 'Brush top, bottom, and smile',
      image: './assets/tasks/brush-teeth.jpg',
      imageDataUrl: '',
      sortOrder: 5,
      enabled: true,
      profileIds: [],
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'task_nose_spray',
      routineId: 'routine_bedtime',
      title: 'Nose spray',
      hint: 'Gentle mist for clear breathing',
      image: './assets/tasks/nose-spray.jpg',
      imageDataUrl: '',
      sortOrder: 6,
      enabled: true,
      profileIds: [],
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'task_tongue_workout',
      routineId: 'routine_bedtime',
      title: 'Tongue workout',
      hint: 'Myofunctional therapy exercises',
      image: './assets/tasks/tongue-workout.jpg',
      imageDataUrl: '',
      sortOrder: 7,
      enabled: true,
      profileIds: [],
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'task_pick_a_book',
      routineId: 'routine_bedtime',
      title: 'Pick a book',
      hint: 'Choose a bedtime story',
      image: './assets/tasks/pick-a-book.jpg',
      imageDataUrl: '',
      sortOrder: 8,
      enabled: true,
      profileIds: [],
      createdAt: NOW,
      updatedAt: NOW,
    },
  ];

  var DEFAULT_SETTINGS = {
    id: 'app_settings',
    activeProfileId: 'kid_emerson',
    activeRoutineId: 'routine_bedtime',
    soundEnabled: true,
    parentLock: false,
    updatedAt: NOW,
  };

  function clone(val) {
    return JSON.parse(JSON.stringify(val));
  }

  window.KidsTasksSeed = {
    BUILTIN_ARTWORK: BUILTIN_ARTWORK,
    createInitialData: function () {
      return {
        profiles: clone(DEFAULT_PROFILES),
        routines: clone(DEFAULT_ROUTINES),
        tasks: clone(DEFAULT_TASKS),
        progress: [],
        settings: clone(DEFAULT_SETTINGS),
      };
    },
  };
})();
