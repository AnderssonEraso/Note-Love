# Normas de Desarrollo y Estándares del Proyecto (NoteLove)

## Versiones Activas
- **Expo SDK**: 57+ (Expo Router v57+)
- **React Native**: 0.86+ / React 19.2+
- **TypeScript**: 6.0+

## Reglas Obligatorias: Cero APIs Deprecadas y Mejores Prácticas

1. **Estilos y Sombras**:
   - No usar `shadow*` props directas sin soporte web. Usar `boxShadow` o `Shadows` de `@/constants/theme` con `Platform.select`.
2. **Propiedades de Componentes**:
   - `pointerEvents` siempre va dentro de `style` (`style={{ pointerEvents: 'none' }}`), NUNCA como prop directa de JSX.
3. **Imágenes**:
   - Usar `expo-image` para todas las imágenes con caché optimizado.
4. **Hooks y Estado**:
   - Estricto uso de Hooks funcionales de React 19, `useThemedStyles` para temas y TypeScript estricto.
5. **Documentación Oficial**:
   - Consultar la documentación oficial actualizada de Expo: https://docs.expo.dev/versions/v57.0.0/
