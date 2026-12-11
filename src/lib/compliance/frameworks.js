/**
 * Reference data for the two frameworks this workspace documents.
 *
 * These lists are working reference material so the registers can be mapped and
 * coverage can be counted. They are not legal or audit conclusions: the scope of
 * any examination, and which criteria or controls apply, is settled by the
 * auditor and the organisation's own risk assessment.
 *
 * SOC 2: 2017 Trust Services Criteria (with the 2022 points of focus).
 * ISO/IEC 27001:2022: management system clauses 4–10 and Annex A (93 controls).
 * ISO/IEC 42001:2023: AI management system clauses 4–10 and Annex A (38 controls).
 */

export const FRAMEWORKS = [
  {
    id: "soc2",
    label: "SOC 2",
    full: "SOC 2 Trust Services Criteria",
    basis: "AICPA 2017 Trust Services Criteria",
    unit: "criteria",
    note: "Security (common criteria) is the baseline. Availability, confidentiality, processing integrity and privacy are included only when the organisation commits to them.",
  },
  {
    id: "iso27001",
    label: "ISO/IEC 27001",
    full: "ISO/IEC 27001:2022",
    basis: "Clauses 4–10 and Annex A",
    unit: "requirements",
    note: "Certification covers the management system, not a checklist of controls. Annex A applicability is recorded in the Statement of Applicability.",
  },
  {
    id: "iso42001",
    label: "ISO/IEC 42001",
    full: "ISO/IEC 42001:2023",
    basis: "Clauses 4–10 and Annex A",
    unit: "requirements",
    note: "The AI management system. Annex A is a reference set of 38 AI controls selected through AI risk and impact assessment, and recorded in its own Statement of Applicability.",
  },
];

export const SOC2_GROUPS = [
  { key: "CC1", label: "Control environment", prefix: "CC1" },
  { key: "CC2", label: "Communication and information", prefix: "CC2" },
  { key: "CC3", label: "Risk assessment", prefix: "CC3" },
  { key: "CC4", label: "Monitoring activities", prefix: "CC4" },
  { key: "CC5", label: "Control activities", prefix: "CC5" },
  { key: "CC6", label: "Logical and physical access", prefix: "CC6" },
  { key: "CC7", label: "System operations", prefix: "CC7" },
  { key: "CC8", label: "Change management", prefix: "CC8" },
  { key: "CC9", label: "Risk mitigation", prefix: "CC9" },
  { key: "A1", label: "Availability", prefix: "A1" },
  { key: "C1", label: "Confidentiality", prefix: "C1" },
  { key: "PI1", label: "Processing integrity", prefix: "PI1" },
  { key: "P", label: "Privacy", prefix: "P" },
];

