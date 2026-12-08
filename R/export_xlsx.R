# Export the extracted windows to a single-sheet Excel file ("Datos").

#' Build the output table with the final Spanish column names.
build_output_table <- function(result) {
  start_s <- as.numeric(result$start_time) %% 86400
  data.frame(
    `N.º Excel` = as.integer(result$excel_row),
    `Hora inicio` = start_s / 86400, # Excel time serial (fraction of a day)
    `Time Stamp` = result$time_stamp, # original text keeps the "." before ms
    `CO2 (ppm)` = as.numeric(result$co2),
    `N2O (ppm)` = as.numeric(result$n2o),
    check.names = FALSE,
    stringsAsFactors = FALSE
  )
}

#' Write the result to `path` as an .xlsx with one sheet named "Datos".
#'
#' CO2 and N2O are stored as real numbers. Excel shows them with the decimal
#' separator of the reader's regional settings (a comma in Spanish locales).
write_result_xlsx <- function(result, path) {
  table <- build_output_table(result)
  wb <- openxlsx::createWorkbook()
  openxlsx::addWorksheet(wb, "Datos")
  openxlsx::writeData(wb, "Datos", table,
                      headerStyle = openxlsx::createStyle(textDecoration = "bold",
                                                          border = "bottom"))
  rows <- seq_len(nrow(table)) + 1
  if (length(rows) > 0) {
    openxlsx::addStyle(wb, "Datos", openxlsx::createStyle(numFmt = "hh:mm:ss"),
                       rows = rows, cols = 2, gridExpand = TRUE)
    openxlsx::addStyle(wb, "Datos", openxlsx::createStyle(numFmt = "GENERAL"),
                       rows = rows, cols = 4:5, gridExpand = TRUE)
  }
  openxlsx::setColWidths(wb, "Datos", cols = 1:5, widths = c(10, 12, 25, 12, 12))
  openxlsx::freezePane(wb, "Datos", firstRow = TRUE)
  openxlsx::saveWorkbook(wb, path, overwrite = TRUE)
  invisible(path)
}
