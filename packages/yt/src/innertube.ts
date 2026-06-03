const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";

const CLIENT_CONTEXT = {
  client: {
    clientName: "WEB",
    clientVersion: "2.20260101.00.00",
    hl: "de",
    gl: "DE",
  },
};

async function post(path: string, body: unknown): Promise<unknown> {
  const res = await fetch(`https://www.youtube.com/youtubei/v1/${path}?prettyPrint=false`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": UA,
      Origin: "https://www.youtube.com",
      Referer: "https://www.youtube.com/",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`InnerTube ${path} -> ${res.status}`);
  return res.json();
}

export type PlayerResponse = {
  videoDetails?: {
    videoId: string;
    title: string;
    lengthSeconds: string;
    viewCount: string;
    channelId: string;
    author: string;
    shortDescription?: string;
    thumbnail?: { thumbnails: { url: string; width: number; height: number }[] };
  };
  microformat?: {
    playerMicroformatRenderer?: {
      publishDate?: string;
      uploadDate?: string;
      category?: string;
      lengthSeconds?: string;
      viewCount?: string;
    };
  };
};

export async function player(videoId: string): Promise<PlayerResponse> {
  return (await post("player", { context: CLIENT_CONTEXT, videoId })) as PlayerResponse;
}

export type SearchResponse = unknown;

export async function search(query: string): Promise<SearchResponse> {
  return post("search", { context: CLIENT_CONTEXT, query });
}

/** browse `params` selecting a channel's Streams tab (base64 of the protobuf tab id). */
export const CHANNEL_STREAMS_PARAMS = "EgdzdHJlYW1z8gYECgJ6AA%3D%3D";

export async function browseChannel(channelId: string, tabParams = "EgZ2aWRlb3PyBgQKAjoA"): Promise<unknown> {
  return post("browse", {
    context: CLIENT_CONTEXT,
    browseId: channelId,
    params: tabParams,
  });
}

export async function browseChannelHome(channelId: string): Promise<unknown> {
  return post("browse", { context: CLIENT_CONTEXT, browseId: channelId });
}

export async function browseContinuation(token: string): Promise<unknown> {
  return post("browse", { context: CLIENT_CONTEXT, continuation: token });
}
