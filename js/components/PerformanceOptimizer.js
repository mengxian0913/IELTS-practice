/**
 * Virtual Scroller Component
 * High-performance rendering for large datasets
 */
class VirtualScroller {
    constructor(container, items, renderer, options = {}) {
        this.container = container;
        this.items = items;
        this.renderer = renderer;
        this.itemHeight = options.itemHeight || 120;
        this.baseItemHeight = this.itemHeight;
        this.bufferSize = options.bufferSize || 5;
        this.containerHeight = options.containerHeight || this.getContainerHeight();
        this.layoutCalculator = typeof options.layoutCalculator === 'function' ? options.layoutCalculator : null;

        this.visibleStart = 0;
        this.visibleEnd = 0;
        this.renderedItems = new Map();
        this.scrollTop = 0;
        this.totalHeight = 0;
        this.itemsPerRow = 1;
        this.layoutMetrics = null;
        this.gap = 0;

        this.handleResize = this.recalculateLayout.bind(this);

        this.initialize();
    }
    
    /**
     * Initialize virtual scroller
     */
    initialize() {
        console.log('[VirtualScroller] Initializing virtual scroller', {
            items: this.items.length,
            itemHeight: this.itemHeight,
            containerHeight: this.containerHeight
        });
        
        this.setupScrollContainer();
        this.calculateVisibleRange();
        this.renderVisible();
        this.setupScrollListener();
    }
    
    /**
     * Set up scroll container
     */
    setupScrollContainer() {
        this.updateLayoutMetrics();

        // Calculate total height
        this.totalHeight = this.getTotalHeight();

        // Configure container styles
        this.container.style.display = 'block';
        this.container.style.gridTemplateColumns = 'none';
        this.container.style.gap = '0px';
        this.container.style.position = 'relative';
        this.container.style.overflowY = 'auto';
        this.container.style.overflowX = 'hidden';
        this.container.style.height = `${this.containerHeight}px`;

        // Create virtual content viewport
        this.viewport = document.createElement('div');
        this.viewport.style.position = 'relative';
        this.viewport.style.height = `${this.totalHeight}px`;
        this.viewport.style.width = '100%';

        // Clear container and append viewport
        this.container.innerHTML = '';
        this.container.appendChild(this.viewport);
    }
    
    /**
     * Calculate visible item range
     */
    calculateVisibleRange() {
        const scrollTop = this.container.scrollTop;
        const metrics = this.layoutMetrics;
        const rowHeight = metrics && metrics.rowHeight ? metrics.rowHeight : this.itemHeight;
        const itemsPerRow = metrics && metrics.itemsPerRow ? metrics.itemsPerRow : 1;
        const totalRows = metrics && metrics.totalRows ? metrics.totalRows : Math.ceil(this.items.length / itemsPerRow);
        const visibleRows = Math.ceil(this.containerHeight / rowHeight);
        const bufferRows = this.bufferSize;

        const startRow = Math.max(0, Math.floor(scrollTop / rowHeight) - bufferRows);
        const endRow = Math.min(totalRows - 1, startRow + visibleRows + bufferRows * 2);

        this.visibleStart = Math.max(0, startRow * itemsPerRow);
        this.visibleEnd = Math.min(this.items.length - 1, ((endRow + 1) * itemsPerRow) - 1);

        this.scrollTop = scrollTop;
    }
    
