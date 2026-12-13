import { toViewportPoint } from '../../ir/index.js';
import { resolveTheme } from '../../themes/index.js';
import type { Point2D, Primitive, SceneIR, SvgRenderOptions, Viewport } from '../../types/index.js';

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function mapPoint(pt: Point2D, coordSpace: 'world' | 'screen' | undefined, vp: Viewport): Point2D {
  return coordSpace === 'screen' ? pt : toViewportPoint(pt, vp);
}

function arrowHeadSvg(x1: number, y1: number, x2: number, y2: number, color: string, size = 7.5): string {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const a1 = angle - Math.PI / 6.5;
  const a2 = angle + Math.PI / 6.5;
  const p1x = (x2 - size * Math.cos(a1)).toFixed(2);
  const p1y = (y2 - size * Math.sin(a1)).toFixed(2);
  const p2x = (x2 - size * Math.cos(a2)).toFixed(2);
  const p2y = (y2 - size * Math.sin(a2)).toFixed(2);
  return `<polygon points="${x2.toFixed(2)},${y2.toFixed(2)} ${p1x},${p1y} ${p2x},${p2y}" fill="${escapeXml(color)}" />`;
}

function renderPrimitiveSvg(prim: Primitive, vp: Viewport, defaultInk: string): string {
  if (prim.kind === 'line') {
    const [x1, y1] = mapPoint(prim.from, prim.coordSpace, vp);
    const [x2, y2] = mapPoint(prim.to, prim.coordSpace, vp);
    const stroke = prim.stroke?.color ?? defaultInk;
    const sw = prim.stroke?.width ?? 1.5;
    const dash = prim.stroke?.dash ? ` stroke-dasharray="${prim.stroke.dash.join(' ')}"` : '';
    const op = prim.stroke?.opacity !== undefined ? ` stroke-opacity="${prim.stroke.opacity}"` : '';
    let out = `<line data-id="${escapeXml(prim.id)}" x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" stroke="${escapeXml(stroke)}" stroke-width="${sw}" stroke-linecap="round"${dash}${op} />`;
    if (prim.arrowEnd) {
      out += arrowHeadSvg(x1, y1, x2, y2, stroke);
    }
    if (prim.arrowStart) {
      out += arrowHeadSvg(x2, y2, x1, y1, stroke);
    }
    return out;
  }

  if (prim.kind === 'polyline') {
    const mapped = prim.points.map((pt) => mapPoint(pt, prim.coordSpace, vp));
    if (mapped.length === 0) return '';
    const ptsAttr = mapped.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
    const stroke = prim.stroke?.color ?? defaultInk;
    const sw = prim.stroke?.width ?? 2;
    const dash = prim.stroke?.dash ? ` stroke-dasharray="${prim.stroke.dash.join(' ')}"` : '';
    const op = prim.stroke?.opacity !== undefined ? ` stroke-opacity="${prim.stroke.opacity}"` : '';
    const fill = prim.fill?.color ?? 'none';
    const fillOp = prim.fill?.opacity !== undefined ? ` fill-opacity="${prim.fill.opacity}"` : '';
    const tag = prim.closed ? 'polygon' : 'polyline';
    let out = `<${tag} data-id="${escapeXml(prim.id)}" points="${ptsAttr}" fill="${escapeXml(fill)}"${fillOp} stroke="${escapeXml(stroke)}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"${dash}${op} />`;
    if (prim.arrowMid && mapped.length >= 2) {
      const midIdx = Math.max(1, Math.floor(mapped.length / 2));
      const prev = mapped[midIdx - 1]!;
      const curr = mapped[midIdx]!;
      out += arrowHeadSvg(prev[0], prev[1], curr[0], curr[1], stroke, 8.5);
    }
    return out;
  }

  if (prim.kind === 'polygon') {
    const mapped = prim.points.map((pt) => mapPoint(pt, prim.coordSpace, vp));
    if (mapped.length === 0) return '';
    const ptsAttr = mapped.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
    const fill = prim.fill?.color ?? defaultInk;
    const fillOp = prim.fill?.opacity !== undefined ? ` fill-opacity="${prim.fill.opacity}"` : '';
    const stroke = prim.stroke?.color ? ` stroke="${escapeXml(prim.stroke.color)}" stroke-width="${prim.stroke.width ?? 1}"` : ' stroke="none"';
    return `<polygon data-id="${escapeXml(prim.id)}" points="${ptsAttr}" fill="${escapeXml(fill)}"${fillOp}${stroke} />`;
  }

  if (prim.kind === 'rect') {
    const [x, y] = mapPoint([prim.x, prim.y], prim.coordSpace, vp);
    const fill = prim.fill?.color ?? 'none';
    const fillOp = prim.fill?.opacity !== undefined ? ` fill-opacity="${prim.fill.opacity}"` : '';
    const stroke = prim.stroke?.color ? ` stroke="${escapeXml(prim.stroke.color)}" stroke-width="${prim.stroke.width ?? 1.5}"` : ' stroke="none"';
    const rx = prim.rx !== undefined ? ` rx="${prim.rx}"` : '';
    return `<rect data-id="${escapeXml(prim.id)}" x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${prim.width.toFixed(2)}" height="${prim.height.toFixed(2)}"${rx} fill="${escapeXml(fill)}"${fillOp}${stroke} />`;
  }

  if (prim.kind === 'circle') {
    const [cx, cy] = mapPoint([prim.cx, prim.cy], prim.coordSpace, vp);
    const fill = prim.fill?.color ?? 'none';
    const fillOp = prim.fill?.opacity !== undefined ? ` fill-opacity="${prim.fill.opacity}"` : '';
    const stroke = prim.stroke?.color ? ` stroke="${escapeXml(prim.stroke.color)}" stroke-width="${prim.stroke.width ?? 1.5}"` : ' stroke="none"';
    return `<circle data-id="${escapeXml(prim.id)}" cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${prim.r.toFixed(2)}" fill="${escapeXml(fill)}"${fillOp}${stroke} />`;
  }

  // text
  const [tx, ty] = mapPoint(prim.at, prim.coordSpace, vp);
  const color = prim.color ?? defaultInk;
  const fontSize = prim.fontSize ?? 12;
  const fontWeight = prim.fontWeight === 'bold' ? '700' : prim.fontWeight === 'semibold' ? '600' : prim.fontWeight === 'medium' ? '500' : '400';
  const anchor = prim.align ?? 'start';
  const baseline =
    prim.baseline === 'top'
      ? 'hanging'
      : prim.baseline === 'bottom'
        ? 'auto'
        : 'central';
  const latexAttr = prim.latex ? ` data-latex="${escapeXml(prim.latex)}"` : '';
  return `<text data-id="${escapeXml(prim.id)}"${latexAttr} x="${tx.toFixed(2)}" y="${ty.toFixed(2)}" fill="${escapeXml(color)}" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-size="${fontSize}" font-weight="${fontWeight}" text-anchor="${anchor}" dominant-baseline="${baseline}">${escapeXml(prim.text)}</text>`;
}

