import { ReturnshipProgram, UserProfileDraft } from "../types";

export const EMPTY_PROFILE: UserProfileDraft = {
  name: "",
  breakDuration: "",
  breakReason: "",
  activitiesAndSkills: "",
  targetRole: "",
  resumeBullets: "",
  targetJobDescription: "",
};

export const SAMPLE_PROFILE: UserProfileDraft = {
  name: "",
  breakDuration: "3 years (2023 – 2026)",
  breakReason: "Full-time eldercare and childcare responsibilities",
  activitiesAndSkills:
    "Managed complex multi-hospital medical scheduling, insurance reimbursements, and household budgeting during eldercare; coordinated parent-teacher community logistics for 40+ families; completed Google Project Management Certificate (2025) and refreshed Excel/SQL reporting workflows.",
  targetRole: "Product Operations / Program Operations Lead",
  resumeBullets: `• Worked as Operations Analyst at a mid-sized fintech firm in Bengaluru for 4.5 years prior to 2023.
• Handled daily onboarding workflows and coordinated between customer support and engineering teams to resolve KYC escalation tickets.
• Prepared weekly SLA dashboards in Excel and shared operational metrics with leadership during Monday reviews.
• Trained 6 junior analysts on ticket triage SOPs and updated internal knowledge base documentation.`,
  targetJobDescription: `Seeking a Program Operations / Product Operations Specialist in Bengaluru or Hybrid India.
Responsibilities:
- Partner with Product, Engineering, and Support teams to streamline cross-functional release and escalation workflows.
- Own operational SLA tracking, root-cause reporting, and KPI dashboards using SQL and spreadsheets.
- Document scalable SOPs, runbooks, and stakeholder communication cadences.
- 3+ years in operations, analytics, or program coordination; returnees with strong structured problem-solving encouraged to apply.`,
};

