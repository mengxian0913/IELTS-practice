/**
 * Onboarding Tour - First-time user onboarding flow
 * Guides new users through key features of the system
 * Compatible with the file:// protocol
 *
 * Data layer conventions (post 0.6.2-fix):
 * - Demo records must go through AppData.practice.completeAttempt with a canonical examId
 * - Replay depends on realData.answers (object map) + correctAnswerMap
 * - Onboarding state keys use the exam_system_ prefix with legacy key migration support
 */
(function (global) {
  'use strict';

  const DEMO_RECORD_ID = 'demo-onboarding-record';
  const PREFERRED_DEMO_EXAM_ID = 'p1-high-01';

  // Matches p1-high-01.js answerKey for the full replay demo
  const P1_HIGH_01_ANSWER_KEY = Object.freeze({
    q1: 'viii',
    q2: 'iv',
    q3: 'ix',
    q4: 'vi',
    q5: 'v',
    q6: 'vii',
    q7: 'iii',
    q8: 'x',
    q9: 'D',
    q10: 'E',
    q11: 'B',
    q12: 'G',
    q13: 'A'
  });

  const P1_HIGH_01_META = Object.freeze({
    examId: PREFERRED_DEMO_EXAM_ID,
    examTitle: 'A Brief History of Tea',
    category: 'P1',
    frequency: 'high',
    type: 'reading'
  });

  const HISTORY_ITEM_SELECTOR =
    `#history-list .history-item.history-record-item[data-record-id="${DEMO_RECORD_ID}"]`;
  const HISTORY_TITLE_SELECTOR =
    `#history-list .history-record-item[data-record-id="${DEMO_RECORD_ID}"] .practice-record-title`;
  const REPLAY_TRIGGER_SELECTOR =
    '#practice-record-modal .record-summary-replay-trigger';

  // Default step configuration
  const DEFAULT_STEPS = [
    {
      id: 'welcome',
      target: null,
      title: '👋 Welcome to IELTS Atlas',
      content: 'This practice system is built for IELTS preparation, offering reading practice, session replay, vocabulary study, and data backup. Let\'s take a quick tour of the main features!',
      position: 'center',
      showSkip: false,
      showPrev: false,
      nextText: 'Get Started',
      activateView: null
    },
    {
      id: 'navigation',
      target: '.main-nav',
      title: '📍 Navigation Bar',
      content: 'The top navigation bar provides 5 main sections: Overview, Browse Library, Practice History, More Tools, and Settings. Click any tab to switch views.',
      position: 'bottom',
      showSkip: true,
      showPrev: true,
      nextText: 'Next',
      activateView: null
    },
    {
      id: 'overview',
      target: '#overview-view',
      title: '📊 Study Overview',
      content: 'View your study statistics here, including category cards, practice progress, and score trends to stay on top of your preparation.',
      position: 'right',
      showSkip: true,
      showPrev: true,
      nextText: 'Next',
      activateView: 'overview'
    },
    {
      id: 'browse',
      target: '#browse-view',
      title: '📚 Browse Library',
      content: 'Explore all available exams with search, filter, and sort support. Click any exam to start practicing or review answers.',
      position: 'right',
      showSkip: true,
      showPrev: true,
      nextText: 'Next',
      activateView: 'browse'
    },
    {
      id: 'practice',
      target: '#practice-view',
      title: '📝 Practice History',
      content: 'Review your practice history, score statistics, and study time to track your progress and growth.',
      position: 'right',
      showSkip: true,
      showPrev: true,
      nextText: 'Next',
      activateView: 'practice'
    },
    {
      id: 'review-mode',
      title: '📖 Review Mode',
      content: 'Next, we will use a sample practice record to demonstrate how to open details and launch review replay.',
      position: 'right',
      showSkip: true,
      showPrev: true,
      nextText: 'Next',
      activateView: 'practice',
      subSteps: [
        {
          id: 'inject-demo-record',
          action: 'injectDemoRecord',
          title: '📝 Sample Record Added',
          content: 'We have added a replayable sample practice record for you. Click "Got It" to continue.',
          target: HISTORY_ITEM_SELECTOR,
          position: 'right',
          nextText: 'Got It',
          lockScroll: true,
          lockPointer: true
        },
        {
          id: 'click-history-item',
          title: '👆 Click Record Title for Details',
          content: 'Click the title of the sample record below to open the practice record details modal.',
          target: HISTORY_TITLE_SELECTOR,
          position: 'right',
          nextText: 'Next',
          lockScroll: true,
          waitForClick: true,
          hideNext: true
        },
        {
          id: 'modal-opened',
          title: '📋 Practice Record Details',
          content: 'This is the practice record details modal, showing your score and metadata for this session.',
          target: '#practice-record-modal .modal-container',
          position: 'right',
          nextText: 'Next',
          waitForElement: '#practice-record-modal',
          lockScroll: true,
          lockPointer: true
        },
        {
          id: 'click-review-mode',
          title: '📖 Enter Review Mode',
          content: 'Click the replay trigger in the heading to open the replay window for this record (popups must be allowed).',
          target: REPLAY_TRIGGER_SELECTOR,
          position: 'bottom',
          nextText: 'Next',
          waitForClick: true,
          hideNext: true,
          lockScroll: true
        },
        {
          id: 'review-mode-active',
          title: '✅ Review Mode Opened',
          content: 'The sample replay window should now be open. You can inspect correct and incorrect answers there; close the exam window and click "Continue" to finish.',
          target: null,
          position: 'center',
          nextText: 'Continue',
          lockScroll: true,
          lockPointer: false
        }
      ]
    },
    {
      id: 'more',
      target: '#more-view',
      title: '🛠️ More Tools',
      content: 'Access helpful study tools such as fullscreen clock, vocabulary trainer, and achievements to boost your preparation.',
      position: 'right',
      showSkip: true,
      showPrev: true,
      nextText: 'Next',
      activateView: 'more'
    },
    {
      id: 'settings',
      target: '#settings-view',
      title: '⚙️ System Settings',
      content: 'Manage themes, data backup/export/import, library configurations, and other preferences to personalize your experience.',
      position: 'right',
      showSkip: true,
      showPrev: true,
      nextText: 'Next',
      activateView: 'settings'
    },
    {
      id: 'data-management',
      title: '💾 Data Migration & Management',
      content: 'Keep your data safe here. Export/import JSON files or use local disk backups when upgrading versions.',
      position: 'right',
      showSkip: true,
      showPrev: true,
      nextText: 'Next',
      activateView: 'settings',
      subSteps: [
        {
          id: 'data-mgmt-intro',
          target: '.data-management-panel',
          title: '📂 Data Management Panel',
          content: 'Manage your practice data in one place. Always back up or export before upgrading or switching devices.',
          position: 'right',
          nextText: 'Next',
          lockScroll: true
        },
        {
          id: 'export-data',
          target: '#export-data-btn',
          title: '📤 Export Data',
          content: 'Click "Export Data" to download a JSON file with your practice history. Store it safely to migrate to newer versions.',
          position: 'top',
          nextText: 'Next',
          lockScroll: true,
          disableHighlightPointer: true,
          offsetY: 10
        },
        {
          id: 'import-data',
          target: '#import-data-btn',
          title: '📥 Import Data',
          content: 'Click "Import Data" in a newer version and select your previously exported JSON file to restore your practice history.',
          position: 'top',
          nextText: 'Next',
          lockScroll: true,
          disableHighlightPointer: true
        }
      ]
    },
    {
      id: 'theme-switcher-guide',
      target: '#theme-switcher-btn-entry',
      title: '🎨 Theme Switcher',
      content: 'If animated backgrounds feel sluggish, switch to a static theme to reduce load on your device.',
      position: 'top',
      showSkip: true,
      showPrev: true,
      nextText: 'Next',
      activateView: 'settings',
      disableHighlightPointer: true
    },
    {
      id: 'completion',
      target: null,
      title: '🎉 All Set!',
      content: 'You now know the core features of the system. Start your IELTS preparation journey now — best of luck achieving your target score!',
      position: 'center',
      showSkip: false,
      showPrev: true,
      nextText: 'Start Practicing',
      activateView: 'overview'
    }
  ];

  function cloneMap(source) {
    return Object.assign({}, source || {});
  }

  function cloneArray(list) {
    return Array.isArray(list) ? list.slice() : [];
  }

  function cloneSteps(steps) {
    return (Array.isArray(steps) ? steps : []).map((step) => {
      const next = Object.assign({}, step);
      if (Array.isArray(step.subSteps)) {
        next.subSteps = step.subSteps.map((sub) => Object.assign({}, sub));
      }
      return next;
    });
  }

  // State manager
  class TourStateManager {
    constructor() {
      this._state = { completed: false, currentStep: 0, lastShown: null };
      this.ready = this._load();
    }

    async _load() {
      if (!global.AppData || !global.AppData.preferences) return;
      await global.AppData.ready;
      const stored = await global.AppData.preferences.getOnboarding();
      this._state = {
        completed: stored.completed === true || stored.completed === 'true',
        currentStep: Number.isFinite(Number(stored.currentStep)) ? Number(stored.currentStep) : 0,
        lastShown: stored.lastShown || null
      };
    }

    _persist() {
      if (!global.AppData || !global.AppData.preferences) return;
      global.AppData.preferences.setOnboarding(this._state).catch((error) => {
        console.warn('[Onboarding] Failed to save onboarding state:', error);
      });
    }

    isCompleted() {
      return this._state.completed === true;
    }

    getCurrentStep() {
      return this._state.currentStep || 0;
    }

    setStep(step) {
      this._state.currentStep = Number(step) || 0;
      this._state.lastShown = Date.now();
      this._persist();
    }

    markCompleted() {
      this._state.completed = true;
      this._state.currentStep = 0;
      this._persist();
    }

    reset() {
      this._state = { completed: false, currentStep: 0, lastShown: null };
      this._persist();
    }
  }

  // Renderer
  class TourRenderer {
    constructor() {
      this._overlay = null;
      this._tooltip = null;
      this._highlightEl = null;
      this._holeEl = null;
    }

    createOverlay() {
      if (this._overlay) return this._overlay;

      this._overlay = document.createElement('div');
      this._overlay.className = 'onboarding-overlay';
      this._overlay.style.pointerEvents = 'none';
      document.body.appendChild(this._overlay);

      this._holeEl = document.createElement('div');
      this._holeEl.className = 'onboarding-hole';
      document.body.appendChild(this._holeEl);

      requestAnimationFrame(() => {
        this._overlay.classList.add('is-active');
      });

      return this._overlay;
    }

    createTooltip() {
      if (this._tooltip) this._tooltip.remove();

      this._tooltip = document.createElement('div');
      this._tooltip.className = 'onboarding-tooltip';
      document.body.appendChild(this._tooltip);

      return this._tooltip;
    }

    highlightElement(el, options = {}) {
      this.clearHighlight();
      if (!el) return;

      this._highlightEl = el;

      // OnboardingTour calls scrollIntoView before locking scroll; only measure and highlight here
      if (!options.skipScroll) {
        el.scrollIntoView({ behavior: 'auto', block: 'center', inline: 'nearest' });
      }

      const rect = el.getBoundingClientRect();

      if (this._holeEl) {
        this._holeEl.style.display = 'block';
        this._holeEl.style.top = rect.top + 'px';
        this._holeEl.style.left = rect.left + 'px';
        this._holeEl.style.width = rect.width + 'px';
        this._holeEl.style.height = rect.height + 'px';
      }

      const originalStyles = {
        position: el.style.position,
        zIndex: el.style.zIndex,
        pointerEvents: el.style.pointerEvents
      };
      el._originalOnboardingStyles = originalStyles;

      const modalContainer = el.closest('.modal-container') || el.closest('.modal-overlay');
      if (modalContainer) {
        el._originalModalZIndex = modalContainer.style.zIndex;
        el._originalModalPosition = modalContainer.style.position;
        modalContainer.style.zIndex = '100005';
        modalContainer.style.position = 'relative';
      }

      el.style.position = 'relative';
      el.style.zIndex = '100006';
      el.style.pointerEvents = options.disablePointer ? 'none' : 'auto';

      el.classList.add('onboarding-highlight');
    }

    clearHighlight() {
      if (this._highlightEl) {
        const el = this._highlightEl;
        el.classList.remove('onboarding-highlight');

        if (el._originalOnboardingStyles) {
          el.style.position = el._originalOnboardingStyles.position;
          el.style.zIndex = el._originalOnboardingStyles.zIndex;
          el.style.pointerEvents = el._originalOnboardingStyles.pointerEvents;
          delete el._originalOnboardingStyles;
        }

        const modalContainer = el.closest('.modal-container') || el.closest('.modal-overlay');
        if (modalContainer && el._originalModalZIndex !== undefined) {
          modalContainer.style.zIndex = el._originalModalZIndex;
          modalContainer.style.position = el._originalModalPosition;
          delete el._originalModalZIndex;
          delete el._originalModalPosition;
        }

        this._highlightEl = null;
      }

      if (this._holeEl) {
        this._holeEl.style.display = 'none';
      }
    }

    positionTooltip(target, position, offsetY = 0) {
      if (!this._tooltip) return;

      const oldArrow = this._tooltip.querySelector('.onboarding-tooltip__arrow');
      if (oldArrow) oldArrow.remove();

      if (!target || position === 'center') {
        this._tooltip.style.position = 'fixed';
        this._tooltip.style.top = '50%';
        this._tooltip.style.left = '50%';
        this._tooltip.style.transform = 'translate(-50%, -50%)';
        return;
      }

      const rect = target.getBoundingClientRect();
      const tooltipRect = this._tooltip.getBoundingClientRect();

      let top;
      let left;
      const gap = 12;

      switch (position) {
        case 'top':
          top = rect.top - tooltipRect.height - gap - offsetY;
          left = rect.left + (rect.width - tooltipRect.width) / 2;
          this._addArrow('bottom');
          break;
        case 'bottom':
          top = rect.bottom + gap + offsetY;
          left = rect.left + (rect.width - tooltipRect.width) / 2;
          this._addArrow('top');
          break;
        case 'left':
          top = rect.top + (rect.height - tooltipRect.height) / 2;
          left = rect.left - tooltipRect.width - gap - offsetY;
          this._addArrow('right');
          break;
        case 'right':
        default:
          top = rect.top + (rect.height - tooltipRect.height) / 2;
          left = rect.right + gap + offsetY;
          this._addArrow('left');
          break;
      }

      left = Math.max(10, Math.min(left, window.innerWidth - tooltipRect.width - 10));
      top = Math.max(10, Math.min(top, window.innerHeight - tooltipRect.height - 10));

      this._tooltip.style.position = 'fixed';
      this._tooltip.style.top = top + 'px';
      this._tooltip.style.left = left + 'px';
      this._tooltip.style.transform = 'none';
    }

    _addArrow(direction) {
      const arrow = document.createElement('div');
      arrow.className = `onboarding-tooltip__arrow onboarding-tooltip__arrow--${direction}`;
      this._tooltip.appendChild(arrow);
    }

    renderTooltipContent(step, current, total) {
      if (!this._tooltip) return;

      const progressPercent = ((current + 1) / total) * 100;

      this._tooltip.innerHTML = `
        <div class="onboarding-tooltip__progress">
          <div class="onboarding-tooltip__progress-bar">
            <div class="onboarding-tooltip__progress-fill" style="width: ${progressPercent}%"></div>
          </div>
          <span class="onboarding-tooltip__progress-text">${current + 1} / ${total}</span>
        </div>
        <h3 class="onboarding-tooltip__title">${step.title}</h3>
        <p class="onboarding-tooltip__content">${step.content}</p>
        <div class="onboarding-tooltip__actions">
          ${step.showPrev ? '<button class="onboarding-tooltip__btn onboarding-tooltip__btn--secondary" data-action="prev">Previous</button>' : '<div></div>'}
          <div>
            ${step.showSkip ? '<button class="onboarding-tooltip__btn onboarding-tooltip__btn--skip" data-action="skip">Skip</button>' : ''}
            ${step.hideNext ? '' : `<button class="onboarding-tooltip__btn onboarding-tooltip__btn--primary" data-action="next">${step.nextText || 'Next'}</button>`}
          </div>
        </div>
      `;

      requestAnimationFrame(() => {
        this._tooltip.classList.add('is-visible');
      });
    }

    showWelcome(step) {
      if (!this._tooltip) return;

      this._tooltip.innerHTML = `
        <div class="onboarding-welcome">
          <div class="onboarding-welcome__icon">🎓</div>
          <h3 class="onboarding-tooltip__title">${step.title}</h3>
          <p class="onboarding-tooltip__content">${step.content}</p>
          <button class="onboarding-tooltip__btn onboarding-tooltip__btn--primary" data-action="next" style="margin-top: 16px;">${step.nextText}</button>
        </div>
      `;

      requestAnimationFrame(() => {
        this._tooltip.classList.add('is-visible');
      });
    }

    destroy() {
      this.clearHighlight();
      if (this._overlay) {
        const overlay = this._overlay;
        overlay.classList.remove('is-active');
        setTimeout(() => overlay.remove(), 300);
        this._overlay = null;
      }
      if (this._holeEl) {
        this._holeEl.remove();
        this._holeEl = null;
      }
      if (this._tooltip) {
        const tooltip = this._tooltip;
        tooltip.classList.remove('is-visible');
        setTimeout(() => tooltip.remove(), 300);
        this._tooltip = null;
      }
    }
  }

  // Main class
  class OnboardingTour {
    constructor(config = {}) {
      this._stateManager = new TourStateManager();
      this._renderer = new TourRenderer();
      this._baseSteps = config.steps || DEFAULT_STEPS;
      this._steps = cloneSteps(this._baseSteps);
      this._currentStep = 0;
      this._isActive = false;
      this._boundKeyHandler = null;
      this._currentSubStep = 0;
      this._inSubSteps = false;
      this._demoInjectTask = null;
      this._demoCleanupPromise = null;
      this._lifecycleToken = 0;
      this._startTimer = null;
      this._selectorWaiters = new Set();
      this._lastDemoInjectResult = null;
      this._clickWaitCleanup = null;
      this._scrollBlocked = false;
      this._boundWheelBlock = null;
      this._boundTouchBlock = null;
      this._boundKeyScrollBlock = null;
      this._savedScrollTop = 0;
    }

    async init() {
      await this._stateManager.ready;
      if (this._stateManager.isCompleted()) {
        return;
      }

      this._startTimer = setTimeout(() => {
        this._startTimer = null;
        this.start();
      }, 1500);
    }

    start(fromBeginning = false) {
      if (this._isActive) return;

      // Use a fresh copy of steps each start so limited-replay patches do not mutate default config
      this._steps = cloneSteps(this._baseSteps);
      this._currentStep = fromBeginning ? 0 : this._stateManager.getCurrentStep();
      this._lifecycleToken += 1;
      this._isActive = true;
      this._inSubSteps = false;
      this._currentSubStep = 0;
      this._lastDemoInjectResult = null;

      this._renderer.createOverlay();
      this._renderer.createTooltip();

      // Full-tour scroll lock: lock on start, unlock on stop, preventing user scrolling from misaligning highlights
      this._lockScroll();

      this._boundKeyHandler = this._handleKeydown.bind(this);
      document.addEventListener('keydown', this._boundKeyHandler);

      this._renderer._overlay.addEventListener('click', (e) => {
        e.stopPropagation();
      });

      this._showCurrentStep();
    }

    stop() {
      this._isActive = false;
      this._lifecycleToken += 1;
      if (this._startTimer !== null) {
        clearTimeout(this._startTimer);
        this._startTimer = null;
      }
      this._cancelSelectorWaits();
      this._clearDemoRecordPreview();
      void this._cleanupDemoRecord();
      this._clearClickWait();
      this._unlockScroll();
      this._unlockPointer();
      this._renderer.destroy();

      if (this._boundKeyHandler) {
        document.removeEventListener('keydown', this._boundKeyHandler);
        this._boundKeyHandler = null;
      }
    }

    reset() {
      this.stop();
      this._stateManager.reset();
    }

    _lockScroll() {
      if (!document.body.classList.contains('onboarding-scroll-locked')) {
        this._savedScrollTop = window.scrollY || document.documentElement.scrollTop || 0;
        document.body.classList.add('onboarding-scroll-locked');
        document.documentElement.classList.add('onboarding-scroll-locked');
        document.body.style.overflow = 'hidden';
        document.documentElement.style.overflow = 'hidden';
        document.body.style.position = 'fixed';
        document.body.style.top = `-${this._savedScrollTop}px`;
        document.body.style.left = '0';
        document.body.style.right = '0';
        document.body.style.width = '100%';
      }
      this._attachScrollBlockers();
    }

    _unlockScroll() {
      this._detachScrollBlockers();
      if (document.body.classList.contains('onboarding-scroll-locked')) {
        document.body.classList.remove('onboarding-scroll-locked');
        document.documentElement.classList.remove('onboarding-scroll-locked');
        document.body.style.overflow = '';
        document.documentElement.style.overflow = '';
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.left = '';
        document.body.style.right = '';
        document.body.style.width = '';
        const savedTop = this._savedScrollTop || 0;
        window.scrollTo(0, savedTop);
        this._savedScrollTop = 0;
      }
    }

    /**
     * Temporarily release fixed body positioning so scrollIntoView can bring the target
     * into view, then immediately re-lock at the new scroll position. User scrolling remains blocked.
     */
    _scrollTargetIntoView(el) {
      if (!el || typeof el.scrollIntoView !== 'function') return;

      const wasLocked = document.body.classList.contains('onboarding-scroll-locked');
      if (wasLocked) {
        this._detachScrollBlockers();
        document.body.classList.remove('onboarding-scroll-locked');
        document.documentElement.classList.remove('onboarding-scroll-locked');
        document.body.style.overflow = '';
        document.documentElement.style.overflow = '';
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.left = '';
        document.body.style.right = '';
        document.body.style.width = '';
        window.scrollTo(0, this._savedScrollTop || 0);
      }

      try {
        el.scrollIntoView({ behavior: 'auto', block: 'center', inline: 'nearest' });
      } catch (_) {
        try {
          el.scrollIntoView(true);
        } catch (__) {}
      }

      // Always re-lock to the current viewport while the tour is active
      if (this._isActive) {
        this._lockScroll();
      }
    }

    _highlightTarget(el, options = {}) {
      if (el) {
        this._scrollTargetIntoView(el);
      } else if (this._isActive) {
        this._lockScroll();
      }
      this._renderer.highlightElement(el, Object.assign({}, options, { skipScroll: true }));
    }

    _attachScrollBlockers() {
      if (this._scrollBlocked) return;
      this._scrollBlocked = true;

      this._boundWheelBlock = (e) => {
        if (!this._isActive) return;
        // Prevent wheel events inside tooltips from scrolling the page or lists
        e.preventDefault();
      };
      this._boundTouchBlock = (e) => {
        if (!this._isActive) return;
        e.preventDefault();
      };
      this._boundKeyScrollBlock = (e) => {
        if (!this._isActive) return;
        const key = e.key;
        const scrollKeys = new Set([
          'PageUp', 'PageDown', 'Home', 'End', ' ', 'Spacebar',
          'ArrowUp', 'ArrowDown'
        ]);
        if (!scrollKeys.has(key)) return;
        // Reserve Left/Right arrows for tour navigation; block vertical/space/page scroll keys
        e.preventDefault();
      };

      document.addEventListener('wheel', this._boundWheelBlock, { passive: false, capture: true });
      document.addEventListener('touchmove', this._boundTouchBlock, { passive: false, capture: true });
      document.addEventListener('keydown', this._boundKeyScrollBlock, { capture: true });
    }

    _detachScrollBlockers() {
      if (!this._scrollBlocked) return;
      this._scrollBlocked = false;
      if (this._boundWheelBlock) {
        document.removeEventListener('wheel', this._boundWheelBlock, { capture: true });
        this._boundWheelBlock = null;
      }
      if (this._boundTouchBlock) {
        document.removeEventListener('touchmove', this._boundTouchBlock, { capture: true });
        this._boundTouchBlock = null;
      }
      if (this._boundKeyScrollBlock) {
        document.removeEventListener('keydown', this._boundKeyScrollBlock, { capture: true });
        this._boundKeyScrollBlock = null;
      }
    }

    _lockPointer() {
      if (!document.getElementById('onboarding-pointer-intercept')) {
        const intercept = document.createElement('div');
        intercept.id = 'onboarding-pointer-intercept';
        intercept.style.cssText = [
          'position: fixed',
          'inset: 0',
          'z-index: 99998',
          'background: transparent',
          'pointer-events: all',
          'cursor: not-allowed'
        ].join(';');
        intercept.addEventListener('click', e => e.stopPropagation());
        document.body.appendChild(intercept);
      }
    }

    _unlockPointer() {
      const intercept = document.getElementById('onboarding-pointer-intercept');
      if (intercept) intercept.remove();
    }

    getStatus() {
      return {
        completed: this._stateManager.isCompleted(),
        currentStep: this._currentStep,
        totalSteps: this._steps.length,
        demoInject: this._lastDemoInjectResult
      };
    }

    goToStep(step) {
      if (step < 0 || step >= this._steps.length) return;
      this._currentStep = step;
      this._inSubSteps = false;
      this._currentSubStep = 0;
      this._stateManager.setStep(step);
      this._showCurrentStep();
    }

    registerSteps(steps) {
      this._baseSteps = steps;
      this._steps = cloneSteps(steps);
    }

    _activateView(viewId) {
      if (!viewId) return;

      const navMap = {
        overview: '[data-view="overview"]',
        browse: '[data-view="browse"]',
        practice: '[data-view="practice"]',
        more: '[data-view="more"]',
        settings: '[data-view="settings"]'
      };

      const selector = navMap[viewId];
      if (selector) {
        const navBtn = document.querySelector(selector);
        if (navBtn) {
          navBtn.click();
          return;
        }
      }

      const viewMap = {
        overview: '#overview-view',
        browse: '#browse-view',
        practice: '#practice-view',
        more: '#more-view',
        settings: '#settings-view'
      };

      const viewSelector = viewMap[viewId];
      if (viewSelector) {
        const targetView = document.querySelector(viewSelector);
        if (targetView) {
          document.querySelectorAll('.view-container, [id$="-view"]').forEach(v => {
            v.style.display = 'none';
          });
          targetView.style.display = 'block';
        }
      }
    }

    _showCurrentStep() {
      if (!this._isActive) return;

      const step = this._steps[this._currentStep];
      if (!step) {
        this._complete();
        return;
      }

      this._stateManager.setStep(this._currentStep);
      this._clearClickWait();
      this._activateView(step.activateView);

      if (step.subSteps && !this._inSubSteps) {
        this._inSubSteps = true;
        this._currentSubStep = 0;
      }

      if (this._inSubSteps && step.subSteps) {
        this._showSubStep(step);
        return;
      }

      if (step.waitForElement && step.target) {
        if (step.triggerElement) {
          const triggerEl = document.querySelector(step.triggerElement);
          if (triggerEl) {
            triggerEl.click();
          }
        }
        this._waitForElement(step.target, () => {
          this._showStepContent(step);
        });
        return;
      }

      // Keep scroll locked throughout the tour; control pointer lock per step
      this._lockScroll();

      if (step.lockPointer && !step.waitForClick) {
        this._lockPointer();
      } else {
        this._unlockPointer();
      }

      this._showStepContent(step);
    }

    _showSubStep(parentStep) {
      if (!this._isActive) return;

      const subStep = parentStep.subSteps[this._currentSubStep];
      if (!subStep) {
        this._inSubSteps = false;
        this._currentStep++;
        this._showCurrentStep();
        return;
      }

      this._clearClickWait();

      const proceed = () => {
        if (!this._isActive) return;

        if (subStep.waitForElement) {
          this._waitForElement(subStep.waitForElement, () => {
            this._showSubStepContent(subStep, parentStep);
          });
          return;
        }

        this._showSubStepContent(subStep, parentStep);
      };

      if (subStep.action === 'injectDemoRecord') {
        const lifecycleToken = this._lifecycleToken;
        Promise.resolve(this._injectDemoRecord())
          .then((result) => {
            if (!this._isDemoLifecycleCurrent(lifecycleToken)) return;
            this._lastDemoInjectResult = result;
            if (!result || !result.ok) {
              this._showInjectFailureSubStep(parentStep, result);
              return;
            }
            if (!result.replayable) {
              // Written to history, but exam is not in library: keep detail click, skip forced replay
              this._patchReviewSubStepsForLimitedDemo(parentStep);
            }
            proceed();
          })
          .catch((err) => {
            if (!this._isDemoLifecycleCurrent(lifecycleToken)) return;
            console.error('[Onboarding] Failed to inject demo record:', err);
            this._lastDemoInjectResult = { ok: false, reason: 'exception', error: err };
            this._showInjectFailureSubStep(parentStep, this._lastDemoInjectResult);
          });
        return;
      }

      proceed();
    }

    _patchReviewSubStepsForLimitedDemo(parentStep) {
      if (!parentStep || !Array.isArray(parentStep.subSteps)) return;
      parentStep.subSteps = parentStep.subSteps.map((step) => {
        if (step.id === 'inject-demo-record') {
          return Object.assign({}, step, {
            content: 'Sample record added to practice history. The corresponding exam is not in the current library; details can be viewed, and full replay requires loading the reading library first.'
          });
        }
        if (step.id === 'click-review-mode') {
          return Object.assign({}, step, {
            content: 'You can try clicking the replay trigger. If it reports the exam is missing, load the reading library in Browse Library to try full replay.',
            waitForClick: false,
            hideNext: false,
            nextText: 'Skip Replay',
            lockPointer: true
          });
        }
        if (step.id === 'review-mode-active') {
          return Object.assign({}, step, {
            title: 'ℹ️ Full Library Required for Replay',
            content: 'The sample record has been saved. After loading the reading library, you can enter Review Mode from Practice Record Details.',
            nextText: 'Continue'
          });
        }
        return step;
      });
    }

    _showInjectFailureSubStep(parentStep, result) {
      // Keep scroll locked on failure prompt to prevent page shift
      this._lockScroll();
      this._unlockPointer();
      this._renderer.clearHighlight();
      this._renderer.positionTooltip(null, 'center');

      const reason = result && result.reason ? String(result.reason) : 'unknown';
      const failureStep = {
        id: 'inject-demo-failed',
        title: 'Unable to Save Sample Record',
        content: `The practice data layer is currently unavailable (${reason}). You can skip the review walkthrough and explore other features.`,
        showSkip: true,
        showPrev: false,
        nextText: 'Skip Review',
        hideNext: false
      };

      this._renderer.renderTooltipContent(failureStep, this._currentSubStep, parentStep.subSteps.length);
      const tooltip = this._renderer._tooltip;
      if (!tooltip) {
        this._skipReviewMode(parentStep);
        return;
      }

      tooltip.querySelectorAll('[data-action]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const action = e.target.dataset.action;
          if (action === 'skip' || action === 'next') {
            this._skipReviewMode(parentStep);
          }
        });
      });
    }

    _skipReviewMode(parentStep) {
      this._inSubSteps = false;
      this._currentSubStep = 0;
      this._currentStep++;
      this._cleanupDemoRecord();
      this._showCurrentStep();
    }

    _showSubStepContent(subStep, parentStep) {
      const delay = (subStep.action === 'injectDemoRecord') ? 120 : 100;
      setTimeout(() => {
        if (!this._isActive) return;

        this._renderer._tooltip?.classList.remove('is-visible');

        // Maintain scroll lock across step transitions
        this._lockScroll();

        if (subStep.lockPointer) {
          this._lockPointer();
        } else {
          this._unlockPointer();
        }

        const targetEl = subStep.target ? document.querySelector(subStep.target) : null;
        this._highlightTarget(targetEl, { disablePointer: subStep.disableHighlightPointer });
        this._renderer.positionTooltip(targetEl, subStep.position, subStep.offsetY);

        const totalSteps = parentStep.subSteps.length;
        this._renderer.renderTooltipContent(subStep, this._currentSubStep, totalSteps);
        this._bindSubStepButtonActions(parentStep);

        if (subStep.waitForClick) {
          if (!targetEl) {
            // Avoid getting stuck if the target element is missing
            return;
          }
          this._waitForElementClick(targetEl, () => {
            // Keep scroll locked after click so highlight coordinates stay stable
            this._unlockPointer();
            this._currentSubStep++;
            this._showSubStep(parentStep);
          });
        }
      }, delay);
    }

    _bindSubStepButtonActions(parentStep) {
      const tooltip = this._renderer._tooltip;
      if (!tooltip) return;

      tooltip.querySelectorAll('[data-action]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const action = e.target.dataset.action;

          switch (action) {
            case 'next':
              this._currentSubStep++;
              if (this._currentSubStep >= parentStep.subSteps.length) {
                this._inSubSteps = false;
                this._currentStep++;
              }
              this._showCurrentStep();
              break;
            case 'prev':
              if (this._currentSubStep > 0) {
                this._currentSubStep--;
                this._showSubStep(parentStep);
              }
              break;
            case 'skip':
              this._inSubSteps = false;
              this._currentStep++;
              this._showCurrentStep();
              break;
          }
        });
      });
    }

    _clearClickWait() {
      if (typeof this._clickWaitCleanup === 'function') {
        try {
          this._clickWaitCleanup();
        } catch (_) {}
      }
      this._clickWaitCleanup = null;
    }

    _waitForElementClick(element, callback) {
      this._clearClickWait();
      if (!element) {
        callback();
        return;
      }

      const handler = () => {
        this._clearClickWait();
        callback();
      };

      element.addEventListener('click', handler);
      this._clickWaitCleanup = () => {
        element.removeEventListener('click', handler);
      };
    }

    async _resolveDemoExamContext() {
      const preferredId = PREFERRED_DEMO_EXAM_ID;
      let list = [];

      try {
        list = await global.resolveActiveLibraryIndex();
      } catch (_) { }

      if (!Array.isArray(list)) list = [];

      const preferred = list.find((exam) => exam && String(exam.id) === preferredId);
      if (preferred) {
        return {
          examId: preferredId,
          title: preferred.title || P1_HIGH_01_META.examTitle,
          category: preferred.category || P1_HIGH_01_META.category,
          frequency: preferred.frequency || P1_HIGH_01_META.frequency,
          type: preferred.type || 'reading',
          inIndex: true,
          useFullAnswerKey: true
        };
      }

      const reading = list.find((exam) => {
        if (!exam || !exam.id) return false;
        const type = String(exam.type || exam.examType || '').toLowerCase();
        const category = String(exam.category || '').toUpperCase();
        return type === 'reading' || category === 'P1' || category === 'P2' || category === 'P3';
      });

      if (reading) {
        return {
          examId: String(reading.id),
          title: reading.title || String(reading.id),
          category: reading.category || 'P1',
          frequency: reading.frequency || 'unknown',
          type: reading.type || 'reading',
          inIndex: true,
          useFullAnswerKey: String(reading.id) === preferredId
        };
      }

      // Library not loaded: still write preferred examId so user can replay once loaded
      return {
        examId: preferredId,
        title: P1_HIGH_01_META.examTitle,
        category: P1_HIGH_01_META.category,
        frequency: P1_HIGH_01_META.frequency,
        type: 'reading',
        inIndex: false,
        useFullAnswerKey: true
      };
    }

    _buildDemoUserAnswers(correctMap) {
      const userAnswers = cloneMap(correctMap);
      // Intentionally mark a few answers incorrect to demonstrate right/wrong comparison in replay
      if (userAnswers.q3) userAnswers.q3 = 'ii';
      if (userAnswers.q7) userAnswers.q7 = 'i';
      if (userAnswers.q9) userAnswers.q9 = 'A';
      if (userAnswers.q12) userAnswers.q12 = 'C';
      if (userAnswers.q13) userAnswers.q13 = 'B';
      return userAnswers;
    }

    _countCorrect(userAnswers, correctMap) {
      const keys = Object.keys(correctMap || {});
      let correct = 0;
      keys.forEach((key) => {
        const user = String(userAnswers[key] == null ? '' : userAnswers[key]).trim().toLowerCase();
        const expected = String(correctMap[key] == null ? '' : correctMap[key]).trim().toLowerCase();
        if (user && expected && user === expected) {
          correct += 1;
        }
      });
      return correct;
    }

    _buildDemoRecord(examContext) {
      const end = new Date();
      const start = new Date(end.getTime() - 20 * 60 * 1000);
      const correctMap = examContext.useFullAnswerKey
        ? cloneMap(P1_HIGH_01_ANSWER_KEY)
        : {
            q1: 'A',
            q2: 'B',
            q3: 'C'
          };
      const userAnswers = this._buildDemoUserAnswers(correctMap);
      const totalQuestions = Object.keys(correctMap).length;
      const correctAnswers = this._countCorrect(userAnswers, correctMap);
      const accuracy = totalQuestions > 0 ? correctAnswers / totalQuestions : 0;
      const percentage = Math.round(accuracy * 100);
      const markedQuestions = ['q3', 'q9'].filter((key) => Object.prototype.hasOwnProperty.call(correctMap, key));
      const examId = examContext.examId;
      const title = `Sample Practice - ${examContext.title || examId}`;
      const scoreInfo = {
        correct: correctAnswers,
        total: totalQuestions,
        accuracy,
        percentage,
        source: 'onboarding-demo'
      };

      const answerComparison = {};
      Object.keys(correctMap).forEach((key) => {
        const userAnswer = userAnswers[key] || '';
        const correctAnswer = correctMap[key] || '';
        answerComparison[key] = {
          userAnswer,
          correctAnswer,
          isCorrect: String(userAnswer).trim().toLowerCase() === String(correctAnswer).trim().toLowerCase()
        };
      });

      return {
        id: DEMO_RECORD_ID,
        examId,
        type: examContext.type || 'reading',
        title,
        startTime: start.toISOString(),
        endTime: end.toISOString(),
        date: end.toISOString(),
        duration: 1200,
        status: 'completed',
        score: correctAnswers,
        totalQuestions,
        correctAnswers,
        accuracy,
        metadata: {
          examId,
          examTitle: examContext.title || title,
          category: examContext.category || 'P1',
          frequency: examContext.frequency || 'high',
          type: examContext.type || 'reading',
          markedQuestions: cloneArray(markedQuestions),
          source: 'onboarding-demo'
        },
        frequency: examContext.frequency || 'high',
        // Top-level map is standardized into answers[]; replay still depends on realData.answers
        answers: cloneMap(userAnswers),
        correctAnswerMap: cloneMap(correctMap),
        answerComparison,
        markedQuestions: cloneArray(markedQuestions),
        scoreInfo: Object.assign({}, scoreInfo),
        realData: {
          examId,
          answers: cloneMap(userAnswers),
          correctAnswerMap: cloneMap(correctMap),
          answerComparison,
          highlights: [],
          markedQuestions: cloneArray(markedQuestions),
          scrollY: 0,
          scoreInfo: Object.assign({}, scoreInfo),
          isRealData: true,
          source: 'onboarding-demo'
        },
        version: '0.6.2-fix'
      };
    }

    async _refreshPracticeHistory() {
      if (typeof global.syncPracticeRecords === 'function') {
        await Promise.resolve(global.syncPracticeRecords({ forceRender: true }));
        return;
      }
      if (global.app && typeof global.app.renderPracticeHistory === 'function') {
        await Promise.resolve(global.app.renderPracticeHistory());
        return;
      }
      global.dispatchEvent(new CustomEvent('practiceRecordsUpdated', {
        detail: { source: 'onboarding' }
      }));
    }

    _waitForSelector(selector, maxWait = 4000, lifecycleToken = this._lifecycleToken) {
      return new Promise((resolve) => {
        const startTime = Date.now();
        const waiter = { timer: null, settle: null };
        const settle = (value) => {
          if (!this._selectorWaiters.has(waiter)) return;
          if (waiter.timer !== null) clearTimeout(waiter.timer);
          this._selectorWaiters.delete(waiter);
          resolve(value);
        };
        const check = () => {
          waiter.timer = null;
          if (!this._isDemoLifecycleCurrent(lifecycleToken)) {
            settle(null);
            return;
          }
          const el = document.querySelector(selector);
          if (el) {
            settle(el);
            return;
          }
          if (Date.now() - startTime > maxWait) {
            settle(null);
            return;
          }
          waiter.timer = setTimeout(check, 120);
        };
        waiter.settle = settle;
        this._selectorWaiters.add(waiter);
        check();
      });
    }

    _cancelSelectorWaits() {
      for (const waiter of Array.from(this._selectorWaiters)) {
        waiter.settle(null);
      }
    }

    _isDemoLifecycleCurrent(token) {
      return this._isActive && token === this._lifecycleToken;
    }

    async _injectDemoRecord() {
      const lifecycleToken = this._lifecycleToken;
      if (this._demoInjectTask && this._demoInjectTask.token === lifecycleToken) {
        return this._demoInjectTask.promise;
      }

      const injectPromise = (async () => {
        const api = global.AppData && global.AppData.practice;
        if (!api || typeof api.completeAttempt !== 'function') {
          return { ok: false, reason: 'AppData.practice unavailable' };
        }

        const examContext = await this._resolveDemoExamContext();
        if (!this._isDemoLifecycleCurrent(lifecycleToken)) {
          return { ok: false, reason: 'cancelled' };
        }
        if (this._demoCleanupPromise) await this._demoCleanupPromise;
        if (!this._isDemoLifecycleCurrent(lifecycleToken)) {
          return { ok: false, reason: 'cancelled' };
        }
        const demoRecordObj = this._buildDemoRecord(examContext);

        // Demo records carry metadata.source = 'onboarding-demo' and are excluded from the
        // practice history list, score stats, and achievements by the unified source classifier
        // (js/data/practiceRecordSource.js). Because onboarding needs the user to see this row,
        // request an explicit view-layer preview allowance for this id only; projectors ignore the
        // allowlist so stats and achievements remain unpolluted by demo data.
        this._allowDemoRecordPreview();

        try {
          await api.completeAttempt({ record: demoRecordObj });
        } catch (err) {
          console.error('[Onboarding] Failed to inject demo record:', err);
          this._clearDemoRecordPreview();
          return {
            ok: false,
            reason: err && err.message ? err.message : 'saveRecord failed',
            error: err
          };
        }

        if (!this._isDemoLifecycleCurrent(lifecycleToken)) {
          if (this._demoCleanupPromise) await this._demoCleanupPromise;
          await this._cleanupDemoRecord({ refresh: false });
          return { ok: false, reason: 'cancelled' };
        }

        await this._refreshPracticeHistory();
        if (!this._isDemoLifecycleCurrent(lifecycleToken)) {
          if (this._demoCleanupPromise) await this._demoCleanupPromise;
          await this._cleanupDemoRecord({ refresh: false });
          return { ok: false, reason: 'cancelled' };
        }
        const row = await this._waitForSelector(HISTORY_ITEM_SELECTOR, 5000, lifecycleToken);
        if (!this._isDemoLifecycleCurrent(lifecycleToken)) {
          if (this._demoCleanupPromise) await this._demoCleanupPromise;
          await this._cleanupDemoRecord({ refresh: false });
          return { ok: false, reason: 'cancelled' };
        }
        if (!row) {
          return {
            ok: false,
            reason: 'history row not rendered',
            examId: examContext.examId,
            replayable: false
          };
        }

        return {
          ok: true,
          examId: examContext.examId,
          inIndex: Boolean(examContext.inIndex),
          replayable: Boolean(examContext.inIndex && examContext.useFullAnswerKey)
            || Boolean(examContext.inIndex),
          recordId: DEMO_RECORD_ID
        };
      })();
      this._demoInjectTask = { token: lifecycleToken, promise: injectPromise };

      try {
        return await injectPromise;
      } finally {
        if (this._demoInjectTask && this._demoInjectTask.promise === injectPromise) {
          this._demoInjectTask = null;
        }
      }
    }

    /**
     * Request or revoke view-layer preview permission for the demo record.
     * See js/data/practiceRecordSource.js for the onboarding preview allowlist: permission
     * only affects practice history list rendering; practice.stats and achievements.progress
     * projectors always exclude this record as demo data.
     */
    _allowDemoRecordPreview() {
      const classifier = global.PracticeRecordSource;
      if (classifier && typeof classifier.allowPreviewRecordId === 'function') {
        classifier.allowPreviewRecordId(DEMO_RECORD_ID);
      }
    }

    _clearDemoRecordPreview() {
      const classifier = global.PracticeRecordSource;
      if (classifier && typeof classifier.clearPreviewRecordId === 'function') {
        classifier.clearPreviewRecordId(DEMO_RECORD_ID);
      }
    }

    async _cleanupDemoRecord(options = {}) {
      // Revoke preview permission before deleting and re-rendering so the demo row never lingers even if deletion fails.
      this._clearDemoRecordPreview();

      if (this._demoCleanupPromise) return this._demoCleanupPromise;

      const api = global.AppData && global.AppData.practice;
      if (!api || typeof api.delete !== 'function') {
        return;
      }

      const refresh = options.refresh !== false;
      const cleanupPromise = (async () => {
        try {
          await api.delete({ recordId: DEMO_RECORD_ID });
          if (!refresh) return;
          if (typeof global.syncPracticeRecords === 'function') {
            await Promise.resolve(global.syncPracticeRecords({ forceRender: true }));
          } else if (global.app && typeof global.app.renderPracticeHistory === 'function') {
            await Promise.resolve(global.app.renderPracticeHistory());
          } else {
            global.dispatchEvent(new CustomEvent('practiceRecordsUpdated', {
              detail: { source: 'onboarding-cleanup' }
            }));
          }
        } catch (err) {
          console.warn('[Onboarding] Failed to clean up demo record:', err);
        }
      })();
      this._demoCleanupPromise = cleanupPromise;
      try {
        await cleanupPromise;
      } finally {
        if (this._demoCleanupPromise === cleanupPromise) this._demoCleanupPromise = null;
      }
    }

    _showStepContent(step) {
      setTimeout(() => {
        if (!this._isActive) return;

        this._renderer._tooltip?.classList.remove('is-visible');
        this._lockScroll();

        const targetEl = step.target ? document.querySelector(step.target) : null;
        this._highlightTarget(targetEl, { disablePointer: step.disableHighlightPointer });
        this._renderer.positionTooltip(targetEl, step.position, step.offsetY);

        if (step.id === 'welcome') {
          this._renderer.showWelcome(step);
        } else {
          this._renderer.renderTooltipContent(step, this._currentStep, this._steps.length);
        }

        this._bindButtonActions();
      }, 100);
    }

    _waitForElement(selector, callback, maxWait = 5000) {
      const startTime = Date.now();

      const check = () => {
        if (!this._isActive) return;

        const el = document.querySelector(selector);
        if (el) {
          callback();
          return;
        }

        if (Date.now() - startTime > maxWait) {
          console.warn(`[Onboarding] Timed out waiting for element: ${selector}`);
          if (this._inSubSteps) {
            this._currentSubStep++;
            const parentStep = this._steps[this._currentStep];
            if (parentStep && parentStep.subSteps) {
              if (this._currentSubStep >= parentStep.subSteps.length) {
                this._inSubSteps = false;
                this._currentStep++;
              }
            }
          } else {
            this._currentStep++;
          }
          this._showCurrentStep();
          return;
        }

        setTimeout(check, 200);
      };

      check();
    }

    _bindButtonActions() {
      const tooltip = this._renderer._tooltip;
      if (!tooltip) return;

      tooltip.querySelectorAll('[data-action]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const action = e.target.dataset.action;

          switch (action) {
            case 'next':
              this._next();
              break;
            case 'prev':
              this._prev();
              break;
            case 'skip':
              this._skip();
              break;
          }
        });
      });
    }

    _next() {
      if (this._inSubSteps) {
        const parentStep = this._steps[this._currentStep];
        if (parentStep && parentStep.subSteps) {
          this._currentSubStep++;
          if (this._currentSubStep >= parentStep.subSteps.length) {
            this._inSubSteps = false;
            this._currentStep++;
          }
          this._showCurrentStep();
          return;
        }
      }

      if (this._currentStep >= this._steps.length - 1) {
        this._complete();
        return;
      }
      this._currentStep++;
      this._showCurrentStep();
    }

    _prev() {
      if (this._inSubSteps) {
        if (this._currentSubStep > 0) {
          this._currentSubStep--;
          const parentStep = this._steps[this._currentStep];
          if (parentStep && parentStep.subSteps) {
            this._showSubStep(parentStep);
          }
          return;
        }
        this._inSubSteps = false;
      }

      if (this._currentStep <= 0) return;
      this._currentStep--;
      this._showCurrentStep();
    }

    _skip() {
      this._complete();
    }

    _complete() {
      this._stateManager.markCompleted();
      this.stop();
    }

    _handleKeydown(e) {
      switch (e.key) {
        case 'Escape':
          this._skip();
          break;
        case 'ArrowRight':
          this._next();
          break;
        case 'ArrowLeft':
          this._prev();
          break;
      }
    }
  }

  const tour = new OnboardingTour();

  global.OnboardingTour = {
    init: () => tour.init(),
    start: (fromBeginning) => tour.start(fromBeginning),
    stop: () => tour.stop(),
    reset: () => tour.reset(),
    getStatus: () => tour.getStatus(),
    goToStep: (step) => tour.goToStep(step),
    registerSteps: (steps) => tour.registerSteps(steps)
  };

})(typeof window !== 'undefined' ? window : globalThis);
