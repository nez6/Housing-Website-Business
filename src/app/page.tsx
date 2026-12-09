import { getUser } from "@/lib/auth";
import { foundersSeatsLeft } from "@/lib/founders";
import { CaseStudies } from "@/components/SocialProof";
import { MeetNatalie } from "@/components/AboutFounder";
import { FinalCta, Footer, Hero, Nav, Offers, Paths, ProductSections, ProgramSection } from "@/components/landing/Sections";

export default async function Landing() {
  const loggedIn = !!(await getUser());
  // A database outage shouldn't take down the marketing page: show the offer without a live seat count.
  const seatsLeft = await foundersSeatsLeft().catch((e: unknown) => {
    console.error("foundersSeatsLeft failed", e);
    return null;
  });
  return (
    <main>
      <Nav loggedIn={loggedIn} />
      <Hero loggedIn={loggedIn} />
      <Paths loggedIn={loggedIn} />
      <ProductSections loggedIn={loggedIn} />
      <Offers loggedIn={loggedIn} seatsLeft={seatsLeft} />
      <CaseStudies />
      <ProgramSection loggedIn={loggedIn} />
      <FinalCta loggedIn={loggedIn} />
      <MeetNatalie loggedIn={loggedIn} />
      <Footer />
    </main>
  );
}
