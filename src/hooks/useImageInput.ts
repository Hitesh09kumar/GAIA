import { useCallback, useEffect, useRef, useState } from "react";
import {
  captureVideoFrame,
  processImageFile,
} from "../services/imageProcessor";
import type { SelectedImage } from "../types/analysis";

export function useImageInput() {
  const [image, setImage] = useState<SelectedImage | null>(null);
  const [isPreparing, setIsPreparing] = useState(false);
  const [inputError, setInputError] = useState<string | null>(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [isStartingCamera, setIsStartingCamera] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const closeCamera = useCallback(() => {
    stopCameraStream();
    setCameraOpen(false);
    setIsStartingCamera(false);
  }, [stopCameraStream]);

  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play().catch(() => {
        // Autoplay may be blocked until user interaction; controls remain available.
      });
    }
  }, [cameraOpen]);

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, [stopCameraStream]);

  const handleFile = useCallback(
    async (file: File) => {
      setInputError(null);
      setCameraError(null);
      setIsPreparing(true);
      closeCamera();

      try {
        const processed = await processImageFile(file);
        setImage(processed);
      } catch (error) {
        setInputError(
          error instanceof Error
            ? error.message
            : "Could not process the selected image."
        );
      } finally {
        setIsPreparing(false);
      }
    },
    [closeCamera]
  );

  const openCamera = useCallback(async () => {
    setCameraError(null);
    setInputError(null);

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function"
    ) {
      setCameraError(
        "Camera capture is not supported in this browser. Please upload a photo instead."
      );
      return;
    }

    setIsStartingCamera(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
        },
        audio: false,
      });

      streamRef.current = stream;
      setCameraOpen(true);
    } catch (error) {
      stopCameraStream();
      setCameraOpen(false);
      if (error instanceof DOMException && error.name === "NotAllowedError") {
        setCameraError(
          "Camera permission was denied. Allow camera access or upload an image file."
        );
      } else if (
        error instanceof DOMException &&
        error.name === "NotFoundError"
      ) {
        setCameraError(
          "No camera was found on this device. Please upload an image file instead."
        );
      } else {
        setCameraError(
          "Could not start the camera. Please upload an image file instead."
        );
      }
    } finally {
      setIsStartingCamera(false);
    }
  }, [stopCameraStream]);

  const capturePhoto = useCallback(async () => {
    if (!videoRef.current) {
      setCameraError("Camera preview is not ready.");
      return;
    }

    setIsPreparing(true);
    setCameraError(null);
    try {
      const captured = await captureVideoFrame(videoRef.current);
      setImage(captured);
      closeCamera();
    } catch (error) {
      setCameraError(
        error instanceof Error ? error.message : "Could not capture photo."
      );
    } finally {
      setIsPreparing(false);
    }
  }, [closeCamera]);

  const clearImage = useCallback(() => {
    setImage(null);
    setInputError(null);
  }, []);

  return {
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
  };
}
