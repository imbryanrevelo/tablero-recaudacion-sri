# Tablero de la recaudación tributaria del SRI, 2017–2025

Tablero web interactivo sobre la recaudación tributaria del Ecuador. Es la versión web del informe elaborado en Power BI para un trabajo académico de la Universidad de Guayaquil. No es un sitio oficial del SRI.

## Páginas

1. **Resumen y Metas:** recaudación, meta, cumplimiento, variación anual y periodos de gestión.
2. **Estructura e Impuestos:** IVA, Impuesto a la Renta, ICE, ISD, contribuciones temporales; directos e indirectos.
3. **Territorio y Sectores:** provincias, cantones y secciones CIIU (A–U).
4. **Contribuyente y Estacionalidad:** tipo de contribuyente, grandes contribuyentes, meses y trimestres.
5. **Conciliación:** comparación anual con los totales publicados por el SRI.

## Datos

- Fuente: archivos abiertos de recaudación del SRI, 2017–2025 (5.893.618 registros, 145.663.581.242,58 USD).
- `datos.js` contiene solo sumas por año, mes, provincia, cantón, impuesto, sección CIIU y tipo de contribuyente. No incluye registros individuales.
- Las metas y los totales oficiales enlazan a su documento de origen dentro del tablero.

## Salvedades

- La meta de 2017 es una proyección de prensa por verificar; las de 2020 y 2021 fueron reestimadas durante el año.
- La clasificación entre impuestos directos e indirectos y la agrupación de grandes contribuyentes son provisionales.
- El SRI publica cifras redondeadas. Ningún año difiere más de 0,01 % del total de su informe.

## Uso

Es un sitio estático, sin instalación. Se puede abrir `index.html` en el navegador o publicar la carpeta con GitHub Pages u otro servicio de sitios estáticos.
