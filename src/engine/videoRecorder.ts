import { pickPreferredRecorderMimeType } from '../utils/timelineMath';

export interface ActiveRecordingSession {
  mimeType: string;
  extension: 'mp4' | 'webm';
  stop: () => void;
}

export interface StartRecordingOptions {
  canvas: HTMLCanvasElement;
  audioTracks: MediaStreamTrack[];
  onDataReady: (blob: Blob, mimeType: string, extension: 'mp4' | 'webm') => void;
  onError: (message: string) => void;
}

export function start720p60Recording(options: StartRecordingOptions): ActiveRecordingSession | null {
  const { canvas, audioTracks, onDataReady, onError } = options;

  if (!window.MediaRecorder || typeof canvas.captureStream !== 'function') {
    onError('MediaRecorder or canvas.captureStream is not supported in this browser.');
    return null;
  }

  const { mimeType, extension } = pickPreferredRecorderMimeType((m) =>
    MediaRecorder.isTypeSupported(m)
  );

  // Set exact 720p vertical output resolution (720x1280) at 60fps
  canvas.width = 720;
  canvas.height = 1280;

  const stream = canvas.captureStream(60);
  audioTracks.forEach((track) => stream.addTrack(track));

  const chunks: Blob[] = [];
  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream, {
      ...(mimeType ? { mimeType } : {}),
      videoBitsPerSecond: 10_000_000,
    });
  } catch (err) {
    onError(err instanceof Error ? err.message : 'Unable to start MediaRecorder.');
    return null;
  }

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  recorder.onstop = () => {
    const resolvedType = mimeType || (extension === 'mp4' ? 'video/mp4' : 'video/webm');
    const blob = new Blob(chunks, { type: resolvedType });
    onDataReady(blob, resolvedType, extension);
  };

  recorder.onerror = () => {
    onError('An error occurred during 720p 60fps capture.');
  };

  recorder.start(250);

  return {
    mimeType: mimeType || `video/${extension}`,
    extension,
    stop: () => {
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
    },
  };
}
