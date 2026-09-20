import { LegalPage } from "@/components/LegalPage";
import { TERMS } from "@/lib/legal";

export const metadata = { title: "Terms of Service | The Future House Hackers" };
export default function Page() { return <LegalPage doc={TERMS} />; }