    /**
     * Render visible elements
     */
    renderVisible() {
        const applyPosition = (element, index) => {
            const position = this.getItemPosition(index);
            element.style.position = 'absolute';
            const topValue = position.top != null ? position.top : (index * this.itemHeight);
            if (typeof topValue === 'number') {
                element.style.top = `${topValue}px`;
            } else if (typeof topValue === 'string') {
                element.style.top = topValue;
            } else {
                element.style.top = `${index * this.itemHeight}px`;
            }
            const leftValue = position.left != null ? position.left : 0;
            if (typeof leftValue === 'number') {
                element.style.left = `${leftValue}px`;
            } else if (typeof leftValue === 'string') {
                element.style.left = leftValue;
            } else {
                element.style.left = '0px';
            }
            const widthValue = position.width !== undefined ? position.width : '100%';
            element.style.width = typeof widthValue === 'number' ? `${widthValue}px` : widthValue;
            if (position.height) {
                element.style.height = typeof position.height === 'number' ? `${position.height}px` : position.height;
            }
            element.style.boxSizing = 'border-box';
        };

        // Remove elements outside the visible range
        this.renderedItems.forEach((element, index) => {
            if (index < this.visibleStart || index > this.visibleEnd) {
                element.remove();
                this.renderedItems.delete(index);
            }
        });
        
        // Render visible elements
        for (let i = this.visibleStart; i <= this.visibleEnd; i++) {
            let element = this.renderedItems.get(i);
            if (!element) {
                element = this.renderer(this.items[i], i);
                this.renderedItems.set(i, element);
            }
            applyPosition(element, i);
            if (!element.parentNode) {
                this.viewport.appendChild(element);
            }
        }
    }
    
    /**
     * Set up scroll listener
     */
    setupScrollListener() {
        let scrollTimer = null;

        const onScroll = () => {
            // Debounce to optimize scroll performance
            if (scrollTimer) {
                clearTimeout(scrollTimer);
            }

            scrollTimer = setTimeout(() => {
                this.calculateVisibleRange();
                this.renderVisible();
            }, 10);
        };

        this.handleScroll = onScroll;
        this.container.addEventListener('scroll', onScroll, { passive: true });

        window.addEventListener('resize', this.handleResize, { passive: true });
    }

    /**
     * Update item list
     */
    updateItems(newItems) {
        this.items = newItems;
        this.updateLayoutMetrics();
        this.totalHeight = this.getTotalHeight();
        this.viewport.style.height = `${this.totalHeight}px`;

        // Clear all rendered elements
        this.renderedItems.forEach(element => element.remove());
        this.renderedItems.clear();

        // Recalculate and render
        this.calculateVisibleRange();
        this.renderVisible();
    }

    /**
     * Recalculate layout
     */
    recalculateLayout() {
        this.updateLayoutMetrics();
        this.totalHeight = this.getTotalHeight();
        if (this.viewport) {
            this.viewport.style.height = `${this.totalHeight}px`;
        }
        this.calculateVisibleRange();
        this.renderVisible();
    }

    /**
     * Public recalculate method
     */
    recalculate() {
        this.recalculateLayout();
    }
    
    /**
     * Scroll to specified index
     */
    scrollToIndex(index) {
        const targetScrollTop = index * this.itemHeight;
        this.container.scrollTop = targetScrollTop;
    }
    
    /**
     * Get container height
     */
    getContainerHeight() {
        const computedStyle = window.getComputedStyle(this.container);
        const height = parseFloat(computedStyle.height);
        return height > 0 ? height : 600; // Default 600px
    }
    
    /**
     * Destroy virtual scroller
     */
    destroy() {
        console.log('[VirtualScroller] Destroying virtual scroller');

        // Clear all rendered elements
        this.renderedItems.forEach(element => element.remove());
        this.renderedItems.clear();

        // Remove scroll and resize listeners
        this.container.removeEventListener('scroll', this.handleScroll);
        window.removeEventListener('resize', this.handleResize);

        // Clear container
        this.container.innerHTML = '';
    }

    /**
     * Compute item position
     */
    getItemPosition(index) {
        if (this.layoutMetrics && typeof this.layoutMetrics.positionFor === 'function') {
            const position = this.layoutMetrics.positionFor(index) || {};
            const normalizeAxis = (value) => {
                if (value === undefined || value === null) return null;
                if (typeof value === 'number' && !isNaN(value)) return value;
                if (typeof value === 'string' && value.trim() !== '') return value;
                return null;
            };
            return {
                top: normalizeAxis(position.top),
                left: normalizeAxis(position.left),
                width: position.width !== undefined ? position.width : '100%',
                height: position.height !== undefined ? position.height : null
            };
        }
        return {
            top: index * this.itemHeight,
            left: 0,
            width: '100%',
            height: null
        };
    }

