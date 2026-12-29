/**
 * 嘴上说的这几句，耳朵跟不跟得上。学生只听一遍：一句里塞三四个式子、两三个结果，或者把板上的推导又念一遍，听着就是念稿，也学不进去。
 *
 * 只在收下以后提醒导师下一段怎么说，不为这个退回：退一次，学习者就多等一遍。
 */
import type { Step } from './types.js';
/** 这一步哪里太满。不满就是 undefined。 */
export declare function crowded(step: Step): string | undefined;
/** 提醒导师的一句话：最满的是哪几步，往后怎么说。都不满就是 undefined。 */
export declare function spokenAdvice(steps: readonly Step[]): string | undefined;
//# sourceMappingURL=spoken.d.ts.map