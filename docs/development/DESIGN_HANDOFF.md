# CociHub — Dossier de entrega a diseño (15.16)

Fecha: 2026-12-13. Baseline documental de entrada: `0750a0ec62a0b172dfd955481cc9ab97a247034c`. El cierre 16/16 depende del checkpoint local y su push verificado. Esta entrega no constituye un lanzamiento ni certificación exhaustiva.

## Base que recibe diseño

- TEST: 141 migraciones instaladas coincidentes, 347/347 JavaScript, TS extendido, lint sin avisos, build PASS (informes del operador). 27/27 SQL, 21/21 rendimiento, 7/7 presupuestos, 21/21 entrega de imágenes (V3 exit 2 por seis limitaciones de evidencia), 8/8 aceptación manual. 911 criterios acumulados (842 + 69); no añadir créditos de regresión.
- 15.13: `VISUAL_INVENTORY.md` es inventario estático, no especificación final. 109 TSX, 27 patrones de páginas, 9 recursos public, favicon, 9 primitivas compartidas; 8 sin uso directo detectado, no eliminación automática. 4209 grupos de clases, 137 dinámicos no expandidos.
- Mantener PNG maestros, WebP optimizados, SVG masks y favicon. No incluir recursos de producción privados en el repositorio.

## Dirección visual propuesta (pendiente de aprobación)

| Área | Propuesta | Criterio de aceptación |
|---|---|---|
| Identidad | Gorro de chef ya elegido; Inter/Lora, terracota #D95D39, salvia #718C66, mostaza #E5A93D, crema #FFF9F2 | Tokens semánticos coherentes, contraste verificado, logo legible |
| Home | Buscador protagonista, más fotografía, categorías visuales, destacadas, comunidad y CTA final | Búsqueda/teclado/estados existentes intactos; sin consultas extra innecesarias |
| Categorías | Personalidad gastronómica; propuesta de óleo para cocina étnica, no IA genérica | Recursos originales/autorizados, texto alternativo, legibilidad |
| Tarjetas y detalle | Probar 16:9, 4:3 y encuadre focal | Sin recortes destructivos, lazy loading en listados y prioridad solo donde corresponda |
| Mi CociHub y administración | Coherencia de formularios, navegación y feedback | Mantener permisos, acciones, reservas, estados, revisión y validaciones |
| Responsive/accesibilidad | Mobile-first, foco opaco, nombres accesibles, contraste y estados de interacción | Probar teclado, zoom, lector de pantalla, varios tamaños y navegadores; no reclamar certificación WCAG sin auditoría |

## Biblioteca fotográfica de referencia (privada)

`~/CociHub-Design/production-reference/`: 10 JPEG, 1.570.293 bytes, seis panorámicas 1600x686. 10 originales verificados; 10 previews y 40 layouts en revisión offline, diez capturas Firefox. No se detectaron EXIF/IPTC/XMP; esto no garantiza ausencia de datos privados. Originales intactos. 16:9 conserva mejor la mayoría; 4:3 útil para sopa azteca; 1:1 detalle/miniatura. Derechos y calidad plena no acreditados. No reutilizar ni importar a TEST sin confirmación de derechos y autorización específica. No nuevas conexiones de producción.

## Contratos no negociables durante integración

- API de imágenes protegidas, autorización antes/después, lector restringido, caché privada/no-store y validación de rutas, formatos y tamaños. No convertir a acceso público ni sustituir por claves privilegiadas. Preservar rutas legacy legibles y nuevas rutas versionadas, reservas, revisión y limpieza diferida.
- Mantener RPC acotadas de búsqueda/Home/categorías/relacionadas, paginación, exclusión de privadas y RLS. No caché compartida de identidad. Referencia HTTP 75 solicitudes en tres rondas, no presupuesto completo del navegador.
- Mantener flujos de editor y administración, moderación, catálogos, alérgenos, comentarios, valoraciones, notificaciones y mensajes seguros. No inferir alérgenos ausentes.
- Trabajar por propuestas aprobadas y cambios pequeños, archivos completos, checkpoint técnico y documental local. GitHub solo lectura por conector. No ramas, merges o despliegue no autorizados.

## Límites que pasan a validación de release

A/B y rendimiento sin originales temporales; transcripciones conservadas. Comparación de hashes históricos de imágenes no reejecutada. Usuario/admin subidas manuales PASS sin atribución SQL/Storage independiente posterior; privada real 404/200/404 validada. Capturas de red filtradas (Home/detalle con caché desactivada, 506/422 ms, JPEG 80,42 kB), no waterfall global. Accesibilidad/contraste/AT/dispositivos no exhaustivos, rendimiento concurrente no certificado. Mantener límites Audit 14 en TEST_REGISTRY y CONTINUITY (cuotas, paginación, perfiles, recuperación, reconciliación >100, gracia natural, programación permanente). Revisar discrepancia bucket público producción vs privado TEST, plan de migración y rollback, credenciales worker antes de activación, aviso pg-delta ICU, logs dinámicos, aserciones env, legal/privacidad, correo/IA y derechos de recursos. La causa del incidente Git sigue sin confirmar. No liberar hasta validación y autorización explícita.

## Secuencia de entrega

1. Diseño propone sistema visual, Home, categorías y tarjetas; Sergio aprueba.
2. Integración incremental en TEST; verificar contratos, regresión y accesibilidad por bloque.
3. Consolidar documentación, revisar puertas de release y planificar despliegue con recuperación.
4. Lanzamiento autorizado. App móvil es evolución posterior, no parte de esta fase.

Referencias: cinco documentos vivos, `VISUAL_INVENTORY.md`, `PROMPT_MAESTRO_CONTINUIDAD.md`. Evidencias privadas bajo `~/.local/state/cocihub/evidence/`, fuera de Git; no exportar credenciales, imágenes ni sesiones. Mantener Terminal 3 detenido hasta verificar worker. La aceptación de esta entrega es documental, no una nueva prueba de la aplicación.
