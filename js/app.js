/**
 * Main Application
 * Handles application initialization and overall coordination
 */

class ExamSystemApp {
    constructor() {
        this.currentView = 'overview';
        this._navigationIntentGeneration = 0;
        this.components = {};
        this.isInitialized = false;

        // Unified state management (replaces legacy global variables)
        this.state = {
            // Exam state
            exam: {
                currentCategory: 'all',
                currentExamType: 'all',
                filteredExams: [],
                configurations: {}
            },

            // Practice state
            practice: {
                selectedRecords: new Set(),
                bulkDeleteMode: false,
                dataCollector: null
            },

            // UI state
            ui: {
                browseFilter: { category: 'all', type: 'all' },
                pendingBrowseFilter: null,
                legacyBrowseType: 'all',
                customSuiteDraft: null,
                currentVirtualScroller: null,
                loading: false,
                loadingMessage: ''
            },

            // Component instances
            components: {
                pdfHandler: null,
                browseStateManager: null,
                practiceListScroller: null
            },

            // System state
            system: {
                processedSessions: new Set(),
                fallbackExamSessions: new Map(),
                failedScripts: new Set()
            }
        };

        // Bind method contexts
        this.handleResize = this.handleResize.bind(this);
    }

}

(function(global) {
    const integratedStateMixin = {
        getState(path) {
            return path.split('.').reduce((obj, key) => obj && obj[key], this.state);
        },
        setState(path, value) {
            const keys = path.split('.');
            const lastKey = keys.pop();
            const target = keys.reduce((obj, key) => obj && obj[key], this.state);
            if (target && Object.prototype.hasOwnProperty.call(target, lastKey)) {
                target[lastKey] = value;
            }
        },
        updateState(path, updates) {
            const current = this.getState(path);
            this.setState(path, { ...current, ...updates });
        },
        async checkComponents() {
            console.log('=== Component Load Check ===');
            try {
                if (window.AppActions && typeof window.AppActions.ensurePracticeSuite === 'function') {
                    await window.AppActions.ensurePracticeSuite();
                } else if (window.AppLazyLoader && typeof window.AppLazyLoader.ensureGroup === 'function') {
                    await window.AppLazyLoader.ensureGroup('practice-suite');
                }
            } catch (error) {
                console.warn('[App] Failed to preload practice components:', error);
            }
            const components = {
                SystemDiagnostics: window.SystemDiagnostics,
                MarkdownExporter: window.MarkdownExporter,
                practiceRecordModal: window.practiceRecordModal,
                practiceHistoryEnhancer: window.practiceHistoryEnhancer
            };
            let allLoaded = true;
            Object.keys(components).forEach((name) => {
                const component = components[name];
                const status = component ? '✅ Loaded' : '❌ Not loaded';
                console.log(`${name}: ${status}`);
                if (!component) {
                    allLoaded = false;
                }
            });
            const functions = {
                exportPracticeData: window.exportPracticeData,
                showRecordDetails: window.showRecordDetails,
                showMessage: window.showMessage
            };
            console.log('\n=== Global Functions Check ===');
            Object.keys(functions).forEach((name) => {
                const func = functions[name];
                const status = (typeof func === 'function') ? '✅ Available' : '❌ Unavailable';
                console.log(`${name}: ${status}`);
            });
            console.log('\n=== Data Check ===');
            try {
                // Only count records; light projection suffices to avoid loading full answer details for diagnostic logs.
                const records = await window.AppData.practice.list({ projection: 'light' });
                const count = Array.isArray(records) ? records.length : 0;
                console.log(`canonical practice records: ${count} records`);
            } catch (_) {
                console.log('canonical practice records: 0 records');
            }
            console.log('\n=== Check Complete ===');
            if (allLoaded) {
                console.log('✅ All components loaded properly');
                if (window.practiceHistoryEnhancer && !window.practiceHistoryEnhancer.initialized) {
                    console.log('🔄 Manually initializing enhancer...');
                    window.practiceHistoryEnhancer.initialize();
                }
            } else {
                console.log('⚠️ Some components failed to load; functionality may be limited');
            }
            return { allLoaded, components, functions };
        },
        initializeGlobalCompatibility() {
            if (window.appStateService) {
                try {
                    window.appStateService.installGlobalBindings(window);
                    window.appStateService.connectApp(this);
                } catch (error) {
                    console.warn('[App] AppStateService connect failed:', error);
                }
            }
            Object.defineProperty(window, 'pdfHandler', {
                get: () => this.state.components.pdfHandler,
                set: (value) => this.setState('components.pdfHandler', value),
                configurable: true
            });
            Object.defineProperty(window, 'app', {
                get: () => this,
                set: () => {},
                configurable: true
            });
            window.checkComponents = () => this.checkComponents();
        }
    };

    const integratedBootstrapMixin = {
        checkDependencies() {
            const requiredGlobals = ['AppData'];
            const missing = requiredGlobals.filter((name) => !window[name]);
            if (missing.length > 0) {
                throw new Error(`Missing required dependencies: ${missing.join(', ')}`);
            }
        },
        async initializeComponents() {
            await this.initializeCoreComponents();
        },
        async initializeCoreComponents() {
            if (this.instantiatePracticeRecorder()) {
                // PracticeRecorder restores durable sessions asynchronously.  The
                // hot-upgrade rebind must run after that restore has completed;
                // otherwise the recovery snapshot can overwrite the host session
                // that we are about to seed.
                await this._practiceRecorderRebindPromise;
                return;
            }
            console.warn('[App] PracticeRecorder class unavailable, using fallback recorder');
            this.components.practiceRecorder = this.createFallbackRecorder();
            this.ensurePracticeRecorderEvents();
            this.schedulePracticeRecorderUpgrade();
        },
        instantiatePracticeRecorder() {
            if (typeof window.PracticeRecorder !== 'function') {
                return false;
            }
            try {
                const previous = this.components && this.components.practiceRecorder
                    ? this.components.practiceRecorder
                    : null;
                if (previous && previous.constructor === window.PracticeRecorder && previous.isFallback !== true) {
                    return true;
                }
                const recorder = new PracticeRecorder();
                this.components.practiceRecorder = recorder;
                this.ensurePracticeRecorderEvents();
                // Hot-upgrade from the bootstrap fallback must re-seed live host sessions;
                // otherwise PRACTICE_COMPLETE finds no activeSessions and production rejects
                // synthetic saves, so the child never receives PRACTICE_SUBMIT_ACK / results.
                const recorderReady = recorder.ready && typeof recorder.ready.then === 'function'
                    ? recorder.ready
                    : Promise.resolve();
                this._practiceRecorderRebindPromise = Promise.resolve(recorderReady)
                    .then(() => this._rebindPracticeRecorderSessions(recorder, previous))
                    .catch((rebindError) => {
                        console.warn('[App] Failed to rebuild active sessions after PracticeRecorder ready:', rebindError);
                    });
                return true;
            } catch (error) {
                console.error('[App] Failed to initialize PracticeRecorder:', error);
                return false;
            }
        },
        _rebindPracticeRecorderSessions(recorder, previousRecorder = null) {
            if (!recorder || typeof recorder.startPracticeSession !== 'function') {
                return;
            }
            const seeded = new Set();
            try {
                if (this.examWindows && typeof this.examWindows.forEach === 'function') {
                    this.examWindows.forEach((info, examId) => {
                        if (!info || !examId) {
                            return;
                        }
                        if (info.reviewMode || String(info.practiceMode || '').toLowerCase() === 'memorize') {
                            return;
                        }
                        if (info.status === 'completed' || info.status === 'closed') {
                            return;
                        }
                        const sessionId = info.expectedSessionId || info.sessionId || null;
                        if (!sessionId) {
                            return;
                        }
                        try {
                            recorder.startPracticeSession(examId, {
                                sessionId: String(sessionId),
                                title: info.title || info.examTitle || '',
                                category: info.category || info.pageType || '',
                                frequency: info.frequency || '',
                                libraryConfigurationId: Object.prototype.hasOwnProperty.call(info, 'libraryConfigurationId')
                                    ? info.libraryConfigurationId
                                    : (typeof this._readLaunchLibraryConfigurationId === 'function'
                                        ? this._readLaunchLibraryConfigurationId(examId, null, info)
                                        : null)
                            });
                            if (typeof recorder.handleSessionStarted === 'function') {
                                recorder.handleSessionStarted({
                                    examId,
                                    sessionId: String(sessionId),
                                    metadata: {
                                        pageType: info.pageType || null,
                                        suiteSessionId: info.suiteSessionId || null,
                                        source: 'recorder-hot-upgrade',
                                        libraryConfigurationId: Object.prototype.hasOwnProperty.call(info, 'libraryConfigurationId')
                                            ? info.libraryConfigurationId
                                            : null
                                    }
                                });
                            }
                            seeded.add(String(examId));
                        } catch (seedError) {
                            console.warn('[App] Failed to rebuild active session during PracticeRecorder upgrade:', examId, seedError);
                        }
                    });
                }
            } catch (error) {
                console.warn('[App] Failed to scan examWindows during PracticeRecorder upgrade:', error);
            }

            // Carry over any sessions the fallback stub tracked in-memory before the class loaded.
            try {
                const priorSessions = previousRecorder && previousRecorder.activeSessions;
                if (priorSessions && typeof priorSessions.forEach === 'function') {
                    priorSessions.forEach((session, examId) => {
                        if (!examId || seeded.has(String(examId)) || !session) {
                            return;
                        }
                        const sessionId = session.sessionId || session.id || null;
                        if (!sessionId) {
                            return;
                        }
                        try {
                            recorder.startPracticeSession(examId, Object.assign({}, session.metadata || {}, {
                                sessionId: String(sessionId),
                                title: session.metadata && (session.metadata.examTitle || session.metadata.title) || '',
                                totalQuestions: session.progress && session.progress.totalQuestions || 0,
                                libraryConfigurationId: session.metadata && session.metadata.libraryConfigurationId != null
                                    ? session.metadata.libraryConfigurationId
                                    : null
                            }));
                        } catch (seedError) {
                            console.warn('[App] Failed to migrate fallback session during PracticeRecorder upgrade:', examId, seedError);
                        }
                    });
                }
            } catch (error) {
                console.warn('[App] Failed to read fallback sessions during PracticeRecorder upgrade:', error);
            }
        },
        ensurePracticeRecorderEvents() {
            if (this._practiceRecorderEventsBound) {
                return;
            }
            if (typeof this.setupPracticeRecorderEvents === 'function') {
                this.setupPracticeRecorderEvents();
            }
        },
        createFallbackRecorder() {
            const activeSessions = new Map();
            const start = (examId, examData = {}) => {
                const sessionId = (examData && examData.sessionId)
                    || `fallback_${examId || 'exam'}_${Date.now()}`;
                const session = {
                    examId: examId || '',
                    startTime: new Date().toISOString(),
                    sessionId,
                    status: 'started',
                    progress: {
                        totalQuestions: examData && examData.totalQuestions || 0
                    },
                    metadata: {
                        examTitle: examData && examData.title || '',
                        category: examData && examData.category || '',
                        frequency: examData && examData.frequency || '',
                        libraryConfigurationId: examData && examData.libraryConfigurationId != null
                            ? examData.libraryConfigurationId
                            : null
                    }
                };
                if (examId) {
                    activeSessions.set(examId, session);
                }
                return session;
            };
            return {
                activeSessions,
                isFallback: true,
                startPracticeSession: start,
                startSession: start,
                handleSessionStarted: (data) => {
                    if (!data || !data.examId || !data.sessionId) {
                        return;
                    }
                    const existing = activeSessions.get(data.examId) || {
                        examId: data.examId,
                        startTime: new Date().toISOString(),
                        status: 'started',
                        metadata: {}
                    };
                    existing.sessionId = data.sessionId;
                    existing.status = 'active';
                    if (data.metadata) {
                        existing.metadata = Object.assign({}, existing.metadata || {}, data.metadata);
                    }
                    activeSessions.set(data.examId, existing);
                },
                savePracticeRecord: async (record) => {
                    const receipt = await window.AppData.practice.completeAttempt({ record });
                    return receipt && receipt.record ? receipt.record : null;
                },
                // Compatibility record list reader: callers only display lists/stats, so light projection suffices
                // without pulling heavy answer details, notes, or highlights.
                getPracticeRecords: async () => window.AppData.practice.list({ projection: 'light' })
            };
        },
        schedulePracticeRecorderUpgrade(maxAttempts = 20, interval = 500) {
            if (this._practiceRecorderUpgradeTimer || typeof window === 'undefined') {
                return;
            }
            let attempts = 0;
            const tryUpgrade = () => {
                if (this.instantiatePracticeRecorder()) {
                    clearInterval(this._practiceRecorderUpgradeTimer);
                    this._practiceRecorderUpgradeTimer = null;
                    console.info('[App] PracticeRecorder script loaded; upgraded to full recorder');
                    return;
                }
                attempts += 1;
                if (attempts >= maxAttempts) {
                    clearInterval(this._practiceRecorderUpgradeTimer);
                    this._practiceRecorderUpgradeTimer = null;
                    console.warn('[App] PracticeRecorder script still unavailable; staying in fallback mode');
                }
            };
            this._practiceRecorderUpgradeTimer = setInterval(tryUpgrade, interval);
            tryUpgrade();
        },
    };

    const integratedFallbackMixin = {
        showLoading(show) {
            const loading = document.getElementById('loading');
            if (!loading) {
                return;
            }
            if (typeof window.DOM !== 'undefined') {
                if (show) {
                    window.DOM.show(loading, 'flex');
                } else {
                    window.DOM.hide(loading);
                }
            } else {
                loading.style.display = show ? 'flex' : 'none';
            }
        },
        showFallbackUI(canRecover = false) {
            const appContainer = document.getElementById('app');
            if (!appContainer) {
                return;
            }
            const adapter = window.DOMAdapter;
            const createNode = (tag, attrs, children) => {
                if (adapter && typeof adapter.create === 'function') {
                    return adapter.create(tag, attrs, children);
                }
                const element = document.createElement(tag);
                if (attrs && typeof attrs === 'object') {
                    Object.keys(attrs).forEach((key) => {
                        const value = attrs[key];
                        if (value == null) {
                            return;
                        }
                        if (key === 'className') {
                            element.className = value;
                            return;
                        }
                        if (key === 'dataset' && typeof value === 'object') {
                            Object.keys(value).forEach((dataKey) => {
                                element.dataset[dataKey] = String(value[dataKey]);
                            });
                            return;
                        }
                        if (key === 'type') {
                            element.setAttribute('type', value);
                            return;
                        }
                        element.setAttribute(key, value);
                    });
                }
                const nodes = Array.isArray(children) ? children : [children];
                nodes.forEach((child) => {
                    if (child == null) {
                        return;
                    }
                    if (child instanceof Node) {
                        element.appendChild(child);
                    } else if (typeof child === 'string') {
                        element.appendChild(document.createTextNode(child));
                    }
                });
                return element;
            };
            const replaceContent = (container, content) => {
                while (container.firstChild) {
                    container.removeChild(container.firstChild);
                }
                const nodes = Array.isArray(content) ? content : [content];
                nodes.forEach((node) => {
                    if (!node) {
                        return;
                    }
                    container.appendChild(node);
                });
            };
            const solutionList = createNode('ul', { className: 'solution-list' }, [
                createNode('li', null, '🔄 Refresh the page to reload the system'),
                createNode('li', null, '🧹 Clear browser cache and cookies'),
                createNode('li', null, '🌐 Check your network connection'),
                createNode('li', null, '🔧 Use a modern browser such as Chrome, Firefox, or Edge'),
                createNode('li', null, '💾 Ensure sufficient system memory is available')
            ]);
            const recoverySection = canRecover ? createNode('div', { className: 'recovery-options' }, [
                createNode('h3', null, 'Recovery Options'),
                createNode('div', { className: 'recovery-buttons' }, [
                    createNode('button', { type: 'button', className: 'btn btn-secondary', dataset: { fallbackAction: 'attempt-recovery' } }, 'Attempt Recovery'),
                    createNode('button', { type: 'button', className: 'btn btn-outline', dataset: { fallbackAction: 'safe-mode' } }, 'Safe Mode')
                ])
            ]) : null;
            const fallbackRoot = createNode('div', { className: 'fallback-ui' }, [
                createNode('div', { className: 'container' }, [
                    createNode('div', { className: 'fallback-header' }, [
                        createNode('h1', null, '⚠️ System Initialization Failed'),
                        createNode('p', { className: 'fallback-description' }, 'Sorry, the IELTS Exam System could not start properly. This may be due to network issues, browser compatibility, or insufficient system resources.')
                    ]),
                    createNode('div', { className: 'fallback-solutions' }, [createNode('h3', null, 'Suggested Solutions'), solutionList]),
                    recoverySection,
                    createNode('div', { className: 'fallback-actions' }, [
                        createNode('button', { type: 'button', className: 'btn btn-primary', dataset: { fallbackAction: 'reload' } }, '🔄 Refresh Page'),
                        createNode('button', { type: 'button', className: 'btn btn-outline', dataset: { fallbackAction: 'show-info' } }, '📊 System Info')
                    ]),
                    createNode('div', { className: 'fallback-footer' }, [createNode('p', null, 'If the issue persists, please contact technical support and provide system details.')])
                ])
            ]);
            replaceContent(appContainer, fallbackRoot);
            const bindAction = (selector, handler) => {
                const node = appContainer.querySelector(selector);
                if (!node) {
                    return;
                }
                node.addEventListener('click', (event) => {
                    event.preventDefault();
                    handler();
                });
            };
            bindAction('[data-fallback-action="reload"]', () => window.location.reload());
            bindAction('[data-fallback-action="show-info"]', () => alert('System info feature has been removed'));
            bindAction('[data-fallback-action="attempt-recovery"]', () => this.attemptRecovery());
            bindAction('[data-fallback-action="safe-mode"]', () => this.enterSafeMode());
        },
        attemptRecovery() {
            this.showUserMessage('Attempting to recover the system...', 'info');
            this.components = {};
            this.isInitialized = false;
            if (this.globalErrors) {
                this.globalErrors = [];
            }
            setTimeout(() => {
                this.initialize();
            }, 1000);
        },
        enterSafeMode() {
            this.showUserMessage('Starting Safe Mode...', 'info');
            const appContainer = document.getElementById('app');
            if (!appContainer) {
                return;
            }
            const adapter = window.DOMAdapter;
            const createNode = (tag, attrs, children) => {
                if (adapter && typeof adapter.create === 'function') {
                    return adapter.create(tag, attrs, children);
                }
                const element = document.createElement(tag);
                if (attrs && typeof attrs === 'object') {
                    Object.keys(attrs).forEach((key) => {
                        const value = attrs[key];
                        if (value == null) {
                            return;
                        }
                        if (key === 'className') {
                            element.className = value;
                            return;
                        }
                        if (key === 'dataset' && typeof value === 'object') {
                            Object.keys(value).forEach((dataKey) => {
                                element.dataset[dataKey] = String(value[dataKey]);
                            });
                            return;
                        }
                        if (key === 'type') {
                            element.setAttribute('type', value);
                            return;
                        }
                        element.setAttribute(key, value);
                    });
                }
                const nodes = Array.isArray(children) ? children : [children];
                nodes.forEach((child) => {
                    if (child == null) {
                        return;
                    }
                    if (child instanceof Node) {
                        element.appendChild(child);
                    } else if (typeof child === 'string') {
                        element.appendChild(document.createTextNode(child));
                    }
                });
                return element;
            };
            const replaceContent = (container, content) => {
                while (container.firstChild) {
                    container.removeChild(container.firstChild);
                }
                const nodes = Array.isArray(content) ? content : [content];
                nodes.forEach((node) => {
                    if (!node) {
                        return;
                    }
                    container.appendChild(node);
                });
            };
            const featuresList = createNode('ul', null, [
                createNode('li', null, 'Basic exam library browsing'),
                createNode('li', null, 'Simple practice records'),
                createNode('li', null, 'System diagnostics')
            ]);
            const safeModeRoot = createNode('div', { className: 'safe-mode-ui' }, [
                createNode('div', { className: 'container' }, [
                    createNode('h1', null, '🛡️ Safe Mode'),
                    createNode('p', null, 'The system is running in Safe Mode; some features may be unavailable.'),
                    createNode('div', { className: 'safe-mode-features' }, [createNode('h3', null, 'Available Features'), featuresList]),
                    createNode('div', { className: 'safe-mode-actions' }, [
                        createNode('button', { type: 'button', className: 'btn btn-primary', dataset: { safeModeAction: 'initialize' } }, 'Attempt Full Startup'),
                        createNode('button', { type: 'button', className: 'btn btn-secondary', dataset: { safeModeAction: 'reload' } }, 'Reload')
                    ])
                ])
            ]);
            replaceContent(appContainer, safeModeRoot);
            const bindAction = (selector, handler) => {
                const node = appContainer.querySelector(selector);
                if (!node) {
                    return;
                }
                node.addEventListener('click', (event) => {
                    event.preventDefault();
                    handler();
                });
            };
            bindAction('[data-safe-mode-action="initialize"]', () => this.initialize());
            bindAction('[data-safe-mode-action="reload"]', () => window.location.reload());
        }
    };

    const integratedNavigationMixin = {
        setupInitialView() {
            const urlParams = new URLSearchParams(window.location.search);
            const urlView = urlParams.get('view');
            const initialView = urlView || 'overview';
            this.navigateToView(initialView);
        },
        navigateToView(viewName) {
            const navigationIntentGeneration = ++this._navigationIntentGeneration;
            let sharedNavigationIntentGeneration = null;
            if (typeof window.__markAppNavigationIntent === 'function') {
                sharedNavigationIntentGeneration = window.__markAppNavigationIntent();
            }
            if (sharedNavigationIntentGeneration == null
                && typeof window.__getAppNavigationIntentGeneration === 'function') {
                sharedNavigationIntentGeneration = window.__getAppNavigationIntentGeneration();
            }
            if (viewName !== 'browse' && window.__pendingBrowseFilter) {
                delete window.__pendingBrowseFilter;
            }
            if (this.currentView === viewName) {
                return { navigationIntentGeneration, sharedNavigationIntentGeneration };
            }
            document.querySelectorAll('.view').forEach((view) => {
                view.classList.remove('active');
            });
            const targetView = document.getElementById(`${viewName}-view`);
            if (targetView) {
                targetView.classList.add('active');
                this.currentView = viewName;
                document.querySelectorAll('.nav-btn').forEach((btn) => {
                    btn.classList.remove('active');
                });
                const activeNavBtn = document.querySelector(`[data-view="${viewName}"]`);
                if (activeNavBtn) {
                    activeNavBtn.classList.add('active');
                }
                const url = new URL(window.location);
                url.searchParams.set('view', viewName);
                window.history.replaceState({}, '', url);
                this.onViewActivated(
                    viewName,
                    navigationIntentGeneration,
                    sharedNavigationIntentGeneration
                );
            }
            return { navigationIntentGeneration, sharedNavigationIntentGeneration };
        },
        onViewActivated(
            viewName,
            navigationIntentGeneration = this._navigationIntentGeneration,
            sharedNavigationIntentGeneration = (typeof window.__getAppNavigationIntentGeneration === 'function'
                ? window.__getAppNavigationIntentGeneration()
                : null)
        ) {
            switch (viewName) {
                case 'overview':
                    this.refreshOverviewData();
                    break;
                case 'browse':
                    if (window.__pendingBrowseFilter && typeof window.applyBrowseFilter === 'function') {
                        const pendingFilter = window.__pendingBrowseFilter;
                        const { category, type, filterMode, path } = pendingFilter;
                        const hasInitializer = typeof window.initializeBrowseView === 'function';
                        const appEntry = window.AppEntry || null;
                        const consumerNavigationGeneration = sharedNavigationIntentGeneration != null
                            ? sharedNavigationIntentGeneration
                            : (typeof window.__getAppNavigationIntentGeneration === 'function'
                                ? window.__getAppNavigationIntentGeneration()
                                : null);
                        const pendingFilterConsumer = appEntry
                            && typeof appEntry.beginBrowsePendingFilterConsumer === 'function'
                            ? appEntry.beginBrowsePendingFilterConsumer(
                                pendingFilter,
                                consumerNavigationGeneration
                            )
                            : null;
                        const initialization = hasInitializer
                            ? window.initializeBrowseView({ skipLoad: true })
                            : null;
                        const initializationRequestId = hasInitializer
                            && typeof window.__getBrowseResultsRequestId === 'function'
                            ? window.__getBrowseResultsRequestId()
                            : null;
                        const retainedInitializationRequestId = initializationRequestId != null
                            && typeof window.__retainBrowseUserResultsRequest === 'function'
                            ? window.__retainBrowseUserResultsRequest(initializationRequestId)
                            : null;
                        let pendingFilterOutcome = 'retryable-failure';
                        const ownsPendingFilterConsumer = () => !pendingFilterConsumer
                            || !appEntry
                            || typeof appEntry.isBrowsePendingFilterConsumerCurrent !== 'function'
                            || appEntry.isBrowsePendingFilterConsumerCurrent(pendingFilterConsumer);
                        const pendingFilterIntentIsCurrent = () => {
                            const activeView = typeof document.querySelector === 'function'
                                ? document.querySelector('.view.active')
                                : null;
                            const sharedIntentIsCurrent = !pendingFilterConsumer
                                || !appEntry
                                || typeof appEntry.isBrowsePendingFilterIntentCurrent !== 'function'
                                || appEntry.isBrowsePendingFilterIntentCurrent(pendingFilterConsumer);
                            return sharedIntentIsCurrent
                                && window.__pendingBrowseFilter === pendingFilter
                                && navigationIntentGeneration === this._navigationIntentGeneration
                                && this.currentView === 'browse'
                                && (!activeView || activeView.id === 'browse-view')
                                && (sharedNavigationIntentGeneration == null
                                    || typeof window.__getAppNavigationIntentGeneration !== 'function'
                                    || window.__getAppNavigationIntentGeneration()
                                        === sharedNavigationIntentGeneration);
                        };
                        const pendingFilterAttemptIsCurrent = () => ownsPendingFilterConsumer()
                            && pendingFilterIntentIsCurrent()
                            && (initializationRequestId == null
                                || typeof window.__isBrowseResultsRequestCurrent !== 'function'
                                || window.__isBrowseResultsRequestCurrent(initializationRequestId));
                        const currentConsumerWasSuperseded = () => ownsPendingFilterConsumer()
                            && (!pendingFilterIntentIsCurrent()
                                || (initializationRequestId != null
                                    && typeof window.__isBrowseResultsRequestCurrent === 'function'
                                    && !window.__isBrowseResultsRequestCurrent(
                                        initializationRequestId
                                    )));
                        Promise.resolve(initialization).then((initializationResult) => {
                            if (hasInitializer
                                && (initializationResult === null
                                    || initializationResult === false)) {
                                return false;
                            }
                            if (!pendingFilterAttemptIsCurrent()) {
                                if (currentConsumerWasSuperseded()) {
                                    pendingFilterOutcome = 'superseded';
                                }
                                return false;
                            }
                            const filterArgs = [category, type, filterMode, path];
                            if (initializationRequestId != null || sharedNavigationIntentGeneration != null) {
                                filterArgs.push(initializationRequestId);
                            }
                            if (sharedNavigationIntentGeneration != null) {
                                filterArgs.push(sharedNavigationIntentGeneration);
                            }
                            return window.applyBrowseFilter(...filterArgs);
                        })
                            .then((result) => {
                                // Legacy filter implementations resolve without a
                                // value after applying; null/false mean it did not
                                // reach an authoritative commit.
                                if (result !== false && result !== null) {
                                    pendingFilterOutcome = 'applied';
                                    return true;
                                }
                                if (currentConsumerWasSuperseded()) {
                                    pendingFilterOutcome = 'superseded';
                                }
                                return false;
                            })
                            .catch((error) => {
                                console.warn('[App] Failed to apply pending browse filter:', error);
                            })
                            .finally(() => {
                                const ownsCurrentConsumer = ownsPendingFilterConsumer();
                                if (ownsCurrentConsumer
                                    && pendingFilterOutcome !== 'applied'
                                    && currentConsumerWasSuperseded()) {
                                    pendingFilterOutcome = 'superseded';
                                }
                                if (ownsCurrentConsumer
                                    && window.__pendingBrowseFilter === pendingFilter
                                    && (pendingFilterOutcome === 'applied'
                                        || pendingFilterOutcome === 'superseded')) {
                                    delete window.__pendingBrowseFilter;
                                }
                                if (retainedInitializationRequestId != null
                                    && typeof window.__endBrowseUserResultsRequest === 'function') {
                                    window.__endBrowseUserResultsRequest(retainedInitializationRequestId);
                                }
                            });
                    } else if (typeof window.initializeBrowseView === 'function') {
                        window.initializeBrowseView();
                    }
                    break;
                case 'practice':
                    console.log('[App] Practice view activated; loading practice record modules');
                    Promise.resolve()
                        .then(() => (typeof window.ensureBrowseGroup === 'function' ? window.ensureBrowseGroup() : null))
                        .then(() => (typeof window.ensurePracticeSuiteReady === 'function' ? window.ensurePracticeSuiteReady() : null))
                        .then(() => {
                            if (typeof window.ensurePracticeRecordsSync === 'function') {
                                return window.ensurePracticeRecordsSync('practice-view');
                            }
                            if (typeof window.syncPracticeRecords === 'function') {
                                return window.syncPracticeRecords();
                            }
                            if (typeof window.updatePracticeView === 'function') {
                                window.updatePracticeView();
                            }
                            return null;
                        })
                        .catch((error) => {
                            console.error('[App] Failed to activate practice view:', error);
                        });
                    break;
                case 'more':
                    Promise.resolve()
                        .then(() => {
                            if (window.AppEntry && typeof window.AppEntry.ensureMoreToolsGroup === 'function') {
                                return window.AppEntry.ensureMoreToolsGroup();
                            }
                            if (window.AppLazyLoader && typeof window.AppLazyLoader.ensureGroup === 'function') {
                                return window.AppLazyLoader.ensureGroup('more-tools');
                            }
                            return null;
                        })
                        .catch((error) => {
                            console.warn('[App] Failed to load tool modules when activating More view:', error);
                        });
                    break;
                default:
                    break;
            }
        },
        handleCategoryAction(action, category) {
            switch (action) {
                case 'browse':
                    this.browseCategory(category);
                    break;
                case 'practice':
                    this.startCategoryPractice(category);
                    break;
                default:
                    break;
            }
        },
        browseCategory(category, type = null, filterMode = null, path = null) {
            const wasAlreadyInBrowse = this.currentView === 'browse';
            try {
                window.__pendingBrowseFilter = { category, type, filterMode, path };
                const descriptor = Object.getOwnPropertyDescriptor(window, '__browseFilter');
                if (!descriptor || typeof descriptor.set !== 'function') {
                    window.__browseFilter = { category, type, filterMode, path };
                }
            } catch (_) {}
            try {
                if (typeof window.requestBrowseAutoScroll === 'function') {
                    window.requestBrowseAutoScroll(category, type);
                }
            } catch (_) {}
            this.navigateToView('browse');
            try {
                // When transitioning from another view to browse, onViewActivated already consumes pending filter;
                // only apply directly when already on the browse view to avoid double loading.
                if (wasAlreadyInBrowse && typeof window.applyBrowseFilter === 'function' && document.getElementById('browse-view')?.classList.contains('active')) {
                    window.applyBrowseFilter(category, type, filterMode, path);
                    delete window.__pendingBrowseFilter;
                }
            } catch (_) {}
        },
        async startCategoryPractice(category) {
            const examIndex = await window.resolveActiveLibraryIndex();
            const categoryExams = examIndex.filter((exam) => exam.category === category);
            if (categoryExams.length === 0) {
                window.showMessage(`No questions available in category ${category}`, 'warning');
                return;
            }
            const randomExam = categoryExams[Math.floor(Math.random() * categoryExams.length)];
            this.openExam(randomExam.id);
        },
        showExamDetails(examId) {
            if (this.components.examBrowser) {
                this.components.examBrowser.showExamDetails(examId);
            }
        }
    };

    const integratedLifecycleMixin = {
        async initialize() {
            try {
                this.showLoading(true);
                this.updateLoadingMessage('Checking system dependencies...');
                this.checkDependencies();
                this.updateLoadingMessage('Initializing state management...');
                this.initializeGlobalCompatibility();
                this.updateLoadingMessage('Initializing responsive features...');
                this.initializeResponsiveFeatures();
                this.updateLoadingMessage('Loading system components...');
                await this.initializeComponents();
                this.updateLoadingMessage('Setting up event listeners...');
                this.setupEventListeners();
                if (typeof this.initializeSuiteMode === 'function') {
                    this.initializeSuiteMode();
                }
                if (typeof window.initializeLegacyComponents === 'function') {
                    this.updateLoadingMessage('Initializing legacy components...');
                    await window.initializeLegacyComponents();
                }
                this.updateLoadingMessage('Loading initial data...');
                await this.loadInitialData();
                this.updateLoadingMessage('Setting up user interface...');
                this.setupInitialView();
                if (typeof this.startSessionMonitoring === 'function') {
                    this.startSessionMonitoring();
                }
                this.setupGlobalErrorHandling();
                this.isInitialized = true;
                this.showLoading(false);
                this.showUserMessage('System initialized', 'success');
            } catch (error) {
                this.showLoading(false);
                this.handleInitializationError(error);
            }
        },
        handleInitializationError(error) {
            console.error('[App] System initialization failed:', error);
            let userMessage = 'System initialization failed';
            let canRecover = false;
            if (error.message.includes('timeout') || error.message.includes('timed out')) {
                userMessage = 'System component load timed out. Please refresh and try again.';
                canRecover = true;
            } else if (error.message.includes('dependencies') || error.message.includes('dependency')) {
                userMessage = 'System dependency check failed. Please ensure all required files are loaded.';
            } else if (error.message.includes('network') || error.message.includes('Network')) {
                userMessage = 'Network error. Please check your connection and try again.';
                canRecover = true;
            } else {
                userMessage = 'The system encountered an unknown error. Please contact technical support.';
            }
            this.showUserMessage(userMessage, 'error');
            if (window.handleError) {
                window.handleError(error, 'App Initialization');
            }
            this.showFallbackUI(canRecover);
        },
        setupGlobalErrorHandling() {
            window.addEventListener('unhandledrejection', (event) => {
                console.error('[App] Unhandled Promise rejection:', event.reason);
                this.handleGlobalError(event.reason, 'Promise Rejection');
                event.preventDefault();
            });
            window.addEventListener('error', (event) => {
                console.error('[App] JavaScript error:', event.error);
                this.handleGlobalError(event.error, 'JavaScript Error');
            });
        },
        handleGlobalError(error, context) {
            try {
                const normalizedError = error && typeof error === 'object'
                    ? error
                    : { message: String(error || 'Unknown error'), stack: undefined };
                if (!this.globalErrors) {
                    this.globalErrors = [];
                }
                this.globalErrors.push({
                    error: normalizedError.message || String(error),
                    context,
                    timestamp: Date.now(),
                    stack: normalizedError.stack
                });
                if (this.globalErrors.length > 100) {
                    this.globalErrors = this.globalErrors.slice(-50);
                }
                const recentErrors = this.globalErrors.filter((e) => Date.now() - e.timestamp < 60000);
                if (recentErrors.length > 5) {
                    this.showUserMessage('Multiple system errors occurred; refreshing the page is recommended', 'warning');
                } else if (!normalizedError.message || !normalizedError.message.includes('Script error')) {
                    this.showUserMessage('A system error occurred, but you can continue using the app', 'warning');
                }
            } catch (handlingError) {
                console.error('[App] Error handling failed:', handlingError);
            }
        },
        updateLoadingMessage(message) {
            const loadingText = document.querySelector('.loading-text');
            if (loadingText) {
                loadingText.textContent = message;
            }
        },
        showUserMessage(message, type = 'info') {
            if (window.showMessage) {
                window.showMessage(message, type);
            }
        },
        initializeResponsiveFeatures() {
            this.setupResponsiveEvents();
        },
        setupResponsiveEvents() {
            let resizeTimeout;
            window.addEventListener('resize', () => {
                clearTimeout(resizeTimeout);
                resizeTimeout = setTimeout(() => {
                    if (this.responsiveManager) {
                        this.responsiveManager.recalculateLayout();
                    }
                    this.handleResize();
                }, 250);
            });
            window.addEventListener('orientationchange', () => {
                setTimeout(() => {
                    if (this.responsiveManager) {
                        this.responsiveManager.recalculateLayout();
                    }
                    this.adjustForOrientation();
                }, 100);
            });
        },
        adjustForOrientation() {
            const isLandscape = window.innerHeight < window.innerWidth;
            if (isLandscape && window.innerWidth <= 768) {
                document.body.classList.add('mobile-landscape');
                const header = document.querySelector('.main-header');
                if (header) {
                    header.style.padding = '0.5rem 0';
                }
                const statsGrid = document.querySelector('.stats-overview');
                if (statsGrid) {
                    statsGrid.style.gridTemplateColumns = 'repeat(4, 1fr)';
                    statsGrid.style.marginBottom = '1rem';
                }
            } else {
                document.body.classList.remove('mobile-landscape');
                const header = document.querySelector('.main-header');
                if (header) {
                    header.style.padding = '';
                }
                const statsGrid = document.querySelector('.stats-overview');
                if (statsGrid) {
                    statsGrid.style.gridTemplateColumns = '';
                    statsGrid.style.marginBottom = '';
                }
            }
        },
        setupEventListeners() {
            document.addEventListener('click', (e) => {
                const navBtn = e.target.closest('.nav-btn');
                if (navBtn) {
                    const view = navBtn.dataset.view;
                    if (view) {
                        const browseViewAlreadyActive = view === 'browse'
                            && e.__browseNavigationHandled === true
                            && document.getElementById('browse-view')?.classList.contains('active');
                        if (browseViewAlreadyActive) {
                            // The main-nav controller already activated and refreshed Browse.
                            // Keep app state/URL in sync without starting a second render.
                            this.currentView = view;
                            try {
                                const url = new URL(window.location);
                                url.searchParams.set('view', view);
                                window.history.replaceState({}, '', url);
                            } catch (_) { }
                        } else {
                            this.navigateToView(view);
                        }
                    }
                }
                const backBtn = e.target.closest('.btn-back');
                if (backBtn) {
                    this.navigateToView('overview');
                }
                const actionBtn = e.target.closest('[data-action]');
                if (actionBtn) {
                    const action = actionBtn.dataset.action;
                    const category = actionBtn.dataset.category;
                    this.handleCategoryAction(action, category);
                }
            });
            document.addEventListener('visibilitychange', () => {
                if (!document.hidden && this.isInitialized) {
                    this.refreshData();
                }
            });
            document.addEventListener('keydown', (e) => {
                if (e.ctrlKey || e.metaKey) {
                    switch (e.key) {
                        case '1':
                            e.preventDefault();
                            this.navigateToView('overview');
                            break;
                        case '2':
                            e.preventDefault();
                            this.navigateToView('practice');
                            break;
                        case '3':
                            e.preventDefault();
                            this.navigateToView('analysis');
                            break;
                        case '4':
                            e.preventDefault();
                            this.navigateToView('goals');
                            break;
                        default:
                            break;
                    }
                }
            });
        },
        async loadInitialData() {
            try {
                // Browse intent is hydrated once by initializeBrowseView from
                // the canonical lastFilter preference. Data refreshes must not
                // replay an older durable scope into the live state service.
                await this.loadUserStats();
                await this.updateOverviewStats();
            } catch (error) {
                console.error('Failed to load initial data:', error);
            }
        },
        async loadUserStats() {
            const fallback = {
                totalPractices: 0,
                totalTimeSpent: 0,
                averageScore: 0,
                categoryStats: {},
                questionTypeStats: {},
                streakDays: 0,
                lastPracticeDate: null,
                achievements: []
            };
            const stats = Object.assign({}, fallback, await window.AppData.practice.getStats());
            this.userStats = stats;
            return stats;
        },
        async updateOverviewStats() {
            const [examIndex, practiceRecords] = await Promise.all([
                window.resolveActiveLibraryIndex(),
                window.AppData.practice.list({ projection: 'light' })
            ]);
            if (!Array.isArray(examIndex) || !Array.isArray(practiceRecords)) {
                console.warn('[App] Invalid data format in state management');
                return;
            }
            const totalExams = examIndex.length;
            const completedExams = new Set(practiceRecords.map((r) => r.examId)).size;
            const averageAccuracy = this.calculateAverageAccuracy(practiceRecords);
            const studyDays = this.calculateStudyDays(practiceRecords);
            this.updateStatElement('total-exams', totalExams);
            this.updateStatElement('completed-exams', completedExams);
            this.updateStatElement('average-accuracy', `${averageAccuracy}%`);
            this.updateStatElement('study-days', studyDays);
            this.updateCategoryStats(examIndex, practiceRecords);
            this.renderOverviewCards(examIndex);
        },
        updateStatElement(id, value) {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = value;
            }
        },
        calculateAverageAccuracy(records) {
            if (records.length === 0) {
                return 0;
            }
            const totalAccuracy = records.reduce((sum, record) => sum + (record.accuracy || 0), 0);
            return Math.round((totalAccuracy / records.length) * 100);
        },
        calculateStudyDays(records) {
            if (records.length === 0) {
                return 0;
            }
            const dates = new Set(records.map((record) => new Date(record.startTime).toDateString()));
            return dates.size;
        },
        updateCategoryStats(examIndex, practiceRecords) {
            const categories = ['P1', 'P2', 'P3'];
            const list = Array.isArray(examIndex) ? examIndex : [];
            categories.forEach((category) => {
                const categoryExams = list.filter((exam) => exam.category === category);
                const categoryRecords = practiceRecords.filter((record) => {
                    const exam = list.find((e) => e.id === record.examId);
                    return exam && exam.category === category;
                });
                const completed = new Set(categoryRecords.map((r) => r.examId)).size;
                const total = categoryExams.length;
                const progress = total > 0 ? (completed / total) * 100 : 0;
                const progressBar = document.querySelector(`[data-category="${category}"] .progress-fill`);
                if (progressBar) {
                    progressBar.style.width = `${progress}%`;
                    progressBar.dataset.progress = progress;
                }
                const progressText = document.querySelector(`[data-category="${category}"] .progress-text`);
                if (progressText) {
                    progressText.textContent = `${completed}/${total} completed`;
                }
            });
        },
        renderOverviewCards(examIndex) {
            const list = Array.isArray(examIndex) ? examIndex : [];
            const statsService = window.AppServices && window.AppServices.overviewStats;
            const OverviewView = window.AppViews && window.AppViews.OverviewView;
            const container = document.getElementById('category-overview');
            if (!container || !statsService || typeof statsService.calculate !== 'function' || typeof OverviewView !== 'function') {
                return;
            }
            if (!this._overviewViewInstance) {
                this._overviewViewInstance = new OverviewView({ containerSelector: '#category-overview' });
            }
            const stats = statsService.calculate(list);
            const app = this;
            this._overviewViewInstance.render(stats, {
                container,
                actions: {
                    onBrowseCategory(category, type, filterMode, path) {
                        try {
                            if (typeof window.requestBrowseAutoScroll === 'function') {
                                window.requestBrowseAutoScroll(category, type);
                            }
                        } catch (_) {}
                        if (typeof window.browseCategory === 'function') {
                            window.browseCategory(category, type, filterMode, path);
                            return;
                        }
                        if (app && typeof app.browseCategory === 'function') {
                            app.browseCategory(category, type, filterMode, path);
                            return;
                        }
                        try {
                            window.__pendingBrowseFilter = { category: category || 'all', type: type || 'all', filterMode: filterMode || null, path: path || null };
                        } catch (_) {}
                        if (typeof window.showView === 'function') {
                            window.showView('browse', false);
                        }
                    },
                    onRandomPractice(category, type, filterMode, path) {
                        if (window.AppActions && typeof window.AppActions.startRandomPractice === 'function') {
                            window.AppActions.startRandomPractice(category, type, filterMode, path);
                            return;
                        }
                        if (typeof window.showMessage === 'function') {
                            window.showMessage('Random practice module is not ready', 'warning');
                        }
                    },
                    onStartSuite(type) {
                        const ensureSuiteReady = window.AppEntry && typeof window.AppEntry.ensureSessionSuiteReady === 'function'
                            ? window.AppEntry.ensureSessionSuiteReady()
                            : Promise.resolve();
                        Promise.resolve(ensureSuiteReady).then(() => {
                            if (window.AppActions && typeof window.AppActions.startSuitePractice === 'function') {
                                window.AppActions.startSuitePractice({ type });
                                return;
                            }
                            if (typeof window.showMessage === 'function') {
                                window.showMessage('Suite practice module is not ready', 'warning');
                            }
                        }).catch((error) => {
                            console.error('[App] Failed to load suite practice module:', error);
                            if (typeof window.showMessage === 'function') {
                                window.showMessage('Failed to load suite practice module. Please try again later.', 'error');
                            }
                        });
                    },
                    onStartEndless() {
                        if (window.AppActions && typeof window.AppActions.startEndlessPractice === 'function') {
                            Promise.resolve(window.AppActions.startEndlessPractice()).catch((error) => {
                                console.error('[App] Failed to start Endless Mode:', error);
                                if (typeof window.showMessage === 'function') {
                                    window.showMessage('Failed to start Endless Mode. Please try again later.', 'error');
                                }
                            });
                            return;
                        }
                        if (typeof window.showMessage === 'function') {
                            window.showMessage('Endless Mode is not ready. Please try again later.', 'warning');
                        }
                    }
                }
            });
        },
        refreshOverviewData() {
            this.updateOverviewStats();
        },
        isMobile() {
            try {
                return Number(window.innerWidth) <= 768;
            } catch (_) {
                return false;
            }
        },
        handleResize() {
            if (this.isMobile()) {
                document.body.classList.add('mobile');
            } else {
                document.body.classList.remove('mobile');
            }
        },
        async refreshData() {
            try {
                await this.loadInitialData();
                if (this.currentView === 'browse') {
                    // A visibility resume only needs fresh derived progress.
                    // Re-running Browse activation would rehydrate and
                    // normalize the user's live category/mode/path scope.
                    if (typeof window.ensurePracticeRecordsSync === 'function') {
                        await window.ensurePracticeRecordsSync('visibility-resume');
                    } else if (typeof window.syncPracticeRecords === 'function') {
                        await window.syncPracticeRecords();
                    }
                    return;
                }
                this.onViewActivated(this.currentView);
            } catch (error) {
                console.error('Failed to refresh data:', error);
            }
        },
        destroy() {
            window.removeEventListener('resize', this.handleResize);
            if (this.sessionMonitorInterval) {
                clearInterval(this.sessionMonitorInterval);
            }
            if (this._practiceRecorderUpgradeTimer) {
                clearInterval(this._practiceRecorderUpgradeTimer);
                this._practiceRecorderUpgradeTimer = null;
            }
            if (this.examWindows) {
                this.examWindows.forEach((windowData, examId) => {
                    if (windowData.window && !windowData.window.closed) {
                        windowData.window.close();
                    }
                    this.cleanupExamSession(examId);
                });
            }
            if (this.state.practice.selectedRecords) {
                this.state.practice.selectedRecords.clear();
            }
            if (this.state.system.processedSessions) {
                this.state.system.processedSessions.clear();
            }
            if (this.state.system.fallbackExamSessions) {
                this.state.system.fallbackExamSessions.clear();
            }
            Object.values(this.components).forEach((component) => {
                if (component && typeof component.destroy === 'function') {
                    component.destroy();
                }
            });
            this.isInitialized = false;
        }
    };

    Object.assign(
        ExamSystemApp.prototype,
        integratedStateMixin,
        integratedBootstrapMixin,
        integratedLifecycleMixin,
        integratedNavigationMixin,
        integratedFallbackMixin
    );

    function applyMixins() {
        const mixins = global.ExamSystemAppMixins || {};
        Object.assign(
            ExamSystemApp.prototype,
            mixins.examSession || {},
            mixins.suitePractice || {},
            mixins.state || {},
            mixins.bootstrap || {},
            mixins.lifecycle || {},
            mixins.navigation || {},
            mixins.fallback || {}
        );
    }

    applyMixins();
    global.ExamSystemAppMixins = global.ExamSystemAppMixins || {};
    global.ExamSystemAppMixins.__applyToApp = applyMixins;
})(typeof window !== 'undefined' ? window : globalThis);