export const SOC2_CRITERIA = [
  { ref: "CC1.1", group: "CC1", title: "Demonstrates commitment to integrity and ethical values" },
  { ref: "CC1.2", group: "CC1", title: "Exercises oversight responsibility for internal control" },
  { ref: "CC1.3", group: "CC1", title: "Establishes structures, reporting lines, authority and responsibility" },
  { ref: "CC1.4", group: "CC1", title: "Commits to attract, develop and retain competent individuals" },
  { ref: "CC1.5", group: "CC1", title: "Holds individuals accountable for internal control responsibilities" },
  { ref: "CC2.1", group: "CC2", title: "Obtains or generates relevant, quality information" },
  { ref: "CC2.2", group: "CC2", title: "Communicates internal control information internally" },
  { ref: "CC2.3", group: "CC2", title: "Communicates with external parties" },
  { ref: "CC3.1", group: "CC3", title: "Specifies objectives with clarity sufficient to identify risks" },
  { ref: "CC3.2", group: "CC3", title: "Identifies and analyses risks to objectives" },
  { ref: "CC3.3", group: "CC3", title: "Considers the potential for fraud in assessing risk" },
  { ref: "CC3.4", group: "CC3", title: "Identifies and assesses changes that could affect internal control" },
  { ref: "CC4.1", group: "CC4", title: "Selects, develops and performs ongoing and separate evaluations" },
  { ref: "CC4.2", group: "CC4", title: "Evaluates and communicates control deficiencies" },
  { ref: "CC5.1", group: "CC5", title: "Selects and develops control activities that mitigate risks" },
  { ref: "CC5.2", group: "CC5", title: "Selects and develops general control activities over technology" },
  { ref: "CC5.3", group: "CC5", title: "Deploys control activities through policies and procedures" },
  { ref: "CC6.1", group: "CC6", title: "Implements logical access security over infrastructure and architecture" },
  { ref: "CC6.2", group: "CC6", title: "Registers and authorises new internal and external users" },
  { ref: "CC6.3", group: "CC6", title: "Authorises, modifies or removes access using least privilege" },
  { ref: "CC6.4", group: "CC6", title: "Restricts physical access to facilities and protected assets" },
  { ref: "CC6.5", group: "CC6", title: "Discontinues access upon termination or change of role" },
  { ref: "CC6.6", group: "CC6", title: "Protects against threats acting at the system boundary" },
  { ref: "CC6.7", group: "CC6", title: "Restricts transmission, movement and removal of information" },
  { ref: "CC6.8", group: "CC6", title: "Prevents or detects unauthorised or malicious software" },
  { ref: "CC7.1", group: "CC7", title: "Detects and monitors configuration changes and vulnerabilities" },
  { ref: "CC7.2", group: "CC7", title: "Monitors components for anomalies indicative of malicious acts" },
  { ref: "CC7.3", group: "CC7", title: "Evaluates security events to determine whether they are incidents" },
  { ref: "CC7.4", group: "CC7", title: "Responds to identified security incidents" },
  { ref: "CC7.5", group: "CC7", title: "Identifies and implements recovery activities after incidents" },
  { ref: "CC8.1", group: "CC8", title: "Authorises, tests and approves changes before implementation" },
  { ref: "CC9.1", group: "CC9", title: "Identifies and develops mitigation for business disruptions" },
  { ref: "CC9.2", group: "CC9", title: "Assesses and manages risks from vendors and business partners" },
  { ref: "A1.1", group: "A1", title: "Monitors capacity to meet demand" },
  { ref: "A1.2", group: "A1", title: "Maintains environmental protection, backup and recovery infrastructure" },
  { ref: "A1.3", group: "A1", title: "Tests recovery plan procedures" },
  { ref: "C1.1", group: "C1", title: "Identifies and maintains confidential information" },
  { ref: "C1.2", group: "C1", title: "Disposes of confidential information to meet objectives" },
  { ref: "PI1.1", group: "PI1", title: "Obtains or generates relevant, quality information about processing" },
  { ref: "PI1.2", group: "PI1", title: "Inputs are complete, accurate, timely and authorised" },
  { ref: "PI1.3", group: "PI1", title: "Processing is complete, accurate, timely and authorised" },
  { ref: "PI1.4", group: "PI1", title: "Outputs are complete, accurate and distributed to authorised parties" },
  { ref: "PI1.5", group: "PI1", title: "Stores inputs and outputs completely, accurately and timely" },
  { ref: "P1.1", group: "P", title: "Communicates notice of privacy practices" },
  { ref: "P2.1", group: "P", title: "Communicates and obtains consent for collection and use" },
  { ref: "P3.1", group: "P", title: "Collection of personal information is limited to what is needed" },
  { ref: "P4.1", group: "P", title: "Use, retention and disposal of personal information is limited" },
  { ref: "P5.1", group: "P", title: "Provides data subjects with access to their information" },
  { ref: "P6.1", group: "P", title: "Discloses personal information to third parties only with consent" },
  { ref: "P7.1", group: "P", title: "Collects and maintains accurate, complete personal information" },
  { ref: "P8.1", group: "P", title: "Monitors and enforces compliance with privacy commitments" },
];

