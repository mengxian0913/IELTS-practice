/**
 * Performance Optimization Utilities
 * Consolidates shared caching, throttling, render monitoring, and memory helpers
 */

/**
 * Unified cache manager
 */
class CacheManager {
    constructor(options = {}) {
        this.cache = new Map();
        this.maxSize = options.maxSize || 100;
        this.defaultTTL = options.defaultTTL || 300000; // 5 minutes
        this.timers = new Map();
        this.hitCount = 0;
        this.missCount = 0;
    }

    /**
     * Set a cache entry
     * @param {string} key Cache key
     * @param {any} value Cache value
     * @param {number} ttl Time to live (ms)
     */
    set(key, value, ttl = this.defaultTTL) {
        // Clear any existing expiration timer
        if (this.timers.has(key)) {
            clearTimeout(this.timers.get(key));
        }

        // Check capacity
        if (this.cache.size >= this.maxSize && !this.cache.has(key)) {
            // LRU: evict oldest entry
            const firstKey = this.cache.keys().next().value;
            this.delete(firstKey);
        }

        this.cache.set(key, {
            value,
            timestamp: Date.now(),
            ttl
        });

        // Schedule expiration timer
        if (ttl > 0) {
            const timer = setTimeout(() => {
                this.delete(key);
            }, ttl);
            this.timers.set(key, timer);
        }
    }

    /**
     * Get a cache entry
     */
    get(key) {
        const item = this.cache.get(key);
        if (!item) {
            this.missCount++;
            return null;
        }

        // Check expiration
        if (item.ttl > 0 && Date.now() - item.timestamp > item.ttl) {
            this.delete(key);
            this.missCount++;
            return null;
        }

        // LRU: move to end
        this.cache.delete(key);
        this.cache.set(key, item);
        this.hitCount++;

        return item.value;
    }

    /**
     * Delete a cache entry
     */
    delete(key) {
        this.cache.delete(key);
        if (this.timers.has(key)) {
            clearTimeout(this.timers.get(key));
            this.timers.delete(key);
        }
    }

    /**
     * Clear the cache
     */
    clear() {
        this.cache.clear();
        for (const timer of this.timers.values()) {
            clearTimeout(timer);
        }
        this.timers.clear();
    }

    /**
     * Get cache statistics
     */
    getStats() {
        return {
            size: this.cache.size,
            maxSize: this.maxSize,
            hitRate: this.hitCount / (this.hitCount + this.missCount) || 0,
            memoryUsage: this.estimateMemoryUsage()
        };
    }

    /**
     * Estimate memory usage
     */
    estimateMemoryUsage() {
        let total = 0;
        for (const [key, item] of this.cache) {
            total += key.length * 2; // Estimated string size
            total += JSON.stringify(item.value).length * 2;
        }
        return total;
    }
}

/**
 * Debounce and throttle manager
 */
class ThrottleManager {
    constructor() {
        this.debounces = new Map();
        this.throttles = new Map();
        this.rafCallbacks = new Set();
    }

    /**
     * Debounce helper
     */
    debounce(key, func, wait, immediate = false) {
        const existing = this.debounces.get(key);
        if (existing) {
            clearTimeout(existing.timer);
        }

        const timer = setTimeout(() => {
            if (!immediate) {
                func.apply(this, arguments);
            }
            this.debounces.delete(key);
        }, wait);

        this.debounces.set(key, { timer, func, immediate });

        if (immediate && !existing) {
            func.apply(this, arguments);
        }
    }

    /**
     * Throttle helper
     */
    throttle(key, func, limit) {
        const existing = this.throttles.get(key);
        if (existing) {
            return existing; // Return the existing wrapped function
        }

        let inThrottle = false;
        const throttledFunc = (...args) => {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => {
                    inThrottle = false;
                }, limit);
            }
        };

        this.throttles.set(key, throttledFunc);
        return throttledFunc;
    }

    /**
     * RAF throttle
     */
    raf(key, func) {
        if (this.rafCallbacks.has(func)) {
            return; // Already queued
        }

        this.rafCallbacks.add(func);

        const runCallback = () => {
            func();
            this.rafCallbacks.delete(func);
        };

        requestAnimationFrame(runCallback);
    }

    /**
     * Clean up all timers
     */
    cleanup() {
        for (const { timer } of this.debounces.values()) {
            clearTimeout(timer);
        }
        this.debounces.clear();
        this.throttles.clear();
        this.rafCallbacks.clear();
    }
}

/**
 * Render performance monitor
 */
class RenderMonitor {
    constructor() {
        this.metrics = {
            renderCount: 0,
            totalRenderTime: 0,
            slowRenders: [],
            lastRenderTime: 0
        };
        this.slowThreshold = 16; // 16ms = 60fps
    }

    /**
     * Start monitoring a render pass
     */
    startRender(name = 'unknown') {
        return {
            startTime: performance.now(),
            name
        };
    }

