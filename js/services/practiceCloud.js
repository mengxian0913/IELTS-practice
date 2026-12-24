(function installPracticeCloud(global) {
    'use strict';
    // The backend adds this marker. file:// and ordinary static hosting stay local.
    if (!global.document || !document.querySelector('meta[name="ielts-backend"][content="1"]')) return;
    const app = global.AppData;
    const lockName = 'ielts-practice-cloud-sync';
    const state = { phase: 'loading', user: null, message: 'Connecting to account service...', conflicts: [], lastSyncedAt: null };
    let csrfToken = null;
    let generation = 0;
    let running = null;
    let syncRequested = false;
    let timer = null;
    let registrationAllowed = false;
    let uiBusy = false;

    function canonical(value) {
        if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
        if (value && typeof value === 'object') return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`;
        return JSON.stringify(value);
    }
    function same(left, right) { return canonical(left) === canonical(right); }
    function ordered(records) { return records.slice().sort((a, b) => String(a.id).localeCompare(String(b.id))); }
    function merge(base, local, remote, choices = {}) {
        const maps = [base, local, remote].map(records => new Map(records.map(record => [String(record.id), record])));
        const ids = new Set(maps.flatMap(map => Array.from(map.keys())));
        const records = [];
        const conflicts = [];
        for (const id of ids) {
            const [before, here, there] = maps.map(map => map.get(id));
            let value;
            if (same(here, before)) value = there;
            else if (same(there, before) || same(here, there)) value = here;
            else {
                const choice = choices[id];
                if (choice && choice.local === canonical(here) && choice.remote === canonical(there)) value = choice.keep === 'local' ? here : there;
                else {
                    conflicts.push({ id, title: (here || there || before).title || id, local: canonical(here), remote: canonical(there) });
                    continue;
                }
            }
            if (value) records.push(value);
        }
        return { records: ordered(records), conflicts };
    }
    function setState(phase, message) { state.phase = phase; state.message = message; render(); }
    async function request(path, options = {}) {
        const response = await fetch(path, {
            credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(20000),
            ...options,
            headers: { ...(options.body ? { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken || '' } : {}), ...options.headers }
        });
        let data;
        try { data = await response.json(); } catch (_) { throw new Error('The server returned an unrecognized response. Please check the deployment.'); }
        if (!response.ok) throw Object.assign(new Error(data.error || `Request failed (${response.status})`), { status: response.status, data });
        return data;
    }
    function withLock(task) {
        return global.navigator?.locks ? navigator.locks.request(lockName, task) : task();
    }
    function checkOwner(captured, userId) {
        if (captured.state.userId && captured.state.userId !== userId) {
            throw new Error('This browser\'s records are linked to another account. Sign in to the original account, or use this account in a separate browser profile.');
        }
    }
    function schedule() {
        clearTimeout(timer);
        if (state.user && state.phase !== 'conflict') timer = setTimeout(() => sync(), 300);
    }
    async function sync(choices = {}) {
        if (!state.user) return;
        const userId = state.user.id;
        const started = generation;
        const current = () => started === generation && state.user?.id === userId;
        if (running) {
            // A conflict choice needs its own pass; the active task has different choices.
            if (Object.keys(choices).length) {
                await running;
                if (current()) return sync(choices);
                return;
            }
            // A caller may have committed changes after the active pass captured them.
            syncRequested = true;
            return running;
        }
        running = withLock(async () => {
            for (let attempt = 0; attempt < 5 && current(); attempt += 1) {
                syncRequested = false;
                const captured = await app.cloudSync.capture();
                checkOwner(captured, userId);
                if (!captured.state.enabled) {
                    setState('unbound', `This browser has ${captured.records.length} local record(s). Confirming will create a local backup first, then merge with your account and enable automatic sync.`);
                    return;
                }
                setState('syncing', 'Syncing full practice records...');
                const remote = await request('/api/practice-records/sync');
                if (!current()) return;
                if (remote.userId !== userId) throw Object.assign(new Error('Account session changed. Please sign in again.'), { status: 401 });
                if (syncRequested) continue;
                const remoteRecords = app.cloudSync.normalize(remote.records);
                const merged = merge(captured.state.baseline || [], captured.records, remoteRecords, choices);
                if (merged.conflicts.length) {
                    state.conflicts = merged.conflicts;
                    setState('conflict', `${merged.conflicts.length} record(s) have conflicting edits across devices. Sync is paused; choose which version to keep (both versions are preserved until you choose).`);
                    return;
                }
                let accepted = remote;
                // Persist legacy normalization once, including missing timestamps.
                // Otherwise each device could assign a new date on every download.
                if (!same(ordered(merged.records), ordered(remote.records))) {
                    try {
                        accepted = await request('/api/practice-records/sync', {
                            method: 'POST', body: JSON.stringify({ userId, revision: remote.revision, records: merged.records })
                        });
                    } catch (error) { if (error.status === 409) continue; throw error; }
                }
                if (!current()) return;
                const records = app.cloudSync.normalize(accepted.records);
                const nextState = { userId, enabled: true, baseline: records, lastSyncedAt: new Date().toISOString() };
                if (!same(ordered(captured.records), ordered(records)) || !same(ordered(captured.state.baseline || []), ordered(records))) {
                    try { await app.cloudSync.apply(captured, records, nextState); }
                    catch (error) { if (error.code === 'CONFLICT') continue; throw error; }
                    refreshViews();
                }
                if (!current()) return;
                if (syncRequested) continue;
                state.conflicts = [];
                state.lastSyncedAt = nextState.lastSyncedAt;
                setState('ready', `Synced ${records.length} record(s). New practices, answers, notes, suites, and deletions will sync automatically.`);
                return;
            }
            if (current()) setState('offline', 'Records are being modified in another window. Will retry automatically; local data is preserved.');
        }).catch(error => {
            if (!current()) return;
            if (error.status === 401 || error.status === 403) {
                state.user = null; csrfToken = null; generation += 1;
                setState('signed-out', 'Session expired or account changed. Please sign in again. Unsynced local records are preserved.');
            } else {
                setState('offline', `Sync incomplete: ${error.message}. Local records are preserved; you can retry.`);
            }
        }).finally(() => { running = null; render(); });
        return running;
    }
    async function connect() {
        if (!state.user) throw new Error('Please sign in first.');
        const userId = state.user.id;
        const started = generation;
        await withLock(async () => {
            let captured = await app.cloudSync.capture();
            checkOwner(captured, userId);
            if (captured.state.enabled) return;
            if (captured.records.length) {
                await app.backups.create({ id: `before-cloud-sync-${Date.now()}` });
                captured = await app.cloudSync.capture();
                checkOwner(captured, userId);
            }
            if (started !== generation || state.user?.id !== userId) return;
            await app.cloudSync.apply(captured, captured.records, { userId, enabled: true, baseline: [] });
        });
        return sync();
    }
    async function refreshAuth() {
        generation += 1;
        const started = generation;
        let me;
        try { me = await request('/api/auth/me'); }
        catch (error) { if (error.status === 401) me = error.data; else throw error; }
        if (started !== generation) return;
        csrfToken = me.csrfToken;
        state.user = me.user;
        registrationAllowed = (await request('/api/auth/registration')).allowed;
        if (!state.user) { setState('signed-out', 'Sign in with the same account to sync practice records across devices. You can still practice locally without signing in.'); return; }
        const captured = await app.cloudSync.capture();
        checkOwner(captured, state.user.id);
        if (!captured.state.userId && captured.records.length === 0) return connect();
        return sync();
    }
    async function authenticate(action, username, password) {
        csrfToken = (await request('/api/auth/csrf')).csrfToken;
        const result = await request(`/api/auth/${action}`, { method: 'POST', body: JSON.stringify({ username, password }) });
        csrfToken = result.csrfToken;
        return refreshAuth();
    }
    async function logout() {
        generation += 1;
        clearTimeout(timer);
        if (running) await running;
        csrfToken = (await request('/api/auth/csrf')).csrfToken;
        await request('/api/auth/logout', { method: 'POST', body: '{}' });
        state.user = null; csrfToken = null; state.conflicts = [];
        setState('signed-out', 'Signed out. Local records remain in this browser; sign in with the same account to resume syncing.');
    }
    function refreshViews() {
        if (typeof global.syncPracticeRecords === 'function') Promise.resolve(global.syncPracticeRecords()).catch(() => {});
        document.dispatchEvent(new CustomEvent('practiceRecordsUpdated', { detail: { source: 'cloud-sync' } }));
    }
    function render() {
        const panel = document.getElementById('cloud-account-panel');
        if (!panel) return;
        panel.hidden = false;
        panel.querySelector('[data-cloud-status]').textContent = state.message;
        panel.querySelector('[data-cloud-user]').textContent = state.user ? `Signed in as: ${state.user.username}` : 'Not signed in';
        panel.querySelector('[data-cloud-login]').hidden = Boolean(state.user);
        panel.querySelector('[data-cloud-register]').hidden = !registrationAllowed;
        panel.querySelector('[data-cloud-connect]').hidden = state.phase !== 'unbound';
        panel.querySelector('[data-cloud-sync]').hidden = !state.user || state.phase === 'unbound';
        panel.querySelector('[data-cloud-logout]').hidden = !state.user;
        panel.querySelector('[data-cloud-conflicts]').hidden = state.phase !== 'conflict';
        panel.querySelector('[data-cloud-conflict-list]').textContent = state.conflicts.map(item => item.title).join(', ');
        panel.querySelector('[data-cloud-time]').textContent = state.lastSyncedAt ? `Last synced: ${new Date(state.lastSyncedAt).toLocaleString()}` : '';
        for (const button of panel.querySelectorAll('button')) button.disabled = uiBusy || state.phase === 'syncing';
    }
    async function action(task) {
        if (uiBusy) return;
        uiBusy = true; render();
        try { await task(); }
        catch (error) { setState('error', error.message); }
        finally { uiBusy = false; render(); }
    }
    async function start() {
        await app.ready;
        const panel = document.getElementById('cloud-account-panel');
        if (!panel) return;
        const form = panel.querySelector('form');
        async function submit(kind) {
            if (!form.reportValidity()) return;
            const username = form.elements.username.value.trim();
            const password = form.elements.password.value;
            await action(async () => { await authenticate(kind, username, password); form.elements.password.value = ''; });
        }
        form.addEventListener('submit', event => { event.preventDefault(); submit('login'); });
        panel.querySelector('[data-cloud-register]').addEventListener('click', () => submit('register'));
        panel.querySelector('[data-cloud-connect]').addEventListener('click', () => action(connect));
        panel.querySelector('[data-cloud-sync]').addEventListener('click', () => action(() => sync()));
        panel.querySelector('[data-cloud-refresh]').addEventListener('click', () => action(refreshAuth));
        panel.querySelector('[data-cloud-logout]').addEventListener('click', () => action(logout));
        for (const button of panel.querySelectorAll('[data-cloud-resolve]')) button.addEventListener('click', () => {
            const choices = Object.fromEntries(state.conflicts.map(item => [item.id, { ...item, keep: button.dataset.cloudResolve }]));
            action(() => sync(choices));
        });
        app.backups.onDataCommitted(event => {
            if (String(event.operationId).startsWith('cloud-sync')) return;
            if (event.targets.some(target => ['practiceSummaries', 'practiceDetails', 'practiceAnnotations'].includes(target.store))) schedule();
        });
        global.addEventListener('online', schedule);
        global.addEventListener('focus', schedule);
        document.addEventListener('visibilitychange', () => { if (!document.hidden) schedule(); });
        // An active sync already refreshes remote data; polling must not restart it.
        setInterval(() => { if (!running && !document.hidden && state.phase !== 'conflict') sync(); }, 15000);
        render();
        await action(refreshAuth);
    }
    global.PracticeCloud = Object.freeze({ sync, connect, refresh: refreshAuth, status: () => ({ ...state, conflicts: state.conflicts.map(({ id, title }) => ({ id, title })) }) });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
})(typeof window !== 'undefined' ? window : globalThis);