export const ISO_THEMES = [
  { key: "management_system", label: "Management system", note: "Clauses 4–10 — how the ISMS itself is run" },
  { key: "organizational", label: "Organizational", note: "Annex A.5 — 37 controls" },
  { key: "people", label: "People", note: "Annex A.6 — 8 controls" },
  { key: "physical", label: "Physical", note: "Annex A.7 — 14 controls" },
  { key: "technological", label: "Technological", note: "Annex A.8 — 34 controls" },
];

export const ISO_CLAUSES = [
  { ref: "4.1", title: "Understanding the organisation and its context" },
  { ref: "4.2", title: "Understanding the needs and expectations of interested parties" },
  { ref: "4.3", title: "Determining the scope of the information security management system" },
  { ref: "4.4", title: "Information security management system" },
  { ref: "5.1", title: "Leadership and commitment" },
  { ref: "5.2", title: "Information security policy" },
  { ref: "5.3", title: "Organisational roles, responsibilities and authorities" },
  { ref: "6.1", title: "Actions to address risks and opportunities" },
  { ref: "6.2", title: "Information security objectives and planning to achieve them" },
  { ref: "6.3", title: "Planning of changes" },
  { ref: "7.1", title: "Resources" },
  { ref: "7.2", title: "Competence" },
  { ref: "7.3", title: "Awareness" },
  { ref: "7.4", title: "Communication" },
  { ref: "7.5", title: "Documented information" },
  { ref: "8.1", title: "Operational planning and control" },
  { ref: "8.2", title: "Information security risk assessment" },
  { ref: "8.3", title: "Information security risk treatment" },
  { ref: "9.1", title: "Monitoring, measurement, analysis and evaluation" },
  { ref: "9.2", title: "Internal audit" },
  { ref: "9.3", title: "Management review" },
  { ref: "10.1", title: "Continual improvement" },
  { ref: "10.2", title: "Nonconformity and corrective action" },
];

