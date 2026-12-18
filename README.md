<div align="center">

<img src="./public/icon.png" alt="SpoPlayer Logo" width="120" style="border-radius: 24px; box-shadow: 0 10px 30px rgba(0, 245, 155, 0.25);" />

# 🎵 SpoPlayer

**El reproductor de música de escritorio definitivo: letras sincronizadas estilo karaoke, visualizadores reactivos dinámicos, ecualizador gráfico y máxima personalización.**

[![GitHub Release](https://img.shields.io/github/v/release/FrancisQ221/SpoPlayer?style=for-the-badge&color=00f59b&logo=github&labelColor=121815)](https://github.com/FrancisQ221/SpoPlayer/releases/latest)
[![Windows](https://img.shields.io/badge/Windows-10%20%7C%2011-0078D6?style=for-the-badge&logo=windows&logoColor=white&labelColor=121815)](https://github.com/FrancisQ221/SpoPlayer/releases/latest)
[![Linux](https://img.shields.io/badge/Linux-AppImage%20%7C%20deb-FCC624?style=for-the-badge&logo=linux&logoColor=black&labelColor=121815)](https://github.com/FrancisQ221/SpoPlayer/releases/latest)
[![macOS](https://img.shields.io/badge/macOS-12%2B-000000?style=for-the-badge&logo=apple&logoColor=white&labelColor=121815)](https://github.com/FrancisQ221/SpoPlayer/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge&labelColor=121815)](./LICENSE)

<br/>

[Descargar](#-descarga) •
[Características](#-características-principales) •
[Atajos de Teclado](#-atajos-de-teclado) •
[Sobre Code IA](#-sobre-code-ia)

</div>

---

## 📥 Descarga

Puedes descargar el instalador oficial directamente desde la sección de lanzamientos:

| Plataforma | Formato | Enlace |
|---|---|---|
| 🪟 **Windows 10/11** (64-bit) | `.exe` installer | [Descargar](https://github.com/FrancisQ221/SpoPlayer/releases/latest) |
| 🐧 **Linux** (x64) | `.AppImage` / `.deb` | [Descargar](https://github.com/FrancisQ221/SpoPlayer/releases/latest) |
| 🍎 **macOS 12+** (Intel & Apple Silicon) | `.dmg` / `.zip` | [Descargar](https://github.com/FrancisQ221/SpoPlayer/releases/latest) |

> **Linux:** Tras descargar el `.AppImage`, dale permisos de ejecución: `chmod +x SpoPlayer-*.AppImage`
>
> **macOS:** Si ves "app dañada" al abrir el `.dmg`, ejecuta: `xattr -cr /Applications/SpoPlayer.app`

---

## ✨ Características Principales

### 🎤 Modo Zen con Karaoke Reactivo
* **Visualizador Inmersivo de Audio:** 4 modos de visualización reactiva a la música en tiempo real (*Espectro, Ondas, Aura Orbital y Polvo Estelar*).
* **Colorimetría Dinámica:** Los efectos, luces y degradados adoptan en tiempo real los colores y tonalidades de la portada del álbum que estás escuchando.
* **Karaoke Palabra por Palabra:** Letras sincronizadas con efecto de llenado progresivo en tiempo real al ritmo de la voz del artista.

### 🎚️ Ecualizador Gráfico de 5 Bandas (EQ)
* Ajusta los tonos a tu gusto con 5 bandas de precisión: **60 Hz (Sub/Graves), 230 Hz (Cuerpo), 910 Hz (Medios), 3.6 kHz (Presencia) y 14 kHz (Brillo/Agudos)**.
* **Presets Integrados:** *Plano, Refuerzo de graves (Bass Boost), Refuerzo de agudos, Vocales, Rock, Pop, Electrónica, Acústico y Personalizado*.
* Acceso instantáneo desde el MiniPlayer o presionando la tecla **`E`**.

### 🖥️ Integración con Bandeja del Sistema
* **Reproducción en Segundo Plano:** Al cerrar la ventana con la `X`, SpoPlayer se oculta en la bandeja del sistema para que la música nunca se corte mientras trabajas o juegas.
* **Menú Contextual Rápido:** Información del tema actual, controles de reproducción (*Play/Pause, Siguiente, Anterior*) y activación del Widget Flotante.

### 🏝️ MiniPlayer Flotante (Widget Overlay)
* Píldora de diseño flotante tipo *Dynamic Island* con efecto glassmorphism.
* Mantén el control de tus canciones mientras estás en pantalla completa en otras aplicaciones o navegando.

### 📻 Scrobbling Automático con Last.fm
* Conexión con tu perfil de **Last.fm**.
* Envío de estado *"Now Playing"* en tiempo real.
* Scrobble automático al alcanzar el umbral que elijas (50%, 75% o 90% de la pista).

### 🎮 Discord Rich Presence (RPC)
* Muestra en tu estado de Discord qué canción estás disfrutando, artista, portada en alta resolución, tiempo transcurrido y botón interactivo.

### ⏱️ Temporizador de Apagado (Sleep Timer)
* Programa el apagado de la música (15m, 30m, 45m, 1h o al final de la pista) con un suave desvanecimiento de volumen (*fade-out*).

### 📊 Cápsula Musical
* Consulta tus métricas personales de escucha, minutos acumulados y canciones favoritas.

---

## ⌨️ Atajos de Teclado

SpoPlayer incluye controles globales y rápidos pensados para no interrumpir tu flujo de trabajo:

| Tecla | Acción |
| :---: | :--- |
| **`Espacio`** | Reproducir / Pausar |
| **`Ctrl` + `→`** | Siguiente canción |
| **`Ctrl` + `←`** | Canción anterior |
| **`→` / `←`** | Avanzar / Retroceder 5 segundos |
| **`↑` / `↓`** | Subir / Bajar volumen (5%) |
| **`M`** | Silenciar / Restaurar volumen (Mute) |
| **`Ctrl` + `K`** o **`/`** | Abrir barra de búsqueda rápida |
| **`V`** | Alternar **Modo Zen** (Visualizador reactivo a pantalla completa) |
| **`E`** | Abrir / Cerrar el **Ecualizador de 5 bandas** |
| **`S`** | Abrir la **Cápsula Musical** (Estadísticas) |
| **`T`** | Abrir el **Temporizador de Apagado** |
| **`C`** | Alternar entre **Modo Cinemático** y Estándar en letras |
| **`F`** | Modo Pantalla Completa |
| **`Q`** | Abrir / Cerrar la Cola de Reproducción |
| **`L`** | Abrir / Cerrar el Panel de Letras |
| **`Alt` + `Shift` + `O`** | Mostrar / Ocultar el MiniPlayer flotante desde cualquier app |

*Todos los atajos son 100% personalizables desde **Ajustes > Atajos de teclado**.*

---

## 🚀 Sobre Code IA

> **Software hecho por personas + IA** — *"Tu experiencia al volante, la IA en el acelerador."*

**SpoPlayer** es desarrollado por **Code IA**, un estudio independiente nacido de una idea simple: crear aplicaciones gratuitas, rápidas y sin publicidad, diseñadas por dos personas y potenciadas con inteligencia artificial.

* 👑 **[FrancisQ221](https://github.com/FrancisQ221):** Fundador de Code IA, dirección de producto, arquitectura y diseño de SpoPlayer.
* 🍕 **[soycriss](https://github.com/soycriss1234):** Co-creador de Code IA; por mantener la moral alta, la fe intacta, acompañar en los momentos más tensos de la compilación y ayudar en cosas, aunque mínimas, muy importantes del proyecto.
* 🤖 **Inteligencia Artificial (Co-piloto):** El acelerador técnico detrás del desarrollo, optimización y refinamiento continuo de cada función.

---

<div align="center">
  <sub>© 2026 Code IA · Software libre, hecho para durar.</sub>
</div>
