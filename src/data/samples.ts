export interface SampleScenario {
  id: string;
  label: string;
  transitionNote: string;
  resumeText: string;
  jobDescriptionText: string;
}

export const SAMPLE_SCENARIOS: SampleScenario[] = [
  {
    id: 'recruitment-to-ops',
    label: 'Recruitment Lead to Operations Analyst',
    transitionNote: 'Industry transition mapping KPI tracking, Excel reporting, and workflow coordination.',
    resumeText: `MAYA PATEL
Chicago, IL | maya.patel@email.com | (312) 555-0194 | linkedin.com/in/mayapatel

SUMMARY
Recruitment Team Leader with 5 years of experience running high-volume hiring pipelines, tracking weekly conversion metrics, and coordinating with department managers.

EXPERIENCE
Recruitment Team Leader — Northstar Staffing Group, Chicago, IL (Mar 2022 – Present)
- Managed daily activities for a 6-person recruiting pod and assigned weekly candidate sourcing targets.
- Prepared weekly Excel reports tracking application-to-interview conversion rates and time-to-fill across 14 client accounts.
- Identified bottlenecks in client interview scheduling and documented a standard intake checklist for hiring managers.
- Coached junior recruiters on screening rubrics and structured candidate scorecards.

Senior Technical Recruiter — Northstar Staffing Group, Chicago, IL (Jun 2020 – Feb 2022)
- Screened candidates, coordinated multi-round interview panels, and maintained accurate records in Greenhouse ATS.
- Worked with finance and HR partners to verify offer approvals and start-date readiness.

PROJECTS
Hiring Funnel Tracker (Internal Workbook)
- Built a multi-tab Excel workbook with pivot tables and VLOOKUP formulas to compare recruiter activity against monthly placement goals.

EDUCATION
B.S. in Business Administration — University of Illinois Chicago (2019)`,
    jobDescriptionText: `Operations Analyst — Meridian Logistics Tech
Location: Chicago, IL (Hybrid)

About the Role
We are seeking an Operations Analyst to monitor daily operational KPIs, standardize internal workflows, and surface root-cause insights across dispatch and customer onboarding teams.

Required Qualifications & Skills
- 3+ years in business operations, analytics, or process-driven coordination roles
- Strong proficiency in Microsoft Excel (pivot tables, lookups, data validation)
- Experience preparing recurring operational performance reports for stakeholders
- Ability to document standard operating procedures (SOPs) and identify workflow bottlenecks
- Strong cross-functional stakeholder communication and coordination skills

Preferred Skills
- Familiarity with SQL for querying relational operational datasets
- Experience building dashboards in Power BI or Tableau
- Root-cause analysis for SLA delays or process errors`,
  },
  {
    id: 'teacher-to-data',
    label: 'Math Teacher to Product Data Analyst',
    transitionNote: 'Career transition highlighting statistical analysis, spreadsheet modeling, and stakeholder communication.',
    resumeText: `DAVID CHEN
Austin, TX | david.chen@email.com | (512) 555-0148 | github.com/dchen-analytics

SUMMARY
High school Mathematics Department Chair with 6 years of experience designing quantitative assessments, analyzing student performance cohorts, and mentoring faculty.

EXPERIENCE
Mathematics Department Chair — Oakridge High School, Austin, TX (Aug 2021 – Present)
- Analyzed quarterly assessment scores across 480 students in Excel to identify curriculum topics with high error rates.
- Presented cohort trend summaries to school leadership and adjusted instructional pacing plans each semester.
- Created standardized grading rubrics and led weekly data review sessions for 8 math teachers.

AP Statistics & Algebra Teacher — Oakridge High School, Austin, TX (Aug 2019 – Jul 2021)
- Taught hypothesis testing, regression, probability distributions, and experimental design.
- Built automated Google Sheets gradebooks to flag students falling behind attendance and quiz benchmarks.

PROJECTS
Student Attendance & Score Correlation Study (Personal Project)
- Cleaned 3 years of anonymized CSV grade records using Python (pandas) and ran linear regression checks to measure attendance impact.

EDUCATION
M.Ed. in Curriculum & Quantitative Assessment — University of Texas at Austin (2021)
B.S. in Mathematics — Texas A&M University (2019)`,
    jobDescriptionText: `Junior Product Data Analyst — ClearPath EdTech
Location: Austin, TX

Responsibilities
- Analyze user engagement, lesson completion, and assessment accuracy datasets to support product managers
- Build and maintain recurring performance reports and cohort analyses
- Design clear metric definitions and collaborate with curriculum and engineering teams
- Summarize findings in written memos and visual charts for non-technical stakeholders

Requirements
- Bachelor's degree in Mathematics, Statistics, Economics, or a related quantitative field
- Hands-on experience with spreadsheet analysis (Excel or Google Sheets)
- Proficiency in SQL for extracting cohort data
- Familiarity with Python (pandas) or R for exploratory analysis
- Strong statistical reasoning (regression, A/B testing, significance)

Nice to Have
- Experience in education technology or learning analytics
- Exposure to Looker, Tableau, or Amplitude`,
  },
  {
    id: 'cs-to-implementation',
    label: 'Customer Success to Technical Implementation',
    transitionNote: 'Role transition connecting client onboarding, API troubleshooting, and process documentation.',
    resumeText: `ELENA ROSTOVA
Seattle, WA | elena.rostova@email.com | (206) 555-0172

SUMMARY
Senior Customer Success Manager specializing in B2B SaaS onboarding, account configuration, and post-launch adoption reviews.

EXPERIENCE
Senior Customer Success Manager — VerveCloud Software, Seattle, WA (Jan 2022 – Present)
- Managed onboarding for 35 mid-market SaaS accounts, guiding IT and operations leads through workspace setup and user permissions.
- Investigated customer data import failures in CSV templates and worked with support engineers to resolve formatting bugs.
- Wrote customer-facing setup guides and updated internal onboarding playbooks in Notion.

Customer Success Specialist — VerveCloud Software, Seattle, WA (May 2020 – Dec 2021)
- Conducted weekly training webinars for new client admins and tracked 90-day product adoption milestones in Salesforce.

EDUCATION
B.A. in Communications — University of Washington (2019)`,
    jobDescriptionText: `Technical Implementation Specialist — LedgerFlow Systems
Location: Seattle, WA (Remote Friendly)

What You'll Do
- Lead end-to-end technical onboarding for enterprise finance and operations clients
- Troubleshoot CSV/JSON data migrations, webhook configurations, and SSO permission mappings
- Partner with solutions engineers on escalation triage and root-cause documentation
- Maintain clear implementation runbooks and client configuration checklists

Required Skills
- 3+ years in SaaS onboarding, customer success, or implementation management
- Experience troubleshooting customer data imports (CSV) and configuration issues
- Ability to write crisp technical documentation and client-facing playbooks
- Strong project coordination with both business admins and engineering teams

Preferred Skills
- Familiarity with REST APIs, Postman, or JSON payloads
- Experience with SQL queries for validating migrated records
- Knowledge of SSO (SAML/Okta) setup workflows`,
  },
];
