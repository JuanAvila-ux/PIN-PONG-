# 🏓 Pingpong Manager — Club OS & Red Deportiva

Centro de control integral y red social para clubes de tenis de mesa, disponible como **aplicación de escritorio nativa de Windows**, lanzador portátil y **Progressive Web App (PWA)** instalable.

---

## 🎨 Presentación y Pantalla de Carga (Splash Screen)

1. **Logo y Gráfico de Presentación Oficial**:
   - Logo vectorial en [assets/img/logo.svg](file:///c:/Users/avlaj/OneDrive/UNIVERSIDAD/PIN%20PON/assets/img/logo.svg).
   - Portada de presentación heroica en perspectiva 3D en [assets/img/presentation-cover.svg](file:///c:/Users/avlaj/OneDrive/UNIVERSIDAD/PIN%20PON/assets/img/presentation-cover.svg).
2. **Pantalla de Carga (Splash Screen)**:
   - Al iniciar la app, se presenta un cargador con el emblema del club, la animación de la raqueta y la pelota, y una barra de progreso que sincroniza la base de datos, torneos y la red social antes de desvanecerse suavemente.

---

## 📁 Estructura Profesional y Modular de Archivos

El proyecto ha sido organizado en una arquitectura desacoplada, limpia y escalable:

```
PIN PON/
├── assets/
│   ├── css/
│   │   ├── styles.css           # Estilos base, barra de navegación, panel de control, temas y splash
│   │   └── social.css           # Estilos de perfil Instagram, cuadrícula de fotos, amigos y chat
│   ├── js/
│   │   ├── audio.js             # Motor de efectos de sonido sintetizados (Web Audio API)
│   │   ├── data.js              # Base de datos unificada del club, posts, amigos y chats
│   │   ├── social.js            # Lógica de perfil Instagram, amigos y mensajería en vivo
│   │   └── app.js               # Enrutador, gestión de partidos, torneos, brackets y reportes
│   └── img/
│       ├── logo.svg             # Logotipo corporativo de Pingpong Manager
│       └── presentation-cover.svg # Banner heroico de presentación
├── index.html                   # Punto de entrada HTML limpio y ligero (~8 KB)
├── PingpongManager.exe          # Aplicación ejecutable nativa para Windows (sin consola)
├── Iniciar-App.bat              # Lanzador por lotes en 1 clic
├── Crear-Acceso-Directo.bat     # Genera el acceso directo en el Escritorio
├── manifest.webmanifest         # Manifiesto PWA
├── sw.js                        # Service Worker para ejecución 100% offline
└── app.ico / icon-*.png         # Iconos multirresolución
```

---

## 📸 Perfil Estilo Instagram

Cada jugador cuenta con un perfil visual inspirado en Instagram:
- **Encabezado y Portada**: Banner con identificación del club y categoría.
- **Anillo de Historias (Story Ring)**: Borde con degradado animado estilo Instagram.
- **Contadores de interacción**: Publicaciones, Seguidores, Siguiendo, Puntos en el ranking y Victorias oficiales.
- **Biografía del jugador**: Descripción personal, estilo de juego, hashtags y categoría.
- **Historias destacadas (Highlights)**: Acceso rápido a torneos, entrenamientos, raqueta y medallas.
- **Pestaña de Publicaciones (Feed 3 Columnas)**:
  - Cuadrícula con fotos de torneos y entrenamientos.
  - Al pasar el cursor, muestra los ❤️ Me gusta y 💬 Comentarios.
  - Al hacer clic, abre el visor de publicación completo con hilo de comentarios y botón para dar *Like*.
- **Crear nueva publicación**: Botón para publicar fotos con pie de foto y hashtags.
- **Pestaña Equipo & Raqueta**: Especificaciones técnicas de la madera y cauchos derecho/revés.
- **Pestaña Historial**: Partidos y resultados del jugador.

---

## 👥 Comunidad y Amigos

- Lista de compañeros del club con estado de conexión en tiempo real (**En cancha / Ausente**).
- Acciones directas por amigo: **Chatear**, **Ver Perfil de Instagram** o **Retar a partido amistoso**.
- Búsqueda instantánea de amigos y compañeros de entrenamiento.

---

## 💬 Chat entre Jugadores (Mensajería)

- **Panel de Conversaciones**: Hilos de chat con vista previa del último mensaje, hora y avatares.
- **Ventana de Chat Activo**:
  - Mensajes enviados y recibidos con burbujas de colores de alto contraste.
  - Marcas de tiempo y doble check (✓✓).
  - Efectos de sonido integrados en el envío y recepción de mensajes.
  - **Simulación de respuestas realistas**: los amigos responden automáticamente tras 1 segundo para probar la interacción.

---

## 🚀 Cómo ejecutar la aplicación

1. **Ejecutable nativo (Recomendado)**:  
   Doble clic en **[PingpongManager.exe](file:///c:/Users/avlaj/OneDrive/UNIVERSIDAD/PIN%20PON/PingpongManager.exe)**.
2. **Acceso directo en el Escritorio**:  
   Doble clic en el acceso directo **Pingpong Manager** en tu Escritorio de Windows.
3. **Lanzador por lotes**:  
   Doble clic en **[Iniciar-App.bat](file:///c:/Users/avlaj/OneDrive/UNIVERSIDAD/PIN%20PON/Iniciar-App.bat)**.
4. **Instalación como Web App (PWA)**:  
   Abre **[index.html](file:///c:/Users/avlaj/OneDrive/UNIVERSIDAD/PIN%20PON/index.html)** y haz clic en **Instalar App** en la barra superior.

## API y configuración segura

- La API está desactivada por defecto en la interfaz. Para conectarla, configura `api-base` en `index.html` con una URL HTTPS; el cliente rechaza HTTP fuera de `localhost`.
- En desarrollo, el servidor escucha solo en `127.0.0.1` y permite HTTP local. En producción, configura `NODE_ENV=production`, un `CORS_ORIGIN` con orígenes HTTPS, `TLS_CERT_FILE` y `TLS_KEY_FILE`; el proceso no inicia en HTTP ni sin certificado.
- `JWT_SECRET` es obligatorio, debe tener al menos 32 caracteres y ser aleatorio y exclusivo. La carga de datos de demostración no funciona en producción; en desarrollo, `SEED_PASSWORD` debe configurarse manualmente con al menos 16 caracteres.
- El selector de usuarios de demostración solo sirve para el modo local. Con la API activa se deshabilita; la autenticación real debe usar credenciales individuales.
- Los jugadores solo pueden consultar y cambiar conversaciones en las que participan. Las imágenes de publicaciones se limitan a SVG de plantilla con etiquetas y atributos permitidos.
