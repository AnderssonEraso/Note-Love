import React from 'react';
import { Path, G } from 'react-native-svg';
import { CanvasStroke } from '@/types/database';
import {
  buildBezierPath,
  sampleHeartPoints,
  buildHeartSvgPath,
} from '../utils/strokeSmoother';

interface CanvasStrokeRendererProps {
  stroke: CanvasStroke;
}

export const CanvasStrokeRenderer: React.FC<CanvasStrokeRendererProps> = React.memo(({ stroke }) => {
  const { points, color, size, brushType = 'pen', isEraser, opacity } = stroke;

  if (!points || points.length === 0) return null;

  // 1. Borrador
  if (isEraser) {
    const pathD = buildBezierPath(points);
    if (!pathD) return null;
    return (
      <Path
        d={pathD}
        stroke={color}
        strokeWidth={size}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        opacity={1}
      />
    );
  }

  // 2. Amor / Corazones
  if (brushType === 'heart') {
    const heartPoints = sampleHeartPoints(points, Math.max(size * 1.6, 18));
    const pathD = buildBezierPath(points);

    return (
      <G>
        {pathD && (
          <Path
            d={pathD}
            stroke={color}
            strokeWidth={1.5}
            strokeDasharray="4, 4"
            fill="none"
            opacity={0.25}
          />
        )}
        {heartPoints.map((pt, idx) => {
          const heartD = buildHeartSvgPath(pt.x, pt.y, Math.max(size * 1.4, 12));
          return (
            <Path
              key={`heart_${idx}`}
              d={heartD}
              fill={color}
              opacity={opacity ?? 0.95}
            />
          );
        })}
      </G>
    );
  }

  const pathD = buildBezierPath(points);
  if (!pathD) return null;

  // 3. Neón / Glow resplandeciente multicapa
  if (brushType === 'glow') {
    return (
      <G>
        {/* Aura exterior difuminada */}
        <Path
          d={pathD}
          stroke={color}
          strokeWidth={size * 3.0}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          opacity={0.15}
        />
        {/* Halo medio */}
        <Path
          d={pathD}
          stroke={color}
          strokeWidth={size * 1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          opacity={0.35}
        />
        {/* Brillo principal */}
        <Path
          d={pathD}
          stroke={color}
          strokeWidth={size * 1.1}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          opacity={0.75}
        />
        {/* Núcleo blanco incandescente */}
        <Path
          d={pathD}
          stroke="#FFFFFF"
          strokeWidth={Math.max(size * 0.35, 2)}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          opacity={0.95}
        />
      </G>
    );
  }

  // 4. Marcador / Resaltador
  if (brushType === 'highlighter') {
    return (
      <Path
        d={pathD}
        stroke={color}
        strokeWidth={size * 2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        opacity={0.38}
      />
    );
  }

  // 5. Pincel Artístico
  if (brushType === 'brush') {
    return (
      <G>
        {/* Capa de borde suave */}
        <Path
          d={pathD}
          stroke={color}
          strokeWidth={size * 1.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          opacity={0.25}
        />
        {/* Cuerpo del pincel */}
        <Path
          d={pathD}
          stroke={color}
          strokeWidth={size}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          opacity={0.8}
        />
      </G>
    );
  }

  // 6. Caligrafía (Ribbon con ángulo biselado)
  if (brushType === 'calligraphy') {
    const off = Math.max(size * 0.25, 1.5);
    const p1 = buildBezierPath(points, -off, off);
    const p2 = buildBezierPath(points, off, -off);

    return (
      <G>
        <Path
          d={p1}
          stroke={color}
          strokeWidth={size * 0.7}
          strokeLinecap="square"
          strokeLinejoin="miter"
          fill="none"
          opacity={0.7}
        />
        <Path
          d={pathD}
          stroke={color}
          strokeWidth={size * 0.9}
          strokeLinecap="square"
          strokeLinejoin="miter"
          fill="none"
          opacity={0.95}
        />
        <Path
          d={p2}
          stroke={color}
          strokeWidth={size * 0.7}
          strokeLinecap="square"
          strokeLinejoin="miter"
          fill="none"
          opacity={0.7}
        />
      </G>
    );
  }

  // 7. Pluma Clásica / Defecto
  return (
    <Path
      d={pathD}
      stroke={color}
      strokeWidth={size}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
      opacity={opacity ?? 1}
    />
  );
});
