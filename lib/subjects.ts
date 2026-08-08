import type { LucideIcon } from "lucide-react";
import {
  Atom,
  Calculator,
  Dna,
  FlaskConical,
  Leaf,
  Microscope,
  Sigma,
  Zap,
} from "lucide-react";

export type SubjectCourse = {
  id: string;
  title: string;
  level: "GCSE" | "A LEVEL";
  description: string;
  detailDescription: string;
  tiers: [string, string];
  topics: string[];
  topicsNote: string;
  icon: LucideIcon;
  iconColor: string;
  href: string;
};

export const SUBJECT_COURSES: SubjectCourse[] = [
  {
    id: "gcse-maths",
    title: "Maths",
    level: "GCSE",
    description: "Number, algebra, geometry and stats — Foundation and Higher.",
    detailDescription: "Number, algebra, geometry and stats for GCSE Maths.",
    tiers: ["Foundation", "Higher"],
    topics: ["Number", "Algebra", "Geometry", "Statistics"],
    topicsNote:
      "Quizzes and practice exams for every topic above, free text, marked by AI against the real mark scheme with partial credit, model answers and an AI assistant on hand if you get stuck.",
    icon: Calculator,
    iconColor: "#1D4ED8",
    href: "/main/courses/gcse-maths",
  },
  {
    id: "gcse-biology",
    title: "Biology",
    level: "GCSE",
    description:
      "Cells, genetics, ecology and human biology with mark schemes.",
    detailDescription: "Cells, genetics and the human body for GCSE Biology.",
    tiers: ["Foundation", "Higher"],
    topics: ["Cell biology", "Genetics"],
    topicsNote:
      "Quizzes and practice exams for every topic above, free text, marked by AI against the real mark scheme with partial credit, model answers and an AI assistant on hand if you get stuck.",
    icon: Dna,
    iconColor: "#16A34A",
    href: "/main/courses/gcse-biology",
  },
  {
    id: "gcse-chemistry",
    title: "Chemistry",
    level: "GCSE",
    description:
      "Atomic structure, bonding, quantitative and organic chemistry.",
    detailDescription:
      "Atomic structure, bonding and reactions for GCSE Chemistry.",
    tiers: ["Foundation", "Higher"],
    topics: ["Atomic structure", "Bonding", "Quantitative chemistry"],
    topicsNote:
      "Quizzes and practice exams for every topic above, free text, marked by AI against the real mark scheme with partial credit, model answers and an AI assistant on hand if you get stuck.",
    icon: FlaskConical,
    iconColor: "#EAB308",
    href: "/main/courses/gcse-chemistry",
  },
  {
    id: "gcse-physics",
    title: "Physics",
    level: "GCSE",
    description:
      "Forces, energy, waves, electricity and magnetism with solutions.",
    detailDescription: "Forces, energy and electricity for GCSE Physics.",
    tiers: ["Foundation", "Higher"],
    topics: ["Forces", "Energy", "Electricity"],
    topicsNote:
      "Quizzes and practice exams for every topic above, free text, marked by AI against the real mark scheme with partial credit, model answers and an AI assistant on hand if you get stuck.",
    icon: Zap,
    iconColor: "#DC2626",
    href: "/main/courses/gcse-physics",
  },
  {
    id: "alevel-maths",
    title: "Maths",
    level: "A LEVEL",
    description:
      "Pure, mechanics and statistics — past-paper style with solutions.",
    detailDescription: "Pure, mechanics and statistics for A Level Maths.",
    tiers: ["AS Level", "A Level"],
    topics: ["Pure maths", "Mechanics", "Statistics"],
    topicsNote:
      "Quizzes and practice exams for every topic above, free text, marked by AI against the real mark scheme with partial credit, model answers and an AI assistant on hand if you get stuck.",
    icon: Sigma,
    iconColor: "#9333EA",
    href: "/main/courses/alevel-maths",
  },
  {
    id: "alevel-biology",
    title: "Biology",
    level: "A LEVEL",
    description:
      "Molecules, cells, genetics and ecosystems at A Level standard.",
    detailDescription:
      "Molecules, cells and genetics for A Level Biology.",
    tiers: ["AS Level", "A Level"],
    topics: ["Biological molecules", "Cells", "Genetics"],
    topicsNote:
      "Quizzes and practice exams for every topic above, free text, marked by AI against the real mark scheme with partial credit, model answers and an AI assistant on hand if you get stuck.",
    icon: Leaf,
    iconColor: "#0D9488",
    href: "/main/courses/alevel-biology",
  },
  {
    id: "alevel-chemistry",
    title: "Chemistry",
    level: "A LEVEL",
    description:
      "Physical, inorganic and organic — with mark scheme breakdowns.",
    detailDescription:
      "Physical, inorganic and organic chemistry for A Level.",
    tiers: ["AS Level", "A Level"],
    topics: ["Physical chemistry", "Inorganic", "Organic"],
    topicsNote:
      "Quizzes and practice exams for every topic above, free text, marked by AI against the real mark scheme with partial credit, model answers and an AI assistant on hand if you get stuck.",
    icon: Microscope,
    iconColor: "#F97316",
    href: "/main/courses/alevel-chemistry",
  },
  {
    id: "alevel-physics",
    title: "Physics",
    level: "A LEVEL",
    description:
      "Mechanics, fields, waves and nuclear — with model answers.",
    detailDescription: "Mechanics, fields and waves for A Level Physics.",
    tiers: ["AS Level", "A Level"],
    topics: ["Mechanics", "Fields", "Waves"],
    topicsNote:
      "Quizzes and practice exams for every topic above, free text, marked by AI against the real mark scheme with partial credit, model answers and an AI assistant on hand if you get stuck.",
    icon: Atom,
    iconColor: "#2563EB",
    href: "/main/courses/alevel-physics",
  },
];

export function getSubjectCourse(id: string): SubjectCourse | undefined {
  return SUBJECT_COURSES.find((course) => course.id === id);
}
