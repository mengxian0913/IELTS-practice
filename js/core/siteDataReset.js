/** Clear all browser-local IELTS Atlas data while preserving external JSON files. */
(function initSiteDataReset(global) {
    'use strict';

    if (global.SiteDataReset && global.SiteDataReset.__v2 === true) {
        global.clearCache = global.SiteDataReset.request;
        return;
    }

    const DATABASE_NAMES = Object.freeze([
        'IELTSAtlasDataV2',
        'ExamSystemDB',
        'ExamSystemExternalBackup',
        'IELTSAtlasExternalBackupV2'
    ]);
    let resetPromise = null;

    function notify(message, type = 'info') {
        if (typeof global.showMessage === 'function') global.showMessage(message, type);
        else if (global.console && typeof global.console.log === 'function') {
            global.console.log(`[SiteDataReset] ${message}`);
        }
    }

    function deleteDatabase(name) {
        return new Promise((resolve, reject) => {
            const indexedDB = global.indexedDB;
            if (!indexedDB || typeof indexedDB.deleteDatabase !== 'function') {
                resolve({ name, skipped: true });
                return;
            }

            let request;
            try { request = indexedDB.deleteDatabase(name); }
            catch (error) { reject(error); return; }

            request.onsuccess = () => resolve({ name, deleted: true });
            request.onerror = () => reject(request.error || new Error(`Failed to delete database: ${name}`));
            request.onblocked = () => notify(
                `Database ${name} is in use by another IELTS Atlas tab. Please close other tabs and the reset will continue automatically.`,
                'warning'
            );
        });
    }

    function getFullResetService() {
        let service;
        try { service = global.ExternalBackupService; }
        catch (error) { return { service: null, error }; }

        if (!service) {
            return {
                service: null,
                error: new Error('External backup service is unavailable; cannot acquire cross-tab reset lock')
            };
        }

        for (const method of [
            'withFullResetLock',
            'prepareForFullReset',
            'commitFullResetPreparation',
            'rollbackFullResetPreparation'
        ]) {
            let implementation;
            try { implementation = service[method]; }
            catch (error) { return { service: null, error }; }
            if (typeof implementation !== 'function') {
                return {
                    service: null,
                    error: new Error(`External backup service is missing full-reset method: ${method}`)
                };
            }
        }

        return { service };
    }

    function isSuccessfulPreparation(result) {
        return result === true || !!(result && result.success === true);
    }

    function isExplicitFailure(result) {
        return result === false || !!(result && result.success === false);
    }

    function resultError(result, fallbackMessage) {
        return (result && result.error) || new Error(fallbackMessage);
    }

    function externalBackupFailure(error, message) {
        notify(message, 'error');
        return {
            success: false,
            reason: 'external_backup_busy',
            terminal: false,
            retryable: true,
            error,
            databases: DATABASE_NAMES.slice(),
            externalBackupFilesPreserved: true
        };
    }

    async function rollbackFullResetPreparation(service) {
        try {
            const result = await service.rollbackFullResetPreparation();
            if (isExplicitFailure(result)) {
                return [{
                    stage: 'rollback-full-reset-preparation',
                    error: resultError(result, 'Failed to roll back external backup reset preparation')
                }];
            }
        } catch (error) {
            return [{ stage: 'rollback-full-reset-preparation', error }];
        }
        return [];
    }

    function clearWebStorage() {
        const errors = [];
        for (const name of ['localStorage', 'sessionStorage']) {
            try {
                const storage = global[name];
                if (!storage || typeof storage.clear !== 'function') {
                    errors.push({
                        stage: 'clear-web-storage',
                        storage: name,
                        error: new Error(`Cannot clear ${name}: Storage API is unavailable`)
                    });
                    continue;
                }
                storage.clear();
            } catch (error) {
                errors.push({ stage: 'clear-web-storage', storage: name, error });
            }
        }
        return errors;
    }

    function reload(options) {
        if (options.reload === false) return false;
        if (!global.location || typeof global.location.reload !== 'function') return false;
        global.location.reload();
        return true;
    }

    async function performLocked(service) {
        let preparation;
        try {
            preparation = await service.prepareForFullReset({ lockHeld: true });
        } catch (error) {
            const rollbackErrors = await rollbackFullResetPreparation(service);
            const result = externalBackupFailure(
                error,
                'External backup could not be safely flushed to disk. Reset cancelled.'
            );
            if (rollbackErrors.length) result.errors = rollbackErrors;
            return result;
        }

        if (!isSuccessfulPreparation(preparation)) {
            const rollbackErrors = await rollbackFullResetPreparation(service);
            const result = externalBackupFailure(
                resultError(preparation, 'External backup did not finish writing before reset'),
                'External backup could not be safely flushed to disk. Reset cancelled.'
            );
            if (rollbackErrors.length) result.errors = rollbackErrors;
            return result;
        }

        const errors = [];
        let deletionResults;
        try {
            deletionResults = await Promise.allSettled(DATABASE_NAMES.map(deleteDatabase));
        } catch (error) {
            errors.push({ stage: 'delete-database', error });
        }

        if (deletionResults) {
            deletionResults.forEach((result, index) => {
                if (result.status === 'rejected') {
                    errors.push({
                        stage: 'delete-database',
                        database: DATABASE_NAMES[index],
                        error: result.reason
                    });
                    return;
                }

                const deletion = result.value;
                if (deletion && deletion.skipped === true) {
                    errors.push({
                        stage: 'delete-database',
                        database: DATABASE_NAMES[index],
                        skipped: true,
                        error: deletion.error || new Error(
                            `IndexedDB deletion skipped: ${DATABASE_NAMES[index]}`
                        )
                    });
                    return;
                }
                if (!deletion || deletion.deleted !== true) {
                    errors.push({
                        stage: 'delete-database',
                        database: DATABASE_NAMES[index],
                        error: new Error(`IndexedDB deletion unconfirmed: ${DATABASE_NAMES[index]}`)
                    });
                }
            });
        }

        try { errors.push(...clearWebStorage()); }
        catch (error) {
            errors.push({ stage: 'clear-web-storage', error });
        }

        if (errors.length) {
            const rollbackErrors = await rollbackFullResetPreparation(service);
            notify(
                'Local data was only partially cleared (database deletion failed or skipped, or web storage could not be cleared). '
                + 'Please close other tabs and try again.',
                'error'
            );
            return {
                success: false,
                reason: 'partial_reset',
                terminal: false,
                retryable: true,
                errors: errors.concat(rollbackErrors),
                databases: DATABASE_NAMES.slice(),
                externalBackupFilesPreserved: true
            };
        }

        try {
            const commitResult = await service.commitFullResetPreparation();
            if (isExplicitFailure(commitResult)) {
                throw resultError(commitResult, 'Failed to commit external backup reset preparation');
            }
        } catch (error) {
            const rollbackErrors = await rollbackFullResetPreparation(service);
            notify('Failed to finalize external backup reset. Please retry.', 'error');
            return {
                success: false,
                reason: 'partial_reset',
                terminal: false,
                retryable: true,
                errors: [{ stage: 'commit-full-reset-preparation', error }].concat(rollbackErrors),
                databases: DATABASE_NAMES.slice(),
                externalBackupFilesPreserved: true
            };
        }

        return {
            success: true,
            terminal: false,
            databases: DATABASE_NAMES.slice(),
            externalBackupFilesPreserved: true
        };
    }

    function perform(options = {}) {
        if (resetPromise) return resetPromise;
        const run = (async () => {
            const serviceInfo = getFullResetService();
            if (!serviceInfo.service) {
                return externalBackupFailure(
                    serviceInfo.error,
                    'External backup service or cross-tab lock is unavailable. Reset cancelled.'
                );
            }

            let callbackEntered = false;
            let result;
            try {
                result = await serviceInfo.service.withFullResetLock(async () => {
                    callbackEntered = true;
                    return performLocked(serviceInfo.service);
                });
            } catch (error) {
                return externalBackupFailure(
                    error,
                    'External backup cross-tab lock is unavailable. Reset cancelled.'
                );
            }

            if (!callbackEntered || typeof result === 'undefined') {
                return externalBackupFailure(
                    new Error('External backup service could not provide cross-tab reset lock'),
                    'External backup cross-tab lock is unavailable. Reset cancelled.'
                );
            }

            if (result && result.success === true) result.terminal = reload(options);
            return result;
        })();
        resetPromise = run;
        const clearResetPromise = () => {
            if (resetPromise === run) resetPromise = null;
        };
        run.then(clearResetPromise, clearResetPromise);
        return run;
    }

    async function request(options = {}) {
        let confirmed = options.confirmed === true;
        if (!confirmed) {
            try {
                confirmed = global.confirm(
                    'Are you sure you want to clear all browser-local data and return to first-launch state?\n\n'
                    + 'Practice records, exam libraries, vocabulary, settings, in-app backups, and local folder links will be cleared. '
                    + 'JSON backup files in your external folder will not be deleted.'
                );
            } catch (_) { confirmed = false; }
        }
        if (!confirmed) return { success: false, reason: 'cancelled', terminal: false };

        notify('Clearing all local data...', 'info');
        try { return await perform(options); }
        catch (error) {
            if (global.console && typeof global.console.error === 'function') {
                global.console.error('[SiteDataReset] full reset failed:', error);
            }
            notify(`Reset failed: ${error && error.message ? error.message : 'Browser storage unavailable'}`, 'error');
            return { success: false, reason: 'reset_failed', terminal: false, error };
        }
    }

    global.SiteDataReset = Object.freeze({ __v2: true, DATABASE_NAMES, perform, request });
    global.clearCache = request;
})(typeof window !== 'undefined' ? window : globalThis);
