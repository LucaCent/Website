export const site = {
  name: "Luca Centracchio",
  nameLines: ["Luca ", "Centracchio"],
  positioning: "Aspiring cloud and penetration tester",
  subline: "Building a cloud security lab · Working towards CompTIA Security+ (2027)",
} as const;

export const chapters = [
  { id: "hero", eyebrow: "Welcome" },
  { id: "about", eyebrow: "About" },
  { id: "dissertation", eyebrow: "Dissertation" },
  { id: "lab", eyebrow: "The lab" },
  { id: "contact", eyebrow: "Contact" },
] as const;
