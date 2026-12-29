import type { QuizArgs } from '../../model/course/schema.js';
import type { CourseView, LessonView, Quiz } from '../../model/course/types.js';
type Sent = QuizArgs['questions'];
/** 选项自己带着的 A、B、C 先去掉；答案和选项差个句号、写成「B」的，认得出就不退回。同一个词的英文名，一道题里只留头一回。 */
export declare const readable: (sent: Sent) => Sent;
export declare function quizProblems({ course }: CourseView, lesson: LessonView, questions: Sent): string[];
/** `places`：只考这几处停下来的地方时才有。 */
export declare function asked({ course }: CourseView, lesson: LessonView, questions: Sent, shuffled: (options: readonly string[]) => string[], places?: readonly string[]): Quiz['questions'];
/** 选项打乱：模型爱把对的放在同一个位置。 */
export declare function shuffled(options: readonly string[]): string[];
/** 每一题都要说清考的是哪一处，每一处都要考到。 */
export declare function placeProblems(count: number, questions: Sent): string[];
export {};
//# sourceMappingURL=asked.d.ts.map