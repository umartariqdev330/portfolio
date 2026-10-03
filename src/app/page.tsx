import { About } from "@/components/sections/about";
import { Achievements } from "@/components/sections/achievements";
import { Contact } from "@/components/sections/contact";
import { Education } from "@/components/sections/education";
import { Experience } from "@/components/sections/experience";
import { Expertise } from "@/components/sections/expertise";
import { GitHub } from "@/components/sections/github";
import { Exploring } from "@/components/sections/exploring";
import { Hero } from "@/components/sections/hero";
import { Projects } from "@/components/sections/projects";
import { Research } from "@/components/sections/research";
import { Skills } from "@/components/sections/skills";

export default function HomePage() {
  return (
    <>
      <Hero />
      <About />
      <Expertise />
      <Projects />
      <Experience />
      <Skills />
      <Research />
      <GitHub />
      <Education />
      <Achievements />
      <Exploring />
      <Contact />
    </>
  );
}
