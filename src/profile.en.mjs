// English version of the page (site/en.html). Only what the page displays is
// translated here; everything else comes from src/profile.mjs, which stays the
// single source for site/content.json - the agent reads French content and
// answers in the visitor's language.
//
// After editing this file, run `make build` and commit site/en.html.

import fr from "./profile.mjs";

const PROJECT_SUMMARIES = {
  "rr-djuikoo.com": "This portfolio and its interactive AI assistant.",
  MyAm: "Mobile app for scanning products and spotting allergens.",
  "TSP Solver": "Experimental program solving the traveling salesman problem.",
};

function translatedSummary(project) {
  const summary = PROJECT_SUMMARIES[project.name];
  if (!summary) throw new Error(`profile.en.mjs: no English summary for project "${project.name}"`);
  return summary;
}

export default {
  ...fr,

  meta: {
    ...fr.meta,
    lang: "en",
    locale: "en_CA",
    path: "/en.html",
    title: "Roger Djuikoo | Portfolio",
    description: "Portfolio of Roger Djuikoo, computer science student at UQAM.",
    imageAlt: "Roger Djuikoo, computer science student at UQAM",
  },

  identity: { ...fr.identity, title: "Computer science student at UQAM" },

  about: {
    ...fr.about,
    tagline: "Computer science student at UQAM",
    intro: [
      "Hi, I'm Roger. Welcome to my portfolio. Just to the right, you've got Wags 😉, my assistant on the platform. If you want to know more about a project or a detail of my background, ask Wags: it can probably answer you.",
      "What do I do? I work on software, simple as that. Lately, I've been especially interested in CI/CD pipeline security, deploying on AWS, building AI agents and, more and more, containerization.",
      "And outside of computing? My life is pretty boring. I do a bit more computing (mostly tech events), the gym and Brazilian jiu-jitsu.",
    ],
  },

  projects: fr.projects.map((project) => ({ ...project, summary: translatedSummary(project) })),

  education: [
    {
      ...fr.education[0],
      degree: "Bachelor's in Computer Science and Software Engineering",
      dates: "January 2025 – August 2027",
    },
  ],

  experience: [
    {
      ...fr.experience[0],
      role: "EDM & CNC Operator",
      dates: "January 2022 – December 2024",
      descriptions: [
        "Reading and interpreting technical drawings to produce precision parts.",
        "Machining precision parts on CNC and EDM machines.",
        "Calculating dimensional tolerances and inspecting the quality of machined parts.",
        "Preventive maintenance and upkeep of production equipment.",
      ],
    },
  ],

  certifications: [
    { ...fr.certifications[0], date: "July 2026" },
    { ...fr.certifications[1], date: "June 2026" },
  ],

  chat: {
    ...fr.chat,
    welcome: ["Hi, I'm Wags.\nThe virtual assistant in charge of this portfolio. How can I help you today?"],
    placeholder: "Ask Wags a question...",
  },

  ui: {
    skipLink: "Skip to content",
    navLabel: "Sections",
    logoAlt: "Roger Djuikoo, back to top",
    nav: {
      about: "About",
      projects: "Projects",
      education: "Education",
      experience: "Experience",
      certifications: "Certifications",
    },
    langLabel: "Language",
    frCurrent: "false",
    enCurrent: "page",
    contact: "Contact me",
    copyEmail: "Copy email",
    copied: "Copied ✓",
    copiedStatus: "Email address copied",
    chatTitle: "Wags · Live assistant",
    online: "Online",
    chatClose: "Close the conversation",
    chatLog: "Conversation with Wags",
    chatInput: "Your message",
    chatSend: "Send",
    chatPill: "Wags · AI",
  },
};
