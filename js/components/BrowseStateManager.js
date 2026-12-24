/**
 * Browse State Manager
 * Manages question bank browse state and filters with full state persistence and rollback support
 */
class BrowseStateManager {
    constructor() {
        this.currentFilter = 'all';
        this.previousFilter = null;
        this.browseHistory = [];
        this.maxHistorySize = 10;
        this.subscribers = [];
        this.state = {
            currentCategory: null,
            currentFrequency: null,
            viewMode: 'grid',
            sortBy: 'title',
            sortOrder: 'asc',
            filters: {
                frequency: 'all',
                status: 'all',
                difficulty: 'all'
            },
            searchQuery: '',
            pagination: {
                page: 1,
                pageSize: 20,
                total: 0
            }
        };

        // Global reference for event delegation
        window.browseStateManager = this;
        
        // Bind method context
        this.handleBrowseNavigation = this.handleBrowseNavigation.bind(this);
        
        // Initialize
        this.initialize();
    }

    /**
     * Initialize the browse state manager
     */
    initialize() {
        console.log('[BrowseStateManager] Initializing browse state manager');
        // Set up event listeners
        this.setupEventListeners();
        this.ready = this.restorePersistentState().finally(() => this.notifySubscribers());
    }

    /**
     * Set up event listeners
     */
    setupEventListeners() {
        // Use event delegation instead of standalone listeners
        if (typeof window.DOM !== 'undefined' && window.DOM.delegate) {
            // Listen for navigation button clicks
            window.DOM.delegate('click', '.nav-btn', function(e) {
                if (this.dataset?.view === 'browse' || this.textContent.includes('Browse')) {
                    window.browseStateManager.handleBrowseNavigation();
                }
            });

            console.log('[BrowseStateManager] Listeners set up via event delegation');
        } else {
            // Fallback to traditional listener
            document.addEventListener('click', (event) => {
                const navBtn = event.target.closest('.nav-btn');
                if (navBtn && (navBtn.dataset?.view === 'browse' || navBtn.textContent.includes('Browse'))) {
                    this.handleBrowseNavigation();
                }
            });
        }

        // Custom and window event listeners (cannot be handled via DOM.delegate)
        document.addEventListener('categoryBrowse', (event) => {
            window.browseStateManager.setBrowseFilter(event.detail.category);
        });

        window.addEventListener('beforeunload', () => {
            window.browseStateManager.saveBrowseState();
        });
    }

    /**
     * Handle browse navigation
     */
    handleBrowseNavigation() {
        console.log('[BrowseStateManager] Recording browse library navigation');

        // The navigation controller distinguishes between entering Browse and re-clicking Browse.
        // Normal entry preserves pending category and persisted preferences; repeated clicks trigger
        // an atomic reset via ExamActions.resetBrowseViewToAll.

        // Record navigation history
        this.addToHistory({
            action: 'navigate_to_browse',
            filter: this.currentFilter,
            timestamp: Date.now()
        });
    }

    /**
     * Set browse filter
     */
    setBrowseFilter(filter) {
        console.log(`[BrowseStateManager] Setting browse filter: ${filter}`);
        
        // Save previous filter
        this.previousFilter = this.currentFilter;
        
        // Set new filter
        this.currentFilter = filter;
        
        // Update global variable (for backward compatibility)
        if (window.currentCategory !== undefined) {
            window.currentCategory = filter;
        }
        
        // Update state
        this.setState({
            currentCategory: filter === 'all' ? null : filter
        });
        
        // Update browse title
        this.updateBrowseTitle(filter);
        
        // Record state change
        this.addToHistory({
            action: 'filter_change',
            from: this.previousFilter,
            to: filter,
            timestamp: Date.now()
        });
        
        // Save state
        this.saveBrowseState();
        
        // Dispatch filter change event
        this.dispatchFilterChangeEvent(filter);
    }

    /**
     * Update state and notify subscribers
     */
    setState(newState) {
        // Record state history
        this.browseHistory.push({
            action: 'state_change',
            previousState: JSON.parse(JSON.stringify(this.state)),
            newState: JSON.parse(JSON.stringify(newState)),
            timestamp: Date.now()
        });
        
        if (this.browseHistory.length > this.maxHistorySize) {
            this.browseHistory.shift();
        }
        
        // Update state
        this.state = { ...this.state, ...newState };
        
        // Notify subscribers
        this.notifySubscribers();
        
        // Persist state
        this.persistState();
    }

