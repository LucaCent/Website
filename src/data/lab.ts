/*
 * The lab plan shown in the lab chapter (see LabMap.astro).
 * To update the plan, change a node's `status`; the diagram, legend and panels follow.
 * Positions are percentages of the diagram box (x across, y down). Only roles are published:
 * no model numbers of the router, serial numbers, addresses or network layout.
 * Deliberately no dates on unbuilt items.
 */
export type LabStatus = "running" | "next" | "planned";

export interface LabNode {
  id: string;
  label: string;
  sub: string;
  status: LabStatus;
  /** True when the role has not been decided yet (shown with a question mark). */
  undecided?: boolean;
  x: number;
  y: number;
  role: string;
  detail: string;
  shows: string;
}

export const statusLabel: Record<LabStatus, string> = {
  running: "Running",
  next: "Next",
  planned: "Planned",
};

export const labNodes: LabNode[] = [
  {
    id: "home",
    label: "Home network",
    sub: "Router and internet",
    status: "running",
    x: 46,
    y: 8,
    role: "The network everything else connects to.",
    detail: "The starting point the rest of the lab is built from. Its details are deliberately not published.",
    shows: "Network fundamentals, and the baseline the lab will later be segmented from.",
  },
  {
    id: "pi",
    label: "Raspberry Pi Zero 2 W",
    sub: "Pi-hole DNS filtering",
    status: "running",
    x: 11,
    y: 30,
    role: "Runs Pi-hole for DNS filtering.",
    detail: "A small ARM board running Pi-hole. It blocks known ad and tracking domains and shows which domains devices ask for.",
    shows: "DNS, Linux administration on a constrained device, and reading network query logs.",
  },
  {
    id: "main-pc",
    label: "Main PC",
    sub: "VMware host",
    status: "running",
    x: 33,
    y: 30,
    role: "Hosts the penetration-testing virtual machines under VMware.",
    detail: "My everyday development machine, which also runs the attacker and target virtual machines for practice.",
    shows: "Virtualisation, and keeping practice targets inside virtual machines rather than on real systems.",
  },
  {
    id: "kali",
    label: "Kali Linux",
    sub: "Attacker VM",
    status: "running",
    x: 22,
    y: 54,
    role: "The attacker machine for penetration-testing practice.",
    detail: "A Kali Linux virtual machine with the standard security tooling, used for HackTheBox, TryHackMe and my own lab targets.",
    shows: "Reconnaissance, scanning and exploitation practice, including the Learn Ethical Hacking course material.",
  },
  {
    id: "metasploitable",
    label: "Metasploitable",
    sub: "Vulnerable target VM",
    status: "running",
    x: 44,
    y: 54,
    role: "A deliberately vulnerable machine used as a practice target.",
    detail: "A virtual machine built to be insecure so that attacks can be practised legally against it.",
    shows: "How vulnerabilities look from the attacker's side, and what a defender needs to close.",
  },
  {
    id: "switch",
    label: "Managed switch",
    sub: "VLANs and segmentation",
    status: "planned",
    x: 62,
    y: 30,
    role: "Separates the lab from the home network.",
    detail: "A managed switch to be added once the lab is established, so the lab can sit on its own network segment.",
    shows: "VLANs, segmentation and switch configuration, which are core CCNA topics.",
  },
  {
    id: "pavilion",
    label: "HP Pavilion tower",
    sub: "Proxmox host",
    status: "next",
    x: 62,
    y: 54,
    role: "Planned dedicated lab host running Proxmox VE.",
    detail: "An older desktop to be repurposed as a virtualisation server, so the lab no longer depends on my main PC. Its hardware limits, memory in particular, decide what it can run.",
    shows: "Proxmox administration, resource planning on limited hardware, and building infrastructure from what I already own.",
  },
  {
    id: "docker",
    label: "Docker containers",
    sub: "Services and apps",
    status: "next",
    x: 49,
    y: 78,
    role: "Services and practice applications run as containers on the Proxmox host.",
    detail: "Containers for the lab's supporting services and for intentionally vulnerable web applications.",
    shows: "Containerisation, image hygiene and the security of container deployments.",
  },
  {
    id: "range",
    label: "Cyber range",
    sub: "Isolated targets",
    status: "next",
    x: 75,
    y: 78,
    role: "An isolated set of machines for attack and defence practice.",
    detail: "A self-contained network of targets on the Proxmox host, separate from everything else, so practice cannot touch real devices.",
    shows: "Building and defending a small environment, not only attacking a single machine.",
  },
  {
    id: "bobcat",
    label: "Bobcat Miner 300",
    sub: "Role to be decided",
    status: "planned",
    undecided: true,
    x: 88,
    y: 54,
    role: "Role to be decided.",
    detail: "Hardware I already own and plan to repurpose. What it will do in the lab is still open, and the idea will be added here before this plan is finished.",
    shows: "Reusing existing hardware. Suggestions are welcome.",
  },
  {
    id: "packet-tracer",
    label: "Cisco Packet Tracer",
    sub: "Simulated networks",
    status: "next",
    x: 11,
    y: 78,
    role: "Simulated networks for CCNA practice (exam planned 2027).",
    detail: "A simulator, so it is not connected to the physical lab. It is where routing, switching and VLAN configurations get practised before they are built for real.",
    shows: "Routing, switching and network configuration for the CCNA.",
  },
  {
    id: "aws",
    label: "AWS",
    sub: "Cloud side of the lab",
    status: "planned",
    x: 88,
    y: 8,
    role: "The cloud half of the lab, starting with the AWS Certified Cloud Practitioner.",
    detail: "The cloud side of a cloud security lab: first the fundamentals through the Cloud Practitioner certification, then hardened infrastructure defined as code.",
    shows: "Cloud fundamentals, identity and access, and infrastructure as code with security built in.",
  },
];

/** Connections between nodes. A link is drawn dashed unless both ends are running. */
export const labLinks: [string, string][] = [
  ["home", "pi"],
  ["home", "main-pc"],
  ["home", "switch"],
  ["home", "aws"],
  ["main-pc", "kali"],
  ["main-pc", "metasploitable"],
  ["switch", "pavilion"],
  ["switch", "bobcat"],
  ["pavilion", "docker"],
  ["pavilion", "range"],
];
