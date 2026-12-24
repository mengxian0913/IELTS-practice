/**
 * Data Consistency Manager
 * Ensures consistency between modal displays and exported practice data
 */
class DataConsistencyManager {
    constructor() {
        this.validationRules = {
            requiredFields: ['id', 'startTime', 'answers'],
            optionalFields: ['correctAnswers', 'answerComparison', 'scoreInfo'],
            answerKeyFormats: ['q1', 'q2', 'question1', 'question2']
        };
    }

    cloneRecordData(value) {
        if (value == null || typeof value !== 'object') {
            return value;
        }
        if (typeof structuredClone === 'function') {
            try {
                return structuredClone(value);
            } catch (_) {
                // Fall through to plain JSON cloning for file:// compatible data.
            }
        }
        try {
            return JSON.parse(JSON.stringify(value));
        } catch (_) {
            if (Array.isArray(value)) {
                return value.map(item => this.cloneRecordData(item));
            }
            const clone = {};
            Object.keys(value).forEach(key => {
                clone[key] = this.cloneRecordData(value[key]);
            });
            return clone;
        }
    }

    isAnswerMap(value) {
        return value !== null && typeof value === 'object' && !Array.isArray(value);
    }

    hasAnswerComparison(value) {
        return this.isAnswerMap(value) && Object.keys(value).length > 0;
    }

    getCorrectAnswerMap(record) {
        if (!record || typeof record !== 'object') {
            return {};
        }
        const coreContracts = window.PracticeCore && window.PracticeCore.contracts;
        if (coreContracts && typeof coreContracts.resolveRecordCorrectAnswerMap === 'function') {
            return coreContracts.resolveRecordCorrectAnswerMap(record);
        }
        throw new Error('DataConsistencyManager requires PracticeCore.contracts.resolveRecordCorrectAnswerMap');
    }

    /**
     * Validate record data integrity
     */
    validateRecordData(record) {
        const target = record && typeof record === 'object' ? record : {};
        const validation = {
            isValid: true,
            errors: [],
            warnings: [],
            missingFields: [],
            dataQuality: 'good'
        };

        // Check required fields
        this.validationRules.requiredFields.forEach(field => {
            if (!target[field]) {
                validation.errors.push(`Missing required field: ${field}`);
                validation.missingFields.push(field);
                validation.isValid = false;
            }
        });

        // Check user answers
        if (this.isAnswerMap(target.answers)) {
            const answerValidation = this.validateAnswers(target.answers);
            if (!answerValidation.isValid) {
                validation.warnings.push('User answer data has issues');
                validation.dataQuality = 'fair';
            }
        }

        // Check correct answers
        const correctAnswerMap = this.getCorrectAnswerMap(target);
        if (Object.keys(correctAnswerMap).length > 0) {
            const correctAnswerValidation = this.validateAnswers(correctAnswerMap);
            if (!correctAnswerValidation.isValid) {
                validation.warnings.push('Correct answer data has issues');
            }
        } else {
            validation.warnings.push('Missing correct answer data');
            validation.dataQuality = 'poor';
        }

        // Check answer comparison data
        if (!this.hasAnswerComparison(target.answerComparison) && target.answers && Object.keys(correctAnswerMap).length > 0) {
            validation.warnings.push('Missing answer comparison data; it will be generated automatically');
        }

        // Determine data quality level
        if (validation.errors.length > 0) {
            validation.dataQuality = 'invalid';
        } else if (validation.warnings.length > 2) {
            validation.dataQuality = 'poor';
        } else if (validation.warnings.length > 0) {
            validation.dataQuality = 'fair';
        }

        console.log('[DataConsistencyManager] Validation result:', validation);
        return validation;
    }