// Fix 3E: Avoid top-level await in DOMContentLoaded initialization in js/app.js
// Application startup
document.addEventListener('DOMContentLoaded', () => {
    const existingPracticeConfig = (window.practiceConfig && typeof window.practiceConfig === 'object')
        ? window.practiceConfig
        : {};
    const existingSuiteConfig = (existingPracticeConfig.suite && typeof existingPracticeConfig.suite === 'object')
        ? existingPracticeConfig.suite
        : {};
    window.practiceConfig = Object.assign({}, existingPracticeConfig, {
        suite: Object.assign({
            autoAdvanceAfterSubmit: true,
            flowMode: 'classic'
        }, existingSuiteConfig)
    });

    const signalAppCoreReady = () => {
        try {
            window.dispatchEvent(new CustomEvent('appCoreReady'));
        } catch (_) { }
    };

    const startApp = () => {
        try {
            const mixinGlue = window.ExamSystemAppMixins && window.ExamSystemAppMixins.__applyToApp;
            if (typeof mixinGlue === 'function') {
                mixinGlue();
            }
            (function () {
                try {
                    window.app = new ExamSystemApp();
                    Promise.resolve(window.app.initialize())
                        .catch((error) => {
                            console.error('[App] Initialization failed:', error);
                        })
                        .finally(() => {
                            signalAppCoreReady();
                        });
                } catch (e) {
                    console.error('[App] Initialization failed:', e);
                    signalAppCoreReady();
                }
            })();
        } catch (error) {
            console.error('Failed to start application:', error);
            if (window.handleError) {
                window.handleError(error, 'Application Startup');
            } else {
                // Fallback: non-blocking user message if error handler is unavailable
                try {
                    const container = document.getElementById('message-container');
                    if (container) {
                        const msg = document.createElement('div');
                        msg.className = 'message error';
                        msg.textContent = 'System startup failed. Please check the console logs.';
                        container.appendChild(msg);
                    }
                } catch (_) {
                    // no-op
                }
            }
            signalAppCoreReady();
        }
    };

    startApp();
});

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    if (window.app) {
        window.app.destroy();
    }
});