    /**
     * End monitoring a render pass
     */
    endRender(renderContext) {
        const duration = performance.now() - renderContext.startTime;

        this.metrics.renderCount++;
        this.metrics.totalRenderTime += duration;
        this.metrics.lastRenderTime = duration;

        if (duration > this.slowThreshold) {
            this.metrics.slowRenders.push({
                name: renderContext.name,
                duration,
                timestamp: Date.now()
            });

            // Keep only the last 100 slow renders
            if (this.metrics.slowRenders.length > 100) {
                this.metrics.slowRenders.shift();
            }

            console.warn(`[RenderMonitor] Slow render detected: ${renderContext.name} took ${duration.toFixed(2)}ms`);
        }

        return duration;
    }

    /**
     * Get render statistics
     */
    getStats() {
        const avgRenderTime = this.metrics.renderCount > 0
            ? this.metrics.totalRenderTime / this.metrics.renderCount
            : 0;

        return {
            ...this.metrics,
            averageRenderTime: avgRenderTime,
            slowRenderCount: this.metrics.slowRenders.length,
            performance: avgRenderTime < this.slowThreshold ? 'good' : 'poor'
        };
    }

    /**
     * Clear statistics
     */
    clear() {
        this.metrics = {
            renderCount: 0,
            totalRenderTime: 0,
            slowRenders: [],
            lastRenderTime: 0
        };
    }
}

/**
 * Memory leak detector
 */
class MemoryLeakDetector {
    constructor() {
        this.references = new Map();
        this.timers = new Set();
        this.listeners = new Set();
    }

    /**
     * Track an object reference
     */
    track(key, object, description = '') {
        this.references.set(key, {
            object,
            description,
            timestamp: Date.now()
        });
    }

    /**
     * Release a tracked object reference
     */
    release(key) {
        this.references.delete(key);
    }

    /**
     * Track a timer
     */
    trackTimer(timerId, description = '') {
        this.timers.add({
            id: timerId,
            description,
            timestamp: Date.now()
        });
    }

    /**
     * Clear a tracked timer
     */
    clearTimer(timerId) {
        for (const timer of this.timers) {
            if (timer.id === timerId) {
                clearTimeout(timerId);
                this.timers.delete(timer);
                return true;
            }
        }
        return false;
    }

    /**
     * Check for potential leaks
     */
    detectLeaks() {
        const now = Date.now();
        const leaks = [];

        // Check long-lived object references
        for (const [key, ref] of this.references) {
            const age = now - ref.timestamp;
            if (age > 300000) { // 5 minutes
                leaks.push({
                    type: 'object',
                    key,
                    description: ref.description,
                    age
                });
            }
        }

        // Check long-lived timers
        for (const timer of this.timers) {
            const age = now - timer.timestamp;
            if (age > 60000) { // 1 minute
                leaks.push({
                    type: 'timer',
                    id: timer.id,
                    description: timer.description,
                    age
                });
            }
        }

        return leaks;
    }

    /**
     * Clean up all tracked resources
     */
    cleanup() {
        // Clear all timers
        for (const timer of this.timers) {
            clearTimeout(timer.id);
        }
        this.timers.clear();

        // Clear all references
        this.references.clear();
    }
}

/**
 * Global performance utilities instance
 */
const Performance = {
    cache: new CacheManager({ maxSize: 200, defaultTTL: 300000 }),
    throttle: new ThrottleManager(),
    render: new RenderMonitor(),
    memory: new MemoryLeakDetector(),

    // Convenience methods
    debounce: (key, func, wait, immediate) => Performance.throttle.debounce(key, func, wait, immediate),
    throttle: (key, func, limit) => Performance.throttle.throttle(key, func, limit),
    raf: (key, func) => Performance.throttle.raf(key, func),
    cacheGet: (key) => Performance.cache.get(key),
    cacheSet: (key, value, ttl) => Performance.cache.set(key, value, ttl),
    startRender: (name) => Performance.render.startRender(name),
    endRender: (context) => Performance.render.endRender(context),
    track: (key, object, description) => Performance.memory.track(key, object, description),
    release: (key) => Performance.memory.release(key),
    trackTimer: (timerId, description) => Performance.memory.trackTimer(timerId, description),

    // Performance report
    getReport() {
        return {
            cache: Performance.cache.getStats(),
            render: Performance.render.getStats(),
            memory: {
                trackedObjects: Performance.memory.references.size,
                activeTimers: Performance.memory.timers.size,
                leaks: Performance.memory.detectLeaks()
            },
            timestamp: Date.now()
        };
    },

    // Clean up resources
    cleanup() {
        Performance.cache.clear();
        Performance.throttle.cleanup();
        Performance.render.clear();
        Performance.memory.cleanup();
    }
};

// Export globally (avoiding collision with browser native Performance API)
window.AppPerformance = Performance;

// Backward compatibility aliases
window.CacheManager = CacheManager;
window.ThrottleManager = ThrottleManager;
window.RenderMonitor = RenderMonitor;
window.MemoryLeakDetector = MemoryLeakDetector;

console.log('[AppPerformance] Performance utilities loaded: unified caching, throttling, render monitoring, and memory tracking');