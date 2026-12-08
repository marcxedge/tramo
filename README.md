# Tramo

Aplicación Shiny (R) que recorta las mediciones de CO₂ y N₂O de un analizador de gases a partir de una lista de horas de inicio.

## Entradas

1. **Registro del analizador** (`.txt`/`.csv`): columnas `Time Stamp` (`MM/DD/AAAA hh:mm:ss.mmm`), `CO2 (ppm)` y `N2O (ppm)`. El resto se descarta.
2. **Horas de inicio** (`.xlsx`, `.xls` o `.csv`): una hora `hh:mm:ss` por fila en la primera columna. Una cabecera en la primera fila se ignora.

## Qué hace

- Para cada hora toma los datos en `[inicio, inicio + duración)` (120 s por defecto), con la fecha del registro.
- Ordena los bloques por la hora real de medición y conserva la fila del Excel en `N.º Excel`.
- Avisa (sin recortar) si dos ventanas se solapan, y si una ventana no tiene entre 120 y 121 datos.
- Exporta un Excel con una sola hoja `Datos`: `N.º Excel`, `Hora inicio`, `Time Stamp`, `CO2 (ppm)`, `N2O (ppm)`.

CO₂ y N₂O se guardan como números reales: Excel los muestra con el separador decimal de la configuración regional (coma en español). `Time Stamp` se guarda como texto, así conserva el punto de los milisegundos.

## Uso

```r
install.packages(c("shiny", "bslib", "ggplot2", "readxl", "openxlsx", "testthat"))
shiny::runApp()
```

Sin interfaz, desde un script:

```r
source("R/gas_windows.R"); source("R/export_xlsx.R")
res <- process_measurements("registro.txt", "horas.xlsx", window_s = 120)
res$overlaps; res$summary
write_result_xlsx(res$result, "resultado.xlsx")
```

## Tests

```r
testthat::test_dir("tests/testthat")
```

## Estructura

- `R/gas_windows.R`: lectura, extracción de ventanas y comprobaciones (funciones puras).
- `R/export_xlsx.R`: escritura del Excel.
- `app.R` y `www/styles.css`: la interfaz.
- `web/`: la misma herramienta en React + Vite; procesa en el navegador y descarga el Excel.

## App web (web/)

Versión en React + TypeScript que procesa los archivos en el navegador (no se envían a ningún servidor) con las mismas reglas que `R/gas_windows.R`. Modo oscuro por defecto, con opción de modo claro.

Publicada en <https://marcxedge.github.io/tramo/>. Cada push a `master` que cambie `web/` la vuelve a publicar con `.github/workflows/pages.yml`, después de pasar los tests.

```sh
cd web
npm install
npm run dev     # desarrollo
npm test        # pruebas del procesamiento
npm run build   # genera dist/
```

Para comprobar que coincide con R sobre archivos reales:

```sh
PARITY_ANALYZER=registro.txt PARITY_TIMES=horas.xlsx PARITY_R_XLSX=resultado_R.xlsx npm test
```
