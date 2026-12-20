import { BrujulaHome } from "@/components/brujula-home";

export default async function BrujulaChildHome({ params }: { params: Promise<{ clientId: string }> }) {
  const { clientId } = await params;
  return <BrujulaHome clientId={clientId} basePath={`/brujula/${clientId}`} />;
}
