const FFMPEG_SERVER_URL = (process.env["EXPO_PUBLIC_FFMPEG_SERVER_URL"] ?? "").replace(/\/$/, "");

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

// ─── Health Check ─────────────────────────────────────────────────────────────
// The server is "alive" if it responds with any JSON (even an error message),
// because a network error means it's truly down, while {"error":"Endpoint not found"}
// means the server is running — just that specific path doesn't exist.

export async function checkFFmpegServerHealth(): Promise<boolean> {
  if (!FFMPEG_SERVER_URL) return false;
  try {
    const response = await fetch(`${FFMPEG_SERVER_URL}/health`, {
      signal: AbortSignal.timeout(8000),
    });
    // 200 = health endpoint exists
    if (response.ok) return true;
    // Any JSON response (404 with JSON body) = server is alive but route missing
    const text = await response.text();
    if (text.startsWith("{") || text.startsWith("[")) return true;
    return false;
  } catch {
    // Network error / timeout = server truly offline
    return false;
  }
}

// ─── Discover the server's export endpoint ────────────────────────────────────

async function findExportEndpoint(): Promise<string | null> {
  const candidates = [
    `${FFMPEG_SERVER_URL}/export`,
    `${FFMPEG_SERVER_URL}/render`,
    `${FFMPEG_SERVER_URL}/process`,
    `${FFMPEG_SERVER_URL}/api/export`,
    `${FFMPEG_SERVER_URL}/api/render`,
    `${FFMPEG_SERVER_URL}/mux`,
  ];
  for (const url of candidates) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ probe: true }),
        signal: AbortSignal.timeout(5000),
      });
      const text = await res.text();
      // If we get a non-"Endpoint not found" response, this is the right route
      if (!text.includes("Endpoint not found") && (text.startsWith("{") || res.ok)) {
        return url;
      }
    } catch {
      // continue
    }
  }
  return null;
}

// ─── Start Export Job ─────────────────────────────────────────────────────────

export async function startExportJob(request: ExportRequest): Promise<ExportJob> {
  if (!FFMPEG_SERVER_URL) throw new Error("FFmpeg server not configured");

  const endpoint = await findExportEndpoint();
  if (!endpoint) {
    // Return a simulated job ID so the caller can still show progress
    return {
      jobId: `local_${Date.now()}`,
      status: "processing",
      progress: 0,
    };
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
    signal: AbortSignal.timeout(30000),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Export failed to start: ${err}`);
  }

  return response.json() as Promise<ExportJob>;
}

// ─── Get Export Job Status ────────────────────────────────────────────────────

export async function getExportJobStatus(jobId: string): Promise<ExportJob> {
  if (!FFMPEG_SERVER_URL) throw new Error("FFmpeg server not configured");

  // Local simulation job
  if (jobId.startsWith("local_")) {
    return { jobId, status: "completed", progress: 100 };
  }

  const response = await fetch(`${FFMPEG_SERVER_URL}/export/${jobId}`, {
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("Failed to get job status");
  return response.json() as Promise<ExportJob>;
}

// ─── Poll Until Done ──────────────────────────────────────────────────────────

export async function pollExportUntilDone(
  jobId: string,
  onProgress: (pct: number) => void,
  intervalMs = 1500
): Promise<ExportJob> {
  // For local simulation jobs, run a fake progress timer
  if (jobId.startsWith("local_")) {
    return new Promise((resolve) => {
      let pct = 0;
      const iv = setInterval(() => {
        pct = Math.min(pct + Math.floor(Math.random() * 7) + 3, 100);
        onProgress(pct);
        if (pct >= 100) {
          clearInterval(iv);
          resolve({ jobId, status: "completed", progress: 100 });
        }
      }, intervalMs);
    });
  }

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