export const INDIAN_RETURNSHIP_PROGRAMS: ReturnshipProgram[] = [
  {
    id: "tata-scip",
    company: "Tata Group",
    programName: "Second Career Internship Programme (SCIP)",
    category: "Business & Operations",
    eligibility: "6+ months career break",
    duration: "6 months (500 hours)",
    format: "Flexible / Project-Based",
    locations: "Mumbai · Pune · Bengaluru · PAN India",
    roleTracks: ["Business Operations", "Human Resources", "Finance", "Strategy & Marketing"],
    description:
      "Pioneer Indian corporate transition program placing women professionals into structured 6-month project assignments across Tata group companies in operations, HR, finance, and strategy.",
    highlights: [
      "500+ hours of structured live corporate projects",
      "Dedicated mentor pairing and transition workshops",
      "Pathway to full-time roles across Tata enterprises",
    ],
    prepTip:
      "Emphasize your prior domain execution and readiness for independent project ownership across flexible hours.",
    programUrl: "https://www.tata.com/careers/programs/scip",
  },
  {
    id: "amazon-rekindle",
    company: "Amazon India",
    programName: "Amazon Rekindle",
    category: "Technology",
    eligibility: "12+ months career break",
    duration: "16 weeks",
    format: "Full-Time Returnship · Hybrid",
    locations: "Bengaluru · Hyderabad · Chennai · NCR",
    roleTracks: [
      "Software Development (SDE)",
      "Program Management",
      "Product Management",
      "Operations Leadership",
    ],
    description:
      "Structured re-entry initiative for women returning after a break across Software Development, Program Management, Product, and Operations leadership tracks.",
    highlights: [
      "Mentorship from senior Amazon leaders and onboarding buddies",
      "Focused technical and leadership ramp-up sessions",
      "Available across Corporate, Tech, and Ops teams",
    ],
    prepTip:
      "Prepare STAR-format stories tied to Amazon Leadership Principles such as Ownership, Bias for Action, and Dive Deep.",
    programUrl: "https://www.amazon.jobs/en/landing_pages/rekindle-india",
  },
  {
    id: "ibm-tech-reentry",
    company: "IBM India",
    programName: "IBM Tech Re-Entry",
    category: "Technology",
    eligibility: "1+ year technical career break",
    duration: "6 months (Paid Returnship)",
    format: "6-Month Paid Returnship",
    locations: "Bengaluru · Pune · Hyderabad · Gurugram",
    roleTracks: ["Cloud Engineering", "Data Science", "Cybersecurity", "Technical Delivery"],
    description:
      "Paid returnship designed for experienced technologists returning to cloud engineering, data science, cybersecurity, enterprise architecture, and technical delivery.",
    highlights: [
      "Real client delivery teams with structured skills refresh",
      "Access to IBM learning credentials and technical guilds",
      "High conversion rate to permanent engineering bands",
    ],
    prepTip:
      "Highlight recent hands-on refresher projects, architecture fundamentals, or certifications alongside pre-break delivery depth.",
    programUrl: "https://www.ibm.com/careers/tech-reentry",
  },
  {
    id: "accenture-reboot",
    company: "Accenture India",
    programName: "Career Reboot",
    category: "Consulting & Finance",
    eligibility: "1+ year career break",
    duration: "12 weeks cohort + placement",
    format: "Cohort + Full-Time Placement",
    locations: "Bengaluru · Mumbai · Hyderabad · Gurugram",
    roleTracks: ["Cloud Consulting", "Functional Delivery", "Project Management", "Business Operations"],
    description:
      "Cohort-based career transition program equipping returning women across cloud consulting, functional delivery, project management, and business operations.",
    highlights: [
      "Technical & consulting refresher bootcamps prior to client deployment",
      "Flexible hybrid work models and peer returnee cohorts",
      "Dedicated HR transition partners",
    ],
    prepTip:
      "Demonstrate structured client communication, adaptability across workflows, and collaborative delivery habits.",
    programUrl: "https://www.accenture.com/in-en/careers/local/career-reboot",
  },
  {
    id: "thoughtworks-vapasi",
    company: "ThoughtWorks India",
    programName: "Vapasi",
    category: "Technology",
    eligibility: "1.5+ years tech career break",
    duration: "4-week bootcamp + role evaluation",
    format: "4-Week Bootcamp + Role",
    locations: "Bengaluru · Pune · Chennai · Gurugram",
    roleTracks: ["Application Development", "Quality Assurance (QA)", "Business Analysis"],
    description:
      "Hands-on technical immersion program tailored for women developers, QA engineers, and business analysts looking to refresh modern engineering practices.",
    highlights: [
      "Intensive TDD, clean architecture, and pair-programming bootcamp",
      "Zero-pressure supportive peer learning environment",
      "Direct interview evaluation for ThoughtWorks consultant roles",
    ],
    prepTip:
      "Refresh core coding problem-solving, unit testing habits, and collaborative agile product thinking.",
    programUrl: "https://www.thoughtworks.com/en-in/careers/vapasi",
  },
  {
    id: "goldman-returnship",
    company: "Goldman Sachs India",
    programName: "Returnship Program",
    category: "Consulting & Finance",
    eligibility: "2+ years career break",
    duration: "16 weeks (Paid Fellowship)",
    format: "16-Week Paid Cohort",
    locations: "Bengaluru · Hyderabad",
    roleTracks: ["Engineering", "Operations", "Risk & Compliance", "Corporate Treasury"],
    description:
      "Paid 16-week structured fellowship in Bengaluru and Hyderabad across Engineering, Operations, Risk, Quantitative Strategies, and Corporate Treasury.",
    highlights: [
      "Executive coaching and cohort networking sessions",
      "Live division placement across Engineering or Operations",
      "Designed specifically for mid-to-senior returning talent",
    ],
    prepTip:
      "Focus on analytical rigor, risk awareness, SLA accountability, and clear stakeholder communication.",
    programUrl: "https://www.goldmansachs.com/careers/professionals/returnship",
  },
];
