import type { LessonCard, Segment, Step } from './types.js';
export declare function stillTheirs(card: LessonCard | undefined, before: readonly Segment[], steps: readonly Step[]): string | undefined;
/**
 * 话说得短，一段就只有半分钟。导师按段数估，以为讲够了，其实才用掉一半时间，目标也没做完整。
 * 所以按真正说的话来算，每段告诉它用了几分钟、下课前要做完的是什么。时间快到了就不说了，不催它凑长。
 */
export declare function pacing(planned: {
    readonly minutes: number;
    readonly goal: string;
} | undefined, before: readonly Segment[], steps: readonly Step[]): string | undefined;
//# sourceMappingURL=turns.d.ts.map