import { auth } from "@/lib/auth";
import { programPhotoResponse } from "@/lib/program-photo";

export async function GET(_: Request, { params }: { params: Promise<{ program: string }> }) {
  const session = await auth();
  if ((session?.user as { role?: string } | undefined)?.role !== "PARENT") return new Response(null, { status: 401 });
  return programPhotoResponse((await params).program);
}
