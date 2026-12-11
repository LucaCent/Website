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

/* Content from the CV. Facts only; contact details beyond the links below are deliberately not published. */
export const about = {
  lead: "I am a BSc Computing Sciences graduate (University of East Anglia, 2:1) working towards a career in cloud security and penetration testing. I currently work at Moorhouse Consulting, where I build AI tools and workflows and maintain the security policies of a network- and cloud-based environment.",
  work: [
    "Built a Power Automate workflow that classifies shared-inbox emails into finance-defined categories and reports the counts on a Power BI dashboard.",
    "Built several Copilot AI agents for learning and development, and the company-wide agent that answers staff questions on policies and processes.",
    "Review and update information security and IT policies, aligned with the company's ISO/IEC 27001 certification and Cyber Essentials.",
    "Wrote most of the company's AI policy and keep it current as AI use changes.",
    "Carry out supplier due diligence and regular supplier reviews.",
  ],
  experience: [
    { role: "Compliance and Information Security Specialist", org: "Moorhouse Consulting", dates: "Sept 2026 to present", note: "Full time, hybrid" },
    { role: "AI Engineer (Internships)", org: "Moorhouse Consulting", dates: "Summer 2025 to Easter 2026", note: "Three placements during university holidays" },
    { role: "Maintenance and Administration", org: "Family property business", dates: "2016 to summer 2025", note: "Alongside school and university" },
  ],
  education: [
    { name: "University of East Anglia", detail: "BSc Computing Sciences", dates: "Sept 2023 to July 2026", result: "2:1" },
    { name: "Developing Secure Software", detail: "Final-year module", dates: "", result: "First" },
    { name: "Artificial Intelligence", detail: "Final-year module", dates: "", result: "First" },
    { name: "Advanced Artificial Intelligence", detail: "Final-year module", dates: "", result: "" },
    { name: "Introduction to Cyber Security", detail: "Final-year module", dates: "", result: "" },
    { name: "Computing Project", detail: "Final-year module (dissertation)", dates: "", result: "2:1" },
    { name: "John F Kennedy Sixth Form", detail: "", dates: "2021 to 2023", result: "" },
    { name: "John F Kennedy Catholic High School", detail: "", dates: "2016 to 2021", result: "" },
  ],
  community: [
    "UEA 50 (the Students' Union's highest democratic body): third-year member, deciding on student-submitted proposals.",
    "Member of the Boxing and MMA societies.",
    "Taught French to children in schools as part of a team-based programme.",
  ],
  languages: "Fluent in English; near-fluent in Italian and Spanish.",
  tools: [
    "Python (scikit-learn, pandas, spaCy, MediaPipe)",
    "JavaScript and Node.js",
    "SQL (PostgreSQL)",
    "Java (learning)",
    "Linux and Kali Linux",
    "Git, GitHub and GitHub Actions",
    "Power Automate and Power BI",
  ],
};

export const dissertation = {
  title: "AI-Enabled Security Enhancement for Healthcare Wearable Devices",
  supervisor: "Dr Muhammad Awais",
  grade: "2:1",
  lead: "I compared four threat detectors (rule-based, Isolation Forest, a local LLM through Ollama, and Claude Haiku) on 200 synthetic wearable-device logs covering five attack categories.",
  stats: [
    { value: "78.6%", label: "Borderline threats detected by Claude Haiku (33 of 42)" },
    { value: "14.3%", label: "Borderline threats detected by the rule-based detector (6 of 42)" },
    { value: "22.5%", label: "Claude Haiku false-positive rate, against 0% for the rule-based detector" },
    { value: "2.7 s", label: "Mean latency of the Raspberry Pi edge gateway in a 40-log simulation; 22.5% of events resolved locally" },
  ],
  gateway: "A Raspberry Pi Zero 2 W prototype resolves events locally and escalates only the rest to a cloud LLM.",
  projects: [
    {
      name: "Secure web application",
      kind: "Group coursework, primary developer. Node.js, Express, PostgreSQL.",
      text: "Argon2id hashing with salt and pepper, AES-256-GCM encryption at rest, TOTP two-factor authentication and custom CSRF protection, with defences against SQL injection, XSS, IDOR, brute force and account enumeration. 73 Jest unit tests across 8 suites.",
      href: "https://github.com/LucaCent/DSS-CW2",
      linkLabel: "Code on GitHub",
    },
    {
      name: "TrainBot",
      kind: "Group coursework. Python, spaCy, scikit-learn.",
      text: "I built the natural-language and rule-based reasoning engine and the National Rail API integration for a rail-ticketing and delay-prediction chatbot. Its Gradient Boosting delay model was trained on about 500,000 historical records and has a test mean absolute error of about 3.0 minutes.",
    },
    {
      name: "Hand-sign recognition",
      kind: "Pair coursework. Python, MediaPipe, scikit-learn.",
      text: "MediaPipe hand landmarks classified into ten ASL letters (3,648 cleaned samples) by a k-nearest-neighbours classifier written from scratch, compared with Decision Tree and Random Forest. kNN reached about 91% accuracy under 5-fold cross-validation.",
    },
  ],
};

export const lab = {
  lead: "A home lab for practising security work, built from the hardware I already own. Pi-hole DNS filtering runs on a Raspberry Pi Zero 2 W, and Kali Linux and Metasploitable virtual machines are set up for penetration-testing practice. The rest is a plan: select any part of it below to see what it is for and where it stands.",
  learning: [
    "CompTIA Security+ (SY0-801): course and exam preparation, exam planned early 2027",
    "Learn Ethical Hacking From Scratch (Udemy, Zaid Sabih)",
    "Java Masterclass 2025 (Udemy, Tim Buchalka)",
    "AWS Certified Cloud Practitioner, as the start of the cloud side of the lab",
    "Cisco CCNA (planned 2027), practised in Cisco Packet Tracer",
    "Microsoft Entra ID, used day to day at work",
  ],
};

// Add LinkedIn and a public email here when they exist; the contact chapter renders whatever is listed.
export const contactLinks: { label: string; href: string }[] = [
  { label: "GitHub", href: "https://github.com/LucaCent" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/luca-centracchio-272a61378/" },
];