    /**
     * Subscribe to state changes
     */
    subscribe(callback) {
        this.subscribers.push(callback);
        
        // Return unsubscribe function
        return () => {
            const index = this.subscribers.indexOf(callback);
            if (index > -1) {
                this.subscribers.splice(index, 1);
            }
        };
    }

    /**
     * Notify all subscribers
     */
    notifySubscribers() {
        this.subscribers.forEach(callback => {
            try {
                callback(this.state);
            } catch (error) {
                console.error('[BrowseStateManager] Subscriber callback error:', error);
            }
        });
    }

    /**
     * Persist state
     */
    async persistState() {
        try {
            const dataToSave = {
                currentFilter: this.currentFilter,
                previousFilter: this.previousFilter,
                state: this.state,
                browseHistory: this.browseHistory.slice(-this.maxHistorySize),
                timestamp: Date.now()
            };
            
            await window.AppData.preferences.patchBrowse({ stateManager: dataToSave });
            console.log('[BrowseStateManager] State persisted');
        } catch (error) {
            console.error('[BrowseStateManager] Failed to persist state:', error);
        }
    }

    /**
     * Restore persisted state
     */
    async restorePersistentState() {
        try {
            await window.AppData.ready;
            const browse = await window.AppData.preferences.getBrowse();
            const savedData = browse && browse.stateManager;
            if (savedData) {
                const data = savedData;
                
                // Restore basic state
                this.previousFilter = data.previousFilter || null;
                this.browseHistory = data.browseHistory || [];
                
                // Restore full state
                if (data.state) {
                    this.state = { ...this.state, ...data.state };
                }
                
                // Reset to 'all' by default so the main browse button shows all exams
                this.currentFilter = 'all';
                this.state.currentCategory = null;
                
                console.log('[BrowseStateManager] Persisted state restored');
            }
        } catch (error) {
            console.error('[BrowseStateManager] Failed to restore persisted state:', error);
            this.resetToDefaults();
        }
    }

    /**
     * Reset to default state
     */
    resetToDefaults() {
        this.currentFilter = 'all';
        this.previousFilter = null;
        this.browseHistory = [];
        this.state = {
            currentCategory: null,
            currentFrequency: null,
            viewMode: 'grid',
            sortBy: 'title',
            sortOrder: 'asc',
            filters: {
                frequency: 'all',
                status: 'all',
                difficulty: 'all'
            },
            searchQuery: '',
            pagination: {
                page: 1,
                pageSize: 20,
                total: 0
            }
        };
    }

    /**
     * Get current state
     */
    getState() {
        return { ...this.state };
    }

    /**
     * Reset to all exams view
     */
    resetToAllExams() {
        console.log('[BrowseStateManager] Resetting to all exams view');
        
        // Save previous state
        this.previousFilter = this.currentFilter;
        
        // Reset filter
        this.currentFilter = 'all';

        // Update global variable
        if (window.currentCategory !== undefined) {
            window.currentCategory = 'all';
        }

        if (typeof window.setBrowseFilterState === 'function') {
            try { window.setBrowseFilterState('all', 'all'); } catch (_) {}
        }

        // Update state
        this.setState({
            currentCategory: null,
            currentFrequency: null,
            filters: {
                frequency: 'all',
                status: 'all',
                difficulty: 'all'
            },
            searchQuery: '',
            pagination: {
                page: 1,
                pageSize: 20,
                total: 0
            }
        });
        
        // Update browse title
        this.updateBrowseTitle('all');
        
        // Clear search state
        this.clearSearchState();
        
        // Record reset action
        this.addToHistory({
            action: 'reset_to_all',
            from: this.previousFilter,
            timestamp: Date.now()
        });
        
        // Save state
        this.persistState();
        
        // Dispatch reset event
        this.dispatchResetEvent();
    }

    /**
     * Update browse title
     */
    updateBrowseTitle(filter) {
        const label = filter === 'all'
            ? 'Browse Library'
            : `${filter} - Browse Library`;
        if (typeof window.setBrowseTitle === 'function') {
            window.setBrowseTitle(label);
            return;
        }
        const browseTitle = document.getElementById('browse-title');
        if (browseTitle) {
            browseTitle.textContent = label;
        }
    }

    /**
     * Clear search state
     */
    clearSearchState() {
        const searchInput = document.getElementById('exam-search-input')
            || document.querySelector('.search-input');
        if (searchInput) {
            searchInput.value = '';
        }
        const clearButton = document.getElementById('search-clear-btn');
        if (clearButton) {
            clearButton.hidden = true;
        }
    }

