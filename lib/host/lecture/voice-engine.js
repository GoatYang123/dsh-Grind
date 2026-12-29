/**
 * 本机 Qwen3-TTS 工作进程：按需启动一个常驻子进程，用逐行 JSON 对话。
 *
 * - 一个 DSH 进程只起一个 worker；模型只在第一次训练或合成时载入显存。
 * - 音频和文本只在本机进程之间走，不经过网络。
 * - worker 的输出只认 JSON 行；库自己打到 stdout 的东西被 worker 改道去了 stderr，再落到日志里。
 */
import { spawn } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, renameSync, statSync } from 'node:fs';
import { dirname } from 'node:path';
const LOG_LIMIT_BYTES = 5 * 1024 * 1024;
export class VoiceWorkerError extends Error {
    code;
    constructor(code, message) {
        super(message);
        this.code = code;
        this.name = 'VoiceWorkerError';
    }
}
export class VoiceWorker {
    options;
    #child;
    #starting;
    #info;
    #ready = false;
    #buffer = '';
    #pending = new Map();
    #seq = 0;
    constructor(options) {
        this.options = options;
    }
    get running() {
        return this.#child !== undefined;
    }
    get info() {
        return this.#info;
    }
    #log(line) {
        if (!this.options.logFile)
            return;
        try {
            mkdirSync(dirname(this.options.logFile), { recursive: true });
            const existing = existsSync(this.options.logFile) ? statSync(this.options.logFile).size : 0;
            if (existing > LOG_LIMIT_BYTES)
                renameSync(this.options.logFile, `${this.options.logFile}.1`);
            appendFileSync(this.options.logFile, `[${new Date().toISOString()}] ${line}\n`, 'utf8');
        }
        catch { /* 日志写不了不影响工作进程 */ }
    }
    #failAll(error) {
        for (const [id, pending] of this.#pending) {
            clearTimeout(pending.timer);
            pending.reject(error);
            this.#pending.delete(id);
        }
    }
    /** Returns true when this line is the worker's one-time ready handshake. */
    #onLine(line) {
        const trimmed = line.trim();
        if (!trimmed)
            return false;
        let message;
        try {
            const parsed = JSON.parse(trimmed);
            if (parsed === null || typeof parsed !== 'object')
                throw new Error('not an object');
            message = parsed;
        }
        catch {
            this.#log(`[stdout] ${trimmed}`);
            return false;
        }
        const kind = typeof message.kind === 'string' ? message.kind : '';
        const id = typeof message.id === 'string' ? message.id : '';
        if (kind === 'ready') {
            this.#info = message.engine ?? {};
            return true;
        }
        if (kind === 'progress') {
            this.#pending.get(id)?.onProgress?.({
                stage: typeof message.stage === 'string' ? message.stage : 'load',
                percent: typeof message.percent === 'number' ? message.percent : 0,
                message: typeof message.message === 'string' ? message.message : '',
            });
            return false;
        }
        const pending = this.#pending.get(id);
        if (!pending) {
            this.#log(`[late message] ${trimmed.slice(0, 300)}`);
            return false;
        }
        this.#pending.delete(id);
        clearTimeout(pending.timer);
        if (kind === 'result') {
            if (message.engine && typeof message.engine === 'object')
                this.#info = message.engine;
            pending.resolve(message);
        }
        else if (kind === 'error') {
            pending.reject(new VoiceWorkerError(typeof message.code === 'string' ? message.code : 'worker_failed', typeof message.message === 'string' ? message.message : 'worker error'));
        }
        else {
            pending.reject(new VoiceWorkerError('worker_failed', 'unexpected message from the voice worker'));
        }
        return false;
    }
    async #start(timeoutMs = 90_000) {
        if (this.#child && this.#ready)
            return this.#info ?? {};
        if (this.#starting)
            return this.#starting;
        const args = [
            this.options.script,
            '--data-dir', this.options.dataDir,
            ...(this.options.modelDir ? ['--model-dir', this.options.modelDir] : []),
            ...(this.options.whisperDir ? ['--whisper-dir', this.options.whisperDir] : []),
            ...(this.options.idleMinutes !== undefined ? ['--idle-minutes', String(this.options.idleMinutes)] : []),
        ];
        const spawnImpl = this.options.spawn ?? ((command, spawnArgs, spawnOptions) => spawn(command, spawnArgs, spawnOptions));
        const env = {
            ...(this.options.env ?? process.env),
            HF_HUB_OFFLINE: '1',
            TRANSFORMERS_OFFLINE: '1',
            PYTHONIOENCODING: 'utf-8',
            PYTHONUTF8: '1',
        };
        this.#log(`starting worker: ${this.options.python} ${args.join(' ')}`);
        const starting = new Promise((resolveStart, rejectStart) => {
            let settled = false;
            let child;
            try {
                child = spawnImpl(this.options.python, args, {
                    cwd: this.options.dataDir,
                    env,
                    windowsHide: true,
                    stdio: ['pipe', 'pipe', 'pipe'],
                });
            }
            catch (error) {
                rejectStart(new VoiceWorkerError('spawn-failed', error instanceof Error ? error.message : String(error)));
                return;
            }
            this.#child = child;
            this.#ready = false;
            this.#info = undefined;
            this.#buffer = '';
            const timer = setTimeout(() => {
                if (settled)
                    return;
                settled = true;
                this.#log('worker did not become ready in time');
                child.kill();
                rejectStart(new VoiceWorkerError('timeout', 'The local Qwen3-TTS worker took too long to start.'));
            }, timeoutMs);
            const finishStart = () => {
                if (settled)
                    return;
                settled = true;
                clearTimeout(timer);
                resolveStart(this.#info ?? {});
            };
            child.stdout.setEncoding('utf8');
            child.stdout.on('data', (chunk) => {
                this.#buffer += chunk;
                let at;
                while ((at = this.#buffer.indexOf('\n')) >= 0) {
                    const line = this.#buffer.slice(0, at);
                    this.#buffer = this.#buffer.slice(at + 1);
                    const ready = this.#onLine(line);
                    if (ready) {
                        if (this.#child === child)
                            this.#ready = true;
                        if (!settled)
                            finishStart();
                    }
                }
            });
            child.stderr.setEncoding('utf8');
            child.stderr.on('data', (chunk) => {
                for (const line of chunk.split(/\r?\n/))
                    if (line.trim())
                        this.#log(`[stderr] ${line}`);
            });
            child.on('error', (error) => {
                this.#log(`worker process error: ${error.message}`);
                if (this.#child === child) {
                    this.#child = undefined;
                    this.#ready = false;
                    this.#info = undefined;
                }
                if (!settled) {
                    settled = true;
                    clearTimeout(timer);
                    rejectStart(new VoiceWorkerError('spawn-failed', error.message));
                }
            });
            child.on('exit', (code, signal) => {
                this.#log(`worker exited code=${String(code)} signal=${String(signal)}`);
                if (this.#child === child) {
                    this.#child = undefined;
                    this.#ready = false;
                    this.#info = undefined;
                }
                const reason = new VoiceWorkerError('engine-exited', `The local Qwen3-TTS worker stopped (code ${String(code)}${signal ? `, ${signal}` : ''}).`);
                if (!settled) {
                    settled = true;
                    clearTimeout(timer);
                    rejectStart(reason);
                }
                this.#failAll(reason);
            });
        });
        this.#starting = starting;
        try {
            return await starting;
        }
        finally {
            if (this.#starting === starting)
                this.#starting = undefined;
        }
    }
    #write(payload) {
        const child = this.#child;
        if (!child || !child.stdin.writable)
            throw new VoiceWorkerError('engine-exited', 'The local Qwen3-TTS worker is not running.');
        child.stdin.write(`${JSON.stringify(payload)}\n`);
    }
    async #call(method, params, timeoutMs, onProgress) {
        await this.#start();
        const id = String(++this.#seq);
        return new Promise((resolveCall, rejectCall) => {
            const timer = setTimeout(() => {
                this.#pending.delete(id);
                this.#log(`request ${id} (${method}) timed out after ${timeoutMs}ms`);
                // 一个请求卡死说明工作进程不可信了；结束它，下一次请求重新起。
                const dying = this.#child;
                this.#child = undefined;
                this.#ready = false;
                this.#info = undefined;
                dying?.kill();
                rejectCall(new VoiceWorkerError('timeout', 'The local Qwen3-TTS worker timed out.'));
            }, timeoutMs);
            this.#pending.set(id, {
                resolve: (value) => resolveCall(value),
                reject: rejectCall,
                onProgress,
                timer,
            });
            try {
                this.#write({ id, method, params });
            }
            catch (error) {
                clearTimeout(timer);
                this.#pending.delete(id);
                rejectCall(error instanceof Error ? error : new VoiceWorkerError('engine-exited', String(error)));
            }
        });
    }
    async probe(fresh = false) {
        const reply = await this.#call('probe', fresh ? { fresh: true } : {}, 60_000);
        this.#info = reply.engine;
        return reply.engine;
    }
    async train(params, onProgress) {
        const reply = await this.#call('train', params, 10 * 60_000, onProgress);
        return reply.report;
    }
    async speak(params, onProgress) {
        const reply = await this.#call('speak', params, 4 * 60_000, onProgress);
        return reply.result;
    }
    async dispose() {
        const child = this.#child;
        this.#child = undefined;
        this.#ready = false;
        this.#info = undefined;
        this.#failAll(new VoiceWorkerError('engine-exited', 'The voice worker was closed.'));
        if (!child)
            return;
        try {
            if (child.stdin.writable)
                child.stdin.write(`${JSON.stringify({ id: 'shutdown', method: 'shutdown', params: {} })}\n`);
        }
        catch { /* 已经退出就算了 */ }
        await new Promise((resolveClose) => {
            const timer = setTimeout(() => {
                if (this.#child === child)
                    child.kill();
                resolveClose();
            }, 1200);
            child.once('exit', () => {
                clearTimeout(timer);
                resolveClose();
            });
        });
    }
}
//# sourceMappingURL=voice-engine.js.map