export const ISO_ANNEX_A = [
  { ref: "A.5.1", theme: "organizational", title: "Policies for information security" },
  { ref: "A.5.2", theme: "organizational", title: "Information security roles and responsibilities" },
  { ref: "A.5.3", theme: "organizational", title: "Segregation of duties" },
  { ref: "A.5.4", theme: "organizational", title: "Management responsibilities" },
  { ref: "A.5.5", theme: "organizational", title: "Contact with authorities" },
  { ref: "A.5.6", theme: "organizational", title: "Contact with special interest groups" },
  { ref: "A.5.7", theme: "organizational", title: "Threat intelligence" },
  { ref: "A.5.8", theme: "organizational", title: "Information security in project management" },
  { ref: "A.5.9", theme: "organizational", title: "Inventory of information and other associated assets" },
  { ref: "A.5.10", theme: "organizational", title: "Acceptable use of information and other associated assets" },
  { ref: "A.5.11", theme: "organizational", title: "Return of assets" },
  { ref: "A.5.12", theme: "organizational", title: "Classification of information" },
  { ref: "A.5.13", theme: "organizational", title: "Labelling of information" },
  { ref: "A.5.14", theme: "organizational", title: "Information transfer" },
  { ref: "A.5.15", theme: "organizational", title: "Access control" },
  { ref: "A.5.16", theme: "organizational", title: "Identity management" },
  { ref: "A.5.17", theme: "organizational", title: "Authentication information" },
  { ref: "A.5.18", theme: "organizational", title: "Access rights" },
  { ref: "A.5.19", theme: "organizational", title: "Information security in supplier relationships" },
  { ref: "A.5.20", theme: "organizational", title: "Addressing information security within supplier agreements" },
  { ref: "A.5.21", theme: "organizational", title: "Managing information security in the ICT supply chain" },
  { ref: "A.5.22", theme: "organizational", title: "Monitoring, review and change management of supplier services" },
  { ref: "A.5.23", theme: "organizational", title: "Information security for use of cloud services" },
  { ref: "A.5.24", theme: "organizational", title: "Incident management planning and preparation" },
  { ref: "A.5.25", theme: "organizational", title: "Assessment and decision on information security events" },
  { ref: "A.5.26", theme: "organizational", title: "Response to information security incidents" },
  { ref: "A.5.27", theme: "organizational", title: "Learning from information security incidents" },
  { ref: "A.5.28", theme: "organizational", title: "Collection of evidence" },
  { ref: "A.5.29", theme: "organizational", title: "Information security during disruption" },
  { ref: "A.5.30", theme: "organizational", title: "ICT readiness for business continuity" },
  { ref: "A.5.31", theme: "organizational", title: "Legal, statutory, regulatory and contractual requirements" },
  { ref: "A.5.32", theme: "organizational", title: "Intellectual property rights" },
  { ref: "A.5.33", theme: "organizational", title: "Protection of records" },
  { ref: "A.5.34", theme: "organizational", title: "Privacy and protection of personally identifiable information" },
  { ref: "A.5.35", theme: "organizational", title: "Independent review of information security" },
  { ref: "A.5.36", theme: "organizational", title: "Compliance with policies, rules and standards" },
  { ref: "A.5.37", theme: "organizational", title: "Documented operating procedures" },
  { ref: "A.6.1", theme: "people", title: "Screening" },
  { ref: "A.6.2", theme: "people", title: "Terms and conditions of employment" },
  { ref: "A.6.3", theme: "people", title: "Information security awareness, education and training" },
  { ref: "A.6.4", theme: "people", title: "Disciplinary process" },
  { ref: "A.6.5", theme: "people", title: "Responsibilities after termination or change of employment" },
  { ref: "A.6.6", theme: "people", title: "Confidentiality or non-disclosure agreements" },
  { ref: "A.6.7", theme: "people", title: "Remote working" },
  { ref: "A.6.8", theme: "people", title: "Information security event reporting" },
  { ref: "A.7.1", theme: "physical", title: "Physical security perimeters" },
  { ref: "A.7.2", theme: "physical", title: "Physical entry" },
  { ref: "A.7.3", theme: "physical", title: "Securing offices, rooms and facilities" },
  { ref: "A.7.4", theme: "physical", title: "Physical security monitoring" },
  { ref: "A.7.5", theme: "physical", title: "Protecting against physical and environmental threats" },
  { ref: "A.7.6", theme: "physical", title: "Working in secure areas" },
  { ref: "A.7.7", theme: "physical", title: "Clear desk and clear screen" },
  { ref: "A.7.8", theme: "physical", title: "Equipment siting and protection" },
  { ref: "A.7.9", theme: "physical", title: "Security of assets off-premises" },
  { ref: "A.7.10", theme: "physical", title: "Storage media" },
  { ref: "A.7.11", theme: "physical", title: "Supporting utilities" },
  { ref: "A.7.12", theme: "physical", title: "Cabling security" },
  { ref: "A.7.13", theme: "physical", title: "Equipment maintenance" },
  { ref: "A.7.14", theme: "physical", title: "Secure disposal or re-use of equipment" },
  { ref: "A.8.1", theme: "technological", title: "User endpoint devices" },
  { ref: "A.8.2", theme: "technological", title: "Privileged access rights" },
  { ref: "A.8.3", theme: "technological", title: "Information access restriction" },
  { ref: "A.8.4", theme: "technological", title: "Access to source code" },
  { ref: "A.8.5", theme: "technological", title: "Secure authentication" },
  { ref: "A.8.6", theme: "technological", title: "Capacity management" },
  { ref: "A.8.7", theme: "technological", title: "Protection against malware" },
  { ref: "A.8.8", theme: "technological", title: "Management of technical vulnerabilities" },
  { ref: "A.8.9", theme: "technological", title: "Configuration management" },
  { ref: "A.8.10", theme: "technological", title: "Information deletion" },
  { ref: "A.8.11", theme: "technological", title: "Data masking" },
  { ref: "A.8.12", theme: "technological", title: "Data leakage prevention" },
  { ref: "A.8.13", theme: "technological", title: "Information backup" },
  { ref: "A.8.14", theme: "technological", title: "Redundancy of information processing facilities" },
  { ref: "A.8.15", theme: "technological", title: "Logging" },
  { ref: "A.8.16", theme: "technological", title: "Monitoring activities" },
  { ref: "A.8.17", theme: "technological", title: "Clock synchronisation" },
  { ref: "A.8.18", theme: "technological", title: "Use of privileged utility programs" },
  { ref: "A.8.19", theme: "technological", title: "Installation of software on operational systems" },
  { ref: "A.8.20", theme: "technological", title: "Networks security" },
  { ref: "A.8.21", theme: "technological", title: "Security of network services" },
  { ref: "A.8.22", theme: "technological", title: "Segregation of networks" },
  { ref: "A.8.23", theme: "technological", title: "Web filtering" },
  { ref: "A.8.24", theme: "technological", title: "Use of cryptography" },
  { ref: "A.8.25", theme: "technological", title: "Secure development life cycle" },
  { ref: "A.8.26", theme: "technological", title: "Application security requirements" },
  { ref: "A.8.27", theme: "technological", title: "Secure system architecture and engineering principles" },
  { ref: "A.8.28", theme: "technological", title: "Secure coding" },
  { ref: "A.8.29", theme: "technological", title: "Security testing in development and acceptance" },
  { ref: "A.8.30", theme: "technological", title: "Outsourced development" },
  { ref: "A.8.31", theme: "technological", title: "Separation of development, test and production environments" },
  { ref: "A.8.32", theme: "technological", title: "Change management" },
  { ref: "A.8.33", theme: "technological", title: "Test information" },
  { ref: "A.8.34", theme: "technological", title: "Protection of information systems during audit testing" },
];