    /**
     * Enrich missing fields on a record
     */
    enrichRecordData(record) {
        console.log('[DataConsistencyManager] Enriching record data:', record && record.id);

        const enriched = this.cloneRecordData(record) || {};
        const numericCorrectCount = typeof enriched.correctAnswers === 'number'
            ? enriched.correctAnswers
            : null;

        // Standardize answer format
        if (this.isAnswerMap(enriched.answers)) {
            enriched.answers = this.standardizeAnswerFormat(enriched.answers);
        }

        const correctAnswerMap = this.getCorrectAnswerMap(enriched);

        // Reuse persisted nested comparisons before generating display-only data.
        if (!this.hasAnswerComparison(enriched.answerComparison) && enriched.realData
            && this.hasAnswerComparison(enriched.realData.answerComparison)) {
            enriched.answerComparison = enriched.realData.answerComparison;
        }

        // Generate missing answer comparison data
        if (!this.hasAnswerComparison(enriched.answerComparison) && this.isAnswerMap(enriched.answers) && Object.keys(correctAnswerMap).length > 0) {
            enriched.answerComparison = this.generateAnswerComparison(
                enriched.answers, 
                correctAnswerMap
            );
            console.log('[DataConsistencyManager] Generated answer comparison data');
        }

        // Repair score info
        if (!enriched.scoreInfo && this.hasAnswerComparison(enriched.answerComparison)) {
            enriched.scoreInfo = this.calculateScoreFromComparison(enriched.answerComparison);
            console.log('[DataConsistencyManager] Calculated score from answer comparison');
        }
        // Merge missing fields from realData.scoreInfo
        if (enriched.realData && enriched.realData.scoreInfo) {
            enriched.scoreInfo = { ...(enriched.scoreInfo || {}), ...enriched.realData.scoreInfo };
        }

        // Top-level field fallbacks: score / totalQuestions / accuracy / percentage
        if (typeof enriched.score !== 'number') {
            if (enriched.scoreInfo && typeof enriched.scoreInfo.correct === 'number') {
                enriched.score = enriched.scoreInfo.correct;
            } else if (typeof numericCorrectCount === 'number') {
                enriched.score = numericCorrectCount;
            }
        }
        if (typeof enriched.totalQuestions !== 'number') {
            if (enriched.scoreInfo && typeof enriched.scoreInfo.total === 'number') {
                enriched.totalQuestions = enriched.scoreInfo.total;
            } else if (this.isAnswerMap(enriched.answers)) {
                enriched.totalQuestions = Object.keys(enriched.answers).length;
            } else if (enriched.realData && this.isAnswerMap(enriched.realData.answers)) {
                enriched.totalQuestions = Object.keys(enriched.realData.answers).length;
            }
        }
        if (typeof enriched.accuracy !== 'number') {
            if (enriched.scoreInfo && typeof enriched.scoreInfo.accuracy === 'number') {
                enriched.accuracy = enriched.scoreInfo.accuracy;
            } else if (typeof enriched.score === 'number' && typeof enriched.totalQuestions === 'number' && enriched.totalQuestions > 0) {
                enriched.accuracy = enriched.score / enriched.totalQuestions;
            } else {
                enriched.accuracy = 0;
            }
        }
        if (typeof enriched.percentage !== 'number') {
            if (enriched.scoreInfo && typeof enriched.scoreInfo.percentage === 'number') {
                enriched.percentage = enriched.scoreInfo.percentage;
            } else {
                enriched.percentage = Math.round((enriched.accuracy || 0) * 100);
            }
        }

        // Timing fallbacks: start/end/duration (seconds)
        if (!enriched.startTime) {
            const rs = enriched.realData && enriched.realData.startTime;
            if (rs) enriched.startTime = new Date(rs).toISOString();
        }
        if (!enriched.endTime) {
            const re = enriched.realData && enriched.realData.endTime;
            if (re) enriched.endTime = new Date(re).toISOString();
        }
        if (typeof enriched.duration !== 'number') {
            if (enriched.realData && typeof enriched.realData.duration === 'number') {
                enriched.duration = enriched.realData.duration;
            } else if (enriched.startTime && enriched.endTime) {
                enriched.duration = Math.max(0, Math.floor((new Date(enriched.endTime) - new Date(enriched.startTime)) / 1000));
            } else {
                enriched.duration = 0;
            }
        }

        // Title/category fallbacks
        if (!enriched.title && enriched.metadata && enriched.metadata.examTitle) enriched.title = enriched.metadata.examTitle;
        if (!enriched.category && enriched.metadata && enriched.metadata.category) enriched.category = enriched.metadata.category;
        if (!enriched.frequency && enriched.metadata && enriched.metadata.frequency) enriched.frequency = enriched.metadata.frequency;

        // Ensure realData structure compatibility
        if (!enriched.realData) {
            enriched.realData = {
                answers: this.isAnswerMap(enriched.answers) ? enriched.answers : {},
                correctAnswers: correctAnswerMap,
                correctAnswerMap: correctAnswerMap,
                answerComparison: enriched.answerComparison || {},
                scoreInfo: enriched.scoreInfo || null
            };
        } else {
            // Update realData with enriched values
            enriched.realData.correctAnswers = Object.keys(correctAnswerMap).length > 0
                ? correctAnswerMap
                : (this.isAnswerMap(enriched.realData.correctAnswers) ? enriched.realData.correctAnswers : {});
            enriched.realData.correctAnswerMap = Object.keys(correctAnswerMap).length > 0
                ? correctAnswerMap
                : (this.isAnswerMap(enriched.realData.correctAnswerMap) ? enriched.realData.correctAnswerMap : {});
            enriched.realData.answerComparison = this.hasAnswerComparison(enriched.realData.answerComparison)
                ? enriched.realData.answerComparison : (enriched.answerComparison || {});
        }

        console.log('[DataConsistencyManager] Data enrichment completed');
        return enriched;
    }

