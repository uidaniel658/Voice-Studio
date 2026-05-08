const YOUTUBE_API_KEY = process.env["EXPO_PUBLIC_YOUTUBE_API_KEY"] ?? "";
const BASE_URL = "https://www.googleapis.com/youtube/v3";

export interface YouTubeVideo {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  channelTitle: string;
  duration: string;
  viewCount: string;
}

export interface YouTubeSearchResult {
  items: YouTubeVideo[];
  nextPageToken?: string;
  totalResults: number;
}

// ─── Search Videos ────────────────────────────────────────────────────────────

export async function searchYouTubeVideos(
  query: string,
  pageToken?: string
): Promise<YouTubeSearchResult> {
  if (!YOUTUBE_API_KEY) throw new Error("YouTube API key not configured");

  const params = new URLSearchParams({
    part: "snippet",
    q: query,
    type: "video",
    maxResults: "12",
    key: YOUTUBE_API_KEY,
    ...(pageToken ? { pageToken } : {}),
  });

  const response = await fetch(`${BASE_URL}/search?${params}`);
  if (!response.ok) throw new Error("YouTube search failed");

  const data = (await response.json()) as {
    items: Array<{
      id: { videoId: string };
      snippet: {
        title: string;
        description: string;
        thumbnails: { medium: { url: string } };
        channelTitle: string;
      };
    }>;
    nextPageToken?: string;
    pageInfo: { totalResults: number };
  };

  const videoIds = data.items.map((item) => item.id.videoId).join(",");
  const details = await getVideoDetails(videoIds);

  const items: YouTubeVideo[] = data.items.map((item, i) => ({
    id: item.id.videoId,
    title: item.snippet.title,
    description: item.snippet.description,
    thumbnail: item.snippet.thumbnails.medium.url,
    channelTitle: item.snippet.channelTitle,
    duration: details[i]?.duration ?? "",
    viewCount: details[i]?.viewCount ?? "0",
  }));

  return {
    items,
    nextPageToken: data.nextPageToken,
    totalResults: data.pageInfo.totalResults,
  };
}

// ─── Get Video Details ────────────────────────────────────────────────────────

async function getVideoDetails(
  videoIds: string
): Promise<{ duration: string; viewCount: string }[]> {
  if (!YOUTUBE_API_KEY || !videoIds) return [];

  const params = new URLSearchParams({
    part: "contentDetails,statistics",
    id: videoIds,
    key: YOUTUBE_API_KEY,
  });

  const response = await fetch(`${BASE_URL}/videos?${params}`);
  if (!response.ok) return [];

  const data = (await response.json()) as {
    items: Array<{
      contentDetails: { duration: string };
      statistics: { viewCount: string };
    }>;
  };

  return data.items.map((item) => ({
    duration: formatDuration(item.contentDetails.duration),
    viewCount: formatViewCount(item.statistics.viewCount),
  }));
}

// ─── Get Video By ID ──────────────────────────────────────────────────────────

export async function getYouTubeVideoById(videoId: string): Promise<YouTubeVideo | null> {
  if (!YOUTUBE_API_KEY) return null;

  const params = new URLSearchParams({
    part: "snippet,contentDetails,statistics",
    id: videoId,
    key: YOUTUBE_API_KEY,
  });

  const response = await fetch(`${BASE_URL}/videos?${params}`);
  if (!response.ok) return null;

  const data = (await response.json()) as {
    items: Array<{
      id: string;
      snippet: {
        title: string;
        description: string;
        thumbnails: { medium: { url: string } };
        channelTitle: string;
      };
      contentDetails: { duration: string };
      statistics: { viewCount: string };
    }>;
  };

  if (!data.items.length) return null;
  const item = data.items[0];

  return {
    id: item.id,
    title: item.snippet.title,
    description: item.snippet.description,
    thumbnail: item.snippet.thumbnails.medium.url,
    channelTitle: item.snippet.channelTitle,
    duration: formatDuration(item.contentDetails.duration),
    viewCount: formatViewCount(item.statistics.viewCount),
  };
}

// ─── Extract Video ID from URL ────────────────────────────────────────────────

export function extractYouTubeVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match?.[1]) return match[1];
  }
  return null;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDuration(iso: string): string {
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return "0:00";
  const h = parseInt(match[1] ?? "0");
  const m = parseInt(match[2] ?? "0");
  const s = parseInt(match[3] ?? "0");
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function formatViewCount(count: string): string {
  const n = parseInt(count);
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}