export const ISO42001_THEMES = [
  { key: "management_system", label: "Management system", note: "Clauses 4–10 — how the AIMS itself is run" },
  { key: "ai_policies", label: "Policies related to AI", note: "Annex A.2 — 3 controls" },
  { key: "ai_organization", label: "Internal organisation", note: "Annex A.3 — 2 controls" },
  { key: "ai_resources", label: "Resources for AI systems", note: "Annex A.4 — 5 controls" },
  { key: "ai_impact", label: "Assessing impacts of AI systems", note: "Annex A.5 — 4 controls" },
  { key: "ai_lifecycle", label: "AI system life cycle", note: "Annex A.6 — 9 controls" },
  { key: "ai_data", label: "Data for AI systems", note: "Annex A.7 — 5 controls" },
  { key: "ai_information", label: "Information for interested parties", note: "Annex A.8 — 4 controls" },
  { key: "ai_use", label: "Use of AI systems", note: "Annex A.9 — 3 controls" },
  { key: "ai_third_party", label: "Third-party and customer relationships", note: "Annex A.10 — 3 controls" },
];

export const ISO42001_CLAUSES = [
  { ref: "4.1", title: "Understanding the organisation and its context" },
  { ref: "4.2", title: "Understanding the needs and expectations of interested parties" },
  { ref: "4.3", title: "Determining the scope of the AI management system" },
  { ref: "4.4", title: "AI management system" },
  { ref: "5.1", title: "Leadership and commitment" },
  { ref: "5.2", title: "AI policy" },
  { ref: "5.3", title: "Roles, responsibilities and authorities" },
  { ref: "6.1", title: "Actions to address risks and opportunities" },
  { ref: "6.1.2", title: "AI risk assessment" },
  { ref: "6.1.3", title: "AI risk treatment" },
  { ref: "6.1.4", title: "AI system impact assessment" },
  { ref: "6.2", title: "AI objectives and planning to achieve them" },
  { ref: "6.3", title: "Planning of changes" },
  { ref: "7.1", title: "Resources" },
  { ref: "7.2", title: "Competence" },
  { ref: "7.3", title: "Awareness" },
  { ref: "7.4", title: "Communication" },
  { ref: "7.5", title: "Documented information" },
  { ref: "8.1", title: "Operational planning and control" },
  { ref: "8.2", title: "AI risk assessment" },
  { ref: "8.3", title: "AI risk treatment" },
  { ref: "8.4", title: "AI system impact assessment" },
  { ref: "9.1", title: "Monitoring, measurement, analysis and evaluation" },
  { ref: "9.2", title: "Internal audit" },
  { ref: "9.3", title: "Management review" },
  { ref: "10.1", title: "Continual improvement" },
  { ref: "10.2", title: "Nonconformity and corrective action" },
];

