import { BrujulaChildView } from "@/components/brujula-child-view";

export default async function Page({ params }: { params: Promise<{ clientId: string }> }) {
  const { clientId } = await params;
  return <BrujulaChildView clientId={clientId} />;
}
