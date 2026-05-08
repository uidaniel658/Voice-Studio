const CLOUDINARY_CLOUD_NAME = "creator-verse-4078c";
const CLOUDINARY_API_KEY = process.env["EXPO_PUBLIC_CLOUDINARY_API_KEY"] ?? "744331164132462";
const CLOUDINARY_UPLOAD_PRESET = "bds_unsigned";

const BASE_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}`;

export interface CloudinaryUploadResult {
  public_id: string;
  secure_url: string;
  format: string;
  duration?: number;
  bytes: number;
  resource_type: string;
}

// ─── Upload Video ─────────────────────────────────────────────────────────────

export async function uploadVideoToCloudinary(
  uri: string,
  onProgress?: (pct: number) => void
): Promise<CloudinaryUploadResult> {
  const formData = new FormData();
  formData.append("file", { uri, type: "video/mp4", name: "video.mp4" } as unknown as Blob);
  formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
  formData.append("resource_type", "video");
  formData.append("folder", "bds/videos");

  return uploadToCloudinary(formData, "video", onProgress);
}

// ─── Upload Audio ─────────────────────────────────────────────────────────────

export async function uploadAudioToCloudinary(
  uri: string,
  studioId: string,
  clipId: string
): Promise<CloudinaryUploadResult> {
  const formData = new FormData();
  formData.append("file", { uri, type: "audio/webm", name: `${clipId}.webm` } as unknown as Blob);
  formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
  formData.append("resource_type", "video");
  formData.append("folder", `bds/audio/${studioId}`);
  formData.append("public_id", clipId);

  return uploadToCloudinary(formData, "video");
}

// ─── Upload Image ─────────────────────────────────────────────────────────────

export async function uploadImageToCloudinary(
  uri: string
): Promise<CloudinaryUploadResult> {
  const formData = new FormData();
  formData.append("file", { uri, type: "image/jpeg", name: "image.jpg" } as unknown as Blob);
  formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
  formData.append("folder", "bds/images");

  return uploadToCloudinary(formData, "image");
}

// ─── Internal Upload ──────────────────────────────────────────────────────────

async function uploadToCloudinary(
  formData: FormData,
  resourceType: "image" | "video" | "raw",
  onProgress?: (pct: number) => void
): Promise<CloudinaryUploadResult> {
  const url = `${BASE_URL}/${resourceType}/upload`;

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);

    if (onProgress) {
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      };
    }

    xhr.onload = () => {
      if (xhr.status === 200) {
        resolve(JSON.parse(xhr.responseText) as CloudinaryUploadResult);
      } else {
        reject(new Error(`Cloudinary upload failed: ${xhr.responseText}`));
      }
    };

    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.send(formData);
  });
}

// ─── Get Optimized URL ────────────────────────────────────────────────────────

export function getCloudinaryVideoUrl(publicId: string, quality = "auto"): string {
  return `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/video/upload/q_${quality},f_auto/${publicId}`;
}

export function getCloudinaryThumbnailUrl(publicId: string, time = "0"): string {
  return `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/video/upload/so_${time},w_640,h_360,c_fill,f_jpg/${publicId}`;
}

export function getCloudinaryAudioUrl(publicId: string): string {
  return `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/video/upload/f_mp3/${publicId}`;
}