/**
 * Render an immutable SceneIR to a self-contained SVG string (no scripts, no inline events).
 */
export function renderSvg(scene: SceneIR, options?: SvgRenderOptions): string {
  const theme = resolveTheme(scene.theme);
  const includeBg = options?.includeBackground ?? theme.showBackground;
  const visibleSet = options?.visibleLayers ? new Set(options.visibleLayers) : undefined;
  const cls = options?.className ? ` class="${escapeXml(options.className)}"` : '';

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${scene.width} ${scene.height}" width="${scene.width}" height="${scene.height}" role="img" aria-label="${escapeXml(options?.title ?? scene.title ?? 'Thermodynamics Diagram')}"${cls}>`,
  );

  if (options?.title ?? scene.title) {
    parts.push(`<title>${escapeXml(options?.title ?? scene.title ?? '')}</title>`);
  }

  if (includeBg) {
    parts.push(
      `<rect x="0" y="0" width="${scene.width}" height="${scene.height}" fill="${escapeXml(theme.slots.canvas)}" />`,
    );
  }

  for (const layer of scene.layers) {
    if (layer.visible === false) continue;
    if (visibleSet && !visibleSet.has(layer.id)) continue;
    const labelAttr = layer.label ? ` data-label="${escapeXml(layer.label)}"` : '';
    const inner = layer.primitives
      .map((prim) => renderPrimitiveSvg(prim, scene.viewport, theme.slots.ink))
      .join('');
    parts.push(`<g data-layer="${escapeXml(layer.id)}"${labelAttr}>${inner}</g>`);
  }

  parts.push('</svg>');
  return parts.join('');
}

export class SvgDriver {
  public readonly name = 'svg' as const;

  public render(scene: SceneIR, options?: SvgRenderOptions): string {
    return renderSvg(scene, options);
  }
}
