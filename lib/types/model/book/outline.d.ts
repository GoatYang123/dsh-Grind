import type { BookKind, BookPage, Chapter } from './types.js';
export interface Mark {
    readonly title: string;
    readonly page: number;
    readonly level: number;
}
/** 一页里正文的字有多高：字数最多的那个高度。 */
export declare function bodyHeight(pages: readonly BookPage[]): number;
export declare const MAX_CHAPTERS = 300;
/** 没有书签和目录时，分批取标题。文件末尾还没读过，就不能断言预览里的最后一章覆盖余下的页。 */
export declare const headingsOf: (pages: readonly BookPage[], kind: BookKind) => Mark[];
export declare function chaptersOf(pages: readonly BookPage[], bookmarks: readonly Mark[], kind: BookKind, shift?: number, total?: number): Chapter[];
/** 每页最上面、最下面单独的一个数，多半是印的页码。大多数页都差同一个数才信。 */
export declare function shiftOf(pages: readonly BookPage[], labels?: readonly string[] | null): number | undefined;
/** 没有书签的横版 PDF，多半是幻灯片导出来的，拿每张的题目当目录。两页拼一张扫的书也是横的，字要多得多，不算。 */
export declare function isDeck(pages: readonly BookPage[]): boolean;
/** 没有几个能读的字的页。 */
export declare const blankOf: (pages: readonly BookPage[]) => number[];
//# sourceMappingURL=outline.d.ts.map