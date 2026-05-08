const FFMPEG_SERVER_URL = process.env["EXPO_PUBLIC_FFMPEG_SERVER_URL"] ?? "";

export interface ExportJob {
  jobId: string;
  status: "queued" | "processing" | "completed" | "failed";
  progress: number;
  outputUrl?: string;
  error?: string;
}

export interface ExportRequest {
  studioId: string;
  format: "full_hd" | "4k" | "audio_only" | "voice_only" | "subtitle" | "project";
  videoUrl?: string;
  audioTracks: Array<{
    id: string;
    type: string;
    url: string;
    volume: number;
    muted: boolean;
  }>;
  duration: number;
  subtitles?: Array<{
    character: string;
    text: string;
    startTime: number;
    endTime: number;
  }>;
}

// ─── Start Export Job ─────────────────────────────────────────────────────────

export async function startExportJob(request: ExportRequest): Promise<ExportJob> {
  if (!FFMPEG_SERVER_URL) throw new Error("FFmpeg server not configured");

  const response = await fetch(`${FFMPEG_SERVER_URL}/export`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Export failed to start: ${err}`);
  }

  return response.json() as Promise<ExportJob>;
}

// ─── Poll Export Progress ─────────────────────────────────────────────────────

export async function getExportJobStatus(jobId: string): Promise<ExportJob> {
  if (!FFMPEG_SERVER_URL) throw new Error("FFmpeg server not configured");

  const response = await fetch(`${FFMPEG_SERVER_URL}/export/${jobId}`);
  if (!response.ok) throw new Error("Failed to get job status");

  return response.json() as Promise<ExportJob>;
}

// ─── Poll Until Done ──────────────────────────────────────────────────────────

export async function pollExportUntilDone(
  jobId: string,
  onProgress: (pct: number) => void,
  intervalMs = 1500
): Promise<ExportJob> {
  return new Promise((resolve, reject) => {
    const interval = setInterval(async () => {
      try {
        const job = await getExportJobStatus(jobId);
        onProgress(job.progress);
        if (job.status === "completed") {
          clearInterval(interval);
          resolve(job);
        } else if (job.status === "failed") {
          clearInterval(interval);
          reject(new Error(job.error ?? "Export failed"));
        }
      } catch (err) {
        clearInterval(interval);
        reject(err);
      }
    }, intervalMs);
  });
}

// ─── Generate SRT Subtitles ───────────────────────────────────────────────────

export function generateSRT(
  lines: Array<{
    character: string;
    text: string;
    startTime: number;
    endTime: number;
  }>
): string {
  return lines
    .map((line, i) => {
      const start = formatSRTTime(line.startTime);
      const end = formatSRTTime(line.endTime);
      return `${i + 1}\n${start} --> ${end}\n[${line.character}] ${line.text}\n`;
    })
    .join("\n");
}

function formatSRTTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.round((seconds % 1) * 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

// ─── Health Check ─────────────────────────────────────────────────────────────

export async function checkFFmpegServerHealth(): Promise<boolean> {
  if (!FFMPEG_SERVER_URL) return false;
  try {
    const response = await fetch(`${FFMPEG_SERVER_URL}/health`, { signal: AbortSignal.timeout(5000) });
    return response.ok;
  } catch {
    return false;
  }
}
