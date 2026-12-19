/* ==========================================================================
   Accreditation Management Portal - LocalStorage Persistence & Seed Data
   ========================================================================== */

(function (global) {
  'use strict';

  var STORAGE_KEY = 'acbsp_accreditation_portal_v1';

  var WORKFLOW_STAGES = [
    'Draft',
    'Submitted',
    'Admin Verification',
    'Payment Pending',
    'Payment Completed',
    'Self-Assessment',
    'Documentation Review',
    'Panel Review',
    'Site Inspection',
    'Final Evaluation',
    'Approved',
    'Rejected'
  ];

  function buildStandardCriteria(fwId) {
    var standards = [
      { id: 'STD-1', code: 'STD-1', order: 1, name: 'Leadership', weightage: 15, description: 'Examines how senior leaders guide and sustain the institution, governance integrity, ethical practices, and social responsibility.' },
      { id: 'STD-2', code: 'STD-2', order: 2, name: 'Strategic Planning', weightage: 15, description: 'Examines how the institution sets strategic directions, develops action plans, allocates resources, and tracks strategic performance.' },
      { id: 'STD-3', code: 'STD-3', order: 3, name: 'Student and Stakeholder Focus', weightage: 15, description: 'Examines how the institution determines requirements, builds relationships, and measures satisfaction of students and key stakeholders.' },
      { id: 'STD-4', code: 'STD-4', order: 4, name: 'Measurement, Analysis and Knowledge Management', weightage: 10, description: 'Examines how the institution selects, gathers, analyzes, and improves student learning and institutional performance data.' },
      { id: 'STD-5', code: 'STD-5', order: 5, name: 'Faculty and Staff Focus', weightage: 15, description: 'Examines faculty credentials, deployment, professional development, workload balance, and supportive academic work environment.' },
      { id: 'STD-6', code: 'STD-6', order: 6, name: 'Educational and Business Process Management', weightage: 15, description: 'Examines curriculum design, instructional delivery, academic support processes, and operational effectiveness.' },
      { id: 'STD-7', code: 'STD-7', order: 7, name: 'Organizational Performance Results', weightage: 15, description: 'Examines student learning outcomes, stakeholder satisfaction, financial sustainability, and operational performance results.' }
    ];

    var criteriaTemplates = [
      // Standard 1: Leadership
      {
        standardId: 'STD-1', code: '1.1', name: 'Governance & Senior Leadership Structure',
        description: 'Senior leaders set institutional vision, values, and mission while maintaining transparent governance accountability.',
        guidelines: 'Verify formal governance charter, board oversight minutes, and clearly defined executive responsibilities.',
        requiredEvidence: ['Organization Chart.pdf', 'Governing Council Minutes.pdf'],
        maxScore: 100, weightage: 35, mandatory: true, applicableTypes: ['All'],
        scoringRules: '0-49: Ad-hoc governance; 50-74: Documented structure with partial oversight; 75-89: Consistent executive oversight; 90-100: Exemplary mission-driven governance.',
        subCriteria: ['1.1.a Mission & Vision Alignment', '1.1.b Governing Board Independence & Charter']
      },
      {
        standardId: 'STD-1', code: '1.2', name: 'Ethical Conduct, Legal Compliance & Public Responsibility',
        description: 'The business unit enforces academic integrity, ethical leadership standards, and regulatory compliance.',
        guidelines: 'Check conflict-of-interest policies, ethics code dissemination, and compliance audit records.',
        requiredEvidence: ['Leadership Policy.pdf', 'Ethics & Compliance Code.pdf'],
        maxScore: 100, weightage: 35, mandatory: true, applicableTypes: ['All'],
        scoringRules: 'Must demonstrate active ethics monitoring, annual disclosures, and zero unresolved compliance breaches.',
        subCriteria: ['1.2.a Academic Integrity Framework', '1.2.b Regulatory & Community Accountability']
      },
      {
        standardId: 'STD-1', code: '1.3', name: 'Leadership Communication & Quality Culture',
        description: 'Leaders communicate strategic priorities across faculty, staff, and students to foster continuous quality improvement.',
        guidelines: 'Review town hall communications, committee structures, and leadership effectiveness evaluations.',
        requiredEvidence: ['Leadership Communication Plan.pdf'],
        maxScore: 100, weightage: 30, mandatory: false, applicableTypes: ['Business School', 'University Business College', 'Management Institute'],
        scoringRules: 'Evaluate frequency and clarity of leadership feedback loops and faculty participation in governance.',
        subCriteria: ['1.3.a Participatory Decision-Making', '1.3.b Continuous Improvement Sponsorship']
      },

      // Standard 2: Strategic Planning
      {
        standardId: 'STD-2', code: '2.1', name: 'Strategic Plan Formulation & Stakeholder Input',
        description: 'A structured multi-year strategic planning process incorporates market trends, advisory board input, and institutional strengths.',
        guidelines: 'Examine environmental scan methodology, SWOT analysis, and stakeholder participation logs.',
        requiredEvidence: ['Strategic Plan 2025-2030.pdf'],
        maxScore: 100, weightage: 40, mandatory: true, applicableTypes: ['All'],
        scoringRules: 'Full marks require measurable 3-5 year strategic objectives linked directly to institutional mission.',
        subCriteria: ['2.1.a Environmental Scanning & Benchmarking', '2.1.b Advisory Council Strategic Input']
      },
      {
        standardId: 'STD-2', code: '2.2', name: 'Action Plan Deployment & Resource Allocation',
        description: 'Strategic objectives are translated into annual departmental action plans backed by dedicated budgets.',
        guidelines: 'Verify alignment between strategic KPIs and annual operating/capital budget allocations.',
        requiredEvidence: ['Annual Action Plan & Budget.xlsx'],
        maxScore: 100, weightage: 35, mandatory: true, applicableTypes: ['All'],
        scoringRules: 'Assess clarity of milestones, owner assignments, and budget linkage.',
        subCriteria: ['2.2.a Departmental Operational Plans', '2.2.b Financial & Human Resource Alignment']
      },
      {
        standardId: 'STD-2', code: '2.3', name: 'Strategic Performance Tracking & Plan Adaptation',
        description: 'Progress toward strategic targets is reviewed semi-annually with corrective actions when variances arise.',
        guidelines: 'Inspect balanced scorecard reviews, strategic KPI dashboards, and plan revision records.',
        requiredEvidence: ['Strategic KPI Review.pdf'],
        maxScore: 100, weightage: 25, mandatory: false, applicableTypes: ['All'],
        scoringRules: 'Score based on cadence of strategic reviews and documented course-corrections.',
        subCriteria: ['2.3.a KPI Dashboard Monitoring', '2.3.b Mid-Cycle Strategic Adjustments']
      },

      // Standard 3: Student and Stakeholder Focus
      {
        standardId: 'STD-3', code: '3.1', name: 'Student Segment Identification & Recruitment',
        description: 'The institution identifies target student demographics, admission criteria, and career pathway needs.',
        guidelines: 'Review admissions policies, enrollment projections, and employer alignment.',
        requiredEvidence: ['Admissions & Enrollment Policy.pdf'],
        maxScore: 100, weightage: 35, mandatory: true, applicableTypes: ['All'],
        scoringRules: 'Evaluate transparency of admission standards and alignment with program rigor.',
        subCriteria: ['3.1.a Target Learner Profiling', '3.1.b Fair & Transparent Admissions']
      },
      {
        standardId: 'STD-3', code: '3.2', name: 'Student Advising, Career Services & Support',
        description: 'Comprehensive academic advising, mentoring, internship placement, and student support services are accessible.',
        guidelines: 'Check advising ratios, career placement statistics, and alumni mentoring programs.',
        requiredEvidence: ['Student Advising Handbook.pdf', 'Career Placement Report.pdf'],
        maxScore: 100, weightage: 35, mandatory: true, applicableTypes: ['All'],
        scoringRules: 'Assess accessibility, responsiveness, and documented student retention interventions.',
        subCriteria: ['3.2.a Academic & Career Counseling', '3.2.b Grievance & Support Mechanisms']
      },
      {
        standardId: 'STD-3', code: '3.3', name: 'Stakeholder Satisfaction & Relationship Management',
        description: 'Systematic surveys and advisory engagements measure student, alumni, and employer satisfaction.',
        guidelines: 'Analyze longitudinal survey response rates, trend data, and action taken on feedback.',
        requiredEvidence: ['Student Satisfaction Survey.xlsx'],
        maxScore: 100, weightage: 30, mandatory: true, applicableTypes: ['All'],
        scoringRules: 'Requires multi-year satisfaction tracking and closed-loop improvement actions.',
        subCriteria: ['3.3.a Student & Alumni Survey Cycles', '3.3.b Employer Advisory Partnerships']
      },

      // Standard 4: Measurement, Analysis and Knowledge Management
      {
        standardId: 'STD-4', code: '4.1', name: 'Student Learning Outcomes Assessment System',
        description: 'Direct and indirect assessment methods systematically evaluate program-level student learning outcomes (SLOs).',
        guidelines: 'Review assessment rubrics, Peregrine/ETS or capstone exam results, and closing-the-loop reports.',
        requiredEvidence: ['Assurance of Learning Report.pdf', 'Assessment Outcomes Deck.pptx'],
        maxScore: 100, weightage: 45, mandatory: true, applicableTypes: ['All'],
        scoringRules: 'Must demonstrate both direct and indirect measures per degree program with benchmark comparisons.',
        subCriteria: ['4.1.a Direct Assessment Instruments', '4.1.b Indirect & Capstone Measures']
      },
      {
        standardId: 'STD-4', code: '4.2', name: 'Institutional Data Integrity & Analytics',
        description: 'Reliable academic and operational data systems support timely decision-making across departments.',
        guidelines: 'Inspect ERP/LMS data governance, data security policies, and dashboard reporting.',
        requiredEvidence: ['Data Governance & IT Policy.pdf'],
        maxScore: 100, weightage: 30, mandatory: true, applicableTypes: ['All'],
        scoringRules: 'Verify accuracy, security, and accessibility of institutional performance analytics.',
        subCriteria: ['4.2.a Data Accuracy & Privacy Controls', '4.2.b Comparative Benchmarking']
      },
      {
        standardId: 'STD-4', code: '4.3', name: 'Organizational Knowledge Sharing & Best Practices',
        description: 'Institutional knowledge, teaching innovations, and assessment insights are captured and shared.',
        guidelines: 'Check faculty repositories, curriculum review minutes, and knowledge transfer practices.',
        requiredEvidence: ['Knowledge Management Log.pdf'],
        maxScore: 100, weightage: 25, mandatory: false, applicableTypes: ['All'],
        scoringRules: 'Evaluate adoption of shared instructional templates and cross-department learnings.',
        subCriteria: ['4.3.a Faculty Teaching Repository', '4.3.b Cross-Program Best Practice Exchange']
      },

      // Standard 5: Faculty and Staff Focus
      {
        standardId: 'STD-5', code: '5.1', name: 'Faculty Qualifications & Academic Credentials (PQ/AQ)',
        description: 'Faculty meet ACBSP doctoral/academic and professional qualification ratios across all program levels.',
        guidelines: 'Audit faculty roster, transcripts, scholarly activity, and professional certifications.',
        requiredEvidence: ['Faculty Qualification Matrix.xlsx'],
        maxScore: 100, weightage: 40, mandatory: true, applicableTypes: ['All'],
        scoringRules: 'At least 80% total qualified coverage and >=40% doctorally/academically qualified in UG; >=70% in MBA.',
        subCriteria: ['5.1.a Doctoral & Scholarly Coverage', '5.1.b Professional Qualification Verification']
      },
      {
        standardId: 'STD-5', code: '5.2', name: 'Faculty Workload, Evaluation & Development',
        description: 'Balanced teaching, scholarship, and service workloads are supported by structured annual evaluations and PD funding.',
        guidelines: 'Examine workload policy, faculty appraisal templates, and funded conference/research records.',
        requiredEvidence: ['Faculty Development & Workload Policy.pdf'],
        maxScore: 100, weightage: 35, mandatory: true, applicableTypes: ['All'],
        scoringRules: 'Assess equitable teaching loads and evidence of funded professional development.',
        subCriteria: ['5.2.a Teaching Load & Research Balance', '5.2.b Annual Appraisal & Mentoring']
      },
      {
        standardId: 'STD-5', code: '5.3', name: 'Staff Engagement, Diversity & Workplace Climate',
        description: 'Inclusive hiring, fair compensation, and supportive working conditions foster faculty and staff retention.',
        guidelines: 'Review faculty turnover metrics, climate surveys, and diversity/equity initiatives.',
        requiredEvidence: ['HR Climate & Retention Summary.pdf'],
        maxScore: 100, weightage: 25, mandatory: false, applicableTypes: ['All'],
        scoringRules: 'Compare retention benchmarks and climate survey trends over 3 years.',
        subCriteria: ['5.3.a Retention & Succession Planning', '5.3.b Inclusive Workplace Policies']
      },

      // Standard 6: Educational and Business Process Management
      {
        standardId: 'STD-6', code: '6.1', name: 'Curriculum Design, CPC Coverage & Rigor',
        description: 'Business programs cover Common Professional Components (CPC) and integrate ethics, global perspectives, and technology.',
        guidelines: 'Inspect curriculum maps, course syllabi, credit-hour distributions, and CPC audit tables.',
        requiredEvidence: ['Curriculum Assurance Report.pdf', 'CPC Mapping Matrix.xlsx'],
        maxScore: 100, weightage: 40, mandatory: true, applicableTypes: ['All'],
        scoringRules: 'Verify complete CPC coverage and regular curriculum updates with industry feedback.',
        subCriteria: ['6.1.a Core Business Component Mapping', '6.1.b Experiential & Technology Integration']
      },
      {
        standardId: 'STD-6', code: '6.2', name: 'Instructional Delivery, Online Quality & Library Resources',
        description: 'Classroom, hybrid, and online modalities deliver equivalent rigor supported by modern learning and library infrastructure.',
        guidelines: 'Evaluate LMS standards, online proctoring, library database holdings, and classroom technology.',
        requiredEvidence: ['Instructional Quality & Library Report.pdf'],
        maxScore: 100, weightage: 35, mandatory: true, applicableTypes: ['All'],
        scoringRules: 'Assess parity between campus and online delivery plus adequacy of library/computing assets.',
        subCriteria: ['6.2.a Modality Parity & Pedagogy', '6.2.b Learning & Technology Infrastructure']
      },
      {
        standardId: 'STD-6', code: '6.3', name: 'Operational & Financial Process Controls',
        description: 'Administrative, registrar, financial aid, and budgeting processes operate with internal audit controls.',
        guidelines: 'Review audited financial statements, registrar SOPs, and risk continuity plans.',
        requiredEvidence: ['Financial Audit Summary.pdf'],
        maxScore: 100, weightage: 25, mandatory: true, applicableTypes: ['All'],
        scoringRules: 'Requires clean external financial audit and documented business continuity procedures.',
        subCriteria: ['6.3.a Financial Sustainability & Controls', '6.3.b Academic Record Integrity']
      },

      // Standard 7: Organizational Performance Results
      {
        standardId: 'STD-7', code: '7.1', name: 'Student Learning & Graduation Outcomes',
        description: 'Longitudinal trends demonstrate achievement of learning benchmarks, retention rates, and timely graduation.',
        guidelines: 'Examine 3-to-5 year cohort graduation rates, retention metrics, and standardized learning scores.',
        requiredEvidence: ['Student Outcomes Trend Report.xlsx'],
        maxScore: 100, weightage: 40, mandatory: true, applicableTypes: ['All'],
        scoringRules: 'Score based on positive multi-year trends and attainment of peer benchmarks.',
        subCriteria: ['7.1.a Program Learning Outcome Attainment', '7.1.b Retention & Graduation Trends']
      },
      {
        standardId: 'STD-7', code: '7.2', name: 'Placement, Employer & Stakeholder Results',
        description: 'Graduate employment rates, starting compensation trends, and employer satisfaction validate program relevance.',
        guidelines: 'Review 6-month post-graduation placement surveys and employer evaluation scores.',
        requiredEvidence: ['Graduate Placement Outcomes.pdf'],
        maxScore: 100, weightage: 30, mandatory: true, applicableTypes: ['All'],
        scoringRules: 'Evaluate placement consistency and documented employer satisfaction trends.',
        subCriteria: ['7.2.a Graduate Career Placement Rates', '7.2.b Alumni & Employer Satisfaction Trends']
      },
      {
        standardId: 'STD-7', code: '7.3', name: 'Financial, Faculty & Operational Performance Results',
        description: 'The business unit demonstrates healthy operating reserves, faculty scholarly output, and process efficiency gains.',
        guidelines: 'Inspect 3-year financial ratios, scholarly publication counts, and operational KPI improvements.',
        requiredEvidence: ['Institutional Performance Scorecard.pdf'],
        maxScore: 100, weightage: 30, mandatory: true, applicableTypes: ['All'],
        scoringRules: 'Verify multi-year financial stability and sustained faculty scholarly/professional output.',
        subCriteria: ['7.3.a Operating Margin & Endowment Health', '7.3.b Faculty Scholarly Productivity']
      }
    ];

    var criteria = criteriaTemplates.map(function (tpl, idx) {
      return {
        id: fwId + '-CR-' + (idx + 1),
        frameworkId: fwId,
        standardId: tpl.standardId,
        code: tpl.code,
        name: tpl.name,
        description: tpl.description,
        guidelines: tpl.guidelines,
        requiredEvidence: tpl.requiredEvidence.slice(),
        maxScore: tpl.maxScore,
        weightage: tpl.weightage,
        mandatory: tpl.mandatory,
        applicableTypes: tpl.applicableTypes.slice(),
        effectiveFrameworkVersion: fwId,
        scoringRules: tpl.scoringRules,
        subCriteria: tpl.subCriteria.slice(),
        order: idx + 1,
        isSupplementary: false
      };
    });

    return { standards: standards, criteria: criteria };
  }

  function createSeedData() {
    var fw0 = buildStandardCriteria('FW-V0');
    var fw1 = buildStandardCriteria('FW-V1');
    var fw2 = buildStandardCriteria('FW-V2');
    var fw3 = buildStandardCriteria('FW-V3');
    var fwCol = buildStandardCriteria('FW-COL-ABC-1');
    fwCol.standards.forEach(function (s) {
      if (s.id === 'STD-1') s.weightage = 20;
      else if (s.id === 'STD-4') s.weightage = 5;
    });

    // Add a supplementary criterion example created by ASBM University (excluded from official scoring)
    fw2.criteria.push({
      id: 'SUPP-INST001-1',
      frameworkId: 'FW-V2',
      standardId: 'STD-6',
      code: 'SUPP-6.4',
      name: 'ESG & Sustainable Business Curriculum Integration (Institution-Defined)',
      description: 'Internal benchmark tracking sustainability, ESG case studies, and green entrepreneurship projects across MBA electives.',
      guidelines: 'Verify syllabus tagging for sustainability topics and annual student ESG capstone deliverables.',
      requiredEvidence: ['ESG Curriculum Mapping.pdf'],
      maxScore: 100,
      weightage: 0,
      mandatory: false,
      applicableTypes: ['Business School'],
      effectiveFrameworkVersion: 'FW-V2',
      scoringRules: 'Internal institutional quality target >= 80%. Does not alter official ACBSP score.',
      subCriteria: ['6.4.a ESG Elective Coverage', '6.4.b Industry Sustainability Projects'],
      order: 22,
      isSupplementary: true,
      institutionId: 'INST-001'
    });

    var frameworks = [
      {
        id: 'FW-V0',
        name: 'ACBSP Foundation V0.9',
        version: '0.9',
        effectiveYear: 2024,
        status: 'Archived',
        applicability: ['All'],
        description: 'Legacy baseline business accreditation framework used for 2024 historical cycles.',
        standards: fw0.standards,
        criteria: fw0.criteria,
        createdAt: '2023-11-10',
        updatedAt: '2024-12-20',
        history: [
          { date: '2023-11-10', action: 'Created V0.9 Draft', user: 'Super Admin' },
          { date: '2024-01-05', action: 'Published as Active for 2024 Cycle', user: 'Super Admin' },
          { date: '2024-12-20', action: 'Archived upon V1.0 release', user: 'Super Admin' }
        ]
      },
      {
        id: 'FW-V1',
        name: 'ACBSP Framework V1.0',
        version: '1.0',
        effectiveYear: 2025,
        status: 'Archived',
        applicability: ['Business School', 'Management Institute', 'University Business College'],
        description: 'Standardized 7-standard ACBSP framework with formal Assurance of Learning rubrics for 2025.',
        standards: fw1.standards,
        criteria: fw1.criteria,
        createdAt: '2024-09-15',
        updatedAt: '2025-12-28',
        history: [
          { date: '2024-09-15', action: 'Created Framework V1.0', user: 'Super Admin' },
          { date: '2025-01-02', action: 'Activated for 2025 Cycle', user: 'Super Admin' },
          { date: '2025-12-28', action: 'Archived upon V2.0 activation', user: 'Super Admin' }
        ]
      },
      {
        id: 'FW-V2',
        name: 'ACBSP Framework V2.0',
        version: '2.0',
        effectiveYear: 2026,
        status: 'Active',
        applicability: ['All'],
        description: 'Current active accreditation framework featuring enhanced digital pedagogy, analytics, and faculty qualification benchmarks.',
        standards: fw2.standards,
        criteria: fw2.criteria,
        createdAt: '2025-10-12',
        updatedAt: '2026-01-10',
        history: [
          { date: '2025-10-12', action: 'Cloned from V1.0 and enhanced criteria', user: 'Super Admin' },
          { date: '2025-12-15', action: 'Reviewed by Accreditation Board', user: 'Super Admin' },
          { date: '2026-01-10', action: 'Published & Activated for 2026 Cycle', user: 'Super Admin' }
        ]
      },
      {
        id: 'FW-V3',
        name: 'ACBSP Framework V3.0',
        version: '3.0',
        effectiveYear: 2027,
        status: 'Draft',
        applicability: ['All'],
        description: 'Upcoming 2027 draft framework adding AI literacy in business curricula and expanded sustainability impact metrics.',
        standards: fw3.standards,
        criteria: fw3.criteria,
        createdAt: '2026-08-01',
        updatedAt: '2026-11-20',
        history: [
          { date: '2026-08-01', action: 'Cloned from V2.0 into Draft', user: 'Super Admin' },
          { date: '2026-11-20', action: 'Updated Standard 6 & 7 guidelines', user: 'Super Admin' }
        ]
      },
      {
        id: 'FW-COL-ASBM-1',
        name: 'ASBM Internal Quality & Assurance Framework',
        version: '1.0',
        effectiveYear: 2026,
        status: 'Active',
        isCollegeCustom: true,
        institutionId: 'INST-001',
        institutionName: 'ASBM University',
        applicability: ['Business School'],
        description: 'Internal institution-defined quality benchmark customized for ASBM University continuous improvement.',
        scoreConfig: { maxScore: 100, passThreshold: 75 },
        adminOverride: null,
        standards: fwCol.standards,
        criteria: fwCol.criteria,
        createdAt: '2026-02-01',
        updatedAt: '2026-02-10',
        history: [
          { date: '2026-02-01', action: 'Created Custom College Framework', user: 'ASBM University' }
        ]
      }
    ];

    var institutions = [
      {
        id: 'INST-001',
        code: 'ASBM-UB-01',
        name: 'ASBM University',
        type: 'Business School',
        country: 'India',
        state: 'Odisha',
        city: 'Bhubaneswar',
        postalCode: '754012',
        location: 'Bhubaneswar, Odisha',
        address: 'Shiksha Vihar, Bhola, Chandaka, Bhubaneswar, Odisha 754012',
        website: 'https://www.asbm.ac.in',
        establishedYear: 2006,
        contactPerson: 'Dr. Margaret Bennett',
        email: 'accreditation@asbm.ac.in',
        phone: '+91 674 237 4801',
        coordinator: 'Prof. Daniel Carter',
        programsOffered: ['BBA in Finance & Analytics', 'MBA General Management', 'Executive MBA', 'MS in Business Analytics'],
        departments: ['Finance & Accounting', 'Management & Strategy', 'Marketing', 'Business Analytics', 'Economics'],
        studentStrength: 2450,
        facultyStrength: 118,
        registrationDate: '2024-02-14',
        status: 'Active',
        accreditationStatus: 'Under Review',
        accreditationCategory: 'Baccalaureate & Graduate Business',
        accreditationStartDate: '2021-01-01',
        accreditationExpiryDate: '2027-03-31',
        membershipStatus: 'Active Membership',
        currentFrameworkId: 'FW-V2',
        accreditationHistory: [
          { cycle: '2020-2025', framework: 'ACBSP Foundation V0.9', status: 'Accredited', score: 84.6, validUntil: '2025-12-31' }
        ]
      },
      {
        id: 'INST-002',
        code: 'ASM-DL-02',
        name: 'Apeejay School of Management',
        type: 'Management Institute',
        country: 'India',
        state: 'Delhi',
        city: 'New Delhi',
        postalCode: '110077',
        location: 'New Delhi, Delhi',
        address: 'Sector 8, Institutional Area, Dwarka, New Delhi 110077',
        website: 'https://www.apeejay.edu/asm',
        establishedYear: 1993,
        contactPerson: 'Dr. Robert Hayes',
        email: 'dean@apeejay.edu',
        phone: '+91 11 2536 4523',
        coordinator: 'Dr. Kavita Nair',
        programsOffered: ['PGDM / MBA', 'BBA International Business', 'Executive Certificate in Leadership'],
        departments: ['Leadership & OB', 'Operations & Supply Chain', 'Marketing', 'Finance'],
        studentStrength: 1820,
        facultyStrength: 86,
        registrationDate: '2024-03-22',
        status: 'Active',
        accreditationStatus: 'Accredited',
        accreditationCategory: 'Dual Business Accreditation',
        accreditationStartDate: '2025-12-10',
        accreditationExpiryDate: '2030-12-31',
        membershipStatus: 'Active Membership',
        currentFrameworkId: 'FW-V1',
        accreditationHistory: [
          { cycle: '2025-2030', framework: 'ACBSP Framework V1.0', status: 'Accredited', score: 89.4, validUntil: '2030-12-31' }
        ]
      },
      {
        id: 'INST-003',
        code: 'AUH-HR-03',
        name: 'Amity University, Haryana',
        type: 'University Business College',
        country: 'India',
        state: 'Haryana',
        city: 'Gurugram',
        postalCode: '122413',
        location: 'Gurugram, Haryana',
        address: 'Amity Education Valley, Pachgaon, Manesar, Gurugram, Haryana 122413',
        website: 'https://www.amity.edu/gurugram',
        establishedYear: 2010,
        contactPerson: 'Prof. Sarah Jenkins',
        email: 'quality@ggn.amity.edu',
        phone: '+91 124 233 7015',
        coordinator: 'Dr. Thomas Rivera',
        programsOffered: ['BS in Accounting', 'BS in Marketing', 'MBA Global Strategy', 'DBA'],
        departments: ['Accounting', 'Global Strategy', 'Information Systems', 'Entrepreneurship'],
        studentStrength: 3150,
        facultyStrength: 142,
        registrationDate: '2024-06-10',
        status: 'Active',
        accreditationStatus: 'Under Review',
        accreditationCategory: 'Baccalaureate & Graduate Business',
        accreditationStartDate: '',
        accreditationExpiryDate: '',
        membershipStatus: 'Active Membership',
        currentFrameworkId: 'FW-V2',
        accreditationHistory: []
      },
      {
        id: 'INST-004',
        code: 'VIT-BS-04',
        name: 'VIT University – Business School',
        type: 'Management Institute',
        country: 'India',
        state: 'Tamil Nadu',
        city: 'Vellore',
        postalCode: '632014',
        location: 'Vellore, Tamil Nadu',
        address: 'Katpadi-Tiruvalam Road, Vellore, Tamil Nadu 632014',
        website: 'https://vit.ac.in/schools/vitbs',
        establishedYear: 1994,
        contactPerson: 'Dr. Vikram Mehta',
        email: 'office@vitbs.ac.in',
        phone: '+91 416 220 2020',
        coordinator: 'Ms. Rachel Kim',
        programsOffered: ['MBA Technology Management', 'MS Supply Chain Management'],
        departments: ['Technology Management', 'Supply Chain', 'Quantitative Finance'],
        studentStrength: 1240,
        facultyStrength: 62,
        registrationDate: '2025-01-18',
        status: 'Active',
        accreditationStatus: 'Pending',
        accreditationCategory: 'Graduate Business Programs',
        accreditationStartDate: '',
        accreditationExpiryDate: '',
        membershipStatus: 'Pending Membership',
        currentFrameworkId: 'FW-V2',
        accreditationHistory: []
      },
      {
        id: 'INST-005',
        code: 'XIME-KA-05',
        name: 'Xavier Institute of Management & Entrepreneurship',
        type: 'Technology & Management Institute',
        country: 'India',
        state: 'Karnataka',
        city: 'Bengaluru',
        postalCode: '560100',
        location: 'Bengaluru, Karnataka',
        address: 'Electronics City Phase II, Hosur Road, Bengaluru, Karnataka 560100',
        website: 'https://xime.org',
        establishedYear: 1991,
        contactPerson: 'Dr. Alan Zhou',
        email: 'accreditation@xime.org',
        phone: '+91 80 2852 8477',
        coordinator: 'Prof. Nina Patel',
        programsOffered: ['BS Engineering Management', 'MBA Digital Innovation'],
        departments: ['Engineering Management', 'Digital Business', 'Applied Economics'],
        studentStrength: 1960,
        facultyStrength: 94,
        registrationDate: '2023-08-05',
        status: 'Active',
        accreditationStatus: 'Expired',
        accreditationCategory: 'Technology & Business Management',
        accreditationStartDate: '2019-01-01',
        accreditationExpiryDate: '2024-12-31',
        membershipStatus: 'Membership Renewal Due',
        currentFrameworkId: 'FW-V0',
        accreditationHistory: [
          { cycle: '2019-2024', framework: 'ACBSP Foundation V0.9', status: 'Expired', score: 78.2, validUntil: '2024-12-31' }
        ]
      },
      {
        id: 'INST-006',
        code: 'MBU-CA-06',
        name: 'Maplewood Business University (Demo)',
        type: 'University Business College',
        country: 'Canada',
        state: 'Ontario',
        city: 'Toronto',
        postalCode: 'M5V 2T6',
        location: 'Toronto, ON',
        address: '150 King Street West, Toronto, ON M5V 2T6',
        website: 'https://www.maplewoodbiz.edu.example',
        establishedYear: 1995,
        contactPerson: 'Dr. Claire Tremblay',
        email: 'accreditation@maplewoodbiz.example',
        phone: '+1 (416) 555-0192',
        coordinator: 'Prof. Liam OConnor',
        programsOffered: ['BCom Finance', 'MBA International Trade'],
        departments: ['Finance', 'Global Trade', 'Analytics'],
        studentStrength: 2100,
        facultyStrength: 98,
        registrationDate: '2023-05-12',
        status: 'Active',
        accreditationStatus: 'Accredited',
        accreditationCategory: 'Baccalaureate & Graduate Business',
        accreditationStartDate: '2023-07-01',
        accreditationExpiryDate: '2028-06-30',
        membershipStatus: 'Active Membership',
        currentFrameworkId: 'FW-V2',
        accreditationHistory: [
          { cycle: '2023-2028', framework: 'ACBSP Framework V1.0', status: 'Accredited', score: 87.5, validUntil: '2028-06-30' }
        ]
      },
      {
        id: 'INST-007',
        code: 'TSM-UK-07',
        name: 'Thames School of Management (Demo)',
        type: 'Business School',
        country: 'United Kingdom',
        state: 'England',
        city: 'London',
        postalCode: 'EC2N 4AY',
        location: 'London, UK',
        address: '42 Bishopsgate, London EC2N 4AY',
        website: 'https://www.thamesschool.edu.example',
        establishedYear: 2002,
        contactPerson: 'Prof. Oliver Grant',
        email: 'qa@thamesschool.example',
        phone: '+44 20 7946 0182',
        coordinator: 'Ms. Hannah Clarke',
        programsOffered: ['BA Business Studies', 'MSc Corporate Finance'],
        departments: ['Corporate Finance', 'Management', 'Strategy'],
        studentStrength: 1640,
        facultyStrength: 76,
        registrationDate: '2022-04-09',
        status: 'Active',
        accreditationStatus: 'Accredited',
        accreditationCategory: 'Dual Business Accreditation',
        accreditationStartDate: '2022-03-01',
        accreditationExpiryDate: '2027-02-28',
        membershipStatus: 'Active Membership',
        currentFrameworkId: 'FW-V1',
        accreditationHistory: [
          { cycle: '2022-2027', framework: 'ACBSP Framework V1.0', status: 'Accredited', score: 86.2, validUntil: '2027-02-28' }
        ]
      },
      {
        id: 'INST-008',
        code: 'MBA-IN-08',
        name: 'Meridian Business Academy (Demo)',
        type: 'Management Institute',
        country: 'India',
        state: 'Karnataka',
        city: 'Bengaluru',
        postalCode: '560001',
        location: 'Bengaluru, KA',
        address: '100 MG Road, Bengaluru, Karnataka 560001',
        website: 'https://www.meridianacademy.edu.example',
        establishedYear: 2008,
        contactPerson: 'Dr. Arvind Krishnan',
        email: 'accreditation@meridianacademy.example',
        phone: '+91 80 5550 1420',
        coordinator: 'Prof. Meera Iyer',
        programsOffered: ['PGDM Business Analytics', 'MBA Global Operations'],
        departments: ['Analytics', 'Operations', 'Finance'],
        studentStrength: 1480,
        facultyStrength: 72,
        registrationDate: '2025-02-10',
        status: 'Active',
        accreditationStatus: 'Accredited',
        accreditationCategory: 'Graduate Business Programs',
        accreditationStartDate: '2025-09-15',
        accreditationExpiryDate: '2030-09-14',
        membershipStatus: 'Active Membership',
        currentFrameworkId: 'FW-V2',
        accreditationHistory: [
          { cycle: '2025-2030', framework: 'ACBSP Framework V2.0', status: 'Accredited', score: 88.1, validUntil: '2030-09-14' }
        ]
      }
    ];

    var reviewers = [
      {
        id: 'REV-001',
        name: 'Dr. Rajesh Kumar',
        email: 'rajesh.kumar@acbsp-panel.org',
        expertise: 'Leadership',
        affiliation: 'Dean Emeritus, Eastern Business University',
        assignedInstitutions: ['INST-001', 'INST-002', 'INST-003'],
        deadline: '2026-12-30',
        completedReviews: 14,
        avgTurnaroundDays: 6,
        status: 'Active'
      },
      {
        id: 'REV-002',
        name: 'Dr. Priya Sharma',
        email: 'priya.sharma@acbsp-panel.org',
        expertise: 'Strategic Planning',
        affiliation: 'Professor of Strategy, Midwest School of Business',
        assignedInstitutions: ['INST-001', 'INST-003'],
        deadline: '2026-12-30',
        completedReviews: 11,
        avgTurnaroundDays: 5,
        status: 'Active'
      },
      {
        id: 'REV-003',
        name: 'Dr. John Mathew',
        email: 'john.mathew@acbsp-panel.org',
        expertise: 'Academic Quality',
        affiliation: 'Director of Assessment, Atlantic College',
        assignedInstitutions: ['INST-001', 'INST-002'],
        deadline: '2026-12-28',
        completedReviews: 17,
        avgTurnaroundDays: 4,
        status: 'Active'
      },
      {
        id: 'REV-004',
        name: 'Dr. Anitha Rao',
        email: 'anitha.rao@acbsp-panel.org',
        expertise: 'Faculty Development',
        affiliation: 'Provost Fellow, Pacific Management Institute',
        assignedInstitutions: ['INST-003', 'INST-004'],
        deadline: '2027-01-15',
        completedReviews: 9,
        avgTurnaroundDays: 7,
        status: 'Active'
      },
      {
        id: 'REV-005',
        name: 'Prof. Elena Vance',
        email: 'elena.vance@acbsp-panel.org',
        expertise: 'Organizational Results & Analytics',
        affiliation: 'Chair of Business Analytics, Metro University',
        assignedInstitutions: ['INST-002', 'INST-004'],
        deadline: '2027-01-15',
        completedReviews: 8,
        avgTurnaroundDays: 6,
        status: 'Active'
      }
    ];

    var panels = [
      {
        id: 'PAN-001',
        name: 'Panel A – Northeast & Atlantic Peer Review Panel',
        leadReviewerId: 'REV-001',
        memberIds: ['REV-001', 'REV-002', 'REV-003'],
        assignedApplicationIds: ['APP-2026-001', 'APP-2025-001'],
        meetingDate: '2026-12-22',
        status: 'Active',
        discussionNotes: 'ASBM University demonstrates strong governance and leadership alignment. Panel reviewing Standard 4 assessment depth and Standard 5 doctoral qualification ratios prior to site visit sign-off.',
        recommendations: 'Recommend continuing strong momentum on Assurance of Learning direct measures across MS Business Analytics; verify updated adjunct faculty credential files.'
      },
      {
        id: 'PAN-002',
        name: 'Panel B – Central & Tech Innovation Review Panel',
        leadReviewerId: 'REV-004',
        memberIds: ['REV-004', 'REV-005', 'REV-001'],
        assignedApplicationIds: ['APP-2026-002'],
        meetingDate: '2027-01-10',
        status: 'Active',
        discussionNotes: 'Amity University, Haryana documentation package received. Pending final verification of Standard 6 curriculum mapping.',
        recommendations: 'Schedule virtual pre-visit briefing with Dean and Accreditation Coordinator.'
      }
    ];

    var applications = [
      {
        id: 'APP-2026-001',
        institutionId: 'INST-001',
        applicationType: 'Reaccreditation',
        academicYear: '2026-2027',
        frameworkId: 'FW-V2',
        frameworkName: 'ACBSP Framework V2.0',
        programs: ['BBA in Finance & Analytics', 'MBA General Management', 'MS in Business Analytics'],
        status: 'Panel Review',
        submittedDate: '2026-03-14',
        targetDecisionDate: '2027-01-25',
        assignedReviewerIds: ['REV-001', 'REV-002', 'REV-003'],
        assignedPanelId: 'PAN-001',
        adminComments: 'Application verified and payment confirmed. Self-assessment and core evidence accepted; escalated to Panel A for peer evaluation.',
        clarificationRequest: 'Please confirm whether the Spring 2026 Peregrine exit exam cohort scores have been appended to Criterion 4.1.',
        institutionClarificationReply: 'Confirmed: Spring 2026 cohort summary is uploaded under 2026-2027 Documentation (Assurance of Learning Report.pdf v2).',
        history: [
          { date: '2026-03-02', status: 'Draft', actor: 'Prof. Daniel Carter', note: 'Created reaccreditation application' },
          { date: '2026-03-14', status: 'Submitted', actor: 'Dr. Margaret Bennett', note: 'Submitted for 2026-2027 cycle under V2.0' },
          { date: '2026-03-20', status: 'Admin Verification', actor: 'Super Admin', note: 'Eligibility and program list verified' },
          { date: '2026-04-02', status: 'Payment Completed', actor: 'Finance Officer', note: 'Application & Inspection fees settled' },
          { date: '2026-06-18', status: 'Self-Assessment', actor: 'Prof. Daniel Carter', note: 'AI-assisted self-assessment completed across 21 criteria' },
          { date: '2026-09-10', status: 'Documentation Review', actor: 'Dr. John Mathew', note: 'Core evidence portfolio validated' },
          { date: '2026-11-15', status: 'Panel Review', actor: 'Super Admin', note: 'Assigned to Panel A for consolidated review' }
        ]
      },
      {
        id: 'APP-2026-002',
        institutionId: 'INST-003',
        applicationType: 'Initial Accreditation',
        academicYear: '2026-2027',
        frameworkId: 'FW-V2',
        frameworkName: 'ACBSP Framework V2.0',
        programs: ['BS in Accounting', 'MBA Global Strategy'],
        status: 'Documentation Review',
        submittedDate: '2026-05-09',
        targetDecisionDate: '2027-03-15',
        assignedReviewerIds: ['REV-002', 'REV-004'],
        assignedPanelId: 'PAN-002',
        adminComments: 'Documentation under initial peer completeness check.',
        clarificationRequest: 'Upload signed faculty qualification verification table for Accounting department.',
        institutionClarificationReply: '',
        history: [
          { date: '2026-05-09', status: 'Submitted', actor: 'Prof. Sarah Jenkins', note: 'Initial accreditation submitted' },
          { date: '2026-05-22', status: 'Payment Completed', actor: 'Amity Haryana Finance', note: 'Application fee paid' },
          { date: '2026-08-30', status: 'Documentation Review', actor: 'Dr. Priya Sharma', note: 'Reviewing submitted evidence files' }
        ]
      },
      {
        id: 'APP-2026-003',
        institutionId: 'INST-004',
        applicationType: 'Initial Accreditation',
        academicYear: '2026-2027',
        frameworkId: 'FW-V2',
        frameworkName: 'ACBSP Framework V2.0',
        programs: ['MBA Technology Management', 'MS Supply Chain Management'],
        status: 'Submitted',
        submittedDate: '2026-11-28',
        targetDecisionDate: '2027-06-30',
        assignedReviewerIds: ['REV-004', 'REV-005'],
        assignedPanelId: '',
        adminComments: 'Awaiting initial Admin Verification and fee invoice issuance.',
        clarificationRequest: '',
        institutionClarificationReply: '',
        history: [
          { date: '2026-11-28', status: 'Submitted', actor: 'Dr. Vikram Mehta', note: 'Application submitted for 2026-2027 cycle' }
        ]
      },
      {
        id: 'APP-2025-001',
        institutionId: 'INST-002',
        applicationType: 'Initial Accreditation',
        academicYear: '2025-2026',
        frameworkId: 'FW-V1',
        frameworkName: 'ACBSP Framework V1.0',
        programs: ['PGDM / MBA', 'BBA International Business'],
        status: 'Approved',
        submittedDate: '2025-01-20',
        targetDecisionDate: '2025-12-10',
        assignedReviewerIds: ['REV-001', 'REV-003'],
        assignedPanelId: 'PAN-001',
        adminComments: 'Full 5-year accreditation granted under ACBSP Framework V1.0.',
        clarificationRequest: '',
        institutionClarificationReply: '',
        history: [
          { date: '2025-01-20', status: 'Submitted', actor: 'Dr. Robert Hayes', note: 'Submitted under V1.0' },
          { date: '2025-07-12', status: 'Site Inspection', actor: 'Panel A', note: 'Site visit completed cleanly' },
          { date: '2025-12-10', status: 'Approved', actor: 'Super Admin', note: 'Accreditation granted through 2030' }
        ]
      },
      {
        id: 'APP-2024-001',
        institutionId: 'INST-001',
        applicationType: 'Initial Accreditation',
        academicYear: '2024-2025',
        frameworkId: 'FW-V0',
        frameworkName: 'ACBSP Foundation V0.9',
        programs: ['BBA in Finance & Analytics', 'MBA General Management'],
        status: 'Approved',
        submittedDate: '2024-02-20',
        targetDecisionDate: '2024-11-15',
        assignedReviewerIds: ['REV-001', 'REV-003'],
        assignedPanelId: 'PAN-001',
        adminComments: 'Historical cycle completed cleanly under Foundation V0.9.',
        clarificationRequest: '',
        institutionClarificationReply: '',
        history: [
          { date: '2024-02-20', status: 'Submitted', actor: 'Dr. Margaret Bennett', note: 'Historical cycle submitted' },
          { date: '2024-11-15', status: 'Approved', actor: 'Super Admin', note: 'Accredited (Score: 84.6)' }
        ]
      }
    ];

    var documents = [
      {
        id: 'DOC-001', institutionId: 'INST-001', academicYear: '2026-2027',
        criterionId: 'FW-V2-CR-1', name: 'Organization Chart.pdf',
        fileType: 'application/pdf', sizeBytes: 428500, version: 'v2.0',
        description: 'Official university and business school reporting hierarchy approved by Board of Trustees.',
        uploadedBy: 'Prof. Daniel Carter', uploadDate: '2026-05-12', status: 'Approved',
        previewText: 'ASBM UNIVERSITY - ORGANIZATIONAL GOVERNANCE CHART\nBoard of Trustees -> President -> Provost -> Dean of Business School -> Associate Deans (Academic Affairs, Accreditation & Quality, Research) -> Department Chairs.'
      },
      {
        id: 'DOC-002', institutionId: 'INST-001', academicYear: '2026-2027',
        criterionId: 'FW-V2-CR-2', name: 'Leadership Policy.pdf',
        fileType: 'application/pdf', sizeBytes: 615200, version: 'v1.2',
        description: 'Executive governance charter, conflict-of-interest disclosure policy, and academic ethics manual.',
        uploadedBy: 'Dr. Margaret Bennett', uploadDate: '2026-05-14', status: 'Approved',
        previewText: 'EXECUTIVE LEADERSHIP & ETHICAL GOVERNANCE POLICY\nSection 1: Code of Academic Integrity\nSection 2: Annual Conflict of Interest Disclosure\nSection 3: Whistleblower Protections & Compliance Review.'
      },
      {
        id: 'DOC-003', institutionId: 'INST-001', academicYear: '2026-2027',
        criterionId: 'FW-V2-CR-1', name: 'Governing Council Minutes.pdf',
        fileType: 'application/pdf', sizeBytes: 389100, version: 'v1.0',
        description: 'Minutes from Q1-Q3 2026 Business Advisory & Governing Council sessions.',
        uploadedBy: 'Ms. Laura Gomez', uploadDate: '2026-06-03', status: 'Approved',
        previewText: 'GOVERNING COUNCIL MINUTES - Q3 2026\nAttendees: 12 Voting Members, Dean M. Bennett, ACBSP Coordinator D. Carter.\nResolutions: Approved 2026-2030 Strategic KPIs and MS Analytics faculty line additions.'
      },
      {
        id: 'DOC-004', institutionId: 'INST-001', academicYear: '2026-2027',
        criterionId: 'FW-V2-CR-4', name: 'Strategic Plan 2025-2030.pdf',
        fileType: 'application/pdf', sizeBytes: 1245000, version: 'v2.1',
        description: 'Five-year strategic plan detailing mission pillars, enrollment targets, and resource allocations.',
        uploadedBy: 'Prof. Daniel Carter', uploadDate: '2026-06-09', status: 'Approved',
        previewText: 'STRATEGIC PLAN 2025-2030: EXCELLENCE IN GLOBAL BUSINESS EDUCATION\nPillar 1: Experiential Learning & Analytics\nPillar 2: Faculty Research Impact\nPillar 3: Industry Partnerships.'
      },
      {
        id: 'DOC-005', institutionId: 'INST-001', academicYear: '2026-2027',
        criterionId: 'FW-V2-CR-9', name: 'Student Satisfaction Survey.xlsx',
        fileType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', sizeBytes: 294800, version: 'v1.0',
        description: 'Annual student, alumni, and employer satisfaction survey dataset (N=1,140 responses).',
        uploadedBy: 'Dr. Elena Rostova', uploadDate: '2026-06-15', status: 'Approved',
        previewText: 'Spreadsheet Summary: Overall Student Satisfaction 4.42/5.0 | Advising 4.28/5.0 | Career Readiness 4.35/5.0.'
      },
      {
        id: 'DOC-006', institutionId: 'INST-001', academicYear: '2026-2027',
        criterionId: 'FW-V2-CR-13', name: 'Faculty Qualification Matrix.xlsx',
        fileType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', sizeBytes: 512000, version: 'v3.0',
        description: 'Complete PQ/AQ credential audit across 118 full-time and adjunct faculty members.',
        uploadedBy: 'Prof. Daniel Carter', uploadDate: '2026-07-01', status: 'Pending Review',
        previewText: 'Faculty Qualification Summary: 78% Doctorally/Academically Qualified (AQ), 17% Professionally Qualified (PQ), 5% In-Progress.'
      },
      {
        id: 'DOC-007', institutionId: 'INST-001', academicYear: '2026-2027',
        criterionId: 'FW-V2-CR-16', name: 'Curriculum Assurance Report.pdf',
        fileType: 'application/pdf', sizeBytes: 842300, version: 'v1.1',
        description: 'CPC course mapping matrix and syllabus audit for BBA, MBA, and MS programs.',
        uploadedBy: 'Dr. Samuel Brooks', uploadDate: '2026-07-18', status: 'Approved',
        previewText: 'COMMON PROFESSIONAL COMPONENTS (CPC) ASSURANCE REPORT\n100% coverage verified across Marketing, Business Finance, Accounting, Management, Legal Environment, Economics, Ethics, Global Dimensions.'
      },
      {
        id: 'DOC-008', institutionId: 'INST-001', academicYear: '2026-2027',
        criterionId: 'FW-V2-CR-18', name: 'Financial Audit Summary.pdf',
        fileType: 'application/pdf', sizeBytes: 720400, version: 'v1.0',
        description: 'FY 2025-2026 independent CPA audit report and 3-year reserve analysis.',
        uploadedBy: 'Mr. Victor Chen (Finance)', uploadDate: '2026-08-05', status: 'Approved',
        previewText: 'INDEPENDENT AUDITOR REPORT: Unmodified (Clean) Opinion. Operating Reserve Ratio: 1.42x.'
      },
      {
        id: 'DOC-009', institutionId: 'INST-001', academicYear: '2026-2027',
        criterionId: 'FW-V2-CR-10', name: 'Assessment Outcomes Deck.pptx',
        fileType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', sizeBytes: 1840000, version: 'v2.0',
        description: 'Assurance of Learning closing-the-loop presentation with Peregrine outbound scores.',
        uploadedBy: 'Prof. Daniel Carter', uploadDate: '2026-08-22', status: 'Approved',
        previewText: 'Slide Deck: Peregrine Outbound Exam Mean 68.4% (National Benchmark 61.2%).'
      },
      {
        id: 'DOC-010', institutionId: 'INST-001', academicYear: '2025-2026',
        criterionId: 'FW-V2-CR-4', name: 'Mid-Cycle Strategic Review 2025-2026.pdf',
        fileType: 'application/pdf', sizeBytes: 492000, version: 'v1.0',
        description: '2025-2026 annual strategic KPI tracking report archived from previous academic year.',
        uploadedBy: 'Prof. Daniel Carter', uploadDate: '2026-01-19', status: 'Approved',
        previewText: '2025-2026 Strategic Review: 11 of 13 strategic milestones met on schedule.'
      },
      {
        id: 'DOC-011', institutionId: 'INST-001', academicYear: '2024-2025',
        criterionId: 'FW-V0-CR-1', name: 'Legacy Accreditation Self-Study 2024.pdf',
        fileType: 'application/pdf', sizeBytes: 1450000, version: 'v1.0',
        description: 'Historical self-study report submitted for 2024-2025 accreditation cycle.',
        uploadedBy: 'Dr. Margaret Bennett', uploadDate: '2024-09-10', status: 'Approved',
        previewText: '2024-2025 Accreditation Self-Study Report under ACBSP Foundation V0.9.'
      },
      {
        id: 'DOC-012', institutionId: 'INST-003', academicYear: '2026-2027',
        criterionId: 'FW-V2-CR-1', name: 'Amity Haryana Governance Charter.pdf',
        fileType: 'application/pdf', sizeBytes: 510000, version: 'v1.0',
        description: 'Governance charter for Amity University, Haryana.',
        uploadedBy: 'Dr. Thomas Rivera', uploadDate: '2026-07-04', status: 'Pending Review',
        previewText: 'Amity University, Haryana Governance Charter and Academic Senate Bylaws.'
      }
    ];

    // Pre-populated Criterion Evaluations for INST-001 (2026-2027, FW-V2) so Dashboard, Workspace, AI Assessment, Reviewer, and Panel views are rich
    var responses = {};
    var baseScores = [
      { id: 'FW-V2-CR-1', status: 'Completed', dept: 'Office of the Dean', self: 88, ai: 84.5, rev: 86, panel: 86, text: 'The institution follows a structured leadership and governance system overseen by an independent Board of Trustees, Dean\'s Executive Council, and Business Advisory Board meeting quarterly with documented minutes and transparent policy charters.', revComment: 'Strong governance structure and transparent council minutes. Minor suggestion: formalize succession matrix for department chairs.' },
      { id: 'FW-V2-CR-2', status: 'Completed', dept: 'Office of the Dean', self: 90, ai: 87.0, rev: 88, panel: 89, text: 'Comprehensive Code of Academic Integrity and annual conflict-of-interest attestations are mandatory across all faculty, staff, and student cohorts with zero unresolved compliance findings.', revComment: 'Exemplary compliance tracking and ethics education integration.' },
      { id: 'FW-V2-CR-3', status: 'Completed', dept: 'Management & Strategy', self: 84, ai: 81.0, rev: 83, panel: 83, text: 'Semi-annual town halls, faculty senate participation, and Dean\'s quality roundtables sustain continuous improvement initiatives across all business departments.', revComment: 'Good faculty participation evidenced in senate logs.' },
      { id: 'FW-V2-CR-4', status: 'Completed', dept: 'Management & Strategy', self: 87, ai: 85.0, rev: 85, panel: 86, text: 'Our 2025-2030 Strategic Plan was co-developed with 24 industry advisory leaders, faculty committees, and alumni benchmarking surveys.', revComment: 'Well-structured environmental scan and strategic pillars.' },
      { id: 'FW-V2-CR-5', status: 'Completed', dept: 'Finance & Accounting', self: 82, ai: 78.5, rev: 81, panel: 81, text: 'Departmental operational plans map directly to annual operating budgets and capital allocations approved each fiscal year.', revComment: 'Budget linkage is clear; include multi-year sensitivity forecasts.' },
      { id: 'FW-V2-CR-6', status: 'Completed', dept: 'Management & Strategy', self: 80, ai: 76.0, rev: 79, panel: 80, text: 'Balanced scorecard dashboards are reviewed semi-annually by the Executive Committee to track enrollment, research, and placement KPIs.', revComment: 'Consistent tracking; expand departmental drill-downs.' },
      { id: 'FW-V2-CR-7', status: 'Completed', dept: 'Marketing', self: 86, ai: 82.0, rev: 84, panel: 84, text: 'Transparent admissions rubrics and segment-specific outreach target working professionals and traditional undergraduate business scholars.', revComment: 'Clear admissions criteria and cohort analytics.' },
      { id: 'FW-V2-CR-8', status: 'Completed', dept: 'Business Analytics', self: 85, ai: 79.0, rev: 83, panel: 83, text: 'Dedicated academic advisors and a Career Development Center support internships, resume clinics, and employer recruitment fairs.', revComment: 'Strong career placement support; upload updated advising caseload table.' },
      { id: 'FW-V2-CR-9', status: 'Completed', dept: 'Marketing', self: 89, ai: 86.5, rev: 87, panel: 88, text: 'Annual student, alumni, and employer satisfaction surveys achieve >74% response rates and feed directly into curriculum committee action items.', revComment: 'Strong survey methodology and longitudinal trend reporting.' },
      { id: 'FW-V2-CR-10', status: 'Completed', dept: 'Business Analytics', self: 88, ai: 85.5, rev: 86, panel: 87, text: 'Direct Peregrine outbound exams and capstone rubrics paired with indirect graduate surveys validate student learning outcomes across all programs.', revComment: 'Very thorough Assurance of Learning loop; confirm Spring 2026 MS cohort.' },
      { id: 'FW-V2-CR-11', status: 'Completed', dept: 'Business Analytics', self: 84, ai: 78.0, rev: 82, panel: 82, text: 'Centralized ERP and Canvas LMS dashboards maintain role-based access controls and automated data validation checks.', revComment: 'Solid data infrastructure; document annual cybersecurity audit date.' },
      { id: 'FW-V2-CR-12', status: 'In Progress', dept: 'Management & Strategy', self: 78, ai: 72.5, rev: null, panel: null, text: 'Faculty share case teaching notes and assessment rubrics through an internal SharePoint knowledge hub.', revComment: '' },
      { id: 'FW-V2-CR-13', status: 'In Progress', dept: 'Office of the Dean', self: 86, ai: 81.5, rev: 84, panel: null, text: '78% of credit hours are delivered by Academically Qualified (AQ) doctoral faculty and 17% by Professionally Qualified (PQ) executives.', revComment: 'Verify updated credential transcripts for 3 new adjunct lecturers.' },
      { id: 'FW-V2-CR-14', status: 'Completed', dept: 'Finance & Accounting', self: 85, ai: 79.5, rev: 83, panel: 84, text: 'Standardized 3-3 teaching load for research-active faculty with $3,500 annual professional development stipends and peer mentoring.', revComment: 'Competitive faculty development funding.' },
      { id: 'FW-V2-CR-15', status: 'Pending', dept: 'Office of the Dean', self: null, ai: null, rev: null, panel: null, text: '', revComment: '' },
      { id: 'FW-V2-CR-16', status: 'Completed', dept: 'Finance & Accounting', self: 91, ai: 88.0, rev: 90, panel: 90, text: 'All BBA and MBA core courses map 100% to ACBSP Common Professional Components with embedded ethics and global analytics.', revComment: 'Excellent CPC coverage and syllabus standardization.' },
      { id: 'FW-V2-CR-17', status: 'In Progress', dept: 'Business Analytics', self: 83, ai: 76.5, rev: null, panel: null, text: 'Hybrid and online courses follow Quality Matters guidelines with proctored assessments and 24/7 digital library database access.', revComment: '' },
      { id: 'FW-V2-CR-18', status: 'Completed', dept: 'Finance & Accounting', self: 92, ai: 89.0, rev: 91, panel: 91, text: 'Clean external CPA audit for three consecutive fiscal years with a healthy 1.42x operating reserve ratio.', revComment: 'Strong financial controls and sustainability.' },
      { id: 'FW-V2-CR-19', status: 'In Progress', dept: 'Business Analytics', self: 85, ai: 77.0, rev: null, panel: null, text: '4-year graduation rate improved from 76% to 82% and Peregrine scores exceed national peer averages by 7.2 percentage points.', revComment: '' },
      { id: 'FW-V2-CR-20', status: 'Pending', dept: 'Marketing', self: null, ai: null, rev: null, panel: null, text: '', revComment: '' },
      { id: 'FW-V2-CR-21', status: 'Pending', dept: 'Finance & Accounting', self: null, ai: null, rev: null, panel: null, text: '', revComment: '' },
      { id: 'SUPP-INST001-1', status: 'Completed', dept: 'Management & Strategy', self: 86, ai: 80.0, rev: null, panel: null, text: 'Four MBA electives now incorporate mandatory ESG reporting and sustainable supply chain simulations.', revComment: 'Supplementary internal benchmark (excluded from official ACBSP score).' }
    ];

    baseScores.forEach(function (item) {
      var key = 'INST-001::2026-2027::' + item.id;
      responses[key] = {
        institutionId: 'INST-001',
        academicYear: '2026-2027',
        frameworkId: 'FW-V2',
        criterionId: item.id,
        responseText: item.text,
        assignedDepartment: item.dept,
        status: item.status,
        selfScore: item.self,
        aiEvaluation: item.ai ? {
          overallScore: item.ai,
          parameters: {
            responseRelevance: Math.min(98, Math.round(item.ai + 3)),
            evidenceAvailability: Math.max(55, Math.round(item.ai - 4)),
            documentationQuality: Math.round(item.ai),
            compliance: Math.min(96, Math.round(item.ai + 1))
          },
          strengths: [
            'Clear alignment between institutional narrative and ACBSP standard expectations.',
            'Supporting evidence artifacts are mapped and dated within the current cycle.'
          ],
          weaknesses: [
            'Include more quantitative multi-year trend benchmarks to substantiate impact.',
            'Expand department-level breakdown for recent cohort outcomes.'
          ],
          missingEvidence: item.ai < 80 ? ['Signed Longitudinal Trend Summary.xlsx'] : [],
          recommendations: [
            'Quantify year-over-year KPI improvements directly inside the narrative response.',
            'Ensure all referenced attachments have Approved status in Documentation Management.'
          ],
          evaluatedAt: '2026-09-18 10:25'
        } : null,
        reviewerScore: item.rev,
        reviewerComment: item.revComment,
        reviewerId: item.rev ? 'REV-001' : null,
        reviewerUpdatedAt: item.rev ? '2026-11-05' : null,
        panelScore: item.panel,
        panelNote: item.panel ? 'Verified by Panel A consensus.' : '',
        evidenceRequest: item.id === 'FW-V2-CR-13' ? 'Upload signed adjunct credential transcripts for Fall 2026.' : ''
      };
    });

    // Also seed INST-002 (Apeejay School of Management) completed evaluations for reports/results
    fw1.criteria.forEach(function (cr, idx) {
      var score = 86 + ((idx * 3) % 10);
      var key = 'INST-002::2025-2026::' + cr.id;
      responses[key] = {
        institutionId: 'INST-002',
        academicYear: '2025-2026',
        frameworkId: 'FW-V1',
        criterionId: cr.id,
        responseText: 'Apeejay School of Management maintains documented institutional evidence and measurable performance outcomes for ' + cr.name + '.',
        assignedDepartment: 'Quality Assurance',
        status: 'Completed',
        selfScore: score,
        aiEvaluation: {
          overallScore: score - 1.5,
          parameters: { responseRelevance: score, evidenceAvailability: score - 3, documentationQuality: score - 1, compliance: score - 2 },
          strengths: ['Comprehensive multi-year evidence portfolio'],
          weaknesses: ['Minor formatting inconsistencies in appendix'],
          missingEvidence: [],
          recommendations: ['Maintain annual review cadence'],
          evaluatedAt: '2025-08-12 14:10'
        },
        reviewerScore: score,
        reviewerComment: 'Meets ACBSP V1.0 expectations.',
        reviewerId: 'REV-001',
        reviewerUpdatedAt: '2025-10-15',
        panelScore: score,
        panelNote: 'Approved by Panel A.',
        evidenceRequest: ''
      };
    });

    function seedExtraInstitutionResponses(targetMap, fws) {
      var presets = [
        { instId: 'INST-003', year: '2026-2027', fwId: 'FW-V2', criteria: fws.fw2.criteria, base: 79, hasRev: true, hasPanel: false, dept: 'Academic Quality Office', revNote: 'Good self-study documentation; expand longitudinal graduate outcome benchmarks.', aiRec: 'Attach quantitative 3-year placement trend metrics.' },
        { instId: 'INST-004', year: '2026-2027', fwId: 'FW-V2', criteria: fws.fw2.criteria, base: 75, hasRev: false, hasPanel: false, dept: 'Dean Office', revNote: '', aiRec: 'Upload signed Governing Council minutes and annual action budget.' },
        { instId: 'INST-005', year: '2024-2025', fwId: 'FW-V0', criteria: fws.fw0.criteria, base: 72, hasRev: true, hasPanel: true, dept: 'Institutional Effectiveness', revNote: 'Historical cycle expired; prioritize reaccreditation application and updated faculty matrix.', aiRec: 'Update faculty credential audit and transition to ACBSP V2.0.' }
      ];
      presets.forEach(function (p) {
        (p.criteria || []).filter(function (c) { return !c.isSupplementary; }).forEach(function (cr, idx) {
          var key = p.instId + '::' + p.year + '::' + cr.id;
          if (targetMap[key]) return;
          var sScore = Math.min(95, p.base + ((idx * 3) % 9));
          var aiScore = Math.round((sScore - 2.5) * 10) / 10;
          var revScore = (p.hasRev && idx < 15) ? Math.max(65, sScore - 2) : null;
          var panScore = (p.hasPanel && revScore !== null) ? revScore : null;
          targetMap[key] = {
            institutionId: p.instId,
            academicYear: p.year,
            frameworkId: p.fwId,
            criterionId: cr.id,
            responseText: 'Institutional self-study narrative submitted for ' + cr.name + ' under ' + p.fwId + '.',
            assignedDepartment: p.dept,
            status: idx < 15 ? 'Completed' : 'In Progress',
            selfScore: sScore,
            aiEvaluation: {
              overallScore: aiScore,
              parameters: { responseRelevance: sScore, evidenceAvailability: Math.max(60, sScore - 5), documentationQuality: sScore - 2, compliance: sScore - 1 },
              strengths: ['Clear institutional process aligned with ' + cr.code + ' guidelines.'],
              weaknesses: ['Include updated multi-year cohort data in appendix.'],
              missingEvidence: idx >= 15 ? (cr.requiredEvidence || []).slice(0, 1) : [],
              recommendations: [p.aiRec],
              evaluatedAt: p.year.slice(0, 4) + '-09-20 11:00'
            },
            reviewerScore: revScore,
            reviewerComment: revScore !== null ? p.revNote : '',
            reviewerId: revScore !== null ? 'REV-002' : null,
            reviewerUpdatedAt: revScore !== null ? p.year.slice(0, 4) + '-11-02' : null,
            panelScore: panScore,
            panelNote: panScore !== null ? 'Reviewed by Board Panel; reaccreditation action advised.' : '',
            evidenceRequest: ''
          };
        });
      });
    }
    seedExtraInstitutionResponses(responses, { fw0: fw0, fw1: fw1, fw2: fw2 });

    var feeConfig = {
      applicationFee: 2500,
      inspectionFee: 4500,
      renewalFee: 3200,
      currency: 'USD'
    };

    var payments = [
      {
        id: 'PAY-2026-101', invoiceNo: 'INV-2026-0041', institutionId: 'INST-001',
        applicationId: 'APP-2026-001', academicYear: '2026-2027',
        feeType: 'Application Fee', amount: 2500, dueDate: '2026-04-15',
        paidDate: '2026-04-02', status: 'Paid', method: 'Simulated Corporate ACH',
        transactionRef: 'SIM-ACH-904821', receiptNo: 'RCPT-2026-041'
      },
      {
        id: 'PAY-2026-102', invoiceNo: 'INV-2026-0058', institutionId: 'INST-001',
        applicationId: 'APP-2026-001', academicYear: '2026-2027',
        feeType: 'Inspection Fee', amount: 4500, dueDate: '2026-12-31',
        paidDate: '', status: 'Pending', method: '',
        transactionRef: '', receiptNo: ''
      },
      {
        id: 'PAY-2026-103', invoiceNo: 'INV-2026-0062', institutionId: 'INST-003',
        applicationId: 'APP-2026-002', academicYear: '2026-2027',
        feeType: 'Application Fee', amount: 2500, dueDate: '2026-05-30',
        paidDate: '2026-05-22', status: 'Paid', method: 'Simulated Wire Transfer',
        transactionRef: 'SIM-WIR-774120', receiptNo: 'RCPT-2026-062'
      },
      {
        id: 'PAY-2026-104', invoiceNo: 'INV-2026-0089', institutionId: 'INST-004',
        applicationId: 'APP-2026-003', academicYear: '2026-2027',
        feeType: 'Application Fee', amount: 2500, dueDate: '2026-12-28',
        paidDate: '', status: 'Pending', method: '',
        transactionRef: '', receiptNo: ''
      },
      {
        id: 'PAY-2025-044', invoiceNo: 'INV-2025-0019', institutionId: 'INST-002',
        applicationId: 'APP-2025-001', academicYear: '2025-2026',
        feeType: 'Application & Inspection Bundle', amount: 7000, dueDate: '2025-03-01',
        paidDate: '2025-02-18', status: 'Paid', method: 'Simulated Corporate Card',
        transactionRef: 'SIM-CRD-552109', receiptNo: 'RCPT-2025-019'
      },
      {
        id: 'PAY-2024-012', invoiceNo: 'INV-2024-0008', institutionId: 'INST-001',
        applicationId: 'APP-2024-001', academicYear: '2024-2025',
        feeType: 'Renewal Fee', amount: 3200, dueDate: '2024-04-01',
        paidDate: '2024-03-21', status: 'Paid', method: 'Simulated Corporate ACH',
        transactionRef: 'SIM-ACH-311092', receiptNo: 'RCPT-2024-008'
      }
    ];

    var inspections = [
      {
        id: 'INSP-2026-001',
        institutionId: 'INST-001',
        applicationId: 'APP-2026-001',
        academicYear: '2026-2027',
        scheduledDates: '2027-01-12 to 2027-01-14',
        mode: 'On-Site Peer Visit (Bhubaneswar Campus)',
        panelId: 'PAN-001',
        status: 'Scheduled',
        agenda: [
          { day: 'Day 1 (Jan 12)', time: '09:00 - 11:00', session: 'Welcome & Executive Leadership Briefing', participants: 'Dean, Board Chair, Panel A' },
          { day: 'Day 1 (Jan 12)', time: '11:30 - 15:30', session: 'Faculty & Department Chair Interviews + Credential Audit', participants: 'Dr. Rajesh Kumar, Dr. John Mathew, Department Heads' },
          { day: 'Day 2 (Jan 13)', time: '09:30 - 12:00', session: 'Student & Alumni Focus Groups + Classroom/LMS Walkthrough', participants: 'Dr. Priya Sharma, Student Council' },
          { day: 'Day 2 (Jan 13)', time: '13:30 - 16:30', session: 'Assurance of Learning Data & Financial Controls Verification', participants: 'Panel A, Finance Officer, QA Coordinator' },
          { day: 'Day 3 (Jan 14)', time: '10:00 - 11:30', session: 'Preliminary Exit Observations & Next Steps', participants: 'Executive Leadership & Full Panel' }
        ],
        requirements: [
          'Dedicated secure team workroom with campus Wi-Fi and printed evidence binders',
          'Original faculty transcripts and signed PQ/AQ verification files ready for inspection',
          'Live access to Canvas LMS and Peregrine assessment raw score exports',
          'Confirmed schedule for 12 student focus-group participants (BBA/MBA/MS)'
        ],
        checklist: [
          { id: 'CHK-1', item: 'Confirm campus visit logistics & panel hotel reservations', completed: true },
          { id: 'CHK-2', item: 'Prepare private conference room & LMS demo terminal', completed: true },
          { id: 'CHK-3', item: 'Assemble physical faculty qualification audit packets', completed: false },
          { id: 'CHK-4', item: 'Distribute focus-group calendar invites to students and alumni', completed: true },
          { id: 'CHK-5', item: 'Settle pending Inspection Fee invoice (INV-2026-0058)', completed: false }
        ],
        observations: 'Pre-visit document review complete. Panel requests physical inspection of 3 recent adjunct faculty files and live LMS walkthrough during Day 2.'
      }
    ];

    var accreditationResults = [
      {
        id: 'RES-2024-001',
        institutionId: 'INST-001',
        applicationId: 'APP-2024-001',
        academicYear: '2024-2025',
        frameworkId: 'FW-V0',
        frameworkName: 'ACBSP Foundation V0.9',
        status: 'Accredited (Prior Cycle)',
        finalScore: 84.6,
        validFrom: '2024-11-15',
        validUntil: '2026-12-31',
        certificateNo: 'ACBSP-CERT-2024-0184',
        standardScores: [
          { standardId: 'STD-1', name: 'Leadership', weightage: 15, score: 86.2 },
          { standardId: 'STD-2', name: 'Strategic Planning', weightage: 15, score: 84.0 },
          { standardId: 'STD-3', name: 'Student and Stakeholder Focus', weightage: 15, score: 85.5 },
          { standardId: 'STD-4', name: 'Measurement, Analysis and Knowledge Management', weightage: 10, score: 82.0 },
          { standardId: 'STD-5', name: 'Faculty and Staff Focus', weightage: 15, score: 83.4 },
          { standardId: 'STD-6', name: 'Educational and Business Process Management', weightage: 15, score: 87.1 },
          { standardId: 'STD-7', name: 'Organizational Performance Results', weightage: 15, score: 83.2 }
        ],
        reviewerRemarks: 'ASBM University demonstrates mature governance, strong curriculum rigor, and consistent student satisfaction.',
        panelRecommendations: 'Continue scaling direct Assurance of Learning benchmarks across newly launched MS Business Analytics tracks during 2026 reaccreditation.',
        strengths: [
          'Transparent executive governance and active Business Advisory Board',
          '100% Common Professional Components (CPC) curriculum alignment',
          'Strong 3-year CPA audit and financial reserve position'
        ],
        improvements: [
          'Increase doctoral/AQ faculty coverage in quantitative electives',
          'Standardize mid-cycle strategic KPI variance reporting'
        ]
      },
      {
        id: 'RES-2025-002',
        institutionId: 'INST-002',
        applicationId: 'APP-2025-001',
        academicYear: '2025-2026',
        frameworkId: 'FW-V1',
        frameworkName: 'ACBSP Framework V1.0',
        status: 'Accredited',
        finalScore: 89.4,
        validFrom: '2025-12-10',
        validUntil: '2030-12-31',
        certificateNo: 'ACBSP-CERT-2025-0291',
        standardScores: [
          { standardId: 'STD-1', name: 'Leadership', weightage: 15, score: 91.0 },
          { standardId: 'STD-2', name: 'Strategic Planning', weightage: 15, score: 88.5 },
          { standardId: 'STD-3', name: 'Student and Stakeholder Focus', weightage: 15, score: 90.2 },
          { standardId: 'STD-4', name: 'Measurement, Analysis and Knowledge Management', weightage: 10, score: 87.4 },
          { standardId: 'STD-5', name: 'Faculty and Staff Focus', weightage: 15, score: 89.0 },
          { standardId: 'STD-6', name: 'Educational and Business Process Management', weightage: 15, score: 90.5 },
          { standardId: 'STD-7', name: 'Organizational Performance Results', weightage: 15, score: 88.8 }
        ],
        reviewerRemarks: 'Commendable quality culture and robust faculty scholarly output.',
        panelRecommendations: 'Maintain current accreditation momentum with biennial quality assurance updates.',
        strengths: ['High graduate placement (>92%)', 'Exemplary faculty scholarly productivity'],
        improvements: ['Expand international exchange partnerships']
      }
    ];

    var collegeUsers = [
      {
        id: 'USR-101', institutionId: 'INST-001', username: 'college', password: 'college123',
        fullName: 'Dr. Margaret Bennett', email: 'm.bennett@asbm.ac.in',
        role: 'Institution Administrator', departmentAccess: ['All Departments'],
        permissions: ['Dashboard', 'Profile', 'Users', 'Application', 'Framework', 'Documentation', 'Self-Assessment', 'Payments', 'Inspection', 'Results'],
        status: 'Active', lastLogin: '2026-12-18 09:10', activityLog: ['Logged in', 'Reviewed Panel A clarification request']
      },
      {
        id: 'USR-102', institutionId: 'INST-001', username: 'dcarter', password: 'user123',
        fullName: 'Prof. Daniel Carter', email: 'd.carter@asbm.ac.in',
        role: 'Accreditation Coordinator', departmentAccess: ['All Departments'],
        permissions: ['Dashboard', 'Profile', 'Application', 'Framework', 'Documentation', 'Self-Assessment', 'Inspection', 'Results'],
        status: 'Active', lastLogin: '2026-12-17 16:45', activityLog: ['Updated Criterion 4.1 response', 'Ran simulated AI evaluation']
      },
      {
        id: 'USR-103', institutionId: 'INST-001', username: 'sbrooks', password: 'user123',
        fullName: 'Dr. Samuel Brooks', email: 's.brooks@asbm.ac.in',
        role: 'Department Head', departmentAccess: ['Finance & Accounting'],
        permissions: ['Dashboard', 'Framework', 'Documentation', 'Self-Assessment'],
        status: 'Active', lastLogin: '2026-12-16 11:20', activityLog: ['Uploaded Curriculum Assurance Report.pdf']
      },
      {
        id: 'USR-104', institutionId: 'INST-001', username: 'erostova', password: 'user123',
        fullName: 'Dr. Elena Rostova', email: 'e.rostova@asbm.ac.in',
        role: 'Faculty Member', departmentAccess: ['Marketing', 'Business Analytics'],
        permissions: ['Dashboard', 'Framework', 'Documentation', 'Self-Assessment'],
        status: 'Active', lastLogin: '2026-12-15 14:05', activityLog: ['Updated Student Satisfaction Survey.xlsx']
      },
      {
        id: 'USR-105', institutionId: 'INST-001', username: 'lgomez', password: 'user123',
        fullName: 'Ms. Laura Gomez', email: 'l.gomez@asbm.ac.in',
        role: 'Documentation Coordinator', departmentAccess: ['All Departments'],
        permissions: ['Dashboard', 'Framework', 'Documentation'],
        status: 'Active', lastLogin: '2026-12-14 10:30', activityLog: ['Archived 2025-2026 strategic evidence']
      },
      {
        id: 'USR-106', institutionId: 'INST-001', username: 'vchen', password: 'user123',
        fullName: 'Mr. Victor Chen', email: 'v.chen@asbm.ac.in',
        role: 'Finance Officer', departmentAccess: ['Finance & Accounting'],
        permissions: ['Dashboard', 'Payments', 'Documentation'],
        status: 'Active', lastLogin: '2026-12-12 09:50', activityLog: ['Downloaded Receipt RCPT-2026-041']
      },
      {
        id: 'USR-107', institutionId: 'INST-001', username: 'auditor_view', password: 'user123',
        fullName: 'Board Observer Account', email: 'board.observer@asbm.ac.in',
        role: 'Read-Only User', departmentAccess: ['All Departments'],
        permissions: ['Dashboard', 'Results'],
        status: 'Active', lastLogin: '2026-12-10 15:00', activityLog: ['Viewed Accreditation Results']
      }
    ];

    var aiConfig = {
      weights: {
        responseRelevance: 30,
        evidenceAvailability: 25,
        documentationQuality: 25,
        compliance: 20
      },
      minResponseWords: 25,
      passThreshold: 75,
      enableMissingDocDetection: true,
      autoRecommendActions: true,
      modelLabel: 'Simulated Rule-Based ACBSP Evaluator v2.0 (Frontend Prototype)'
    };

    var settings = {
      portalName: 'ACBSP Accreditation Management Portal',
      organizationShort: 'ACBSP Quality Hub',
      activeAcademicYear: '2026-2027',
      availableAcademicYears: ['2024-2025', '2025-2026', '2026-2027'],
      allowInstitutionSupplementaryCriteria: true,
      workflowDeadlines: {
        'Admin Verification': 10,
        'Payment Pending': 14,
        'Self-Assessment': 60,
        'Documentation Review': 30,
        'Panel Review': 21,
        'Site Inspection': 30,
        'Final Evaluation': 14
      },
      notifications: [
        { id: 'N-1', target: 'admin', title: 'New Application Submitted', message: 'VIT University – Business School submitted APP-2026-003 for 2026-2027.', time: '2 hours ago', read: false },
        { id: 'N-2', target: 'admin', title: 'Panel A Review Meeting', message: 'Panel A scheduled review session for ASBM University on Dec 22.', time: '1 day ago', read: false },
        { id: 'N-3', target: 'college', title: 'Inspection Fee Invoice Due', message: 'Invoice INV-2026-0058 ($4,500) is pending payment before Jan 2027 visit.', time: '3 hours ago', read: false },
        { id: 'N-4', target: 'college', title: 'Panel A Clarification Update', message: 'Panel A acknowledged your Spring 2026 Peregrine cohort upload.', time: '1 day ago', read: false }
      ],
      notificationTemplates: [
        { id: 'TPL-1', name: 'Application Submitted Confirmation', trigger: 'On Submit', subject: 'Accreditation Application Received - {{appId}}', enabled: true },
        { id: 'TPL-2', name: 'Payment Reminder Notice', trigger: 'Payment Pending > 7d', subject: 'Action Required: Invoice {{invoiceNo}} Due', enabled: true },
        { id: 'TPL-3', name: 'Reviewer Assignment Alert', trigger: 'On Reviewer Assign', subject: 'New Accreditation Review Assigned: {{institutionName}}', enabled: true },
        { id: 'TPL-4', name: 'Final Accreditation Decision', trigger: 'On Final Decision', subject: 'Official Accreditation Decision for {{institutionName}}', enabled: true }
      ],
      rolePermissions: {
        'Super Admin': ['Full Platform Control', 'Framework Publishing', 'Workflow Decisions', 'Fee & System Config'],
        'Institution Administrator': ['Full Institution Access', 'User Management', 'Application Submit', 'Payments'],
        'Accreditation Coordinator': ['Criteria Workspace', 'Documentation', 'AI Self-Assessment', 'Inspection Prep'],
        'Department Head': ['Department Criteria', 'Evidence Upload', 'Self-Assessment'],
        'Faculty Member': ['Assigned Criteria View', 'Evidence Upload'],
        'Documentation Coordinator': ['Document Upload & Versioning', 'Criteria Mapping'],
        'Finance Officer': ['Invoices & Simulated Payments', 'Receipt Download'],
        'Read-Only User': ['Dashboard View', 'Results & Certificate View']
      },
      adminProfile: {
        name: 'Dr. Alexander Sterling',
        title: 'Chief Accreditation Administrator',
        email: 'admin@acbsp-portal.org',
        phone: '+1 (913) 555-0100'
      }
    };

    var auditLogs = [
      { id: 'LOG-101', timestamp: '2026-12-18 09:15', actor: 'Dr. Margaret Bennett (college)', module: 'Authentication', action: 'Signed in to Institution Portal (ASBM University)' },
      { id: 'LOG-102', timestamp: '2026-12-17 17:40', actor: 'Super Admin (admin)', module: 'Panel Review', action: 'Updated Panel A meeting schedule for APP-2026-001' },
      { id: 'LOG-103', timestamp: '2026-12-16 14:22', actor: 'Prof. Daniel Carter', module: 'AI Self-Assessment', action: 'Executed simulated AI evaluation on Criterion 4.1' },
      { id: 'LOG-104', timestamp: '2026-12-15 11:05', actor: 'Super Admin (admin)', module: 'Frameworks', action: 'Saved draft enhancements in ACBSP Framework V3.0' },
      { id: 'LOG-105', timestamp: '2026-11-28 16:12', actor: 'Dr. Vikram Mehta', module: 'Applications', action: 'Submitted APP-2026-003 for VIT University – Business School' }
    ];

    var virtualInspections = [
      {
        id: 'VI-2027-01',
        title: 'ASBM University Reaccreditation Site Visit (Demo)',
        institutionId: 'INST-001',
        applicationId: 'APP-2026-001',
        mode: 'Online',
        venue: 'ACBSP Virtual Video Conference Room (ASBM Hub)',
        coordinator: 'Dr. Priya Sharma',
        panelMemberIds: ['REV-001', 'REV-002', 'REV-003'],
        date: '2027-01-12',
        startTime: '09:00',
        endTime: '16:30',
        timezone: 'Asia/Kolkata (IST)',
        meetingLink: 'https://meet.acbsp-demo.invalid/vi-2027-asbm-01',
        status: 'Scheduled',
        agenda: [
          { time: '09:00 - 10:00', session: 'Executive Leadership & Governance Review', lead: 'Dr. Rajesh Kumar', status: 'Scheduled' },
          { time: '10:15 - 11:45', session: 'Assurance of Learning & Curriculum Audit', lead: 'Dr. John Mathew', status: 'Scheduled' },
          { time: '13:30 - 15:00', session: 'Faculty Qualifications & Scholarly Outputs', lead: 'Dr. Anitha Rao', status: 'Scheduled' },
          { time: '15:15 - 16:30', session: 'Panel Consensus & Closing Briefing', lead: 'Dr. Priya Sharma', status: 'Scheduled' }
        ],
        criteriaObservations: {
          'FW-V2-CR-1': { score: 86, observation: 'Strong independent Board charter and quarterly executive minutes verified.', recommendation: 'Maintain chair succession roadmap.', updatedBy: 'Dr. Rajesh Kumar', updatedAt: '2026-12-10' },
          'FW-V2-CR-10': { score: 88, observation: 'Peregrine outbound scores well documented across BBA and MBA cohorts.', recommendation: 'Expand MS Business Analytics cohort sample.', updatedBy: 'Dr. John Mathew', updatedAt: '2026-12-11' }
        },
        evidenceUploads: [
          { id: 'VIE-1', name: 'Virtual_Tour_Campus_Facilities_Brief.pdf', uploadedBy: 'Prof. Daniel Carter', date: '2026-12-12', note: 'Pre-visit virtual lab & library walkthrough packet.' }
        ],
        findings: 'Preliminary documentation alignment is strong across Standards 1, 3, and 6. Verify adjunct faculty transcripts during live session.',
        recommendations: 'Recommend proceeding to final board review upon verification of 3 adjunct faculty credential files.',
        activityLogs: [
          { date: '2026-12-10 10:15', actor: 'Dr. Priya Sharma', action: 'Scheduled virtual inspection VI-2027-01 and assigned 3 panel members' },
          { date: '2026-12-12 14:40', actor: 'Prof. Daniel Carter', action: 'Uploaded pre-visit facilities packet' }
        ]
      },
      {
        id: 'VI-2027-02',
        title: 'Amity University, Haryana Initial Accreditation Review (Demo)',
        institutionId: 'INST-003',
        applicationId: 'APP-2026-002',
        mode: 'On Campus',
        venue: 'Amity Education Valley, Manesar Campus — Board Room B2',
        coordinator: 'Dr. Rajesh Kumar',
        panelMemberIds: ['REV-001', 'REV-004'],
        date: '2027-02-04',
        startTime: '10:00',
        endTime: '15:30',
        timezone: 'Asia/Kolkata (IST)',
        meetingLink: 'https://meet.acbsp-demo.invalid/vi-2027-amity-02',
        status: 'In Progress',
        agenda: [
          { time: '10:00 - 11:30', session: 'Governance & Strategic Alignment Dialogue', lead: 'Dr. Rajesh Kumar', status: 'Completed' },
          { time: '13:00 - 15:30', session: 'Faculty Workload & AQ/PQ Verification', lead: 'Dr. Anitha Rao', status: 'In Progress' }
        ],
        criteriaObservations: {
          'FW-V2-CR-1': { score: 82, observation: 'Charter reviewed; academic senate bylaws confirmed.', recommendation: 'Document annual committee effectiveness review.', updatedBy: 'Dr. Rajesh Kumar', updatedAt: '2026-12-15' }
        },
        evidenceUploads: [],
        findings: 'Initial session completed cleanly; awaiting updated faculty matrix verification.',
        recommendations: 'Provide 3-year graduate placement trend report prior to final scoring.',
        activityLogs: [
          { date: '2026-12-15 11:30', actor: 'Dr. Rajesh Kumar', action: 'Recorded observation for Criterion 1.1' }
        ]
      },
      {
        id: 'VI-2025-03',
        title: 'Apeejay School of Management Final Accreditation Inspection (Demo)',
        institutionId: 'INST-002',
        applicationId: 'APP-2025-001',
        mode: 'On Campus',
        venue: 'Sector 8 Dwarka Institutional Campus — Executive Senate Hall',
        coordinator: 'Dr. John Mathew',
        panelMemberIds: ['REV-002', 'REV-003', 'REV-005'],
        date: '2025-11-18',
        startTime: '09:30',
        endTime: '16:00',
        timezone: 'Asia/Kolkata (IST)',
        meetingLink: 'https://meet.acbsp-demo.invalid/vi-2025-apeejay-03',
        status: 'Completed',
        agenda: [
          { time: '09:30 - 12:00', session: 'Leadership & Program Rigor Evaluation', lead: 'Dr. Priya Sharma', status: 'Completed' },
          { time: '13:30 - 16:00', session: 'Exit Briefing & Final Commendations', lead: 'Dr. John Mathew', status: 'Completed' }
        ],
        criteriaObservations: {},
        evidenceUploads: [],
        findings: 'Full compliance demonstrated across all 7 ACBSP standards.',
        recommendations: 'Approved for 5-year ACBSP Accreditation.',
        activityLogs: [
          { date: '2025-11-18 16:15', actor: 'Dr. John Mathew', action: 'Marked virtual inspection VI-2025-03 Completed' }
        ]
      }
    ];

    var inspectionRecordings = [
      { id: 'REC-01', title: 'Apeejay School of Management Leadership & Exit Briefing (Demo)', inspectionId: 'VI-2025-03', institutionId: 'INST-002', sessionName: 'Exit Briefing & Final Commendations', recordingDate: '2025-11-18', duration: '01:18:40', recordedBy: 'Dr. John Mathew', urlRef: 'sim://recordings/apeejay-exit-briefing-2025.mp4', accessScope: 'Panel & Super Admin', notes: 'Simulated recording reference for prototype demonstration.' },
      { id: 'REC-02', title: 'Amity University, Haryana Governance Session Part 1 (Demo)', inspectionId: 'VI-2027-02', institutionId: 'INST-003', sessionName: 'Governance & Strategic Alignment Dialogue', recordingDate: '2026-12-15', duration: '01:04:12', recordedBy: 'Dr. Rajesh Kumar', urlRef: 'sim://recordings/amity-haryana-governance-2026.mp4', accessScope: 'Assigned Panel Only', notes: 'Contains board charter Q&A.' },
      { id: 'REC-03', title: 'ASBM University Pre-Visit Technical Check (Demo)', inspectionId: 'VI-2027-01', institutionId: 'INST-001', sessionName: 'Coordinator Tech Readiness Check', recordingDate: '2026-12-14', duration: '00:24:15', recordedBy: 'Dr. Priya Sharma', urlRef: 'sim://recordings/asbm-tech-check-2026.mp4', accessScope: 'All Portal Roles', notes: 'Audio/screen share check verified.' }
    ];

    var commTemplates = [
      { id: 'CTPL-1', name: 'Application Submission Reminder', channel: 'Email', subject: 'Reminder: Complete Your ACBSP Accreditation Application', body: 'Dear {{institutionName}}, please finalize and submit your ACBSP accreditation application before the cycle deadline.' },
      { id: 'CTPL-2', name: 'Document Submission Deadline Alert', channel: 'Email', subject: 'Action Required: Upload Missing Accreditation Evidence', body: 'Dear {{institutionName}}, please upload all mandatory standard evidence files in Year-Wise Documentation before {{date}}.' },
      { id: 'CTPL-3', name: 'Evaluation Status Update', channel: 'WhatsApp', subject: 'Evaluation Progress Update', body: 'Hello {{institutionName}}, your accreditation evaluation is currently at stage: {{status}}. Log in to view reviewer remarks.' },
      { id: 'CTPL-4', name: 'Virtual Inspection Schedule Notice', channel: 'Email', subject: 'Confirmed Virtual Site Inspection Schedule - {{institutionName}}', body: 'Your virtual inspection session has been scheduled. Please verify your agenda and meeting link in the portal.' },
      { id: 'CTPL-5', name: 'Payment Reminder Notice', channel: 'SMS', subject: 'Invoice Payment Reminder', body: 'ACBSP Portal Reminder: {{institutionName}} has a pending accreditation fee invoice. Please review Payments & Invoices.' },
      { id: 'CTPL-6', name: 'Membership Renewal Reminder', channel: 'Email', subject: 'ACBSP Institutional Membership Renewal Due', body: 'Dear {{institutionName}}, your ACBSP membership renewal date is approaching. Renew in Subscription Management to retain active status.' },
      { id: 'CTPL-7', name: 'Accreditation Approval Notification', channel: 'Email', subject: 'Congratulations! ACBSP Accreditation Approved for {{institutionName}}', body: 'We are pleased to inform {{institutionName}} that your institution has achieved ACBSP Accreditation. Download your certificate in the portal.' },
      { id: 'CTPL-8', name: 'Accreditation Expiry Alert', channel: 'WhatsApp', subject: 'Urgent: Accreditation Cycle Expiry Notice', body: 'Urgent Notice for {{institutionName}}: Your prior accreditation cycle has expired or is expiring soon. Submit a reaccreditation application.' }
    ];

    var communications = [
      { id: 'COMM-101', channel: 'Email', subject: 'Q1 Reaccreditation Evidence Deadline Reminder (Demo)', message: 'Please ensure all Standard 1-7 evidence PDFs for 2026-2027 are uploaded by January 5.', selectionType: 'stage', targetLabel: 'Application Stage: Panel Review / Under Review', recipientIds: ['INST-001', 'INST-003'], recipientCount: 2, scheduledAt: '2026-12-16 09:00', status: 'Delivered', deliveredCount: 2, pendingCount: 0, failedCount: 0, createdBy: 'Communication Administrator' },
      { id: 'COMM-102', channel: 'WhatsApp', subject: 'Virtual Site Inspection Tech Check Notice (Demo)', message: 'Panel coordinators will host a 20-minute virtual test session 48 hours before inspection.', selectionType: 'institution', targetLabel: 'Selected Institutions (ASBM University, Amity Haryana)', recipientIds: ['INST-001', 'INST-003'], recipientCount: 2, scheduledAt: '2026-12-17 11:30', status: 'Delivered', deliveredCount: 2, pendingCount: 0, failedCount: 0, createdBy: 'Super Admin' },
      { id: 'COMM-103', channel: 'SMS', subject: 'Membership Renewal & Reaccreditation Alert (Demo)', message: 'Your ACBSP institutional membership is marked Renewal Due. Please renew online.', selectionType: 'membership', targetLabel: 'Membership: Membership Renewal Due', recipientIds: ['INST-005'], recipientCount: 1, scheduledAt: '2026-12-18 10:00', status: 'Delivered', deliveredCount: 1, pendingCount: 0, failedCount: 0, createdBy: 'Communication Administrator' },
      { id: 'COMM-104', channel: 'Email', subject: 'New ACBSP V3.0 Preview Webinar Invite (Demo)', message: 'Join our upcoming orientation covering 2027 draft sustainability & AI literacy standards.', selectionType: 'institution', targetLabel: 'Country: India (Registered Institutions)', recipientIds: ['INST-001', 'INST-002', 'INST-003', 'INST-004', 'INST-005'], recipientCount: 5, scheduledAt: '2026-12-28 14:00', status: 'Scheduled', deliveredCount: 0, pendingCount: 5, failedCount: 0, createdBy: 'Communication Administrator' },
      { id: 'COMM-105', channel: 'SMS', subject: 'Pending Fee Follow-Up Alert (Demo)', message: 'Reminder to clear application invoice prior to initial review.', selectionType: 'stage', targetLabel: 'Application Stage: Application Submitted', recipientIds: ['INST-004'], recipientCount: 1, scheduledAt: '2026-12-14 15:20', status: 'Failed', deliveredCount: 0, pendingCount: 0, failedCount: 1, createdBy: 'Super Admin' }
    ];

    var socialAnnouncements = [
      { id: 'SOC-01', institutionId: 'INST-002', institutionName: 'Apeejay School of Management', country: 'India', logoText: 'ASM', logoColor: '#0f294a', category: 'Dual Business Accreditation', validity: '2025-12-10 to 2030-12-31', awardDate: '2025-12-10', description: 'Achieved 89.4% weighted score across ACBSP V1.0 standards with >92% graduate placement excellence.', website: 'https://www.apeejay.edu/asm', imageLabel: 'Accreditation Award Banner - New Delhi', channels: ['Official Website', 'LinkedIn', 'X'], content: 'Congratulations to Apeejay School of Management (New Delhi, India) on earning full 5-year ACBSP Accreditation through 2030!', status: 'Published', scheduledDate: '2025-12-12', publishedAt: '2025-12-12' },
      { id: 'SOC-02', institutionId: 'INST-006', institutionName: 'Maplewood Business University (Demo)', country: 'Canada', logoText: 'MBU', logoColor: '#0d9488', category: 'Baccalaureate & Graduate Business', validity: '2023-07-01 to 2028-06-30', awardDate: '2023-07-01', description: 'Recognized for excellence in international trade curricula and Assurance of Learning benchmarks in Ontario.', website: 'https://www.maplewoodbiz.edu.example', imageLabel: 'Maple Leaf Business Excellence Visual', channels: ['Official Website', 'LinkedIn', 'Facebook', 'Instagram'], content: 'Celebrating Maplewood Business University (Toronto, Canada) for upholding world-class ACBSP academic quality!', status: 'Published', scheduledDate: '2026-11-20', publishedAt: '2026-11-20' },
      { id: 'SOC-03', institutionId: 'INST-008', institutionName: 'Meridian Business Academy (Demo)', country: 'India', logoText: 'MBA', logoColor: '#1e4b82', category: 'Graduate Business Programs', validity: '2025-09-15 to 2030-09-14', awardDate: '2025-09-15', description: 'Accredited under ACBSP Framework V2.0 for PGDM Business Analytics & Global Operations.', website: 'https://www.meridianacademy.edu.example', imageLabel: 'Bengaluru Campus Showcase', channels: ['Official Website', 'LinkedIn', 'Instagram'], content: 'Upcoming Spotlight: Meridian Business Academy (Bengaluru, India) achieves ACBSP Framework V2.0 Accreditation!', status: 'Scheduled', scheduledDate: '2026-12-30', publishedAt: '' },
      { id: 'SOC-04', institutionId: 'INST-007', institutionName: 'Thames School of Management (Demo)', country: 'United Kingdom', logoText: 'TSM', logoColor: '#071B32', category: 'Dual Business Accreditation', validity: '2022-03-01 to 2027-02-28', awardDate: '2022-03-01', description: 'Draft feature spotlight highlighting corporate finance faculty research milestones.', website: 'https://www.thamesschool.edu.example', imageLabel: 'London Finance Symposium Graphic', channels: ['Official Website', 'X'], content: 'Draft: Discover how Thames School of Management embeds ethical corporate governance in MSc Finance.', status: 'Draft', scheduledDate: '', publishedAt: '' }
    ];

    var tickets = [
      {
        id: 'TKT-1001', institutionId: 'INST-001', category: 'Evaluation & Scoring',
        subject: 'Clarification on Adjunct Faculty Transcript Upload for Criterion 5.1',
        description: 'We uploaded 3 new adjunct lecturer CVs in Documentation Management. Should signed degree verification forms be appended to the same PDF?',
        priority: 'High', status: 'In Progress', attachments: ['Faculty Qualification Matrix.xlsx'],
        assignedDepartment: 'Academic Quality Review', assignedPerson: 'Dr. Anitha Rao',
        createdAt: '2026-12-15 09:30', assignedAt: '2026-12-15 11:00', firstResponseAt: '2026-12-15 14:20', updatedAt: '2026-12-17 16:00', resolvedAt: '',
        slaHours: 48,
        comments: [
          { author: 'Dr. Anitha Rao (Admin)', role: 'Reviewer', isInternal: false, text: 'Yes, please upload a consolidated verification annex mapped to Criterion 5.1.', date: '2026-12-15 14:20' },
          { author: 'Super Admin', role: 'Admin', isInternal: true, text: 'Internal note: Follow up before Panel A consensus call.', date: '2026-12-16 09:10' }
        ]
      },
      {
        id: 'TKT-1002', institutionId: 'INST-001', category: 'Subscription & Payment',
        subject: 'Inspection Fee Invoice INV-2026-0058 Billing Entity Update',
        description: 'Requesting finance team to reflect our updated accounts payable reference on Invoice INV-2026-0058.',
        priority: 'Medium', status: 'Assigned', attachments: [],
        assignedDepartment: 'Finance & Billing', assignedPerson: 'Finance Administrator',
        createdAt: '2026-12-17 10:15', assignedAt: '2026-12-17 12:00', firstResponseAt: '', updatedAt: '2026-12-17 12:00', resolvedAt: '',
        slaHours: 48,
        comments: []
      },
      {
        id: 'TKT-1003', institutionId: 'INST-003', category: 'Virtual Inspection',
        subject: 'Time Zone Adjustment Request for Morning Governance Panel Session',
        description: 'Our Board Chair is traveling in Europe; requesting to shift Day 1 governance session by 1 hour.',
        priority: 'Critical', status: 'Escalated', attachments: [],
        assignedDepartment: 'Inspection Coordination', assignedPerson: 'Dr. Rajesh Kumar',
        createdAt: '2026-12-10 08:00', assignedAt: '2026-12-10 09:30', firstResponseAt: '2026-12-11 10:00', updatedAt: '2026-12-14 17:00', resolvedAt: '',
        slaHours: 24,
        comments: [
          { author: 'Dr. Rajesh Kumar', role: 'Coordinator', isInternal: false, text: 'Reviewing panelist availability for revised 11:00 EST slot.', date: '2026-12-11 10:00' }
        ]
      },
      {
        id: 'TKT-1004', institutionId: 'INST-005', category: 'Membership',
        subject: 'Reaccreditation & Expired Membership Renewal Reactivation Steps',
        description: 'Confirming whether Xavier Institute of Management & Entrepreneurship should renew Institutional Membership first before submitting V2.0 reaccreditation.',
        priority: 'High', status: 'Awaiting Institution Response', attachments: [],
        assignedDepartment: 'Membership Services', assignedPerson: 'Super Admin',
        createdAt: '2026-12-16 13:00', assignedAt: '2026-12-16 14:00', firstResponseAt: '2026-12-16 15:45', updatedAt: '2026-12-16 15:45', resolvedAt: '',
        slaHours: 72,
        comments: [
          { author: 'Super Admin', role: 'Admin', isInternal: false, text: 'Yes, please renew membership in Subscription Management, then initiate APP under ACBSP Framework V2.0.', date: '2026-12-16 15:45' }
        ]
      },
      {
        id: 'TKT-1005', institutionId: 'INST-002', category: 'Documentation & Evidence',
        subject: 'Archived 2025-2026 Certificate Download Confirmation',
        description: 'Confirmed successful certificate verification and archival for cycle 2025-2030.',
        priority: 'Low', status: 'Resolved', attachments: [],
        assignedDepartment: 'Accreditation Operations', assignedPerson: 'Super Admin',
        createdAt: '2026-12-01 10:00', assignedAt: '2026-12-01 10:30', firstResponseAt: '2026-12-01 12:00', updatedAt: '2026-12-02 09:00', resolvedAt: '2026-12-02 09:00',
        slaHours: 72,
        comments: [
          { author: 'Super Admin', role: 'Admin', isInternal: false, text: 'Certificate verified and published to Results.', date: '2026-12-02 09:00' }
        ]
      }
    ];

    var subscriptionPlans = [
      { id: 'PLAN-BASIC', name: 'Basic Membership', membershipType: 'Associate', annualFee: 1800, durationMonths: 12, status: 'Active', features: 'Portal access, Framework guidelines, Standards Self-Study template' },
      { id: 'PLAN-INST', name: 'Institutional Membership', membershipType: 'Full Institutional', annualFee: 3200, durationMonths: 12, status: 'Active', features: 'Full Accreditation Workspace, AI Self-Assessment, Ticket Support' },
      { id: 'PLAN-PREM', name: 'Premium Membership', membershipType: 'Global Premier', annualFee: 5400, durationMonths: 12, status: 'Active', features: 'Priority Panel Scheduling, Custom Frameworks, Executive Analytics' },
      { id: 'PLAN-APP', name: 'Accreditation Application Membership', membershipType: 'Application Bundle', annualFee: 4200, durationMonths: 12, status: 'Active', features: 'Institutional Membership + Initial Accreditation Filing Bundle' }
    ];

    var subscriptions = [
      { id: 'SUB-001', institutionId: 'INST-001', institutionName: 'ASBM University', country: 'India', planId: 'PLAN-PREM', planName: 'Premium Membership', membershipType: 'Global Premier', startDate: '2026-01-01', endDate: '2026-12-31', renewalDate: '2026-12-31', amount: 5400, paymentStatus: 'Paid', status: 'Active', history: [{ date: '2026-01-01', action: 'Renewed Premium Membership ($5,400)' }] },
      { id: 'SUB-002', institutionId: 'INST-002', institutionName: 'Apeejay School of Management', country: 'India', planId: 'PLAN-INST', planName: 'Institutional Membership', membershipType: 'Full Institutional', startDate: '2026-02-01', endDate: '2027-01-31', renewalDate: '2027-01-31', amount: 3200, paymentStatus: 'Paid', status: 'Active', history: [{ date: '2026-02-01', action: 'Activated Institutional Membership ($3,200)' }] },
      { id: 'SUB-003', institutionId: 'INST-003', institutionName: 'Amity University, Haryana', country: 'India', planId: 'PLAN-APP', planName: 'Accreditation Application Membership', membershipType: 'Application Bundle', startDate: '2026-03-15', endDate: '2027-03-14', renewalDate: '2027-03-14', amount: 4200, paymentStatus: 'Paid', status: 'Active', history: [{ date: '2026-03-15', action: 'Enrolled in Application Bundle ($4,200)' }] },
      { id: 'SUB-004', institutionId: 'INST-004', institutionName: 'VIT University – Business School', country: 'India', planId: 'PLAN-BASIC', planName: 'Basic Membership', membershipType: 'Associate', startDate: '2026-11-15', endDate: '2027-11-14', renewalDate: '2027-11-14', amount: 1800, paymentStatus: 'Pending', status: 'Pending Payment', history: [{ date: '2026-11-15', action: 'New institution registration — pending invoice settlement' }] },
      { id: 'SUB-005', institutionId: 'INST-005', institutionName: 'Xavier Institute of Management & Entrepreneurship', country: 'India', planId: 'PLAN-INST', planName: 'Institutional Membership', membershipType: 'Full Institutional', startDate: '2025-01-01', endDate: '2025-12-31', renewalDate: '2026-12-25', amount: 3200, paymentStatus: 'Overdue', status: 'Renewal Due', history: [{ date: '2025-01-01', action: '2025 Cycle Active' }, { date: '2026-01-10', action: 'Flagged Renewal Due' }] },
      { id: 'SUB-006', institutionId: 'INST-006', institutionName: 'Maplewood Business University (Demo)', country: 'Canada', planId: 'PLAN-PREM', planName: 'Premium Membership', membershipType: 'Global Premier', startDate: '2026-04-01', endDate: '2027-03-31', renewalDate: '2027-03-31', amount: 5400, paymentStatus: 'Paid', status: 'Active', history: [{ date: '2026-04-01', action: 'Annual subscription paid' }] },
      { id: 'SUB-007', institutionId: 'INST-007', institutionName: 'Thames School of Management (Demo)', country: 'United Kingdom', planId: 'PLAN-INST', planName: 'Institutional Membership', membershipType: 'Full Institutional', startDate: '2025-03-01', endDate: '2026-02-28', renewalDate: '2026-02-28', amount: 3200, paymentStatus: 'Paid', status: 'Expired', history: [{ date: '2025-03-01', action: 'Subscribed 2025-2026' }] },
      { id: 'SUB-008', institutionId: 'INST-008', institutionName: 'Meridian Business Academy (Demo)', country: 'India', planId: 'PLAN-APP', planName: 'Accreditation Application Membership', membershipType: 'Application Bundle', startDate: '2026-05-01', endDate: '2027-04-30', renewalDate: '2027-04-30', amount: 4200, paymentStatus: 'Paid', status: 'Active', history: [{ date: '2026-05-01', action: 'Subscribed & Activated' }] }
    ];

    var finance = {
      financialYears: ['FY 2025-2026', 'FY 2026-2027', 'FY 2027-2028'],
      activeFY: 'FY 2026-2027',
      revenues: [
        { id: 'REV-TX-101', institutionId: 'INST-001', institutionName: 'ASBM University', category: 'Subscription Revenue', financialYear: 'FY 2026-2027', date: '2026-01-10', amount: 5400, method: 'Corporate ACH', refNo: 'TXN-SUB-9011', status: 'Paid', remarks: 'Premium annual subscription' },
        { id: 'REV-TX-102', institutionId: 'INST-001', institutionName: 'ASBM University', category: 'Accreditation Application Fees', financialYear: 'FY 2026-2027', date: '2026-04-02', amount: 2500, method: 'Corporate ACH', refNo: 'SIM-ACH-904821', status: 'Paid', remarks: 'APP-2026-001 filing fee' },
        { id: 'REV-TX-103', institutionId: 'INST-003', institutionName: 'Amity University, Haryana', category: 'Accreditation Application Fees', financialYear: 'FY 2026-2027', date: '2026-05-22', amount: 2500, method: 'Wire Transfer', refNo: 'SIM-WIR-774120', status: 'Paid', remarks: 'APP-2026-002 filing fee' },
        { id: 'REV-TX-104', institutionId: 'INST-006', institutionName: 'Maplewood Business University (Demo)', category: 'Subscription Revenue', financialYear: 'FY 2026-2027', date: '2026-04-05', amount: 5400, method: 'Wire Transfer', refNo: 'TXN-CA-4410', status: 'Paid', remarks: 'Canada membership renewal' },
        { id: 'REV-TX-105', institutionId: 'INST-008', institutionName: 'Meridian Business Academy (Demo)', category: 'Membership Revenue', financialYear: 'FY 2026-2027', date: '2026-05-09', amount: 4200, method: 'International Card', refNo: 'TXN-IN-8821', status: 'Paid', remarks: 'New India membership bundle' },
        { id: 'REV-TX-106', institutionId: 'INST-001', institutionName: 'ASBM University', category: 'Inspection Revenue', financialYear: 'FY 2026-2027', date: '2026-12-01', amount: 4500, method: 'Pending Invoice', refNo: 'INV-2026-0058', status: 'Pending', remarks: 'Virtual/On-site visit fee invoiced' },
        { id: 'REV-TX-107', institutionId: 'INST-002', institutionName: 'Apeejay School of Management', category: 'Inspection Revenue', financialYear: 'FY 2025-2026', date: '2025-10-18', amount: 4500, method: 'Corporate ACH', refNo: 'TXN-INSP-502', status: 'Paid', remarks: '2025 inspection settlement' },
        { id: 'REV-TX-108', institutionId: 'INST-002', institutionName: 'Apeejay School of Management', category: 'Renewal Revenue', financialYear: 'FY 2025-2026', date: '2025-12-01', amount: 3200, method: 'Corporate ACH', refNo: 'TXN-REN-509', status: 'Paid', remarks: '5-year cycle renewal' }
      ],
      budgets: [
        { id: 'BDG-1', financialYear: 'FY 2026-2027', head: 'Administration', allocated: 12000, revised: 12500 },
        { id: 'BDG-2', financialYear: 'FY 2026-2027', head: 'Employee Salaries', allocated: 28000, revised: 28000 },
        { id: 'BDG-3', financialYear: 'FY 2026-2027', head: 'Travel & Accommodation', allocated: 9000, revised: 8500 },
        { id: 'BDG-4', financialYear: 'FY 2026-2027', head: 'Inspection Expenses', allocated: 7500, revised: 8000 },
        { id: 'BDG-5', financialYear: 'FY 2026-2027', head: 'Panel Member Remuneration', allocated: 11000, revised: 11500 },
        { id: 'BDG-6', financialYear: 'FY 2026-2027', head: 'Technology & Software', allocated: 8500, revised: 9000 },
        { id: 'BDG-7', financialYear: 'FY 2026-2027', head: 'Marketing & Communication', allocated: 6000, revised: 6000 },
        { id: 'BDG-8', financialYear: 'FY 2026-2027', head: 'Office Maintenance', allocated: 4000, revised: 4000 },
        { id: 'BDG-9', financialYear: 'FY 2026-2027', head: 'Training & Development', allocated: 5500, revised: 5500 },
        { id: 'BDG-10', financialYear: 'FY 2026-2027', head: 'Other Operational Expenses', allocated: 3500, revised: 3500 },
        { id: 'BDG-11', financialYear: 'FY 2025-2026', head: 'Panel Member Remuneration', allocated: 9500, revised: 10000 },
        { id: 'BDG-12', financialYear: 'FY 2025-2026', head: 'Technology & Software', allocated: 7000, revised: 7000 }
      ],
      expenses: [
        { id: 'EXP-201', date: '2026-02-14', financialYear: 'FY 2026-2027', head: 'Technology & Software', description: 'Annual cloud portal & evaluation analytics licenses', amount: 3400, requestedBy: 'IT Operations', approvedBy: 'Finance Administrator', paymentStatus: 'Paid', workflowStatus: 'Paid', docRef: 'INV-SW-2026.pdf', remarks: 'Q1 SaaS renewal' },
        { id: 'EXP-202', date: '2026-04-20', financialYear: 'FY 2026-2027', head: 'Panel Member Remuneration', description: 'Peer review panel honorarium for Q2 evaluations', amount: 4200, requestedBy: 'Dr. Priya Sharma', approvedBy: 'Super Admin', paymentStatus: 'Paid', workflowStatus: 'Paid', docRef: 'HON-Q2-2026.pdf', remarks: 'Disbursed via ACH' },
        { id: 'EXP-203', date: '2026-07-10', financialYear: 'FY 2026-2027', head: 'Marketing & Communication', description: 'International accreditation spotlight & webinar outreach', amount: 2150, requestedBy: 'Social Media Administrator', approvedBy: 'Finance Administrator', paymentStatus: 'Paid', workflowStatus: 'Approved', docRef: 'MKT-Q3-2026.pdf', remarks: 'Approved for settlement' },
        { id: 'EXP-204', date: '2026-10-05', financialYear: 'FY 2026-2027', head: 'Inspection Expenses', description: 'Virtual inspection moderation tooling & audit packets', amount: 1850, requestedBy: 'Dr. Rajesh Kumar', approvedBy: '', paymentStatus: 'Unpaid', workflowStatus: 'Under Review', docRef: 'INSP-EXP-104.pdf', remarks: 'Pending finance verification' },
        { id: 'EXP-205', date: '2025-11-25', financialYear: 'FY 2025-2026', head: 'Panel Member Remuneration', description: 'Apeejay School of Management 2025 site inspection honorarium', amount: 3600, requestedBy: 'Dr. John Mathew', approvedBy: 'Super Admin', paymentStatus: 'Paid', workflowStatus: 'Paid', docRef: 'HON-2025-09.pdf', remarks: 'FY 2025-2026 closed' }
      ],
      reimbursements: [
        { id: 'RMB-301', applicantName: 'Dr. Rajesh Kumar', applicantType: 'Panel Member', refLabel: 'VI-2027-02 (Amity University, Haryana)', category: 'Panel Member Remuneration', financialYear: 'FY 2026-2027', expenseDate: '2026-12-15', claimedAmount: 950, approvedAmount: 950, billsRef: 'Panel_Honorarium_Claim_RK.pdf', submissionDate: '2026-12-16', approvalStatus: 'Approved', paymentStatus: 'Payment Processing' },
        { id: 'RMB-302', applicantName: 'Dr. John Mathew', applicantType: 'Panel Member', refLabel: 'VI-2025-03 (Apeejay School of Management)', category: 'Travel & Accommodation', financialYear: 'FY 2025-2026', expenseDate: '2025-11-18', claimedAmount: 1240, approvedAmount: 1180, billsRef: 'Delhi_Inspection_Receipts.pdf', submissionDate: '2025-11-21', approvalStatus: 'Paid', paymentStatus: 'Paid' },
        { id: 'RMB-303', applicantName: 'Ms. Elena Morales (Staff)', applicantType: 'Employee', refLabel: 'Annual Coordinator Workshop', category: 'Training & Development', financialYear: 'FY 2026-2027', expenseDate: '2026-11-12', claimedAmount: 620, approvedAmount: 0, billsRef: 'Workshop_Receipt.pdf', submissionDate: '2026-11-14', approvalStatus: 'Verification', paymentStatus: 'Pending' }
      ]
    };

    return {
      version: 2,
      workflowStages: WORKFLOW_STAGES,
      frameworks: frameworks,
      institutions: institutions,
      applications: applications,
      reviewers: reviewers,
      panels: panels,
      documents: documents,
      responses: responses,
      feeConfig: feeConfig,
      payments: payments,
      inspections: inspections,
      accreditationResults: accreditationResults,
      collegeUsers: collegeUsers,
      aiConfig: aiConfig,
      settings: settings,
      auditLogs: auditLogs,
      virtualInspections: virtualInspections,
      inspectionRecordings: inspectionRecordings,
      commTemplates: commTemplates,
      communications: communications,
      socialAnnouncements: socialAnnouncements,
      tickets: tickets,
      subscriptionPlans: subscriptionPlans,
      subscriptions: subscriptions,
      finance: finance
    };
  }

  var Storage = {
    getData: function () {
      try {
        var raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
          var seed = createSeedData();
          localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
          return seed;
        }
        var parsed = JSON.parse(raw);
        var needsSave = false;
        if (parsed && (!parsed.virtualInspections || !parsed.tickets || !parsed.finance || !parsed.subscriptions || !parsed.communications || !parsed.socialAnnouncements || (parsed.responses && !parsed.responses['INST-003::2026-2027::FW-V2-CR-1']))) {
          var fresh = createSeedData();
          ['virtualInspections', 'inspectionRecordings', 'commTemplates', 'communications', 'socialAnnouncements', 'tickets', 'subscriptionPlans', 'subscriptions', 'finance'].forEach(function (k) {
            if (!parsed[k]) { parsed[k] = fresh[k]; needsSave = true; }
          });
          Object.keys(fresh.responses || {}).forEach(function (rk) {
            if (!parsed.responses[rk]) { parsed.responses[rk] = fresh.responses[rk]; needsSave = true; }
          });
          // Backfill country/state/city/accreditation fields on existing institutions
          (parsed.institutions || []).forEach(function (inst) {
            var match = (fresh.institutions || []).find(function (fi) { return fi.id === inst.id; });
            if (match) {
              ['country', 'state', 'city', 'postalCode', 'accreditationCategory', 'accreditationStartDate', 'accreditationExpiryDate', 'membershipStatus'].forEach(function (fld) {
                if (inst[fld] === undefined) { inst[fld] = match[fld]; needsSave = true; }
              });
            } else {
              if (!inst.country) { inst.country = 'United States'; needsSave = true; }
              if (!inst.state) { inst.state = inst.location || ''; needsSave = true; }
            }
          });
          // Add extra multi-country demo institutions if missing
          (fresh.institutions || []).forEach(function (fi) {
            if (!(parsed.institutions || []).some(function (ei) { return ei.id === fi.id; })) {
              parsed.institutions.push(fi);
              needsSave = true;
            }
          });
          if (needsSave) localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
        }
        // Seamless migration for browsers with cached legacy 5 institution names
        var hasLegacyInst = (parsed.institutions || []).some(function (i) {
          return i.name === 'ABC Business School' || i.name === 'XYZ Institute of Management' || i.name === 'Global College of Business' || i.name === 'National School of Management' || i.name === 'Premier Institute of Technology';
        });
        if (hasLegacyInst) {
          var freshSeed = createSeedData();
          var replaceMap = [
            ['ABC BUSINESS SCHOOL', 'ASBM UNIVERSITY'],
            ['ABC Business School', 'ASBM University'],
            ['XYZ Institute of Management', 'Apeejay School of Management'],
            ['XYZ Institute', 'Apeejay School of Management'],
            ['Global College of Business', 'Amity University, Haryana'],
            ['Global College Finance', 'Amity Haryana Finance'],
            ['Global College', 'Amity University, Haryana'],
            ['National School of Management', 'VIT University – Business School'],
            ['Premier Institute of Technology', 'Xavier Institute of Management & Entrepreneurship'],
            ['Premier Institute', 'Xavier Institute of Management & Entrepreneurship'],
            ['abcbusiness.edu', 'asbm.ac.in'],
            ['xyzmanagement.edu', 'apeejay.edu'],
            ['globalbusinesscollege.edu', 'ggn.amity.edu'],
            ['nationalschoolmgmt.edu', 'vitbs.ac.in'],
            ['premiertech.edu', 'xime.org'],
            ['ABC-BS-01', 'ASBM-UB-01'],
            ['XYZ-IM-02', 'ASM-DL-02'],
            ['GCB-UB-03', 'AUH-HR-03'],
            ['NSM-GS-04', 'VIT-BS-04'],
            ['PIT-TM-05', 'XIME-KA-05']
          ];
          var jsonStr = JSON.stringify(parsed);
          replaceMap.forEach(function (pair) {
            jsonStr = jsonStr.split(pair[0]).join(pair[1]);
          });
          parsed = JSON.parse(jsonStr);
          // Also sync INST-001..005 location/address/country fields with fresh seed
          (parsed.institutions || []).forEach(function (inst) {
            var match = (freshSeed.institutions || []).find(function (fi) { return fi.id === inst.id; });
            if (match && ['INST-001', 'INST-002', 'INST-003', 'INST-004', 'INST-005'].indexOf(inst.id) !== -1) {
              ['code', 'name', 'country', 'state', 'city', 'postalCode', 'location', 'address', 'website', 'email', 'phone'].forEach(function (k) {
                inst[k] = match[k];
              });
            }
          });
          (parsed.subscriptions || []).forEach(function (s) {
            if (['INST-001', 'INST-002', 'INST-003', 'INST-004', 'INST-005'].indexOf(s.institutionId) !== -1) {
              s.country = 'India';
            }
          });
          (parsed.socialAnnouncements || []).forEach(function (a) {
            if (a.institutionId === 'INST-002') { a.country = 'India'; a.logoText = 'ASM'; }
          });
          localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
        }
        // Ensure virtualInspections have mode ('Online' / 'On Campus' / 'Hybrid') & venue
        var viMigrated = false;
        (parsed.virtualInspections || []).forEach(function (vi, idx) {
          if (!vi.mode) {
            vi.mode = idx === 0 ? 'Online' : 'On Campus';
            viMigrated = true;
          }
          if (!vi.venue) {
            var instMatch = (parsed.institutions || []).find(function (i) { return i.id === vi.institutionId; });
            vi.venue = vi.mode === 'Online'
              ? 'ACBSP Online Meeting Room'
              : ((instMatch && instMatch.address) ? (instMatch.address + ' (Campus Board Room)') : 'Institution Campus Executive Hall');
            viMigrated = true;
          }
          if (vi.meetingLink && vi.meetingLink.indexOf('vi-2027-abc-01') !== -1) {
            vi.meetingLink = 'https://meet.acbsp-demo.invalid/vi-2027-asbm-01';
            viMigrated = true;
          }
        });
        if (viMigrated) localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
        return parsed;
      } catch (e) {
        console.error('Failed to load portal data from LocalStorage:', e);
        var fallback = createSeedData();
        return fallback;
      }
    },

    saveData: function (data) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        return true;
      } catch (e) {
        console.error('LocalStorage save failed (likely quota exceeded):', e);
        return false;
      }
    },

    update: function (mutatorFn) {
      var data = this.getData();
      mutatorFn(data);
      this.saveData(data);
      return data;
    },

    resetToDefaults: function () {
      var seed = createSeedData();
      this.saveData(seed);
      return seed;
    },

    exportBackup: function () {
      return JSON.stringify(this.getData(), null, 2);
    },

    importBackup: function (jsonString) {
      var parsed = JSON.parse(jsonString);
      if (!parsed || !parsed.institutions || !parsed.frameworks) {
        throw new Error('Invalid backup JSON structure.');
      }
      this.saveData(parsed);
      return parsed;
    },

    logAudit: function (actor, moduleName, action) {
      this.update(function (data) {
        var now = new Date();
        var ts = now.getFullYear() + '-' +
          String(now.getMonth() + 1).padStart(2, '0') + '-' +
          String(now.getDate()).padStart(2, '0') + ' ' +
          String(now.getHours()).padStart(2, '0') + ':' +
          String(now.getMinutes()).padStart(2, '0');
        data.auditLogs.unshift({
          id: 'LOG-' + Date.now().toString().slice(-5),
          timestamp: ts,
          actor: actor,
          module: moduleName,
          action: action
        });
        if (data.auditLogs.length > 100) data.auditLogs.length = 100;
      });
    },

    getStorageUsageKB: function () {
      try {
        var raw = localStorage.getItem(STORAGE_KEY) || '';
        return Math.round((raw.length * 2) / 1024);
      } catch (e) {
        return 0;
      }
    },

    nextId: function (prefix) {
      return prefix + '-' + Math.random().toString(36).substring(2, 7).toUpperCase();
    }
  };

  global.AccredPortal = global.AccredPortal || {};
  global.AccredPortal.Storage = Storage;
  global.AccredPortal.WORKFLOW_STAGES = WORKFLOW_STAGES;
})(window);
