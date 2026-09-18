import { CanvasLayer, CanvasPoint, CanvasStroke } from '@/types/database';

/**
 * Filtra puntos con micro-temblores menores a la distancia mínima
 */
export function shouldAddPoint(
  lastPoint: CanvasPoint | undefined,
  newPoint: CanvasPoint,
  minDist = 2.0
): boolean {
  if (!lastPoint) return true;
  const dx = newPoint.x - lastPoint.x;
  const dy = newPoint.y - lastPoint.y;
  return dx * dx + dy * dy >= minDist * minDist;
}

/**
 * Algoritmo de suavizado Bézier continuo por puntos medios (Midpoint Bézier Smoothing).
 * Produce trazos suaves y fluidos sin saltos angulares.
 */
export function buildBezierPath(points: CanvasPoint[], offsetX = 0, offsetY = 0): string {
  if (!points || points.length === 0) return '';
  
  if (points.length === 1) {
    return `M ${points[0].x + offsetX} ${points[0].y + offsetY} l 0.01 0`;
  }

  if (points.length === 2) {
    return `M ${points[0].x + offsetX} ${points[0].y + offsetY} L ${points[1].x + offsetX} ${points[1].y + offsetY}`;
  }

  let d = `M ${points[0].x + offsetX} ${points[0].y + offsetY}`;

  for (let i = 1; i < points.length - 1; i++) {
    const current = points[i];
    const next = points[i + 1];
    const midX = (current.x + next.x) / 2 + offsetX;
    const midY = (current.y + next.y) / 2 + offsetY;
    d += ` Q ${current.x + offsetX} ${current.y + offsetY} ${midX} ${midY}`;
  }

  const secondLast = points[points.length - 2];
  const last = points[points.length - 1];
  d += ` Q ${secondLast.x + offsetX} ${secondLast.y + offsetY} ${last.x + offsetX} ${last.y + offsetY}`;

  return d;
}

/**
 * Genera el path SVG de un corazón centrado en (cx, cy) con tamaño dado
 */
export function buildHeartSvgPath(cx: number, cy: number, size: number): string {
  const r = size / 2;
  const topY = cy - r * 0.4;
  const bottomY = cy + r;
  const leftX = cx - r;
  const rightX = cx + r;

  return `M ${cx} ${topY + r * 0.4} 
    C ${cx - r * 0.2} ${topY - r * 0.6}, ${leftX} ${topY - r * 0.4}, ${leftX} ${topY + r * 0.3} 
    C ${leftX} ${topY + r * 0.9}, ${cx - r * 0.3} ${bottomY - r * 0.3}, ${cx} ${bottomY} 
    C ${cx + r * 0.3} ${bottomY - r * 0.3}, ${rightX} ${topY + r * 0.9}, ${rightX} ${topY + r * 0.3} 
    C ${rightX} ${topY - r * 0.4}, ${cx + r * 0.2} ${topY - r * 0.6}, ${cx} ${topY + r * 0.4} Z`;
}

/**
 * Extrae puntos equidistantes a lo largo del trazo para estampar corazones
 */
export function sampleHeartPoints(points: CanvasPoint[], minSpacing = 24): CanvasPoint[] {
  if (!points || points.length === 0) return [];
  const result: CanvasPoint[] = [points[0]];
  let accumulatedDist = 0;

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const dx = curr.x - prev.x;
    const dy = curr.y - prev.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    accumulatedDist += dist;

    if (accumulatedDist >= minSpacing) {
      result.push(curr);
      accumulatedDist = 0;
    }
  }

  // Asegurar el último punto si el trazo fue largo
  if (points.length > 2) {
    const lastP = points[points.length - 1];
    const lastRes = result[result.length - 1];
    const dx = lastP.x - lastRes.x;
    const dy = lastP.y - lastRes.y;
    if (dx * dx + dy * dy >= (minSpacing / 2) * (minSpacing / 2)) {
      result.push(lastP);
    }
  }

  return result;
}

/**
 * Renderiza el fragmento SVG para un trazo individual
 */