    updateLayoutMetrics() {
        if (!this.layoutCalculator) {
            this.layoutMetrics = null;
            this.itemsPerRow = 1;
            return;
        }

        try {
            const metrics = this.layoutCalculator({
                container: this.container,
                items: this.items.slice()
            }) || {};
            if (metrics && typeof metrics === 'object') {
                if (typeof metrics.rowHeight === 'number' && metrics.rowHeight > 0) {
                    this.itemHeight = metrics.rowHeight;
                }
                this.itemsPerRow = Math.max(1, Number(metrics.itemsPerRow) || 1);
                this.gap = Math.max(0, Number(metrics.gap) || 0);
                this.layoutMetrics = Object.assign({}, metrics, {
                    itemsPerRow: this.itemsPerRow,
                    rowHeight: metrics.rowHeight || this.itemHeight,
                    totalRows: metrics.totalRows || Math.ceil(this.items.length / this.itemsPerRow)
                });
                return;
            }
        } catch (error) {
            console.warn('[VirtualScroller] layoutCalculator failed; falling back to single-column layout', error);
        }

        this.layoutMetrics = null;
        this.itemsPerRow = 1;
    }

    getTotalHeight() {
        if (this.layoutMetrics && typeof this.layoutMetrics.totalHeight === 'number') {
            return this.layoutMetrics.totalHeight;
        }
        return this.items.length * this.itemHeight;
    }
}

/**
 * Performance Optimizer
 * Provides caching, batching, throttling, and performance monitoring utilities
 */
class PerformanceOptimizer {
    constructor() {
        this.cache = new Map();
        this.cacheTTL = new Map();
        this.observers = new Map();
        
        // Performance monitoring metrics
        this.performanceMetrics = {
            renderTime: [],
            scrollPerformance: [],
            cacheHits: 0,
            cacheMisses: 0
        };
        
        this.initialize();
    }
    
    /**
     * Initialize performance optimizer
     */
    initialize() {
        console.log('[PerformanceOptimizer] Initializing performance optimizer');
        
        // Set up periodic cache cleanup timer
        setInterval(() => {
            this.cleanExpiredCache();
        }, 60000); // Clean expired cache every minute
        
        // Set up performance monitoring
        this.setupPerformanceMonitoring();
    }
    
    /**
     * Set a cache entry
     */
    setCache(key, value, options = {}) {
        const ttl = options.ttl || 300000; // Default 5 minutes
        
        this.cache.set(key, value);
        this.cacheTTL.set(key, Date.now() + ttl);
        
        console.log(`[PerformanceOptimizer] Cache set: ${key}`);
    }
    
    /**
     * Get a cache entry
     */
    getCache(key) {
        const now = Date.now();
        const expiry = this.cacheTTL.get(key);
        
        if (expiry && now > expiry) {
            // Cache entry expired
            this.cache.delete(key);
            this.cacheTTL.delete(key);
            this.performanceMetrics.cacheMisses++;
            return null;
        }
        
        if (this.cache.has(key)) {
            this.performanceMetrics.cacheHits++;
            return this.cache.get(key);
        }
        
        this.performanceMetrics.cacheMisses++;
        return null;
    }
    
    /**
     * Clean expired cache entries
     */
    cleanExpiredCache() {
        const now = Date.now();
        let cleanedCount = 0;
        
        this.cacheTTL.forEach((expiry, key) => {
            if (now > expiry) {
                this.cache.delete(key);
                this.cacheTTL.delete(key);
                cleanedCount++;
            }
        });
        
        if (cleanedCount > 0) {
            console.log(`[PerformanceOptimizer] Cleaned ${cleanedCount} expired cache entries`);
        }
    }
    
