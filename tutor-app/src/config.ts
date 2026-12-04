import { homedir } from "node:os";
import { join } from "node:path";

export const HOME = join(homedir(), ".ai-proxy");
export const DATA = join(HOME, "data");
export const STUDY = join(homedir(), "Desktop/school/2B Fall 2026");
export const SOCRATES = join(homedir(), ".codex/skills/socrates/SKILL.md");
export const PORT = 8765;

export type Course = { id: string; name: string; dir: string; exam: string };
export const COURSES: Course[] = [
  { id: "ECE 203", name: "Probability (ECE 203)", dir: "ECE203", exam: "Thu Dec 17, 9 AM" },
  { id: "ECE 207", name: "Signals and Systems (ECE 207)", dir: "ECE207", exam: "Sat Dec 19, 9 AM" },
  { id: "ECE 208", name: "Logic and Computation (ECE 208)", dir: "ECE208", exam: "Tue Dec 15, 4 PM" },
  { id: "ECE 224", name: "Embedded Microprocessor Systems (ECE 224)", dir: "ECE224", exam: "Tue Dec 22, 9 AM" },
  { id: "ECE 252", name: "Systems Programming and Concurrency (ECE 252)", dir: "ECE252", exam: "Sun Dec 13, 7:30 PM" },
];
export const course = (id: string) => COURSES.find((c) => c.id === id || c.dir === id.replace(/\s+/g, ""));
