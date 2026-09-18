# SYSTEM PROMPT & ARCHITECTURAL SPECIFICATION: NOTE-LOVE

## 1. PROJECT OVERVIEW & GOALS
* **Product Name**: NoteLove
* **Target Audience**: Parejas (arquitectura peer-to-peer vinculada por par).
* **Core Value**: Compartir notas gráficas, dibujos expresivos y fotografías intervenidas en tiempo real con persistencia histórica y sistema de interacción bidireccional (comentarios).
* **Target Platforms**: iOS (iPhone) prioritario, compatible con Android vía React Native.

---

## 2. TECH STACK & SYSTEM CONSTRAINTS
* **Framework**: React Native con **Expo SDK** (Gestión con Expo Go / EAS).
* **Routing**: **Expo Router** (File-based routing bajo el directorio `/app`).
* **Styling**: **NativeWind (Tailwind CSS v4 / v3.3+)** con tokens de diseño centralizados y estilos globales.
* **Database & BaaS**: **Supabase** (PostgreSQL, Supabase Auth, Supabase Storage, Realtime Broadcast/Presence).
* **Drawing Engine**: **Shopify React Native Skia** (`@shopify/react-native-skia`) combinado con `react-native-gesture-handler` y `react-native-reanimated` (Mandatorio para soportar sombras, blurs, gradientes angulares/radiales y alto rendimiento a 60/120 FPS sin saturar el bridge).
* **Exporting / Imaging**: Skia Image Snapshot API (`SkImage.encodeToBase64` / `encodeToData`) junto con `expo-image-manipulator` y `expo-image-picker`.
* **Notifications**: `expo-notifications` integrado con APNs y triggers en PostgreSQL vía Supabase Edge Functions.
* **Language & Typing**: TypeScript en modo estricto (`"strict": true`), interfaces declaradas por dominio y generación de tipos de Supabase (`supabase gen types typescript`).

---

## 3. DOMAIN ARCHITECTURE & DIRECTORY STRUCTURE
Se define una arquitectura orientada a características/dominios (**Feature-Driven Architecture**) para garantizar modularidad y mantenibilidad:

```text
note-love/
├── app/                          # Expo Router (Rutas y vistas)
│   ├── (auth)/                   # Grupo: login, register, pair-device
│   │   ├── login.tsx
│   │   └── pair.tsx
│   ├── (main)/                   # Grupo autenticado y vinculado
│   │   ├── index.tsx             # Feed / Galería histórica
│   │   ├── canvas.tsx            # Editor de lienzo avanzado
│   │   └── note/[id].tsx         # Vista detalle y comentarios en vivo
│   ├── _layout.tsx               # Root layout con providers globales
│   └── +not-found.tsx
├── src/
│   ├── assets/                   # Iconos, fuentes y vectores estáticos
│   ├── components/               # Componentes transversales compartidos (UI kit)
│   │   ├── Button.tsx
│   │   ├── Modal.tsx
│   │   └── ColorPickerModal.tsx
│   ├── features/                 # Módulos por dominio
│   │   ├── auth/                 # Lógica de login, tokens y hooks de sesión
│   │   ├── pairing/              # Lógica de generación y canje de código de pareja
│   │   ├── canvas/               # Motor de dibujo, capas, pinceles y shaders Skia
│   │   │   ├── hooks/            # useDrawingGestures, useLayers, useHistory
│   │   │   ├── components/       # SkiaCanvas, BrushToolbar, LayerManager
│   │   │   └── types/            # CanvasStroke, BrushType, GradientSpec
│   │   ├── notes/                # Listado, subida de PNG, streaming de notas
│   │   └── comments/             # Hilo de comentarios en tiempo real
│   ├── services/                 # Clientes de infraestructura externa
│   │   ├── supabase.ts           # Inicialización de Supabase con SecureStore
│   │   └── notifications.ts      # Registro y handlers de APNs/Expo Push
│   ├── store/                    # Estado global cliente (Zustand)
│   ├── styles/                   # Configuración de tema global y constantes NativeWind
│   └── types/                    # Tipos globales y definiciones generadas de la DB
├── tailwind.config.js
├── tsconfig.json
└── app.json
```

---

## 4. DATA MODEL & ROW LEVEL SECURITY (RLS)

### Relational Schema (PostgreSQL en Supabase)

#### `profiles`:
* `id` (uuid, PK, FK `auth.users`)
* `email` (text)
* `partner_id` (uuid, FK `profiles.id`, nullable)
* `pairing_code` (varchar(6), unique)
* `push_token` (text, nullable)
* `created_at` (timestamptz)

