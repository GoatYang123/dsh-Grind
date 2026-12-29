/**
 * 三位以上的数，换成话再交给语音：「3000」有的声音念成「三零零零」，「3 000」「3，000」更是。
 * 后面跟着单位的，单位一起换：「三千 kg」会把 kg 念成字母。
 * 年份、编号、电话、版本号本来就该一个字一个字念，或者说不准，照原样交出去。
 */
/** 中文配音会把 kg 念成「k g」，常见的写成话。 */
export declare const UNITS: Readonly<Record<string, string>>;
/** `3000` →「三千」，`12500.5` →「一万两千五百点五」。太长的原样还回去。 */
export declare function numberWords(value: string): string;
/** 公式里单写的单位：`\text{ W}`。 */
export declare const unitWords: (unit: string) => string | undefined;
/** 公式里隔开的千位：`3{,}000`、`3\,000`。光一个逗号的可能是在列几个数，最后是 000 才算。 */
export declare const joinTex: (tex: string) => string;
/** 公式念成的话里的数。`after`：公式后面跟着什么。`binary`：在讲二进制，1010 不是一千零一十。 */
export declare const mathWords: (read: string, after: string, binary: boolean) => string;
/** 「1:1」「9:3:3:1」：有的声音不念中间的冒号，念成「一一」。「8:30」是几点，照原样交出去。 */
export declare const ratioWords: (text: string, zh: boolean) => string;
/** 普通的话里的数。`binary` 同上。 */
export declare function plainWords(written: string, binary: boolean): string;
//# sourceMappingURL=numbers.d.ts.map