export const ISO42001_ANNEX_A = [
  { ref: "A.2.2", theme: "ai_policies", title: "AI policy" },
  { ref: "A.2.3", theme: "ai_policies", title: "Alignment with other organisational policies" },
  { ref: "A.2.4", theme: "ai_policies", title: "Review of the AI policy" },
  { ref: "A.3.2", theme: "ai_organization", title: "AI roles and responsibilities" },
  { ref: "A.3.3", theme: "ai_organization", title: "Reporting of concerns" },
  { ref: "A.4.2", theme: "ai_resources", title: "Resource documentation" },
  { ref: "A.4.3", theme: "ai_resources", title: "Data resources" },
  { ref: "A.4.4", theme: "ai_resources", title: "Tooling resources" },
  { ref: "A.4.5", theme: "ai_resources", title: "System and computing resources" },
  { ref: "A.4.6", theme: "ai_resources", title: "Human resources" },
  { ref: "A.5.2", theme: "ai_impact", title: "AI system impact assessment process" },
  { ref: "A.5.3", theme: "ai_impact", title: "Documentation of AI system impact assessments" },
  { ref: "A.5.4", theme: "ai_impact", title: "Assessing AI system impact on individuals or groups" },
  { ref: "A.5.5", theme: "ai_impact", title: "Assessing societal impacts of AI systems" },
  { ref: "A.6.1.2", theme: "ai_lifecycle", title: "Objectives for responsible development of AI systems" },
  { ref: "A.6.1.3", theme: "ai_lifecycle", title: "Processes for responsible AI system design and development" },
  { ref: "A.6.2.2", theme: "ai_lifecycle", title: "AI system requirements and specification" },
  { ref: "A.6.2.3", theme: "ai_lifecycle", title: "Documentation of AI system design and development" },
  { ref: "A.6.2.4", theme: "ai_lifecycle", title: "AI system verification and validation" },
  { ref: "A.6.2.5", theme: "ai_lifecycle", title: "AI system deployment" },
  { ref: "A.6.2.6", theme: "ai_lifecycle", title: "AI system operation and monitoring" },
  { ref: "A.6.2.7", theme: "ai_lifecycle", title: "AI system technical documentation" },
  { ref: "A.6.2.8", theme: "ai_lifecycle", title: "AI system recording of event logs" },
  { ref: "A.7.2", theme: "ai_data", title: "Data for development and enhancement of AI systems" },
  { ref: "A.7.3", theme: "ai_data", title: "Acquisition of data" },
  { ref: "A.7.4", theme: "ai_data", title: "Quality of data for AI systems" },
  { ref: "A.7.5", theme: "ai_data", title: "Data provenance" },
  { ref: "A.7.6", theme: "ai_data", title: "Data preparation" },
  { ref: "A.8.2", theme: "ai_information", title: "System documentation and information for users" },
  { ref: "A.8.3", theme: "ai_information", title: "External reporting" },
  { ref: "A.8.4", theme: "ai_information", title: "Communication of incidents" },
  { ref: "A.8.5", theme: "ai_information", title: "Information for interested parties" },
  { ref: "A.9.2", theme: "ai_use", title: "Processes for responsible use of AI systems" },
  { ref: "A.9.3", theme: "ai_use", title: "Objectives for responsible use of AI systems" },
  { ref: "A.9.4", theme: "ai_use", title: "Intended use of the AI system" },
  { ref: "A.10.2", theme: "ai_third_party", title: "Allocating responsibilities" },
  { ref: "A.10.3", theme: "ai_third_party", title: "Suppliers" },
  { ref: "A.10.4", theme: "ai_third_party", title: "Customers" },
];