    /**
     * Save browse state (compatibility method)
     */
    saveBrowseState() {
        this.persistState();
    }

    /**
     * Restore browse state (compatibility method)
     */
    restoreBrowseState() {
        this.restorePersistentState();
    }

    /**
     * Add an entry to history
     */
    addToHistory(historyItem) {
        this.browseHistory.push(historyItem);
        
        // Cap history size
        if (this.browseHistory.length > this.maxHistorySize) {
            this.browseHistory.shift();
        }
    }

    /**
     * Clear browse history
     */
    clearBrowseHistory() {
        this.browseHistory = [];
        this.saveBrowseState();
        console.log('[BrowseStateManager] Browse history cleared');
    }

    /**
     * Get current filter
     */
    getCurrentFilter() {
        return this.currentFilter;
    }

    /**
     * Get previous filter
     */
    getPreviousFilter() {
        return this.previousFilter;
    }

    /**
     * Get browse history
     */
    getBrowseHistory() {
        return [...this.browseHistory];
    }

    /**
     * Check whether navigating back to the previous state is possible
     */
    canGoBack() {
        return this.previousFilter !== null && this.previousFilter !== this.currentFilter;
    }

    /**
     * Return to the previous browse state
     */
    goBack() {
        if (this.canGoBack()) {
            const backToFilter = this.previousFilter;
            this.setBrowseFilter(backToFilter);
            
            console.log(`[BrowseStateManager] Returned to previous state: ${backToFilter}`);
            return true;
        }
        return false;
    }

    /**
     * Dispatch filter change event
     */
    dispatchFilterChangeEvent(filter) {
        const event = new CustomEvent('browseFilterChanged', {
            detail: {
                filter: filter,
                previousFilter: this.previousFilter,
                timestamp: Date.now()
            }
        });
        document.dispatchEvent(event);
    }

    /**
     * Dispatch reset event
     */
    dispatchResetEvent() {
        const event = new CustomEvent('browseReset', {
            detail: {
                previousFilter: this.previousFilter,
                timestamp: Date.now()
            }
        });
        document.dispatchEvent(event);
    }

    /**
     * Get browse statistics
     */
    getBrowseStats() {
        const filterCounts = {};
        this.browseHistory.forEach(item => {
            if (item.action === 'filter_change') {
                filterCounts[item.to] = (filterCounts[item.to] || 0) + 1;
            }
        });

        return {
            currentFilter: this.currentFilter,
            previousFilter: this.previousFilter,
            historySize: this.browseHistory.length,
            filterUsage: filterCounts,
            lastActivity: this.browseHistory.length > 0 ? 
                this.browseHistory[this.browseHistory.length - 1].timestamp : null
        };
    }

    /**
     * Reset browse state manager
     */
    reset() {
        console.log('[BrowseStateManager] Resetting browse state manager');
        
        this.currentFilter = 'all';
        this.previousFilter = null;
        this.browseHistory = [];
        
        // Update UI
        this.updateBrowseTitle('all');
        this.clearSearchState();
        
        // Update global variable
        if (window.currentCategory !== undefined) {
            window.currentCategory = 'all';
        }
        
        // Save reset state
        this.saveBrowseState();
        
        // Dispatch reset event
        this.dispatchResetEvent();
    }

    /**
     * Export browse history
     */
    exportBrowseHistory() {
        const exportData = {
            currentFilter: this.currentFilter,
            previousFilter: this.previousFilter,
            browseHistory: this.browseHistory,
            stats: this.getBrowseStats(),
            exportTime: new Date().toISOString()
        };
        
        return JSON.stringify(exportData, null, 2);
    }

    /**
     * Import browse history
     */
    importBrowseHistory(importData) {
        try {
            const data = typeof importData === 'string' ? JSON.parse(importData) : importData;
            
            if (data.browseHistory && Array.isArray(data.browseHistory)) {
                this.browseHistory = data.browseHistory.slice(-this.maxHistorySize);
                this.saveBrowseState();
                
                console.log('[BrowseStateManager] Browse history imported successfully');
                return true;
            } else {
                throw new Error('Invalid import data format');
            }
        } catch (error) {
            console.error('[BrowseStateManager] Failed to import browse history:', error);
            return false;
        }
    }
}

// Export class
window.BrowseStateManager = BrowseStateManager;
