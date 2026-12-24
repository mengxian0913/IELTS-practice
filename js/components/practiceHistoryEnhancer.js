/**
 * Practice History Enhancer
 * Adds Markdown export and record detail modal support to the practice history component
 */
class PracticeHistoryEnhancer {
    constructor() {
        this.initialized = false;
    }

    /**
     * Initialize enhancements
     */
    initialize() {
        if (this.initialized) {
            console.log('[PracticeHistoryEnhancer] Already initialized, skipping duplicate initialization');
            return;
        }

        // Mark as initialized immediately to prevent duplicate calls
        this.initialized = true;

        try {
            console.log('[PracticeHistoryEnhancer] Starting initialization');

            // Wait for the practice history component to load
            this.waitForPracticeHistory().then(() => {
                this.enhancePracticeHistory();
                console.log('[PracticeHistoryEnhancer] Practice history enhancements initialized');
            }).catch(error => {
                console.error('[PracticeHistoryEnhancer] Initialization failed:', error);
                // Provide fallback functionality
                this.initializeFallback();
            });
        } catch (error) {
            console.error('[PracticeHistoryEnhancer] Error during initialization:', error);
            this.initializeFallback();
        }
    }

    /**
     * Fallback initialization
     */
    initializeFallback() {
        console.log('[PracticeHistoryEnhancer] Using fallback initialization');
        
        // Ensure basic global functions are available
        if (!window.showRecordDetails) {
            window.showRecordDetails = (recordId) => {
                this.showRecordDetails(recordId);
            };
        }
        
        // Ensure export functionality is available
        if (!window.exportPracticeDataEnhanced) {
            window.exportPracticeDataEnhanced = () => {
                this.showExportDialog();
            };
        }
        
        this.initialized = true;
        console.log('[PracticeHistoryEnhancer] Fallback initialization complete');
    }

    /**
     * Wait for practice history component to load
     */
    async waitForPracticeHistory() {
        return new Promise((resolve, reject) => {
            let checkCount = 0;
            const maxChecks = 50; // Up to 50 checks (5 seconds)
            
            const checkInterval = setInterval(() => {
                checkCount++;
                
                // Check for practice history functions or components
                const hasStandardComponent = window.app?.components?.practiceHistory;
                const hasBasicStructure = document.querySelector('.practice-history') || 
                                        document.querySelector('#practice-records') ||
                                        window.AppData;
                
                if (hasStandardComponent || hasBasicStructure) {
                    clearInterval(checkInterval);
                    console.log('[PracticeHistoryEnhancer] Practice history component detected');
                    resolve();
                    return;
                }
                
                // Handle timeout
                if (checkCount >= maxChecks) {
                    clearInterval(checkInterval);
                    console.warn('[PracticeHistoryEnhancer] Wait timed out, continuing initialization');
                    resolve(); // Do not reject; continue initialization
                }
            }, 100);
        });
    }

