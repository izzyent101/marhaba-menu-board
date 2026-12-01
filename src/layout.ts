/** Increase header space without reducing the existing price and label ink. */
export function priceTextScaleY(viewportHeight:number, widthScale:number, menuScaleY:number, fitWidthScale = Infinity) {
  const originalScale = Math.min(Math.max(1, viewportHeight - 96 * widthScale) / 1080, fitWidthScale);
  return Math.max(1, originalScale / Math.max(.01, menuScaleY));
}