    /**
     * Standardize answer format
     */
    standardizeAnswerFormat(answers) {
        const standardized = {};
        
        Object.keys(answers).forEach(key => {
            let normalizedKey = key;
            let value = answers[key];

            // Normalize key names to start with 'q'
            if (/^\d+$/.test(normalizedKey)) {
                normalizedKey = 'q' + normalizedKey;
            } else if (normalizedKey.startsWith('question')) {
                normalizedKey = normalizedKey.replace('question', 'q');
            }

            // Normalize values
            if (value !== null && value !== undefined) {
                value = String(value).trim();
                
                // Standardize common answer formats
                if (value.toLowerCase() === 'true') value = 'TRUE';
                if (value.toLowerCase() === 'false') value = 'FALSE';
                if (value.toLowerCase() === 'not given') value = 'NOT GIVEN';
                
                standardized[normalizedKey] = value;
            }
        });

        return standardized;
    }

    /**
     * Validate answer data
     */
    validateAnswers(answers) {
        const validation = {
            isValid: true,
            errors: [],
            answerCount: 0,
            emptyAnswers: 0,
            invalidKeys: []
        };

        if (!answers || typeof answers !== 'object') {
            validation.isValid = false;
            validation.errors.push('Answer data is not a valid object');
            return validation;
        }

        Object.keys(answers).forEach(key => {
            validation.answerCount++;
            
            // Check key format
            if (!key.match(/^q\d+$/) && !key.match(/^question\d+$/)) {
                validation.invalidKeys.push(key);
            }
            
            // Check value
            const value = answers[key];
            if (!value || String(value).trim() === '') {
                validation.emptyAnswers++;
            }
        });

        if (validation.invalidKeys.length > 0) {
            validation.errors.push(`Invalid key format: ${validation.invalidKeys.join(', ')}`);
        }

        if (validation.emptyAnswers > validation.answerCount * 0.5) {
            validation.isValid = false;
            validation.errors.push('More than 50% of answers are empty');
        }

        return validation;
    }

