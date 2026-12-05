import type { ImageAnalysisResult } from "../types/analysis";

interface AnalysisResultProps {
  result: ImageAnalysisResult | null;
  unsafeMessage: string | null;
  error: string | null;
}

export function AnalysisResult({
  result,
  unsafeMessage,
  error,
}: AnalysisResultProps) {
  if (unsafeMessage) {
    return (
      <section
        className="panel result-panel fade-in"
        aria-live="polite"
        aria-label="Safety notice"
      >
        <p className="status-message status-warning" role="alert">
          {unsafeMessage}
        </p>
      </section>
    );
  }

  if (error) {
    return (
      <section
        className="panel result-panel fade-in"
        aria-live="polite"
        aria-label="Analysis error"
      >
        <p className="status-message status-error" role="alert">
          {error}
        </p>
      </section>
    );
  }

  if (!result) {
    return null;
  }

  return (
    <section
      className="panel result-panel fade-in"
      aria-live="polite"
      aria-label="Analysis results"
    >
      <div className="result-block">
        <h2 className="result-label">What is this?</h2>
        <p className="result-subject">{result.main_subject}</p>
      </div>

      <div className="result-block">
        <h2 className="result-label">Description</h2>
        <p className="result-text">{result.description}</p>
      </div>

      <div className="result-block">
        <h2 className="result-label">What&apos;s happening?</h2>
        <p className="result-text">{result.activity}</p>
      </div>

      <div className="result-block">
        <h2 className="result-label">Objects</h2>
        {result.objects.length > 0 ? (
          <ul className="object-list">
            {result.objects.map((item, index) => (
              <li key={`${item}-${index}`} className="object-chip">
                {item}
              </li>
            ))}
          </ul>
        ) : (
          <p className="result-muted">No distinct objects listed.</p>
        )}
      </div>

      <div className="result-block">
        <h2 className="result-label">Environment</h2>
        <p className="result-text">{result.environment}</p>
      </div>
    </section>
  );
}
