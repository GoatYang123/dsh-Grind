import type { Locale } from '../schema.js';
import type { Course } from './types.js';
interface Asked {
    readonly question: string;
    readonly options: readonly string[];
}
export declare const REVIEW_WAY: Record<Locale, Asked & {
    readonly hints: readonly string[];
}>;
export declare const SPRINT_HOURS: Record<Locale, Asked>;
/** 选的是速通，或者自己写了这个意思。 */
export declare const saysSprint: (answer: string | null | undefined, locale: Locale) => boolean;
type Told = Pick<Course, 'basics' | 'kind' | 'locale'>;
export declare const isSprint: (course: Told) => boolean;
/** 自己写的「3 到 5 小时」「两三个小时」「一个半小时」「一晚上」。说的是一段的，照少的算；看不懂的就当没说。 */
export declare function minutesSaid(answer: string): number | undefined;
/** 速通的人一共有多少分钟。没说、看不懂，就没有：全都照先后排着，来不及就停。 */
export declare function sprintMinutes(course: Told): number | undefined;
/** 其中多少用来带着过。留两成给他自己试几道、歇一歇。 */
export declare const walkTime: (minutes: number) => number;
export {};
//# sourceMappingURL=sprint.d.ts.map