/* ==========================================================================
   Accreditation Management Portal - Institution / College Page Controllers
   ========================================================================== */

(function (global) {
  'use strict';

  var Storage = global.AccredPortal.Storage;
  var App = global.AccredPortal.App;
  var Auth = global.AccredPortal.Auth;
  var Scoring = global.AccredPortal.ScoringEngine;
  var AISim = global.AccredPortal.AISimulation;
  var FW = global.AccredPortal.FrameworkManager;
  var DocMgr = global.AccredPortal.DocumentManager;

  var College = {};

  function getContext() {
    var session = Auth.getSession();
    var data = Storage.getData();
    var instId = session ? session.institutionId : 'INST-001';
    var inst = data.institutions.find(function (i) { return i.id === instId; }) || data.institutions[0];
    var year = data.settings.activeAcademicYear || '2026-2027';
    var latestApp = data.applications.filter(function (a) { return a.institutionId === inst.id; })
      .sort(function (a, b) { return (b.submittedDate || '').localeCompare(a.submittedDate || ''); })[0] || null;
    var fwId = latestApp ? latestApp.frameworkId : inst.currentFrameworkId;
    var fw = data.frameworks.find(function (f) { return f.id === fwId; }) || data.frameworks.find(function (f) { return f.status === 'Active'; });
    return { session: session, data: data, inst: inst, year: year, app: latestApp, fw: fw };
  }

  function computeProfileCompletion(inst) {
    var fields = ['name', 'code', 'type', 'establishedYear', 'address', 'website', 'contactPerson', 'email', 'phone', 'coordinator', 'studentStrength', 'facultyStrength'];
    var filled = fields.filter(function (f) { return inst[f] !== undefined && inst[f] !== null && String(inst[f]).trim() !== ''; }).length;
    if (inst.programsOffered && inst.programsOffered.length) filled++;
    if (inst.departments && inst.departments.length) filled++;
    return Math.round((filled / (fields.length + 2)) * 100);
  }

  function guardReadOnly() {
    if (Auth.isReadOnly()) {
      App.showToast('Action disabled in Read-Only simulated role.', 'warning');
      return true;
    }
    return false;
  }

  /* ------------------------------------------------------------------------
     5.1 Institution Dashboard
     ------------------------------------------------------------------------ */
  College.initDashboard = function () {
    App.initShell({
      portalType: 'college',
      activePage: 'dashboard',
      pageTitle: 'Institution Accreditation Dashboard',
      breadcrumbs: ['Dashboard'],
      heroBanner: true,
      heroSubtitle: 'Monitor your accreditation progress, compliance, and performance in real time.'
    });
    var ctx = getContext();
    var scores = Scoring.computeInstitutionScores(ctx.data, ctx.inst.id, ctx.year, ctx.fw.id);
    var docs = ctx.data.documents.filter(function (d) { return d.institutionId === ctx.inst.id && d.academicYear === ctx.year; });
    var payRecords = ctx.data.payments.filter(function (p) { return p.institutionId === ctx.inst.id; });
    var pendingPay = payRecords.filter(function (p) { return p.status !== 'Paid'; }).reduce(function (s, p) { return s + p.amount; }, 0);
    var profilePct = computeProfileCompletion(ctx.inst);

    var heroKpis = [
      { key: 'profile', label: 'Profile Completion', val: profilePct + '%', icon: 'bi-bank2', cls: 'hero-kpi-blue', badge: 'bi-check-circle-fill' },
      { key: 'accredStatus', label: 'Accreditation Status', val: ctx.inst.accreditationStatus, icon: 'bi-patch-check-fill', cls: 'hero-kpi-green' },
      { key: 'framework', label: 'Active Framework', val: ctx.fw.name.replace('ACBSP Framework ', ''), icon: 'bi-layers-fill', cls: 'hero-kpi-purple' },
      { key: 'appStatus', label: 'Application Status', val: ctx.app ? ctx.app.status : 'Not Started', icon: 'bi-people-fill', cls: 'hero-kpi-orange' }
    ];

    document.getElementById('collegeHeroKpiRow').innerHTML = heroKpis.map(function (k) {
      return '<div class="col-6 col-xl-3"><div class="hero-kpi-card clickable-kpi ' + k.cls + ' d-flex align-items-center gap-3" data-kpi-key="' + k.key + '">' +
        '<div class="hero-kpi-icon"><i class="bi ' + k.icon + '"></i></div>' +
        '<div class="overflow-hidden flex-grow-1"><div class="hero-kpi-value text-truncate">' + App.escapeHtml(String(k.val)) + '</div><div class="hero-kpi-label text-truncate">' + k.label + '</div></div>' +
        (k.badge ? '<i class="bi ' + k.badge + ' fs-5 opacity-75"></i>' : '') +
        '</div></div>';
    }).join('');

    var kpis = [
      { key: 'standards', label: 'Total Standards', val: scores.totalStandards, icon: 'bi-journal-bookmark-fill', bg: 'bg-primary-subtle text-primary' },
      { key: 'criteria', label: 'Total Official Criteria', val: scores.totalOfficialCriteria, icon: 'bi-check-square-fill', bg: 'bg-navy-soft' },
      { key: 'completed', label: 'Completed Criteria', val: scores.completedOfficialCriteria, icon: 'bi-check-circle-fill', bg: 'bg-teal-soft' },
      { key: 'pending', label: 'Pending Criteria', val: scores.pendingOfficialCriteria, icon: 'bi-hourglass-split', bg: 'bg-warning-subtle text-warning-emphasis' },
      { key: 'docs', label: 'Uploaded Docs (' + ctx.year + ')', val: docs.length, icon: 'bi-folder-fill', bg: 'bg-success-subtle text-success' },
      { key: 'aiScore', label: 'AI Self-Assessment Avg', val: scores.overallAiScore + '%', icon: 'bi-stars', bg: 'bg-info-subtle text-info-emphasis' },
      { key: 'revScore', label: 'Reviewer Eval Score', val: scores.overallReviewerScore + '%', icon: 'bi-clipboard2-check-fill', bg: 'bg-primary-subtle text-primary' },
      { key: 'payments', label: 'Payment Status', val: pendingPay > 0 ? ('Due ' + App.formatCurrency(pendingPay)) : 'All Paid', icon: 'bi-coin', bg: pendingPay > 0 ? 'bg-warning-subtle text-warning-emphasis' : 'bg-success-subtle text-success' }
    ];

    document.getElementById('collegeKpiRow').innerHTML = kpis.map(function (k) {
      return '<div class="col-6 col-md-4 col-xl-3"><div class="kpi-card clickable-kpi d-flex align-items-center gap-3" data-kpi-key="' + k.key + '">' +
        '<div class="kpi-icon ' + k.bg + '"><i class="bi ' + k.icon + '"></i></div>' +
        '<div class="overflow-hidden"><div class="kpi-value text-truncate">' + App.escapeHtml(String(k.val)) + '</div><div class="kpi-label text-truncate">' + k.label + '</div></div></div></div>';
    }).join('');

    if (ctx.app) {
      document.getElementById('collegeStepperBox').innerHTML = App.renderWorkflowStepper(ctx.app.status);
    }

    // Dynamic AI Insight bullets
    var strongest = scores.standards.slice().sort(function (a, b) { return (b.aiScore || 0) - (a.aiScore || 0); })[0];
    var weakest = scores.standards.slice().sort(function (a, b) { return (a.aiScore || 0) - (b.aiScore || 0); })[0];
    var missingList = DocMgr.identifyMissingDocuments(ctx.data, ctx.inst.id, ctx.year, ctx.fw.id);
    document.getElementById('collegeAiInsightList').innerHTML =
      '<li><i class="bi bi-check-circle-fill text-teal me-1"></i>Strong in <strong>' + App.escapeHtml(strongest ? strongest.name : 'Leadership') + '</strong> (' + (strongest && strongest.aiScore ? strongest.aiScore + '%' : 'N/A') + ')</li>' +
      '<li><i class="bi bi-exclamation-triangle-fill text-warning me-1"></i>Focus needed on <strong>' + App.escapeHtml(weakest ? weakest.name : 'Faculty Focus') + '</strong></li>' +
      '<li><i class="bi bi-file-earmark-plus-fill text-primary me-1"></i>' + missingList.length + ' required evidence artifact(s) still missing</li>';

    // KPI Card Popup Handler
    function handleKpiClick(key) {
      var html = '';
      if (key === 'profile') {
        html = '<div class="mb-2"><strong>' + App.escapeHtml(ctx.inst.name) + '</strong> (' + App.escapeHtml(ctx.inst.code) + ') — Profile Completion: <strong>' + profilePct + '%</strong></div>' +
          '<div class="table-responsive"><table class="table table-sm table-bordered"><tbody>' +
          '<tr><th>Institution Type</th><td>' + App.escapeHtml(ctx.inst.type) + '</td><th>Coordinator</th><td>' + App.escapeHtml(ctx.inst.coordinator) + '</td></tr>' +
          '<tr><th>Students / Faculty</th><td>' + ctx.inst.studentStrength + ' / ' + ctx.inst.facultyStrength + '</td><th>Contact Email</th><td>' + App.escapeHtml(ctx.inst.email) + '</td></tr>' +
          '<tr><th>Programs</th><td colspan="3">' + App.escapeHtml((ctx.inst.programsOffered || []).join(', ')) + '</td></tr>' +
          '</tbody></table></div><a href="profile.html" class="btn btn-primary btn-sm">Edit Institution Profile</a>';
        App.openDetailModal('Institution Profile Overview', html);
      } else if (key === 'accredStatus' || key === 'appStatus') {
        html = '<p class="small"><strong>Current Accreditation Status:</strong> ' + App.statusBadge(ctx.inst.accreditationStatus) +
          (ctx.app ? ' &nbsp;|&nbsp; <strong>Application:</strong> ' + ctx.app.id + ' (' + App.statusBadge(ctx.app.status) + ')' : '') + '</p>' +
          (ctx.app ? '<div class="mb-3">' + App.renderWorkflowStepper(ctx.app.status) + '</div>' : '') +
          '<a href="application.html" class="btn btn-primary btn-sm">Open Accreditation Application</a>';
        App.openDetailModal('Accreditation & Application Status', html);
      } else if (key === 'framework' || key === 'standards') {
        html = '<div class="table-responsive"><table class="table table-sm table-hover"><thead><tr><th>Code</th><th>Standard</th><th>Weight</th><th>Completed</th><th>Self</th><th>Reviewer</th></tr></thead><tbody>' +
          scores.standards.map(function (s) {
            return '<tr><td class="fw-bold">' + s.code + '</td><td>' + App.escapeHtml(s.name) + '</td><td>' + s.weightage + '%</td><td>' + s.completedCriteria + '/' + s.totalCriteria + '</td><td>' + (s.selfScore || '-') + '%</td><td>' + (s.reviewerScore || '-') + '%</td></tr>';
          }).join('') + '</tbody></table></div><a href="framework.html" class="btn btn-primary btn-sm">Open Framework Workspace</a>';
        App.openDetailModal(ctx.fw.name + ' — Standards Breakdown', html);
      } else if (key === 'criteria' || key === 'completed' || key === 'pending' || key === 'aiScore' || key === 'revScore') {
        var rows = [];
        scores.standards.forEach(function (s) {
          s.criteria.forEach(function (c) {
            if (key === 'completed' && c.status !== 'Completed') return;
            if (key === 'pending' && c.status === 'Completed') return;
            rows.push('<tr><td class="fw-bold">' + c.code + '</td><td>' + App.escapeHtml(c.name) + '</td><td>' + App.statusBadge(c.status) + '</td><td>' + (c.selfScore !== null ? c.selfScore : '-') + '</td><td>' + (c.aiScore !== null ? c.aiScore : '-') + '</td><td>' + (c.reviewerScore !== null ? c.reviewerScore : '-') + '</td></tr>');
          });
        });
        html = '<div class="table-responsive"><table class="table table-sm table-hover"><thead><tr><th>Code</th><th>Criterion</th><th>Status</th><th>Self</th><th>AI (Sim)</th><th>Reviewer</th></tr></thead><tbody>' +
          (rows.length ? rows.join('') : '<tr><td colspan="6" class="text-center text-muted py-3">No matching criteria.</td></tr>') +
          '</tbody></table></div><a href="self-assessment.html" class="btn btn-teal btn-sm">Open AI Self-Assessment</a>';
        App.openDetailModal('Criteria & Scoring Details', html);
      } else if (key === 'docs') {
        html = '<div class="table-responsive"><table class="table table-sm table-hover"><thead><tr><th>Document</th><th>Version</th><th>Uploaded By</th><th>Date</th><th>Status</th></tr></thead><tbody>' +
          docs.map(function (d) {
            return '<tr><td class="fw-semibold">' + App.escapeHtml(d.name) + '</td><td>' + d.version + '</td><td>' + App.escapeHtml(d.uploadedBy) + '</td><td>' + d.uploadDate + '</td><td>' + App.statusBadge(d.status) + '</td></tr>';
          }).join('') + '</tbody></table></div><a href="documentation.html" class="btn btn-primary btn-sm">Manage Documents</a>';
        App.openDetailModal('Uploaded Documents (' + ctx.year + ')', html);
      } else if (key === 'payments') {
        html = '<div class="table-responsive"><table class="table table-sm table-hover"><thead><tr><th>Invoice</th><th>Fee Type</th><th>Amount</th><th>Status</th><th>Date / Due</th></tr></thead><tbody>' +
          payRecords.map(function (p) {
            return '<tr><td class="fw-bold">' + p.invoiceNo + '</td><td>' + App.escapeHtml(p.feeType) + '</td><td>' + App.formatCurrency(p.amount) + '</td><td>' + App.statusBadge(p.status) + '</td><td>' + (p.paidDate || p.dueDate) + '</td></tr>';
          }).join('') + '</tbody></table></div><a href="payments.html" class="btn btn-primary btn-sm">Open Payments & Invoices</a>';
        App.openDetailModal('Institution Fee & Payment Summary', html);
      }
    }

    document.getElementById('collegeHeroKpiRow').addEventListener('click', function (e) {
      var card = e.target.closest('[data-kpi-key]');
      if (card) handleKpiClick(card.getAttribute('data-kpi-key'));
    });
    document.getElementById('collegeKpiRow').addEventListener('click', function (e) {
      var card = e.target.closest('[data-kpi-key]');
      if (card) handleKpiClick(card.getAttribute('data-kpi-key'));
    });

    if (typeof Chart !== 'undefined') {
      var stdLabels = scores.standards.map(function (s) { return s.code + ': ' + s.name.split(' ')[0]; });
      var sampleCriteria = [];
      scores.standards.forEach(function (s) { s.criteria.forEach(function (c) { sampleCriteria.push(c); }); });
      var topC = sampleCriteria.slice(0, 10);

      var approvedDocs = docs.filter(function (d) { return d.status === 'Approved'; }).length;
      var pendingDocs = docs.filter(function (d) { return d.status !== 'Approved'; }).length;
      var missingCount = missingList.length;
      var totalEvid = Math.max(1, approvedDocs + pendingDocs + missingCount);
      var submittedPct = Math.round(((approvedDocs + pendingDocs) / totalEvid) * 100);

      var cfgStd = {
        type: 'bar',
        data: {
          labels: stdLabels,
          datasets: [{
            label: 'Completion %',
            data: scores.standards.map(function (s) { return s.totalCriteria ? Math.round((s.completedCriteria / s.totalCriteria) * 100) : 0; }),
            backgroundColor: '#0d9488',
            borderRadius: 6
          }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, max: 100 } } }
      };

      var cfgCrit = {
        type: 'bar',
        data: {
          labels: topC.map(function (c) { return c.code; }),
          datasets: [
            { label: 'Self Score', data: topC.map(function (c) { return c.selfScore || 0; }), backgroundColor: '#0f294a', borderRadius: 4 },
            { label: 'Reviewer Score', data: topC.map(function (c) { return c.reviewerScore || 0; }), backgroundColor: '#14b8a6', borderRadius: 4 }
          ]
        },
        options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, max: 100 } } }
      };

      var cfgRadar = {
        type: 'radar',
        data: {
          labels: stdLabels,
          datasets: [
            { label: 'Self-Assessment', data: scores.standards.map(function (s) { return s.selfScore || 0; }), borderColor: '#0f294a', backgroundColor: 'rgba(15,41,74,0.12)' },
            { label: 'Simulated AI Score', data: scores.standards.map(function (s) { return s.aiScore || 0; }), borderColor: '#0d9488', backgroundColor: 'rgba(13,148,136,0.15)' }
          ]
        },
        options: { responsive: true, maintainAspectRatio: false, scales: { r: { beginAtZero: true, max: 100 } } }
      };

      var cfgEvid = {
        type: 'doughnut',
        data: {
          labels: ['Approved Evidence', 'Pending Review', 'Missing Required'],
          datasets: [{ data: [approvedDocs, pendingDocs, missingCount], backgroundColor: ['#0d9488', '#f59e0b', '#dc2626'], borderWidth: 2 }]
        },
        options: { responsive: true, maintainAspectRatio: false, cutout: '68%', plugins: { legend: { display: false } } }
      };

      document.getElementById('evidenceCenterStat').innerHTML =
        '<div class="fs-4 fw-bold text-navy lh-1">' + submittedPct + '%</div><div class="small text-muted">Submitted</div>';
      document.getElementById('evidenceBreakdownLegend').innerHTML =
        '<div class="d-flex flex-column gap-2 small">' +
        '<div class="d-flex justify-content-between align-items-center"><span><i class="bi bi-square-fill text-teal me-2"></i>Approved Evidence</span><strong>' + Math.round((approvedDocs / totalEvid) * 100) + '% (' + approvedDocs + ')</strong></div>' +
        '<div class="d-flex justify-content-between align-items-center"><span><i class="bi bi-square-fill text-warning me-2"></i>Pending Review</span><strong>' + Math.round((pendingDocs / totalEvid) * 100) + '% (' + pendingDocs + ')</strong></div>' +
        '<div class="d-flex justify-content-between align-items-center"><span><i class="bi bi-square-fill text-danger me-2"></i>Missing Required</span><strong>' + Math.round((missingCount / totalEvid) * 100) + '% (' + missingCount + ')</strong></div>' +
        '<hr class="my-1">' +
        '<div class="d-flex justify-content-between align-items-center fw-bold text-navy"><span>Total Tracked</span><span>' + (approvedDocs + pendingDocs + missingCount) + '</span></div>' +
        '</div>';

      new Chart(document.getElementById('chartStdCompletion'), cfgStd);
      new Chart(document.getElementById('chartCriteriaPerf'), cfgCrit);
      new Chart(document.getElementById('chartSelfVsAi'), cfgRadar);
      new Chart(document.getElementById('chartEvidenceProgress'), cfgEvid);

      function openDashboardChartPopup(chartKey) {
        if (chartKey === 'stdCompletion') {
          var t1 = '<div class="table-responsive"><table class="table table-sm"><thead><tr><th>Standard</th><th>Completed</th><th>Total</th><th>Completion</th></tr></thead><tbody>' +
            scores.standards.map(function (s) {
              var pct = s.totalCriteria ? Math.round((s.completedCriteria / s.totalCriteria) * 100) : 0;
              return '<tr><td>' + App.escapeHtml(s.code + ': ' + s.name) + '</td><td>' + s.completedCriteria + '</td><td>' + s.totalCriteria + '</td><td class="fw-bold">' + pct + '%</td></tr>';
            }).join('') + '</tbody></table></div>';
          App.openChartModal('Standard-wise Completion (%)', cfgStd, t1);
        } else if (chartKey === 'criteriaPerf') {
          var t2 = '<div class="table-responsive"><table class="table table-sm"><thead><tr><th>Code</th><th>Criterion</th><th>Self Score</th><th>Reviewer Score</th></tr></thead><tbody>' +
            topC.map(function (c) {
              return '<tr><td class="fw-bold">' + c.code + '</td><td>' + App.escapeHtml(c.name) + '</td><td>' + (c.selfScore || '-') + '</td><td>' + (c.reviewerScore || '-') + '</td></tr>';
            }).join('') + '</tbody></table></div>';
          App.openChartModal('Criteria-wise Performance (Self vs Reviewer)', cfgCrit, t2);
        } else if (chartKey === 'selfVsAi') {
          var t3 = '<div class="table-responsive"><table class="table table-sm"><thead><tr><th>Standard</th><th>Self-Assessment</th><th>Simulated AI</th></tr></thead><tbody>' +
            scores.standards.map(function (s) {
              return '<tr><td>' + App.escapeHtml(s.code + ': ' + s.name) + '</td><td>' + (s.selfScore || '-') + '%</td><td class="text-teal fw-bold">' + (s.aiScore || '-') + '%</td></tr>';
            }).join('') + '</tbody></table></div>';
          App.openChartModal('Self-Assessment vs Simulated AI Score', cfgRadar, t3);
        } else if (chartKey === 'evidenceProgress') {
          var t4 = '<div class="table-responsive"><table class="table table-sm"><thead><tr><th>Category</th><th>Count</th><th>Share</th></tr></thead><tbody>' +
            '<tr><td>Approved Evidence</td><td>' + approvedDocs + '</td><td>' + Math.round((approvedDocs / totalEvid) * 100) + '%</td></tr>' +
            '<tr><td>Pending Review</td><td>' + pendingDocs + '</td><td>' + Math.round((pendingDocs / totalEvid) * 100) + '%</td></tr>' +
            '<tr><td>Missing Required</td><td>' + missingCount + '</td><td>' + Math.round((missingCount / totalEvid) * 100) + '%</td></tr>' +
            '</tbody></table></div>';
          App.openChartModal('Evidence Submission Progress', cfgEvid, t4);
        }
      }

      document.querySelectorAll('[data-chart], [data-chart-trigger]').forEach(function (el) {
        el.addEventListener('click', function () {
          openDashboardChartPopup(el.getAttribute('data-chart') || el.getAttribute('data-chart-trigger'));
        });
      });
    }
  };

  /* ------------------------------------------------------------------------
     5.2 Institution Profile
     ------------------------------------------------------------------------ */
  College.initProfile = function () {
    App.initShell({ portalType: 'college', activePage: 'profile', pageTitle: 'Institution Profile', breadcrumbs: ['Profile'] });
    var ctx = getContext();
    var inst = ctx.inst;

    function fillForm(i) {
      document.getElementById('profName').value = i.name || '';
      document.getElementById('profCode').value = i.code || '';
      document.getElementById('profType').value = i.type || 'Business School';
      document.getElementById('profEstYear').value = i.establishedYear || '';
      document.getElementById('profAddress').value = i.address || '';
      document.getElementById('profWebsite').value = i.website || '';
      document.getElementById('profContact').value = i.contactPerson || '';
      document.getElementById('profEmail').value = i.email || '';
      document.getElementById('profPhone').value = i.phone || '';
      document.getElementById('profCoordinator').value = i.coordinator || '';
      document.getElementById('profStudentStr').value = i.studentStrength || 0;
      document.getElementById('profFacultyStr').value = i.facultyStrength || 0;
      document.getElementById('profPrograms').value = (i.programsOffered || []).join('\n');
      document.getElementById('profDepartments').value = (i.departments || []).join('\n');

      var pct = computeProfileCompletion(i);
      document.getElementById('profileCompletionBar').style.width = pct + '%';
      document.getElementById('profileCompletionText').textContent = pct + '% Complete';
    }

    fillForm(inst);

    document.getElementById('institutionProfileForm').addEventListener('submit', function (e) {
      e.preventDefault();
      if (guardReadOnly()) return;
      var updated = {
        name: document.getElementById('profName').value.trim(),
        code: document.getElementById('profCode').value.trim(),
        type: document.getElementById('profType').value,
        establishedYear: Number(document.getElementById('profEstYear').value) || 2000,
        address: document.getElementById('profAddress').value.trim(),
        website: document.getElementById('profWebsite').value.trim(),
        contactPerson: document.getElementById('profContact').value.trim(),
        email: document.getElementById('profEmail').value.trim(),
        phone: document.getElementById('profPhone').value.trim(),
        coordinator: document.getElementById('profCoordinator').value.trim(),
        studentStrength: Number(document.getElementById('profStudentStr').value) || 0,
        facultyStrength: Number(document.getElementById('profFacultyStr').value) || 0,
        programsOffered: document.getElementById('profPrograms').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean),
        departments: document.getElementById('profDepartments').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean)
      };

      Storage.update(function (d) {
        var target = d.institutions.find(function (x) { return x.id === inst.id; });
        if (target) Object.assign(target, updated);
      });
      Storage.logAudit(ctx.session.fullName, 'Institution Profile', 'Updated profile for ' + updated.name);
      App.showToast('Institution profile saved.', 'success');
      fillForm(Object.assign({}, inst, updated));
    });
  };

  /* ------------------------------------------------------------------------
     5.3 Institution User Management & Simulated Role Switcher
     ------------------------------------------------------------------------ */
  College.initUsers = function () {
    App.initShell({ portalType: 'college', activePage: 'users', pageTitle: 'Institution User & Role Management', breadcrumbs: ['Users'] });
    document.getElementById('pageHeaderActions').innerHTML =
      '<button class="btn btn-primary btn-sm" id="addCollegeUserBtn"><i class="bi bi-person-plus-fill me-1"></i>Add Institution User</button>';

    var ALL_PERMS = ['Dashboard', 'Profile', 'Users', 'Application', 'Framework', 'Documentation', 'Self-Assessment', 'Payments', 'Inspection', 'Results'];

    function render() {
      var ctx = getContext();
      var users = ctx.data.collegeUsers.filter(function (u) { return u.institutionId === ctx.inst.id; });
      document.getElementById('collegeUsersBody').innerHTML = users.map(function (u) {
        var isCurr = ctx.session.userId === u.id;
        return '<tr class="' + (isCurr ? 'table-primary' : '') + '">' +
          '<td><div class="fw-bold text-navy">' + App.escapeHtml(u.fullName) + (isCurr ? ' <span class="badge bg-teal ms-1">Active Session</span>' : '') + '</div><div class="small text-muted">' + App.escapeHtml(u.email) + ' • <code>' + App.escapeHtml(u.username) + '</code></div></td>' +
          '<td><span class="badge bg-navy-soft">' + App.escapeHtml(u.role) + '</span></td>' +
          '<td class="small">' + App.escapeHtml((u.departmentAccess || []).join(', ')) + '</td>' +
          '<td class="small">' + (u.permissions || []).length + ' / ' + ALL_PERMS.length + ' modules</td>' +
          '<td>' + App.statusBadge(u.status) + '</td>' +
          '<td class="text-end text-nowrap">' +
          '<button class="btn btn-outline-teal btn-sm me-1 sim-role-btn" data-id="' + u.id + '" title="Simulate Login As This Role"><i class="bi bi-person-check-fill"></i> Simulate</button>' +
          '<button class="btn btn-outline-secondary btn-sm me-1 act-log-btn" data-id="' + u.id + '" title="Activity"><i class="bi bi-clock-history"></i></button>' +
          '<button class="btn btn-outline-navy btn-sm me-1 edit-usr-btn" data-id="' + u.id + '" title="Edit"><i class="bi bi-pencil-fill"></i></button>' +
          '<button class="btn btn-outline-warning btn-sm me-1 pwd-usr-btn" data-id="' + u.id + '" title="Reset Password"><i class="bi bi-key"></i></button>' +
          '<button class="btn btn-sm ' + (u.status === 'Active' ? 'btn-outline-danger' : 'btn-outline-success') + ' tog-usr-btn" data-id="' + u.id + '"><i class="bi ' + (u.status === 'Active' ? 'bi-pause-circle-fill' : 'bi-play-circle-fill') + '"></i></button>' +
          '</td></tr>';
      }).join('');
    }

    function openUserModal(userId) {
      var ctx = getContext();
      var u = userId ? ctx.data.collegeUsers.find(function (x) { return x.id === userId; }) : null;
      document.getElementById('usrModalTitle').textContent = u ? 'Edit User (' + u.username + ')' : 'Create Institution User';
      document.getElementById('usrEditId').value = u ? u.id : '';
      document.getElementById('usrFullName').value = u ? u.fullName : '';
      document.getElementById('usrUsername').value = u ? u.username : '';
      document.getElementById('usrEmail').value = u ? u.email : '';
      document.getElementById('usrRole').value = u ? u.role : 'Faculty Member';
      document.getElementById('usrDepts').value = u ? (u.departmentAccess || ['All Departments']).join(', ') : 'Management & Strategy';
      document.getElementById('usrPasswordWrap').classList.toggle('d-none', !!u);

      var perms = u ? (u.permissions || []) : ['Dashboard', 'Framework', 'Documentation'];
      document.getElementById('usrPermsBox').innerHTML = ALL_PERMS.map(function (p) {
        var chk = perms.indexOf(p) !== -1 ? 'checked' : '';
        return '<div class="form-check form-check-inline"><input class="form-check-input usr-perm-chk" type="checkbox" value="' + p + '" id="up_' + p + '" ' + chk + '><label class="form-check-label small" for="up_' + p + '">' + p + '</label></div>';
      }).join('');

      bootstrap.Modal.getOrCreateInstance(document.getElementById('collegeUserModal')).show();
    }

    document.getElementById('addCollegeUserBtn').addEventListener('click', function () {
      if (guardReadOnly()) return;
      openUserModal(null);
    });

    document.getElementById('collegeUsersBody').addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;
      var id = btn.getAttribute('data-id');
      var ctx = getContext();
      var u = ctx.data.collegeUsers.find(function (x) { return x.id === id; });
      if (!u) return;

      if (btn.classList.contains('sim-role-btn')) {
        if (Auth.switchSimulatedCollegeRole(id)) {
          App.showToast('Switched simulated session to ' + u.role + ' (' + u.fullName + ')', 'success');
          setTimeout(function () { global.location.reload(); }, 600);
        }
      } else if (btn.classList.contains('edit-usr-btn')) {
        if (guardReadOnly()) return;
        openUserModal(id);
      } else if (btn.classList.contains('tog-usr-btn')) {
        if (guardReadOnly()) return;
        Storage.update(function (d) {
          var target = d.collegeUsers.find(function (x) { return x.id === id; });
          if (target) target.status = target.status === 'Active' ? 'Inactive' : 'Active';
        });
        App.showToast('User status updated.', 'success');
        render();
      } else if (btn.classList.contains('pwd-usr-btn')) {
        if (guardReadOnly()) return;
        document.getElementById('resetPwdUserId').value = id;
        document.getElementById('resetPwdLabel').textContent = u.fullName + ' (' + u.username + ')';
        bootstrap.Modal.getOrCreateInstance(document.getElementById('resetPwdModal')).show();
      } else if (btn.classList.contains('act-log-btn')) {
        document.getElementById('usrActTitle').textContent = 'Activity Log — ' + u.fullName;
        document.getElementById('usrActBody').innerHTML = '<div class="small mb-2"><strong>Last Login:</strong> ' + (u.lastLogin || 'Never') + '</div>' +
          '<ul class="list-group list-group-flush">' + (u.activityLog || ['No recorded activity']).map(function (a) {
            return '<li class="list-group-item small">' + App.escapeHtml(a) + '</li>';
          }).join('') + '</ul>';
        bootstrap.Modal.getOrCreateInstance(document.getElementById('userActivityModal')).show();
      }
    });

    document.getElementById('collegeUserForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var editId = document.getElementById('usrEditId').value;
      var ctx = getContext();
      var perms = Array.from(document.querySelectorAll('.usr-perm-chk:checked')).map(function (x) { return x.value; });
      var depts = document.getElementById('usrDepts').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      var payload = {
        fullName: document.getElementById('usrFullName').value.trim(),
        username: document.getElementById('usrUsername').value.trim(),
        email: document.getElementById('usrEmail').value.trim(),
        role: document.getElementById('usrRole').value,
        departmentAccess: depts.length ? depts : ['All Departments'],
        permissions: perms
      };

      Storage.update(function (d) {
        if (editId) {
          var target = d.collegeUsers.find(function (x) { return x.id === editId; });
          if (target) Object.assign(target, payload);
        } else {
          d.collegeUsers.push(Object.assign({
            id: 'USR-' + Date.now().toString().slice(-4),
            institutionId: ctx.inst.id,
            password: document.getElementById('usrPassword').value.trim() || 'user123',
            status: 'Active',
            lastLogin: 'Never',
            activityLog: ['Account created by ' + ctx.session.fullName]
          }, payload));
        }
      });
      bootstrap.Modal.getInstance(document.getElementById('collegeUserModal')).hide();
      App.showToast('User saved.', 'success');
      render();
    });

    document.getElementById('resetPwdForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var id = document.getElementById('resetPwdUserId').value;
      var pwd = document.getElementById('resetPwdInput').value.trim();
      Storage.update(function (d) {
        var target = d.collegeUsers.find(function (x) { return x.id === id; });
        if (target) {
          target.password = pwd;
          target.activityLog.unshift('Password reset on ' + new Date().toISOString().slice(0, 10));
        }
      });
      bootstrap.Modal.getInstance(document.getElementById('resetPwdModal')).hide();
      App.showToast('Password updated.', 'success');
    });

    render();
  };

  /* ------------------------------------------------------------------------
     5.4 Accreditation Application
     ------------------------------------------------------------------------ */
  College.initApplication = function () {
    App.initShell({ portalType: 'college', activePage: 'application', pageTitle: 'Accreditation Application & Tracking', breadcrumbs: ['Application'] });

    function render() {
      var ctx = getContext();
      var eligibleFws = FW.getEligibleFrameworks(ctx.data, ctx.inst.type);
      document.getElementById('appFwSelect').innerHTML = eligibleFws.map(function (f) {
        return '<option value="' + f.id + '">' + App.escapeHtml(f.name) + ' (Effective ' + f.effectiveYear + ')</option>';
      }).join('');

      document.getElementById('appProgramsBox').innerHTML = (ctx.inst.programsOffered || []).map(function (p) {
        return '<div class="form-check form-check-inline"><input class="form-check-input app-prog-chk" type="checkbox" value="' + App.escapeHtml(p) + '" checked id="ap_' + p.replace(/\W/g, '') + '"><label class="form-check-label small" for="ap_' + p.replace(/\W/g, '') + '">' + App.escapeHtml(p) + '</label></div>';
      }).join('');

      var myApps = ctx.data.applications.filter(function (a) { return a.institutionId === ctx.inst.id; });
      var activeApp = myApps[0];

      if (activeApp) {
        document.getElementById('activeAppCard').classList.remove('d-none');
        document.getElementById('activeAppIdBadge').textContent = activeApp.id + ' (' + activeApp.applicationType + ')';
        document.getElementById('activeAppStatusBadge').innerHTML = App.statusBadge(activeApp.status);
        document.getElementById('activeAppStepper').innerHTML = App.renderWorkflowStepper(activeApp.status);
        document.getElementById('activeAppMeta').innerHTML =
          '<div class="col-md-4"><strong>Framework:</strong> ' + App.escapeHtml(activeApp.frameworkName) + '</div>' +
          '<div class="col-md-4"><strong>Cycle:</strong> ' + activeApp.academicYear + '</div>' +
          '<div class="col-md-4"><strong>Submitted:</strong> ' + activeApp.submittedDate + '</div>' +
          '<div class="col-12 mt-2"><strong>Programs:</strong> ' + App.escapeHtml((activeApp.programs || []).join(', ')) + '</div>' +
          '<div class="col-12 mt-2"><strong>Admin Comments:</strong> ' + App.escapeHtml(activeApp.adminComments || 'No comments yet.') + '</div>';

        var clarifBox = document.getElementById('clarificationSection');
        if (activeApp.clarificationRequest) {
          clarifBox.classList.remove('d-none');
          document.getElementById('clarifPromptText').textContent = activeApp.clarificationRequest;
          document.getElementById('clarifReplyInput').value = activeApp.institutionClarificationReply || '';
          document.getElementById('clarifAppId').value = activeApp.id;
        } else {
          clarifBox.classList.add('d-none');
        }
      }

      document.getElementById('collegeAppsHistoryBody').innerHTML = myApps.map(function (a) {
        return '<tr><td class="fw-bold text-navy">' + a.id + '</td><td>' + a.applicationType + '</td><td>' + App.escapeHtml(a.frameworkName) + '</td><td>' + a.academicYear + '</td><td>' + a.submittedDate + '</td><td>' + App.statusBadge(a.status) + '</td></tr>';
      }).join('');
    }

    function submitOrSaveApp(targetStatus) {
      if (guardReadOnly()) return;
      var ctx = getContext();
      var fwId = document.getElementById('appFwSelect').value;
      var fw = ctx.data.frameworks.find(function (f) { return f.id === fwId; });
      var appType = document.getElementById('appTypeSelect').value;
      var year = document.getElementById('appYearSelect').value;
      var progs = Array.from(document.querySelectorAll('.app-prog-chk:checked')).map(function (x) { return x.value; });
      var notes = document.getElementById('appNotesInput').value.trim();

      if (!progs.length) {
        App.showToast('Select at least one applicable program.', 'warning');
        return;
      }

      var newId = 'APP-' + year.slice(0, 4) + '-' + String(ctx.data.applications.length + 1).padStart(3, '0');
      var today = new Date().toISOString().slice(0, 10);

      Storage.update(function (d) {
        d.applications.unshift({
          id: newId,
          institutionId: ctx.inst.id,
          applicationType: appType,
          academicYear: year,
          frameworkId: fwId,
          frameworkName: fw ? fw.name : fwId,
          programs: progs,
          status: targetStatus,
          submittedDate: today,
          targetDecisionDate: '2027-08-30',
          assignedReviewerIds: [],
          assignedPanelId: '',
          adminComments: notes || (targetStatus === 'Submitted' ? 'Submitted by institution; awaiting admin verification.' : 'Saved as draft.'),
          clarificationRequest: '',
          institutionClarificationReply: '',
          history: [{ date: today, status: targetStatus, actor: ctx.session.fullName, note: targetStatus + ' application under ' + (fw ? fw.name : fwId) }]
        });
        var inst = d.institutions.find(function (i) { return i.id === ctx.inst.id; });
        if (inst) inst.currentFrameworkId = fwId;
        if (targetStatus === 'Submitted') {
          d.settings.notifications.unshift({
            id: 'N-' + Date.now(), target: 'admin', title: 'New Application Submitted',
            message: ctx.inst.name + ' submitted ' + newId + ' for ' + year + '.', time: 'Just now', read: false
          });
        }
      });
      Storage.logAudit(ctx.session.fullName, 'Applications', targetStatus + ' application ' + newId);
      App.showToast('Application ' + targetStatus.toLowerCase() + ' successfully!', 'success');
      render();
    }

    document.getElementById('newApplicationForm').addEventListener('submit', function (e) {
      e.preventDefault();
      submitOrSaveApp('Submitted');
    });
    document.getElementById('saveDraftAppBtn').addEventListener('click', function () {
      submitOrSaveApp('Draft');
    });

    document.getElementById('clarificationReplyForm').addEventListener('submit', function (e) {
      e.preventDefault();
      if (guardReadOnly()) return;
      var appId = document.getElementById('clarifAppId').value;
      var reply = document.getElementById('clarifReplyInput').value.trim();
      var ctx = getContext();
      Storage.update(function (d) {
        var a = d.applications.find(function (x) { return x.id === appId; });
        if (a) {
          a.institutionClarificationReply = reply;
          a.history.push({ date: new Date().toISOString().slice(0, 10), status: a.status, actor: ctx.session.fullName, note: 'Clarification response: ' + reply });
        }
      });
      App.showToast('Clarification response sent to Super Admin & Panel.', 'success');
      render();
    });

    render();
  };

  /* ------------------------------------------------------------------------
     5.5 Framework and Criteria Workspace
     ------------------------------------------------------------------------ */
  College.initFramework = function () {
    App.initShell({ portalType: 'college', activePage: 'framework', pageTitle: 'Framework & Criteria Workspace', breadcrumbs: ['Framework & Criteria'] });
    document.getElementById('pageHeaderActions').innerHTML =
      '<button class="btn btn-outline-navy btn-sm" id="addSuppCriterionBtn"><i class="bi bi-plus-circle-fill me-1"></i>Add Supplementary Criterion</button>';

    var ctx = getContext();
    var stdSelect = document.getElementById('wsStdFilter');
    stdSelect.innerHTML = '<option value="">All Standards</option>' + ctx.fw.standards.map(function (s) {
      return '<option value="' + s.id + '">' + App.escapeHtml(s.code + ': ' + s.name) + '</option>';
    }).join('');

    var yearSel = document.getElementById('wsYearFilter');
    yearSel.value = ctx.year;

    function render() {
      var c = getContext();
      var yr = yearSel.value;
      var sf = stdSelect.value;
      var stf = document.getElementById('wsStatusFilter').value;

      document.getElementById('wsFwHeaderBadge').textContent = c.fw.name + ' (v' + c.fw.version + ')';

      var criteria = c.fw.criteria.filter(function (cr) {
        if (cr.isSupplementary && cr.institutionId && cr.institutionId !== c.inst.id) return false;
        if (sf && cr.standardId !== sf) return false;
        var resp = c.data.responses[c.inst.id + '::' + yr + '::' + cr.id];
        var st = resp ? resp.status : 'Pending';
        if (stf && st !== stf) return false;
        return true;
      }).sort(function (a, b) { return a.order - b.order; });

      var docs = c.data.documents.filter(function (d) { return d.institutionId === c.inst.id && d.academicYear === yr; });

      document.getElementById('workspaceCriteriaList').innerHTML = criteria.length ? criteria.map(function (cr) {
        var std = c.fw.standards.find(function (s) { return s.id === cr.standardId; });
        var key = c.inst.id + '::' + yr + '::' + cr.id;
        var resp = c.data.responses[key] || { status: 'Pending', assignedDepartment: 'Office of the Dean', responseText: '', selfScore: '' };
        var linked = docs.filter(function (d) { return d.criterionId === cr.id; });

        return '<div class="enterprise-card mb-3">' +
          '<div class="card-header d-flex flex-wrap justify-content-between align-items-center gap-2">' +
          '<div class="d-flex flex-wrap align-items-center gap-2 min-w-0">' +
          (cr.isSupplementary ? '<span class="supplementary-badge">Institution-Defined Supplementary</span>' : '<span class="badge bg-navy-soft">' + (std ? std.code : cr.standardId) + '</span>') +
          '<strong class="text-navy">' + App.escapeHtml(cr.code + ' — ' + cr.name) + '</strong>' +
          '</div>' +
          '<div class="d-flex align-items-center gap-2 flex-shrink-0">' + App.statusBadge(resp.status || 'Pending') +
          '<button class="btn btn-primary btn-sm py-1 px-2 open-cr-edit-btn" data-id="' + cr.id + '"><i class="bi bi-pencil-fill-square me-1"></i>Edit Response</button></div></div>' +
          '<div class="card-body">' +
          '<div class="row g-3 small">' +
          '<div class="col-lg-6">' +
          '<div class="workspace-section-box">' +
          '<div class="mb-2"><strong class="text-navy d-block mb-1"><i class="bi bi-info-circle-fill text-teal me-1"></i>Criterion Description</strong><div>' + App.escapeHtml(cr.description) + '</div></div>' +
          '<div class="mb-2"><strong class="text-navy d-block mb-1"><i class="bi bi-journal-check text-primary me-1"></i>Evaluation Guidelines</strong><div class="text-muted">' + App.escapeHtml(cr.guidelines) + '</div></div>' +
          '<div class="mb-2"><strong class="text-navy d-block mb-1"><i class="bi bi-diagram-2-fill text-navy me-1"></i>Sub-Criteria</strong><div>' + ((cr.subCriteria && cr.subCriteria.length) ? cr.subCriteria.map(function (sc) { return '<div class="text-muted">&bull; ' + App.escapeHtml(sc) + '</div>'; }).join('') : '<span class="text-muted">None</span>') + '</div></div>' +
          '<div><strong class="text-navy d-block mb-1"><i class="bi bi-file-earmark-text-fill text-teal me-1"></i>Required Documents</strong><div class="d-flex flex-wrap gap-1">' +
          (cr.requiredEvidence || []).map(function (re) { return '<span class="evidence-chip">' + App.escapeHtml(re) + '</span>'; }).join('') +
          '</div></div></div></div>' +
          '<div class="col-lg-6">' +
          '<div class="workspace-section-box d-flex flex-column gap-2">' +
          '<div class="p-2 rounded bg-white border">' +
          '<div class="d-flex flex-wrap justify-content-between align-items-center gap-1 mb-1">' +
          '<strong class="text-navy"><i class="bi bi-chat-square-text-fill text-teal me-1"></i>Institution Response</strong>' +
          '<span class="badge bg-light text-dark border">' + App.escapeHtml(resp.assignedDepartment || 'Unassigned') + '</span></div>' +
          '<div>' + (resp.responseText ? App.escapeHtml(resp.responseText) : '<em class="text-muted">No response entered yet.</em>') + '</div></div>' +
          '<div class="d-flex flex-wrap gap-2">' +
          '<span class="badge bg-white text-dark border px-2 py-1">Self Score: <strong>' + (resp.selfScore !== null && resp.selfScore !== undefined && resp.selfScore !== '' ? resp.selfScore : '-') + '</strong></span>' +
          '<span class="badge bg-teal-soft px-2 py-1">AI (Sim): <strong>' + (resp.aiEvaluation ? resp.aiEvaluation.overallScore : '-') + '</strong></span>' +
          '<span class="badge bg-primary-subtle text-primary px-2 py-1">Reviewer Score: <strong>' + (resp.reviewerScore !== null && resp.reviewerScore !== undefined ? resp.reviewerScore : '-') + '</strong></span>' +
          '</div>' +
          '<div><strong class="text-navy d-block mb-1"><i class="bi bi-paperclip me-1"></i>Evidence Attachments (' + linked.length + ')</strong>' +
          '<div class="d-flex flex-wrap gap-1">' +
          (linked.length ? linked.map(function (d) { return '<span class="evidence-chip"><i class="bi bi-file-earmark-check-fill text-teal"></i>' + App.escapeHtml(d.name) + '</span>'; }).join('') : '<span class="text-muted">None attached</span>') +
          '</div></div>' +
          (resp.reviewerComment ? '<div class="workspace-comment-box"><strong class="text-primary d-block mb-1"><i class="bi bi-chat-left-quote-fill me-1"></i>Reviewer Comments</strong><div>' + App.escapeHtml(resp.reviewerComment) + '</div></div>' : '') +
          (resp.evidenceRequest ? '<div class="alert alert-warning py-2 px-3 mb-0 small"><i class="bi bi-exclamation-triangle-fill me-1"></i><strong>Evidence Requested:</strong> ' + App.escapeHtml(resp.evidenceRequest) + '</div>' : '') +
          '</div></div></div></div></div>';
      }).join('') : '<div class="enterprise-card p-4 text-center text-muted">No criteria match the selected filters.</div>';
    }

    document.getElementById('workspaceCriteriaList').addEventListener('click', function (e) {
      var btn = e.target.closest('.open-cr-edit-btn');
      if (!btn) return;
      if (guardReadOnly()) return;
      var crId = btn.getAttribute('data-id');
      var c = getContext();
      var yr = yearSel.value;
      var cr = c.fw.criteria.find(function (x) { return x.id === crId; });
      var resp = c.data.responses[c.inst.id + '::' + yr + '::' + crId] || {};

      document.getElementById('editCrId').value = crId;
      document.getElementById('editCrTitle').textContent = cr.code + ' — ' + cr.name;
      document.getElementById('editCrDept').innerHTML = (c.inst.departments || ['Office of the Dean']).concat(['Office of the Dean']).map(function (dep) {
        return '<option value="' + App.escapeHtml(dep) + '" ' + (resp.assignedDepartment === dep ? 'selected' : '') + '>' + App.escapeHtml(dep) + '</option>';
      }).join('');
      document.getElementById('editCrStatus').value = resp.status || 'In Progress';
      document.getElementById('editCrScore').value = resp.selfScore !== null && resp.selfScore !== undefined ? resp.selfScore : '';
      document.getElementById('editCrResponse').value = resp.responseText || '';
      bootstrap.Modal.getOrCreateInstance(document.getElementById('editCriterionResponseModal')).show();
    });

    document.getElementById('editCriterionResponseForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var c = getContext();
      var yr = yearSel.value;
      var crId = document.getElementById('editCrId').value;
      var dept = document.getElementById('editCrDept').value;
      var status = document.getElementById('editCrStatus').value;
      var score = document.getElementById('editCrScore').value.trim();
      var text = document.getElementById('editCrResponse').value.trim();

      Storage.update(function (d) {
        var key = c.inst.id + '::' + yr + '::' + crId;
        if (!d.responses[key]) {
          d.responses[key] = { institutionId: c.inst.id, academicYear: yr, frameworkId: c.fw.id, criterionId: crId };
        }
        d.responses[key].assignedDepartment = dept;
        d.responses[key].status = status;
        d.responses[key].selfScore = score === '' ? null : Number(score);
        d.responses[key].responseText = text;
      });
      bootstrap.Modal.getInstance(document.getElementById('editCriterionResponseModal')).hide();
      App.showToast('Criterion response saved.', 'success');
      render();
    });

    document.getElementById('addSuppCriterionBtn').addEventListener('click', function () {
      if (guardReadOnly()) return;
      var c = getContext();
      document.getElementById('suppStdSelect').innerHTML = c.fw.standards.map(function (s) {
        return '<option value="' + s.id + '">' + App.escapeHtml(s.code + ': ' + s.name) + '</option>';
      }).join('');
      bootstrap.Modal.getOrCreateInstance(document.getElementById('suppCriterionModal')).show();
    });

    document.getElementById('suppCriterionForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var c = getContext();
      var stdId = document.getElementById('suppStdSelect').value;
      var code = document.getElementById('suppCode').value.trim();
      var name = document.getElementById('suppName').value.trim();
      var desc = document.getElementById('suppDesc').value.trim();
      var guide = document.getElementById('suppGuide').value.trim();

      Storage.update(function (d) {
        var fw = d.frameworks.find(function (f) { return f.id === c.fw.id; });
        fw.criteria.push({
          id: 'SUPP-' + c.inst.id + '-' + Date.now().toString().slice(-4),
          frameworkId: fw.id,
          standardId: stdId,
          code: code,
          name: name + ' (Institution-Defined)',
          description: desc,
          guidelines: guide,
          requiredEvidence: ['Internal Assessment Evidence.pdf'],
          maxScore: 100,
          weightage: 0,
          mandatory: false,
          applicableTypes: [c.inst.type],
          effectiveFrameworkVersion: fw.id,
          scoringRules: 'Internal parameter only. Excluded from official ACBSP score.',
          subCriteria: [],
          order: fw.criteria.length + 1,
          isSupplementary: true,
          institutionId: c.inst.id
        });
      });
      bootstrap.Modal.getInstance(document.getElementById('suppCriterionModal')).hide();
      App.showToast('Supplementary criterion added (isolated from official scoring).', 'success');
      render();
    });

    stdSelect.addEventListener('change', render);
    yearSel.addEventListener('change', render);
    document.getElementById('wsStatusFilter').addEventListener('change', render);
    render();
  };

  /* ------------------------------------------------------------------------
     5.6 Documentation Management (Year-wise + HTML5 Drag & Drop)
     ------------------------------------------------------------------------ */
  College.initDocumentation = function () {
    App.initShell({ portalType: 'college', activePage: 'documentation', pageTitle: 'Year-Wise Documentation Management', breadcrumbs: ['Documentation'] });
    var ctx = getContext();

    var yearSel = document.getElementById('docYearSelect');
    yearSel.value = ctx.year;
    var critSel = document.getElementById('docUploadCriterion');
    critSel.innerHTML = ctx.fw.criteria.map(function (c) {
      return '<option value="' + c.id + '">' + App.escapeHtml(c.code + ' — ' + c.name) + '</option>';
    }).join('');

    function render() {
      var c = getContext();
      var yr = yearSel.value;
      var q = document.getElementById('docSearchInput').value.trim().toLowerCase();
      var docs = c.data.documents.filter(function (d) {
        return d.institutionId === c.inst.id && d.academicYear === yr &&
          (!q || d.name.toLowerCase().indexOf(q) !== -1 || (d.description || '').toLowerCase().indexOf(q) !== -1);
      });

      document.getElementById('docTableBody').innerHTML = docs.length ? docs.map(function (d) {
        var cr = c.fw.criteria.find(function (x) { return x.id === d.criterionId; });
        return '<tr>' +
          '<td><div class="d-flex align-items-center gap-2"><i class="bi ' + DocMgr.getFileIconClass(d.name) + ' fs-5"></i>' +
          '<div><div class="fw-semibold text-navy">' + App.escapeHtml(d.name) + '</div><div class="small text-muted">' + App.escapeHtml(d.description || '') + '</div></div></div></td>' +
          '<td class="small">' + (cr ? '<span class="badge bg-navy-soft">' + App.escapeHtml(cr.code) + '</span> ' + App.escapeHtml(cr.name) : App.escapeHtml(d.criterionId)) + '</td>' +
          '<td><span class="badge bg-light text-dark border">' + App.escapeHtml(d.version) + '</span><div class="small text-muted">' + DocMgr.formatSize(d.sizeBytes) + '</div></td>' +
          '<td class="small">' + App.escapeHtml(d.uploadedBy) + '<div class="text-muted">' + d.uploadDate + '</div></td>' +
          '<td>' + App.statusBadge(d.status) + '</td>' +
          '<td class="text-end text-nowrap">' +
          '<button class="btn btn-outline-navy btn-sm py-0 px-2 me-1 preview-doc-btn" data-id="' + d.id + '" title="Preview"><i class="bi bi-eye-fill"></i></button>' +
          '<button class="btn btn-outline-teal btn-sm py-0 px-2 me-1 dl-doc-btn" data-id="' + d.id + '" title="Download"><i class="bi bi-download"></i></button>' +
          '<button class="btn btn-outline-secondary btn-sm py-0 px-2 me-1 replace-doc-btn" data-id="' + d.id + '" title="Replace Version"><i class="bi bi-arrow-repeat"></i></button>' +
          '<button class="btn btn-outline-danger btn-sm py-0 px-2 del-doc-btn" data-id="' + d.id + '" title="Delete"><i class="bi bi-trash-fill"></i></button>' +
          '</td></tr>';
      }).join('') : '<tr><td colspan="6" class="text-center py-4 text-muted">No documents uploaded for ' + yr + '.</td></tr>';

      // Missing Document Identification
      var missing = DocMgr.identifyMissingDocuments(c.data, c.inst.id, yr, c.fw.id);
      document.getElementById('missingDocsBadge').textContent = missing.length + ' Missing';
      document.getElementById('missingDocsList').innerHTML = missing.length ? missing.slice(0, 8).map(function (m) {
        return '<li class="list-group-item d-flex justify-content-between align-items-center small py-2">' +
          '<div><strong class="text-navy">' + App.escapeHtml(m.criterionCode) + ':</strong> ' + App.escapeHtml(m.requiredDocument) + '</div>' +
          (m.mandatory ? '<span class="badge bg-danger-subtle text-danger">Required</span>' : '<span class="badge bg-secondary-subtle text-secondary">Optional</span>') +
          '</li>';
      }).join('') : '<li class="list-group-item text-success small py-3"><i class="bi bi-check-circle-fill me-1"></i>All required evidence documents are mapped for ' + yr + '!</li>';
    }

    function handleFiles(fileList) {
      if (guardReadOnly()) return;
      var files = Array.from(fileList || []);
      if (!files.length) return;
      var c = getContext();
      var yr = yearSel.value;
      var critId = critSel.value;
      var desc = document.getElementById('docUploadDesc').value.trim();

      files.forEach(function (file) {
        DocMgr.readFileForStorage(file, function (err, parsed) {
          if (err) { App.showToast(err.message, 'danger'); return; }
          Storage.update(function (d) {
            d.documents.unshift({
              id: 'DOC-' + Date.now().toString().slice(-5) + Math.floor(Math.random() * 10),
              institutionId: c.inst.id,
              academicYear: yr,
              criterionId: critId,
              name: parsed.name,
              fileType: parsed.fileType,
              sizeBytes: parsed.sizeBytes,
              version: 'v1.0',
              description: desc || 'Uploaded evidence artifact for ' + yr,
              uploadedBy: c.session.fullName,
              uploadDate: new Date().toISOString().slice(0, 10),
              status: 'Pending Review',
              dataUrl: parsed.dataUrl,
              previewText: parsed.previewText
            });
          });
          if (parsed.largeBinaryNotice) {
            App.showToast(parsed.name + ' metadata saved (large binary >500 KB omitted from LocalStorage).', 'warning');
          } else {
            App.showToast('Uploaded ' + parsed.name, 'success');
          }
          render();
        });
      });
    }

    var dropZone = document.getElementById('docDropZone');
    var fileInput = document.getElementById('docFileInput');
    dropZone.addEventListener('click', function () { fileInput.click(); });
    fileInput.addEventListener('change', function (e) { handleFiles(e.target.files); fileInput.value = ''; });
    dropZone.addEventListener('dragover', function (e) { e.preventDefault(); dropZone.classList.add('drag-over'); });
    dropZone.addEventListener('dragleave', function () { dropZone.classList.remove('drag-over'); });
    dropZone.addEventListener('drop', function (e) {
      e.preventDefault();
      dropZone.classList.remove('drag-over');
      handleFiles(e.dataTransfer.files);
    });

    var replaceTargetId = null;
    var replaceInput = document.getElementById('replaceFileInput');
    replaceInput.addEventListener('change', function (e) {
      var file = e.target.files[0];
      if (!file || !replaceTargetId) return;
      DocMgr.readFileForStorage(file, function (err, parsed) {
        if (err) { App.showToast(err.message, 'danger'); return; }
        Storage.update(function (d) {
          var doc = d.documents.find(function (x) { return x.id === replaceTargetId; });
          if (doc) {
            var vNum = parseFloat((doc.version || 'v1.0').replace('v', '')) || 1;
            doc.name = parsed.name;
            doc.sizeBytes = parsed.sizeBytes;
            doc.dataUrl = parsed.dataUrl;
            doc.previewText = parsed.previewText;
            doc.version = 'v' + (vNum + 1).toFixed(1);
            doc.uploadDate = new Date().toISOString().slice(0, 10);
            doc.status = 'Pending Review';
          }
        });
        App.showToast('Document replaced & version incremented.', 'success');
        render();
      });
      replaceInput.value = '';
    });

    document.getElementById('docTableBody').addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;
      var id = btn.getAttribute('data-id');
      var c = getContext();
      var doc = c.data.documents.find(function (x) { return x.id === id; });
      if (!doc) return;

      if (btn.classList.contains('preview-doc-btn')) {
        document.getElementById('docPreviewTitle').textContent = doc.name + ' (' + doc.version + ')';
        var body = document.getElementById('docPreviewBody');
        if (doc.dataUrl && doc.fileType && doc.fileType.indexOf('image/') === 0) {
          body.innerHTML = '<img src="' + doc.dataUrl + '" class="img-fluid rounded border" alt="Preview">';
        } else if (doc.dataUrl && doc.fileType === 'application/pdf') {
          body.innerHTML = '<iframe src="' + doc.dataUrl + '" style="width:100%;height:420px;" class="border rounded"></iframe>';
        } else {
          body.innerHTML = '<div class="p-3 bg-light border rounded"><pre class="mb-0 small" style="white-space:pre-wrap;">' + App.escapeHtml(doc.previewText || 'Document metadata preview.') + '</pre></div>';
        }
        bootstrap.Modal.getOrCreateInstance(document.getElementById('docPreviewModal')).show();
      } else if (btn.classList.contains('dl-doc-btn')) {
        DocMgr.downloadDocument(doc);
      } else if (btn.classList.contains('replace-doc-btn')) {
        if (guardReadOnly()) return;
        replaceTargetId = id;
        replaceInput.click();
      } else if (btn.classList.contains('del-doc-btn')) {
        if (guardReadOnly()) return;
        App.confirmAction('Delete Document', 'Remove <strong>' + App.escapeHtml(doc.name) + '</strong>?', function () {
          Storage.update(function (d) { d.documents = d.documents.filter(function (x) { return x.id !== id; }); });
          App.showToast('Document deleted.', 'success');
          render();
        }, 'btn-danger');
      }
    });

    yearSel.addEventListener('change', render);
    document.getElementById('docSearchInput').addEventListener('input', render);
    render();
  };

  /* ------------------------------------------------------------------------
     5.7 AI Self-Assessment Workspace (Simulated)
     ------------------------------------------------------------------------ */
  College.initSelfAssessment = function () {
    App.initShell({ portalType: 'college', activePage: 'self-assessment', pageTitle: 'AI-Assisted Self-Assessment (Simulated)', breadcrumbs: ['AI Self-Assessment'] });
    var ctx = getContext();

    var crSelect = document.getElementById('aiCriterionSelect');
    crSelect.innerHTML = ctx.fw.criteria.map(function (c) {
      return '<option value="' + c.id + '">' + App.escapeHtml(c.code + ' — ' + c.name) + (c.isSupplementary ? ' [Supplementary]' : '') + '</option>';
    }).join('');

    function loadCriterion() {
      var c = getContext();
      var crId = crSelect.value;
      var cr = c.fw.criteria.find(function (x) { return x.id === crId; });
      var key = c.inst.id + '::' + c.year + '::' + crId;
      var resp = c.data.responses[key] || {};
      var docs = c.data.documents.filter(function (d) { return d.institutionId === c.inst.id && d.academicYear === c.year && d.criterionId === crId; });

      document.getElementById('aiCrGuideBox').innerHTML =
        '<strong>' + App.escapeHtml(cr.code + ': ' + cr.name) + '</strong><br>' +
        '<span class="text-muted">' + App.escapeHtml(cr.description) + '</span><br>' +
        '<small class="text-teal">Required Evidence: ' + App.escapeHtml((cr.requiredEvidence || []).join(', ')) + '</small>';

      document.getElementById('aiResponseTextarea').value = resp.responseText || '';
      document.getElementById('aiLinkedDocsBox').innerHTML = docs.length
        ? '<div class="d-flex flex-wrap gap-2">' + docs.map(function (d) { return '<span class="evidence-chip"><i class="bi bi-file-earmark-check-fill text-teal"></i>' + App.escapeHtml(d.name) + ' (' + d.status + ')</span>'; }).join('') + '</div>'
        : '<span class="text-muted small">No supporting evidence mapped yet. Upload documents in Documentation Management or attach below.</span>';

      renderAiResult(resp.aiEvaluation);
    }

    function renderAiResult(ev) {
      var panel = document.getElementById('aiResultPanel');
      if (!ev) {
        panel.innerHTML = '<div class="text-center py-5 text-muted"><i class="bi bi-stars fs-1 d-block mb-2 text-teal"></i>Enter your institutional response and click <strong>Run Simulated AI Evaluation</strong> to see score breakdown and recommendations.</div>';
        return;
      }
      var p = ev.parameters;
      panel.innerHTML =
        '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 p-3 rounded bg-navy text-white">' +
        '<div><div class="small text-white-50">Simulated Overall AI Score</div><div class="fs-2 fw-bold">' + ev.overallScore + ' / 100</div></div>' +
        '<div class="text-end"><span class="badge bg-teal">Indicative Preview</span><div class="small text-white-50 mt-1">' + ev.evaluatedAt + '</div></div></div>' +
        '<div class="table-responsive mb-3"><table class="table table-sm table-bordered mb-0"><thead><tr><th>Evaluation Parameter</th><th class="text-end">Score</th></tr></thead><tbody>' +
        '<tr><td>Response Relevance</td><td class="text-end fw-bold">' + p.responseRelevance + ' / 100</td></tr>' +
        '<tr><td>Evidence Availability</td><td class="text-end fw-bold">' + p.evidenceAvailability + ' / 100</td></tr>' +
        '<tr><td>Documentation Quality</td><td class="text-end fw-bold">' + p.documentationQuality + ' / 100</td></tr>' +
        '<tr><td>Compliance Alignment</td><td class="text-end fw-bold">' + p.compliance + ' / 100</td></tr>' +
        '</tbody></table></div>' +
        '<div class="mb-2"><strong class="small text-success"><i class="bi bi-check-circle-fill me-1"></i>Strengths</strong><ul class="small mb-2 ps-3">' + ev.strengths.map(function (s) { return '<li>' + App.escapeHtml(s) + '</li>'; }).join('') + '</ul></div>' +
        '<div class="mb-2"><strong class="small text-warning-emphasis"><i class="bi bi-exclamation-triangle-fill me-1"></i>Areas for Improvement</strong><ul class="small mb-2 ps-3">' + ev.weaknesses.map(function (w) { return '<li>' + App.escapeHtml(w) + '</li>'; }).join('') + '</ul></div>' +
        '<div class="mb-2"><strong class="small text-danger"><i class="bi bi-file-earmark-x-fill me-1"></i>Missing Evidence</strong><div class="small">' + (ev.missingEvidence.length ? App.escapeHtml(ev.missingEvidence.join(', ')) : '<span class="text-success">All expected evidence artifacts detected.</span>') + '</div></div>' +
        '<div><strong class="small text-navy"><i class="bi bi-lightbulb-fill me-1"></i>Recommended Actions</strong><ul class="small mb-0 ps-3">' + ev.recommendations.map(function (r) { return '<li>' + App.escapeHtml(r) + '</li>'; }).join('') + '</ul></div>';
    }

    document.getElementById('runSimulatedAiBtn').addEventListener('click', function () {
      if (guardReadOnly()) return;
      var c = getContext();
      var crId = crSelect.value;
      var cr = c.fw.criteria.find(function (x) { return x.id === crId; });
      var text = document.getElementById('aiResponseTextarea').value.trim();
      var docs = c.data.documents.filter(function (d) { return d.institutionId === c.inst.id && d.academicYear === c.year && d.criterionId === crId; });

      var simResult = AISim.evaluateCriterion(c.data, cr, text, docs);
      Storage.update(function (d) {
        var key = c.inst.id + '::' + c.year + '::' + crId;
        if (!d.responses[key]) {
          d.responses[key] = { institutionId: c.inst.id, academicYear: c.year, frameworkId: c.fw.id, criterionId: crId, assignedDepartment: 'Office of the Dean' };
        }
        d.responses[key].responseText = text;
        d.responses[key].status = text ? 'Completed' : 'In Progress';
        d.responses[key].aiEvaluation = simResult;
        if (d.responses[key].selfScore === null || d.responses[key].selfScore === undefined) {
          d.responses[key].selfScore = Math.round(simResult.overallScore);
        }
      });
      Storage.logAudit(c.session.fullName, 'AI Self-Assessment', 'Ran simulated AI evaluation on ' + cr.code + ' (Score: ' + simResult.overallScore + ')');
      App.showToast('Simulated AI evaluation completed (' + simResult.overallScore + '/100).', 'success');
      renderAiResult(simResult);
    });

    document.getElementById('aiQuickFile').addEventListener('change', function (e) {
      if (guardReadOnly()) return;
      var file = e.target.files[0];
      if (!file) return;
      var c = getContext();
      var crId = crSelect.value;
      DocMgr.readFileForStorage(file, function (err, parsed) {
        if (err) { App.showToast(err.message, 'danger'); return; }
        Storage.update(function (d) {
          d.documents.unshift({
            id: 'DOC-' + Date.now().toString().slice(-5),
            institutionId: c.inst.id,
            academicYear: c.year,
            criterionId: crId,
            name: parsed.name,
            fileType: parsed.fileType,
            sizeBytes: parsed.sizeBytes,
            version: 'v1.0',
            description: 'Uploaded from AI Self-Assessment workspace',
            uploadedBy: c.session.fullName,
            uploadDate: new Date().toISOString().slice(0, 10),
            status: 'Approved',
            dataUrl: parsed.dataUrl,
            previewText: parsed.previewText
          });
        });
        App.showToast('Evidence attached to criterion.', 'success');
        loadCriterion();
      });
      e.target.value = '';
    });

    crSelect.addEventListener('change', loadCriterion);
    loadCriterion();
  };

  /* ------------------------------------------------------------------------
     5.8 Accreditation Payment (Simulated)
     ------------------------------------------------------------------------ */
  College.initPayments = function () {
    App.initShell({ portalType: 'college', activePage: 'payments', pageTitle: 'Accreditation Fees & Payments (Simulated)', breadcrumbs: ['Payments'] });

    function render() {
      var ctx = getContext();
      var cfg = ctx.data.feeConfig;
      document.getElementById('feeScheduleSummary').innerHTML =
        '<div class="col-md-4"><div class="p-3 border rounded bg-light"><div class="small text-muted">Application Fee</div><div class="fs-5 fw-bold text-navy">' + App.formatCurrency(cfg.applicationFee) + '</div></div></div>' +
        '<div class="col-md-4"><div class="p-3 border rounded bg-light"><div class="small text-muted">Site Inspection Fee</div><div class="fs-5 fw-bold text-navy">' + App.formatCurrency(cfg.inspectionFee) + '</div></div></div>' +
        '<div class="col-md-4"><div class="p-3 border rounded bg-light"><div class="small text-muted">Renewal Fee</div><div class="fs-5 fw-bold text-navy">' + App.formatCurrency(cfg.renewalFee) + '</div></div></div>';

      var mine = ctx.data.payments.filter(function (p) { return p.institutionId === ctx.inst.id; });
      document.getElementById('collegePaymentsBody').innerHTML = mine.map(function (p) {
        return '<tr>' +
          '<td class="fw-bold text-navy">' + App.escapeHtml(p.invoiceNo) + '</td>' +
          '<td>' + App.escapeHtml(p.feeType) + '</td>' +
          '<td>' + p.academicYear + '</td>' +
          '<td class="fw-semibold">' + App.formatCurrency(p.amount) + '</td>' +
          '<td>' + (p.paidDate || 'Due: ' + p.dueDate) + '</td>' +
          '<td>' + App.statusBadge(p.status) + '</td>' +
          '<td class="text-end text-nowrap">' +
          '<button class="btn btn-outline-navy btn-sm me-1 col-inv-btn" data-id="' + p.id + '"><i class="bi bi-file-text-fill"></i> Invoice</button>' +
          (p.status === 'Paid'
            ? '<button class="btn btn-outline-success btn-sm col-rcpt-btn" data-id="' + p.id + '"><i class="bi bi-receipt-cutoff"></i> Receipt</button>'
            : '<button class="btn btn-teal btn-sm col-pay-btn" data-id="' + p.id + '"><i class="bi bi-credit-card-fill me-1"></i>Pay Now</button>') +
          '</td></tr>';
      }).join('');
    }

    document.getElementById('collegePaymentsBody').addEventListener('click', function (e) {
      var payBtn = e.target.closest('.col-pay-btn');
      var invBtn = e.target.closest('.col-inv-btn');
      var rcptBtn = e.target.closest('.col-rcpt-btn');
      var ctx = getContext();

      if (payBtn) {
        if (guardReadOnly()) return;
        var p = ctx.data.payments.find(function (x) { return x.id === payBtn.getAttribute('data-id'); });
        if (!p) return;
        document.getElementById('simPayId').value = p.id;
        document.getElementById('simPayDetails').innerHTML = '<strong>Invoice:</strong> ' + p.invoiceNo + ' — ' + p.feeType + '<br><strong>Amount Due:</strong> <span class="text-navy fw-bold">' + App.formatCurrency(p.amount) + '</span>';
        bootstrap.Modal.getOrCreateInstance(document.getElementById('simPaymentModal')).show();
      }
      if (invBtn || rcptBtn) {
        var item = ctx.data.payments.find(function (x) { return x.id === (invBtn || rcptBtn).getAttribute('data-id'); });
        if (!item) return;
        var isR = !!rcptBtn;
        document.getElementById('colPayDocTitle').textContent = isR ? 'Payment Receipt — ' + item.receiptNo : 'Invoice — ' + item.invoiceNo;
        document.getElementById('colPayDocBody').innerHTML =
          '<div class="p-3 border rounded">' +
          '<h5 class="text-navy fw-bold">' + App.escapeHtml(ctx.inst.name) + '</h5>' +
          '<p class="small text-muted mb-2">' + (isR ? 'Official Simulated Receipt' : 'Accreditation Fee Invoice') + '</p>' +
          '<hr><p class="small mb-1"><strong>Reference:</strong> ' + (isR ? item.receiptNo : item.invoiceNo) + '</p>' +
          '<p class="small mb-1"><strong>Fee Item:</strong> ' + item.feeType + ' (' + item.academicYear + ')</p>' +
          '<p class="small mb-1"><strong>Amount:</strong> ' + App.formatCurrency(item.amount) + '</p>' +
          '<p class="small mb-0"><strong>Status:</strong> ' + item.status + (isR ? ' on ' + item.paidDate + ' via ' + item.method + ' (' + item.transactionRef + ')' : ' (Due ' + item.dueDate + ')') + '</p>' +
          '</div>';
        bootstrap.Modal.getOrCreateInstance(document.getElementById('colPayDocModal')).show();
      }
    });

    document.getElementById('simPaymentForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var pid = document.getElementById('simPayId').value;
      var method = document.getElementById('simPayMethod').value;
      var ctx = getContext();
      Storage.update(function (d) {
        var p = d.payments.find(function (x) { return x.id === pid; });
        if (p) {
          p.status = 'Paid';
          p.paidDate = new Date().toISOString().slice(0, 10);
          p.method = method + ' (Simulated)';
          p.transactionRef = 'SIM-TXN-' + Date.now().toString().slice(-6);
          p.receiptNo = 'RCPT-' + p.invoiceNo.replace('INV-', '');
        }
      });
      Storage.logAudit(ctx.session.fullName, 'Payments', 'Completed simulated payment for ' + pid);
      bootstrap.Modal.getInstance(document.getElementById('simPaymentModal')).hide();
      App.showToast('Simulated payment confirmed! Receipt is now available.', 'success');
      render();
    });

    render();
  };

  /* ------------------------------------------------------------------------
     5.9 Inspection and Visit Management
     ------------------------------------------------------------------------ */
  College.initInspection = function () {
    App.initShell({ portalType: 'college', activePage: 'inspection', pageTitle: 'Site Inspection & Visit Management', breadcrumbs: ['Inspection'] });

    function render() {
      var ctx = getContext();
      var insp = ctx.data.inspections.find(function (x) { return x.institutionId === ctx.inst.id; }) || ctx.data.inspections[0];
      if (!insp) return;
      var pan = ctx.data.panels.find(function (p) { return p.id === insp.panelId; });
      var members = pan ? (pan.memberIds || []).map(function (rid) {
        var r = ctx.data.reviewers.find(function (x) { return x.id === rid; });
        return r ? (r.name + ' (' + r.expertise + ')' + (rid === pan.leadReviewerId ? ' — Lead' : '')) : rid;
      }) : [];

      document.getElementById('inspSummaryRow').innerHTML =
        '<div class="col-md-3"><div class="kpi-card"><div class="kpi-label">Inspection Dates</div><div class="fw-bold text-navy mt-1">' + App.escapeHtml(insp.scheduledDates) + '</div></div></div>' +
        '<div class="col-md-3"><div class="kpi-card"><div class="kpi-label">Visit Mode</div><div class="fw-bold text-navy mt-1">' + App.escapeHtml(insp.mode) + '</div></div></div>' +
        '<div class="col-md-3"><div class="kpi-card"><div class="kpi-label">Assigned Panel</div><div class="fw-bold text-teal mt-1">' + App.escapeHtml(pan ? pan.name.split('–')[0] : '-') + '</div></div></div>' +
        '<div class="col-md-3"><div class="kpi-card"><div class="kpi-label">Visit Status</div><div class="mt-1">' + App.statusBadge(insp.status) + '</div></div></div>';

      document.getElementById('inspPanelList').innerHTML = members.map(function (m) {
        return '<li class="list-group-item small"><i class="bi bi-person-badge-fill me-2 text-navy"></i>' + App.escapeHtml(m) + '</li>';
      }).join('');

      document.getElementById('inspRequirementsList').innerHTML = (insp.requirements || []).map(function (r) {
        return '<li class="list-group-item small"><i class="bi bi-check2 text-teal me-2"></i>' + App.escapeHtml(r) + '</li>';
      }).join('');

      document.getElementById('inspAgendaBody').innerHTML = (insp.agenda || []).map(function (a) {
        return '<tr><td class="fw-semibold text-navy">' + App.escapeHtml(a.day) + '</td><td class="text-nowrap">' + App.escapeHtml(a.time) + '</td><td>' + App.escapeHtml(a.session) + '</td><td class="small text-muted">' + App.escapeHtml(a.participants) + '</td></tr>';
      }).join('');

      document.getElementById('inspChecklistBox').innerHTML = (insp.checklist || []).map(function (c) {
        return '<div class="form-check mb-2"><input class="form-check-input insp-chk-item" type="checkbox" data-id="' + c.id + '" id="ic_' + c.id + '" ' + (c.completed ? 'checked' : '') + '>' +
          '<label class="form-check-label small ' + (c.completed ? 'text-decoration-line-through text-muted' : '') + '" for="ic_' + c.id + '">' + App.escapeHtml(c.item) + '</label></div>';
      }).join('');

      document.getElementById('inspObservationsText').textContent = insp.observations || 'No observations recorded yet.';
    }

    document.getElementById('inspChecklistBox').addEventListener('change', function (e) {
      if (!e.target.classList.contains('insp-chk-item')) return;
      if (guardReadOnly()) { e.target.checked = !e.target.checked; return; }
      var chkId = e.target.getAttribute('data-id');
      var ctx = getContext();
      Storage.update(function (d) {
        var insp = d.inspections.find(function (x) { return x.institutionId === ctx.inst.id; }) || d.inspections[0];
        var item = insp.checklist.find(function (c) { return c.id === chkId; });
        if (item) item.completed = e.target.checked;
      });
      App.showToast('Preparation checklist updated.', 'success');
      render();
    });

    render();
  };

  /* ------------------------------------------------------------------------
     5.10 Accreditation Results & Printable Certificate
     ------------------------------------------------------------------------ */
  College.initResults = function () {
    App.initShell({ portalType: 'college', activePage: 'results', pageTitle: 'Accreditation Results & Certificate', breadcrumbs: ['Results'] });
    document.getElementById('pageHeaderActions').innerHTML =
      '<button class="btn btn-primary btn-sm" onclick="window.print()"><i class="bi bi-printer-fill me-1"></i>Print Results &amp; Certificate</button>';

    var ctx = getContext();
    var results = ctx.data.accreditationResults.filter(function (r) { return r.institutionId === ctx.inst.id; });
    var res = results[0] || ctx.data.accreditationResults[0];
    var liveScores = Scoring.computeInstitutionScores(ctx.data, ctx.inst.id, ctx.year, ctx.fw.id);

    if (!res) {
      document.getElementById('resultsContent').innerHTML = '<div class="alert alert-info">No finalized accreditation result issued yet.</div>';
      return;
    }

    document.getElementById('resStatusVal').innerHTML = App.statusBadge(res.status);
    document.getElementById('resFinalScore').textContent = res.finalScore + ' / 100';
    document.getElementById('resFrameworkName').textContent = res.frameworkName + ' (' + res.academicYear + ')';
    document.getElementById('resValidity').textContent = res.validFrom + ' to ' + res.validUntil;

    document.getElementById('resStandardsBody').innerHTML = (res.standardScores || []).map(function (s) {
      return '<tr><td class="fw-semibold text-navy">' + App.escapeHtml(s.name) + '</td><td>' + s.weightage + '%</td><td class="fw-bold">' + s.score + '%</td>' +
        '<td><div class="progress" style="height:8px;"><div class="progress-bar bg-teal" style="width:' + s.score + '%"></div></div></td></tr>';
    }).join('');

    var critRows = [];
    liveScores.standards.forEach(function (s) {
      s.criteria.forEach(function (c) {
        critRows.push('<tr><td class="fw-semibold">' + App.escapeHtml(c.code) + '</td><td class="small">' + App.escapeHtml(c.name) + '</td><td>' + (c.selfScore !== null ? c.selfScore : '-') + '</td><td>' + (c.aiScore !== null ? c.aiScore : '-') + '</td><td>' + (c.reviewerScore !== null ? c.reviewerScore : '-') + '</td><td class="fw-bold text-navy">' + (c.panelScore !== null ? c.panelScore : '-') + '</td></tr>');
      });
    });
    document.getElementById('resCriteriaBody').innerHTML = critRows.join('');

    document.getElementById('resReviewerRemarks').textContent = res.reviewerRemarks;
    document.getElementById('resPanelRecs').textContent = res.panelRecommendations;
    document.getElementById('resStrengthsList').innerHTML = (res.strengths || []).map(function (s) { return '<li>' + App.escapeHtml(s) + '</li>'; }).join('');
    document.getElementById('resImprovementsList').innerHTML = (res.improvements || []).map(function (s) { return '<li>' + App.escapeHtml(s) + '</li>'; }).join('');

    // Certificate Preview
    document.getElementById('certInstitutionName').textContent = ctx.inst.name;
    document.getElementById('certLocation').textContent = ctx.inst.location;
    document.getElementById('certFramework').textContent = res.frameworkName;
    document.getElementById('certScore').textContent = res.finalScore + '%';
    document.getElementById('certValidity').textContent = res.validFrom + ' — ' + res.validUntil;
    document.getElementById('certNumber').textContent = res.certificateNo;

    if (typeof Chart !== 'undefined') {
      new Chart(document.getElementById('chartResultStandards'), {
        type: 'bar',
        data: {
          labels: res.standardScores.map(function (s) { return s.name.split(' ')[0]; }),
          datasets: [{ label: 'Standard Score (%)', data: res.standardScores.map(function (s) { return s.score; }), backgroundColor: '#0f294a', borderRadius: 6 }]
        },
        options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, max: 100 } } }
      });
    }
  };

  global.AccredPortal = global.AccredPortal || {};
  global.AccredPortal.College = College;
})(window);
