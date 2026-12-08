import { useEffect, useState } from "react";
import { AppBar } from "./components/AppBar";
import { EmptyState } from "./components/EmptyState";
import { HowItsBuilt } from "./components/HowItsBuilt";
import { InputRail } from "./components/InputRail";
import { Masthead } from "./components/Masthead";
import { ReviewFindings } from "./components/ReviewFindings";
import { SampleDetail } from "./components/SampleDetail";
import { SamplesTable } from "./components/SamplesTable";
import { TraceChart } from "./components/TraceChart";
import { workbookBytes } from "./domain/workbook";
import { useMeasurementSession } from "./hooks/useMeasurementSession";
import { useTheme } from "./hooks/useTheme";
import { saveFile, type SaveOutcome } from "./lib/download";
import "./App.css";

const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const SAVE_NOTES: Record<SaveOutcome, string> = {
  saved: "Excel descargado.",
  declined: "Descarga cancelada.",
  unavailable: "La descarga no está disponible en esta vista.",
};

export function App() {
  const { theme, setTheme } = useTheme();
  const session = useMeasurementSession();
  const { result } = session;
  const [selected, setSelected] = useState<number | null>(null);
  const [saveNote, setSaveNote] = useState("");

  // Start on the first warning, or the first sample, whenever the result changes.
  useEffect(() => {
    if (!result) return setSelected(null);
    const first = result.samples.find((s) => s.flagged) ?? result.samples[0];
    setSelected(first?.row ?? null);
    setSaveNote("");
  }, [result]);

  function startOver() {
    session.reset();
    setSaveNote("");
    window.scrollTo({ top: 0 });
  }

  async function download() {
    if (!result || !session.analyzer) return;
    const base = session.analyzer.name.replace(/\.[^.]+$/, "");
    setSaveNote(SAVE_NOTES[await saveFile(`${base}_ventanas.xlsx`, workbookBytes(result.windows), XLSX_TYPE)]);
  }

  return (
    <>
    <AppBar theme={theme} onTheme={setTheme} canReset={session.hasInput} onReset={startOver} />
    <div className="shell">
      <Masthead>
        {saveNote && <span className="save-note" role="status">{saveNote}</span>}
        <button className="btn-primary" type="button" disabled={!result} onClick={download}>
          Descargar Excel
        </button>
      </Masthead>
      <div className="layout">
        <InputRail
          analyzer={session.analyzer}
          times={session.times}
          windowSeconds={session.windowSeconds}
          result={result}
          onAnalyzer={session.loadAnalyzer}
          onTimes={session.loadTimes}
          onClearAnalyzer={session.clearAnalyzer}
          onClearTimes={session.clearTimes}
          onWindowSeconds={session.setWindowSeconds}
        />
        <main className="stage">
          {!result ? (
            <EmptyState />
          ) : (
            <>
              <section className="trace">
                <div className="section-head">
                  <h2>La sesión completa</h2>
                  <p>{result.samples.length} ventanas de {result.windowSeconds} s sobre el registro. Las rojas tienen un aviso.</p>
                </div>
                <TraceChart result={result} selected={selected} onSelect={setSelected} />
                <div className="legend">
                  <span><i className="swatch-window" />Ventana de medición</span>
                  <span><i className="swatch-flagged" />Ventana con aviso</span>
                  <span>Pasa el cursor por una ventana para ver su muestra; haz clic para verla de cerca.</span>
                </div>
              </section>
              <div className="split">
                <ReviewFindings result={result} />
                <SampleDetail result={result} selected={selected} onSelect={setSelected} />
              </div>
              <SamplesTable result={result} selected={selected} onSelect={setSelected} />
            </>
          )}
          <HowItsBuilt />
        </main>
      </div>
    </div>
    </>
  );
}
