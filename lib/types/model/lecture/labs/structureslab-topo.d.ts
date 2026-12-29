import { type Params } from './lab-kit.js';
import { type Action } from './structureslab-trace.js';
export declare const topoCode: {
    readonly start: readonly ["d ← indegree(G)", "数入边", "In-degrees"];
    readonly seed: readonly ["Q ← zeros(d)", "零入度入队", "Seed queue"];
    readonly loop: readonly ["while Q ≠ ∅:", "检查队列", "Check queue"];
    readonly emit: readonly [" u ← pop(Q), emit u", "取队首输出", "Emit front"];
    readonly edge: readonly [" for v in adj[u]:", "看一条出边", "Next edge"];
    readonly lower: readonly ["  d[v] ← d[v] − 1", "入度减一", "Reduce by 1"];
    readonly push: readonly ["  if d[v]=0: push v", "检查入队", "Ready yet?"];
    readonly finish: readonly ["return |out| = n", "检查完整性", "All emitted?"];
};
export declare const vertices: readonly ["A", "B", "C", "D", "E", "F"];
export type Vertex = typeof vertices[number];
export type Arc = readonly [Vertex, Vertex];
export declare function arcs(p: Params): Arc[];
type TopoFrame = Action<typeof topoCode> & {
    indegree: Record<Vertex, number>;
    queue: Vertex[];
    out: Vertex[];
    removed: Arc[];
    edge: Arc | null;
    cycle: Vertex[];
    blocked: Vertex[];
};
export declare function topoSteps(p: Params): TopoFrame[];
export declare const topoFilm: {
    at: (p: Params, t: number) => {
        now: TopoFrame;
        next: TopoFrame;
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
export declare const topoqueue: import("./definitions.js").LessonLab;
export {};
//# sourceMappingURL=structureslab-topo.d.ts.map