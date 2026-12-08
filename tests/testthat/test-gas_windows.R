source(file.path("..", "..", "R", "gas_windows.R"))
source(file.path("..", "..", "R", "export_xlsx.R"))

# Analyzer log fixture: one record per second from 10:00:00.250, with extra
# columns that must be discarded, and an optional gap.
write_analyzer_fixture <- function(seconds = 0:599, gap = integer()) {
  seconds <- setdiff(seconds, gap)
  t <- as.POSIXct("2026-06-19 10:00:00", tz = "UTC") + seconds
  stamp <- paste0(format(t, "%m/%d/%Y %H:%M:%S"), ".250")
  lines <- c(
    "Time Stamp,Inlet Number,P (mbars),CO2 (ppm),H2O (ppm),N2O (ppm),Latitude",
    sprintf("%s,0,140.0,%.3f,17000,%.6f,No Data", stamp, 400 + seconds / 10, 0.33 + seconds / 1e5)
  )
  path <- tempfile(fileext = ".txt")
  writeLines(lines, path)
  path
}

write_times_csv <- function(times) {
  path <- tempfile(fileext = ".csv")
  writeLines(times, path)
  path
}

test_that("keeps only time stamp, CO2 and N2O", {
  data <- read_analyzer(write_analyzer_fixture(0:4))
  expect_named(data, c("time", "time_stamp", "co2", "n2o"))
  expect_equal(data$time_stamp[1], "06/19/2026 10:00:00.250")
  expect_equal(data$co2[2], 400.1)
})

test_that("missing columns are reported by name", {
  path <- tempfile(fileext = ".txt")
  writeLines(c("Time Stamp,CO2 (ppm)", "06/19/2026 10:00:00.000,400"), path)
  expect_error(read_analyzer(path), "N2O \\(ppm\\)")
})

test_that("start times accept Excel fractions, POSIXct and text", {
  expect_equal(to_seconds_of_day(0.42291666666666666), 36540)
  expect_equal(to_seconds_of_day(as.POSIXct("1899-12-31 10:09:00", tz = "UTC")), 36540)
  expect_equal(to_seconds_of_day("10:09:00"), 36540)
  expect_equal(to_seconds_of_day("9:05"), 32700)
  expect_true(is.na(to_seconds_of_day("Hora")))
})

test_that("a header row is skipped and row numbers match the sheet", {
  starts <- read_start_times(write_times_csv(c("Hora", "10:01:00", "", "10:05:00")))
  expect_equal(starts$excel_row, c(2L, 4L))
  expect_equal(starts$seconds, c(36060, 36300))
})

test_that("non-time cells after the header stop with their row numbers", {
  expect_error(read_start_times(write_times_csv(c("10:01:00", "mañana"))), "filas: 2")
})

test_that("each window spans 120 s from its start, excluding second 120", {
  data <- read_analyzer(write_analyzer_fixture())
  result <- extract_windows(data, data.frame(excel_row = 1L, seconds = 36060), 120)
  expect_equal(nrow(result), 120)
  expect_equal(result$time_stamp[1], "06/19/2026 10:01:00.250")
  expect_equal(result$time_stamp[120], "06/19/2026 10:02:59.250")
})

test_that("blocks are ordered by real time and keep their Excel row", {
  data <- read_analyzer(write_analyzer_fixture())
  starts <- data.frame(excel_row = 1:3, seconds = c(36000, 36300, 36150))
  result <- extract_windows(data, starts, 120)
  expect_equal(unique(result$excel_row), c(1L, 3L, 2L))
  expect_false(is.unsorted(result$time))
  summary <- summarise_windows(result)
  expect_equal(summary$out_of_order, c(FALSE, FALSE, TRUE))
})

test_that("overlapping windows are reported, not trimmed", {
  data <- read_analyzer(write_analyzer_fixture())
  starts <- data.frame(excel_row = c(1L, 2L, 3L), seconds = c(36000, 36090, 36300))
  overlaps <- find_overlaps(starts, 120)
  expect_equal(nrow(overlaps), 1)
  expect_equal(c(overlaps$row_a, overlaps$row_b, overlaps$overlap_s), c(1, 2, 30))
  result <- extract_windows(data, starts, 120)
  expect_equal(as.vector(table(result$excel_row)), c(120, 120, 120))
})

test_that("windows with gaps are flagged by their record count", {
  data <- read_analyzer(write_analyzer_fixture(gap = 30:39))
  result <- extract_windows(data, data.frame(excel_row = 1:2, seconds = c(36000, 36200)), 120)
  summary <- summarise_windows(result)
  expect_equal(summary$n, c(110, 120))
  expect_equal(summary$count_ok, c(FALSE, TRUE))
})

test_that("a start time outside the data yields an empty, flagged window", {
  data <- read_analyzer(write_analyzer_fixture(0:200))
  result <- extract_windows(data, data.frame(excel_row = 1:2, seconds = c(36000, 50000)), 120)
  summary <- summarise_windows(result)
  expect_equal(summary$n, c(120, 0))
  expect_equal(summary$count_ok, c(TRUE, FALSE))
})

test_that("the Excel output has one 'Datos' sheet with numeric gas columns", {
  skip_if_not_installed("openxlsx")
  data <- read_analyzer(write_analyzer_fixture())
  result <- extract_windows(data, data.frame(excel_row = 7L, seconds = 36000), 120)
  path <- tempfile(fileext = ".xlsx")
  write_result_xlsx(result, path)
  expect_equal(openxlsx::getSheetNames(path), "Datos")
  back <- openxlsx::read.xlsx(path, sheet = "Datos", check.names = FALSE, sep.names = " ")
  expect_named(back, c("N.º Excel", "Hora inicio", "Time Stamp", "CO2 (ppm)", "N2O (ppm)"))
  expect_true(is.numeric(back[["CO2 (ppm)"]]))
  expect_true(is.numeric(back[["N2O (ppm)"]]))
  expect_equal(back[["Time Stamp"]][1], "06/19/2026 10:00:00.250")
  expect_equal(back[["Hora inicio"]][1], 36000 / 86400)
  expect_equal(back[["N.º Excel"]][1], 7)
})
