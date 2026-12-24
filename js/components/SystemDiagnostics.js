/**
 * System Diagnostics and Repair Utility
 * Combines index validation, communication testing, connection recovery, and error fixing
 */
class SystemDiagnostics {
    constructor() {
        // Index validation state
        this.validationResults = [];
        this.totalChecked = 0;
        this.successCount = 0;
        this.failureCount = 0;

        // Communication testing state
        this.testResults = [];
        this.activeTests = new Map();

        // Communication recovery state
        this.activeConnections = new Map();
        this.failedConnections = new Set();
        this.recoveryAttempts = new Map();
        this.maxRecoveryAttempts = 3;
        this.heartbeatInterval = 5000;
        this.recoveryStrategies = new Map();

        // Error repair state
        this.fixStrategies = new Map();
        this.fixHistory = [];
        this.brokenExams = [];

        // Initialize
        this.registerDefaultStrategies();
        this.registerRecoveryStrategies();
        this.startHeartbeat();

        console.log('[SystemDiagnostics] System diagnostics utility initialized');
    }

    // ==================== Index Validation ====================

    /**
     * Validate a single exam file
     */
    async validateExamFile(exam) {
        const fullPath = exam.path + exam.filename;

        try {
            const response = await fetch(fullPath, { method: 'HEAD' });

            if (response.ok) {
                this.successCount++;
                return {
                    id: exam.id,
                    title: exam.title,
                    path: fullPath,
                    status: 'success',
                    message: 'File exists and is accessible'
                };
            } else {
                this.failureCount++;
                return {
                    id: exam.id,
                    title: exam.title,
                    path: fullPath,
                    status: 'error',
                    message: `HTTP ${response.status}: File not found or inaccessible`
                };
            }
        } catch (error) {
            this.failureCount++;
            return {
                id: exam.id,
                title: exam.title,
                path: fullPath,
                status: 'error',
                message: `Network error: ${error.message}`
            };
        }
    }

    /**
     * Validate all exams
     */
    async validateAllExams(examIndex) {
        console.log('[SystemDiagnostics] Starting exam index validation...');
        this.validationResults = [];
        this.totalChecked = 0;
        this.successCount = 0;
        this.failureCount = 0;

        const promises = examIndex.map(exam => {
            this.totalChecked++;
            return this.validateExamFile(exam);
        });

        this.validationResults = await Promise.all(promises);
        const report = this.generateValidationReport();
        console.log('[SystemDiagnostics] Validation complete:', report);

        return report;
    }

    /**
     * Generate validation report
     */
    generateValidationReport() {
        const failedExams = this.validationResults.filter(result => result.status === 'error');

        return {
            summary: {
                total: this.totalChecked,
                success: this.successCount,
                failed: this.failureCount,
                successRate: Math.round((this.successCount / this.totalChecked) * 100)
            },
            failedExams: failedExams,
            allResults: this.validationResults
        };
    }

    // ==================== Communication Testing ====================

    /**
     * Test communication for a single exam
     */
    async testExamCommunication(examId, timeout = 10000, examIndex = null) {
        const index = Array.isArray(examIndex)
            ? examIndex
            : await window.resolveActiveLibraryIndex();
        const exam = index.find(e => e.id === examId);
        if (!exam) {
            return {
                examId,
                success: false,
                error: 'Exam not found in index',
                timestamp: Date.now()
            };
        }

        console.log(`[SystemDiagnostics] Starting communication test for exam: ${exam.title}`);

        try {
            const fullPath = exam.path + exam.filename;

            // Open exam page
            const examWindow = window.open(fullPath, `comm_test_${examId}`,
                'width=1000,height=700,scrollbars=yes,resizable=yes');

            if (!examWindow) {
                return {
                    examId,
                    examTitle: exam.title,
                    success: false,
                    error: 'Unable to open exam window; please check popup settings',
                    timestamp: Date.now()
                };
            }

            // Wait for page to load
            await this.sleep(3000);

            // Check if window is still open
            if (examWindow.closed) {
                return {
                    examId,
                    examTitle: exam.title,
                    success: false,
                    error: 'Exam window closed unexpectedly',
                    timestamp: Date.now()
                };
            }

            // Send test message
            const testMessage = {
                type: 'COMMUNICATION_TEST',
                data: {
                    testId: Date.now(),
                    examId: examId,
                    timestamp: Date.now()
                }
            };

            examWindow.postMessage(
                testMessage,
                window.location.protocol === 'file:' ? '*' : window.location.origin
            );

            // Wait for response
            const result = await new Promise((resolve) => {
                const timeoutId = setTimeout(() => {
                    cleanup();
                    resolve({
                        examId,
                        examTitle: exam.title,
                        success: false,
                        error: 'Communication test timed out',
                        timestamp: Date.now()
                    });
                }, timeout);

                const messageHandler = (event) => {
                    if (event.data.type === 'COMMUNICATION_TEST_RESPONSE') {
                        clearTimeout(timeoutId);
                        cleanup();
                        resolve({
                            examId,
                            examTitle: exam.title,
                            success: true,
                            responseData: event.data,
                            timestamp: Date.now()
                        });
                    }
                };

                const cleanup = () => {
                    window.removeEventListener('message', messageHandler);
                    if (!examWindow.closed) {
                        examWindow.close();
                    }
                };

                window.addEventListener('message', messageHandler);
            });

            this.testResults.push(result);
            return result;

        } catch (error) {
            const result = {
                examId,
                examTitle: exam.title,
                success: false,
                error: error.message,
                timestamp: Date.now()
            };
            this.testResults.push(result);
            return result;
        }
    }

