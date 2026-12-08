# Tramo: cut CO2 and N2O measurement windows out of a gas analyzer log.
# Run with: shiny::runApp()

library(shiny)
library(bslib)
library(ggplot2)

source("R/gas_windows.R")
source("R/export_xlsx.R")

options(shiny.maxRequestSize = 200 * 1024^2)

# Institute palette (orange, leaf green, stone grey), same tokens as web/src/styles/tokens.css.
PALETTES <- list(
  dark = list(sheet = "#202320", ink = "#EEEFEC", soft = "#A9ACA6", rule = "#363A35",
              co2 = "#FF8A1A", n2o = "#74D414", alert = "#FF6B5E",
              band = "#343A32", band_alert = "#52271F"),
  light = list(sheet = "#FFFFFF", ink = "#1F211F", soft = "#5E615C", rule = "#D6D8D3",
               co2 = "#D46800", n2o = "#4A9400", alert = "#C62F22",
               band = "#E9EBE7", band_alert = "#F7D2CC")
)

palette_for <- function(mode) if (identical(mode, "light")) PALETTES$light else PALETTES$dark

# Facet labels use plotmath so subscripts render with any graphics device font.
GAS_LABELS <- c(co2 = "CO[2]~(ppm)", n2o = "N[2]*O~(ppm)")
gas_colours <- function(pal) stats::setNames(c(pal$co2, pal$n2o), GAS_LABELS)

# Long format (one row per gas and instant) for faceted CO2/N2O plots.
gas_long <- function(x, co2, n2o) {
  data.frame(
    x = c(x, x),
    value = c(co2, n2o),
    gas = factor(rep(GAS_LABELS, each = length(x)), levels = GAS_LABELS)
  )
}

theme_tramo <- function(pal) {
  theme_minimal(base_family = "", base_size = 12) +
    theme(
      plot.background = element_rect(fill = pal$sheet, colour = NA),
      panel.grid.minor = element_blank(),
      panel.grid.major.x = element_blank(),
      panel.grid.major.y = element_line(colour = pal$rule, linewidth = 0.3),
      strip.text = element_text(hjust = 0, face = "bold", colour = pal$ink, size = 12),
      axis.text = element_text(colour = pal$soft),
      axis.title = element_blank(),
      legend.position = "none"
    )
}

DEFAULT_WINDOW_S <- 120

# Always-visible bar: start a new processing run and pick the colour mode.
# Stroke icons for the colour-mode switch; they inherit the button colour.
mode_icon <- function(...) {
  htmltools::HTML(paste0(
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" ',
    'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
    ..., "</svg>"))
}
MODE_ICONS <- list(
  dark = mode_icon('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>'),
  light = mode_icon('<circle cx="12" cy="12" r="4.5"/>',
                    '<path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2',
                    'M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>')
)

app_bar <- function() {
  tags$nav(class = "app-bar", `aria-label` = "Opciones",
    div(class = "app-bar-inner",
      tags$img(class = "app-bar-mark", src = "favicon.svg", alt = "Tramo", width = 28, height = 28),
      div(class = "app-bar-actions",
        actionButton("reset", "Nuevo procesamiento", class = "btn-reset", disabled = NA),
        div(class = "mode-switch", role = "radiogroup", `aria-label` = "Modo de color",
            actionButton("mode_dark", MODE_ICONS$dark, class = "mode-option", role = "radio",
                         `aria-label` = "Modo oscuro", title = "Modo oscuro"),
            actionButton("mode_light", MODE_ICONS$light, class = "mode-option", role = "radio",
                         `aria-label` = "Modo claro", title = "Modo claro")),
        # Holds input$dark_mode for the plots; the visible control is the switch above.
        div(class = "dark-mode-state", input_dark_mode(id = "dark_mode", mode = "dark"))
      )
    )
  )
}

# A file input with a button that removes only that file; the button is hidden
# until a file is loaded (see the "tramo-clear-visible" message).
file_row <- function(input, clear_id, what) {
  div(class = "file-row", input,
      actionButton(clear_id, htmltools::HTML(paste0(
        '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" ',
        'stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>')),
        class = "btn-clear-file", hidden = NA,
        `aria-label` = paste("Quitar", what), title = paste("Quitar", what)))
}

step <- function(number, title, ...) {
  div(class = "step",
      div(class = "step-number", number),
      div(class = "step-body", h3(title), ...))
}

