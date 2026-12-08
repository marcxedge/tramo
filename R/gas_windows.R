# Core domain logic: extract fixed-length measurement windows of CO2 and N2O
# from a gas analyzer log, given a list of start times written by hand.
# Pure functions only (no Shiny), so they can be tested and reused from scripts.

ANALYZER_COLUMNS <- c("Time Stamp", "CO2 (ppm)", "N2O (ppm)")
ANALYZER_TIME_FORMAT <- "%m/%d/%Y %H:%M:%OS"

#' Read the analyzer CSV log and keep only time, CO2 and N2O.
#'
#' @param path Path to the analyzer .txt/.csv file.
#' @return data.frame with columns time (POSIXct, UTC), time_stamp (original
#'   text), co2 and n2o (numeric, ppm), sorted by time.
read_analyzer <- function(path) {
  header <- names(utils::read.csv(path, nrows = 1, check.names = FALSE))
  missing <- setdiff(ANALYZER_COLUMNS, header)
  if (length(missing) > 0) {
    stop(sprintf(
      "El archivo del analizador no tiene las columnas: %s.",
      paste(missing, collapse = ", ")
    ), call. = FALSE)
  }

  classes <- stats::setNames(rep("NULL", length(header)), header)
  classes[ANALYZER_COLUMNS] <- c("character", "numeric", "numeric")
  raw <- utils::read.csv(path, check.names = FALSE, colClasses = classes,
                         strip.white = TRUE)

  time <- as.POSIXct(raw[["Time Stamp"]], format = ANALYZER_TIME_FORMAT, tz = "UTC")
  bad <- which(is.na(time))
  if (length(bad) > 0) {
    stop(sprintf(
      "No se pudo leer el Time Stamp en %d fila(s) (primera: fila %d, valor \"%s\"). Formato esperado: MM/DD/AAAA hh:mm:ss.mmm.",
      length(bad), bad[1] + 1, raw[["Time Stamp"]][bad[1]]
    ), call. = FALSE)
  }

  data <- data.frame(
    time = time,
    time_stamp = raw[["Time Stamp"]],
    co2 = raw[["CO2 (ppm)"]],
    n2o = raw[["N2O (ppm)"]],
    stringsAsFactors = FALSE
  )
  data[order(data$time), , drop = FALSE]
}

#' Convert one cell value (Excel time, POSIXct or "hh:mm[:ss]" text) to
#' seconds since midnight. Returns NA when the value is not a time.
to_seconds_of_day <- function(x) {
  if (is.null(x) || length(x) == 0 || all(is.na(x))) return(NA_real_)
  if (inherits(x, "POSIXt")) {
    lt <- as.POSIXlt(x, tz = "UTC")
    return(round(lt$hour * 3600 + lt$min * 60 + lt$sec))
  }
  if (is.numeric(x)) {
    # Excel stores times as a fraction of a day.
    return(round((x %% 1) * 86400))
  }
  text <- trimws(as.character(x))
  parts <- regmatches(text, regexec("^(\\d{1,2}):(\\d{2})(?::(\\d{2}))?$", text))[[1]]
  if (length(parts) == 0) return(NA_real_)
  nums <- as.numeric(parts[-1])
  nums[is.na(nums)] <- 0
  if (nums[1] > 23 || nums[2] > 59 || nums[3] > 59) return(NA_real_)
  nums[1] * 3600 + nums[2] * 60 + nums[3]
}

#' Read the list of start times (first column of the first sheet).
#'
#' A non-time first cell is treated as a header. Blank rows are ignored but
#' keep their position, so excel_row matches the spreadsheet row number.
#'
#' @param path Path to .xlsx/.xls (or .csv/.txt with one time per line).
#' @return data.frame with excel_row (integer) and seconds (since midnight),
#'   in the original list order.
read_start_times <- function(path, ext = tools::file_ext(path)) {
  ext <- tolower(ext)
  values <- if (ext %in% c("xlsx", "xls")) {
    sheet <- readxl::read_excel(path, sheet = 1, col_names = FALSE,
                                col_types = "list", .name_repair = "minimal")
    if (ncol(sheet) == 0) list() else sheet[[1]]
  } else {
    as.list(sub("[,;].*$", "", readLines(path, warn = FALSE)))
  }

  seconds <- vapply(values, to_seconds_of_day, numeric(1))
  rows <- seq_along(values)
  is_blank <- vapply(values, function(v) is.null(v) || all(is.na(v)) || identical(trimws(as.character(v)), ""), logical(1))

  invalid <- which(is.na(seconds) & !is_blank)
  if (length(invalid) > 0 && invalid[1] == 1) invalid <- invalid[-1] # header row
  if (length(invalid) > 0) {
    stop(sprintf(
      "Hay celdas que no son horas en las filas: %s. Usa el formato hh:mm:ss.",
      paste(invalid, collapse = ", ")
    ), call. = FALSE)
  }

  keep <- !is.na(seconds)
  if (!any(keep)) stop("No se encontró ninguna hora en la primera columna.", call. = FALSE)
  data.frame(excel_row = rows[keep], seconds = seconds[keep])
}