export const CONTROL_DOMAINS = [
  { value: "governance", label: "Governance and risk" },
  { value: "access", label: "Access control" },
  { value: "change", label: "Change and development" },
  { value: "operations", label: "Operations and monitoring" },
  { value: "incident", label: "Incident response" },
  { value: "vendor", label: "Vendors and suppliers" },
  { value: "people", label: "People and training" },
  { value: "data_protection", label: "Data protection and privacy" },
  { value: "resilience", label: "Resilience and continuity" },
  { value: "ai_governance", label: "AI governance" },
  { value: "physical", label: "Physical and environmental" },
];

export const IMPLEMENTATION_STATUSES = [
  { value: "not_started", label: "Not started" },
  { value: "in_design", label: "In design" },
  { value: "implemented", label: "Implemented" },
  { value: "operating", label: "Operating" },
  { value: "verified", label: "Verified" },
  { value: "not_applicable", label: "Not applicable" },
];

export const VERIFICATION_STATUSES = [
  { value: "unverified", label: "Unverified" },
  { value: "owner_confirmed", label: "Owner confirmed" },
  { value: "auditor_reviewed", label: "Auditor reviewed" },
];

export const REVIEW_CADENCES = [
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "semiannual", label: "Twice a year" },
  { value: "annual", label: "Annually" },
];

export const EVIDENCE_TYPES = [
  { value: "operating_record", label: "Operating record" },
  { value: "configuration_export", label: "Configuration export" },
  { value: "approval_record", label: "Approval record" },
  { value: "log_export", label: "Log export" },
  { value: "scan_output", label: "Scan output" },
  { value: "screenshot", label: "Screenshot" },
  { value: "meeting_minutes", label: "Meeting minutes" },
  { value: "report", label: "Report" },
  { value: "platform_documentation", label: "Platform documentation" },
  { value: "vendor_attestation", label: "Vendor attestation" },
  { value: "policy_statement", label: "Policy statement" },
];

export const EVIDENCE_SOURCES = [
  { value: "app", label: "Curiosity Led app" },
  { value: "base44_platform", label: "Base44 platform" },
  { value: "third_party_vendor", label: "Third-party vendor" },
  { value: "manual", label: "Manual record" },
];

export const EVIDENCE_VERIFICATION = [
  { value: "unverified", label: "Unverified" },
  { value: "verified", label: "Verified" },
  { value: "rejected", label: "Rejected" },
];

export const GAP_SEVERITIES = [
  { value: "critical", label: "Critical" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

export const POLICY_STATUSES = [
  { value: "draft", label: "Draft" },
  { value: "in_review", label: "In review" },
  { value: "approved", label: "Approved" },
  { value: "retired", label: "Retired" },
];

export function soc2Criterion(ref) {
  return SOC2_CRITERIA.find((c) => c.ref === ref) || null;
}

export function isoEntry(ref) {
  return ISO_ANNEX_A.find((c) => c.ref === ref) || ISO_CLAUSES.find((c) => c.ref === ref) || null;
}

export function iso42001Entry(ref) {
  return (
    ISO42001_ANNEX_A.find((c) => c.ref === ref) ||
    ISO42001_CLAUSES.find((c) => c.ref === ref) ||
    null
  );
}

/**
 * The two ISO standards each carry their own Statement of Applicability: a
 * clause and an Annex A control can share a reference, so the two lists are
 * kept apart and every line records which standard it belongs to.
 */
export const SOA_STANDARDS = [
  {
    id: "iso27001",
    label: "ISO/IEC 27001:2022",
    short: "ISO/IEC 27001",
    clauses: ISO_CLAUSES,
    annex: ISO_ANNEX_A,
    themes: ISO_THEMES,
    blurb: "93 Annex A controls and 23 management-system clauses.",
  },
  {
    id: "iso42001",
    label: "ISO/IEC 42001:2023",
    short: "ISO/IEC 42001",
    clauses: ISO42001_CLAUSES,
    annex: ISO42001_ANNEX_A,
    themes: ISO42001_THEMES,
    blurb: "38 AI controls and 27 management-system clauses.",
  },
];