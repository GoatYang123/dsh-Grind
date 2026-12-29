import { type Params } from './lab-kit.js';
export declare const gray: readonly [0, 1, 3, 2];
export declare function gateName(gate: number, zh: boolean): "或非门" | "NOR" | "与非门" | "NAND";
declare function network(up: boolean, series: boolean, bits: number[]): {
    up: boolean;
    series: boolean;
    paths: {
        key: "a" | "b";
        id: string;
        input: number;
        on: boolean;
    }[][];
    connected: boolean;
    devices: {
        through: boolean;
        key: "a" | "b";
        id: string;
        input: number;
        on: boolean;
    }[];
};
export declare function logicAt(gate: number, code: number): {
    a: number;
    b: number;
    y: number;
    code: number;
    upper: {
        up: boolean;
        series: boolean;
        paths: {
            key: "a" | "b";
            id: string;
            input: number;
            on: boolean;
        }[][];
        connected: boolean;
        devices: {
            through: boolean;
            key: "a" | "b";
            id: string;
            input: number;
            on: boolean;
        }[];
    };
    lower: {
        up: boolean;
        series: boolean;
        paths: {
            key: "a" | "b";
            id: string;
            input: number;
            on: boolean;
        }[][];
        connected: boolean;
        devices: {
            through: boolean;
            key: "a" | "b";
            id: string;
            input: number;
            on: boolean;
        }[];
    };
    rail: string;
    path: string;
};
export declare function logicSweep(p: Params, t: number): {
    gate: number;
    vdd: number;
    phase: number;
    voltage: number;
    a: number;
    b: number;
    y: number;
    code: number;
    upper: {
        up: boolean;
        series: boolean;
        paths: {
            key: "a" | "b";
            id: string;
            input: number;
            on: boolean;
        }[][];
        connected: boolean;
        devices: {
            through: boolean;
            key: "a" | "b";
            id: string;
            input: number;
            on: boolean;
        }[];
    };
    lower: {
        up: boolean;
        series: boolean;
        paths: {
            key: "a" | "b";
            id: string;
            input: number;
            on: boolean;
        }[][];
        connected: boolean;
        devices: {
            through: boolean;
            key: "a" | "b";
            id: string;
            input: number;
            on: boolean;
        }[];
    };
    rail: string;
    path: string;
};
type Transistor = ReturnType<typeof network>['devices'][number];
export declare function gateState(d: Transistor, zh: boolean): "关断" | "Off" | "导通，接成通路" | "On, in the path" | "导通，串联支路断开" | "On, series path broken";
export declare const logiccmos: import("./definitions.js").LessonLab;
export {};
//# sourceMappingURL=silicon-logiccmos.d.ts.map