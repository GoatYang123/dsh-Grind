export function mapEngineStatus(info, { paths, fixedWorker, now, extraError }) {
    const base = {
        python: info.python ?? undefined,
        torch: info.torch ?? undefined,
        cuda: info.cuda ?? undefined,
        device: info.device ?? undefined,
        vramMb: info.vramMb ?? undefined,
        vramFreeMb: info.vramFreeMb ?? undefined,
        qwenTts: info.qwenTts === true,
        qwenTtsVersion: info.qwenTtsVersion ?? undefined,
        modelDir: info.modelDir ?? paths.modelDir,
        modelPresent: info.modelPresent === true,
        modelSizeGb: info.modelSizeGb ?? undefined,
        whisperPresent: info.whisperPresent === true,
        checkedAt: now.toISOString(),
    };
    let error = extraError ?? info.error ?? undefined;
    let state = 'ready';
    if (!fixedWorker) {
        if (!paths.python) {
            state = 'missing';
            error = 'python-not-found';
        }
        else if (!paths.modelDir) {
            state = 'missing';
            error = 'model-not-found';
        }
    }
    if (state !== 'missing' && (!base.qwenTts || !base.modelPresent || info.cudaAvailable !== true)) {
        state = 'error';
        error ||= !base.modelPresent ? 'model-incomplete' : !base.qwenTts ? 'qwen-tts-missing' : 'cuda-unavailable';
    }
    return { state, ...base, ...(error ? { error } : {}) };
}
export function missingEngineStatus(paths, reason, now) {
    return {
        state: 'missing', qwenTts: false, modelPresent: false, whisperPresent: Boolean(paths.whisperDir),
        modelDir: paths.modelDir, error: reason, checkedAt: now.toISOString(),
    };
}
export function disabledEngineStatus(paths, now) {
    return {
        state: 'disabled', qwenTts: false, modelPresent: Boolean(paths.modelDir), whisperPresent: Boolean(paths.whisperDir),
        modelDir: paths.modelDir, error: 'local-disabled', checkedAt: now.toISOString(),
    };
}
//# sourceMappingURL=voice-engine-status.js.map