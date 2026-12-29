/**
 * 导师说「轮到你自己算，算完再往下看」，就真的停下来等他算，不接着念答案。规则让导师在下一步就填上答案，
 * 播放器以前只在提问时停，学习者还没动笔就听到了。只听话里怎么说；以前写好的课也管用。
 */
import type { Segment } from './types.js';
/** 这一步把事情交给了学习者，说完该停。后面紧跟着提问的不算：提问自己会停。 */
export declare function leavesToYou({ steps }: Pick<Segment, 'steps'>, at: number): boolean;
//# sourceMappingURL=task.d.ts.map