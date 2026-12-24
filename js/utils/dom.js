/**
 * DOM Utility Library
 * Unified event delegation, DOM creation, and style management
 */

/**
 * Event Delegation System
 * Reduces the number of event listeners and helps avoid memory leaks
 */
class DOMEvents {
    constructor() {
        this.delegates = new Map();
        this.setupGlobalDelegates();
    }

    setupGlobalDelegates() {
        // Core listeners for DOM delegation - must use native addEventListener
        // Global event listeners powering the application-wide delegation system
        document.addEventListener('click', (e) => {
            this.handleDelegatedEvent('click', e);
        });

        // Global change event delegation
        document.addEventListener('change', (e) => {
            this.handleDelegatedEvent('change', e);
        });

        // Global input event delegation
        document.addEventListener('input', (e) => {
            this.handleDelegatedEvent('input', e);
        });

        // Global mouse event delegation
        document.addEventListener('mouseenter', (e) => {
            this.handleDelegatedEvent('mouseenter', e);
        }, true);

        document.addEventListener('mouseleave', (e) => {
            this.handleDelegatedEvent('mouseleave', e);
        }, true);
    }

    handleDelegatedEvent(eventType, event) {
        const delegates = this.delegates.get(eventType);
        if (!delegates) return;

        for (const [selector, handler] of delegates) {
            const target = event.target.closest(selector);
            if (target) {
                handler.call(target, event);
                break; // Only invoke the first matching handler
            }
        }
    }

    /**
     * Register an event delegate
     * @param {string} eventType Event type
     * @param {string} selector CSS selector
     * @param {function} handler Event handler function
     */
    delegate(eventType, selector, handler) {
        if (!this.delegates.has(eventType)) {
            this.delegates.set(eventType, new Map());
        }

        this.delegates.get(eventType).set(selector, handler);

        return {
            remove: () => {
                this.delegates.get(eventType)?.delete(selector);
            }
        };
    }

    /**
     * Clean up all delegates
     */
    cleanup() {
        this.delegates.clear();
    }
}

/**
 * Unified DOM creation and management system
 */
class DOMBuilder {
    constructor() {
        this.fragmentCache = new Map();
    }

    /**
     * Concise helper for creating DOM elements
     * @param {string} tag Tag name
     * @param {object} attributes Attributes object
     * @param {string|Node|Array} children Child elements
     */
    create(tag, attributes = {}, children = []) {
        const element = document.createElement(tag);

        // Legacy call compatibility: skip attributes when null/undefined/non-object is passed
        const hasDOMNode = typeof Node !== 'undefined' && attributes instanceof Node;
        const isPlainObject = attributes && typeof attributes === 'object' && !Array.isArray(attributes) && !hasDOMNode;
        const normalizedAttributes = isPlainObject ? attributes : {};

        // Fall back if the second argument is actually child content
        const providedChildren = arguments.length >= 3;
        if (!isPlainObject && attributes != null && !providedChildren) {
            children = attributes;
        }

        // Apply attributes
        for (const [key, value] of Object.entries(normalizedAttributes)) {
            if (key === 'className') {
                element.className = value;
            } else if (key === 'dataset') {
                Object.assign(element.dataset, value);
            } else if (key === 'style' && typeof value === 'object') {
                Object.assign(element.style, value);
            } else if (key.startsWith('on') && typeof value === 'function') {
                console.warn(`[DOMBuilder] Use event delegation instead of direct event binding`);
            } else {
                element.setAttribute(key, value);
            }
        }

        // Append children
        this.appendChildren(element, children);

        return element;
    }

    appendChildren(element, children) {
        const childArray = Array.isArray(children) ? children : [children];

        for (const child of childArray) {
            if (child == null) continue;

            if (typeof child === 'string') {
                element.appendChild(document.createTextNode(child));
            } else if (child instanceof Node) {
                element.appendChild(child);
            }
        }
    }

