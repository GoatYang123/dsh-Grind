import { type Params } from './lab-kit.js';
import { type Action } from './structureslab-trace.js';
export declare const undoCode: {
    readonly start: readonly ["S ← []", "清空记录栈", "Empty stack"];
    readonly save: readonly ["k ← |S|", "记下栈高", "Save height"];
    readonly roots: readonly ["a,b ← roots(u,v)", "找两个根", "Find roots"];
    readonly check: readonly ["if a = b: skip", "是否同根", "Same root?"];
    readonly push: readonly ["S.push(b,a,size[a])", "记下旧大小", "Log old size"];
    readonly link: readonly ["link(b → a)", "小树接大树", "Link roots"];
    readonly undo: readonly ["while |S|>k: undo()", "还原到快照", "Roll back"];
    readonly test: readonly ["return same(1,3)", "检查连通性", "Connected?"];
};
type Entry = {
    child: number;
    root: number;
    size: number;
};
type UndoFrame = Action<typeof undoCode> & {
    parent: number[];
    sizes: number[];
    stack: Entry[];
    saved: number | null;
    round: number;
    paths: number[][];
    removed: Entry | null;
    restored: number;
};
export declare const sameSet: (parent: number[]) => boolean;
export declare function undoSteps(p: Params): UndoFrame[];
export declare const undoFilm: {
    at: (p: Params, t: number) => {
        now: UndoFrame;
        next: UndoFrame;
        i: number;
        end: number;
        f: number;
    };
    clock: {
        duration: (p: Params) => number;
        marks: (p: Params) => import("./lab-kit.js").Moment[];
        frame: (p: Params, t: number, zh: boolean) => string;
        note: (p: Params, t: number, zh: boolean) => string;
        feedback: (p: Params, t: number, zh: boolean) => string;
    };
};
export declare const ufundo: import("./definitions.js").LessonLab;
export {};
//# sourceMappingURL=structureslab-undo.d.ts.map