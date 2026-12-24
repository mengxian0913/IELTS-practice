(function(window) {
    const DEFAULT_BATCH_SIZE = 24;
    const RETRY_DELAYS = Object.freeze({
        wrong: 60 * 1000,
        near: 10 * 60 * 1000,
        correct: 24 * 60 * 60 * 1000
    });
    const KEY_BINDINGS = Object.freeze({
        Enter: 'submit',
        NumpadEnter: 'submit',
        KeyF: 'reveal',
        Escape: 'escape'
    });

    const CONFIG_LIMITS = Object.freeze({
        dailyNew: { min: 0, max: 200 },
        reviewLimit: { min: 1, max: 300 },
        masteryCount: { min: 1, max: 10 }
    });
    const LIST_PAGE_SIZE = 200;
    const LIST_SEARCH_DEBOUNCE_MS = 180;
    const MODAL_FOCUSABLE_SELECTOR = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

    const state = {
        container: null,
        elements: {},
        initialized: false,
        store: null,
        scheduler: null,
        viewport: {
            isMobile: false,
            mediaQuery: null
        },
        menuOpen: false,
        ui: {
            sidePanelManual: null,
            importing: false,
            exporting: false,
            listBrowserQuery: '',
            listBrowserLearnedOnly: false,
            listBrowserPage: 1,
            listSearchTimer: null,
            modalEpoch: 0,
            modalOwner: null,
            settingsRestoreFocus: null,
            listRestoreFocus: null,
            settingsSaveToken: 0,
            settingsSaveTail: Promise.resolve(),
            listSwitcher: null,
            listSwitcherListenerAttached: false
        },
        session: {
            stage: 'loading',
            backlog: [],
            activeQueue: [],
            completed: [],
            currentWord: null,
            progress: {
                total: 0,
                completed: 0,
                correct: 0,
                near: 0,
                wrong: 0
            },
            batchSize: DEFAULT_BATCH_SIZE,
            batchIndex: 0,
            dueTotal: 0,
            newTotal: 0,
            duePending: 0,
            meaningVisible: false,
            recognitionFailed: false,
            recognitionMode: 'idle',
            lastAnswer: null,
            typedAnswer: '',
            queueSeed: 0
        },
        keyboardHandler: null,
        outsideClickHandler: null
    };

    function resolveContainer(target) {
        if (!target) {
            return null;
        }
        if (typeof target === 'string') {
            return document.querySelector(target);
        }
        return target;
    }

    function showFeedbackMessage(message, type = 'info') {
        if (typeof window.showToast === 'function') {
            window.showToast(message, type);
            return;
        }
        if (typeof window.showMessage === 'function') {
            window.showMessage(message, type, 4000);
            return;
        }
        console.info('[VocabSessionView]', message);
    }

    function isSettingsModalOpen() {
        return state.elements.settingsModal?.dataset.open === 'true';
    }

    function isListModalOpen() {
        return state.elements.listModal?.dataset.open === 'true';
    }

    function isListModalPending() {
        return state.ui.modalOwner === 'list-pending';
    }

    function focusElement(target) {
        const fallback = state.elements.menuButton;
        const focusTarget = target && typeof target.focus === 'function' ? target : fallback;
        if (focusTarget && typeof focusTarget.focus === 'function') {
            focusTarget.focus();
        }
    }

    function trapModalFocus(event, dialog) {
        if (!dialog) {
            return;
        }
        const focusable = Array.from(dialog.querySelectorAll(MODAL_FOCUSABLE_SELECTOR))
            .filter((element) => !element.hidden && !element.disabled);
        if (!focusable.length) {
            event.preventDefault();
            focusElement(dialog);
            return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;
        if (event.shiftKey && (active === first || !dialog.contains(active))) {
            event.preventDefault();
            focusElement(last);
        } else if (!event.shiftKey && (active === last || !dialog.contains(active))) {
            event.preventDefault();
            focusElement(first);
        }
    }

    function clearListSearchTimer() {
        if (state.ui.listSearchTimer) {
            clearTimeout(state.ui.listSearchTimer);
            state.ui.listSearchTimer = null;
        }
    }

    function clampNumber(value, min, max) {
        if (typeof value !== 'number' || Number.isNaN(value)) {
            return null;
        }
        return Math.min(max, Math.max(min, Math.floor(value)));
    }

    function formatTimestamp() {
        const date = new Date();
        const parts = [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, '0'),
            String(date.getDate()).padStart(2, '0')
        ];
        const time = [
            String(date.getHours()).padStart(2, '0'),
            String(date.getMinutes()).padStart(2, '0')
        ];
        return `${parts.join('')}-${time.join('')}`;
    }

    function triggerDownload(blob, filename) {
        if (!(blob instanceof Blob)) {
            throw new Error('Export content is empty');
        }
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = filename;
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
        setTimeout(() => URL.revokeObjectURL(url), 0);
    }

    function resetSessionState() {
        state.session.backlog = [];
        state.session.activeQueue = [];
        state.session.completed = [];
        state.session.currentWord = null;
        state.session.progress = {
            total: 0,
            completed: 0,
            correct: 0,
            near: 0,
            wrong: 0
        };
        state.session.batchIndex = 0;
        state.session.meaningVisible = false;
        state.session.recognitionQuality = null;
        state.session.spellingAttempts = 0;
        state.session.lastAnswer = null;
        state.session.typedAnswer = '';
        state.session.stage = 'loading';
    }

    function setupViewportWatcher() {
        if (typeof window.matchMedia !== 'function') {
            state.viewport.isMobile = false;
            return;
        }
        const mq = window.matchMedia('(max-width: 768px)');
        const update = (event) => {
            state.viewport.isMobile = !!event.matches;
            updateSidePanelMode();
        };
        state.viewport.mediaQuery = mq;
        state.viewport.isMobile = mq.matches;
        if (typeof mq.addEventListener === 'function') {
            mq.addEventListener('change', update);
        } else if (typeof mq.addListener === 'function') {
            mq.addListener(update);
        }
    }

    function createLayout(target) {
        const layout = document.createElement('div');
        layout.className = 'vocab-view-shell';
        layout.innerHTML = `
            <header class="vocab-topbar" data-vocab-role="topbar">
                <div class="vocab-topbar__container">
                    <div class="vocab-topbar__section vocab-topbar__section--left">
                        <button class="btn btn-icon" type="button" data-action="return-more" aria-label="Back to More Tools">←</button>
                        <div class="vocab-topbar__titles">
                            <h2 class="vocab-topbar__heading">Vocabulary</h2>
                            <p class="vocab-topbar__subtitle">Leitner + Spaced Repetition</p>
                        </div>
                    </div>
                    <div class="vocab-topbar__section vocab-topbar__section--center" data-vocab-role="progress">
                        <div class="vocab-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
                            <div class="vocab-progress__track">
                                <div class="vocab-progress__fill" data-vocab-role="progress-bar"></div>
                            </div>
                        </div>
                        <div class="vocab-progress__chips" data-vocab-role="progress-stats">
                            <span class="chip" data-chip="new">New 0</span>
                            <span class="chip" data-chip="review">Review 0</span>
                            <span class="chip" data-chip="accuracy">Accuracy 0%</span>
                        </div>
                    </div>
                    <div class="vocab-topbar__section vocab-topbar__section--right">
                        <button class="btn btn-primary" type="button" data-action="primary-cta">Start Review</button>
                        <div class="vocab-topbar__menu">
                            <button class="btn btn-ghost btn-icon" type="button" data-action="toggle-menu" aria-haspopup="true" aria-expanded="false">⋮</button>
                            <div class="vocab-menu" data-vocab-role="menu" hidden>
                                <div class="vocab-menu__panel" data-vocab-role="menu-panel-main">
                                    <button type="button" data-action="menu-lists">Switch Wordlist</button>
                                    <button type="button" data-action="menu-view-list">View Wordlist</button>
                                    <button type="button" data-action="menu-import">Import Wordlist</button>
                                    <button type="button" data-action="menu-export">Export Progress</button>
                                    <button type="button" data-action="menu-settings">Study Settings</button>
                                </div>
                                <div class="vocab-menu__panel" data-vocab-role="menu-panel-lists" hidden>
                                    <button type="button" data-action="menu-back-lists">← Back to Menu</button>
                                    <div class="vocab-menu__list-switcher" data-vocab-role="list-switcher"></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </header>
            <div class="vocab-topbar-spacer" aria-hidden="true"></div>
            <section class="vocab-due-banner" data-vocab-role="due-banner" hidden>
                <div class="vocab-due-banner__container">
                    <div class="vocab-due-banner__content">
                        <span class="vocab-due-banner__icon" aria-hidden="true">⏰</span>
                        <p class="vocab-due-banner__text" data-vocab-role="due-text">You have 0 words due for review. We recommend reviewing first.</p>
                    </div>
                    <button class="btn btn-sm btn-outline" type="button" data-action="start-review">Start Review</button>
                </div>
            </section>
            <main class="vocab-body" data-vocab-role="main">
                <div class="vocab-body__container">
                    <div class="vocab-body__grid">
                        <article class="vocab-session-card" data-vocab-role="session-card"></article>
                        <aside class="vocab-side-panel" data-vocab-role="side-panel" data-expanded="false">
                            <button class="vocab-side-panel__toggle" type="button" data-action="toggle-side-panel" aria-expanded="false">Word Details</button>
                            <div class="vocab-side-panel__surface" data-vocab-role="side-surface">
                                <section class="vocab-side-panel__section">
                                    <h3>Meaning</h3>
                                    <p data-field="meaning" class="vocab-side-panel__meaning">—</p>
                                </section>
                                <section class="vocab-side-panel__section">
                                    <h3>Example</h3>
                                    <p data-field="example" class="vocab-side-panel__example">No example yet</p>
                                </section>
                                <section class="vocab-side-panel__section vocab-side-panel__meta">
                                    <h3>Source & Tags</h3>
                                    <p data-field="meta">Built-in IELTS Core Wordlist</p>
                                </section>
                                <section class="vocab-side-panel__section">
                                    <h3>Notes</h3>
                                    <textarea data-field="note" rows="4" placeholder="Write your memory tips..."></textarea>
                                    <div class="vocab-side-panel__note-actions">
                                        <button class="btn btn-sm btn-primary" type="button" data-action="save-note">Save Note</button>
                                        <span class="vocab-side-panel__note-status" data-field="note-status"></span>
                                    </div>
                                </section>
                            </div>
                        </aside>
                    </div>
                </div>
            </main>
            <div class="visually-hidden" aria-live="polite" data-vocab-role="live-region"></div>
            <input type="file" accept=".json,.csv" data-vocab-role="import-input" hidden>
            <div class="vocab-list-modal" data-vocab-role="list-modal" hidden>
                <div class="vocab-list-modal__backdrop" data-action="close-list-modal" tabindex="-1"></div>
                <div class="vocab-list-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="vocab-list-title" data-vocab-role="list-dialog" tabindex="-1">
                    <header class="vocab-list-modal__header">
                        <div>
                            <h3 id="vocab-list-title">Wordlist</h3>
                            <p class="vocab-list-modal__subtitle" data-vocab-role="list-subtitle">Current wordlist: 0 words</p>
                        </div>
                        <button class="btn btn-icon" type="button" data-action="close-list-modal" aria-label="Close wordlist">×</button>
                    </header>
                    <div class="vocab-list-modal__toolbar">
                        <input type="search" data-vocab-role="list-search" placeholder="Search words, meanings, notes">
                        <label class="vocab-list-modal__filter">
                            <input type="checkbox" data-vocab-role="list-learned-only">
                            <span>Learned only</span>
                        </label>
                        <button class="btn btn-sm btn-outline" type="button" data-action="export-current-list">Export Shareable List</button>
                    </div>
                    <div class="vocab-list-modal__stats" data-vocab-role="list-stats"></div>
                    <div class="vocab-list-modal__body" data-vocab-role="list-body"></div>
                </div>
            </div>
            <div class="vocab-settings-modal" data-vocab-role="settings-modal" hidden>
                <div class="vocab-settings-modal__backdrop" data-action="close-settings" tabindex="-1"></div>
                <div class="vocab-settings-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="vocab-settings-title" data-vocab-role="settings-dialog" tabindex="-1">
                    <header class="vocab-settings-modal__header">
                        <div>
                            <h3 id="vocab-settings-title">Study Settings</h3>
                            <p class="vocab-settings-modal__subtitle">Customize daily targets and review strategy</p>
                        </div>
                        <button class="btn btn-icon" type="button" data-action="close-settings" aria-label="Close settings">×</button>
                    </header>
                    <form class="vocab-settings-form" data-vocab-role="settings-form">
                        <div class="vocab-settings-form__group">
                            <label for="vocab-setting-daily-new">Daily New Word Goal</label>
                            <input type="number" id="vocab-setting-daily-new" name="dailyNew" min="0" max="200" step="1" required>
                            <p class="vocab-settings-form__hint">Set to 0 to schedule review tasks only.</p>
                        </div>
                        <div class="vocab-settings-form__group">
                            <label for="vocab-setting-review-limit">Daily Review Limit</label>
                            <input type="number" id="vocab-setting-review-limit" name="reviewLimit" min="1" max="300" step="1" required>
                            <p class="vocab-settings-form__hint">Recommended 20-150; sessions are split into batches automatically.</p>
                        </div>
                        <div class="vocab-settings-form__group">
                            <label for="vocab-setting-mastery">Mastery Threshold (consecutive correct)</label>
                            <input type="number" id="vocab-setting-mastery" name="masteryCount" min="1" max="10" step="1" required>
                        </div>
                        <div class="vocab-settings-form__group vocab-settings-form__group--inline">
                            <label class="vocab-settings-form__checkbox">
                                <input type="checkbox" name="notify" value="1">
                                <span>Remind about due reviews on entry</span>
                            </label>
                        </div>
                        <div class="vocab-settings-form__error" data-vocab-role="settings-error" aria-live="assertive"></div>
                        <div class="vocab-settings-modal__actions">
                            <button class="btn btn-outline" type="button" data-action="cancel-settings">Cancel</button>
                            <button class="btn btn-primary" type="submit">Save Settings</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        target.innerHTML = '';
        target.appendChild(layout);
        state.elements = {
            root: layout,
            topbar: layout.querySelector('[data-vocab-role=\"topbar\"]'),
            primaryButton: layout.querySelector('[data-action=\"primary-cta\"]'),
            progressBar: layout.querySelector('[data-vocab-role=\"progress-bar\"]'),
            progressStats: layout.querySelector('[data-vocab-role=\"progress-stats\"]'),
            menuButton: layout.querySelector('[data-action=\"toggle-menu\"]'),
            menu: layout.querySelector('[data-vocab-role=\"menu\"]'),
            menuPanelMain: layout.querySelector('[data-vocab-role=\"menu-panel-main\"]'),
            menuPanelLists: layout.querySelector('[data-vocab-role=\"menu-panel-lists\"]'),
            listSwitcher: layout.querySelector('[data-vocab-role=\"list-switcher\"]'),
            dueBanner: layout.querySelector('[data-vocab-role=\"due-banner\"]'),
            dueText: layout.querySelector('[data-vocab-role=\"due-text\"]'),
            sessionCard: layout.querySelector('[data-vocab-role=\"session-card\"]'),
            sidePanel: layout.querySelector('[data-vocab-role=\"side-panel\"]'),
            sideSurface: layout.querySelector('[data-vocab-role=\"side-surface\"]'),
            noteInput: layout.querySelector('[data-field=\"note\"]'),
            noteStatus: layout.querySelector('[data-field=\"note-status\"]'),
            liveRegion: layout.querySelector('[data-vocab-role=\"live-region\"]'),
            importInput: layout.querySelector('[data-vocab-role=\"import-input\"]'),
            listModal: layout.querySelector('[data-vocab-role=\"list-modal\"]'),
            listDialog: layout.querySelector('[data-vocab-role=\"list-dialog\"]'),
            listSubtitle: layout.querySelector('[data-vocab-role=\"list-subtitle\"]'),
            listSearch: layout.querySelector('[data-vocab-role=\"list-search\"]'),
            listLearnedOnly: layout.querySelector('[data-vocab-role=\"list-learned-only\"]'),
            listStats: layout.querySelector('[data-vocab-role=\"list-stats\"]'),
            listBody: layout.querySelector('[data-vocab-role=\"list-body\"]'),
            settingsModal: layout.querySelector('[data-vocab-role=\"settings-modal\"]'),
            settingsForm: layout.querySelector('[data-vocab-role=\"settings-form\"]'),
            settingsError: layout.querySelector('[data-vocab-role=\"settings-error\"]'),
            settingsDialog: layout.querySelector('[data-vocab-role=\"settings-dialog\"]'),
            settingsFields: {
                dailyNew: layout.querySelector('#vocab-setting-daily-new'),
                reviewLimit: layout.querySelector('#vocab-setting-review-limit'),
                masteryCount: layout.querySelector('#vocab-setting-mastery'),
                notify: layout.querySelector('input[name=\"notify\"]')
            }
        };
        state.elements.sideBody = state.elements.sideSurface;
        setSidePanelExpanded(false);
    }

    function handleListSwitch(event) {
        if (!event || !event.detail) {
            return;
        }
        closeMenu();
        resetSessionState();
        prepareSessionQueue();
        showDueBanner(state.session.duePending);
        if (state.session.stage === 'empty') {
            render();
            return;
        }
        startBatch(true);
    }

    function ensureListSwitcher() {
        const container = state.elements.listSwitcher;
        const Switcher = window.VocabListSwitcher;
        if (!container || !Switcher || !state.store) {
            return;
        }

        if (!state.ui.listSwitcher) {
            try {
                state.ui.listSwitcher = new Switcher(state.store);
                state.ui.listSwitcher.render(container);
            } catch (error) {
                console.warn('[VocabSessionView] Failed to initialize wordlist switcher:', error);
                state.ui.listSwitcher = null;
            }
        }

        if (!state.ui.listSwitcherListenerAttached) {
            container.addEventListener('vocabListSwitch', handleListSwitch);
            state.ui.listSwitcherListenerAttached = true;
        }
    }

    function syncListSwitcherFromStore() {
        const switcher = state.ui.listSwitcher;
        if (!switcher || typeof switcher.syncFromStore !== 'function') {
            return false;
        }
        return switcher.syncFromStore();
    }

    function navigateToMoreView() {
        const moreView = document.getElementById('more-view');
        const vocabView = document.getElementById('vocab-view');
        if (window.app && typeof window.app.navigateToView === 'function') {
            try {
                window.app.navigateToView('more');
            } catch (error) {
                console.warn('[VocabSessionView] navigateToView("more") failed:', error);
            }
        }
        if (vocabView) {
            vocabView.classList.remove('active');
            vocabView.setAttribute('hidden', 'hidden');
        }
        if (moreView) {
            moreView.classList.add('active');
            moreView.removeAttribute('hidden');
        }
    }

    function closeMenu() {
        if (!state.elements.menu) {
            return;
        }
        state.menuOpen = false;
        state.elements.menu.setAttribute('hidden', 'hidden');
        switchMenuPanel('main');
        if (state.elements.menuButton) {
            state.elements.menuButton.setAttribute('aria-expanded', 'false');
        }
        if (state.outsideClickHandler) {
            document.removeEventListener('click', state.outsideClickHandler, true);
            state.outsideClickHandler = null;
        }
    }

    function toggleMenu(event) {
        if (!state.elements.menu) {
            return;
        }
        event.stopPropagation();
        state.menuOpen = !state.menuOpen;
        if (state.menuOpen) {
            switchMenuPanel('main');
            state.elements.menu.removeAttribute('hidden');
            state.elements.menuButton.setAttribute('aria-expanded', 'true');
            state.outsideClickHandler = (evt) => {
                if (!state.elements.menu.contains(evt.target) && evt.target !== state.elements.menuButton) {
                    closeMenu();
                }
            };
            document.addEventListener('click', state.outsideClickHandler, true);
        } else {
            closeMenu();
        }
    }

    function switchMenuPanel(panelName) {
        const mainPanel = state.elements.menuPanelMain;
        const listPanel = state.elements.menuPanelLists;
        if (!mainPanel || !listPanel) {
            return;
        }
        if (panelName === 'lists') {
            mainPanel.setAttribute('hidden', 'hidden');
            listPanel.removeAttribute('hidden');
            return;
        }
        listPanel.setAttribute('hidden', 'hidden');
        mainPanel.removeAttribute('hidden');
    }

    function updateSidePanelMode() {
        if (!state.elements.sidePanel) {
            return;
        }
        state.elements.sidePanel.dataset.mobile = state.viewport.isMobile ? 'true' : 'false';
    }

    function triggerCardAction(action) {
        if (!state.elements.sessionCard || !action) {
            return false;
        }
        const trigger = state.elements.sessionCard.querySelector(`[data-action="${action}"]`);
        if (!trigger || trigger.disabled) {
            return false;
        }
        trigger.click();
        return true;
    }

    function triggerPrimaryCardAction() {
        const stage = state.session.stage;
        if (stage === 'feedback') {
            return triggerCardAction('next-word');
        }
        if (stage === 'batch-finished') {
            return triggerCardAction('next-batch') || triggerCardAction('end-session');
        }
        if (stage === 'complete') {
            return triggerCardAction('end-session');
        }
        return false;
    }

    function bindEvents() {
        if (!state.container) {
            return;
        }
        const backButton = state.container.querySelector('[data-action="return-more"]');
        if (backButton && !backButton.dataset.bound) {
            backButton.addEventListener('click', (event) => {
                event.preventDefault();
                navigateToMoreView();
            });
            backButton.dataset.bound = 'true';
        }
        if (state.elements.primaryButton && !state.elements.primaryButton.dataset.bound) {
            state.elements.primaryButton.addEventListener('click', handlePrimaryButtonClick);
            state.elements.primaryButton.dataset.bound = 'true';
        }
        if (state.elements.menuButton && !state.elements.menuButton.dataset.bound) {
            state.elements.menuButton.addEventListener('click', toggleMenu);
            state.elements.menuButton.dataset.bound = 'true';
        }
        if (state.elements.menu && !state.elements.menu.dataset.bound) {
            state.elements.menu.addEventListener('click', (event) => {
                const trigger = event.target.closest('button[data-action]');
                const action = trigger?.dataset?.action;
                if (!action) {
                    return;
                }
                if (action === 'menu-lists') {
                    switchMenuPanel('lists');
                    return;
                }
                if (action === 'menu-back-lists') {
                    switchMenuPanel('main');
                    return;
                }
                const restoreFocus = action === 'menu-view-list' || action === 'menu-settings'
                    ? state.elements.menuButton
                    : null;
                closeMenu();
                if (action === 'menu-view-list') {
                    openListModal(restoreFocus);
                    return;
                }
                if (action === 'menu-import') {
                    handleImportRequest();
                    return;
                }
                if (action === 'menu-export') {
                    handleExportRequest();
                    return;
                }
                if (action === 'menu-settings') {
                    openSettingsModal(restoreFocus);
                }
            });
            state.elements.menu.dataset.bound = 'true';
        }
        if (state.elements.dueBanner && !state.elements.dueBanner.dataset.bound) {
            state.elements.dueBanner.addEventListener('click', (event) => {
                const trigger = event.target.closest('[data-action]');
                const action = trigger?.dataset?.action;
                if (action === 'start-review') {
                    hideDueBanner();
                    startReviewFlow();
                }
            });
            state.elements.dueBanner.dataset.bound = 'true';
        }
        if (state.elements.sidePanel && !state.elements.sidePanel.dataset.bound) {
            state.elements.sidePanel.addEventListener('click', (event) => {
                const trigger = event.target.closest('[data-action]');
                const action = trigger?.dataset?.action;
                if (action === 'toggle-side-panel') {
                    toggleSidePanel(undefined, { manual: true });
                }
                if (action === 'save-note') {
                    event.preventDefault();
                    saveCurrentNote();
                }
            });
            state.elements.sidePanel.dataset.bound = 'true';
        }
        if (!state.keyboardHandler) {
            state.keyboardHandler = (event) => {
                if (event.code === 'Tab' || event.key === 'Tab') {
                    if (isListModalOpen()) {
                        trapModalFocus(event, state.elements.listDialog);
                        return;
                    }
                    if (isSettingsModalOpen()) {
                        trapModalFocus(event, state.elements.settingsDialog);
                        return;
                    }
                }
                const command = KEY_BINDINGS[event.code];
                if (!command) {
                    return;
                }
                if (command === 'escape' && isListModalPending()) {
                    event.preventDefault();
                    closeListModal();
                    return;
                }
                if (isListModalOpen()) {
                    if (command === 'escape') {
                        event.preventDefault();
                        closeListModal();
                    }
                    return;
                }
                if (isSettingsModalOpen()) {
                    if (command === 'escape') {
                        event.preventDefault();
                        closeSettingsModal();
                    }
                    return;
                }
                const activeTag = document.activeElement?.tagName;
                const isFieldActive = ['INPUT', 'TEXTAREA'].includes(activeTag);
                if (isFieldActive && !(command === 'submit' && state.session.stage === 'spelling')) {
                    if (!(command === 'reveal' && state.session.stage === 'recognition')) {
                        return;
                    }
                }
                if (command === 'submit') {
                    if (state.session.stage === 'spelling') {
                        event.preventDefault();
                        submitSpelling();
                        return;
                    }
                    if (triggerPrimaryCardAction()) {
                        event.preventDefault();
                        return;
                    }
                }
                if (command === 'reveal' && state.session.stage === 'recognition') {
                    event.preventDefault();
                    revealMeaning();
                    return;
                }
                if (command === 'escape') {
                    if (state.menuOpen) {
                        event.preventDefault();
                        closeMenu();
                        return;
                    }
                    if (state.viewport.isMobile && state.elements.sidePanel?.dataset.expanded === 'true') {
                        event.preventDefault();
                        toggleSidePanel(false);
                    }
                }
            };
            document.addEventListener('keydown', state.keyboardHandler);
        }
        if (state.elements.sessionCard && !state.elements.sessionCard.dataset.bound) {
            state.elements.sessionCard.addEventListener('click', handleCardAction);
            state.elements.sessionCard.dataset.bound = 'true';
        }
        if (state.elements.listModal && !state.elements.listModal.dataset.bound) {
            state.elements.listModal.addEventListener('click', (event) => {
                const trigger = event.target.closest('[data-action]');
                const action = trigger?.dataset?.action;
                if (!action) {
                    return;
                }
                if (action === 'close-list-modal') {
                    event.preventDefault();
                    closeListModal();
                    return;
                }
                if (action === 'export-current-list') {
                    event.preventDefault();
                    exportCurrentList();
                    return;
                }
                if (action === 'list-page-prev' && state.ui.listBrowserPage > 1) {
                    event.preventDefault();
                    state.ui.listBrowserPage -= 1;
                    renderListBrowser();
                    return;
                }
                if (action === 'list-page-next') {
                    event.preventDefault();
                    state.ui.listBrowserPage += 1;
                    renderListBrowser();
                }
            });
            state.elements.listModal.dataset.bound = 'true';
        }
        if (state.elements.listSearch && !state.elements.listSearch.dataset.bound) {
            state.elements.listSearch.addEventListener('input', (event) => {
                state.ui.listBrowserQuery = event.target.value || '';
                state.ui.listBrowserPage = 1;
                clearListSearchTimer();
                state.ui.listSearchTimer = setTimeout(() => {
                    state.ui.listSearchTimer = null;
                    renderListBrowser();
                }, LIST_SEARCH_DEBOUNCE_MS);
            });
            state.elements.listSearch.dataset.bound = 'true';
        }
        if (state.elements.listLearnedOnly && !state.elements.listLearnedOnly.dataset.bound) {
            state.elements.listLearnedOnly.addEventListener('change', (event) => {
                state.ui.listBrowserLearnedOnly = !!event.target.checked;
                state.ui.listBrowserPage = 1;
                clearListSearchTimer();
                renderListBrowser();
            });
            state.elements.listLearnedOnly.dataset.bound = 'true';
        }
        if (state.elements.importInput && !state.elements.importInput.dataset.bound) {
            state.elements.importInput.addEventListener('change', handleImportInputChange);
            state.elements.importInput.dataset.bound = 'true';
        }
        if (state.elements.settingsForm && !state.elements.settingsForm.dataset.bound) {
            state.elements.settingsForm.addEventListener('submit', handleSettingsSubmit);
            state.elements.settingsForm.addEventListener('input', () => {
                if (state.elements.settingsError) {
                    state.elements.settingsError.textContent = '';
                }
            });
            state.elements.settingsForm.dataset.bound = 'true';
        }
        if (state.elements.settingsModal && !state.elements.settingsModal.dataset.bound) {
            state.elements.settingsModal.addEventListener('click', (event) => {
                const trigger = event.target.closest('[data-action]');
                const action = trigger?.dataset?.action;
                if (!action) {
                    return;
                }
                if (action === 'close-settings' || action === 'cancel-settings') {
                    event.preventDefault();
                    closeSettingsModal();
                }
            });
            state.elements.settingsModal.dataset.bound = 'true';
        }
    }

    function handleImportRequest() {
        if (!state.store || typeof state.store.init !== 'function') {
            showFeedbackMessage('Vocabulary data is not ready yet', 'warning');
            return;
        }
        if (state.ui.importing) {
            return;
        }
        if (state.elements.importInput) {
            state.elements.importInput.value = '';
            state.elements.importInput.click();
        }
    }

    function populateSettingsForm() {
        if (!state.store || !state.elements.settingsFields) {
            return;
        }
        const config = state.store.getConfig ? state.store.getConfig() : {};
        const { dailyNew, reviewLimit, masteryCount, notify } = state.elements.settingsFields;
        if (dailyNew) {
            dailyNew.value = Number(config.dailyNew ?? DEFAULT_BATCH_SIZE);
        }
        if (reviewLimit) {
            reviewLimit.value = Number(config.reviewLimit ?? DEFAULT_BATCH_SIZE);
        }
        if (masteryCount) {
            masteryCount.value = Number(config.masteryCount ?? 4);
        }
        if (notify) {
            notify.checked = Boolean(config.notify !== false);
        }
        if (state.elements.settingsError) {
            state.elements.settingsError.textContent = '';
        }
    }

    function openSettingsModal(restoreFocus = document.activeElement) {
        if (!state.elements.settingsModal) {
            showFeedbackMessage('Settings panel is not loaded', 'warning');
            return;
        }
        let restoreTarget = restoreFocus;
        if ((isListModalOpen() || isListModalPending()) && state.elements.listDialog?.contains(restoreFocus)) {
            restoreTarget = state.ui.listRestoreFocus;
        } else if (isSettingsModalOpen() && state.elements.settingsDialog?.contains(restoreFocus)) {
            restoreTarget = state.ui.settingsRestoreFocus;
        }
        closeListModal(false);
        closeSettingsModal(false);
        populateSettingsForm();
        state.ui.modalEpoch += 1;
        state.ui.modalOwner = 'settings';
        state.ui.settingsRestoreFocus = restoreTarget || state.elements.menuButton;
        state.ui.settingsSaveToken += 1;
        state.elements.settingsModal.removeAttribute('hidden');
        state.elements.settingsModal.dataset.open = 'true';
        const focusTarget = state.elements.settingsDialog?.querySelector('input, button, select, textarea');
        if (focusTarget && typeof focusTarget.focus === 'function') {
            focusTarget.focus();
        }
    }

    function closeSettingsModal(restoreFocus = true) {
        const ownsModal = state.ui.modalOwner === 'settings';
        const previousFocus = state.ui.settingsRestoreFocus;
        state.ui.settingsSaveToken += 1;
        state.ui.modalEpoch += 1;
        if (ownsModal) {
            state.ui.modalOwner = null;
        }
        if (!state.elements.settingsModal) {
            return;
        }
        state.elements.settingsModal.setAttribute('hidden', 'hidden');
        state.elements.settingsModal.dataset.open = 'false';
        if (state.elements.settingsError) {
            state.elements.settingsError.textContent = '';
        }
        if (ownsModal && restoreFocus) {
            focusElement(previousFocus);
        }
        state.ui.settingsRestoreFocus = null;
    }

    async function handleSettingsSubmit(event) {
        event.preventDefault();
        if (!state.store || typeof state.store.setConfig !== 'function') {
            showFeedbackMessage('Vocabulary storage is not ready', 'error');
            return;
        }
        const form = event.currentTarget;
        const formData = new FormData(form);
        const daily = Number(formData.get('dailyNew'));
        const review = Number(formData.get('reviewLimit'));
        const mastery = Number(formData.get('masteryCount'));
        const notify = formData.get('notify') != null;

        const dailyNew = clampNumber(daily, CONFIG_LIMITS.dailyNew.min, CONFIG_LIMITS.dailyNew.max);
        const reviewLimit = clampNumber(review, CONFIG_LIMITS.reviewLimit.min, CONFIG_LIMITS.reviewLimit.max);
        const masteryCount = clampNumber(mastery, CONFIG_LIMITS.masteryCount.min, CONFIG_LIMITS.masteryCount.max);

        if (dailyNew === null || reviewLimit === null || masteryCount === null) {
            if (state.elements.settingsError) {
                state.elements.settingsError.textContent = 'Please enter values within the valid numeric range.';
            }
            showFeedbackMessage('Please enter values within the valid numeric range', 'warning');
            return;
        }

        const saveToken = ++state.ui.settingsSaveToken;
        const modalToken = state.ui.modalEpoch;
        try {
            const commit = state.ui.settingsSaveTail.then(
                () => state.store.setConfig({ dailyNew, reviewLimit, masteryCount, notify }),
                () => state.store.setConfig({ dailyNew, reviewLimit, masteryCount, notify })
            );
            state.ui.settingsSaveTail = commit.catch(() => undefined);
            await commit;
            if (saveToken !== state.ui.settingsSaveToken
                || modalToken !== state.ui.modalEpoch
                || state.ui.modalOwner !== 'settings') {
                return;
            }
            state.session.batchSize = Math.max(1, Math.min(reviewLimit, DEFAULT_BATCH_SIZE));
            closeSettingsModal();
            refreshDashboard();
            render();
            showFeedbackMessage('Study settings updated', 'success');
        } catch (error) {
            if (saveToken !== state.ui.settingsSaveToken
                || modalToken !== state.ui.modalEpoch
                || state.ui.modalOwner !== 'settings') {
                return;
            }
            console.error('[VocabSessionView] Failed to save settings:', error);
            if (state.elements.settingsError) {
                state.elements.settingsError.textContent = error.message || 'Save failed. Please try again later.';
            }
            showFeedbackMessage(`Save failed: ${error.message || error}`, 'error');
        }
    }

    async function performImport(file) {
        if (!file || state.ui.importing) {
            return;
        }
        const io = window.VocabDataIO;
        if (!io || typeof io.importWordList !== 'function') {
            showFeedbackMessage('Import module not found. Please refresh and try again.', 'error');
            return;
        }
        try {
            state.ui.importing = true;
            await state.store.init();
            const payload = await io.importWordList(file);
            const result = Array.isArray(payload)
                ? { type: 'wordlist', entries: payload, meta: { category: 'external' } }
                : (payload || {});
            const entries = Array.isArray(result.entries) ? result.entries : [];
            if (!entries.length) {
                showFeedbackMessage('No valid vocabulary entries found in file', 'warning');
                return;
            }
            const meta = result.meta || {};
            const sourceLabel = typeof meta.name === 'string' && meta.name.trim()
                ? meta.name.trim()
                : (typeof meta.source === 'string' && meta.source.trim() ? meta.source.trim() : '');
            if (result.type === 'progress') {
                await state.store.replaceProgress(
                    entries,
                    meta.config && typeof meta.config === 'object' ? meta.config : {},
                    typeof meta.listId === 'string' ? meta.listId : null
                );
                syncListSwitcherFromStore();
                const latestConfig = state.store.getConfig();
                const limit = Number(latestConfig?.reviewLimit);
                if (Number.isFinite(limit) && limit > 0) {
                    state.session.batchSize = Math.max(1, Math.min(limit, DEFAULT_BATCH_SIZE));
                }
                resetSessionState();
                prepareSessionQueue();
                refreshDashboard();
                if (state.session.stage !== 'empty') {
                    startBatch(true);
                } else {
                    render();
                }
                const categoryLabel = meta.category === 'user' ? 'Custom backup' : 'Study backup';
                const suffix = sourceLabel ? ` "${sourceLabel}"` : '';
                showFeedbackMessage(`${categoryLabel}${suffix} imported: synced ${entries.length} entries`, 'success');
                return;
            }
            const mergeResult = await state.store.mergeWords(entries);
            const insertedCount = Number(mergeResult && mergeResult.addedCount) || 0;
            const updatedCount = Number(mergeResult && mergeResult.updatedCount) || 0;
            if (!insertedCount && !updatedCount) {
                showFeedbackMessage('All entries already exist; nothing to update', 'info');
                return;
            }
            const categoryLabel = meta.category === 'user' ? 'Custom wordlist' : 'External wordlist';
            const suffix = sourceLabel ? ` "${sourceLabel}"` : '';
            showFeedbackMessage(`${categoryLabel}${suffix} imported: ${insertedCount} added, ${updatedCount} updated`, 'success');
            refreshDashboard();
            if (state.session.stage === 'empty' || state.session.stage === 'loading') {
                prepareSessionQueue();
                if (state.session.stage !== 'empty') {
                    startBatch(true);
                } else {
                    render();
                }
            } else {
                render();
            }
        } catch (error) {
            console.error('[VocabSessionView] Import failed:', error);
            showFeedbackMessage(`Import failed: ${error.message || error}`, 'error');
        } finally {
            state.ui.importing = false;
        }
    }

    function handleImportInputChange(event) {
        const input = event.currentTarget;
        const [file] = input.files || [];
        input.value = '';
        if (file) {
            performImport(file);
        }
    }

    async function handleExportRequest() {
        if (!state.store || typeof state.store.init !== 'function') {
            showFeedbackMessage('Vocabulary data is not loaded yet', 'warning');
            return;
        }
        if (state.ui.exporting) {
            return;
        }
        const io = window.VocabDataIO;
        if (!io || typeof io.exportProgress !== 'function') {
            showFeedbackMessage('Export module is not loaded', 'error');
            return;
        }
        try {
            state.ui.exporting = true;
            await state.store.init();
            const blob = await io.exportProgress(state.store.getWords());
            const filename = `vocab-progress-${formatTimestamp()}.json`;
            triggerDownload(blob, filename);
            showFeedbackMessage('Vocabulary progress exported', 'success');
        } catch (error) {
            console.error('[VocabSessionView] Export failed:', error);
            showFeedbackMessage(`Export failed: ${error.message || error}`, 'error');
        } finally {
            state.ui.exporting = false;
        }
    }

    function handlePrimaryButtonClick(event) {
        event.preventDefault();
        const intent = event.currentTarget?.dataset?.intent || 'review';
        if (intent === 'import') {
            handleImportRequest();
            return;
        }
        if (intent === 'new') {
            startReviewFlow({ preferNew: true });
            return;
        }
        startReviewFlow();
    }

    function hideDueBanner() {
        if (!state.elements.dueBanner) {
            return;
        }
        state.elements.dueBanner.setAttribute('hidden', 'hidden');
    }

    function showDueBanner(count) {
        if (!state.elements.dueBanner || !state.elements.dueText) {
            return;
        }
        if (count <= 0) {
            hideDueBanner();
            return;
        }
        state.elements.dueText.textContent = `You have ${count} words due for review. We recommend reviewing first.`;
        state.elements.dueBanner.removeAttribute('hidden');
    }

    function setSidePanelExpanded(expanded) {
        if (!state.elements.sidePanel) {
            return;
        }
        const isExpanded = !!expanded;
        state.elements.sidePanel.dataset.expanded = isExpanded ? 'true' : 'false';
        if (state.elements.root) {
            state.elements.root.dataset.sidePanel = isExpanded ? 'visible' : 'hidden';
        }
        if (isExpanded) {
            state.elements.sidePanel.removeAttribute('hidden');
        } else {
            state.elements.sidePanel.setAttribute('hidden', 'hidden');
        }
        const toggleButton = state.elements.sidePanel.querySelector('[data-action="toggle-side-panel"]');
        if (toggleButton) {
            toggleButton.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');
        }
        if (state.elements.sideSurface) {
            if (isExpanded) {
                state.elements.sideSurface.removeAttribute('hidden');
            } else {
                state.elements.sideSurface.setAttribute('hidden', 'hidden');
            }
        }
    }

    function toggleSidePanel(forceState, options = {}) {
        if (!state.elements.sidePanel) {
            return;
        }
        const expanded = typeof forceState === 'boolean'
            ? forceState
            : state.elements.sidePanel.dataset.expanded !== 'true';
        if (options.manual) {
            state.ui.sidePanelManual = expanded;
        }
        setSidePanelExpanded(expanded);
    }

    function syncSidePanelVisibility() {
        if (!state.elements.sidePanel) {
            return;
        }
        const manualPreference = state.ui.sidePanelManual;
        let shouldShow;
        if (typeof manualPreference === 'boolean') {
            shouldShow = manualPreference;
        } else {
            const stage = state.session.stage;
            const hasWord = !!state.session.currentWord;
            shouldShow = (stage === 'feedback' && hasWord) || state.session.meaningVisible;
        }
        setSidePanelExpanded(shouldShow);
    }

    function announce(message) {
        if (!state.elements.liveRegion) {
            return;
        }
        state.elements.liveRegion.textContent = '';
        window.setTimeout(() => {
            state.elements.liveRegion.textContent = message;
        }, 32);
    }

    function computeStats() {
        if (!state.store) {
            return null;
        }
        const words = state.store.getWords();
        const config = state.store.getConfig();
        const due = state.store.getDueWords(new Date());
        const newCandidates = words.filter((word) => !word.lastReviewed || !word.nextReview);
        return {
            totalWords: words.length,
            dueCount: due.length,
            masteredCount: words.filter((word) => Number(word.correctCount) >= Number(config.masteryCount || 4)).length,
            dailyNew: Number(config.dailyNew) || 0,
            reviewLimit: Number(config.reviewLimit) || 0,
            newCandidateCount: newCandidates.length
        };
    }

    function updateProgressStats() {
        if (!state.elements.progressStats) {
            return;
        }
        const stats = state.session.progress;
        const total = stats.total || 0;
        const accuracy = total ? Math.round((stats.correct / total) * 100) : 0;
        const chips = state.elements.progressStats.querySelectorAll('[data-chip]');
        chips.forEach((chip) => {
            const key = chip.dataset.chip;
            if (key === 'new') {
                chip.textContent = `New ${state.session.newTotal}`;
            } else if (key === 'review') {
                chip.textContent = `Review ${state.session.dueTotal}`;
            } else if (key === 'accuracy') {
                chip.textContent = `Accuracy ${accuracy}%`;
            }
        });
        if (state.elements.progressBar) {
            const percent = total ? Math.round((stats.completed / total) * 100) : 0;
            state.elements.progressBar.style.width = `${percent}%`;
            const container = state.elements.progressBar.closest('.vocab-progress');
            if (container) {
                container.setAttribute('aria-valuenow', String(percent));
            }
        }
    }

    function updatePrimaryAction() {
        const button = state.elements.primaryButton;
        if (!button) {
            return;
        }
        const stats = computeStats();
        let intent = 'import';
        let label = 'Import Wordlist';
        if (stats) {
            if (stats.dueCount > 0) {
                intent = 'review';
                label = `Start Review (${stats.dueCount})`;
            } else if (stats.newCandidateCount > 0) {
                const limit = stats.dailyNew > 0 ? stats.dailyNew : stats.newCandidateCount;
                const displayCount = Math.min(stats.newCandidateCount, limit);
                intent = 'new';
                label = `Learn New (${displayCount})`;
            }
        }
        button.dataset.intent = intent;
        button.textContent = label;
        button.classList.remove('btn-primary', 'btn-outline');
        if (intent === 'import') {
            button.classList.add('btn-outline');
        } else {
            button.classList.add('btn-primary');
        }
    }

    function updateBottomBar() {
        const bar = state.elements.bottomBar;
        const spacer = state.elements.bottomSpacer;
        const actions = state.elements.bottomActions;
        if (!bar || !actions) {
            return;
        }
        const showBar = state.session.stage === 'spelling';
        if (showBar) {
            bar.removeAttribute('hidden');
            if (spacer) {
                spacer.removeAttribute('hidden');
            }
        } else {
            bar.setAttribute('hidden', 'hidden');
            if (spacer) {
                spacer.setAttribute('hidden', 'hidden');
            }
        }
        const buttons = actions.querySelectorAll('button[data-result]');
        buttons.forEach((button) => {
            if (showBar) {
                button.removeAttribute('disabled');
            } else {
                button.setAttribute('disabled', 'disabled');
            }
        });
    }

    function updateSidePanelContent(word) {
        if (!state.elements.sideBody) {
            return;
        }
        const meaning = state.elements.sideBody.querySelector('[data-field="meaning"]');
        const example = state.elements.sideBody.querySelector('[data-field="example"]');
        const meta = state.elements.sideBody.querySelector('[data-field="meta"]');
        const noteInput = state.elements.sideBody.querySelector('[data-field="note"]');
        const noteStatus = state.elements.sideBody.querySelector('[data-field="note-status"]');
        if (!word) {
            meaning.textContent = '—';
            example.textContent = 'No word selected';
            meta.textContent = 'No information available';
            if (noteInput) {
                noteInput.value = '';
            }
            if (noteStatus) {
                noteStatus.textContent = '';
            }
            return;
        }
        meaning.textContent = word.meaning || '—';
        example.textContent = word.example || 'No example yet';
        meta.textContent = word.source || 'Built-in IELTS Core Wordlist';
        if (noteInput) {
            noteInput.value = word.note || '';
        }
        if (noteStatus) {
            noteStatus.textContent = '';
        }
    }

    function escapeHtml(value) {
        if (value == null) {
            return '';
        }
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function normalizePhoneticValue(value) {
        if (typeof value !== 'string') {
            return '';
        }
        return value.trim().replace(/^\/+|\/+$/g, '').trim();
    }

    function formatDateTime(value) {
        if (!value) {
            return '-';
        }
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) {
            return '-';
        }
        return date.toLocaleString();
    }

    function getActiveListLabel() {
        if (!state.store || typeof state.store.getActiveListId !== 'function') {
            return 'Current Wordlist';
        }
        const listId = state.store.getActiveListId();
        const lists = state.store.VOCAB_LISTS || {};
        return lists[listId]?.name || 'Current Wordlist';
    }

    function getWordStatus(word, config) {
        const masteredTarget = Number(config?.masteryCount || 4);
        const correctCount = Number(word?.correctCount || 0);
        if (word?.nextReview) {
            const next = new Date(word.nextReview);
            if (!Number.isNaN(next.getTime()) && next <= new Date()) {
                return { label: 'Due', tone: 'due' };
            }
        }
        if (correctCount >= masteredTarget) {
            return { label: 'Mastered', tone: 'mastered' };
        }
        if (word?.nextReview) {
            return { label: 'Learning', tone: 'reviewing' };
        }
        if (word?.lastReviewed || correctCount > 0) {
            return { label: 'Learning', tone: 'reviewing' };
        }
        return { label: 'New', tone: 'new' };
    }

    function isLearnedWord(word) {
        return Boolean(word?.lastReviewed || word?.nextReview || Number(word?.correctCount || 0) > 0);
    }

    function analyzeListWords() {
        const words = state.store && typeof state.store.getWords === 'function'
            ? state.store.getWords()
            : [];
        const config = state.store && typeof state.store.getConfig === 'function'
            ? state.store.getConfig()
            : {};
        const query = state.ui.listBrowserQuery.trim().toLowerCase();
        const learnedOnly = state.ui.listBrowserLearnedOnly;
        const visible = [];
        let learnedCount = 0;
        let masteredCount = 0;
        let dueCount = 0;
        const masteryTarget = Number(config.masteryCount || 4);
        words.forEach((word) => {
            if (!word || typeof word.word !== 'string') {
                return;
            }
            const learned = isLearnedWord(word);
            const status = getWordStatus(word, config);
            if (learned) {
                learnedCount += 1;
            }
            if (Number(word.correctCount || 0) >= masteryTarget) {
                masteredCount += 1;
            }
            if (status.tone === 'due') {
                dueCount += 1;
            }
            if (learnedOnly && !learned) {
                return;
            }
            const haystack = [
                word.word,
                word.meaning,
                word.example,
                word.note,
                word.source
            ].map((value) => String(value || '').toLowerCase()).join('\n');
            if (!query || haystack.includes(query)) {
                visible.push({ word, status });
            }
        });
        return { words, visible, learnedCount, masteredCount, dueCount };
    }

    function renderListBrowser() {
        if (!state.elements.listBody || !state.store) {
            return;
        }
        const analysis = analyzeListWords();
        const totalPages = Math.max(1, Math.ceil(analysis.visible.length / LIST_PAGE_SIZE));
        state.ui.listBrowserPage = Math.min(totalPages, Math.max(1, state.ui.listBrowserPage));
        const pageStart = (state.ui.listBrowserPage - 1) * LIST_PAGE_SIZE;
        const pageWords = analysis.visible.slice(pageStart, pageStart + LIST_PAGE_SIZE);

        if (state.elements.listSubtitle) {
            state.elements.listSubtitle.textContent = `${getActiveListLabel()} · ${analysis.words.length} words total`;
        }
        if (state.elements.listStats) {
            state.elements.listStats.innerHTML = `
                <span>Learned ${analysis.learnedCount}</span>
                <span>Due ${analysis.dueCount}</span>
                <span>Mastered ${analysis.masteredCount}</span>
                <span>Showing ${analysis.visible.length}</span>
            `;
        }

        if (!analysis.visible.length) {
            state.elements.listBody.innerHTML = '<div class="vocab-list-empty">No matching entries found</div>';
            return;
        }

        const rows = pageWords.map(({ word, status }, index) => `
                <tr>
                    <td>${pageStart + index + 1}</td>
                    <td><strong>${escapeHtml(word.word)}</strong></td>
                    <td>${escapeHtml(word.meaning || '-')}</td>
                    <td><span class="vocab-list-status vocab-list-status--${status.tone}">${status.label}</span></td>
                    <td>${Number(word.correctCount || 0)}</td>
                    <td>${formatDateTime(word.lastReviewed)}</td>
                    <td>${formatDateTime(word.nextReview)}</td>
                    <td>${escapeHtml(word.note || word.source || '-')}</td>
                </tr>
            `).join('');
        state.elements.listBody.innerHTML = `
            <div class="vocab-list-table-wrap">
                <table class="vocab-list-table">
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Word</th>
                            <th>Meaning</th>
                            <th>Status</th>
                            <th>Correct</th>
                            <th>Last Reviewed</th>
                            <th>Next Review</th>
                            <th>Notes / Source</th>
                        </tr>
                    </thead>
                    <tbody>${rows}</tbody>
                </table>
            </div>
            ${totalPages > 1 ? `
                <div class="vocab-list-pagination" aria-label="Wordlist pagination">
                    <button class="btn btn-icon" type="button" data-action="list-page-prev" aria-label="Previous page" ${state.ui.listBrowserPage === 1 ? 'disabled' : ''}>‹</button>
                    <span>Page ${state.ui.listBrowserPage} / ${totalPages}</span>
                    <button class="btn btn-icon" type="button" data-action="list-page-next" aria-label="Next page" ${state.ui.listBrowserPage === totalPages ? 'disabled' : ''}>›</button>
                </div>
            ` : ''}
        `;
    }

    async function openListModal(restoreFocus = document.activeElement) {
        if (!state.store || typeof state.store.init !== 'function') {
            showFeedbackMessage('Vocabulary data is not ready yet', 'warning');
            return;
        }
        let restoreTarget = restoreFocus;
        if (isSettingsModalOpen() && state.elements.settingsDialog?.contains(restoreFocus)) {
            restoreTarget = state.ui.settingsRestoreFocus;
        } else if ((isListModalOpen() || isListModalPending()) && state.elements.listDialog?.contains(restoreFocus)) {
            restoreTarget = state.ui.listRestoreFocus;
        }
        closeSettingsModal(false);
        closeListModal(false);
        const openToken = ++state.ui.modalEpoch;
        state.ui.modalOwner = 'list-pending';
        state.ui.listRestoreFocus = restoreTarget || state.elements.menuButton;
        try {
            await state.store.init();
        } catch (error) {
            if (openToken !== state.ui.modalEpoch || state.ui.modalOwner !== 'list-pending') {
                return;
            }
            console.error('[VocabSessionView] Failed to load wordlist:', error);
            showFeedbackMessage('Failed to load wordlist. Please refresh and try again.', 'error');
            closeListModal();
            return;
        }
        if (openToken !== state.ui.modalEpoch || state.ui.modalOwner !== 'list-pending') {
            return;
        }
        if (!state.elements.listModal) {
            showFeedbackMessage('Wordlist panel is not loaded', 'warning');
            closeListModal();
            return;
        }
        state.ui.modalOwner = 'list';
        state.ui.listBrowserPage = 1;
        state.elements.listModal.removeAttribute('hidden');
        state.elements.listModal.dataset.open = 'true';
        if (state.elements.listSearch) {
            state.elements.listSearch.value = state.ui.listBrowserQuery;
        }
        if (state.elements.listLearnedOnly) {
            state.elements.listLearnedOnly.checked = state.ui.listBrowserLearnedOnly;
        }
        renderListBrowser();
        if (state.elements.listSearch && typeof state.elements.listSearch.focus === 'function') {
            state.elements.listSearch.focus();
        }
    }

    function closeListModal(restoreFocus = true) {
        const ownsModal = state.ui.modalOwner === 'list' || state.ui.modalOwner === 'list-pending';
        const previousFocus = state.ui.listRestoreFocus;
        clearListSearchTimer();
        state.ui.modalEpoch += 1;
        if (ownsModal) {
            state.ui.modalOwner = null;
        }
        if (!state.elements.listModal) {
            return;
        }
        state.elements.listModal.setAttribute('hidden', 'hidden');
        state.elements.listModal.dataset.open = 'false';
        if (ownsModal && restoreFocus) {
            focusElement(previousFocus);
        }
        state.ui.listRestoreFocus = null;
    }

    function exportCurrentList() {
        if (!state.store || typeof state.store.getWords !== 'function') {
            showFeedbackMessage('Vocabulary data is not loaded yet', 'warning');
            return;
        }
        const entries = state.store.getWords().map((word) => {
            const entry = {
                word: String(word?.word || '').trim(),
                meaning: String(word?.meaning || '').trim(),
                example: String(word?.example || '').trim()
            };
            const phonetic = normalizePhoneticValue(word?.phonetic);
            if (phonetic) {
                entry.phonetic = phonetic;
            }
            if (typeof word?.freq === 'number' && Number.isFinite(word.freq)) {
                entry.freq = word.freq;
            }
            return entry;
        });
        const payload = {
            type: 'wordlist',
            exportedAt: new Date().toISOString(),
            listId: state.store.getActiveListId ? state.store.getActiveListId() : null,
            name: getActiveListLabel(),
            category: 'external',
            entries
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        triggerDownload(blob, `vocab-list-${formatTimestamp()}.json`);
        showFeedbackMessage('Shareable wordlist exported', 'success');
    }

    function buildFeedbackSummary(status, word) {
        const nextReview = word.nextReview ? new Date(word.nextReview).toLocaleString() : 'Scheduled later';
        if (status === 'correct') {
            return {
                title: 'Great job!',
                message: `Next review scheduled for ${nextReview}.`
            };
        }
        if (status === 'near') {
            return {
                title: 'Almost there',
                message: `Close spelling: ${word.word}`
            };
        }
        return {
            title: 'Keep going',
            message: `Correct spelling: ${word.word}`
        };
    }

    function handleCardAction(event) {
        if (isSettingsModalOpen() || isListModalOpen()) {
            return;
        }
        const trigger = event.target.closest('[data-action]');
        const action = trigger?.dataset?.action;
        if (!action) {
            return;
        }
        event.preventDefault();
        if (action === 'reveal-meaning') {
            revealMeaning();
            return;
        }
        if (action === 'recognize-easy') {
            state.session.recognitionQuality = 'easy';
            state.session.stage = 'spelling';
            state.session.meaningVisible = false;
            state.session.spellingAttempts = 0;
            state.session.typedAnswer = '';
            state.ui.sidePanelManual = null;
            render();
            return;
        }
        if (action === 'recognize-good') {
            state.session.recognitionQuality = 'good';
            state.session.stage = 'spelling';
            state.session.meaningVisible = false;
            state.session.spellingAttempts = 0;
            state.session.typedAnswer = '';
            state.ui.sidePanelManual = null;
            render();
            return;
        }
        if (action === 'recognize-hard') {
            state.session.recognitionQuality = 'hard';
            state.session.stage = 'spelling';
            state.session.meaningVisible = false;
            state.session.spellingAttempts = 0;
            state.session.typedAnswer = '';
            state.ui.sidePanelManual = null;
            render();
            return;
        }
        if (action === 'submit-spelling') {
            submitSpelling();
            return;
        }
        if (action === 'skip-spelling') {
            // Skip spelling and apply skip penalty
            applyResult(null, { skipped: true });
            return;
        }
        if (action === 'next-word') {
            moveToNextWord();
            return;
        }
        if (action === 'rate-easy') {
            rateAndContinue('easy');
            return;
        }
        if (action === 'rate-good') {
            rateAndContinue('good');
            return;
        }
        if (action === 'rate-hard') {
            rateAndContinue('hard');
            return;
        }
        if (action === 'next-batch') {
            startBatch(true);
            return;
        }
        if (action === 'end-session') {
            endCurrentSession();
            return;
        }
        if (action === 'empty-import') {
            handleImportRequest();
            return;
        }
        if (action === 'empty-new') {
            startReviewFlow({ preferNew: true });
            return;
        }
    }

    function revealMeaning() {
        state.session.meaningVisible = !state.session.meaningVisible;
        state.ui.sidePanelManual = null;
        render();
    }

    function levenshteinDistance(a, b) {
        const s = (a || '').toLowerCase().trim();
        const t = (b || '').toLowerCase().trim();
        if (!s.length) {
            return t.length;
        }
        if (!t.length) {
            return s.length;
        }
        const costs = Array(t.length + 1).fill(0);
        for (let j = 0; j <= t.length; j += 1) {
            costs[j] = j;
        }
        for (let i = 1; i <= s.length; i += 1) {
            let lastValue = i - 1;
            costs[0] = i;
            for (let j = 1; j <= t.length; j += 1) {
                const newValue = Math.min(
                    costs[j] + 1,
                    costs[j - 1] + 1,
                    lastValue + (s[i - 1] === t[j - 1] ? 0 : 1)
                );
                lastValue = costs[j];
                costs[j] = newValue;
            }
        }
        return costs[t.length];
    }

    function evaluateAnswer(input, word) {
        const normalizedAnswer = (input || '').trim();
        const normalizedWord = (word.word || '').trim();
        if (!normalizedWord) {
            return { status: 'wrong', quality: 'wrong', distance: 0 };
        }
        if (!normalizedAnswer) {
            return { status: 'wrong', quality: 'wrong', distance: normalizedWord.length };
        }
        if (normalizedAnswer.toLowerCase() === normalizedWord.toLowerCase()) {
            return { status: 'correct', quality: 'good', distance: 0 };
        }
        const distance = levenshteinDistance(normalizedAnswer, normalizedWord);
        if (distance <= 1) {
            return { status: 'near', quality: 'hard', distance };
        }
        return { status: 'wrong', quality: 'wrong', distance };
    }

    function scheduleNear(word, now) {
        const scheduler = state.scheduler;
        const baseBox = Number(word.box) || (scheduler ? scheduler.MIN_BOX : 1);
        const nextReview = scheduler && typeof scheduler.calculateNextReview === 'function'
            ? scheduler.calculateNextReview(baseBox, now)
            : new Date(now.getTime() + 3 * 60 * 60 * 1000);
        const delta = Math.max(10 * 60 * 1000, Math.floor((nextReview.getTime() - now.getTime()) / 2));
        return {
            box: baseBox,
            correctCount: Number(word.correctCount) || 0,
            lastReviewed: now.toISOString(),
            nextReview: new Date(now.getTime() + delta).toISOString()
        };
    }

    function submitSpelling() {
        const card = state.elements.sessionCard;
        if (!card) {
            return;
        }
        const input = card.querySelector('input[name="answer"]');
        if (!input) {
            return;
        }
        const answer = input.value.trim();
        const word = state.session.currentWord;
        
        if (!answer) {
            return;
        }
        
        state.session.typedAnswer = answer;
        
        // Check spelling accuracy
        const isCorrect = answer.toLowerCase() === word.word.toLowerCase();
        
        if (isCorrect) {
            // Spelling correct; use recognition quality
            const recognitionQuality = state.session.recognitionQuality || 'good';
            applyResult(recognitionQuality, { answer, spellingCorrect: true });
            return;
        }
        
        // Incorrect spelling; increment attempts
        state.session.spellingAttempts = (state.session.spellingAttempts || 0) + 1;
        const maxAttempts = 3;
        
        if (state.session.spellingAttempts >= maxAttempts) {
            // Maximum attempts reached; mark as wrong
            applyResult('wrong', { answer, spellingCorrect: false, attemptsExhausted: true });
            return;
        }
        
        // Remaining attempts available; re-render
        state.session.typedAnswer = '';
        render();
        
        // Show warning toast
        if (typeof window.showToast === 'function') {
            window.showToast(`Incorrect spelling; ${maxAttempts - state.session.spellingAttempts} attempt(s) left`, 'warning');
        }
    }

    async function applyResult(qualityOrStatus, options = {}) {
        const session = state.session;
        const word = session.currentWord;
        if (!word || !state.store || !state.scheduler) {
            return;
        }
        if (session.stage !== 'spelling' && !options.skipped) {
            return;
        }
        const now = new Date();
        
        // Base quality rating (from recognition step)
        const recognitionQuality = session.recognitionQuality || 'good';
        const spellingAttempts = session.spellingAttempts || 0;
        const skipped = options.skipped || false;
        const isIntraReview = word.__intraReview === true;
        const cycleType = word.__cycleType || 'normal';
        
        // Determine final quality (accounting for spelling mistakes)
        let finalQuality = recognitionQuality;
        if (qualityOrStatus === 'wrong' || options.attemptsExhausted || skipped) {
            // Spelling failure and skips must be treated as forgotten so correct counts and intervals do not increase.
            finalQuality = 'wrong';
        } else if (spellingAttempts >= 2) {
            finalQuality = 'hard'; // Multiple spelling errors count as hard
        } else if (spellingAttempts === 1 && recognitionQuality === 'easy') {
            finalQuality = 'good'; // Downgrade easy with one spelling mistake to good
        }
        
        // Handle new word or intra-session cycle
        let patch;
        if (!word.easeFactor) {
            // Establish initial EF for new words; forgotten items also run failure scheduling so review is recorded.
            const initialQuality = finalQuality === 'wrong' ? 'hard' : finalQuality;
            patch = state.scheduler.setInitialEaseFactor(word, initialQuality);
            if (finalQuality === 'wrong') {
                patch = state.scheduler.scheduleAfterResult(patch, 'wrong', now);
            }
        } else if (isIntraReview) {
            // Intra-session cycle: adjust ease factor
            patch = state.scheduler.adjustIntraCycleEF(
                word,
                finalQuality === 'wrong' ? 'hard' : finalQuality
            );
        } else {
            // Normal review: use standard SM-2 scheduling
            patch = state.scheduler.scheduleAfterResult(word, finalQuality, now);
        }
        
        // Decide whether to continue intra-session cycling or schedule verification
        const intraCycles = patch.intraCycles || 0;
        const maxCycles = state.scheduler.SM2_CONSTANTS.MAX_INTRA_CYCLES;
        
        let needsContinueIntra = false;
        let needsEasyVerification = false;
        
        if (cycleType === 'easy_verification') {
            // Easy verification stage
            if (finalQuality === 'easy') {
                // Verification passed; graduate into main review queue
                patch = state.scheduler.scheduleAfterResult(patch, 'easy', now);
            } else {
                // Verification failed; re-enter intra-session cycle
                patch.intraCycles = 1;
                needsContinueIntra = true;
            }
        } else if (!isIntraReview) {
            // First encounter
            if (finalQuality === 'easy') {
                // Easy graduates straight into review queue without verification
                patch = state.scheduler.scheduleAfterResult(patch, 'easy', now);
            } else if (finalQuality === 'good' || finalQuality === 'hard') {
                // Good/hard enters intra-session cycle
                needsContinueIntra = true;
            }
        } else {
            // Inside intra-session cycle
            if (finalQuality === 'easy') {
                // Any easy inside cycle requires verification
                needsEasyVerification = true;
                patch.intraCycles = 0; // Reset cycle count
            } else if (intraCycles < maxCycles) {
                // Continue cycling on good/hard
                needsContinueIntra = true;
            } else {
                // Max cycles reached; force graduation
                patch = state.scheduler.scheduleAfterResult(patch, finalQuality, now);
            }
        }
        
        // Schedule follow-up intra-session review
        if (needsEasyVerification) {
            scheduleIntraReview(patch, 'easy_verification');
        } else if (needsContinueIntra) {
            scheduleIntraReview(patch, 'normal');
        }
        
        // Persist to database (unless temporary intra-session state)
        const shouldSave = !needsContinueIntra && !needsEasyVerification;
        let updated = patch;
        
        if (shouldSave) {
            updated = await state.store.updateWord(word.id, patch) || patch;
        }
        
        session.currentWord = updated;
        session.lastAnswer = {
            recognitionQuality,
            spellingAttempts,
            spellingCorrect: spellingAttempts === 0 && !skipped,
            typed: options.answer ?? session.typedAnswer,
            skipped,
            finalQuality,
            isIntraReview,
            cycleType,
            intraCycles,
            needsContinueIntra,
            needsEasyVerification,
            saved: shouldSave
        };
        session.stage = 'feedback';
        session.meaningVisible = true;
        state.ui.sidePanelManual = null;
        session.typedAnswer = '';
        
        // Update stats (only finalized items count)
        if (shouldSave) {
            if (finalQuality === 'wrong') {
                session.progress.wrong += 1;
            } else if (finalQuality === 'hard' || spellingAttempts > 0) {
                session.progress.near += 1;
            } else {
                session.progress.correct += 1;
            }
            session.progress.completed += 1;
        }
        
        render();
    }

    function scheduleIntraReview(word, cycleType = 'normal') {
        let insertPosition;
        
        if (cycleType === 'easy_verification') {
            // Easy verification: insert at position 20-30
            insertPosition = Math.min(
                state.session.activeQueue.length,
                Math.floor(Math.random() * 11) + 20  // Random 20-30
            );
        } else {
            // Normal intra-session cycle: insert at position 3-8
            insertPosition = Math.min(
                state.session.activeQueue.length,
                Math.floor(Math.random() * 6) + 3  // Random 3-8
            );
        }
        
        const clone = {
            ...word,
            __intraReview: true,
            __cycleType: cycleType,
            __insertedAt: Date.now()
        };
        
        state.session.activeQueue.splice(insertPosition, 0, clone);
    }

    function requeueForRetry(word, status) {
        // Requeue missed word at the end of the active queue for same-day retry
        const clone = { ...word, __retry: true };
        clone.__retryDue = Date.now() + (RETRY_DELAYS[status] || RETRY_DELAYS.wrong);
        state.session.activeQueue.push(clone);
    }

    async function rateAndContinue(quality) {
        const session = state.session;
        const word = session.currentWord;
        if (!word || session.stage !== 'feedback') {
            return;
        }
        
        // Update schedule if the user changes their rating
        if (session.lastAnswer && session.lastAnswer.quality !== quality) {
            const now = new Date();
            const patch = state.scheduler.scheduleAfterResult(word, quality, now);
            try {
                const committedWord = await state.store.updateWord(word.id, patch);
                if (!committedWord) {
                    throw new Error('Vocabulary record not found');
                }
                session.currentWord = committedWord;
                session.lastAnswer.quality = quality;
            } catch (error) {
                showFeedbackMessage(`Failed to save rating: ${error.message || error}`, 'error');
                return;
            }
        }
        
        moveToNextWord();
    }

    function moveToNextWord() {
        state.session.lastAnswer = null;
        if (!state.session.activeQueue.length) {
            state.session.meaningVisible = false;
            state.ui.sidePanelManual = null;
            if (state.session.backlog.length) {
                state.session.stage = 'batch-finished';
            } else {
                state.session.stage = 'complete';
            }
            render();
            return;
        }
        const next = state.session.activeQueue.shift();
        const isRetry = next.__retry === true;
        state.ui.sidePanelManual = null;
        state.session.currentWord = { ...next };
        state.session.meaningVisible = false;
        state.session.recognitionQuality = null;
        state.session.spellingAttempts = 0;
        state.session.stage = 'recognition';
        state.session.typedAnswer = '';
        state.session.queueSeed += 1;
        render();
    }

    async function saveCurrentNote() {
        const word = state.session.currentWord;
        if (!word || !state.store || !state.elements.noteInput) {
            return;
        }
        const note = state.elements.noteInput.value.trim();
        let committedWord;
        try {
            committedWord = await state.store.updateWord(word.id, { note });
            if (!committedWord) {
                throw new Error('Vocabulary record not found');
            }
        } catch (error) {
            if (state.elements.noteStatus) {
                state.elements.noteStatus.textContent = 'Save failed';
            }
            showFeedbackMessage(`Failed to save note: ${error.message || error}`, 'error');
            return false;
        }
        state.session.currentWord = committedWord;
        if (state.elements.noteStatus) {
            state.elements.noteStatus.textContent = 'Saved';
            setTimeout(() => {
                if (state.elements.noteStatus) {
                    state.elements.noteStatus.textContent = '';
                }
            }, 1500);
        }
        return true;
    }

    function startBatch(force) {
        const session = state.session;
        if (!force && session.activeQueue.length) {
            return;
        }
        if (session.backlog.length === 0 && session.activeQueue.length === 0) {
            session.stage = 'complete';
            render();
            return;
        }
        state.ui.sidePanelManual = null;
        session.batchIndex += 1;
        session.progress = {
            total: Math.min(session.batchSize, session.backlog.length + session.activeQueue.length),
            completed: 0,
            correct: 0,
            near: 0,
            wrong: 0
        };
        session.activeQueue = session.backlog.splice(0, session.batchSize);
        hideDueBanner();
        session.stage = 'recall';
        moveToNextWord();
    }

    function endCurrentSession() {
        state.session.stage = 'complete';
        render();
        navigateToMoreView();
    }

    function renderCard() {
        const card = state.elements.sessionCard;
        if (!card) {
            return;
        }
        const session = state.session;
        const word = session.currentWord;

        if (session.stage === 'loading' || session.stage === 'preparing') {
            card.innerHTML = `
                <div class="vocab-card vocab-card--loading">
                    <div class="spinner"></div>
                    <p>Loading vocabulary data...</p>
                </div>
            `;
            return;
        }
        if (session.stage === 'empty') {
            card.innerHTML = `
                <div class="vocab-card vocab-card--empty">
                    <div class="vocab-card__illustration" aria-hidden="true">📭</div>
                    <h3 class="vocab-card__empty-title">No study tasks right now</h3>
                    <p class="vocab-card__empty-text">Import a wordlist or start learning new words.</p>
                    <div class="vocab-card__actions vocab-card__actions--stack">
                        <button class="btn btn-primary" type="button" data-action="empty-import">Import Wordlist</button>
                        <button class="btn btn-outline" type="button" data-action="empty-new">Learn New (N)</button>
                    </div>
                </div>
            `;
            return;
        }
        if (session.stage === 'batch-finished') {
            const remaining = state.session.backlog.length;
            const nextMarkup = remaining > 0
                ? '<button class="btn btn-primary" type="button" data-action="next-batch">Next Batch</button>'
                : '';
            card.innerHTML = `
                <div class="vocab-card vocab-card--summary">
                    <div class="vocab-card__summary-head">
                        <h3>Batch Complete</h3>
                        <p>Correct ${session.progress.correct} · Close ${session.progress.near} · Missed ${session.progress.wrong}</p>
                        <p class="vocab-card__summary-queue">Remaining in queue: ${remaining}</p>
                    </div>
                    <div class="vocab-card__actions vocab-card__actions--inline">
                        ${nextMarkup}
                        <button class="btn btn-outline" type="button" data-action="end-session">End Session</button>
                    </div>
                </div>
            `;
            return;
        }
        if (session.stage === 'complete') {
            card.innerHTML = `
                <div class="vocab-card vocab-card--complete">
                    <div class="vocab-card__summary-head">
                        <h3>Today's Tasks Complete</h3>
                        <p>Great work finishing all vocabulary reviews!</p>
                    </div>
                    <div class="vocab-card__actions vocab-card__actions--center">
                        <button class="btn btn-primary" type="button" data-action="end-session">Back to More</button>
                    </div>
                </div>
            `;
            return;
        }
        if (!word) {
            card.innerHTML = `
                <div class="vocab-card vocab-card--placeholder">
                    <p>Preparing next word...</p>
                </div>
            `;
            return;
        }
        if (session.stage === 'recognition') {
            const safeWord = escapeHtml(word.word);
            const safeMeaning = escapeHtml(word.meaning || 'No meaning available');
            const phonetic = normalizePhoneticValue(word.phonetic);
            const phoneticBlock = phonetic
                ? `<div class="vocab-card__phonetic"><span class="visually-hidden">Phonetic:</span><span aria-hidden="true">/</span><span>${escapeHtml(phonetic)}</span><span aria-hidden="true">/</span></div>`
                : '';
            const meaningBlock = session.meaningVisible
                ? `<div class="vocab-card__meaning" data-visible="true">${safeMeaning}</div>`
                : '';
            const revealControl = session.meaningVisible
                ? ''
                : '<div class="vocab-card__reveal"><button class="btn btn-soft" type="button" data-action="reveal-meaning">Show Meaning (F)</button></div>';
            card.innerHTML = `
                <div class="vocab-card vocab-card--recognition">
                    <div class="vocab-card__wordline">
                        <div class="vocab-card__word">${safeWord}</div>
                        ${phoneticBlock}
                    </div>
                    ${meaningBlock}
                    ${revealControl}
                    <p class="vocab-card__instruction">Rate how familiar you are with this word</p>
                    <div class="vocab-card__actions vocab-card__actions--inline">
                        <button class="btn btn-soft" type="button" data-action="recognize-easy">Easy</button>
                        <button class="btn btn-primary" type="button" data-action="recognize-good">Good</button>
                        <button class="btn btn-outline" type="button" data-action="recognize-hard">Hard</button>
                    </div>
                </div>
            `;
            return;
        }
        if (session.stage === 'spelling') {
            const attempts = session.spellingAttempts || 0;
            const maxAttempts = 3;
            const remainingAttempts = maxAttempts - attempts;
            
            const attemptsHint = attempts > 0 
                ? `<p class="vocab-card__attempts" style="color: #ed8936; font-size: 0.875rem;">${attempts} attempt(s) used, ${remainingAttempts} remaining</p>`
                : '';
            
            const instructionText = attempts === 0
                ? 'Spell the word based on its meaning'
                : 'Try again and check spelling details';
            
            const safeMeaning = escapeHtml(word.meaning || 'No meaning available');
            card.innerHTML = `
                <div class="vocab-card vocab-card--spelling">
                    <div class="vocab-card__meaning" data-visible="true" style="font-size: 1.25rem; font-weight: 600; margin-bottom: 1rem;">
                        ${safeMeaning}
                    </div>
                    <p class="vocab-card__instruction">${instructionText}</p>
                    ${attemptsHint}
                    <div class="vocab-card__input-block">
                        <input type="text" name="answer" autocomplete="off" placeholder="Type the spelling here" value="${escapeHtml(session.typedAnswer)}" autofocus>
                        <div class="vocab-card__input-actions">
                            <button class="btn btn-ghost" type="button" data-action="skip-spelling">Skip</button>
                            <button class="btn btn-primary" type="button" data-action="submit-spelling">Submit (Enter)</button>
                        </div>
                    </div>
                </div>
            `;
            const input = card.querySelector('input[name="answer"]');
            if (input) {
                input.focus();
                input.setSelectionRange(input.value.length, input.value.length);
                input.addEventListener('input', (event) => {
                    state.session.typedAnswer = event.target.value;
                });
            }
            return;
        }
        if (session.stage === 'feedback') {
            const recognitionQuality = session.lastAnswer?.recognitionQuality || 'good';
            const spellingAttempts = session.lastAnswer?.spellingAttempts || 0;
            const spellingCorrect = session.lastAnswer?.spellingCorrect !== false;
            const skipped = session.lastAnswer?.skipped || false;
            const baseEF = session.lastAnswer?.baseEF || word.easeFactor;
            const finalEF = session.lastAnswer?.finalEF || word.easeFactor;
            const penalty = session.lastAnswer?.penalty || 0;
            const finalQuality = session.lastAnswer?.finalQuality || recognitionQuality;
            const feedbackKind = finalQuality === 'wrong'
                ? 'wrong'
                : (spellingAttempts > 0 ? 'near' : 'correct');
            
            const icon = feedbackKind === 'wrong' ? '❌' : (feedbackKind === 'near' ? '🟡' : '✅');
            const title = skipped
                ? 'Skipped - Needs Practice'
                : (feedbackKind === 'wrong' ? 'Needs Practice' : (feedbackKind === 'near' ? 'Almost There' : 'Great Job!'));
            
            const nextReview = word.nextReview ? new Date(word.nextReview).toLocaleString() : 'Pending';
            const typedAnswer = session.lastAnswer?.typed ? escapeHtml(session.lastAnswer.typed) : '';
            
            // SM-2 metrics display
            const intervalDays = word.interval || 1;
            const easeFactor = finalEF.toFixed(2);
            const repetitions = word.repetitions || 0;
            
            // Spelling feedback summary
            let spellingFeedback = '';
            if (!skipped) {
                if (spellingCorrect) {
                    spellingFeedback = '<p style="color: #48bb78; font-size: 0.875rem; margin: 0.25rem 0;">✓ Spelling correct</p>';
                } else if (spellingAttempts > 0) {
                    spellingFeedback = `<p style="color: #f56565; font-size: 0.875rem; margin: 0.25rem 0;">✗ Spelling missed ${spellingAttempts} time(s) (EF -${(penalty).toFixed(2)})</p>`;
                }
            } else {
                spellingFeedback = `<p style="color: #718096; font-size: 0.875rem; margin: 0.25rem 0;">Spelling skipped (EF -${(penalty).toFixed(2)})</p>`;
            }
            
            // Recognition quality label
            const recognitionLabel = recognitionQuality === 'easy' ? 'Easy' : recognitionQuality === 'good' ? 'Good' : 'Hard';
            const recognitionChange = baseEF > word.easeFactor ? `(EF +${(baseEF - (word.easeFactor || 2.5)).toFixed(2)})` : '';
            
            // Quality breakdown
            const isIntraReview = session.lastAnswer?.isIntraReview || false;
            const cycleType = session.lastAnswer?.cycleType || 'normal';
            const intraCycles = session.lastAnswer?.intraCycles || 0;
            const needsContinueIntra = session.lastAnswer?.needsContinueIntra || false;
            const needsEasyVerification = session.lastAnswer?.needsEasyVerification || false;
            const saved = session.lastAnswer?.saved || false;
            
            let qualityBreakdown = '';
            
            if (needsEasyVerification) {
                // Scheduled easy verification
                qualityBreakdown = `
                    <div style="margin: 1rem 0; padding: 0.75rem; background: rgba(76, 175, 80, 0.1); border-left: 4px solid #4caf50; border-radius: 8px; font-size: 0.875rem;">
                        <p style="margin: 0 0 0.5rem; font-weight: 600; color: #2e7d32;">✨ Excellent recall!</p>
                        <p style="margin: 0.25rem 0; color: #2e7d32;">This word will reappear after 20-30 words for verification.</p>
                        <p style="margin: 0.5rem 0 0; font-size: 0.8125rem; color: #2e7d32;">Current EF: ${easeFactor} | Intra-session cycles: ${intraCycles}</p>
                    </div>
                `;
            } else if (needsContinueIntra) {
                // Continue intra-session cycling
                const maxCycles = 12;
                const remaining = maxCycles - intraCycles;
                qualityBreakdown = `
                    <div style="margin: 1rem 0; padding: 0.75rem; background: rgba(255, 193, 7, 0.1); border-left: 4px solid #ffc107; border-radius: 8px; font-size: 0.875rem;">
                        <p style="margin: 0 0 0.5rem; font-weight: 600; color: #856404;">🔄 Continuing Intra-Session Study</p>
                        <p style="margin: 0.25rem 0; color: #856404;">This word will reappear after 3-8 words.</p>
                        <p style="margin: 0.5rem 0 0; font-size: 0.8125rem; color: #856404;">Current EF: ${easeFactor} | Cycles: ${intraCycles}/${maxCycles}</p>
                    </div>
                `;
            } else if (cycleType === 'easy_verification') {
                // Easy verification result
                if (finalQuality === 'easy') {
                    qualityBreakdown = `
                        <div style="margin: 1rem 0; padding: 0.75rem; background: rgba(76, 175, 80, 0.1); border-left: 4px solid #4caf50; border-radius: 8px; font-size: 0.875rem;">
                            <p style="margin: 0 0 0.5rem; font-weight: 600; color: #2e7d32;">🎉 Verification Passed!</p>
                            <p style="margin: 0.25rem 0; color: #2e7d32;">This word has graduated into the review queue.</p>
                            <p style="margin: 0.5rem 0 0; font-size: 0.8125rem; color: #2e7d32;">Final EF: ${easeFactor}</p>
                        </div>
                    `;
                } else {
                    qualityBreakdown = `
                        <div style="margin: 1rem 0; padding: 0.75rem; background: rgba(255, 152, 0, 0.1); border-left: 4px solid #ff9800; border-radius: 8px; font-size: 0.875rem;">
                            <p style="margin: 0 0 0.5rem; font-weight: 600; color: #e65100;">⚠️ Verification Not Passed</p>
                            <p style="margin: 0.25rem 0; color: #e65100;">Returning to intra-session practice.</p>
                            <p style="margin: 0.5rem 0 0; font-size: 0.8125rem; color: #e65100;">Adjusted EF: ${easeFactor}</p>
                        </div>
                    `;
                }
            } else if (isIntraReview) {
                // Intra-session adjustment
                const adjustment = session.lastAnswer?.finalQuality === 'easy' ? '+0.15' : 
                                 session.lastAnswer?.finalQuality === 'good' ? '+0.05' : '-0.10';
                qualityBreakdown = `
                    <div style="margin: 1rem 0; padding: 0.75rem; background: rgba(0,0,0,0.02); border-radius: 8px; font-size: 0.875rem;">
                        <p style="margin: 0 0 0.5rem; font-weight: 600;">🔄 Intra-Session Adjustment:</p>
                        <p style="margin: 0.25rem 0;">Recognition: ${recognitionLabel}</p>
                        ${spellingFeedback}
                        <p style="margin: 0.25rem 0;">EF Adjustment: ${adjustment}</p>
                        <p style="margin: 0.5rem 0 0; font-weight: 600; color: #667eea;">Current EF: ${easeFactor} | Cycles: ${intraCycles}</p>
                    </div>
                `;
            } else {
                // Standard review or new word
                const isNewWord = !word.lastReviewed;
                if (isNewWord) {
                    const initialEF = state.scheduler.INITIAL_EASE_FACTORS[finalQuality] || 2.5;
                    qualityBreakdown = `
                        <div style="margin: 1rem 0; padding: 0.75rem; background: rgba(33, 150, 243, 0.1); border-left: 4px solid #2196f3; border-radius: 8px; font-size: 0.875rem;">
                            <p style="margin: 0 0 0.5rem; font-weight: 600; color: #1565c0;">🆕 New Word</p>
                            <p style="margin: 0.25rem 0; color: #1565c0;">Recognition: ${recognitionLabel}</p>
                            ${spellingFeedback}
                            <p style="margin: 0.5rem 0 0; font-weight: 600; color: #1565c0;">Initial Ease Factor: ${initialEF}</p>
                        </div>
                    `;
                } else {
                    qualityBreakdown = `
                        <div style="margin: 1rem 0; padding: 0.75rem; background: rgba(0,0,0,0.02); border-radius: 8px; font-size: 0.875rem;">
                            <p style="margin: 0 0 0.5rem; font-weight: 600;">📈 Review Complete:</p>
                            <p style="margin: 0.25rem 0;">Recognition: ${recognitionLabel}</p>
                            ${spellingFeedback}
                            <p style="margin: 0.5rem 0 0; font-weight: 600; color: #667eea;">Final Ease Factor: ${easeFactor}</p>
                        </div>
                    `;
                }
            }
            
            const safeWord = escapeHtml(word.word);
            const safeMeaning = escapeHtml(word.meaning || 'No meaning available');
            const phonetic = normalizePhoneticValue(word.phonetic);
            const phoneticDetail = phonetic
                ? `<div><dt>Phonetic</dt><dd class="vocab-feedback__phonetic"><span aria-hidden="true">/</span><span>${escapeHtml(phonetic)}</span><span aria-hidden="true">/</span></dd></div>`
                : '';
            card.innerHTML = `
                <div class="vocab-card vocab-card--feedback vocab-card--${feedbackKind}">
                    <div class="vocab-feedback__head">
                        <span class="vocab-feedback__icon">${icon}</span>
                        <div>
                            <h3>${title}</h3>
                            <p>Next review: ${nextReview}</p>
                        </div>
                    </div>
                    <dl class="vocab-feedback__details">
                        <div><dt>Correct Spelling</dt><dd>${safeWord}</dd></div>
                        ${phoneticDetail}
                        <div><dt>Meaning</dt><dd>${safeMeaning}</dd></div>
                        <div><dt>Interval</dt><dd>${intervalDays} ${intervalDays === 1 ? 'day' : 'days'}</dd></div>
                        <div><dt>Ease Factor</dt><dd>${easeFactor}</dd></div>
                        <div><dt>Streak</dt><dd>${repetitions}</dd></div>
                    </dl>
                    ${typedAnswer ? `<p class="vocab-feedback__typed">Your answer: ${typedAnswer}</p>` : ''}
                    ${qualityBreakdown}
                    <div class="vocab-card__actions vocab-card__actions--inline" style="margin-top: 1rem;">
                        <button class="btn btn-primary" type="button" data-action="next-word">Next Word (Enter)</button>
                    </div>
                </div>
            `;
            announce(title);
            return;
        }
        card.innerHTML = `
            <div class="vocab-card vocab-card--placeholder">
                <p>Preparing next word...</p>
            </div>
        `;
    }

    function prepareSessionQueue(options = {}) {
        const store = state.store;
        if (!store) {
            return;
        }
        const config = store.getConfig();
        const { preferNew = false } = options;
        const reviewLimit = Number(config.reviewLimit) || DEFAULT_BATCH_SIZE;
        const now = new Date();
        const dueAll = store.getDueWords(now);
        const dueSelection = preferNew ? [] : dueAll.slice(0, reviewLimit);
        const preferredNewLimit = Number(config.dailyNew) > 0 ? Number(config.dailyNew) : DEFAULT_BATCH_SIZE;
        const newLimit = preferNew
            ? preferredNewLimit
            : Math.max(reviewLimit - dueSelection.length, 0) || preferredNewLimit;
        const newWords = newLimit > 0 ? store.getNewWords(newLimit) : [];
        state.session.backlog = dueSelection.concat(newWords).map((word) => ({ ...word }));
        state.session.dueTotal = dueSelection.length;
        state.session.newTotal = newWords.length;
        state.session.duePending = dueAll.length;
        if (!state.session.backlog.length) {
            state.session.stage = 'empty';
        } else {
            state.session.stage = 'preparing';
        }
    }

    function startReviewFlow(options = {}) {
        const { preferNew = false } = options;
        prepareSessionQueue({ preferNew });
        showDueBanner(state.session.duePending);
        state.ui.sidePanelManual = null;
        if (!state.session.backlog.length) {
            state.session.stage = 'empty';
            render();
            return;
        }
        startBatch(true);
    }

    function render() {
        renderCard();
        updateProgressStats();
        updateSidePanelContent(state.session.currentWord);
        updateBottomBar();
        updatePrimaryAction();
        syncSidePanelVisibility();
    }

    async function mount(container) {
        const target = resolveContainer(container || '#vocab-view');
        if (!target) {
            console.warn('[VocabSessionView] Container not found');
            return;
        }
        target.removeAttribute('hidden');
        state.container = target;
        if (!state.initialized) {
            createLayout(target);
            setupViewportWatcher();
            bindEvents();
            updateSidePanelMode();
            state.initialized = true;
        }
        state.store = window.VocabStore || state.store;
        state.scheduler = window.VocabScheduler || state.scheduler;
        if (!state.store || typeof state.store.init !== 'function') {
            if (state.elements.sessionCard) {
                state.elements.sessionCard.innerHTML = '<p class="vocab-card-error">Vocabulary module is not loaded. Please try again later.</p>';
            }
            return;
        }
        state.session.stage = 'loading';
        render();
        try {
            await state.store.init();
        } catch (error) {
            console.error('[VocabSessionView] Initialization failed:', error);
            if (state.elements.sessionCard) {
                state.elements.sessionCard.innerHTML = `<div class="vocab-card-error">Initialization failed: ${error.message || error}</div>`;
            }
            return;
        }
        ensureListSwitcher();
        prepareSessionQueue();
        showDueBanner(state.session.duePending);
        if (state.session.stage === 'empty') {
            render();
            return;
        }
        startBatch(true);
    }

    function startSession() {
        if (state.session.stage === 'empty') {
            return;
        }
        startBatch(true);
    }

    function refreshDashboard() {
        const stats = computeStats();
        if (stats) {
            state.session.duePending = stats.dueCount;
            showDueBanner(stats.dueCount);
        }
        updateProgressStats();
        updatePrimaryAction();
    }

    const api = {
        mount,
        startSession,
        refreshDashboard,
        render,
        get state() {
            return { ...state.session };
        }
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    } else {
        window.VocabSessionView = api;
        window.vocabModule = api;
    }
})(typeof window !== 'undefined' ? window : globalThis);