#' Cut one window per start time and return all blocks in chronological order.
#'
#' Each window is [start, start + window_s). The date is taken from the first
#' analyzer record. Blocks are ordered by their real start time; the original
#' spreadsheet row is kept in excel_row.
extract_windows <- function(data, starts, window_s = 120) {
  base_day <- as.POSIXct(format(data$time[1], "%Y-%m-%d"), tz = "UTC")
  starts$start_time <- base_day + starts$seconds
  starts <- starts[order(starts$start_time, starts$excel_row), , drop = FALSE]

  blocks <- lapply(seq_len(nrow(starts)), function(i) {
    st <- starts$start_time[i]
    sel <- data$time >= st & data$time < st + window_s
    if (!any(sel)) return(NULL)
    data.frame(
      excel_row = starts$excel_row[i],
      start_time = st,
      data[sel, c("time", "time_stamp", "co2", "n2o"), drop = FALSE],
      row.names = NULL
    )
  })
  out <- do.call(rbind, blocks)
  if (is.null(out)) {
    out <- data.frame(excel_row = integer(), start_time = as.POSIXct(character(), tz = "UTC"),
                      time = as.POSIXct(character(), tz = "UTC"), time_stamp = character(),
                      co2 = numeric(), n2o = numeric())
  }
  attr(out, "starts") <- starts
  attr(out, "window_s") <- window_s
  out
}

#' Find consecutive windows (in chronological order) that overlap.
#' @return data.frame with the two spreadsheet rows, their start times and the
#'   overlap in seconds. Zero rows when nothing overlaps.
find_overlaps <- function(starts, window_s = 120) {
  s <- starts[order(starts$seconds, starts$excel_row), , drop = FALSE]
  if (nrow(s) < 2) return(data.frame(row_a = integer(), row_b = integer(),
                                     start_a = numeric(), start_b = numeric(),
                                     overlap_s = numeric()))
  a <- s[-nrow(s), ]
  b <- s[-1, ]
  hit <- b$seconds < a$seconds + window_s
  data.frame(
    row_a = a$excel_row[hit], row_b = b$excel_row[hit],
    start_a = a$seconds[hit], start_b = b$seconds[hit],
    overlap_s = (a$seconds + window_s - b$seconds)[hit]
  )
}

#' Count records per window and flag those outside [window_s, window_s + 1]
#' (about one record per second).
summarise_windows <- function(result, window_s = attr(result, "window_s")) {
  starts <- attr(result, "starts")
  per <- lapply(seq_len(nrow(starts)), function(i) {
    sel <- result$excel_row == starts$excel_row[i] & result$start_time == starts$start_time[i]
    data.frame(
      excel_row = starts$excel_row[i],
      start_time = starts$start_time[i],
      n = sum(sel),
      co2_mean = if (any(sel)) mean(result$co2[sel]) else NA_real_,
      n2o_mean = if (any(sel)) mean(result$n2o[sel]) else NA_real_
    )
  })
  summary <- do.call(rbind, per)
  summary$count_ok <- summary$n >= window_s & summary$n <= window_s + 1
  # A sample was measured out of list order when a later-listed row was
  # already measured before it.
  summary$out_of_order <- summary$excel_row < cummax(summary$excel_row)
  summary
}

#' Format seconds since midnight as hh:mm:ss.
format_hms <- function(seconds) {
  seconds <- round(seconds)
  sprintf("%02d:%02d:%02d", seconds %/% 3600, (seconds %% 3600) %/% 60, seconds %% 60)
}

#' Run the whole pipeline. Returns the data, summary and findings.
process_measurements <- function(analyzer_path, times_path, window_s = 120,
                                 times_ext = tools::file_ext(times_path)) {
  data <- read_analyzer(analyzer_path)
  starts <- read_start_times(times_path, ext = times_ext)
  result <- extract_windows(data, starts, window_s)
  list(
    raw = data,
    result = result,
    summary = summarise_windows(result, window_s),
    overlaps = find_overlaps(starts, window_s),
    window_s = window_s
  )
}
