// src/lib/selfieCapture.ts
// Browser camera API wrapper for attendance selfie capture

export interface SelfieResult {
  b64Data: string;
  mimeType: string;
  dataUrl: string;
  sizeBytes: number;
}

export interface CameraState {
  stream: MediaStream | null;
  error: string | null;
  ready: boolean;
}

export async function startCamera(videoEl: HTMLVideoElement): Promise<MediaStream> {
  const constraints: MediaStreamConstraints = {
    video: {
      facingMode: "user",
      width: { ideal: 640 },
      height: { ideal: 480 },
      aspectRatio: { ideal: 1.333 },
    },
    audio: false,
  };
  const stream = await navigator.mediaDevices.getUserMedia(constraints);
  videoEl.srcObject = stream;
  await videoEl.play();
  return stream;
}

export function stopCamera(stream: MediaStream | null): void {
  stream?.getTracks().forEach((track) => track.stop());
}

export function captureFrame(
  videoEl: HTMLVideoElement, quality = 0.85, maxWidth = 640
): SelfieResult {
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, maxWidth / videoEl.videoWidth);
  canvas.width = videoEl.videoWidth * scale;
  canvas.height = videoEl.videoHeight * scale;

  const ctx = canvas.getContext("2d")!;
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);

  const dataUrl = canvas.toDataURL("image/jpeg", quality);
  const b64Data = dataUrl.split(",")[1];
  const sizeBytes = Math.round((b64Data.length * 3) / 4);

  return { b64Data, mimeType: "image/jpeg", dataUrl, sizeBytes };
}

export function flashEffect(containerEl: HTMLElement, durationMs = 200): void {
  containerEl.style.transition = `opacity ${durationMs}ms`;
  containerEl.style.opacity = "0.1";
  setTimeout(() => { containerEl.style.opacity = "1"; }, durationMs);
}

export async function compressIfNeeded(
  selfie: SelfieResult, maxSizeKB = 500
): Promise<SelfieResult> {
  if (selfie.sizeBytes <= maxSizeKB * 1024) return selfie;

  const img = new Image();
  img.src = selfie.dataUrl;
  await new Promise((r) => (img.onload = r));

  const canvas = document.createElement("canvas");
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(img, 0, 0);

  let quality = 0.7;
  let result = selfie;

  while (result.sizeBytes > maxSizeKB * 1024 && quality > 0.3) {
    const dataUrl = canvas.toDataURL("image/jpeg", quality);
    const b64Data = dataUrl.split(",")[1];
    const sizeBytes = Math.round((b64Data.length * 3) / 4);
    result = { b64Data, mimeType: "image/jpeg", dataUrl, sizeBytes };
    quality -= 0.1;
  }
  return result;
}

export async function checkCameraAvailability(): Promise<{
  available: boolean;
  devices: MediaDeviceInfo[];
  hasFrontCamera: boolean;
}> {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const videoDevices = devices.filter((d) => d.kind === "videoinput");
    return { available: videoDevices.length > 0, devices: videoDevices, hasFrontCamera: videoDevices.length > 0 };
  } catch {
    return { available: false, devices: [], hasFrontCamera: false };
  }
}

export function isMobileDevice(): boolean {
  return /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

export function getDeviceInfo(): string {
  return JSON.stringify({
    userAgent: navigator.userAgent.slice(0, 100),
    platform: navigator.platform,
    language: navigator.language,
    screen: `${screen.width}x${screen.height}`,
    mobile: isMobileDevice(),
  });
}