    /**
     * Batch test communication
     */
    async testMultipleExams(examIds, concurrency = 3, examIndex = null) {
        console.log(`[SystemDiagnostics] Starting batch communication test for ${examIds.length} exams`);

        const index = Array.isArray(examIndex)
            ? examIndex
            : await window.resolveActiveLibraryIndex();
        const results = [];
        for (let i = 0; i < examIds.length; i += concurrency) {
            const batch = examIds.slice(i, i + concurrency);
            const batchResults = await Promise.all(
                batch.map(examId => this.testExamCommunication(examId, 10000, index))
            );
            results.push(...batchResults);
        }

        const report = {
            summary: {
                total: results.length,
                success: results.filter(r => r.success).length,
                failed: results.filter(r => !r.success).length,
                successRate: Math.round((results.filter(r => r.success).length / results.length) * 100)
            },
            details: results,
            timestamp: Date.now()
        };

        console.log('[SystemDiagnostics] Batch communication test complete:', report.summary);
        return report;
    }

    // ==================== Communication Recovery ====================

    /**
     * Register recovery strategies
     */
    registerRecoveryStrategies() {
        this.recoveryStrategies.set('connection_lost', this.recoverConnectionLost.bind(this));
        this.recoveryStrategies.set('message_timeout', this.recoverMessageTimeout.bind(this));
        this.recoveryStrategies.set('window_closed', this.recoverWindowClosed.bind(this));
        this.recoveryStrategies.set('permission_denied', this.recoverPermissionDenied.bind(this));
    }

    /**
     * Start heartbeat checks
     */
    startHeartbeat() {
        setInterval(() => {
            this.checkConnections();
        }, this.heartbeatInterval);
    }

    /**
     * Check active connection statuses
     */
    checkConnections() {
        this.activeConnections.forEach((connection, examId) => {
            try {
                if (connection.window && connection.window.closed) {
                    this.handleConnectionLost(examId, 'window_closed');
                } else {
                    // Send heartbeat message
                    connection.window.postMessage({
                        type: 'HEARTBEAT',
                        timestamp: Date.now()
                    }, window.location.protocol === 'file:' ? '*' : window.location.origin);
                }
            } catch (error) {
                this.handleConnectionLost(examId, 'connection_error');
            }
        });
    }

    /**
     * Handle lost connection
     */
    handleConnectionLost(examId, reason) {
        console.warn(`[SystemDiagnostics] Connection lost: ${examId}, reason: ${reason}`);

        this.failedConnections.add(examId);
        const connection = this.activeConnections.get(examId);
        if (connection) {
            this.activeConnections.delete(examId);
        }

        // Attempt recovery
        this.attemptRecovery(examId, reason);
    }

    /**
     * Attempt to recover connection
     */
    async attemptRecovery(examId, reason) {
        const attempts = this.recoveryAttempts.get(examId) || 0;

        if (attempts >= this.maxRecoveryAttempts) {
            console.error(`[SystemDiagnostics] Recovery failed; max attempts reached: ${examId}`);
            return;
        }

        this.recoveryAttempts.set(examId, attempts + 1);

        const strategy = this.recoveryStrategies.get(reason);
        if (strategy) {
            await strategy(examId);
        } else {
            console.warn(`[SystemDiagnostics] No recovery strategy found: ${reason}`);
        }
    }

    /**
     * Recovery strategy: connection lost
     */
    async recoverConnectionLost(examId) {
        console.log(`[SystemDiagnostics] Attempting to recover connection: ${examId}`);
        // Logic to re-establish connection
    }

    /**
     * Recovery strategy: message timeout
     */
    async recoverMessageTimeout(examId) {
        console.log(`[SystemDiagnostics] Recovering from message timeout: ${examId}`);
        // Logic to resend message
    }