ui <- page(
  title = "Tramo · ventanas de medición",
  theme = bs_theme(
    version = 5, bg = "#F4F4F2", fg = "#1F211F", primary = "#FF8200",
    base_font = font_google("IBM Plex Sans", local = FALSE),
    heading_font = font_google("Comfortaa", wght = c(500, 700), local = FALSE)
  ),
  tags$head(tags$link(rel = "stylesheet", href = "styles.css"),
            tags$link(rel = "icon", type = "image/svg+xml", href = "favicon.svg"),
            tags$script(src = "app.js")),
  app_bar(),
  div(class = "shell",
    tags$header(class = "masthead",
      div(class = "brand",
        h1("Tramo"),
        p("Recorta las mediciones de CO₂ y N₂O del analizador a partir de tus horas de inicio.")
      ),
      div(class = "actions", uiOutput("download_ui"))
    ),
    div(class = "layout",
      tags$aside(class = "rail",
        step("1", "Registro del analizador",
             p(class = "hint", "El .txt que exporta el equipo, con Time Stamp, CO2 (ppm) y N2O (ppm)."),
             file_row(fileInput("analyzer", NULL, accept = c(".txt", ".csv"),
                                buttonLabel = "Elegir", placeholder = "Sin archivo"),
                      "clear_analyzer", "registro del analizador")),
        step("2", "Horas de inicio",
             p(class = "hint", "Un Excel con una hora por fila en la primera columna (hh:mm:ss)."),
             file_row(fileInput("times", NULL, accept = c(".xlsx", ".xls", ".csv", ".txt"),
                                buttonLabel = "Elegir", placeholder = "Sin archivo"),
                      "clear_times", "horas de inicio")),
        step("3", "Duración de cada medición",
             div(class = "duration",
                 numericInput("window_s", NULL, value = DEFAULT_WINDOW_S, min = 10, max = 3600, step = 10),
                 span("segundos")),
             p(class = "hint", "Se toma desde la hora de inicio hasta justo antes de este segundo.")),
        uiOutput("file_facts")
      ),
      tags$main(class = "stage",
        uiOutput("empty_state"),
        uiOutput("results")
      )
    ),
    tags$footer(class = "colophon",
      "Prototipo para un proyecto predoctoral en la Estación Experimental del Zaidín (Granada).")
  )
)

