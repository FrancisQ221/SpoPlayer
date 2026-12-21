# Novedades en SpoPlayer v0.1.55

Esta versión introduce una renovación integral de diseño, rendimiento visual, personalización profunda y productividad diaria para escritorio.

---

## 🎨 Estética, Interfaz y Temas

- **Identidad por defecto Verde Esmeralda + Modo Ligero/Accesible:** Diseño inicial limpio, de alto contraste, con botones bien definidos y libre de animaciones pesadas para conservar recursos del dispositivo.
- **Adaptación cromática automática:**
  - Los temas propios integrados (*Nocturne Vinyl*, *Cosmos*, *Nebula*, *Initial D*, *Neo-Tokyo*) aplican su paleta completa al instante.
  - Al usar un fondo personalizado, SpoPlayer extrae el color dominante de la imagen y adapta acentos dinámicamente.
- **Fondo ambiental dinámico (*Ambient Glow*):** Inicio y el MiniPlayer proyectan un resplandor suave del color dominante de la portada en reproducción (se desactiva en modo *Bajo consumo*).
- **Transiciones fluidas (*Hero Morph*):** Entrada suave en pantalla completa y fundido cruzado en portadas al cambiar de pista.
- **Indicador rítmico en vivo ("Sonando ahora"):** Barras animadas en pistas activas dentro de playlists, álbumes, búsqueda y cola de reproducción.
- **Cabeceras estilo Editorial:** Playlists, álbumes y artistas muestran degradados armónicos extraídos de la carátula, insignias **Offline** y respuesta visual al hacer scroll.
- **Barra de progreso mejorada:** Tooltip flotante con el tiempo exacto al pasar el cursor y al arrastrar (*scrub*), con brillo del color de acento.
- **Skeletons y estados vacíos renovados:** Animación *shimmer* teñida con el color de acento y estados vacíos ilustrados con accesos directos.

---

## ⚙️ Nuevo apartado de Personalización en Apariencia

- **Selector de Tono Oscuro real:** Elige entre **Oscuro Estándar**, **Negro OLED Puro** (`#000000`) o **Pizarra Suave**.
- **Vista previa en vivo:** Previsualiza en tiempo real la combinación de tono oscuro, acento, densidad de tarjetas y tipografía de letras antes de salir de Ajustes.
- **Personalización de Letras:** Fuente (*Automática, Sans, Editorial Serif, Técnica Mono, Display Moderna*), tamaño (*Compacto, Normal, Grande*), alineación y desenfoque opcional en líneas inactivas.
- **Distribución de Secciones (*Layout Presets*):** Combina libremente cualquiera de los diseños estructurales de Inicio, Reproductor y Overlay con Verde Esmeralda o con tu propio fondo.
- **Modo Bajo Consumo / Densidad de UI:** Desactiva shaders GPU y desenfoques pesados con un clic y alterna entre densidad *Cómoda* o *Compacta*.

---

## 🎛️ Controles Temáticos Funcionales

Todos los controles del reproductor por tema ahora ejecutan acciones reales:
- **Nocturne Vinyl:**
  - **Palanca `33⅓ / 45 RPM`** y **Slider `Pitch ±8%`** + botón de reinicio conectados a la velocidad/tono real del motor de audio (`1.0x` ↔ `1.35x`).
  - **Botón `Dust FX`:** Aplica un filtro cálido analógico real en Web Audio (refuerzo suave en medios-graves y atenuación de agudos).
  - **Sello `180g DMM`:** Abre directamente el Ecualizador gráfico.
  - **`View All` en Recent Tracks:** Abre la cola de reproducción.
- **Cosmos:** El indicador **`● TRANSMITIENDO / ⏸ PAUSADO`** alterna Play/Pause y el radar **`SONAR SCAN`** inicia una estación de radio basada en la pista actual.
- **Nebula:** Hacer clic en el **Orbe** alterna reproducción/pausa e incluye acceso directo al **Visualizador Zen**.
- **Neo-Tokyo:** El visor **`GRID / MESH:ON`** muestra telemetría real de calidad de audio, velocidad y efectos activos (`3D` / `REV`).

---

## ⚡ Productividad y Uso Diario

- **Paleta de Comandos rápida (`Ctrl + K`):** Escribe `>` o pulsa **Comandos** dentro del buscador para navegar o ejecutar acciones rápidas con teclado (Ambientes, tonos OLED/Pizarra, EQ, Zen, temporizador, Auto-Radio, bajo consumo, etc.).
- **Perfiles rápidos "Ambientes" (1 clic en la barra superior):**
  - **Modo Noche:** Negro OLED + volumen ≤ 35% + temporizador de 30 min + calidez analógica.
  - **Modo Enfoque:** Densidad compacta + bajo consumo visual + letras grandes legibles.
  - **Estudio Hi-Fi:** Ecualizador activo + Audio Espacial 3D + tono oscuro estándar.
- **Drag & Drop hacia la Sidebar:** Arrastra cualquier canción directamente sobre **Mis Me Gustas** o tus playlists en la barra lateral para guardarla al instante.
- **Toggle directo de "Auto-Radio continua":** Interruptor fijo al pie de la pestaña Cola para activar o pausar pistas similares al terminar la lista.
- **Selección múltiple y acciones por lotes:** Usa el botón de selección o `Ctrl`/`Shift + Clic` en playlists y colecciones para enviar varias pistas a *Reproducir siguiente*, *Cola*, *Playlist*, *Me gusta* o *Descarga Offline* de una vez.
- **Ocultar / Mostrar playlists creadas:** Opción disponible en Biblioteca (menú de tarjeta/fila y filtro **Ocultas**), en la vista de la playlist y sincronizada con la barra lateral.
- **Biblioteca más limpia:** Se eliminó el botón independiente de Spotify manteniendo unificado **Importar desde otra app**.

---

## 🧩 Estudio Code IA & Acerca de

- Nueva sección **Code IA & Acerca de** en Ajustes (y acceso rápido desde la barra lateral y `Ctrl + K`) con el origen del proyecto, pilares (*100% Gratis, 0 Anuncios · Ligero & Al Grano · Software Libre para Durar*), créditos de los creadores (**FrancisQ221**, **soycriss** e **Inteligencia Artificial**) y enlaces oficiales.

---

## 🚀 Base de Datos, Rendimiento y Sincronización

- Optimización del almacenamiento local y cola de sincronización offline (`offlineSyncQueue` + IndexedDB / SQLite / Supabase).
- Migración de esquema de base de datos (`20261206_optimize_db_v3.sql`) para mejorar consultas y reducir cuellos de botella.
