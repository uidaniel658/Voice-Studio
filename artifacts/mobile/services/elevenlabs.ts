const ELEVENLABS_API_KEY = process.env["EXPO_PUBLIC_ELEVENLABS_API_KEY"] ?? "";
const BASE_URL = "https://api.elevenlabs.io/v1";

// ─── Voice Isolation ──────────────────────────────────────────────────────────

export async function isolateVoiceFromAudio(audioBlob: Blob): Promise<Blob> {
  if (!ELEVENLABS_API_KEY) throw new Error("ElevenLabs API key not configured");

  const formData = new FormData();
  formData.append("audio", audioBlob, "audio.mp3");

  const response = await fetch(`${BASE_URL}/audio-isolation`, {
    method: "POST",
    headers: {
      "xi-api-key": ELEVENLABS_API_KEY,
    },
    body: formData,
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Voice isolation failed: ${err}`);
  }

  return response.blob();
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
      voice_settings: {
        stability: 0.5,
        similarity_boost: 0.75,
      },
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`TTS failed: ${err}`);
  }

  return response.blob();
}

// ─── Get Available Voices ─────────────────────────────────────────────────────

export async function getVoices(): Promise<
  { voice_id: string; name: string; preview_url: string }[]
> {
  if (!ELEVENLABS_API_KEY) return [];

  const response = await fetch(`${BASE_URL}/voices`, {
    headers: { "xi-api-key": ELEVENLABS_API_KEY },
  });

  if (!response.ok) return [];
  const data = (await response.json()) as { voices: { voice_id: string; name: string; preview_url: string }[] };
  return data.voices ?? [];
}

// ─── Voice Cloning ────────────────────────────────────────────────────────────

export async function cloneVoice(
  name: string,
  audioBlobs: Blob[]
): Promise<string> {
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
  });

  if (!response.ok) throw new Error("Voice cloning failed");
  const data = (await response.json()) as { voice_id: string };
  return data.voice_id;
}