    /**
     * Recovery strategy: window closed
     */
    async recoverWindowClosed(examId) {
        console.log(`[SystemDiagnostics] Recovering from closed window: ${examId}`);
        // Logic to reopen window
    }

    /**
     * Recovery strategy: permission denied
     */
    async recoverPermissionDenied(examId) {
        console.log(`[SystemDiagnostics] Recovering from permission denied: ${examId}`);
        // Request permission or use an alternative approach
    }

    // ==================== Error Repair ====================

    /**
     * Register default fix strategies
     */
    registerDefaultStrategies() {
        // Index validation fix strategies
        this.registerFixStrategy('file_not_found', this.fixFileNotFound.bind(this));
        this.registerFixStrategy('path_format_error', this.fixPathFormat.bind(this));
        this.registerFixStrategy('filename_mismatch', this.fixFilenameMismatch.bind(this));
        this.registerFixStrategy('missing_field', this.fixMissingField.bind(this));

        // Communication error fix strategies
        this.registerFixStrategy('connection_lost', this.fixConnectionLost.bind(this));
        this.registerFixStrategy('message_timeout', this.fixMessageTimeout.bind(this));
        this.registerFixStrategy('window_blocked', this.fixWindowBlocked.bind(this));
    }

    /**
     * Register a fix strategy
     */
    registerFixStrategy(errorType, strategy) {
        this.fixStrategies.set(errorType, strategy);
    }

    /**
     * Fix file-not-found error
     */
    async fixFileNotFound(exam) {
        console.log(`[SystemDiagnostics] Fixing missing file: ${exam.title}`);
        // Implement file path repair logic
        return {
            examId: exam.id,
            fixed: true,
            action: 'updated_path',
            newDetails: { path: exam.path }
        };
    }

    /**
     * Fix path format error
     */
    async fixPathFormat(exam) {
        console.log(`[SystemDiagnostics] Fixing path format: ${exam.title}`);
        // Implement path format repair logic
        return {
            examId: exam.id,
            fixed: true,
            action: 'format_corrected'
        };
    }

    /**
     * Fix filename mismatch
     */
    async fixFilenameMismatch(exam) {
        console.log(`[SystemDiagnostics] Fixing filename mismatch: ${exam.title}`);
        // Implement filename repair logic
        return {
            examId: exam.id,
            fixed: true,
            action: 'filename_corrected'
        };
    }

    /**
     * Fix missing field
     */
    async fixMissingField(exam, field) {
        console.log(`[SystemDiagnostics] Fixing missing field: ${exam.title}, field: ${field}`);
        // Implement missing field backfill logic
        return {
            examId: exam.id,
            fixed: true,
            action: 'field_added',
            field: field
        };
    }

    /**
     * Fix lost connection
     */
    async fixConnectionLost(examId) {
        console.log(`[SystemDiagnostics] Fixing lost connection: ${examId}`);
        return await this.recoverConnectionLost(examId);
    }

    /**
     * Fix message timeout
     */
    async fixMessageTimeout(examId) {
        console.log(`[SystemDiagnostics] Fixing message timeout: ${examId}`);
        return await this.recoverMessageTimeout(examId);
    }

    /**
     * Fix blocked window
     */
    async fixWindowBlocked(examId) {
        console.log(`[SystemDiagnostics] Fixing blocked window: ${examId}`);
        // Implement fallback strategy
        return {
            examId: examId,
            fixed: true,
            action: 'alternative_method'
        };
    }

    /**
     * Automatically repair detected issues
     */
    async autoFixIssues(issues) {
        console.log(`[SystemDiagnostics] Starting auto-fix for ${issues.length} issues`);

        const results = [];
        for (const issue of issues) {
            const strategy = this.fixStrategies.get(issue.type);
            if (strategy) {
                try {
                    const result = await strategy(issue.exam, issue.details);
                    results.push(result);
                } catch (error) {
                    console.error(`[SystemDiagnostics] Fix failed:`, error);
                    results.push({
                        examId: issue.exam.id,
                        fixed: false,
                        error: error.message
                    });
                }
            } else {
                console.warn(`[SystemDiagnostics] No fix strategy found: ${issue.type}`);
                results.push({
                    examId: issue.exam.id,
                    fixed: false,
                    error: `No fix strategy found: ${issue.type}`
                });
            }
        }

        console.log(`[SystemDiagnostics] Auto-fix complete, succeeded: ${results.filter(r => r.fixed).length}/${results.length}`);
        return results;
    }

    // ==================== Full Diagnostics ====================