#### `couples`:
* `id` (uuid, PK)
* `user_one` (uuid, FK `profiles.id`)
* `user_two` (uuid, FK `profiles.id`)
* `created_at` (timestamptz)

#### `notes`:
* `id` (uuid, PK)
* `couple_id` (uuid, FK `couples.id`)
* `sender_id` (uuid, FK `profiles.id`)
* `image_url` (text) (Ruta del PNG en Storage)
* `vector_data` (jsonb) (Payload completo de trazos, capas y pinceles)
* `background_image_url` (text, nullable)
* `created_at` (timestamptz)

#### `comments`:
* `id` (uuid, PK)
* `note_id` (uuid, FK `notes.id`)
* `sender_id` (uuid, FK `profiles.id`)
* `content` (text)
* `created_at` (timestamptz)

### RLS Policies (Zero Trust)
* **Profiles**: Un usuario solo puede actualizar su propio perfil.
* **Notes**: Solo los miembros de una pareja (`auth.uid() = couples.user_one OR auth.uid() = couples.user_two`) tienen permisos SELECT, INSERT y DELETE sobre las notas vinculadas a su `couple_id`.
* **Storage**: Políticas RLS en el bucket `drawings` restringiendo lectura y escritura al path asociado a su `couple_id`.

---

## 5. CANVAS & DRAWING ENGINE SPECIFICATION
Dado el requerimiento de funcionalidades gráficas avanzadas, el motor NO debe implementarse con SVG plano ni WebView. Debe implementarse con **React Native Skia**:

* **Estructura de Capas**: Array de capas ordenadas por índice z-index, cada una con opacidad, visibilidad e histórico de trazos independiente.
* **Trazados**: Almacenamiento continuo con suavizado de curvas mediante interpolación Bézier (`path.quadTo`).
* **Pinceles**: Trazo sólido, caligráfico, spray/difuminado, marcador con transparencia y borrador con modo de mezcla `BlendMode.Clear`.
* **Rellenos y Gradientes**:
  * Gradientes Lineales (`Skia.Shader.MakeLinearGradient`).
  * Gradientes Radiales (`Skia.Shader.MakeRadialGradient`).
  * Gradientes de Barrido / Angular (`Skia.Shader.MakeSweepGradient`).
  * Modos de desenfoque de fondo mediante `ImageFilter.MakeBlur`.
* **Manejo de Memoria y Exportación**:
  * Al presionar "Enviar", generar un Snapshot Skia (`SkSurface.makeImageSnapshot()`).
  * Comprimir a PNG y subirlo de forma asíncrona a Supabase Storage (`/drawings/[couple_id]/[uuid].png`).
  * Guardar concurrentemente el payload vectorial `vector_data` en PostgreSQL para permitir futura edición o reanimación del trazo.

---

## 6. REAL-TIME & NOTIFICATIONS WORKFLOW
* **Suscripción de Mensajes**: Cada cliente autenticado escucha el canal WebSocket `notes:couple_id=eq.[ID]` de Supabase Realtime.
* **Actualización Optimista**: Al enviar una nota o comentario, la UI local inserta el elemento de forma reactiva en el feed antes de resolver la confirmación de red.
* **Comentarios en Notas**: Canal de presencia y broadcast en vivo para mostrar cuando la pareja está escribiendo un comentario sobre la nota.
* **Push Triggers**: Supabase Database Webhook ejecutado tras el `INSERT` en la tabla `notes`, disparando una Edge Function que envía la notificación push a los dispositivos registrados de la pareja usando el servicio de Expo Notifications.

---

## 7. CODE QUALITY & DEVELOPMENT PRINCIPLES
* **Separación de Responsabilidades**: Todo consumo de base de datos o lógica de almacenamiento debe residir en hooks personalizados (ej. `useNotes`, `useCanvasHistory`) o servicios dedicados; nunca directamente en los componentes de interfaz.
* **Inmutabilidad en el Canvas**: El histórico de Deshacer/Rehacer debe implementarse con dos pilas inmutables de estados (`undoStack`, `redoStack`) para evitar fugas de memoria o mutaciones accidentales en Skia.
* **Control de Errores**: Manejo explícito de excepciones de red con retroalimentación visual al usuario en caso de fallos de subida de archivos o desconexiones en tiempo real.
* **Persistencia Dual**: Guarda el PNG plano en el bucket de Storage (para renderizado instantáneo, bajo consumo de datos y miniaturas) y un payload JSON de trazos/vectores en la base de datos (indispensable para permitir reedición, capas, gradientes y trazados sin perder calidad).
