(function(window) {
    // SuperMemo SM-2 algorithm constants
    const SM2_CONSTANTS = Object.freeze({
        MIN_EASE_FACTOR: 1.3,
        MAX_EASE_FACTOR: 3.0,
        DEFAULT_EASE_FACTOR: 2.5,
        INITIAL_INTERVAL_DAYS: 1,
        SECOND_INTERVAL_DAYS: 6,
        MAX_INTRA_CYCLES: 12
    });

    // Three-tier initial ease factors
    const INITIAL_EASE_FACTORS = Object.freeze({
        easy: 2.8,    // Easy: high initial ease factor, longer interval
        good: 2.5,    // Good: standard initial ease factor
        hard: 1.8     // Hard: low initial ease factor, shorter interval, more review needed
    });

    // Ease factor adjustments during intra-session cycles
    const INTRA_EF_ADJUSTMENTS = Object.freeze({
        easy: 0.15,   // Easy: increase ease factor
        good: 0.05,   // Good: slight increase
        hard: -0.10   // Hard: decrease ease factor
    });

    // Quality rating mapping (simplified to 3 passing tiers + wrong)
    const QUALITY_RATINGS = Object.freeze({
        wrong: 0,      // Completely wrong
        hard: 3,       // Correct with difficulty
        good: 4,       // Correct with hesitation
        easy: 5        // Instant perfect recall
    });

    // Backward compatibility: legacy Leitner box bounds
    const MAX_BOX = 5;
    const MIN_BOX = 1;

    function toDate(input, fallback = new Date()) {
        if (!input) {
            return new Date(fallback);
        }
        if (input instanceof Date) {
            return new Date(input.getTime());
        }
        const parsed = new Date(input);
        if (Number.isNaN(parsed.getTime())) {
            return new Date(fallback);
        }
        return parsed;
    }

    /**
     * SM-2 algorithm: calculate updated ease factor.
     * @param {number} oldEF - Previous ease factor
     * @param {number} quality - Quality rating (0-5)
     * @returns {number} New ease factor (clamped to [MIN_EASE_FACTOR, MAX_EASE_FACTOR])
     */
    function calculateEaseFactor(oldEF, quality) {
        const q = Math.max(0, Math.min(5, Number(quality) || 0));
        const ef = oldEF || SM2_CONSTANTS.DEFAULT_EASE_FACTOR;
        
        // SM-2 formula: EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
        const newEF = ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
        
        // Clamp to [MIN_EASE_FACTOR, MAX_EASE_FACTOR]
        return Math.max(
            SM2_CONSTANTS.MIN_EASE_FACTOR,
            Math.min(SM2_CONSTANTS.MAX_EASE_FACTOR, newEF)
        );
    }

    /**
     * SM-2 algorithm: calculate next review interval in days.
     * @param {number} repetitions - Consecutive correct count
     * @param {number} oldInterval - Previous interval (days)
     * @param {number} easeFactor - Ease factor
     * @returns {number} New interval (days)
     */
    function calculateInterval(repetitions, oldInterval, easeFactor) {
        const reps = Number(repetitions) || 0;
        const interval = Number(oldInterval) || 0;
        const ef = easeFactor || SM2_CONSTANTS.DEFAULT_EASE_FACTOR;

        if (reps === 0) {
            return SM2_CONSTANTS.INITIAL_INTERVAL_DAYS;
        }
        if (reps === 1) {
            return SM2_CONSTANTS.SECOND_INTERVAL_DAYS;
        }
        // reps >= 2: interval = previous interval * ease factor
        return Math.round(interval * ef);
    }

    /**
     * Calculate next review timestamp.
     * @param {number} intervalDays - Interval in days
     * @param {Date|string} referenceTime - Base timestamp
     * @returns {Date} Next review timestamp
     */
    function calculateNextReview(intervalDays, referenceTime) {
        const base = toDate(referenceTime, new Date());
        const days = Math.max(0, Number(intervalDays) || 0);
        const next = new Date(base.getTime());
        next.setDate(next.getDate() + days);
        return next;
    }

    /**
     * Normalize a word entry.
     * @param {Object} word - Word entry object
     * @returns {Object} Normalized word entry
     */
    function normalizeWord(word) {
        if (!word || typeof word !== 'object') {
            return null;
        }

        // SM-2 fields
        const easeFactor = typeof word.easeFactor === 'number' 
            ? word.easeFactor 
            : null; // New words have no EF yet; set on initial rating
        
        const interval = typeof word.interval === 'number' 
            ? word.interval 
            : SM2_CONSTANTS.INITIAL_INTERVAL_DAYS;
        
        const repetitions = typeof word.repetitions === 'number' 
            ? word.repetitions 
            : 0;

        // Intra-session cycle state
        const intraCycles = typeof word.intraCycles === 'number'
            ? word.intraCycles
            : 0;

        return {
            ...word,
            easeFactor,
            interval,
            repetitions,
            intraCycles
        };
    }

    /**
     * Set initial ease factor for a new word.
     * @param {Object} word - Word entry object
     * @param {string} initialQuality - Initial rating ('easy'|'good'|'hard')
     * @returns {Object} Updated word entry
     */
    function setInitialEaseFactor(word, initialQuality) {
        const normalized = normalizeWord(word);
        if (!normalized) {
            return word;
        }

        const initialEF = INITIAL_EASE_FACTORS[initialQuality] || INITIAL_EASE_FACTORS.good;
        
        return {
            ...normalized,
            easeFactor: initialEF,
            intraCycles: initialQuality === 'easy' ? 0 : 1 // 'easy' skips intra-session cycling
        };
    }

    /**
     * Adjust ease factor during an intra-session cycle.
     * @param {Object} word - Word entry object
     * @param {string} quality - Quality rating ('easy'|'good'|'hard')
     * @returns {Object} Updated word entry
     */
    function adjustIntraCycleEF(word, quality) {
        const normalized = normalizeWord(word);
        if (!normalized) {
            return word;
        }

        const adjustment = INTRA_EF_ADJUSTMENTS[quality] || 0;
        const newEF = Math.max(
            SM2_CONSTANTS.MIN_EASE_FACTOR,
            Math.min(SM2_CONSTANTS.MAX_EASE_FACTOR, normalized.easeFactor + adjustment)
        );

        const newCycles = normalized.intraCycles + 1;

        return {
            ...normalized,
            easeFactor: newEF,
            intraCycles: newCycles
        };
    }

    /**
     * SM-2 algorithm: update word schedule after a recall result.
     * @param {Object} word - Word entry object
     * @param {string} quality - Quality rating ('wrong'|'hard'|'good'|'easy')
     * @param {Date|string} referenceTime - Base timestamp
     * @returns {Object} Updated word entry
     */
    function scheduleAfterResult(word, quality, referenceTime = new Date()) {
        const normalized = normalizeWord(word);
        if (!normalized) {
            return word;
        }

        // For new words without an EF, set the initial ease factor
        if (normalized.easeFactor === null) {
            return setInitialEaseFactor(normalized, quality);
        }

        const q = QUALITY_RATINGS[quality] !== undefined 
            ? QUALITY_RATINGS[quality] 
            : (quality === true || quality === 'correct' ? QUALITY_RATINGS.good : QUALITY_RATINGS.wrong);

        const reviewedAt = toDate(referenceTime, new Date()).toISOString();

        // Quality < 3 counts as a lapse: reset progress
        if (q < 3) {
            return {
                ...normalized,
                easeFactor: Math.max(
                    SM2_CONSTANTS.MIN_EASE_FACTOR,
                    normalized.easeFactor - 0.2
                ),
                interval: SM2_CONSTANTS.INITIAL_INTERVAL_DAYS,
                repetitions: 0,
                intraCycles: 1, // Re-enter intra-session cycling
                correctCount: 0,
                lastReviewed: reviewedAt,
                nextReview: calculateNextReview(SM2_CONSTANTS.INITIAL_INTERVAL_DAYS, reviewedAt).toISOString()
            };
        }

        // Quality >= 3: update ease factor and interval
        const newEF = calculateEaseFactor(normalized.easeFactor, q);
        const newReps = normalized.repetitions + 1;
        const newInterval = calculateInterval(newReps, normalized.interval, newEF);
        const nextReviewDate = calculateNextReview(newInterval, reviewedAt);

        return {
            ...normalized,
            easeFactor: newEF,
            interval: newInterval,
            repetitions: newReps,
            intraCycles: 0, // Completed review; exit intra-session cycling
            correctCount: (normalized.correctCount || 0) + 1,
            lastReviewed: reviewedAt,
            nextReview: nextReviewDate.toISOString()
        };
    }

    /**
     * Backward compatibility: legacy promote function (deprecated).
     * @deprecated Use scheduleAfterResult(word, 'good') instead
     */
    function promote(word) {
        return scheduleAfterResult(word, 'good');
    }

    /**
     * Backward compatibility: legacy demote function (deprecated).
     * @deprecated Use scheduleAfterResult(word, 'wrong') instead
     */
    function demote(word) {
        return scheduleAfterResult(word, 'wrong');
    }

    function pickDailyTask(allWords, limit = 100, options = {}) {
        const words = Array.isArray(allWords) ? allWords.slice() : [];
        const reviewLimit = typeof limit === 'number' && limit > 0 ? Math.floor(limit) : 100;
        const newLimit = typeof options.newLimit === 'number' && options.newLimit >= 0 ? Math.floor(options.newLimit) : 20;
        const now = toDate(options.now, new Date());

        const dueWords = [];
        const newWords = [];

        words.forEach((word) => {
            if (!word) {
                return;
            }
            const nextReview = word.nextReview ? new Date(word.nextReview) : null;
            const lastReviewed = word.lastReviewed ? new Date(word.lastReviewed) : null;
            if (nextReview && !Number.isNaN(nextReview.getTime()) && nextReview <= now) {
                dueWords.push(word);
                return;
            }
            if (!lastReviewed || Number.isNaN(lastReviewed.getTime())) {
                newWords.push(word);
            }
        });

        const sortByDue = (a, b) => {
            const nextA = a.nextReview ? new Date(a.nextReview).getTime() : 0;
            const nextB = b.nextReview ? new Date(b.nextReview).getTime() : 0;
            if (Number.isNaN(nextA) && Number.isNaN(nextB)) {
                return (Number(a.correctCount) || 0) - (Number(b.correctCount) || 0);
            }
            if (Number.isNaN(nextA)) {
                return -1;
            }
            if (Number.isNaN(nextB)) {
                return 1;
            }
            if (nextA === nextB) {
                return (Number(a.correctCount) || 0) - (Number(b.correctCount) || 0);
            }
            return nextA - nextB;
        };

        dueWords.sort(sortByDue);

        const tasks = dueWords.slice(0, reviewLimit);
        if (tasks.length < reviewLimit && newLimit > 0) {
            const remaining = Math.min(newLimit, reviewLimit - tasks.length);
            const sortedNew = newWords.sort((a, b) => {
                const freqA = typeof a.freq === 'number' ? a.freq : 0;
                const freqB = typeof b.freq === 'number' ? b.freq : 0;
                if (freqA === freqB) {
                    return (a.word || '').localeCompare(b.word || '');
                }
                return freqB - freqA;
            });
            for (let i = 0; i < sortedNew.length && tasks.length < reviewLimit && i < remaining; i += 1) {
                tasks.push(sortedNew[i]);
            }
        }

        return tasks;
    }

    const api = Object.freeze({
        // SM-2 algorithm core
        SM2_CONSTANTS,
        QUALITY_RATINGS,
        INITIAL_EASE_FACTORS,
        INTRA_EF_ADJUSTMENTS,
        calculateEaseFactor,
        calculateInterval,
        calculateNextReview,
        scheduleAfterResult,
        normalizeWord,
        setInitialEaseFactor,
        adjustIntraCycleEF,
        
        // Task generation
        pickDailyTask,
        
        // Backward compatibility (deprecated)
        promote,
        demote,
        MAX_BOX,
        MIN_BOX
    });

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    } else {
        window.VocabScheduler = api;
    }
})(typeof window !== 'undefined' ? window : globalThis);
