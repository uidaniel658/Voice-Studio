const ELEVENLABS_API_KEY = process.env["EXPO_PUBLIC_ELEVENLABS_API_KEY"] ?? "";
const BASE_URL = "https://api.elevenlabs.io/v1";

// ─── Voice Isolation (React Native URI-based) ──────────────────────────────────
// ElevenLabs /v1/audio-isolation accepts multipart/form-data with an "audio" file.
// In React Native, we upload using the file URI directly via FormData.

export async function isolateVoiceFromUri(
  fileUri: string,
  mimeType = "audio/mpeg"
): Promise<{ success: boolean; outputUri?: string; error?: string }> {
  if (!ELEVENLABS_API_KEY) {
    return { success: false, error: "ElevenLabs API key not configured" };
  }

  try {
    const formData = new FormData();
    formData.append("audio", {
      uri: fileUri,
      type: mimeType,
      name: "recording.mp3",
    } as unknown as Blob);

    const response = await fetch(`${BASE_URL}/audio-isolation`, {
      method: "POST",
      headers: {
        "xi-api-key": ELEVENLABS_API_KEY,
        // Do NOT set Content-Type manually — let fetch set it with boundary
      },
      body: formData,
      signal: AbortSignal.timeout(60000),
    });

    if (!response.ok) {
      const errText = await response.text();
      let errMsg = "Voice isolation failed";
      try {
        const errJson = JSON.parse(errText) as { detail?: { message?: string } | string };
        if (typeof errJson.detail === "string") errMsg = errJson.detail;
        else if (typeof errJson.detail === "object" && errJson.detail?.message) errMsg = errJson.detail.message;
      } catch {
        errMsg = errText;
      }
      return { success: false, error: errMsg };
    }

    // Response is the processed audio binary — save to a temp file
    const blob = await response.blob();
    // In React Native web environment, create an object URL
    if (typeof URL !== "undefined" && URL.createObjectURL) {
      const url = URL.createObjectURL(blob);
      return { success: true, outputUri: url };
    }

    return { success: true };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

// ─── Voice Isolation (Blob, for web/test) ────────────────────────────────────

export async function isolateVoiceFromAudio(audioBlob: Blob): Promise<Blob> {
  if (!ELEVENLABS_API_KEY) throw new Error("ElevenLabs API key not configured");

  const formData = new FormData();
  formData.append("audio", audioBlob, "audio.mp3");

  const response = await fetch(`${BASE_URL}/audio-isolation`, {
    method: "POST",
    headers: { "xi-api-key": ELEVENLABS_API_KEY },
    body: formData,
    signal: AbortSignal.timeout(60000),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Voice isolation failed: ${err}`);
  }

  return response.blob();
}

// ─── Check API key is valid (by hitting audio-isolation without a file) ───────
// We expect a 422 (field required) response — that means the key works.
// A 401 means invalid key. A network error means offline.

export async function checkElevenLabsConnectivity(): Promise<"active" | "invalid_key" | "offline" | "unconfigured"> {
  if (!ELEVENLABS_API_KEY) return "unconfigured";
  try {
    const response = await fetch(`${BASE_URL}/audio-isolation`, {
      method: "POST",
      headers: { "xi-api-key": ELEVENLABS_API_KEY },
      body: new FormData(),
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 422 || response.status === 400) return "active"; // key OK, just missing file
    if (response.status === 200) return "active";
    if (response.status === 401 || response.status === 403) return "invalid_key";
    return "active"; // any other 2xx/3xx
  } catch {
    return "offline";
  }
}

// ─── Text to Speech ───────────────────────────────────────────────────────────

export async function textToSpeech(
  text: string,
  voiceId = "EXAVITQu4vr4xnSDxMaL"
): Promise<Blob> {
  if (!ELEVENLABS_API_KEY) throw new Error("ElevenLabs API key not configured");

  const response = await fetch(`${BASE_URL}/text-to-speech/${voiceId}`, {
    method: "POST",
    headers: {
      "xi-api-key": ELEVENLABS_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text,
      model_id: "eleven_multilingual_v2",
      voice_settings: { stability: 0.5, similarity_boost: 0.75 },
    }),
    signal: AbortSignal.timeout(30000),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`TTS failed: ${err}`);
  }

  return response.blob();
}

// ─── Get Available Voices ─────────────────────────────────────────────────────
// Note: requires "voices_read" permission. Fails gracefully if missing.

export async function getVoices(): Promise<
  { voice_id: string; name: string; preview_url: string }[]
> {
  if (!ELEVENLABS_API_KEY) return [];

  try {
    const response = await fetch(`${BASE_URL}/voices`, {
      headers: { "xi-api-key": ELEVENLABS_API_KEY },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return [];
    const data = (await response.json()) as {
      voices: { voice_id: string; name: string; preview_url: string }[];
    };
    return data.voices ?? [];
  } catch {
    return [];
  }
}

// ─── Voice Cloning ────────────────────────────────────────────────────────────

export async function cloneVoice(name: string, audioBlobs: Blob[]): Promise<string> {
  if (!ELEVENLABS_API_KEY) throw new Error("ElevenLabs API key not configured");

  const formData = new FormData();
  formData.append("name", name);
  audioBlobs.forEach((blob, i) => {
    formData.append("files", blob, `sample_${i}.mp3`);
  });

  const response = await fetch(`${BASE_URL}/voices/add`, {
    method: "POST",
    headers: { "xi-api-key": ELEVENLABS_API_KEY },
    body: formData,
    signal: AbortSignal.timeout(60000),
  });

  if (!response.ok) throw new Error("Voice cloning failed");
  const data = (await response.json()) as { voice_id: string };
  return data.voice_id;
}
