# Operación y recuperación

## Arquitectura

WordPress sirve una portada Open Graph y Twitter Card en /panel-mato-school/ y dirige al visitante al despliegue público de Apps Script. El navegador llama a panelMato. El servidor consulta Analytics Data API y dos hojas mediante Google Sheets API. Devuelve agregados. La copia de GitHub requiere configuración y no sustituye automáticamente el despliegue activo.

## Configuración desde cero

1. Crea un proyecto V8 en Apps Script con zona America/New_York. Copia apps-script/Panel.gs en un archivo .gs. El HTML, los estilos y el código del navegador están integrados en MS_HTML_. Evita una segunda función doGet.
2. Activa los servicios avanzados AnalyticsData v1beta y Sheets v4. En proyectos de Google Cloud gestionados manualmente, habilita también ambas API. Usa una cuenta con lectura de las dos hojas y la propiedad GA4. Limita los permisos a analytics.readonly y spreadsheets.readonly.
3. En Configuración del proyecto, añade las propiedades de script CRM_ID y JETPACK_ID con los identificadores de los libros, y GA4_ID con el número de propiedad sin prefijo. Nunca incluyas tokens, datos personales ni exportaciones de contactos en Git.
4. Verifica la estructura indicada abajo. Autoriza la lectura y prueba el despliegue restringido. Revisa los agregados y las etiquetas UTM antes de permitir acceso público. Nunca pongas correos, teléfonos o nombres en UTM. Incluso los recuentos pequeños pueden revelar información.
5. Para actualizar en producción edita la implementación existente como propietario con una versión nueva y conserva su URL. Si cambia la dirección pública, actualiza $url en swfl-panel-school/panel.php. El usuario público no necesita acceso a las hojas.
6. Para instalar la portada comprime la carpeta swfl-panel-school completa, incluidos panel.php y panel.jpg. Instala y activa el ZIP en WordPress. Reserva la ruta indicada y evita una página adicional con el mismo slug. El enlace de respaldo permite continuar sin JavaScript.

## Contrato de datos

- Solicitudes!A2:O usa A para ID, B para fecha local con inicio AAAA-MM-DD, F para horario, H para idioma, J para etiquetas utm_ y conv_, L para etapa, M para próximo contacto y O para clasificación Real. La primera fila válida por ID cuenta una vez.
- Jetpack!A1:H usa destino, idioma, clics, fuente, medio, campaña, contenido y fecha de envío. C1 debe decir Clics Jetpack y G1 utm_content. Para Formulario · Mato School con medio email se toma el máximo de clics por fuente, campaña, contenido y fecha.
- GA4 requiere original_content como dimensión personalizada de evento. Las dimensiones adicionales original_source y conversion_source, conversion_medium, conversion_campaign, conversion_content y conversion_term mejoran la atribución. Los eventos llevan prefijo mato_school_ y sufijos form_view, form_start, form_submit, article_submit, direct_submit y los clics banner_click, article_click, form_click, direct_click o link_click.
- El periodo comienza como mínimo el 26 de diciembre de 2026. Hay caché de 45 segundos por rango. El panel visible intenta consultar cada minuto y al volver a la pestaña. Puede aplazar una consulta si se editan fechas o hay otra en curso. La actualización de GA4 y de las hojas tiene su propio ritmo.

## Verificación y solución de problemas

Ejecuta **node tests/check.cjs** desde la raíz. Comprueba sintaxis, configuración, fechas y portada sin acceder a producción. Si tienes PHP, ejecuta **php -l swfl-panel-school/panel.php**.

Antes de liberar una versión, abre el enlace en incógnito y en vertical. Verifica los cinco indicadores, fechas, barras y detalle al tocar. Observa dos horas de actualización sin recargar. Contrasta los IDs reales distintos con Solicitudes y las sesiones con el evento de vista en GA4 para el mismo periodo y filtros. No envíes formularios para esta comprobación.

Si falla la consulta, revisa Ejecuciones en Apps Script, permisos, cuotas, encabezados y dimensiones. Si faltan fuentes, contrasta las UTM del enlace y las de conversión antes de reasignar registros. Si falla la portada, verifica HTTP 200 en la ruta y en la imagen JPEG de 1200 × 630. Las aplicaciones pueden guardar la imagen en caché.

Para revertir, selecciona la versión anterior en Administrar implementaciones y conserva la URL. Restaura el ZIP anterior si cambió WordPress. Desactivar el complemento retira el enlace corto pero deja activo el despliegue de Google. Para retirar el acceso público también hay que restringir o archivar ese despliegue.
