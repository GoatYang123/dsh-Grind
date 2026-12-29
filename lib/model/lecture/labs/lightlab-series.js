import { ctl, stop } from './lab-kit.js';
export { draws } from './statistics.js';
export const replay = () => ctl('seed', '重播种子', 'Replay seed', 1, 99, 17, 1, '', true);
export const batch = 512;
// 演示时钟只排定已有读数的揭示次序。头八次慢放，随后加速。
// 先算每次曝光的右连续分界，拖回或精确停在一帧时不以 eps 抢跑。
export function exposure(k) {
    if (k <= 0)
        return 0;
    if (k <= 8)
        return .5 + .25 * k;
    if (k <= 32)
        return 2.5 + (k - 8) / 16;
    if (k <= 128)
        return 4 + (k - 32) / 64;
    return 5.5 + (Math.min(k, batch) - 128) / 256;
}
export function shots(t) {
    let a = 0, b = batch + 1;
    while (b - a > 1) {
        const k = (a + b) >> 1;
        if (exposure(k) <= t)
            a = k;
        else
            b = k;
    }
    return a;
}
export const series = {
    duration: exposure(batch), speed: 1,
    marks: () => [stop('start', '准备', 'Ready', 0), stop('first', '第 1 次', 'Shot 1', exposure(1)),
        stop('eight', '8 次', '8 shots', exposure(8)), stop('dozens', '32 次', '32 shots', exposure(32)),
        stop('many', '128 次', '128 shots', exposure(128)), stop('end', '512 次', '512 shots', exposure(batch))],
    frame: (_p, t, zh) => zh ? `已测 ${shots(t)} 次` : `Shots · ${shots(t)}`,
};
// 归一化显示只保留有效精度，临近 0 和 1 的小尾巴不能冒充不可能或一定。
export function percent(prob, decimals = 2) {
    if (prob === 0 || prob === 1)
        return prob ? '100%' : '0%';
    const x = Number((prob * 100).toFixed(decimals));
    return x === 0 ? '<' + Number('1e-' + decimals) + '%' : x === 100 ? '>' + Number((100 - 10 ** -decimals).toFixed(decimals)) + '%' : x + '%';
}
//# sourceMappingURL=lightlab-series.js.map