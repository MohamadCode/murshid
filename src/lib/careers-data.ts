// Career paths used by the career-readiness bot, CV gap analysis and course recommendations.
export interface CareerPath {
  ar: string;
  en: string;
  skills: string[];
  courses: string[];
  certifications: string[];
  projects: { ar: string; en: string }[];
}

export const CAREER_PATHS: Record<string, CareerPath> = {
  "Data Analyst": {
    ar: "محلل بيانات",
    en: "Data Analyst",
    skills: ["SQL", "Python", "Excel", "Power BI", "Data visualization", "Statistics", "Communication"],
    courses: ["CS210", "CS330", "STAT101", "IS310"],
    certifications: ["Microsoft Power BI Data Analyst (PL-300)", "Google Data Analytics Certificate"],
    projects: [
      { ar: "لوحة معلومات لتحليل بيانات مبيعات حقيقية مفتوحة المصدر", en: "Sales analytics dashboard on an open dataset" },
      { ar: "تحليل استبيان طلابي وعرض النتائج بقصة بيانات", en: "Student survey analysis told as a data story" },
    ],
  },
  "Software Engineer": {
    ar: "مهندس برمجيات",
    en: "Software Engineer",
    skills: ["Java", "Python", "JavaScript", "Git", "Data structures", "Algorithms", "SQL", "Agile"],
    courses: ["CS201", "CS220", "CS240", "CS310"],
    certifications: ["AWS Certified Developer – Associate", "Oracle Java SE Certification"],
    projects: [
      { ar: "تطبيق ويب متكامل مع قاعدة بيانات ونظام دخول", en: "Full-stack web app with auth and database" },
      { ar: "المساهمة في مشروع مفتوح المصدر", en: "Open-source contribution" },
    ],
  },
  "Cybersecurity Analyst": {
    ar: "محلل أمن سيبراني",
    en: "Cybersecurity Analyst",
    skills: ["Cybersecurity", "Linux", "Networking", "Python", "Cryptography", "Penetration testing"],
    courses: ["CS250", "CS320", "CS390", "CS230"],
    certifications: ["CompTIA Security+", "Cisco CCNA"],
    projects: [
      { ar: "مختبر منزلي لمراقبة الشبكة وكشف التسلل", en: "Home lab for network monitoring and intrusion detection" },
      { ar: "المشاركة في مسابقات CTF", en: "Participate in CTF competitions" },
    ],
  },
  "AI Engineer": {
    ar: "مهندس ذكاء اصطناعي",
    en: "AI Engineer",
    skills: ["Python", "Machine learning", "Deep learning", "Linear algebra", "Statistics", "NLP", "LLMs"],
    courses: ["CS301", "CS302", "CS370", "CS380", "MATH201"],
    certifications: ["TensorFlow Developer Certificate", "AWS Certified Machine Learning"],
    projects: [
      { ar: "مساعد ذكي يعتمد على نموذج لغوي مع بحث في المستندات (RAG)", en: "LLM assistant with document retrieval (RAG)" },
      { ar: "نموذج تصنيف صور لمشكلة محلية", en: "Image classifier for a local problem" },
    ],
  },
  "UX Designer": {
    ar: "مصمم تجربة مستخدم",
    en: "UX Designer",
    skills: ["UX", "Accessibility", "Figma", "User research", "Communication", "JavaScript"],
    courses: ["CS360", "CS310", "CS340"],
    certifications: ["Google UX Design Certificate"],
    projects: [
      { ar: "إعادة تصميم خدمة جامعية مع اختبار مستخدمين", en: "Redesign a university service with user testing" },
    ],
  },
  "Product Manager": {
    ar: "مدير منتج",
    en: "Product Manager",
    skills: ["Communication", "Leadership", "Agile", "Data visualization", "UX", "Excel"],
    courses: ["CS240", "MGT320", "CS360"],
    certifications: ["Professional Scrum Product Owner (PSPO I)"],
    projects: [{ ar: "إدارة مشروع طلابي من الفكرة حتى الإطلاق", en: "Lead a student product from idea to launch" }],
  },
  "Cloud Engineer": {
    ar: "مهندس حوسبة سحابية",
    en: "Cloud Engineer",
    skills: ["Linux", "Docker", "Cloud", "Networking", "Python", "Git"],
    courses: ["CS230", "CS250", "CS350"],
    certifications: ["AWS Certified Solutions Architect – Associate", "Microsoft Azure Fundamentals (AZ-900)"],
    projects: [{ ar: "نشر تطبيق على السحابة مع CI/CD", en: "Deploy an app to the cloud with CI/CD" }],
  },
};
