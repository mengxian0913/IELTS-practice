/**
 * VocabListSwitcher - Vocabulary List Switcher Component
 * 
 * Features:
 * - Displays a vocabulary list switcher menu in the top-right corner of the vocabulary view
 * - Supports switching between different vocabulary lists (P1, P4, Comprehensive, Custom)
 * - Displays word counts for each vocabulary list
 * - Saves the user's vocabulary list preference
 */
(function(window) {
    'use strict';

    class VocabListSwitcher {
        constructor(vocabStore) {
            if (!vocabStore) {
                throw new Error('[VocabListSwitcher] vocabStore is required');
            }
            
            this.vocabStore = vocabStore;
            this.container = null;
            this.dropdownVisible = false;
            this.currentListId = null;
            this.previousListId = null; // Used for error rollback
            this.switchRequestId = 0;
            this.switchTail = Promise.resolve();
            
            // Bind event handlers
            this.handleMenuButtonClick = this.handleMenuButtonClick.bind(this);
            this.handleListOptionClick = this.handleListOptionClick.bind(this);
            this.handleDocumentClick = this.handleDocumentClick.bind(this);
        }

        /**
         * Render the vocabulary list switcher into the target container
         * @param {HTMLElement} container - Container element
         */
        render(container) {
            if (!container || !(container instanceof HTMLElement)) {
                console.error('[VocabListSwitcher] Invalid container element');
                return;
            }

            this.container = container;
            
            // Get the currently active list ID
            this.currentListId = this.vocabStore.getActiveListId();
            this.previousListId = this.currentListId;

            // Create switcher HTML structure
            const switcherHTML = `
                <div class="vocab-list-switcher">
                    <button class="switcher-btn" id="vocab-list-menu-btn" type="button" aria-label="Switch vocabulary list">
                        <span class="current-list-icon"></span>
                        <span class="current-list-name"></span>
                        <span class="dropdown-icon">▼</span>
                    </button>
                    <div class="switcher-dropdown" id="vocab-list-dropdown" style="display: none;" role="menu">
                        <div class="dropdown-content">
                            ${this.renderListOptions()}
                        </div>
                    </div>
                </div>
            `;

            // Insert into container
            container.innerHTML = switcherHTML;

            // Update current list display
            this.updateCurrentListDisplay();

            // Attach event listeners
            this.attachEventListeners();

            // Initialize list word counts
            this.updateListCounts();
        }

        /**
         * Render the list of vocabulary options
         * @returns {string} HTML string
         */
        renderListOptions() {
            const lists = this.vocabStore.VOCAB_LISTS;
            const availableLists = this.vocabStore.getAvailableLists();
            
            if (!availableLists || availableLists.length === 0) {
                return '<div class="list-option-empty">No vocabulary lists available</div>';
            }

            return availableLists.map(list => {
                const isActive = list.id === this.currentListId;
                const activeClass = isActive ? 'active' : '';
                
                return `
                    <div class="list-option ${activeClass}" 
                         data-list-id="${list.id}" 
                         role="menuitem"
                         tabindex="0">
                        <span class="list-icon">${list.icon}</span>
                        <span class="list-name">${list.name}</span>
                        <span class="list-count" data-list-id="${list.id}">
                            <span class="count-loading">...</span>
                        </span>
                        ${isActive ? '<span class="active-indicator">✓</span>' : ''}
                    </div>
                `;
            }).join('');
        }

        /**
         * Update the display of the current vocabulary list
         */
        updateCurrentListDisplay() {
            if (!this.container) return;

            const lists = this.vocabStore.VOCAB_LISTS;
            const currentList = lists[this.currentListId];
            
            if (!currentList) {
                console.warn('[VocabListSwitcher] Current list not found:', this.currentListId);
                return;
            }

            const iconEl = this.container.querySelector('.current-list-icon');
            const nameEl = this.container.querySelector('.current-list-name');

            if (iconEl) {
                iconEl.textContent = currentList.icon;
            }
            if (nameEl) {
                nameEl.textContent = currentList.name;
            }
        }

        /**
         * Sync internal state and display when the list is switched externally (e.g. import/restore).
         * @returns {boolean} Whether sync succeeded
         */
        syncFromStore() {
            const activeListId = this.vocabStore.getActiveListId();
            if (!activeListId || !this.vocabStore.VOCAB_LISTS[activeListId]) {
                return false;
            }
            this.currentListId = activeListId;
            this.previousListId = activeListId;
            this.updateCurrentListDisplay();
            this.refreshListOptions();
            return true;
        }

        /**
         * Attach event listeners
         */
        attachEventListeners() {
            if (!this.container) return;

            const menuBtn = this.container.querySelector('#vocab-list-menu-btn');
            if (menuBtn) {
                menuBtn.addEventListener('click', this.handleMenuButtonClick);
            }

            // Attach click event for list options (delegated)
            const dropdown = this.container.querySelector('#vocab-list-dropdown');
            if (dropdown) {
                dropdown.addEventListener('click', this.handleListOptionClick);
            }

            // Close dropdown when clicking outside
            document.addEventListener('click', this.handleDocumentClick);
        }

        /**
         * Detach event listeners
         */
        detachEventListeners() {
            if (!this.container) return;

            const menuBtn = this.container.querySelector('#vocab-list-menu-btn');
            if (menuBtn) {
                menuBtn.removeEventListener('click', this.handleMenuButtonClick);
            }

            const dropdown = this.container.querySelector('#vocab-list-dropdown');
            if (dropdown) {
                dropdown.removeEventListener('click', this.handleListOptionClick);
            }

            document.removeEventListener('click', this.handleDocumentClick);
        }

        /**
         * Handle menu button click
         * @param {Event} event
         */
        handleMenuButtonClick(event) {
            event.stopPropagation();
            this.toggleDropdown();
        }

        /**
         * Handle vocabulary list option click
         * @param {Event} event
         */
        handleListOptionClick(event) {
            const listOption = event.target.closest('.list-option');
            if (!listOption) return;

            const listId = listOption.dataset.listId;
            if (!listId) return;

            // If clicking the currently active list, just close the dropdown
            if (listId === this.currentListId) {
                this.hideDropdown();
                return;
            }

            // Switch to the new list
            this.switchList(listId);
        }

        /**
         * Handle document click (close dropdown)
         * @param {Event} event
         */
        handleDocumentClick(event) {
            if (!this.container) return;
            
            // Do not close if clicking inside the switcher
            if (this.container.contains(event.target)) {
                return;
            }

            // Close dropdown
            if (this.dropdownVisible) {
                this.hideDropdown();
            }
        }

        /**
         * Toggle dropdown visibility
         */
        toggleDropdown() {
            if (this.dropdownVisible) {
                this.hideDropdown();
            } else {
                this.showDropdown();
            }
        }

        /**
         * Show dropdown menu
         */
        showDropdown() {
            if (!this.container) return;

            const dropdown = this.container.querySelector('#vocab-list-dropdown');
            if (dropdown) {
                dropdown.style.display = 'block';
                this.dropdownVisible = true;

                // Update list word counts
                this.updateListCounts();
            }
        }

        /**
         * Hide dropdown menu
         */
        hideDropdown() {
            if (!this.container) return;

            const dropdown = this.container.querySelector('#vocab-list-dropdown');
            if (dropdown) {
                dropdown.style.display = 'none';
                this.dropdownVisible = false;
            }
        }

        /**
         * Switch vocabulary list
         * @param {string} listId - Vocabulary list ID
         */
        switchList(listId) {
            if (!listId || typeof listId !== 'string') {
                console.error('[VocabListSwitcher] Invalid list ID:', listId);
                return Promise.resolve(false);
            }

            const lists = this.vocabStore.VOCAB_LISTS;
            if (!lists[listId]) {
                console.error('[VocabListSwitcher] Unknown list ID:', listId);
                return Promise.resolve(false);
            }

            const requestId = ++this.switchRequestId;
            const run = () => this.performSwitch(listId, requestId);
            const pending = this.switchTail.then(run, run);
            this.switchTail = pending.catch(() => false);
            return pending;
        }

        async performSwitch(listId, requestId) {
            if (requestId !== this.switchRequestId) {
                return false;
            }

            const previousListId = this.currentListId;
            this.previousListId = previousListId;

            try {
                // Show loading state
                this.showLoadingState(listId);

                // Load the new vocabulary list
                const list = await this.vocabStore.loadList(listId);

                if (requestId !== this.switchRequestId) {
                    return false;
                }

                if (!list) {
                    // List is empty or failed to load
                    this.showEmptyListMessage(listId);
                    await this.rollbackToPreviousList(previousListId, requestId);
                    return false;
                }

                // Switch to the new vocabulary list
                const success = await this.vocabStore.setActiveList(list);

                if (!success) {
                    throw new Error('Failed to set active list');
                }

                // If a newer selection arrived during activation, let the latest queued request own the final state.
                if (requestId !== this.switchRequestId) {
                    return false;
                }

                // Update current list ID
                this.currentListId = listId;

                // Update UI display
                this.updateCurrentListDisplay();
                this.refreshListOptions();

                // Close dropdown menu
                this.hideDropdown();

                // Dispatch vocabulary list switch event for external listeners
                this.dispatchSwitchEvent(listId, list);

                console.log('[VocabListSwitcher] Switched vocabulary list:', listId);
                return true;

            } catch (error) {
                if (requestId !== this.switchRequestId) {
                    return false;
                }
                console.error('[VocabListSwitcher] Failed to switch vocabulary list:', error);
                
                // Roll back to the previous list
                await this.rollbackToPreviousList(previousListId, requestId);
                
                // Show error message
                if (requestId === this.switchRequestId) {
                    this.showErrorMessage('Failed to load vocabulary list. Please try again.');
                }
                return false;
            }
        }

        /**
         * Show loading state
         * @param {string} listId - Vocabulary list ID
         */
        showLoadingState(listId) {
            if (!this.container) return;

            const listOption = this.container.querySelector(`.list-option[data-list-id="${listId}"]`);
            if (listOption) {
                listOption.classList.add('loading');
            }
        }

        /**
         * Refresh the list of vocabulary options
         */
        refreshListOptions() {
            if (!this.container) return;

            const dropdownContent = this.container.querySelector('.dropdown-content');
            if (dropdownContent) {
                dropdownContent.innerHTML = this.renderListOptions();
            }

            // Update list word counts
            this.updateListCounts();
        }

        /**
         * Roll back to the previous vocabulary list
         */
        async rollbackToPreviousList(previousListId = this.previousListId, requestId = this.switchRequestId) {
            if (!previousListId || requestId !== this.switchRequestId) return false;

            try {
                const previousList = await this.vocabStore.loadList(previousListId);
                if (previousList && requestId === this.switchRequestId) {
                    await this.vocabStore.setActiveList(previousList);
                    if (requestId !== this.switchRequestId) {
                        return false;
                    }
                    this.currentListId = previousListId;
                    this.updateCurrentListDisplay();
                    this.refreshListOptions();
                    return true;
                }
            } catch (error) {
                console.error('[VocabListSwitcher] Rollback failed:', error);
            }
            return false;
        }

        /**
         * Dispatch vocabulary list switch event
         * @param {string} listId - Vocabulary list ID
         * @param {Object} list - Vocabulary list data
         */
        dispatchSwitchEvent(listId, list) {
            if (!this.container) return;

            const event = new CustomEvent('vocabListSwitch', {
                detail: {
                    listId: listId,
                    list: list,
                    timestamp: Date.now()
                },
                bubbles: true
            });

            this.container.dispatchEvent(event);
        }

        /**
         * Update word counts for all vocabulary lists
         */
        async updateListCounts() {
            if (!this.container) return;

            const lists = this.vocabStore.VOCAB_LISTS;
            const listIds = Object.keys(lists);

            // Fetch word counts for all lists concurrently
            const countPromises = listIds.map(async (listId) => {
                try {
                    const count = await this.vocabStore.getListWordCount(listId);
                    return { listId, count };
                } catch (error) {
                    console.error(`[VocabListSwitcher] Failed to get list word count: ${listId}`, error);
                    return { listId, count: 0 };
                }
            });

            const results = await Promise.all(countPromises);

            // Update UI display
            results.forEach(({ listId, count }) => {
                const countEl = this.container.querySelector(`.list-count[data-list-id="${listId}"] .count-loading`);
                if (countEl) {
                    countEl.textContent = count;
                    countEl.classList.remove('count-loading');
                    countEl.classList.add('count-loaded');
                }
            });
        }

        /**
         * Show empty list notification
         * @param {string} listId - Vocabulary list ID
         */
        showEmptyListMessage(listId) {
            const lists = this.vocabStore.VOCAB_LISTS;
            const list = lists[listId];
            
            if (!list) return;

            const message = `Vocabulary list "${list.name}" has no words yet`;
            
            // Show toast notification
            this.showToast(message, 'info');

        }

        /**
         * Show error notification
         * @param {string} message - Error message
         */
        showErrorMessage(message) {
            this.showToast(message, 'error');
        }

        /**
         * Show toast notification
         * @param {string} message - Message content
         * @param {string} type - Message type ('info' | 'error' | 'success')
         */
        showToast(message, type = 'info') {
            // Check if global Toast component exists
            if (window.Toast && typeof window.Toast.show === 'function') {
                window.Toast.show(message, type);
                return;
            }

            // Fallback: use a simple DOM toast
            const toast = document.createElement('div');
            toast.className = `vocab-switcher-toast toast-${type}`;
            toast.textContent = message;
            toast.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                padding: 12px 20px;
                background: ${type === 'error' ? '#f44336' : type === 'success' ? '#4caf50' : '#2196f3'};
                color: white;
                border-radius: 4px;
                box-shadow: 0 2px 8px rgba(0,0,0,0.2);
                z-index: 10000;
                font-size: 14px;
                max-width: 300px;
                word-wrap: break-word;
                animation: slideInRight 0.3s ease-out;
            `;

            document.body.appendChild(toast);

            // Auto-remove after 3 seconds
            setTimeout(() => {
                toast.style.animation = 'slideOutRight 0.3s ease-in';
                setTimeout(() => {
                    if (toast.parentNode) {
                        toast.parentNode.removeChild(toast);
                    }
                }, 300);
            }, 3000);
        }

        /**
         * Destroy component
         */
        destroy() {
            this.detachEventListeners();
            if (this.container) {
                this.container.innerHTML = '';
                this.container = null;
            }
        }
    }

    // Export to global scope
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = VocabListSwitcher;
    } else {
        window.VocabListSwitcher = VocabListSwitcher;
    }

})(typeof window !== 'undefined' ? window : globalThis);
