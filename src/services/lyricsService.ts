export interface LyricLine {
  time: number;
  text: string;
}

export interface LyricsResult {
  plain: string;
  synced: LyricLine[];
}

function parseLrc(lrc: string): LyricLine[] {
  const lines: LyricLine[] = [];
  const regex = /\[(\d{2}):(\d{2})(?:\.(\d{2,3}))?\](.*)/;

  for (const rawLine of lrc.split('\n')) {
    const match = rawLine.match(regex);
    if (match) {
      const minutes = parseInt(match[1], 10);
      const seconds = parseInt(match[2], 10);
      const millis = match[3] ? parseInt(match[3].padEnd(3, '0'), 10) : 0;
      const text = match[4].trim();
      if (text) {
        lines.push({
          time: minutes * 60 + seconds + millis / 1000,
          text,
        });
      }
    }
  }
  return lines;
}

export async function fetchTrackLyrics(title: string, artist: string): Promise<LyricsResult | null> {
  try {
    const cleanTitle = title.replace(/\(.*?\)|\[.*?\]/g, '').trim();
    const cleanArtist = artist.split(',')[0].trim();
    const url = `https://lrclib.net/api/get?track_name=${encodeURIComponent(cleanTitle)}&artist_name=${encodeURIComponent(cleanArtist)}`;

    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();

    const synced = data.syncedLyrics ? parseLrc(data.syncedLyrics) : [];
    const plain = data.plainLyrics || '';

    if (!plain && synced.length === 0) return null;
    return { plain, synced };
  } catch {
    return null;
  }
}