    /**
     * Process large datasets in batches
     */
    batchProcess(items, processor, batchSize = 10, delay = 5) {
        return new Promise((resolve) => {
            let index = 0;
            const results = [];
            
            const processBatch = () => {
                const endIndex = Math.min(index + batchSize, items.length);
                
                for (let i = index; i < endIndex; i++) {
                    const result = processor(items[i], i);
                    results.push(result);
                }
                
                index = endIndex;
                
                if (index < items.length) {
                    setTimeout(processBatch, delay);
                } else {
                    resolve(results);
                }
            };
            
            processBatch();
        });
    }
    
    /**
     * Debounce helper
     */
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                timeout = null;
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
    
    /**
     * Throttle helper
     */
    throttle(func, limit) {
        let inThrottle;
        return function executedFunction(...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }
    
    /**
     * Preload images
     */
    preloadImages(imageUrls) {
        const promises = imageUrls.map(url => {
            return new Promise((resolve, reject) => {
                const img = new Image();
                img.onload = () => resolve(url);
                img.onerror = () => reject(url);
                img.src = url;
            });
        });
        
        return Promise.allSettled(promises);
    }
    
    /**
     * Create a virtual scroller instance
     */
    createVirtualScroller(container, items, renderer, options) {
        return new VirtualScroller(container, items, renderer, options);
    }
    
    /**
     * Optimize render performance
     */
    optimizeRender(renderFunc) {
        return (...args) => {
            const startTime = performance.now();
            
            // Use requestAnimationFrame to optimize rendering
            requestAnimationFrame(() => {
                renderFunc(...args);
                
                const endTime = performance.now();
                const renderTime = endTime - startTime;
                
                this.performanceMetrics.renderTime.push(renderTime);
                
                // Keep only the last 100 samples
                if (this.performanceMetrics.renderTime.length > 100) {
                    this.performanceMetrics.renderTime.shift();
                }
            });
        };
    }
    
    /**
     * Set up performance monitoring
     */
    setupPerformanceMonitoring() {
        // Monitor page performance measures
        if (typeof PerformanceObserver !== 'undefined') {
            const observer = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    if (entry.entryType === 'measure') {
                        console.log(`[Performance] ${entry.name}: ${entry.duration.toFixed(2)}ms`);
                    }
                }
            });
            
