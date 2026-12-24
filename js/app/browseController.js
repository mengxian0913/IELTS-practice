/**
 * Browse Controller - Exam Library Browse Controller
 * 
 * Responsibilities:
 * 1. Manage browse modes (default mode, P1 frequency mode, P4 frequency mode)
 * 2. Dynamically render filter buttons
 * 3. Implement frequency filtering logic
 * 4. Manage and persist browse state
 */

(function (global) {
    'use strict';

    // ============================================================================
    // Data Structure Definitions
    // ============================================================================

    /**
     * Browse mode configurations
     * 
     * Design principles:
     * - Eliminate special cases: P4's "All" button is handled uniformly via configuration
     * - Data-driven: all buttons and filter logic are defined by configuration
     */
    const BROWSE_MODES = {
        // Default mode: All / Reading / Listening
        'default': {
            id: 'default',
            filters: [
                { id: 'all', label: 'All', type: 'all' },
                { id: 'reading', label: 'Reading', type: 'reading' },
                { id: 'listening', label: 'Listening', type: 'listening' }
            ],
            filterLogic: 'type-based'
        },

        // P1 frequency mode: Ultra-High / High / Medium
        'frequency-p1': {
            id: 'frequency-p1',
            basePath: 'ListeningPractice/100 P1',
            filters: [
                { id: 'ultra-high', label: 'Ultra-High', folder: 'P1 Ultra-High (43)' },
                { id: 'high', label: 'High', folder: 'P1 High (35)' },
                { id: 'medium', label: 'Medium', folder: 'P1 Medium (48)' }
            ],
            filterLogic: 'folder-based',
            folderMap: {
                'ultra-high': ['P1 Ultra-High (43)'],
                'high': ['P1 High (35)'],
                'medium': ['P1 Medium (48)']
            }
        },

        // P4 frequency mode: All / Ultra-High / High / Medium
        'frequency-p4': {
            id: 'frequency-p4',
            basePath: 'ListeningPractice/100 P4',
            filters: [
                { id: 'all', label: 'All', folder: 'numbered' },
                { id: 'ultra-high', label: 'Ultra-High', folder: 'P4 Ultra-High (51)' },
                { id: 'high', label: 'High', folder: 'P4 High (52)' },
                { id: 'medium', label: 'Medium', folder: 'P4 Medium (64)' }
            ],
            filterLogic: 'folder-based',
            folderMap: {
                'all': ['1-10', '11-20', '21-30', '31-40', '41-50',
                    '51-60', '61-70', '71-80', '81-90', '91-100'],
                'ultra-high': ['P4 Ultra-High (51)'],
                'high': ['P4 High (52)'],
                'medium': ['P4 Medium (64)']
            }
        }
    };

    function hasListeningEntries(index) {
        return (Array.isArray(index) ? index : []).some((exam) => {
            return exam && exam.type === 'listening';
        });
    }

    function hasActiveListeningLibrary(index) {
        if (typeof global.hasActiveListeningLibrary === 'function') {
            return global.hasActiveListeningLibrary(index);
        }
        return hasListeningEntries(index);
    }

    function isListeningMode(mode) {
        const config = BROWSE_MODES[mode];
        return !!(config && config.filterLogic === 'folder-based');
    }

    function isReadingMemorizeBrowseMode() {
        return global.__readingMemorizeBrowseMode === true
            || String(global.__browseMemorizeFilterMode || '') === 'reading-memorize';
    }

    // ============================================================================
    // BrowseController Class
    // ============================================================================

    class BrowseController {
        constructor() {
            this.currentMode = 'default';
            this.activeFilter = 'all';
            this.buttonContainer = null;
            this.filterInteractionId = 0;
        }

        /**
         * Initialize controller
         * @param {string} containerId - DOM ID of the button container
         */
        initialize(containerId = 'type-filter-buttons', examIndex = []) {
            this.buttonContainer = document.getElementById(containerId);
            if (!this.buttonContainer) {
                console.warn('[BrowseController] Button container not found:', containerId);
                return false;
            }

            // Restore mode from global state
            this.restoreMode(examIndex);

            // Render initial filter buttons
            this.renderFilterButtons(examIndex);

            return true;
        }

        /**
         * Set browse mode
         * @param {string} mode - Mode ID (default | frequency-p1 | frequency-p4)
         */
        setMode(mode, examIndex = [], renderRequestId = null, options = {}) {
            if (isReadingMemorizeBrowseMode()) {
                mode = 'default';
            }
            if (!BROWSE_MODES[mode]) {
                console.warn('[BrowseController] Invalid mode:', mode);
                return;
            }

            const nextMode = isListeningMode(mode) && !hasActiveListeningLibrary(examIndex)
                ? 'default'
                : mode;
            this.currentMode = nextMode;
            this.activeFilter = isReadingMemorizeBrowseMode() ? 'reading' : 'all';

            // Save to global state
            this.saveMode();

            // Re-render filter buttons
            this.renderFilterButtons(examIndex);

            // Apply filter
            if (!options.skipApply) {
                return this.applyFilter(this.activeFilter, examIndex, renderRequestId, options);
            }
            return undefined;
        }

        /**
         * Get current mode configuration
         * @returns {Object} Mode configuration object
         */
        getCurrentModeConfig() {
            return BROWSE_MODES[this.currentMode] || BROWSE_MODES.default;
        }

        /**
         * Render filter buttons
         */
        renderFilterButtons(examIndex = []) {
            if (!this.buttonContainer) {
                return;
            }

            const config = this.getCurrentModeConfig();
            const filters = this.getVisibleFilters(config, examIndex);
            if (!filters.some((filter) => filter.id === this.activeFilter)) {
                this.activeFilter = filters.length ? filters[0].id : 'all';
            }

            // Clear existing buttons
            this.buttonContainer.innerHTML = '';

            // Ensure container has the segmented control class
            if (this.buttonContainer.classList
                && typeof this.buttonContainer.classList.contains === 'function'
                && !this.buttonContainer.classList.contains('shui-segmented-control')) {
                this.buttonContainer.classList.add('shui-segmented-control');
            }

            // Generate new buttons
            filters.forEach(filter => {
                const button = document.createElement('button');
                button.className = 'shui-segmented-btn';
                button.textContent = filter.label;
                button.dataset.filterId = filter.id;
                if (filter.type) {
                    button.dataset.filterType = filter.type;
                }

                // Set active state
                if (filter.id === this.activeFilter) {
                    button.classList.add('active');
                }
                button.setAttribute('aria-pressed', filter.id === this.activeFilter ? 'true' : 'false');

                // Bind click event
                button.addEventListener('click', async () => {
                    const interactionId = ++this.filterInteractionId;
                    const renderRequestId = typeof global.__beginBrowseUserResultsRequest === 'function'
                        ? global.__beginBrowseUserResultsRequest()
                        : (typeof global.__beginBrowseResultsRequest === 'function'
                            ? global.__beginBrowseResultsRequest()
                            : null);
                    const foregroundEpoch = typeof global.__captureBrowseForegroundRenderEpoch === 'function'
                        ? global.__captureBrowseForegroundRenderEpoch()
                        : null;
                    try {
                        const index = await global.resolveActiveLibraryIndex();
                        if (interactionId !== this.filterInteractionId) {
                            return;
                        }
                        if (renderRequestId != null
                            && typeof global.__isBrowseResultsRequestCurrent === 'function'
                            && !global.__isBrowseResultsRequestCurrent(renderRequestId)) {
                            return;
                        }
                        await Promise.resolve(this.handleFilterClick(
                            filter.id,
                            index,
                            renderRequestId,
                            { foregroundEpoch }
                        ));
                    } catch (error) {
                        console.error('[BrowseController] Failed to read active library index:', error);
                    } finally {
                        if (typeof global.__endBrowseUserResultsRequest === 'function') {
                            global.__endBrowseUserResultsRequest(renderRequestId);
                        }
                    }
                });

                this.buttonContainer.appendChild(button);
            });

            // Sync segmented control sliding indicator
            if (typeof global.updateSegmentedIndicators === 'function') {
                setTimeout(global.updateSegmentedIndicators, 20);
            }
        }

        getVisibleFilters(config, examIndex = []) {
            const normalized = config || this.getCurrentModeConfig();
            const filters = Array.isArray(normalized.filters) ? normalized.filters : [];
            if (isReadingMemorizeBrowseMode()) {
                return BROWSE_MODES.default.filters.filter((filter) => filter.type === 'reading');
            }
            if (normalized.id === 'default' && !hasActiveListeningLibrary(examIndex)) {
                return filters.filter((filter) => filter.type !== 'listening');
            }
            if (isListeningMode(normalized.id) && !hasActiveListeningLibrary(examIndex)) {
                return BROWSE_MODES.default.filters.filter((filter) => filter.type !== 'listening');
            }
            return filters.slice();
        }

        /**
         * Handle filter button click
         * @param {string} filterId - Filter ID
         */
        handleFilterClick(filterId, examIndex = [], renderRequestId = null, options = {}) {
            this.activeFilter = filterId;

            // Update button active states
            this.updateButtonStates();

            // Apply filter
            return this.applyFilter(filterId, examIndex, renderRequestId, options);
        }

        /**
         * Update button active states
         */
        updateButtonStates() {
            if (!this.buttonContainer) {
                return;
            }

            const buttons = this.buttonContainer.querySelectorAll('.shui-segmented-btn');
            buttons.forEach(button => {
                const filterId = button.dataset.filterId;
                if (filterId === this.activeFilter) {
                    button.classList.add('active');
                    button.setAttribute('aria-pressed', 'true');
                } else {
                    button.classList.remove('active');
                    button.setAttribute('aria-pressed', 'false');
                }
            });
        }

        /**
         * Apply filter
         * @param {string} filterId - Filter ID
         */
        applyFilter(filterId, examIndex = [], renderRequestId = null, options = {}) {
            const config = this.getCurrentModeConfig();

            if (config.filterLogic === 'type-based') {
                // Default mode: filter by type
                return this.filterByType(filterId, examIndex, renderRequestId, options);
            } else if (config.filterLogic === 'folder-based') {
                // Frequency mode: filter by folder
                return this.filterByFolder(filterId, examIndex, renderRequestId, options);
            }
            return undefined;
        }

        /**
         * Filter by type (default mode)
         * @param {string} type - Type (all | reading | listening)
         */
        filterByType(type, examIndex = [], renderRequestId = null, options = {}) {
            // Call the global filterByType function
            if (typeof global.filterByType === 'function') {
                return global.filterByType(type, examIndex, renderRequestId, options);
            } else {
                console.warn('[BrowseController] filterByType function is not defined');
            }
            return undefined;
        }

        /**
         * Filter by folder (frequency mode)
         * @param {string} filterId - Filter ID
         */
        filterExamsByFolder(examIndex = [], filterId = this.activeFilter) {
            const config = this.getCurrentModeConfig();
            const basePath = global.__browsePath || config.basePath || null;
            const folders = config.folderMap[filterId];

            // Allow the "All" filter to filter only by basePath (frequency-p1 has no "All" button)
            const isAllFilter = filterId === 'all';
            if (!folders && !isAllFilter) {
                return null;
            }

            return (Array.isArray(examIndex) ? examIndex : []).filter(exam => {
                if (!exam || !exam.path) {
                    return false;
                }

                if (basePath && !exam.path.includes(basePath)) {
                    return false;
                }

                // "All" filters by basePath only
                if (isAllFilter) {
                    return true;
                }

                // Check whether the path includes any target folder
                return folders.some(folder => {
                    return exam.path.includes(folder);
                });
            });
        }

        filterByFolder(filterId, examIndex = [], renderRequestId = null, options = {}) {
            if (renderRequestId != null
                && typeof global.__isBrowseResultsRequestCurrent === 'function'
                && !global.__isBrowseResultsRequestCurrent(renderRequestId)) {
                return;
            }
            const filtered = this.filterExamsByFolder(examIndex, filterId);
            if (!Array.isArray(filtered)) {
                console.warn('[BrowseController] Folder mapping not found:', filterId);
                return;
            }

            // An active search query must continue constraining folder results; when empty,
            // terminate rendering at the controller layer to avoid main -> ExamActions -> controller -> main recursion.
            const searchInput = document.getElementById('exam-search-input')
                || (typeof document.querySelector === 'function'
                    ? document.querySelector('.search-input')
                    : null);
            const hasActiveQuery = !!(searchInput
                && typeof searchInput.value === 'string'
                && searchInput.value.trim());
            if (hasActiveQuery && typeof global.__renderBrowseResultsForState === 'function') {
                return global.__renderBrowseResultsForState(filtered, renderRequestId, {
                    foregroundEpoch: options.foregroundEpoch
                });
            }
            if (!options.recoveryManaged
                && renderRequestId != null
                && typeof global.__commitForegroundBrowseResults === 'function') {
                return global.__commitForegroundBrowseResults(
                    renderRequestId,
                    options.foregroundEpoch,
                    (commitReceipt) => {
                        const committed = this.displayFilteredExams(filtered, { commitReceipt });
                        return committed === false ? false : filtered;
                    }
                );
            }
            const committed = this.displayFilteredExams(filtered, {
                commitReceipt: options.commitReceipt
            });
            if (committed === false) {
                return false;
            }
            return filtered;
        }
        /**
         * Display filtered exams
         * @param {Array} exams - Array of exams
         */
        displayFilteredExams(exams, options = {}) {
            // DOM commit is the authority. Do not publish filtered state or
            // post-render effects when no renderer/container accepted it.
            const displayed = typeof global.displayExams === 'function'
                ? global.displayExams(exams, { commitReceipt: options.commitReceipt })
                : false;
            if (displayed !== true) {
                return false;
            }

            if (typeof global.setFilteredExamsState === 'function') {
                global.setFilteredExamsState(exams);
            }

            // Handle post-render logic
            if (typeof global.handlePostExamListRender === 'function') {
                const category = global.getCurrentCategory ? global.getCurrentCategory() : 'all';
                const type = global.getCurrentExamType ? global.getCurrentExamType() : 'all';
                global.handlePostExamListRender(exams, { category, type });
            }
            return true;
        }

        /**
         * Save mode to global state
         */
        saveMode() {
            try {
                global.__browseFilterMode = this.currentMode;
            } catch (error) {
                console.warn('[BrowseController] Failed to save mode:', error);
            }
        }

        /**
         * Restore mode from global state
         */
        restoreMode(examIndex = []) {
            try {
                const savedMode = global.__browseFilterMode;
                if (savedMode && BROWSE_MODES[savedMode]) {
                    this.currentMode = isListeningMode(savedMode) && !hasActiveListeningLibrary(examIndex)
                        ? 'default'
                        : savedMode;
                }
            } catch (error) {
                console.warn('[BrowseController] Failed to restore mode:', error);
            }
        }

        /**
         * Reset to default mode
         */
        resetToDefault(examIndex = [], renderRequestId = null, options = {}) {
            return this.setMode('default', examIndex, renderRequestId, options);
        }

        // ============================================================================
        // Phase 2: Filter State Management Migration
        // ============================================================================

        /**
         * Set browse filter state
         * @param {string} category - Category (all, reading, listening)
         * @param {string} type - Type (all, reading, listening)
         */
        setBrowseFilterState(category, type) {
            if (global.appStateService) {
                global.appStateService.setBrowseFilter({ category, type });
            }
            this.updateBrowseTitle();
        }

        /**
         * Get current category
         * @returns {string}
         */
        getCurrentCategory() {
            if (global.appStateService) {
                return global.appStateService.getBrowseFilter().category || 'all';
            }
            return 'all';
        }

        /**
         * Get current exam type
         * @returns {string}
         */
        getCurrentExamType() {
            if (global.appStateService) {
                return global.appStateService.getBrowseFilter().type || 'all';
            }
            return 'all';
        }

        /**
         * Update browse header title
         */
        updateBrowseTitle() {
            const titleElement = document.getElementById('browse-title');
            if (!titleElement) return;
            if (typeof global.syncReadingMemorizeBrowseModeUI === 'function') {
                global.syncReadingMemorizeBrowseModeUI();
            }

            if (isReadingMemorizeBrowseMode()) {
                titleElement.textContent = 'Reading Review Selection';
                return;
            }

            const category = this.getCurrentCategory();
            const mode = this.currentMode;

            let title = 'Exam Library';

            if (mode === 'frequency-p1') {
                title = 'P1 Frequency Mode';
            } else if (mode === 'frequency-p4') {
                title = 'P4 Frequency Mode';
            } else {
                // Default mode
                const map = {
                    'all': 'All Questions',
                    'reading': 'Reading Comprehension',
                    'listening': 'Listening Practice'
                };
                title = map[category] || 'Exam Library';
            }

            titleElement.textContent = title;
        }

        /**
         * Clear pending auto-scroll request
         */
        clearPendingBrowseAutoScroll() {
            if (typeof global.clearPendingBrowseAutoScroll === 'function'
                && global.clearPendingBrowseAutoScroll !== this.clearPendingBrowseAutoScroll) {
                try {
                    global.clearPendingBrowseAutoScroll();
                    return;
                } catch (error) {
                    console.warn('[BrowseController] Failed to clear auto-scroll request:', error);
                }
            }
        }

        /**
         * Apply browse filter (unified entry point)
         * @param {string} category 
         * @param {string} type 
         * @param {Object} options - Optional parameters { path, filterMode }
         */
        applyBrowseFilter(category, type, options = {}) {
            const normalizedOptions = options || {};
            if (isReadingMemorizeBrowseMode()) {
                category = 'all';
                type = 'reading';
                this.currentMode = 'default';
                this.activeFilter = 'reading';
            }
            // 1. Update state
            this.setBrowseFilterState(category, type);

            // 2. Process extra options (path, filterMode)
            if (normalizedOptions.path) {
                global.__browsePath = normalizedOptions.path;
            }
            if (normalizedOptions.filterMode) {
                global.__browseFilterMode = normalizedOptions.filterMode;
            }

            // 3. Update title
            this.updateBrowseTitle();

            // 4. Call ExamActions.loadExamList to execute filtering and rendering.
            // This ensures all logic (including frequency mode, pinning, etc.) is handled uniformly by ExamActions.
            if (typeof global.loadExamList === 'function') {
                global.loadExamList(normalizedOptions.examIndex || null);
            } else {
                console.warn('[BrowseController] Cannot load exam list: loadExamList is not defined');
            }
        }

        // ============================================================================
        // Phase 2: Global Instance Migration (examListViewInstance)
        // ============================================================================

        getExamListView() {
            return this._examListViewInstance || null;
        }

        setExamListView(instance) {
            this._examListViewInstance = instance;
            return instance;
        }
    }
    // Export to global scope
    // ============================================================================

    global.BrowseController = BrowseController;
    global.BROWSE_MODES = BROWSE_MODES;
    global.refreshListeningAvailabilityUI = function refreshListeningAvailabilityUI(index) {
        const examIndex = Array.isArray(index) ? index : [];
        const listeningAvailable = hasListeningEntries(examIndex);
        const controller = global.browseController || null;

        if (controller && isListeningMode(controller.currentMode) && !listeningAvailable) {
            controller.currentMode = 'default';
            controller.activeFilter = 'all';
            try { global.__browseFilterMode = 'default'; } catch (_) { }
            try { global.__browsePath = null; } catch (_) { }
            if (typeof controller.setBrowseFilterState === 'function') {
                controller.setBrowseFilterState('all', 'all');
            }
        }

        if (controller && controller.getCurrentExamType && controller.getCurrentExamType() === 'listening' && !listeningAvailable) {
            controller.activeFilter = 'all';
            if (typeof controller.setBrowseFilterState === 'function') {
                controller.setBrowseFilterState('all', 'all');
            }
        }

        if (controller && controller.buttonContainer) {
            controller.renderFilterButtons(examIndex);
        } else {
            const container = global.document && global.document.getElementById('type-filter-buttons');
            const listeningButtons = container
                ? container.querySelectorAll('[data-filter-type="listening"], [data-filter-id="listening"]')
                : [];
            Array.prototype.forEach.call(listeningButtons, (button) => {
                button.hidden = !listeningAvailable;
                button.setAttribute('aria-hidden', listeningAvailable ? 'false' : 'true');
            });
        }

        if (typeof global.updateSegmentedIndicators === 'function') {
            setTimeout(global.updateSegmentedIndicators, 20);
        }
    };

    // Create global instance
    global.browseController = new BrowseController();

    console.log('[BrowseController] Module loaded');

})(window);