export function renderStrokeToSvgSnippet(stroke: CanvasStroke): string {
  const type = stroke.brushType || 'pen';

  if (type === 'heart' && !stroke.isEraser) {
    let out = '';
    const heartPts = sampleHeartPoints(stroke.points, Math.max(stroke.size * 1.6, 18));
    const lineD = buildBezierPath(stroke.points);
    if (lineD) {
      out += `<path d="${lineD}" stroke="${stroke.color}" stroke-width="1.5" stroke-dasharray="3, 3" fill="none" opacity="0.25" />`;
    }
    heartPts.forEach((pt) => {
      const heartD = buildHeartSvgPath(pt.x, pt.y, Math.max(stroke.size * 1.4, 12));
      out += `<path d="${heartD}" fill="${stroke.color}" opacity="${stroke.opacity ?? 0.95}" />`;
    });
    return out;
  }

  const pathData = buildBezierPath(stroke.points);
  if (!pathData) return '';

  if (stroke.isEraser) {
    return `<path d="${pathData}" stroke="${stroke.color}" stroke-width="${stroke.size}" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity="1" />`;
  }

  switch (type) {
    case 'glow': {
      let out = '';
      out += `<path d="${pathData}" stroke="${stroke.color}" stroke-width="${stroke.size * 3.0}" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity="0.15" />`;
      out += `<path d="${pathData}" stroke="${stroke.color}" stroke-width="${stroke.size * 1.8}" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity="0.35" />`;
      out += `<path d="${pathData}" stroke="${stroke.color}" stroke-width="${stroke.size * 1.1}" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity="0.75" />`;
      out += `<path d="${pathData}" stroke="#FFFFFF" stroke-width="${Math.max(stroke.size * 0.35, 2)}" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity="0.95" />`;
      return out;
    }
    case 'highlighter': {
      return `<path d="${pathData}" stroke="${stroke.color}" stroke-width="${stroke.size * 2.2}" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity="0.38" />`;
    }
    case 'brush': {
      let out = '';
      out += `<path d="${pathData}" stroke="${stroke.color}" stroke-width="${stroke.size * 1.4}" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity="0.25" />`;
      out += `<path d="${pathData}" stroke="${stroke.color}" stroke-width="${stroke.size}" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity="0.8" />`;
      return out;
    }
    case 'calligraphy': {
      let out = '';
      const off = Math.max(stroke.size * 0.25, 1.5);
      const p1 = buildBezierPath(stroke.points, -off, off);
      const p2 = buildBezierPath(stroke.points, off, -off);
      out += `<path d="${p1}" stroke="${stroke.color}" stroke-width="${stroke.size * 0.7}" stroke-linecap="square" stroke-linejoin="miter" fill="none" opacity="0.7" />`;
      out += `<path d="${pathData}" stroke="${stroke.color}" stroke-width="${stroke.size * 0.9}" stroke-linecap="square" stroke-linejoin="miter" fill="none" opacity="0.95" />`;
      out += `<path d="${p2}" stroke="${stroke.color}" stroke-width="${stroke.size * 0.7}" stroke-linecap="square" stroke-linejoin="miter" fill="none" opacity="0.7" />`;
      return out;
    }
    case 'pen':
    default: {
      return `<path d="${pathData}" stroke="${stroke.color}" stroke-width="${stroke.size}" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity="${stroke.opacity ?? 1}" />`;
    }
  }
}

/**
 * Genera el documento SVG completo para exportar con soporte multicapa y máscaras de borrado
 */
export function exportToSvgDocument(
  strokes: CanvasStroke[],
  width: number,
  height: number,
  backgroundColor: string,
  layers?: CanvasLayer[],
  backgroundImage?: { uri: string; base64?: string; opacity?: number } | null
): string {
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`;

  const effectiveLayers = layers && layers.length > 0
    ? layers
    : [{ id: 'layer_default', name: 'Capa 1', visible: true, opacity: 1 }];

  const defaultLayerId = effectiveLayers[0]?.id || 'layer_default';

  // Generar <defs> con <mask id="..."> para cada capa que contenga trazos de borrador
  let defsContent = '';
  effectiveLayers.forEach((layer) => {
    if (!layer.visible) return;
    const layerStrokes = strokes.filter((s) => (s.layerId || defaultLayerId) === layer.id);
    const eraserStrokes = layerStrokes.filter((s) => s.isEraser);

    if (eraserStrokes.length > 0) {
      defsContent += `<mask id="mask_${layer.id}">`;
      defsContent += `<rect width="100%" height="100%" fill="white" />`;
      eraserStrokes.forEach((er) => {
        const pathData = buildBezierPath(er.points);
        if (pathData) {
          defsContent += `<path d="${pathData}" stroke="black" stroke-width="${er.size}" stroke-linecap="round" stroke-linejoin="round" fill="none" />`;
        }
      });
      defsContent += `</mask>`;
    }
  });

  if (defsContent) {
    svg += `<defs>${defsContent}</defs>`;
  }

  // Fondo de color
  svg += `<rect width="100%" height="100%" fill="${backgroundColor}" />`;

  // Imagen/Foto de fondo (si está presente)
  if (backgroundImage && (backgroundImage.base64 || backgroundImage.uri)) {
    const imgHref = backgroundImage.base64 || backgroundImage.uri;
    const imgOpacity = backgroundImage.opacity ?? 1.0;
    svg += `<image href="${imgHref}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" opacity="${imgOpacity}" />`;
  }

  // Renderizar capas en orden de apilamiento
  effectiveLayers.forEach((layer) => {
    if (!layer.visible) return;
    const layerStrokes = strokes.filter((s) => (s.layerId || defaultLayerId) === layer.id);
    const drawStrokes = layerStrokes.filter((s) => !s.isEraser);
    const hasErasers = layerStrokes.some((s) => s.isEraser);

    if (drawStrokes.length === 0) return;

    const maskAttr = hasErasers ? ` mask="url(#mask_${layer.id})"` : '';
    svg += `<g id="${layer.id}" opacity="${layer.opacity}"${maskAttr}>`;
    drawStrokes.forEach((stroke) => {
      svg += renderStrokeToSvgSnippet(stroke);
    });
    svg += `</g>`;
  });

  svg += `</svg>`;
  return svg;
}

