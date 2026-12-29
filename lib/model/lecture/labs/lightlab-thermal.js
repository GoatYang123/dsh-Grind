// 两节统计物理课的组合数范围不超过 C(27,12)，每一步整数运算均可精确表示。
export function choose(n, k) {
    if (k < 0 || k > n)
        return 0;
    let result = 1;
    for (let i = 1; i <= Math.min(k, n - k); i++)
        result = result * (n - i + 1) / i;
    return result;
}
//# sourceMappingURL=lightlab-thermal.js.map