server <- function(input, output, session) {
  # Uploads live here (not read from the file inputs directly) so that
  # "Nuevo procesamiento" can discard them.
  uploads <- reactiveValues(analyzer = NULL, times = NULL)
  observeEvent(input$analyzer, uploads$analyzer <- input$analyzer)
  observeEvent(input$times, uploads$times <- input$times)

  # Remove one file and keep the other one and the duration.
  clear_upload <- function(id) {
    uploads[[id]] <- NULL
    session$sendCustomMessage("tramo-clear-files", list(ids = list(id), scroll = FALSE))
  }
  observeEvent(input$clear_analyzer, clear_upload("analyzer"))
  observeEvent(input$clear_times, clear_upload("times"))
  observe(session$sendCustomMessage("tramo-clear-visible", list(
    clear_analyzer = !is.null(uploads$analyzer), clear_times = !is.null(uploads$times))))

  has_input <- reactive({
    !is.null(uploads$analyzer) || !is.null(uploads$times) ||
      !identical(as.numeric(input$window_s), DEFAULT_WINDOW_S)
  })
  observe(session$sendCustomMessage("tramo-reset-enabled", has_input()))

  observeEvent(input$reset, {
    uploads$analyzer <- NULL
    uploads$times <- NULL
    updateNumericInput(session, "window_s", value = DEFAULT_WINDOW_S)
    session$sendCustomMessage("tramo-clear-files", list(ids = list("analyzer", "times"), scroll = TRUE))
  })

  observeEvent(input$mode_dark, toggle_dark_mode("dark"))
  observeEvent(input$mode_light, toggle_dark_mode("light"))

  processed <- reactive({
    req(uploads$analyzer, uploads$times, input$window_s)
    validate(need(input$window_s >= 1, "La duración debe ser al menos 1 segundo."))
    tryCatch(
      process_measurements(uploads$analyzer$datapath, uploads$times$datapath,
                           window_s = input$window_s,
                           times_ext = tools::file_ext(uploads$times$name)),
      error = function(e) validate(conditionMessage(e))
    )
  })

  output$empty_state <- renderUI({
    if (!is.null(uploads$analyzer) && !is.null(uploads$times)) return(NULL)
    div(class = "empty",
        h2("Carga los dos archivos para ver la sesión completa"),
        p("Verás el registro del analizador con cada ventana de medición marcada sobre él,",
          "los avisos de solapes o huecos y el Excel listo para descargar."))
  })

  output$file_facts <- renderUI({
    res <- processed()
    raw <- res$raw
    div(class = "facts",
        p(strong(format(nrow(raw), big.mark = ".", decimal.mark = ",")), " registros del analizador"),
        p("del ", strong(format(min(raw$time), "%d/%m/%Y %H:%M:%S")),
          " al ", strong(format(max(raw$time), "%H:%M:%S"))),
        p(strong(nrow(res$summary)), " horas de inicio leídas"))
  })

  output$download_ui <- renderUI({
    req(processed())
    downloadButton("download", "Descargar Excel", class = "btn-download")
  })

  output$download <- downloadHandler(
    filename = function() {
      base <- tools::file_path_sans_ext(uploads$analyzer$name)
      paste0(base, "_ventanas.xlsx")
    },
    content = function(file) write_result_xlsx(processed()$result, file)
  )

  output$results <- renderUI({
    res <- processed()
    s <- res$summary
    n_short <- sum(!s$count_ok)
    tagList(
      tags$section(class = "trace",
        div(class = "section-head",
            h2("La sesión completa"),
            p(sprintf("%d ventanas de %d s sobre el registro. Las rojas tienen un aviso.",
                      nrow(s), res$window_s))),
        plotOutput("trace_plot", height = "420px")
      ),
      div(class = "split",
        tags$section(class = "review",
          h2("Revisión"),
          findings_ui(res)
        ),
        tags$section(class = "detail",
          h2("Una medición de cerca"),
          selectInput("sample", NULL, width = "100%",
                      choices = stats::setNames(
                        s$excel_row,
                        sprintf("N.º %d · %s · %d datos", s$excel_row,
                                format_hms(as.numeric(s$start_time) %% 86400), s$n))),
          plotOutput("detail_plot", height = "260px")
        )
      ),
      tags$section(class = "samples",
        div(class = "section-head",
            h2("Muestras en orden de medición"),
            p(if (n_short == 0) "Todas tienen entre 120 y 121 datos."
              else sprintf("%d muestra(s) fuera del rango de datos esperado.", n_short))),
        tableOutput("samples_table")
      )
    )
  })

  plot_palette <- reactive(palette_for(input$dark_mode))

  output$trace_plot <- renderPlot({
    res <- processed()
    pal <- plot_palette()
    s <- window_status(res)
    long <- gas_long(res$raw$time, res$raw$co2, res$raw$n2o)
    bands <- data.frame(xmin = s$start_time, xmax = s$start_time + res$window_s,
                        flagged = s$flagged, label = s$excel_row)
    ggplot(long, aes(x, value)) +
      geom_rect(data = bands, inherit.aes = FALSE,
                aes(xmin = xmin, xmax = xmax, ymin = -Inf, ymax = Inf, fill = flagged),
                alpha = 0.85) +
      geom_line(aes(colour = gas), linewidth = 0.35) +
      # Plain window numbers are thinned out; flagged ones are always drawn.
      geom_text(data = plain_labels(bands), inherit.aes = FALSE, check_overlap = TRUE,
                aes(x = xmin, y = Inf, label = label), colour = pal$soft,
                vjust = 1.4, hjust = 0, size = 2.8) +
      geom_text(data = flagged_labels(bands, res$overlaps), inherit.aes = FALSE, fontface = "bold",
                aes(x = xmin, y = Inf, label = label), colour = pal$alert,
                vjust = 1.4, hjust = 0, size = 2.8) +
      facet_wrap(~gas, ncol = 1, scales = "free_y", labeller = label_parsed) +
      scale_fill_manual(values = c(`FALSE` = pal$band, `TRUE` = pal$band_alert)) +
      scale_colour_manual(values = gas_colours(pal)) +
      scale_x_datetime(date_labels = "%H:%M", expand = expansion(mult = 0.01)) +
      theme_tramo(pal)
  }, res = 110)

  output$detail_plot <- renderPlot({
    res <- processed()
    pal <- plot_palette()
    req(input$sample)
    block <- res$result[res$result$excel_row == as.integer(input$sample), ]
    validate(need(nrow(block) > 0, "Esta medición no tiene datos en el registro."))
    secs <- as.numeric(block$time - block$start_time[1], units = "secs")
    long <- gas_long(secs, block$co2, block$n2o)
    ggplot(long, aes(x, value, colour = gas)) +
      geom_line(linewidth = 0.5) +
      geom_point(size = 0.6) +
      facet_wrap(~gas, ncol = 1, scales = "free_y", labeller = label_parsed) +
      scale_colour_manual(values = gas_colours(pal)) +
      scale_x_continuous(limits = c(0, res$window_s), labels = function(x) paste0(x, " s")) +
      theme_tramo(pal)
  }, res = 110)

  output$samples_table <- renderTable({
    res <- processed()
    s <- window_status(res)
    data.frame(
      `N.º Excel` = s$excel_row,
      `Hora inicio` = format_hms(as.numeric(s$start_time) %% 86400),
      Datos = s$n,
      `CO₂ medio (ppm)` = formatC(s$co2_mean, format = "f", digits = 2, decimal.mark = ","),
      `N₂O medio (ppm)` = formatC(s$n2o_mean, format = "f", digits = 5, decimal.mark = ","),
      Aviso = s$note,
      check.names = FALSE
    )
  }, striped = FALSE, spacing = "s", align = "rlrrrl", sanitize.text.function = identity)
}

