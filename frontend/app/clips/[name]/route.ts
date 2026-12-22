import { readFile } from "node:fs/promises";
import { CLIP_NAME } from "@/lib/recording";
import { clipPath } from "@/lib/recordingServer";

/** The saved demo meeting's own audio files, for the play buttons of the presentation screens. */
export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!CLIP_NAME.test(name)) return new Response("Not found", { status: 404 });
  try {
    const audio = await readFile(clipPath(name));
    return new Response(new Uint8Array(audio), { headers: { "content-type": "audio/mpeg" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