    /**
     * Generate answer comparison data
     */
    generateAnswerComparison(userAnswers, correctAnswers) {
        const comparison = {};
        
        // Collect all question keys
        const allKeys = new Set([
            ...Object.keys(userAnswers || {}),
            ...Object.keys(correctAnswers || {})
        ]);

        allKeys.forEach(key => {
            const userAnswer = userAnswers[key];
            const correctAnswer = correctAnswers[key];
            
            comparison[key] = {
                userAnswer: userAnswer || null,
                correctAnswer: correctAnswer || null,
                isCorrect: this.compareAnswers(userAnswer, correctAnswer),
                // This verdict supports display enrichment, not submission replay.
                isCorrectSource: 'display'
            };
        });

        return comparison;
    }

    /**
     * Calculate score from answer comparison
     */
    calculateScoreFromComparison(answerComparison) {
        let correct = 0;
        let total = 0;

        Object.values(answerComparison).forEach(comparison => {
            total++;
            if (comparison.userAnswer !== null && comparison.isCorrect) {
                correct++;
            }
        });

        const accuracy = total > 0 ? correct / total : 0;
        
        return {
            correct: correct,
            total: total,
            accuracy: accuracy,
            percentage: Math.round(accuracy * 100),
            source: 'comparison_calculation'
        };
    }

    /**
     * Compare two answers
     */
    compareAnswers(userAnswer, correctAnswer) {
        if (!userAnswer || !correctAnswer) {
            return false;
        }

        // Normalized comparison
        const normalize = (str) => String(str).trim().toLowerCase();
        return normalize(userAnswer) === normalize(correctAnswer);
    }

    /**
     * Fix data inconsistencies across records
     */
    fixDataInconsistencies(records) {
        console.log('[DataConsistencyManager] Starting data inconsistency repair');
        
        const fixed = records.map(record => {
            const projection = this.cloneRecordData(record);
            const validation = this.validateRecordData(projection);
            
            if (!validation.isValid || validation.dataQuality !== 'good') {
                console.log(`[DataConsistencyManager] Repairing record: ${record.id}`);
                return this.enrichRecordData(projection);
            }
            
            return projection;
        });

        console.log('[DataConsistencyManager] Data repair completed');
        return fixed;
    }

    /**
     * Ensure modal and export data consistency
     */
    ensureConsistency(record) {
        const projection = this.cloneRecordData(record);

        // Validate data
        const validation = this.validateRecordData(projection);
        
        // Repair if issues are detected
        if (!validation.isValid || validation.dataQuality !== 'good') {
            return this.enrichRecordData(projection);
        }
        
        return projection;
    }

    /**
     * Generate a data quality report
     */
    getDataQualityReport(records) {
        const list = Array.isArray(records) ? records : [];

        const report = {
            totalRecords: list.length,
            validRecords: 0,
            recordsWithCorrectAnswers: 0,
            recordsWithComparison: 0,
            averageAnswerCount: 0,
            qualityDistribution: {
                good: 0,
                fair: 0,
                poor: 0,
                invalid: 0
            }
        };

        let totalAnswers = 0;

        list.forEach(record => {
            const validation = this.validateRecordData(record);
            
            if (validation.isValid) {
                report.validRecords++;
            }
            
            if (this.getCorrectAnswerMap(record) && Object.keys(this.getCorrectAnswerMap(record)).length > 0) {
                report.recordsWithCorrectAnswers++;
            }
            
            if (record.answerComparison) {
                report.recordsWithComparison++;
            }
            
            if (this.isAnswerMap(record.answers)) {
                totalAnswers += Object.keys(record.answers).length;
            }
            
            report.qualityDistribution[validation.dataQuality]++;
        });

        report.averageAnswerCount = list.length > 0 ? totalAnswers / list.length : 0;

        console.log('[DataConsistencyManager] Data quality report:', report);
        return report;
    }
}

// Export class
window.DataConsistencyManager = DataConsistencyManager;