            observer.observe({ entryTypes: ['measure'] });
            this.observers.set('performance', observer);
        }
    }
    
    /**
     * Get performance statistics
     */
    getPerformanceStats() {
        const renderTimes = this.performanceMetrics.renderTime;
        const avgRenderTime = renderTimes.length > 0 
            ? renderTimes.reduce((a, b) => a + b, 0) / renderTimes.length 
            : 0;
            
        const cacheHitRate = this.performanceMetrics.cacheHits + this.performanceMetrics.cacheMisses > 0
            ? (this.performanceMetrics.cacheHits / (this.performanceMetrics.cacheHits + this.performanceMetrics.cacheMisses)) * 100
            : 0;
            
        return {
            averageRenderTime: avgRenderTime.toFixed(2),
            cacheHitRate: cacheHitRate.toFixed(2),
            cacheSize: this.cache.size,
            totalCacheHits: this.performanceMetrics.cacheHits,
            totalCacheMisses: this.performanceMetrics.cacheMisses
        };
    }
    
    /**
     * Record load time - backward-compatible API
     */
    recordLoadTime(loadTime) {
        console.log(`[PerformanceOptimizer] Recorded load time: ${loadTime}ms`);
        this.performanceMetrics.loadTime = this.performanceMetrics.loadTime || [];
        this.performanceMetrics.loadTime.push(loadTime);

        // Keep only the last 100 records
        if (this.performanceMetrics.loadTime.length > 100) {
            this.performanceMetrics.loadTime.shift();
        }
    }

    /**
     * Record render time - backward-compatible API
     */
    recordRenderTime(renderTime) {
        console.log(`[PerformanceOptimizer] Recorded render time: ${renderTime}ms`);

        // Reuse the existing renderTime array
        this.performanceMetrics.renderTime.push(renderTime);

        // Keep only the last 100 records
        if (this.performanceMetrics.renderTime.length > 100) {
            this.performanceMetrics.renderTime.shift();
        }
    }

    /**
     * Clean up resources - backward-compatible API
     */
    cleanup() {
        console.log('[PerformanceOptimizer] Cleaning up resources');

        // Clean expired cache entries
        this.cleanExpiredCache();

        // Reset performance metrics (preserving base structure)
        this.performanceMetrics = {
            renderTime: [],
            scrollPerformance: [],
            cacheHits: this.performanceMetrics.cacheHits,
            cacheMisses: this.performanceMetrics.cacheMisses,
            loadTime: this.performanceMetrics.loadTime || []
        };
    }

    /**
     * Get performance report - compatibility fix restoring legacy fields
     */
    getPerformanceReport() {
        const stats = this.getPerformanceStats();
        const loadTimes = this.performanceMetrics.loadTime || [];
        const renderTimes = this.performanceMetrics.renderTime;

        // Calculate averages
        const avgLoadTime = loadTimes.length > 0
            ? loadTimes.reduce((a, b) => a + b, 0) / loadTimes.length
            : 0;
        const avgRenderTime = renderTimes.length > 0
            ? renderTimes.reduce((a, b) => a + b, 0) / renderTimes.length
            : 0;

        // Estimate cache size (simplified calculation)
        const estimatedCacheSize = this.cache.size * 1024; // Assume 1KB per entry

        return {
            // New structure (retained)
            timestamp: new Date().toISOString(),
            summary: {
                averageRenderTime: parseFloat(stats.averageRenderTime),
                cacheHitRate: parseFloat(stats.cacheHitRate),
                cacheSize: stats.cacheSize,
                totalCacheHits: stats.totalCacheHits,
                totalCacheMisses: stats.totalCacheMisses
            },
            detailed: {
                recentRenderTimes: renderTimes.slice(-10),
                recentLoadTimes: loadTimes.slice(-10),
                cacheEntries: Array.from(this.cache.keys()).slice(0, 10)
            },
            recommendations: this.generateRecommendations(stats),

            // Legacy structure (backward compatibility)
            cache: {
                itemCount: this.cache.size,
                totalSize: estimatedCacheSize,
                hitRate: parseFloat(stats.cacheHitRate)
            },
            performance: {
                averageLoadTime: Math.round(avgLoadTime),
                averageRenderTime: Math.round(avgRenderTime),
                totalLoadSamples: loadTimes.length,
                totalRenderSamples: renderTimes.length
            },
            memory: {
                used: Math.round(estimatedCacheSize / 1024 / 1024), // MB
                total: Math.round(estimatedCacheSize / 1024 / 1024), // MB
                limit: 100 // MB, assumed limit
            }
        };
    }

    /**
     * Generate performance recommendations
     */
    generateRecommendations(stats) {
        const recommendations = [];

        if (parseFloat(stats.cacheHitRate) < 70) {
            recommendations.push({
                type: 'cache',
                message: 'Low cache hit rate; consider increasing cache TTL or adding a preloading strategy'
            });
        }

        if (parseFloat(stats.averageRenderTime) > 100) {
            recommendations.push({
                type: 'render',
                message: 'High average render time; consider using virtual scrolling or reducing DOM operations'
            });
        }

        if (stats.cacheSize > 1000) {
            recommendations.push({
                type: 'memory',
                message: 'Large number of cache entries; consider periodic cleanup or optimizing caching strategy'
            });
        }

        return recommendations.length > 0 ? recommendations : [{
            type: 'good',
            message: 'System performance is healthy with no noticeable issues'
        }];
    }

    /**
     * Destroy performance optimizer
     */
    destroy() {
        console.log('[PerformanceOptimizer] Destroying performance optimizer');

        // Clear caches
        this.cache.clear();
        this.cacheTTL.clear();

        // Disconnect observers
        this.observers.forEach(observer => {
            observer.disconnect();
        });
        this.observers.clear();
    }
}

// Export to global scope
window.VirtualScroller = VirtualScroller;
window.PerformanceOptimizer = PerformanceOptimizer;
