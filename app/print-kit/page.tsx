import { PrintKit } from "@/app/print-kit/PrintKit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Print kit",
  robots: { index: false, follow: false },
};

export default function PrintKitPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  return <PrintKit searchParams={searchParams} easy={false} />;
}