    /**
     * Batch-create a DocumentFragment
     * @param {Array} items Item data array
     * @param {function} createElement Element factory function
     */
    createFragment(items, createElement) {
        const fragment = document.createDocumentFragment();

        for (const item of items) {
            const element = createElement(item);
            if (element) {
                fragment.appendChild(element);
            }
        }

        return fragment;
    }

    /**
     * Safe alternative to replacing innerHTML
     * @param {Element} container Container element
     * @param {Array|function} content Content to insert
     */
    replaceContent(container, content) {
        // Clear container
        while (container.firstChild) {
            container.removeChild(container.firstChild);
        }

        if (typeof content === 'function') {
            const result = content();
            if (result instanceof Node) {
                container.appendChild(result);
            } else if (Array.isArray(result)) {
                this.appendChildren(container, result);
            }
        } else if (Array.isArray(content)) {
            this.appendChildren(container, content);
        } else if (content instanceof Node) {
            container.appendChild(content);
        } else if (typeof content === 'string') {
            // Static HTML only; not for dynamically generated markup
            container.innerHTML = content;
        }
    }

    /**
     * Smart list update
     * @param {Element} container Container element
     * @param {Array} newData New data array
     * @param {Array} oldData Previous data array
     * @param {function} createElement Element creation function
     * @param {function} updateElement Element update function
     */
    updateList(container, newData, oldData = [], createElement, updateElement) {
        if (!newData || newData.length === 0) {
            this.replaceContent(container, []);
            return;
        }

        // Simple implementation: clear and rebuild
        // Advanced option: incremental diffing can be added here
        if (newData.length > 50) {
            // Large dataset: process in batches
            this.batchUpdate(container, newData, createElement);
        } else {
            // Small dataset: rebuild directly
            const fragment = this.createFragment(newData, createElement);
            this.replaceContent(container, fragment);
        }
    }

    /**
     * Batch-update large datasets
     */
    batchUpdate(container, data, createElement, batchSize = 20) {
        this.replaceContent(container, []);

        let index = 0;
        const processBatch = () => {
            const endIndex = Math.min(index + batchSize, data.length);
            const batch = data.slice(index, endIndex);

            const fragment = this.createFragment(batch, createElement);
            container.appendChild(fragment);

            index = endIndex;

            if (index < data.length) {
                requestAnimationFrame(processBatch);
            }
        };

        requestAnimationFrame(processBatch);
    }
}

/**
 * Unified style management system
 */
class DOMStyles {
    constructor() {
        this.computedStyles = new Map();
    }

    /**
     * Concise helper for applying inline styles
     * @param {Element} element Target element
     * @param {object} styles Style object
     */
    set(element, styles) {
        if (!element || !styles) return;

        Object.assign(element.style, styles);
    }

    /**
     * Get a computed style value
     */
    get(element, property) {
        if (!element) return null;

        const key = `${element.tagName}_${element.className}_${property}`;
        if (!this.computedStyles.has(key)) {
            const computed = window.getComputedStyle(element);
            this.computedStyles.set(key, computed[property]);
        }

        return this.computedStyles.get(key);
    }

    /**
     * Show/hide elements
     */
    show(element, display = 'block') {
        if (element) element.style.display = display;
    }

    hide(element) {
        if (element) element.style.display = 'none';
    }

    toggle(element, display = 'block') {
        if (!element) return;
        element.style.display = element.style.display === 'none' ? display : 'none';
    }

    /**
     * Batch style operations
     */
    batch(operations) {
        requestAnimationFrame(() => {
            for (const { element, styles } of operations) {
                this.set(element, styles);
            }
        });
    }
}

/**
 * Global DOM utility instance
 */
