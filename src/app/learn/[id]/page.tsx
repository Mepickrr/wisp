import { notFound } from "next/navigation";
import { VerseLearning } from "@/components/VerseLearning";
import { getVerse, verses } from "@/lib/content";

export const generateStaticParams = () => verses.map((v) => ({ id: v.id }));

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getVerse(id)) notFound();
  return <VerseLearning id={id} />;
}
