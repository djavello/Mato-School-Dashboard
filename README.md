# Mato School · Dashboard de captación y admisiones

[Consultar el dashboard público](https://swflrealestatedata.com/panel-mato-school/) · [Instalación y mantenimiento](OPERACION.md) · [Historial](CHANGELOG.md)

![Portada del dashboard](swfl-panel-school/panel.jpg)

El panel permite identificar qué enlaces atraen visitas al formulario, qué canales generan solicitudes y cuántos interesados se matriculan. El enlace abre una sola vista adaptable a teléfonos y computadoras. La portada compartida es estática. Los indicadores y gráficos se calculan al consultar el panel.

## Cómo leer los resultados

Elige fechas y pulsa **Aplicar**. Usa **Hasta hoy** para volver al periodo completo. La hora de actualización corresponde a Florida. Los controles de dispositivo afectan al recorrido del formulario.

| Indicador | Qué mide | Fuente |
|---|---|---|
| Accesos únicos | Sesiones con al menos una vista del formulario. Una persona puede volver en otra sesión. | GA4 |
| Visualizaciones totales | Todas las vistas del formulario incluidas las repeticiones que pasan los filtros. | GA4 |
| Usuarios únicos | Usuarios diferenciados por Analytics que vieron el formulario. | GA4 |
| Solicitudes | Identificadores distintos marcados Real y registrados en el periodo. | CRM |
| Matrículas | Solicitudes de ese periodo cuya etapa actual comienza por Matriculad. | CRM |

### Qué decisiones permite tomar

- **Distribución del presupuesto.** Compara volumen y conversión por enlace. Por ejemplo, 2 solicitudes atribuidas a 20 accesos equivalen al 10 %. Es un ejemplo de cálculo. Revisa el volumen antes de comparar porcentajes.
- **Seguimiento.** Comprueba los nuevos contactos y los que carecen de próxima fecha. Consulta el CRM privado para gestionar cada caso.
- **Oferta de cursos.** Consulta preferencias de horario e idioma. La distribución por dispositivo ayuda a priorizar mejoras del formulario.

## Criterios de medición

Las barras agrupan los accesos según fuente, medio, campaña, contenido y término. El panel lee los parámetros del enlace y utiliza dimensiones disponibles de Analytics si faltan etiquetas. Para atribuir una solicitud al enlace utiliza las etiquetas de conversión del CRM cuando existe conv_source. Si falta una coincidencia exacta, acepta una coincidencia parcial compatible y única con igual fuente y contenido. Una solicitud sin asignación sigue contando en el total del CRM. El gráfico de procedencia inicial usa la primera fuente guardada. Ambos gráficos describen perspectivas distintas de las mismas solicitudes.

Los usuarios de visita, inicio y envío se calculan por evento de manera independiente. Las etapas no demuestran una secuencia individual. Un envío de Analytics y una solicitud del CRM pueden diferir por bloqueo, retraso o identificación. No se suman entre sí.

Los clics brutos combinan eventos web y clics acumulados de enlaces directos de boletines enviados en el periodo. Jetpack puede incluir verificaciones automáticas y no ofrece aquí la fecha de cada clic. La cifra de sesiones es la referencia para comparar accesos.

Se excluyen etiquetas de prueba reconocidas. El ajuste histórico de GA4 excluye formulario_mato_school_es y formulario_mato_school_en del 27 de diciembre de 2026 por posible automatización. Puede excluir lectores legítimos. No modifica el histórico de origen ni certifica que cada visita sea humana.