const DOM = {
    events: new DOMEvents(),
    builder: new DOMBuilder(),
    styles: new DOMStyles(),

    // Convenience methods
    create: (tag, attrs, children) => DOM.builder.create(tag, attrs, children),
    delegate: (event, selector, handler) => DOM.events.delegate(event, selector, handler),
    show: (element, display) => DOM.styles.show(element, display),
    hide: (element) => DOM.styles.hide(element),
    setStyle: (element, styles) => DOM.styles.set(element, styles),
    replaceContent: (container, content) => DOM.builder.replaceContent(container, content),
    updateList: (container, newData, oldData, createElement, updateElement) =>
        DOM.builder.updateList(container, newData, oldData, createElement, updateElement)
};

// Export globally
window.DOM = DOM;

// Backward compatibility aliases
window.DOMBuilder = DOM.builder;
window.DOMEvents = DOM.events;
window.DOMStyles = DOM.styles;

console.log('[DOM] DOM utilities loaded: unified event delegation, DOM creation, and style management');

// Bundled DOMAdapter fallback implementation to avoid an extra script file
(function(global) {
    if (global.DOMAdapter || typeof document === 'undefined') {
        return;
    }

    function toArray(children) {
        if (Array.isArray(children)) {
            return children.filter(function(child) { return child != null; });
        }
        if (children == null) {
            return [];
        }
        return [children];
    }

    function applyAttributes(element, attributes) {
        if (!attributes) return;
        Object.keys(attributes).forEach(function(key) {
            var value = attributes[key];
            if (value == null || value === false) return;
            if (key === 'className') {
                element.className = value;
                return;
            }
            if (key === 'dataset' && typeof value === 'object') {
                Object.keys(value).forEach(function(dataKey) {
                    var dataValue = value[dataKey];
                    if (dataValue != null) {
                        element.dataset[dataKey] = String(dataValue);
                    }
                });
                return;
            }
            if (key === 'style' && typeof value === 'object') {
                Object.assign(element.style, value);
                return;
            }
            element.setAttribute(key, value === true ? '' : value);
        });
    }

    function appendChildren(element, children) {
        toArray(children).forEach(function(child) {
            if (child == null) return;
            if (typeof child === 'string') {
                element.appendChild(document.createTextNode(child));
                return;
            }
            if (child instanceof Node) {
                element.appendChild(child);
            }
        });
    }

    function fallbackCreate(tag, attributes, children) {
        var element = document.createElement(tag);
        applyAttributes(element, attributes);
        appendChildren(element, children);
        return element;
    }

    function fallbackReplaceContent(container, content) {
        if (!container) return;
        while (container.firstChild) {
            container.removeChild(container.firstChild);
        }
        var nodes = toArray(typeof content === 'function' ? content() : content);
        nodes.forEach(function(node) {
            if (!node) return;
            if (typeof node === 'string') {
                container.appendChild(document.createTextNode(node));
            } else if (node instanceof Node) {
                container.appendChild(node);
            }
        });
    }

    function fallbackFragment(items, factory) {
        var fragment = document.createDocumentFragment();
        (Array.isArray(items) ? items : []).forEach(function(item) {
            var node = factory(item);
            if (node instanceof Node) {
                fragment.appendChild(node);
            }
        });
        return fragment;
    }

    global.DOMAdapter = {
        create: function(tag, attributes, children) {
            if (global.DOM && typeof global.DOM.create === 'function') {
                return global.DOM.create(tag, attributes, children);
            }
            return fallbackCreate(tag, attributes, children);
        },
        replaceContent: function(container, content) {
            if (global.DOM && typeof global.DOM.replaceContent === 'function') {
                global.DOM.replaceContent(container, content);
                return;
            }
            fallbackReplaceContent(container, content);
        },
        fragment: function(items, factory) {
            if (global.DOM && global.DOM.builder && typeof global.DOM.builder.createFragment === 'function') {
                return global.DOM.builder.createFragment(items, factory);
            }
            return fallbackFragment(items, factory);
        },
        text: function(value) {
            return document.createTextNode(value == null ? '' : String(value));
        }
    };
})(window);