# Per-window status used by both the chart and the table.
window_status <- function(res) {
  s <- res$summary
  in_overlap <- s$excel_row %in% c(res$overlaps$row_a, res$overlaps$row_b)
  s$flagged <- in_overlap | !s$count_ok
  s$note <- ifelse(!s$count_ok, sprintf("%d datos (se esperaban %d–%d)", s$n, res$window_s, res$window_s + 1),
            ifelse(in_overlap, "Se solapa con otra ventana",
            ifelse(s$out_of_order, "Medida después que filas posteriores", "")))
  s
}

# Unflagged window labels, minus those within 6 min of a flagged one so the
# warning numbers always stay readable.
plain_labels <- function(bands, clearance_s = 360) {
  flagged_x <- as.numeric(bands$xmin[bands$flagged])
  plain <- bands[!bands$flagged, ]
  near <- vapply(as.numeric(plain$xmin),
                 function(x) any(abs(x - flagged_x) < clearance_s), logical(1))
  plain[!near, ]
}

# Flagged window labels; an overlapping pair shares one label ("62–63") so the
# two numbers never print on top of each other.
flagged_labels <- function(bands, overlaps) {
  out <- bands[bands$flagged, ]
  out$label <- as.character(out$label)
  for (i in seq_len(nrow(overlaps))) {
    a <- out$label == overlaps$row_a[i]
    out$label[a] <- paste0(out$label[a], "–", overlaps$row_b[i])
    out <- out[out$label != as.character(overlaps$row_b[i]), ]
  }
  out
}

findings_ui <- function(res) {
  s <- res$summary
  items <- list()
  for (i in seq_len(nrow(res$overlaps))) {
    o <- res$overlaps[i, ]
    items[[length(items) + 1]] <- div(class = "finding alert",
      h4(sprintf("Las muestras %d y %d se solapan %d s", o$row_a, o$row_b, o$overlap_s)),
      p(sprintf("La %d empieza a las %s y la %d a las %s, antes de que termine la primera. No se ha recortado nada: los datos compartidos aparecen en los dos bloques.",
                o$row_a, format_hms(o$start_a), o$row_b, format_hms(o$start_b))))
  }
  short <- s[!s$count_ok, ]
  for (i in seq_len(nrow(short))) {
    items[[length(items) + 1]] <- div(class = "finding alert",
      h4(sprintf("La muestra %d tiene %d datos", short$excel_row[i], short$n[i])),
      p(sprintf("Se esperaban entre %d y %d. Revisa si el analizador dejó de registrar a partir de las %s.",
                res$window_s, res$window_s + 1, format_hms(as.numeric(short$start_time[i]) %% 86400))))
  }
  late <- s$excel_row[s$out_of_order]
  if (length(late) > 0) {
    items[[length(items) + 1]] <- div(class = "finding note",
      h4(sprintf("%d muestra(s) se midieron fuera del orden de la lista", length(late))),
      p(sprintf("Fila(s) %s del Excel. En el resultado aparecen en el momento en que se midieron, con su N.º Excel para identificarlas.",
                paste(late, collapse = ", "))))
  }
  if (length(items) == 0) {
    items <- list(div(class = "finding ok",
      h4("Sin solapes ni huecos"),
      p("Todas las ventanas están separadas y tienen los datos esperados.")))
  }
  tagList(items)
}

shinyApp(ui, server)
