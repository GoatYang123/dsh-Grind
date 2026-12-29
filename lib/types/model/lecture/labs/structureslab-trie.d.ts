import { type Params } from './lab-kit.js';
import { type Action } from './structureslab-trace.js';
export declare const trieCode: {
    readonly start: readonly ["x ← root", "从根出发", "Start at root"];
    readonly walk: readonly ["for c: x ← x.next[c]", "沿字母找", "Follow letter"];
    readonly check: readonly ["if !word(x): skip", "检查词尾", "Word end?"];
    readonly clear: readonly ["end[x] ← false", "擦去词尾", "Clear end"];
    readonly trim: readonly ["while bare(x): cut()", "检查空枝", "Prune if bare"];
    readonly query: readonly ["y ← walk(prefix)", "再查前缀", "Find prefix"];
    readonly count: readonly ["n ← countEnds(y)", "数子树词尾", "Count ends"];
    readonly finish: readonly ["return word(y), n", "精确与前缀", "Exact / prefix"];
};
export declare const deletions: readonly ["AN", "ANT", "ANY", "AT", "IN", "A", "AM"];
export declare const prefixes: readonly ["AN", "A", "I", "AT", "IN", "ANT", "ANY", "AM"];
export declare const dictionary: (p: Params) => string[];
type TrieFrame = Action<typeof trieCode> & {
    words: string[];
    nodes: string[];
    path: string;
    removed: string | null;
    found: string[];
    exact: boolean | null;
};
export declare function trieSteps(p: Params): TrieFrame[];
export declare const trieFilm: {
    at: (p: Params, t: number) => {
        now: TrieFrame;
        next: TrieFrame;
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
export declare const trieword: import("./definitions.js").LessonLab;
export {};
//# sourceMappingURL=structureslab-trie.d.ts.map