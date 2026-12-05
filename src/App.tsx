import { useState } from "react";
import { AboutDialog } from "./components/AboutDialog";
import { AnalysisResult } from "./components/AnalysisResult";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { ImageUploader } from "./components/ImageUploader";
import { useImageAnalysis } from "./hooks/useImageAnalysis";
import { useImageInput } from "./hooks/useImageInput";

export function App() {
  const [aboutOpen, setAboutOpen] = useState(false);

  const {
    image,
    isPreparing,
    inputError,
    cameraOpen,
    isStartingCamera,
    cameraError,
    videoRef,
    handleFile,
    openCamera,
    closeCamera,
    capturePhoto,
    clearImage,
  } = useImageInput();

  const {
    isAnalyzing,
    result,
    unsafeMessage,
    error,
    analyze,
    resetAnalysis,
  } = useImageAnalysis();

  const onSelectFile = (file: File) => {
    resetAnalysis();
    void handleFile(file);
  };

  const onCapturePhoto = () => {
    resetAnalysis();
    void capturePhoto();
  };

  const onClearImage = () => {
    clearImage();
    resetAnalysis();
  };

  const onAnalyze = () => {
    if (!image) return;
    void analyze(image);
  };

  return (
    <div className="app-shell">
      <Header onOpenAbout={() => setAboutOpen(true)} />

      <main className="main-content">
        <div className="container workspace">
          <section className="hero">
            <h1 className="hero-title">Understand any image.</h1>
            <p className="hero-subtitle">
              Upload a photo or capture one with your camera to get a clear,
              simple explanation of what it shows.
            </p>
          </section>

          <ImageUploader
            image={image}
            isPreparing={isPreparing}
            isAnalyzing={isAnalyzing}
            inputError={inputError}
            cameraOpen={cameraOpen}
            isStartingCamera={isStartingCamera}
            cameraError={cameraError}
            videoRef={videoRef}
            onSelectFile={onSelectFile}
            onOpenCamera={() => void openCamera()}
            onCloseCamera={closeCamera}
            onCapturePhoto={onCapturePhoto}
            onClearImage={onClearImage}
            onAnalyze={onAnalyze}
          />

          <AnalysisResult
            result={result}
            unsafeMessage={unsafeMessage}
            error={error}
          />
        </div>
      </main>

      <Footer />
      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </div>
  );
}

export default App;