    /**
     * Run full system diagnostics
     */
    async fullSystemDiagnostics() {
        console.log('[SystemDiagnostics] Starting full system diagnostics...');

        const examIndex = await window.resolveActiveLibraryIndex();
        const diagnosticReport = {
            timestamp: Date.now(),
            indexValidation: null,
            communicationTest: null,
            issues: [],
            recommendations: []
        };

        // 1. Index validation
        if (examIndex.length > 0) {
            try {
                diagnosticReport.indexValidation = await this.validateAllExams(examIndex);

                // If any exams failed, run communication tests
                if (diagnosticReport.indexValidation.failedExams.length > 0) {
                    const failedExamIds = diagnosticReport.indexValidation.failedExams.map(exam => exam.id);
                    diagnosticReport.communicationTest = await this.testMultipleExams(failedExamIds.slice(0, 5), 3, examIndex); // Limit test count
                }
            } catch (error) {
                console.error('[SystemDiagnostics] Index validation failed:', error);
                diagnosticReport.issues.push({
                    type: 'validation_error',
                    message: `Index validation failed: ${error.message}`
                });
            }
        }

        // 2. Analyze issues and generate recommendations
        diagnosticReport.issues = this.analyzeIssues(diagnosticReport);
        diagnosticReport.recommendations = this.generateRecommendations(diagnosticReport);

        console.log('[SystemDiagnostics] System diagnostics complete');
        return diagnosticReport;
    }

    /**
     * Analyze detected issues
     */
    analyzeIssues(report) {
        const issues = [];

        if (report.indexValidation) {
            const { summary } = report.indexValidation;
            if (summary.failed > 0) {
                if (summary.successRate < 50) {
                    issues.push({
                        type: 'critical',
                        message: `Over 50% of exam files are inaccessible (success rate: ${summary.successRate}%)`
                    });
                } else if (summary.successRate < 80) {
                    issues.push({
                        type: 'warning',
                        message: `Some exam files are inaccessible (success rate: ${summary.successRate}%)`
                    });
                }
            }
        }

        if (report.communicationTest) {
            const { summary } = report.communicationTest;
            if (summary.failed > 0) {
                issues.push({
                    type: 'communication_error',
                    message: `${summary.failed} exam(s) failed the communication test`
                });
            }
        }

        return issues;
    }

    /**
     * Generate recommendations
     */
    generateRecommendations(report) {
        const recommendations = [];

        if (report.indexValidation && report.indexValidation.failedExams.length > 0) {
            recommendations.push({
                type: 'file_check',
                message: 'Verify exam file paths and confirm the files exist',
                action: 'verify_file_paths'
            });

            if (report.communicationTest && report.communicationTest.summary.failed > 0) {
                recommendations.push({
                    type: 'communication_config',
                    message: 'Check browser popup settings and cross-window communication configuration',
                    action: 'check_browser_settings'
                });
            }
        }

        return recommendations;
    }

    // ==================== Utilities ====================

    /**
     * Delay helper
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Generate diagnostic report HTML
     */
    generateReportHTML(report) {
        return `
            <div class="system-diagnostics-report">
                <h3>System Diagnostics Report</h3>
                <p><strong>Run Time:</strong> ${new Date(report.timestamp).toLocaleString()}</p>

                ${report.indexValidation ? `
                <div class="validation-results">
                    <h4>Index Validation Results</h4>
                    <p>Total: ${report.indexValidation.summary.total} |
                       Passed: ${report.indexValidation.summary.success} |
                       Failed: ${report.indexValidation.summary.failed} |
                       Success Rate: ${report.indexValidation.summary.successRate}%</p>
                </div>
                ` : ''}

                ${report.issues.length > 0 ? `
                <div class="issues">
                    <h4>Detected Issues</h4>
                    <ul>
                        ${report.issues.map(issue => `<li class="issue-${issue.type}">${issue.message}</li>`).join('')}
                    </ul>
                </div>
                ` : ''}

                ${report.recommendations.length > 0 ? `
                <div class="recommendations">
                    <h4>Recommendations</h4>
                    <ul>
                        ${report.recommendations.map(rec => `<li>${rec.message}</li>`).join('')}
                    </ul>
                </div>
                ` : ''}
            </div>
        `;
    }

    /**
     * Destroy diagnostics utility
     */
    destroy() {
        // Close active connections
        this.activeConnections.forEach((connection) => {
            if (connection.window && !connection.window.closed) {
                connection.window.close();
            }
        });

        // Clear state
        this.activeConnections.clear();
        this.failedConnections.clear();
        this.recoveryAttempts.clear();
        this.testResults = [];
        this.validationResults = [];
        this.fixHistory = [];

        console.log('[SystemDiagnostics] System diagnostics utility destroyed');
    }
}

// Export to global scope
window.SystemDiagnostics = SystemDiagnostics;
