// Keep the same rock faces and silhouettes on retries and resize.
export function noise(i: number) {
  const value = Math.sin(i * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

export function pixelBrush(ctx: CanvasRenderingContext2D) {
  function rect(x: number, y: number, width: number, height: number, color: string) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
  }
  function gradient(top: number, bottom: number, colors: string[]) {
    const paint = ctx.createLinearGradient(0, top, 0, bottom);
    colors.forEach((color, i) => paint.addColorStop(i / (colors.length - 1), color));
    ctx.fillStyle = paint;
    ctx.fillRect(0, top, ctx.canvas.width, ctx.canvas.height - top);
  }
  return { rect, gradient };
}