    /**
     * Enhance the practice history component
     */
    enhancePracticeHistory() {
        try {
            // Check whether the standard practice history component exists
            if (window.app?.components?.practiceHistory) {
                const practiceHistory = window.app.components.practiceHistory;
                
                // Preserve original methods
                const originalCreateRecordItem = practiceHistory.createRecordItem?.bind(practiceHistory);
                const originalExportHistory = practiceHistory.exportHistory?.bind(practiceHistory);
                
                // Enhance createRecordItem to make titles clickable
                if (originalCreateRecordItem) {
                    practiceHistory.createRecordItem = (record) => {
                        const html = originalCreateRecordItem(record);
                        const safeId = this.escapeAttribute(record && record.id != null ? record.id : record && record.sessionId);
                        if (!safeId) {
                            return html;
                        }
                        return String(html).replace(
                            /<h4([^>]*\bclass=(["'])(?=[^"']*\brecord-title\b)[^"']*\2[^>]*)>([\s\S]*?)<\/h4>/i,
                            `<h4$1 data-record-id="${safeId}" onclick="window.practiceHistoryEnhancer.showRecordDetails(this.dataset.recordId)" title="Click to view details">$3</h4>`
                        );
                    };
                }

                // Enhance export functionality with Markdown export option
                if (originalExportHistory) {
                    practiceHistory.exportHistory = () => {
                        this.showExportDialog();
                    };
                }

                // Add method to show record details
                practiceHistory.showRecordDetails = (recordId) => {
                    this.showRecordDetails(recordId);
                };

                console.log('[PracticeHistoryEnhancer] Standard practice history component enhanced');
            } else {
                // For systems like improved-working-system.html, enhance global functions directly
                if (typeof window.exportPracticeData === 'function') {
                    console.log('[PracticeHistoryEnhancer] Global export function detected');
                }
                
                // Ensure showRecordDetails is accessible globally
                if (!window.showRecordDetails) {
                    window.showRecordDetails = (recordId) => {
                        this.showRecordDetails(recordId);
                    };
                }
                
                console.log('[PracticeHistoryEnhancer] Global functions enhanced');
            }
        } catch (error) {
            console.error('[PracticeHistoryEnhancer] Error during enhancement:', error);
            // Ensure basic functionality remains available
            if (!window.showRecordDetails) {
                window.showRecordDetails = (recordId) => {
                    this.showRecordDetails(recordId);
                };
            }
        }
    }

    escapeAttribute(value) {
        if (value == null) {
            return '';
        }
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    /**
     * Show export format selection dialog
     */
    showExportDialog() {
        const dialogHtml = `
            <div id="export-dialog" class="modal-overlay">
                <div class="modal-container" style="max-width: 500px;">
                    <div class="modal-header">
                        <h3 class="modal-title">Export Practice Records</h3>
                        <button class="modal-close" onclick="document.getElementById('export-dialog').remove()">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                    
                    <div class="modal-body">
                        <div class="export-options">
                            <h4>Select export format:</h4>
                            <div class="format-options">
                                <label class="format-option">
                                    <input type="radio" name="export-format" value="json" checked>
                                    <div class="option-content">
                                        <strong>JSON Format</strong>
                                        <p>Complete data format for backup and re-import</p>
                                    </div>
                                </label>
                                <label class="format-option">
                                    <input type="radio" name="export-format" value="markdown">
                                    <div class="option-content">
                                        <strong>Markdown Format</strong>
                                        <p>Readable document format with detailed answer tables</p>
                                    </div>
                                </label>
                            </div>
                        </div>
                    </div>
                    
                    <div class="modal-footer">
                        <button class="btn btn-secondary" onclick="document.getElementById('export-dialog').remove()">
                            Cancel
                        </button>
                        <button class="btn btn-primary" onclick="window.practiceHistoryEnhancer.performExport()">
                            <i class="fas fa-download"></i> Export
                        </button>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', dialogHtml);
    }

    /**
     * Perform the selected export
     */
    async performExport() {
        try {
            const selectedFormat = document.querySelector('input[name="export-format"]:checked')?.value;

            if (selectedFormat === 'markdown') {
                await this.exportAsMarkdown();
            } else {
                await this.exportAsJSON();
            }

            document.getElementById('export-dialog')?.remove();

        } catch (error) {
            console.error('Export failed:', error);
            window.showMessage('Export failed: ' + error.message, 'error');
        }
    }

    /**
     * Export as Markdown format
     */
    async exportAsMarkdown() {
        if (!window.MarkdownExporter) {
            throw new Error('MarkdownExporter is not loaded');
        }
        
        const exporter = new MarkdownExporter();
        await exporter.exportToMarkdown();
        
        window.showMessage('Exported to Markdown successfully', 'success');
    }

    /**
     * Export as JSON format
     */
    async exportAsJSON() {
        try {
            const practiceRecords = await window.AppData.practice.list({ projection: 'light' });
            if (!Array.isArray(practiceRecords) || practiceRecords.length === 0) {
                throw new Error('No practice records available to export');
            }
            const data = await window.AppData.backups.export({ domains: ['practice'] });

            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `practice_history_${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            if (window.showMessage) {
                window.showMessage('Exported to JSON successfully', 'success');
            }
            
        } catch (error) {
            console.error('JSON export failed:', error);
            throw error;
        }
    }

    /**
     * Fetch a practice record from the unified Practice Records API to avoid legacy storage shadow keys.
     * Defaults to 'detail' projection (answer details without highlights/notes).
     * For replay mode, call fetchRecordById(id, { projection: 'full' }).
     */
    async fetchRecordById(recordId, options = {}) {
        const toIdStr = (v) => v == null ? '' : String(v);
        const targetIdStr = toIdStr(recordId);
        const projection = (options && options.projection) || 'detail';

        return window.AppData.practice.get(targetIdStr, { projection });
    }

    /**
     * Show record details
     */
    async showRecordDetails(recordId) {
        try {
            const record = await this.fetchRecordById(recordId);
            
            if (!record) {
                throw new Error('Record not found');
            }
            
            // Display details using the practice record modal component
            if (window.practiceRecordModal) {
                window.practiceRecordModal.show(record);
            } else {
                throw new Error('PracticeRecordModal component is not loaded');
            }
            
        } catch (error) {
            console.error('Failed to show record details:', error);
            if (window.showMessage) {
                window.showMessage('Unable to display record details: ' + error.message, 'error');
            } else {
                alert('Unable to display record details: ' + error.message);
            }
        }
    }
}

// Create global instance
window.practiceHistoryEnhancer = new PracticeHistoryEnhancer();

// Unified initialization logic
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.practiceHistoryEnhancer.initialize();
    });
} else {
    // Page already loaded; initialize after a short delay
    setTimeout(() => {
        window.practiceHistoryEnhancer.initialize();
    }, 100);
}
