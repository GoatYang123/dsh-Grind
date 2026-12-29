/** 把工作进程的 probe 结果翻成界面用的引擎状态：就绪、缺环境、环境错误或已关闭。 */
import type { StudioState } from '../../model/lecture/voice-studio.js';
import type { EngineInfo } from './voice-engine.js';
import type { RuntimePaths } from './voice-runtime.js';
export interface EngineMapContext {
    readonly paths: RuntimePaths;
    readonly fixedWorker: boolean;
    readonly now: Date;
    readonly extraError?: string | undefined;
}
export declare function mapEngineStatus(info: EngineInfo, { paths, fixedWorker, now, extraError }: EngineMapContext): StudioState['engine'];
export declare function missingEngineStatus(paths: RuntimePaths, reason: string, now: Date): StudioState['engine'];
export declare function disabledEngineStatus(paths: RuntimePaths, now: Date): StudioState['engine'];
//# sourceMappingURL=voice-engine-status.d.ts.map