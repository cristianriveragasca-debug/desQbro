import { BrujulaHome } from "@/components/brujula-home";

export default async function BrujulaAdminChildPage({ params }: { params: Promise<{ clientId: string }> }) {
  const { clientId } = await params;
  return <BrujulaHome clientId={clientId} basePath={`/brujula-admin/${clientId}`} photoBase="/brujula-admin/foto" editablePhoto={false} />;
}
