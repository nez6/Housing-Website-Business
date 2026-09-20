import { LegalPage } from "@/components/LegalPage";
import { PRIVACY } from "@/lib/legal";

export const metadata = { title: "Privacy Policy | The Future House Hackers" };
export default function Page() { return <LegalPage doc={PRIVACY} />; }
