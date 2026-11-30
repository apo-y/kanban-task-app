// カラム内の並び順（tasks.position）の計算。
// 移動したカードには前後のカードの中間値を設定し、他のカードは書き換えない。

const STEP = 1024;

export function positionBetween(prev?: number, next?: number): number {
  if (prev !== undefined && next !== undefined) return (prev + next) / 2;
  if (prev !== undefined) return prev + STEP;
  if (next !== undefined) return next - STEP;
  return STEP;
}

export function positionAtEnd(positions: number[]): number {
  return positions.length === 0 ? STEP : Math.max(...positions) + STEP;
}
