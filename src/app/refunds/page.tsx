import { LegalPage } from "@/components/LegalPage";
import { REFUNDS } from "@/lib/legal";

export const metadata = { title: "Refund Policy | The Future House Hackers" };
export default function Page() { return <LegalPage doc={REFUNDS} />; }
