import { existsSync } from "node:fs";
import path from "node:path";
import { personal } from "@/data/personal";

/** True when the resume PDF has been added to /public/resume. Evaluated on the server at build time. */
export function hasResume() {
  return existsSync(path.join(process.cwd(), "public", personal.resumePath));
}
