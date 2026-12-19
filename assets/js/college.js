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

    // Standard Performance & Downloadable Reports table (clickable numbers -> original details)
    var dashRepBody = document.getElementById('collegeDashReportsBody');
    if (dashRepBody && scores) {
      dashRepBody.innerHTML = scores.standards.map(function (s) {
        var sid = s.standardId || s.id;
        return '<tr>' +
          '<td class="fw-semibold text-navy">' + App.escapeHtml(s.code + ': ' + s.name) + ' <span class="badge bg-light text-dark border ms-1">' + s.weightage + '%</span></td>' +
          '<td><button type="button" class="btn btn-link btn-sm p-0 fw-semibold text-navy text-decoration-underline col-metric-btn" data-std="' + sid + '" data-metric="completed" title="View criteria responses & evidence">' + s.completedCriteria + ' / ' + s.totalCriteria + '</button></td>' +
          '<td><button type="button" class="btn btn-link btn-sm p-0 fw-semibold text-navy text-decoration-underline col-metric-btn" data-std="' + sid + '" data-metric="self" title="View criterion self-assessment details">' + (s.selfScore || 0) + '%</button></td>' +
          '<td><button type="button" class="btn btn-link btn-sm p-0 fw-semibold text-teal text-decoration-underline col-metric-btn" data-std="' + sid + '" data-metric="ai" title="View simulated AI evaluation breakdown">' + (s.aiScore || 0) + '%</button></td>' +
          '<td><button type="button" class="btn btn-link btn-sm p-0 fw-semibold text-primary text-decoration-underline col-metric-btn" data-std="' + sid + '" data-metric="reviewer" title="View peer reviewer & panel remarks">' + (s.reviewerScore || 0) + '%</button></td>' +
          '<td class="text-end text-nowrap"><button type="button" class="btn btn-outline-teal btn-sm py-0 px-2 col-std-pdf-btn" data-std="' + sid + '"><i class="bi bi-download me-1"></i>PDF Report</button></td>' +
          '</tr>';
      }).join('');

      dashRepBody.addEventListener('click', function (e) {
        var metricBtn = e.target.closest('.col-metric-btn');
        if (metricBtn) {
          var mStdId = metricBtn.getAttribute('data-std');
          var metric = metricBtn.getAttribute('data-metric');
          var freshCtx = getContext();
          var freshScores = Scoring.computeInstitutionScores(freshCtx.data, freshCtx.inst.id, freshCtx.year, freshCtx.fw.id);
          var st = freshScores.standards.find(function (x) { return (x.standardId || x.id) === mStdId; });
          if (!st) return;

          var instDocs = (freshCtx.data.documents || []).filter(function (d) {
            return d.institutionId === freshCtx.inst.id && d.academicYear === freshCtx.year;
          });
          var metricTitles = {
            completed: 'Criteria Completion & Submitted Responses',
            self: 'Self-Assessment Score Breakdown',
            ai: 'AI-Assisted Evaluation Breakdown (Simulated)',
            reviewer: 'Peer Reviewer & Panel Evaluation Remarks'
          };

          var rowsHtml = (st.criteria || []).map(function (cr) {
            var crId = cr.criterionId || cr.id;
            var key = freshCtx.inst.id + '::' + freshCtx.year + '::' + crId;
            var resp = (freshCtx.data.responses && freshCtx.data.responses[key]) || {};
            var linked = instDocs.filter(function (d) { return d.criterionId === crId; });
            var docsBadges = linked.length
              ? linked.map(function (d) { return '<span class="badge bg-light text-dark border me-1"><i class="bi bi-file-earmark-text text-teal me-1"></i>' + App.escapeHtml(d.name) + ' (' + App.escapeHtml(d.status) + ')</span>'; }).join('')
              : '<span class="text-muted small">No files uploaded</span>';

            if (metric === 'completed') {
              return '<tr>' +
                '<td class="fw-bold text-navy">' + App.escapeHtml(cr.code) + '</td>' +
                '<td class="small"><div class="fw-semibold text-navy">' + App.escapeHtml(cr.name) + '</div><div class="text-muted mt-1">' + (resp.responseText ? App.escapeHtml(resp.responseText) : '<em>No response submitted yet.</em>') + '</div></td>' +
                '<td class="small">' + App.escapeHtml(resp.assignedDepartment || '-') + '</td>' +
                '<td>' + App.statusBadge(cr.status || 'Pending') + '</td>' +
                '<td>' + docsBadges + '</td>' +
                '</tr>';
            }
            if (metric === 'self') {
              return '<tr>' +
                '<td class="fw-bold text-navy">' + App.escapeHtml(cr.code) + '</td>' +
                '<td class="small"><div class="fw-semibold text-navy">' + App.escapeHtml(cr.name) + '</div><div class="text-muted mt-1">' + (resp.responseText ? App.escapeHtml(resp.responseText) : '<em>No narrative entered.</em>') + '</div></td>' +
                '<td>' + (cr.weightage || 0) + '%</td>' +
                '<td>' + App.statusBadge(cr.status || 'Pending') + '</td>' +
                '<td class="fw-bold text-navy">' + (cr.selfScore !== null && cr.selfScore !== undefined ? cr.selfScore + '%' : '-') + '</td>' +
                '</tr>';
            }
            if (metric === 'ai') {
              var aiObj = resp.aiEvaluation || null;
              var paramsStr = aiObj && aiObj.parameters
                ? 'Relevance: ' + aiObj.parameters.responseRelevance + ' | Evidence: ' + aiObj.parameters.evidenceAvailability + ' | Quality: ' + aiObj.parameters.documentationQuality + ' | Compliance: ' + aiObj.parameters.compliance
                : 'AI simulation not yet run for this criterion.';
              var aiRec = aiObj && aiObj.recommendations && aiObj.recommendations.length ? aiObj.recommendations[0] : '-';
              return '<tr>' +
                '<td class="fw-bold text-navy">' + App.escapeHtml(cr.code) + '</td>' +
                '<td class="small"><div class="fw-semibold text-navy">' + App.escapeHtml(cr.name) + '</div><div class="text-muted">' + App.escapeHtml(paramsStr) + '</div></td>' +
                '<td class="fw-bold text-teal">' + (cr.aiScore !== null && cr.aiScore !== undefined ? cr.aiScore + '%' : '-') + '</td>' +
                '<td class="small">' + App.escapeHtml(aiRec) + '</td>' +
                '</tr>';
            }
            return '<tr>' +
              '<td class="fw-bold text-navy">' + App.escapeHtml(cr.code) + '</td>' +
              '<td class="small fw-semibold text-navy">' + App.escapeHtml(cr.name) + '</td>' +
              '<td class="fw-bold text-primary">' + (cr.reviewerScore !== null && cr.reviewerScore !== undefined ? cr.reviewerScore + '%' : '-') + '</td>' +
              '<td class="fw-semibold text-navy">' + (cr.panelScore !== null && cr.panelScore !== undefined ? cr.panelScore + '%' : '-') + '</td>' +
              '<td class="small">' + App.escapeHtml(resp.reviewerComment || resp.panelNote || 'Pending reviewer remarks.') + '</td>' +
              '</tr>';
          }).join('');

          var theadMap = {
            completed: '<tr><th>Code</th><th>Criterion &amp; Institutional Narrative</th><th>Department</th><th>Status</th><th>Evidence Attachments</th></tr>',
            self: '<tr><th>Code</th><th>Criterion &amp; Self-Study Narrative</th><th>Weight</th><th>Status</th><th>Self Score</th></tr>',
            ai: '<tr><th>Code</th><th>Criterion &amp; Simulated AI Parameters</th><th>AI Score</th><th>AI Recommendation</th></tr>',
            reviewer: '<tr><th>Code</th><th>Criterion</th><th>Reviewer Score</th><th>Panel Score</th><th>Reviewer &amp; Panel Remarks</th></tr>'
          };

          var summaryStrip =
            '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 p-2 rounded bg-light border mb-3 small">' +
              '<div><strong class="text-navy">' + App.escapeHtml(st.code + ': ' + st.name) + '</strong> <span class="badge bg-navy-soft ms-1">Weight: ' + st.weightage + '%</span></div>' +
              '<div class="d-flex flex-wrap gap-3">' +
                '<span>Completed: <strong>' + st.completedCriteria + '/' + st.totalCriteria + '</strong></span>' +
                '<span>Self: <strong>' + (st.selfScore || 0) + '%</strong></span>' +
                '<span class="text-teal">AI: <strong>' + (st.aiScore || 0) + '%</strong></span>' +
                '<span class="text-primary">Reviewer: <strong>' + (st.reviewerScore || 0) + '%</strong></span>' +
              '</div>' +
            '</div>';

          var detailHtml = summaryStrip +
            '<div class="table-responsive"><table class="table table-sm table-hover align-middle mb-0"><thead class="table-light">' +
            theadMap[metric] + '</thead><tbody>' + rowsHtml + '</tbody></table></div>';

          App.openDetailModal(st.code + ' — ' + metricTitles[metric], detailHtml);
          return;
        }

        var btn = e.target.closest('.col-std-pdf-btn');
        if (!btn) return;
        var stdId = btn.getAttribute('data-std');
        var fresh = getContext();
        var spec = App.buildAcbspApplicationReportSpec(fresh.data, fresh.app, fresh.inst, stdId);
        App.downloadPdfReport(spec);
      });

      var pdfAllBtn = document.getElementById('collegeDashDownloadPdfBtn');
      if (pdfAllBtn) {
        pdfAllBtn.addEventListener('click', function () {
          var fresh = getContext();
          var spec = App.buildAcbspApplicationReportSpec(fresh.data, fresh.app, fresh.inst, null);
          App.downloadPdfReport(spec);
        });
      }

      var csvAllBtn = document.getElementById('collegeDashDownloadCsvBtn');
      if (csvAllBtn) {
        csvAllBtn.addEventListener('click', function () {
          App.exportToCSV(
            ctx.inst.code + '_standards_report.csv',
            ['Code', 'Standard', 'Weight (%)', 'Completed Criteria', 'Total Criteria', 'Self Score (%)', 'AI Score (%)', 'Reviewer Score (%)'],
            scores.standards.map(function (s) {
              return [s.code, s.name, s.weightage, s.completedCriteria, s.totalCriteria, s.selfScore, s.aiScore, s.reviewerScore];
            })
          );
        });
      }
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
      if (document.getElementById('profCountry')) document.getElementById('profCountry').value = i.country || '';
      if (document.getElementById('profState')) document.getElementById('profState').value = i.state || '';
      if (document.getElementById('profCity')) document.getElementById('profCity').value = i.city || '';
      if (document.getElementById('profPostalCode')) document.getElementById('profPostalCode').value = i.postalCode || '';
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
    var profCountryEl = document.getElementById('profCountry');
    if (profCountryEl && App.initSearchableCountry) App.initSearchableCountry(profCountryEl);

    document.getElementById('institutionProfileForm').addEventListener('submit', function (e) {
      e.preventDefault();
      if (guardReadOnly()) return;
      var cCity = document.getElementById('profCity') ? document.getElementById('profCity').value.trim() : (inst.city || '');
      var cState = document.getElementById('profState') ? document.getElementById('profState').value.trim() : (inst.state || '');
      var updated = {
        name: document.getElementById('profName').value.trim(),
        code: document.getElementById('profCode').value.trim(),
        type: document.getElementById('profType').value,
        establishedYear: Number(document.getElementById('profEstYear').value) || 2000,
        address: document.getElementById('profAddress').value.trim(),
        website: document.getElementById('profWebsite').value.trim(),
        country: profCountryEl ? profCountryEl.value.trim() : (inst.country || ''),
        state: cState,
        city: cCity,
        postalCode: document.getElementById('profPostalCode') ? document.getElementById('profPostalCode').value.trim() : (inst.postalCode || ''),
        location: (cCity && cState) ? (cCity + ', ' + cState) : (inst.location || ''),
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
      '<div class="d-flex flex-wrap gap-2">' +
      '<button class="btn btn-outline-teal btn-sm" id="createCollegeFwBtn"><i class="bi bi-layers-fill me-1"></i>Create Custom Framework</button>' +
      '<button class="btn btn-outline-primary btn-sm" id="collegeScoreSetupBtn"><i class="bi bi-sliders me-1"></i>Score Setup</button>' +
      '<button class="btn btn-outline-navy btn-sm" id="addSuppCriterionBtn"><i class="bi bi-plus-circle-fill me-1"></i>Add Supplementary Criterion</button>' +
      '</div>';

    var wsFwSel = document.getElementById('wsFrameworkSelect');
    var stdSelect = document.getElementById('wsStdFilter');
    var yearSel = document.getElementById('wsYearFilter');
    var ctx = getContext();
    yearSel.value = ctx.year;

    function getCollegeFrameworks(c) {
      var list = [c.fw];
      (c.data.frameworks || []).forEach(function (f) {
        if (f.isCollegeCustom && f.institutionId === c.inst.id && f.id !== c.fw.id) {
          list.push(f);
        }
      });
      return list;
    }

    function populateFrameworkSelector(preferId) {
      var c = getContext();
      var list = getCollegeFrameworks(c);
      var currentVal = preferId || wsFwSel.value || c.fw.id;
      wsFwSel.innerHTML = list.map(function (f) {
        var tag = f.isCollegeCustom ? ' [Institution Custom]' : ' [Official ACBSP]';
        return '<option value="' + f.id + '">' + App.escapeHtml(f.name + ' (v' + f.version + ')' + tag) + '</option>';
      }).join('');
      if (list.some(function (f) { return f.id === currentVal; })) {
        wsFwSel.value = currentVal;
      } else {
        wsFwSel.value = c.fw.id;
      }
    }

    function getSelectedFramework(c) {
      var id = wsFwSel.value;
      var found = (c.data.frameworks || []).find(function (f) { return f.id === id; });
      return found || c.fw;
    }

    function populateStdFilter(activeFw) {
      var prev = stdSelect.value;
      stdSelect.innerHTML = '<option value="">All Standards</option>' + activeFw.standards.map(function (s) {
        return '<option value="' + s.id + '">' + App.escapeHtml(s.code + ': ' + s.name + ' (' + s.weightage + '%)') + '</option>';
      }).join('');
      if (activeFw.standards.some(function (s) { return s.id === prev; })) {
        stdSelect.value = prev;
      }
    }

    populateFrameworkSelector();
    populateStdFilter(getSelectedFramework(ctx));

    function render() {
      var c = getContext();
      var activeFw = getSelectedFramework(c);
      var yr = yearSel.value;
      var sf = stdSelect.value;
      var stf = document.getElementById('wsStatusFilter').value;

      var sc = activeFw.scoreConfig || { maxScore: 100, passThreshold: 75 };
      document.getElementById('wsFwHeaderBadge').textContent =
        activeFw.name + ' (v' + activeFw.version + ') • Max ' + sc.maxScore + ' | Pass ' + sc.passThreshold + '%';

      var bannerEl = document.getElementById('wsAdminOverrideBanner');
      if (activeFw.isCollegeCustom && activeFw.adminOverride) {
        var ov = activeFw.adminOverride;
        bannerEl.className = 'alert ' + (ov.locked ? 'alert-danger' : 'alert-warning') + ' py-2 px-3 small mb-3';
        bannerEl.innerHTML = '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2">' +
          '<div><i class="bi bi-shield-lock-fill me-1"></i><strong>Super Admin Override Active (' + App.escapeHtml(ov.status) + '):</strong> ' +
          App.escapeHtml(ov.remarks || 'Score setup adjusted by accreditation administrator.') +
          (ov.locked ? ' <span class="badge bg-danger ms-1">Locked</span>' : '') + '</div>' +
          '<span class="text-muted">Updated ' + App.escapeHtml(ov.updatedAt || '-') + '</span></div>';
        bannerEl.classList.remove('d-none');
      } else if (activeFw.isCollegeCustom) {
        bannerEl.className = 'alert alert-info py-2 px-3 small mb-3';
        bannerEl.innerHTML = '<i class="bi bi-layers-fill me-1"></i><strong>Institution Custom Framework:</strong> Custom score weights and criteria are active for internal quality tracking. Super Admin retains review and override control.';
        bannerEl.classList.remove('d-none');
      } else {
        bannerEl.classList.add('d-none');
      }

      var criteria = activeFw.criteria.filter(function (cr) {
        if (cr.isSupplementary && cr.institutionId && cr.institutionId !== c.inst.id) return false;
        if (sf && cr.standardId !== sf) return false;
        var resp = c.data.responses[c.inst.id + '::' + yr + '::' + cr.id];
        var st = resp ? resp.status : 'Pending';
        if (stf && st !== stf) return false;
        return true;
      }).sort(function (a, b) { return a.order - b.order; });

      var docs = c.data.documents.filter(function (d) { return d.institutionId === c.inst.id && d.academicYear === yr; });

      document.getElementById('workspaceCriteriaList').innerHTML = criteria.length ? criteria.map(function (cr) {
        var std = activeFw.standards.find(function (s) { return s.id === cr.standardId; });
        var key = c.inst.id + '::' + yr + '::' + cr.id;
        var resp = c.data.responses[key] || { status: 'Pending', assignedDepartment: 'Office of the Dean', responseText: '', selfScore: '' };
        var linked = docs.filter(function (d) { return d.criterionId === cr.id; });

        return '<div class="enterprise-card mb-3">' +
          '<div class="card-header d-flex flex-wrap justify-content-between align-items-center gap-2">' +
          '<div class="d-flex flex-wrap align-items-center gap-2 min-w-0">' +
          (cr.isSupplementary ? '<span class="supplementary-badge">Institution-Defined Supplementary</span>' : '<span class="badge bg-navy-soft">' + (std ? App.escapeHtml(std.code + ' (' + std.weightage + '%)') : App.escapeHtml(cr.standardId)) + '</span>') +
          '<strong class="text-navy">' + App.escapeHtml(cr.code + ' — ' + cr.name) + '</strong>' +
          '<span class="badge bg-light text-dark border">Max: ' + (cr.maxScore || 100) + ' | Wt: ' + (cr.weightage || 0) + '%</span>' +
          '</div>' +
          '<div class="d-flex align-items-center gap-2 flex-shrink-0">' + App.statusBadge(resp.status || 'Pending') +
          '<button class="btn btn-primary btn-sm py-1 px-2 open-cr-edit-btn" data-id="' + cr.id + '"><i class="bi bi-pencil-square me-1"></i>Edit Response</button></div></div>' +
          '<div class="card-body">' +
          '<div class="row g-3 small">' +
          '<div class="col-lg-6">' +
          '<div class="workspace-section-box">' +
          '<div class="mb-2"><strong class="text-navy d-block mb-1"><i class="bi bi-info-circle-fill text-teal me-1"></i>Criterion Description</strong><div>' + App.escapeHtml(cr.description) + '</div></div>' +
          '<div class="mb-2"><strong class="text-navy d-block mb-1"><i class="bi bi-journal-check text-primary me-1"></i>Evaluation Guidelines</strong><div class="text-muted">' + App.escapeHtml(cr.guidelines) + '</div></div>' +
          '<div class="mb-2"><strong class="text-navy d-block mb-1"><i class="bi bi-diagram-2-fill text-navy me-1"></i>Sub-Criteria</strong><div>' + ((cr.subCriteria && cr.subCriteria.length) ? cr.subCriteria.map(function (scItem) { return '<div class="text-muted">&bull; ' + App.escapeHtml(scItem) + '</div>'; }).join('') : '<span class="text-muted">None</span>') + '</div></div>' +
          '<div>' +
          '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-1">' +
          '<strong class="text-navy"><i class="bi bi-file-earmark-text-fill text-teal me-1"></i>Required Documents</strong>' +
          '<button type="button" class="btn btn-outline-teal btn-sm py-0 px-2 add-req-doc-btn" data-cr="' + cr.id + '"><i class="bi bi-plus-lg me-1"></i>Add Required Doc</button>' +
          '</div>' +
          '<div class="d-flex flex-wrap gap-1">' +
          ((cr.requiredEvidence && cr.requiredEvidence.length) ? cr.requiredEvidence.map(function (re) {
            return '<button type="button" class="evidence-chip btn btn-sm p-1 px-2 border bg-white text-dark download-req-doc-btn" data-cr="' + cr.id + '" data-doc="' + App.escapeHtml(re) + '" title="Click to download meaningful evidence document">' +
              '<i class="bi bi-file-earmark-arrow-down-fill text-teal"></i><span>' + App.escapeHtml(re) + '</span></button>';
          }).join('') : '<span class="text-muted">No required documents defined yet.</span>') +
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
          (linked.length ? linked.map(function (d) {
            return '<button type="button" class="evidence-chip btn btn-sm p-1 px-2 border bg-white text-dark download-ev-doc-btn" data-doc-id="' + d.id + '" title="Click to download ' + App.escapeHtml(d.name) + '">' +
              '<i class="bi bi-file-earmark-arrow-down-fill text-primary"></i><span>' + App.escapeHtml(d.name) + '</span></button>';
          }).join('') : '<span class="text-muted">None attached</span>') +
          '</div></div>' +
          (resp.reviewerComment ? '<div class="workspace-comment-box"><strong class="text-primary d-block mb-1"><i class="bi bi-chat-left-quote-fill me-1"></i>Reviewer Comments</strong><div>' + App.escapeHtml(resp.reviewerComment) + '</div></div>' : '') +
          (resp.evidenceRequest ? '<div class="alert alert-warning py-2 px-3 mb-0 small"><i class="bi bi-exclamation-triangle-fill me-1"></i><strong>Evidence Requested:</strong> ' + App.escapeHtml(resp.evidenceRequest) + '</div>' : '') +
          '</div></div></div></div></div>';
      }).join('') : '<div class="enterprise-card p-4 text-center text-muted">No criteria match the selected filters.</div>';
    }

    function buildMeaningfulCriterionDoc(c, activeFw, cr, docTitle) {
      var yr = yearSel.value;
      var resp = c.data.responses[c.inst.id + '::' + yr + '::' + cr.id] || {};
      var safeName = docTitle.toLowerCase().endsWith('.pdf') ? docTitle : (docTitle.replace(/\.[^.]+$/, '') + '.pdf');
      return {
        name: safeName,
        version: 'v1.0',
        academicYear: yr,
        uploadedBy: c.inst.name + ' (Accreditation Office)',
        uploadDate: new Date().toISOString().slice(0, 10),
        status: resp.status || 'Active Reference',
        description: cr.code + ' - ' + cr.name + ' (' + activeFw.name + ')',
        previewText: [
          'Institution: ' + c.inst.name + ' (' + c.inst.code + ')',
          'Framework: ' + activeFw.name + ' v' + activeFw.version,
          'Criterion: ' + cr.code + ' - ' + cr.name,
          'Description: ' + (cr.description || '-'),
          'Evaluation Guidelines: ' + (cr.guidelines || '-'),
          'Sub-Criteria: ' + ((cr.subCriteria && cr.subCriteria.length) ? cr.subCriteria.join('; ') : 'Standard compliance'),
          'Institutional Narrative: ' + (resp.responseText || 'Formal accreditation evidence documentation package prepared for peer review verification.'),
          'Scores: Self=' + (resp.selfScore || '-') + ' | AI=' + (resp.aiEvaluation ? resp.aiEvaluation.overallScore : '-') + ' | Reviewer=' + (resp.reviewerScore || '-')
        ].join('\n')
      };
    }

    function openAddReqDocModal(crId) {
      var c = getContext();
      var activeFw = getSelectedFramework(c);
      var cr = activeFw.criteria.find(function (x) { return x.id === crId; });
      if (!cr) return;
      document.getElementById('addReqDocCrId').value = crId;
      document.getElementById('addReqDocCrLabel').textContent = cr.code + ' — ' + cr.name;
      document.getElementById('addReqDocNameInput').value = '';
      var fileInp = document.getElementById('addReqDocFileInput');
      if (fileInp) fileInp.value = '';
      var listEl = document.getElementById('addReqDocExistingList');
      var reqs = cr.requiredEvidence || [];
      listEl.innerHTML = reqs.length ? reqs.map(function (r, idx) {
        return '<li class="list-group-item d-flex justify-content-between align-items-center py-1 px-2">' +
          '<span><i class="bi bi-file-earmark-text text-teal me-1"></i>' + App.escapeHtml(r) + '</span>' +
          '<button type="button" class="btn btn-outline-danger btn-sm py-0 px-1 remove-req-doc-item" data-idx="' + idx + '" title="Remove"><i class="bi bi-trash-fill"></i></button></li>';
      }).join('') : '<li class="list-group-item text-muted py-2">No required documents listed yet.</li>';
      bootstrap.Modal.getOrCreateInstance(document.getElementById('addReqDocModal')).show();
    }

    document.getElementById('workspaceCriteriaList').addEventListener('click', function (e) {
      var dlEvBtn = e.target.closest('.download-ev-doc-btn');
      if (dlEvBtn) {
        var cEv = getContext();
        var docObj = cEv.data.documents.find(function (d) { return d.id === dlEvBtn.getAttribute('data-doc-id'); });
        if (docObj) DocMgr.downloadDocument(docObj);
        return;
      }

      var dlReqBtn = e.target.closest('.download-req-doc-btn');
      if (dlReqBtn) {
        var cReq = getContext();
        var fwReq = getSelectedFramework(cReq);
        var crIdReq = dlReqBtn.getAttribute('data-cr');
        var docNameReq = dlReqBtn.getAttribute('data-doc');
        var crObj = fwReq.criteria.find(function (x) { return x.id === crIdReq; });
        var yr = yearSel.value;
        var matchedDoc = cReq.data.documents.find(function (d) {
          return d.institutionId === cReq.inst.id && d.academicYear === yr &&
            (d.name.toLowerCase() === docNameReq.toLowerCase() || d.criterionId === crIdReq);
        });
        if (matchedDoc && matchedDoc.name.toLowerCase() === docNameReq.toLowerCase()) {
          DocMgr.downloadDocument(matchedDoc);
        } else if (crObj) {
          DocMgr.downloadDocument(buildMeaningfulCriterionDoc(cReq, fwReq, crObj, docNameReq));
        }
        return;
      }

      var addReqBtn = e.target.closest('.add-req-doc-btn');
      if (addReqBtn) {
        if (guardReadOnly()) return;
        openAddReqDocModal(addReqBtn.getAttribute('data-cr'));
        return;
      }

      var btn = e.target.closest('.open-cr-edit-btn');
      if (!btn) return;
      if (guardReadOnly()) return;
      var crId = btn.getAttribute('data-id');
      var c = getContext();
      var activeFw = getSelectedFramework(c);
      var yr = yearSel.value;
      var cr = activeFw.criteria.find(function (x) { return x.id === crId; });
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

    document.getElementById('addReqDocExistingList').addEventListener('click', function (e) {
      var rmBtn = e.target.closest('.remove-req-doc-item');
      if (!rmBtn) return;
      var crId = document.getElementById('addReqDocCrId').value;
      var idx = Number(rmBtn.getAttribute('data-idx'));
      var c = getContext();
      var activeFw = getSelectedFramework(c);
      Storage.update(function (d) {
        var fw = d.frameworks.find(function (f) { return f.id === activeFw.id; });
        var cr = fw && fw.criteria.find(function (x) { return x.id === crId; });
        if (cr && Array.isArray(cr.requiredEvidence)) cr.requiredEvidence.splice(idx, 1);
      });
      App.showToast('Required document removed.', 'info');
      openAddReqDocModal(crId);
      render();
    });

    document.getElementById('addReqDocForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var crId = document.getElementById('addReqDocCrId').value;
      var docName = document.getElementById('addReqDocNameInput').value.trim();
      if (!docName) return;
      var c = getContext();
      var activeFw = getSelectedFramework(c);
      var yr = yearSel.value;
      var fileInp = document.getElementById('addReqDocFileInput');
      var file = fileInp && fileInp.files && fileInp.files[0] ? fileInp.files[0] : null;

      function persistReqAndOptionalDoc(uploadedMeta) {
        Storage.update(function (d) {
          var fw = d.frameworks.find(function (f) { return f.id === activeFw.id; });
          var cr = fw && fw.criteria.find(function (x) { return x.id === crId; });
          if (cr) {
            cr.requiredEvidence = cr.requiredEvidence || [];
            if (cr.requiredEvidence.indexOf(docName) === -1) cr.requiredEvidence.push(docName);
          }
          if (uploadedMeta) {
            d.documents.unshift({
              id: 'DOC-' + Date.now().toString().slice(-5),
              institutionId: c.inst.id,
              academicYear: yr,
              criterionId: crId,
              name: uploadedMeta.name,
              fileType: uploadedMeta.fileType,
              sizeBytes: uploadedMeta.sizeBytes,
              description: 'Attached via Required Document for ' + docName,
              version: 'v1.0',
              uploadedBy: c.session.fullName,
              uploadDate: new Date().toISOString().slice(0, 10),
              status: 'Under Review',
              dataUrl: uploadedMeta.dataUrl,
              largeBinaryNotice: uploadedMeta.largeBinaryNotice,
              previewText: uploadedMeta.previewText
            });
          }
        });
        App.showToast('Required document "' + docName + '" added to criterion.', 'success');
        openAddReqDocModal(crId);
        render();
      }

      if (file) {
        DocMgr.readFileForStorage(file, function (err, meta) {
          if (err) { App.showToast(err.message, 'danger'); return; }
          persistReqAndOptionalDoc(meta);
        });
      } else {
        persistReqAndOptionalDoc(null);
      }
    });

    document.getElementById('editCriterionResponseForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var c = getContext();
      var activeFw = getSelectedFramework(c);
      var yr = yearSel.value;
      var crId = document.getElementById('editCrId').value;
      var dept = document.getElementById('editCrDept').value;
      var status = document.getElementById('editCrStatus').value;
      var score = document.getElementById('editCrScore').value.trim();
      var text = document.getElementById('editCrResponse').value.trim();

      Storage.update(function (d) {
        var key = c.inst.id + '::' + yr + '::' + crId;
        if (!d.responses[key]) {
          d.responses[key] = { institutionId: c.inst.id, academicYear: yr, frameworkId: activeFw.id, criterionId: crId };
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

    document.getElementById('createCollegeFwBtn').addEventListener('click', function () {
      if (guardReadOnly()) return;
      document.getElementById('collegeCustomFwForm').reset();
      document.getElementById('colFwVersion').value = '1.0';
      document.getElementById('colFwYear').value = new Date().getFullYear();
      document.getElementById('colFwPassScore').value = 75;
      bootstrap.Modal.getOrCreateInstance(document.getElementById('collegeCustomFwModal')).show();
    });

    document.getElementById('collegeCustomFwForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var c = getContext();
      var name = document.getElementById('colFwName').value.trim();
      var ver = document.getElementById('colFwVersion').value.trim();
      var yr = Number(document.getElementById('colFwYear').value);
      var passScore = Number(document.getElementById('colFwPassScore').value) || 75;
      var tplMode = document.getElementById('colFwTemplate').value;
      var desc = document.getElementById('colFwDesc').value.trim();
      var newId = 'FW-COL-' + c.inst.id + '-' + Date.now().toString().slice(-4);
      var today = new Date().toISOString().slice(0, 10);

      var newStds = [];
      var newCrits = [];
      if (tplMode === 'clone') {
        newStds = JSON.parse(JSON.stringify(c.fw.standards));
        newCrits = JSON.parse(JSON.stringify(c.fw.criteria.filter(function (cr) { return !cr.isSupplementary; }))).map(function (cr) {
          cr.frameworkId = newId;
          cr.effectiveFrameworkVersion = newId;
          return cr;
        });
      } else {
        newStds = [
          { id: 'CSTD-1', code: 'INT-1', name: 'Institutional Governance & Strategy', weightage: 35 },
          { id: 'CSTD-2', code: 'INT-2', name: 'Academic Quality & Assurance of Learning', weightage: 35 },
          { id: 'CSTD-3', code: 'INT-3', name: 'Faculty Excellence & Student Outcomes', weightage: 30 }
        ];
        newCrits = [
          {
            id: newId + '-C1', frameworkId: newId, standardId: 'CSTD-1', code: 'INT-1.1',
            name: 'Internal Governance & Strategic KPIs',
            description: 'Institutional governance effectiveness and strategic milestone execution.',
            guidelines: 'Verify annual strategic plan review and academic board minutes.',
            requiredEvidence: ['Strategic Plan Review.pdf'], maxScore: 100, weightage: 100, mandatory: true,
            applicableTypes: [c.inst.type], effectiveFrameworkVersion: newId,
            scoringRules: 'Custom college score setup.', subCriteria: ['1.1.a Board Oversight'], order: 1, isSupplementary: false
          },
          {
            id: newId + '-C2', frameworkId: newId, standardId: 'CSTD-2', code: 'INT-2.1',
            name: 'Curriculum Currency & Assessment Rubrics',
            description: 'Periodic syllabus review and course-level outcome mapping.',
            guidelines: 'Check annual program review reports and rubric calibration logs.',
            requiredEvidence: ['Assurance of Learning Report.pdf'], maxScore: 100, weightage: 100, mandatory: true,
            applicableTypes: [c.inst.type], effectiveFrameworkVersion: newId,
            scoringRules: 'Custom college score setup.', subCriteria: ['2.1.a Outcome Tracking'], order: 2, isSupplementary: false
          },
          {
            id: newId + '-C3', frameworkId: newId, standardId: 'CSTD-3', code: 'INT-3.1',
            name: 'Faculty Development & Graduate Placement',
            description: 'Faculty research support and student career placement outcomes.',
            guidelines: 'Review faculty qualification matrix and alumni placement statistics.',
            requiredEvidence: ['Faculty Qualification Matrix.xlsx'], maxScore: 100, weightage: 100, mandatory: true,
            applicableTypes: [c.inst.type], effectiveFrameworkVersion: newId,
            scoringRules: 'Custom college score setup.', subCriteria: ['3.1.a Career Outcomes'], order: 3, isSupplementary: false
          }
        ];
      }

      Storage.update(function (d) {
        d.frameworks.push({
          id: newId,
          name: name,
          version: ver,
          effectiveYear: yr,
          status: 'Active',
          isCollegeCustom: true,
          institutionId: c.inst.id,
          institutionName: c.inst.name,
          applicability: [c.inst.type],
          description: desc || 'Custom institutional framework created by ' + c.inst.name + '.',
          scoreConfig: { maxScore: 100, passThreshold: passScore },
          adminOverride: null,
          standards: newStds,
          criteria: newCrits,
          createdAt: today,
          updatedAt: today,
          history: [{ date: today, action: 'Created Custom College Framework', user: c.inst.name }]
        });
      });
      Storage.logAudit(c.inst.name, 'College Framework', 'Created custom framework ' + name + ' (v' + ver + ')');
      bootstrap.Modal.getInstance(document.getElementById('collegeCustomFwModal')).hide();
      populateFrameworkSelector(newId);
      populateStdFilter(getSelectedFramework(getContext()));
      App.showToast('Custom framework created and selected.', 'success');
      render();
    });

    function updateCsWeightSum() {
      var inputs = document.querySelectorAll('.cs-weight-input');
      var maxScore = Number(document.getElementById('csMaxScore').value) || 100;
      var passPct = Number(document.getElementById('csPassThreshold').value) || 75;
      var sum = 0;
      inputs.forEach(function (inp) {
        var w = Number(inp.value) || 0;
        sum += w;
        var row = inp.closest('tr');
        var ptsEl = row && row.querySelector('.cs-row-pts');
        if (ptsEl) {
          ptsEl.textContent = (Math.round((maxScore * w) / 10) / 10) + ' pts';
        }
      });
      var badge = document.getElementById('csWeightSumBadge');
      badge.textContent = 'Total: ' + sum + '%';
      badge.className = 'badge ' + (Math.abs(sum - 100) < 0.01 ? 'bg-success' : 'bg-danger');
      var passPtsEl = document.getElementById('csPassPointsPreview');
      if (passPtsEl) {
        passPtsEl.textContent = (Math.round((maxScore * passPct) / 10) / 10) + ' / ' + maxScore;
      }
      return sum;
    }

    document.getElementById('csMaxScore').addEventListener('input', updateCsWeightSum);
    document.getElementById('csPassThreshold').addEventListener('input', updateCsWeightSum);
    document.getElementById('csAutoBalanceBtn').addEventListener('click', function () {
      var inputs = document.querySelectorAll('.cs-weight-input');
      if (!inputs.length) return;
      var sum = 0;
      inputs.forEach(function (inp) { sum += Number(inp.value) || 0; });
      if (sum <= 0) {
        var even = Math.floor(100 / inputs.length);
        var rem = 100 - even * inputs.length;
        inputs.forEach(function (inp, idx) { inp.value = even + (idx === 0 ? rem : 0); });
      } else {
        var running = 0;
        inputs.forEach(function (inp, idx) {
          if (idx === inputs.length - 1) {
            inp.value = Math.max(0, 100 - running);
          } else {
            var val = Math.round(((Number(inp.value) || 0) / sum) * 100);
            running += val;
            inp.value = val;
          }
        });
      }
      updateCsWeightSum();
    });

    document.getElementById('collegeScoreSetupBtn').addEventListener('click', function () {
      if (guardReadOnly()) return;
      var c = getContext();
      var activeFw = getSelectedFramework(c);
      var sc = activeFw.scoreConfig || { maxScore: 100, passThreshold: 75 };
      var isLocked = !!(activeFw.isCollegeCustom && activeFw.adminOverride && activeFw.adminOverride.locked);
      var lockAlert = document.getElementById('scoreSetupLockAlert');

      if (isLocked) {
        lockAlert.className = 'alert alert-danger small py-2';
        lockAlert.innerHTML = '<i class="bi bi-shield-lock-fill me-1"></i><strong>Locked by Super Admin Override:</strong> ' + App.escapeHtml(activeFw.adminOverride.remarks || 'Score edits are locked by accreditation admin.');
        lockAlert.classList.remove('d-none');
      } else if (!activeFw.isCollegeCustom) {
        lockAlert.className = 'alert alert-info small py-2';
        lockAlert.innerHTML = '<i class="bi bi-info-circle-fill me-1"></i>Edit Max Score, Pass Threshold, or Standard Weights below. Saving on an Official framework will store an <strong>Institution Customized Score Setup</strong> synced for Super Admin review.';
        lockAlert.classList.remove('d-none');
      } else {
        lockAlert.classList.add('d-none');
      }

      document.getElementById('csMaxScore').value = sc.maxScore || 100;
      document.getElementById('csPassThreshold').value = sc.passThreshold || 75;
      document.getElementById('csMaxScore').disabled = isLocked;
      document.getElementById('csPassThreshold').disabled = isLocked;
      document.getElementById('csAutoBalanceBtn').disabled = isLocked;
      document.getElementById('csSaveBtn').disabled = isLocked;

      document.getElementById('csStandardsBody').innerHTML = activeFw.standards.map(function (s) {
        return '<tr>' +
          '<td><strong>' + App.escapeHtml(s.code) + '</strong></td>' +
          '<td>' + App.escapeHtml(s.name) + '</td>' +
          '<td><input type="number" class="form-control form-control-sm cs-weight-input" data-std="' + s.id + '" value="' + s.weightage + '" min="0" max="100" ' + (isLocked ? 'disabled' : '') + '></td>' +
          '<td class="text-end fw-semibold text-navy cs-row-pts"></td>' +
          '</tr>';
      }).join('');
      document.querySelectorAll('.cs-weight-input').forEach(function (inp) {
        inp.addEventListener('input', updateCsWeightSum);
      });
      updateCsWeightSum();
      bootstrap.Modal.getOrCreateInstance(document.getElementById('collegeScoreSetupModal')).show();
    });

    document.getElementById('collegeScoreSetupForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var sum = updateCsWeightSum();
      if (Math.abs(sum - 100) >= 0.01) {
        App.showToast('Standard weights must total exactly 100% (currently ' + sum + '%). Use Auto-Balance 100% or adjust weights.', 'danger');
        return;
      }
      var c = getContext();
      var activeFw = getSelectedFramework(c);
      var maxScore = Number(document.getElementById('csMaxScore').value) || 100;
      var passThreshold = Number(document.getElementById('csPassThreshold').value) || 75;
      var weightMap = {};
      document.querySelectorAll('.cs-weight-input').forEach(function (inp) {
        weightMap[inp.getAttribute('data-std')] = Number(inp.value) || 0;
      });
      var today = new Date().toISOString().slice(0, 10);
      var targetId = activeFw.id;

      Storage.update(function (d) {
        if (!activeFw.isCollegeCustom) {
          targetId = 'FW-COL-' + c.inst.id + '-' + activeFw.id;
          var existingCustom = d.frameworks.find(function (f) { return f.id === targetId; });
          if (!existingCustom) {
            var clonedStds = JSON.parse(JSON.stringify(activeFw.standards));
            clonedStds.forEach(function (s) {
              if (weightMap[s.id] !== undefined) s.weightage = weightMap[s.id];
            });
            var clonedCrits = JSON.parse(JSON.stringify(activeFw.criteria)).map(function (cr) {
              cr.frameworkId = targetId;
              cr.effectiveFrameworkVersion = targetId;
              cr.maxScore = maxScore;
              return cr;
            });
            d.frameworks.push({
              id: targetId,
              name: c.inst.code + ' Custom Score Setup (' + activeFw.name + ')',
              version: activeFw.version + '-C',
              effectiveYear: activeFw.effectiveYear,
              status: 'Active',
              isCollegeCustom: true,
              institutionId: c.inst.id,
              institutionName: c.inst.name,
              applicability: [c.inst.type],
              description: 'Institution score setup customized from ' + activeFw.name + '.',
              scoreConfig: { maxScore: maxScore, passThreshold: passThreshold },
              adminOverride: null,
              standards: clonedStds,
              criteria: clonedCrits,
              createdAt: today,
              updatedAt: today,
              history: [{ date: today, action: 'Customized Score Setup (Max ' + maxScore + ', Pass ' + passThreshold + '%)', user: c.inst.name }]
            });
          } else {
            existingCustom.scoreConfig = { maxScore: maxScore, passThreshold: passThreshold };
            existingCustom.standards.forEach(function (s) {
              if (weightMap[s.id] !== undefined) s.weightage = weightMap[s.id];
            });
            existingCustom.criteria.forEach(function (cr) { cr.maxScore = maxScore; });
            existingCustom.updatedAt = today;
            existingCustom.history = existingCustom.history || [];
            existingCustom.history.unshift({ date: today, action: 'Updated Score Setup (Max ' + maxScore + ', Pass ' + passThreshold + '%)', user: c.inst.name });
          }
          return;
        }

        var fw = d.frameworks.find(function (f) { return f.id === activeFw.id; });
        if (!fw) return;
        fw.scoreConfig = { maxScore: maxScore, passThreshold: passThreshold };
        fw.standards.forEach(function (s) {
          if (weightMap[s.id] !== undefined) s.weightage = weightMap[s.id];
        });
        fw.criteria.forEach(function (cr) { cr.maxScore = maxScore; });
        fw.updatedAt = today;
        fw.history = fw.history || [];
        fw.history.unshift({ date: today, action: 'Updated Score Setup (Max ' + maxScore + ', Pass ' + passThreshold + '%)', user: c.inst.name });
      });
      Storage.logAudit(c.inst.name, 'Score Setup', 'Saved dynamic score setup (Max ' + maxScore + ', Pass ' + passThreshold + '%)');
      bootstrap.Modal.getInstance(document.getElementById('collegeScoreSetupModal')).hide();
      populateFrameworkSelector(targetId);
      populateStdFilter(getSelectedFramework(getContext()));
      App.showToast('Score setup and standard weights saved.', 'success');
      render();
    });

    document.getElementById('addSuppCriterionBtn').addEventListener('click', function () {
      if (guardReadOnly()) return;
      var c = getContext();
      var activeFw = getSelectedFramework(c);
      document.getElementById('suppStdSelect').innerHTML = activeFw.standards.map(function (s) {
        return '<option value="' + s.id + '">' + App.escapeHtml(s.code + ': ' + s.name) + '</option>';
      }).join('');
      document.getElementById('suppMaxScore').value = (activeFw.scoreConfig && activeFw.scoreConfig.maxScore) || 100;
      document.getElementById('suppWeight').value = 25;
      bootstrap.Modal.getOrCreateInstance(document.getElementById('suppCriterionModal')).show();
    });

    document.getElementById('suppCriterionForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var c = getContext();
      var activeFw = getSelectedFramework(c);
      var stdId = document.getElementById('suppStdSelect').value;
      var code = document.getElementById('suppCode').value.trim();
      var name = document.getElementById('suppName').value.trim();
      var desc = document.getElementById('suppDesc').value.trim();
      var guide = document.getElementById('suppGuide').value.trim();
      var maxScore = Number(document.getElementById('suppMaxScore').value) || 100;
      var weight = Number(document.getElementById('suppWeight').value) || 0;

      Storage.update(function (d) {
        var fw = d.frameworks.find(function (f) { return f.id === activeFw.id; });
        fw.criteria.push({
          id: 'SUPP-' + c.inst.id + '-' + Date.now().toString().slice(-4),
          frameworkId: fw.id,
          standardId: stdId,
          code: code,
          name: name + ' (Institution-Defined)',
          description: desc,
          guidelines: guide,
          requiredEvidence: ['Internal Assessment Evidence.pdf'],
          maxScore: maxScore,
          weightage: weight,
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

    wsFwSel.addEventListener('change', function () {
      populateStdFilter(getSelectedFramework(getContext()));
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
        var metaBar = '<div class="d-flex flex-wrap justify-content-between gap-2 small p-2 mb-3 rounded bg-light border">' +
          '<span><strong>Cycle:</strong> ' + doc.academicYear + ' &bull; <strong>Uploaded By:</strong> ' + App.escapeHtml(doc.uploadedBy) + ' (' + doc.uploadDate + ')</span>' +
          '<span>' + App.statusBadge(doc.status) + '</span></div>';

        if (doc.dataUrl && doc.fileType && doc.fileType.indexOf('image/') === 0) {
          body.innerHTML = metaBar + '<img src="' + doc.dataUrl + '" class="img-fluid rounded border" alt="Preview">';
        } else if (doc.dataUrl && doc.fileType === 'application/pdf') {
          body.innerHTML = metaBar + '<iframe src="' + doc.dataUrl + '" style="width:100%;height:420px;" class="border rounded"></iframe>';
        } else if (DocMgr.getExtension(doc.name) === 'pdf') {
          var pdfLines = [
            'Document: ' + doc.name + ' (' + (doc.version || 'v1.0') + ')',
            'Academic Year: ' + (doc.academicYear || '-'),
            'Uploaded By: ' + (doc.uploadedBy || '-') + ' | Date: ' + (doc.uploadDate || '-'),
            'Status: ' + (doc.status || '-'),
            'Description: ' + (doc.description || '-'),
            '----------------------------------------------------------------------'
          ].concat(String(doc.previewText || 'Sample accreditation evidence document.').split('\n'));
          var pdfUrl = URL.createObjectURL(DocMgr.buildSimplePdfBlob('ACBSP Accreditation Portal - Evidence Document', pdfLines));
          body.innerHTML = metaBar + '<iframe src="' + pdfUrl + '" style="width:100%;height:380px;" class="border rounded mb-2"></iframe>' +
            '<div class="p-2 bg-light border rounded small"><strong>Extracted Text Summary:</strong><pre class="mb-0 mt-1" style="white-space:pre-wrap;">' + App.escapeHtml(doc.previewText || '') + '</pre></div>';
        } else {
          body.innerHTML = metaBar + '<div class="p-3 bg-light border rounded"><pre class="mb-0 small" style="white-space:pre-wrap;">' + App.escapeHtml(doc.previewText || 'Document metadata preview.') + '</pre></div>';
        }
        var dlModalBtn = document.getElementById('docPreviewDownloadBtn');
        if (dlModalBtn) {
          dlModalBtn.onclick = function () { DocMgr.downloadDocument(doc); };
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
            ? '<button class="btn btn-outline-success btn-sm col-rcpt-btn" data-id="' + p.id + '"><i class="bi bi-credit-card-fill"></i> Receipt</button>'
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
     5.9 Inspection and Visit Management (Add / Edit / Delete; No Checklist)
     ------------------------------------------------------------------------ */
  College.initInspection = function () {
    App.initShell({ portalType: 'college', activePage: 'inspection', pageTitle: 'Site Inspection & Visit Management', breadcrumbs: ['Inspection'] });
    document.getElementById('pageHeaderActions').innerHTML =
      '<button class="btn btn-primary btn-sm" id="addVisitBtn"><i class="bi bi-plus-lg me-1"></i>Schedule Visit</button>';

    var visitSelect = document.getElementById('inspVisitSelect');

    function getSelectedVisit(data, instId) {
      var list = data.inspections.filter(function (x) { return x.institutionId === instId; });
      if (!list.length) return null;
      var found = list.find(function (x) { return x.id === visitSelect.value; });
      return found || list[0];
    }

    function render() {
      var ctx = getContext();
      var visits = ctx.data.inspections.filter(function (x) { return x.institutionId === ctx.inst.id; });
      var prevVal = visitSelect.value;
      visitSelect.innerHTML = visits.length ? visits.map(function (v) {
        return '<option value="' + v.id + '">' + App.escapeHtml(v.scheduledDates + ' — ' + v.mode) + '</option>';
      }).join('') : '<option value="">No visits scheduled</option>';
      if (prevVal && visits.some(function (v) { return v.id === prevVal; })) visitSelect.value = prevVal;

      var insp = getSelectedVisit(ctx.data, ctx.inst.id);
      document.getElementById('editVisitBtn').disabled = !insp;
      document.getElementById('deleteVisitBtn').disabled = !insp;
      document.getElementById('addReqBtn').disabled = !insp;
      document.getElementById('addAgendaBtn').disabled = !insp;
      var editObsBtn = document.getElementById('editObsBtn');
      if (editObsBtn) editObsBtn.disabled = !insp;

      if (!insp) {
        document.getElementById('inspSummaryRow').innerHTML = '<div class="col-12"><div class="alert alert-info small mb-0">No site inspection visits scheduled. Click <strong>Schedule Visit</strong> to add one.</div></div>';
        document.getElementById('inspPanelList').innerHTML = '';
        document.getElementById('inspRequirementsList').innerHTML = '';
        document.getElementById('inspAgendaBody').innerHTML = '';
        document.getElementById('inspObservationsText').textContent = 'No inspection visit selected.';
        return;
      }

      var pan = ctx.data.panels.find(function (p) { return p.id === insp.panelId; });
      var members = pan ? (pan.memberIds || []).map(function (rid) {
        var r = ctx.data.reviewers.find(function (x) { return x.id === rid; });
        return r ? (r.name + ' (' + r.expertise + ')' + (rid === pan.leadReviewerId ? ' — Lead' : '')) : rid;
      }) : [];

      document.getElementById('inspSummaryRow').innerHTML =
        '<div class="col-6 col-md-3"><div class="kpi-card"><div class="kpi-label">Inspection Dates</div><div class="fw-bold text-navy mt-1">' + App.escapeHtml(insp.scheduledDates) + '</div></div></div>' +
        '<div class="col-6 col-md-3"><div class="kpi-card"><div class="kpi-label">Visit Mode</div><div class="fw-bold text-navy mt-1">' + App.escapeHtml(insp.mode) + '</div></div></div>' +
        '<div class="col-6 col-md-3"><div class="kpi-card"><div class="kpi-label">Assigned Panel</div><div class="fw-bold text-teal mt-1">' + App.escapeHtml(pan ? pan.name.split('–')[0] : '-') + '</div></div></div>' +
        '<div class="col-6 col-md-3"><div class="kpi-card"><div class="kpi-label">Visit Status</div><div class="mt-1">' + App.statusBadge(insp.status) + '</div></div></div>';

      document.getElementById('inspPanelList').innerHTML = members.length ? members.map(function (m) {
        return '<li class="list-group-item small"><i class="bi bi-person-badge-fill me-2 text-navy"></i>' + App.escapeHtml(m) + '</li>';
      }).join('') : '<li class="list-group-item small text-muted">No panel assigned yet.</li>';

      var reqs = insp.requirements || [];
      document.getElementById('inspRequirementsList').innerHTML = reqs.length ? reqs.map(function (r, idx) {
        return '<li class="list-group-item small d-flex justify-content-between align-items-center gap-2">' +
          '<span><i class="bi bi-check-circle-fill text-teal me-2"></i>' + App.escapeHtml(r) + '</span>' +
          '<div class="d-flex gap-1 flex-shrink-0">' +
          '<button class="btn btn-outline-navy btn-sm py-0 px-1 edit-req-btn" data-idx="' + idx + '" title="Edit Requirement"><i class="bi bi-pencil-fill"></i></button>' +
          '<button class="btn btn-outline-danger btn-sm py-0 px-1 del-req-btn" data-idx="' + idx + '" title="Delete Requirement"><i class="bi bi-trash-fill"></i></button></div></li>';
      }).join('') : '<li class="list-group-item small text-muted">No visit requirements added.</li>';

      var agenda = insp.agenda || [];
      document.getElementById('inspAgendaBody').innerHTML = agenda.length ? agenda.map(function (a, idx) {
        return '<tr><td class="fw-semibold text-navy">' + App.escapeHtml(a.day) + '</td><td class="text-nowrap">' + App.escapeHtml(a.time) + '</td><td>' + App.escapeHtml(a.session) + '</td><td class="small text-muted">' + App.escapeHtml(a.participants) + '</td>' +
          '<td class="text-end text-nowrap">' +
          '<button class="btn btn-outline-navy btn-sm py-0 px-1 me-1 edit-ag-btn" data-idx="' + idx + '" title="Edit"><i class="bi bi-pencil-fill"></i></button>' +
          '<button class="btn btn-outline-danger btn-sm py-0 px-1 del-ag-btn" data-idx="' + idx + '" title="Delete"><i class="bi bi-trash-fill"></i></button></td></tr>';
      }).join('') : '<tr><td colspan="5" class="text-center text-muted py-3">No agenda sessions added yet.</td></tr>';

      document.getElementById('inspObservationsText').textContent = insp.observations || 'No observations recorded yet.';
    }

    function openVisitModal(visit) {
      var ctx = getContext();
      document.getElementById('inspPanelSelect').innerHTML = '<option value="">-- None --</option>' + ctx.data.panels.map(function (p) {
        return '<option value="' + p.id + '">' + App.escapeHtml(p.name) + '</option>';
      }).join('');
      document.getElementById('inspVisitModalTitle').textContent = visit ? 'Edit Inspection Visit' : 'Schedule New Inspection Visit';
      document.getElementById('inspVisitEditId').value = visit ? visit.id : '';
      document.getElementById('inspDatesInput').value = visit ? visit.scheduledDates : '';
      document.getElementById('inspModeInput').value = visit ? visit.mode : 'On-Site Peer Visit';
      document.getElementById('inspPanelSelect').value = visit ? (visit.panelId || '') : '';
      document.getElementById('inspStatusSelect').value = visit ? visit.status : 'Scheduled';
      document.getElementById('inspObsInput').value = visit ? (visit.observations || '') : '';
      bootstrap.Modal.getOrCreateInstance(document.getElementById('inspVisitModal')).show();
    }

    document.getElementById('addVisitBtn').addEventListener('click', function () {
      if (guardReadOnly()) return;
      openVisitModal(null);
    });

    document.getElementById('editVisitBtn').addEventListener('click', function () {
      if (guardReadOnly()) return;
      var ctx = getContext();
      var insp = getSelectedVisit(ctx.data, ctx.inst.id);
      if (insp) openVisitModal(insp);
    });

    var editObsBtnEl = document.getElementById('editObsBtn');
    if (editObsBtnEl) {
      editObsBtnEl.addEventListener('click', function () {
        if (guardReadOnly()) return;
        var ctx = getContext();
        var insp = getSelectedVisit(ctx.data, ctx.inst.id);
        if (insp) {
          openVisitModal(insp);
          setTimeout(function () { document.getElementById('inspObsInput').focus(); }, 250);
        }
      });
    }

    document.getElementById('deleteVisitBtn').addEventListener('click', function () {
      if (guardReadOnly()) return;
      var ctx = getContext();
      var insp = getSelectedVisit(ctx.data, ctx.inst.id);
      if (!insp) return;
      App.confirmAction('Delete Inspection Visit', 'Remove scheduled visit <strong>' + App.escapeHtml(insp.scheduledDates) + '</strong>?', function () {
        Storage.update(function (d) {
          d.inspections = d.inspections.filter(function (x) { return x.id !== insp.id; });
        });
        App.showToast('Inspection visit deleted.', 'success');
        render();
      }, 'btn-danger');
    });

    document.getElementById('inspVisitForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var ctx = getContext();
      var editId = document.getElementById('inspVisitEditId').value;
      var payload = {
        scheduledDates: document.getElementById('inspDatesInput').value.trim(),
        mode: document.getElementById('inspModeInput').value.trim(),
        panelId: document.getElementById('inspPanelSelect').value,
        status: document.getElementById('inspStatusSelect').value,
        observations: document.getElementById('inspObsInput').value.trim()
      };
      var newId = null;
      Storage.update(function (d) {
        if (editId) {
          var existing = d.inspections.find(function (x) { return x.id === editId; });
          if (existing) Object.assign(existing, payload);
        } else {
          newId = 'INSP-' + Date.now().toString().slice(-5);
          d.inspections.unshift(Object.assign({
            id: newId,
            institutionId: ctx.inst.id,
            applicationId: ctx.app ? ctx.app.id : '',
            academicYear: ctx.year,
            agenda: [],
            requirements: []
          }, payload));
        }
      });
      bootstrap.Modal.getInstance(document.getElementById('inspVisitModal')).hide();
      App.showToast('Inspection visit saved.', 'success');
      if (newId) visitSelect.value = newId;
      render();
    });

    document.getElementById('addAgendaBtn').addEventListener('click', function () {
      if (guardReadOnly()) return;
      document.getElementById('inspAgendaModalTitle').textContent = 'Add Agenda Session';
      document.getElementById('inspAgendaIdx').value = '';
      document.getElementById('inspAgendaForm').reset();
      bootstrap.Modal.getOrCreateInstance(document.getElementById('inspAgendaModal')).show();
    });

    document.getElementById('inspAgendaBody').addEventListener('click', function (e) {
      var editBtn = e.target.closest('.edit-ag-btn');
      var delBtn = e.target.closest('.del-ag-btn');
      if (!editBtn && !delBtn) return;
      if (guardReadOnly()) return;
      var ctx = getContext();
      var insp = getSelectedVisit(ctx.data, ctx.inst.id);
      if (!insp) return;
      var idx = Number((editBtn || delBtn).getAttribute('data-idx'));
      if (editBtn) {
        var row = insp.agenda[idx];
        document.getElementById('inspAgendaModalTitle').textContent = 'Edit Agenda Session';
        document.getElementById('inspAgendaIdx').value = idx;
        document.getElementById('agDayInput').value = row.day;
        document.getElementById('agTimeInput').value = row.time;
        document.getElementById('agSessionInput').value = row.session;
        document.getElementById('agParticipantsInput').value = row.participants;
        bootstrap.Modal.getOrCreateInstance(document.getElementById('inspAgendaModal')).show();
      } else if (delBtn) {
        Storage.update(function (d) {
          var target = d.inspections.find(function (x) { return x.id === insp.id; });
          if (target) target.agenda.splice(idx, 1);
        });
        App.showToast('Agenda session deleted.', 'success');
        render();
      }
    });

    document.getElementById('inspAgendaForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var ctx = getContext();
      var insp = getSelectedVisit(ctx.data, ctx.inst.id);
      if (!insp) return;
      var idxStr = document.getElementById('inspAgendaIdx').value;
      var row = {
        day: document.getElementById('agDayInput').value.trim(),
        time: document.getElementById('agTimeInput').value.trim(),
        session: document.getElementById('agSessionInput').value.trim(),
        participants: document.getElementById('agParticipantsInput').value.trim()
      };
      Storage.update(function (d) {
        var target = d.inspections.find(function (x) { return x.id === insp.id; });
        if (!target) return;
        target.agenda = target.agenda || [];
        if (idxStr !== '') target.agenda[Number(idxStr)] = row;
        else target.agenda.push(row);
      });
      bootstrap.Modal.getInstance(document.getElementById('inspAgendaModal')).hide();
      App.showToast('Agenda session saved.', 'success');
      render();
    });

    document.getElementById('addReqBtn').addEventListener('click', function () {
      if (guardReadOnly()) return;
      document.getElementById('inspReqModalTitle').textContent = 'Add Visit Requirement';
      document.getElementById('inspReqIdx').value = '';
      document.getElementById('inspReqInput').value = '';
      bootstrap.Modal.getOrCreateInstance(document.getElementById('inspReqModal')).show();
    });

    document.getElementById('inspReqForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var ctx = getContext();
      var insp = getSelectedVisit(ctx.data, ctx.inst.id);
      if (!insp) return;
      var idxStr = document.getElementById('inspReqIdx').value;
      var txt = document.getElementById('inspReqInput').value.trim();
      Storage.update(function (d) {
        var target = d.inspections.find(function (x) { return x.id === insp.id; });
        if (target) {
          target.requirements = target.requirements || [];
          if (idxStr !== '') target.requirements[Number(idxStr)] = txt;
          else target.requirements.push(txt);
        }
      });
      bootstrap.Modal.getInstance(document.getElementById('inspReqModal')).hide();
      App.showToast(idxStr !== '' ? 'Visit requirement updated.' : 'Visit requirement added.', 'success');
      render();
    });

    document.getElementById('inspRequirementsList').addEventListener('click', function (e) {
      var editBtn = e.target.closest('.edit-req-btn');
      var delBtn = e.target.closest('.del-req-btn');
      if (!editBtn && !delBtn) return;
      if (guardReadOnly()) return;
      var ctx = getContext();
      var insp = getSelectedVisit(ctx.data, ctx.inst.id);
      if (!insp) return;
      var idx = Number((editBtn || delBtn).getAttribute('data-idx'));
      if (editBtn) {
        document.getElementById('inspReqModalTitle').textContent = 'Edit Visit Requirement';
        document.getElementById('inspReqIdx').value = idx;
        document.getElementById('inspReqInput').value = (insp.requirements && insp.requirements[idx]) || '';
        bootstrap.Modal.getOrCreateInstance(document.getElementById('inspReqModal')).show();
        return;
      }
      Storage.update(function (d) {
        var target = d.inspections.find(function (x) { return x.id === insp.id; });
        if (target && target.requirements) target.requirements.splice(idx, 1);
      });
      App.showToast('Visit requirement deleted.', 'success');
      render();
    });

    visitSelect.addEventListener('change', render);
    render();
  };

  /* ------------------------------------------------------------------------
     5.10 Accreditation Results & Printable Certificate
     ------------------------------------------------------------------------ */
  College.initResults = function () {
    App.initShell({ portalType: 'college', activePage: 'results', pageTitle: 'Accreditation Results & Certificate', breadcrumbs: ['Results'] });
    document.getElementById('pageHeaderActions').innerHTML =
      '<button class="btn btn-teal btn-sm" id="downloadCertificateBtn"><i class="bi bi-download me-1"></i>Download Certificate</button>' +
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

    // Certificate Download (High-Res PNG via Canvas)
    document.getElementById('downloadCertificateBtn').addEventListener('click', function () {
      var canvas = document.createElement('canvas');
      canvas.width = 1600;
      canvas.height = 1120;
      var c2d = canvas.getContext('2d');

      c2d.fillStyle = '#ffffff';
      c2d.fillRect(0, 0, canvas.width, canvas.height);

      // Outer navy border & inner teal border
      c2d.strokeStyle = '#0f294a';
      c2d.lineWidth = 18;
      c2d.strokeRect(36, 36, 1528, 1048);
      c2d.strokeStyle = '#0d9488';
      c2d.lineWidth = 4;
      c2d.strokeRect(62, 62, 1476, 996);

      c2d.textAlign = 'center';
      c2d.fillStyle = '#0d9488';
      c2d.font = 'bold 24px Inter, Arial, sans-serif';
      c2d.fillText('ACCREDITATION COUNCIL FOR BUSINESS SCHOOLS AND PROGRAMS (PROTOTYPE)', 800, 150);

      c2d.fillStyle = '#0f294a';
      c2d.font = 'bold 56px Georgia, serif';
      c2d.fillText('CERTIFICATE OF ACCREDITATION', 800, 235);

      c2d.fillStyle = '#64748b';
      c2d.font = 'italic 26px Georgia, serif';
      c2d.fillText('This certifies that', 800, 315);

      c2d.fillStyle = '#0f294a';
      c2d.font = 'bold 62px Georgia, serif';
      c2d.fillText(ctx.inst.name, 800, 415);

      c2d.fillStyle = '#475569';
      c2d.font = '26px Inter, Arial, sans-serif';
      c2d.fillText(ctx.inst.location || '', 800, 468);

      c2d.fillStyle = '#1e293b';
      c2d.font = '26px Inter, Arial, sans-serif';
      c2d.fillText('has successfully met the academic quality, governance, assurance of learning, and', 800, 560);
      c2d.fillText('faculty qualification standards established under ' + res.frameworkName, 800, 602);
      c2d.fillStyle = '#0d9488';
      c2d.font = 'bold 30px Inter, Arial, sans-serif';
      c2d.fillText('Composite Accreditation Score: ' + res.finalScore + '%', 800, 665);

      // Gold Seal
      c2d.beginPath();
      c2d.arc(800, 845, 72, 0, Math.PI * 2);
      c2d.fillStyle = '#f59e0b';
      c2d.fill();
      c2d.lineWidth = 6;
      c2d.strokeStyle = '#fef3c7';
      c2d.stroke();
      c2d.fillStyle = '#ffffff';
      c2d.font = 'bold 22px Inter, Arial, sans-serif';
      c2d.fillText('ACBSP', 800, 840);
      c2d.fillText('VERIFIED', 800, 870);

      // Signature & Validity lines
      c2d.strokeStyle = '#cbd5e1';
      c2d.lineWidth = 2;
      c2d.beginPath();
      c2d.moveTo(150, 880); c2d.lineTo(520, 880);
      c2d.moveTo(1080, 880); c2d.lineTo(1450, 880);
      c2d.stroke();

      c2d.fillStyle = '#0f294a';
      c2d.font = 'bold 22px Inter, Arial, sans-serif';
      c2d.fillText('Dr. Alexander Sterling', 335, 918);
      c2d.fillText('Validity Period', 1265, 918);

      c2d.fillStyle = '#64748b';
      c2d.font = '20px Inter, Arial, sans-serif';
      c2d.fillText('Chief Accreditation Administrator', 335, 948);
      c2d.fillText(res.validFrom + ' to ' + res.validUntil, 1265, 948);
      c2d.fillText('Cert No: ' + res.certificateNo, 1265, 980);

      var a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = 'ACBSP_Certificate_' + (res.certificateNo || ctx.inst.code) + '.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      App.showToast('Accreditation certificate downloaded.', 'success');
    });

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

  /* ------------------------------------------------------------------------
     5.11 Institution Reports & Downloads
     ------------------------------------------------------------------------ */
  College.initReports = function () {
    App.initShell({ portalType: 'college', activePage: 'reports', pageTitle: 'Institution Reports & Downloads', breadcrumbs: ['Reports'] });
    document.getElementById('pageHeaderActions').innerHTML =
      '<button class="btn btn-primary btn-sm me-1" id="colDownloadPdfBtn"><i class="bi bi-file-earmark-pdf-fill me-1"></i>Download PDF</button>' +
      '<button class="btn btn-teal btn-sm" id="colExportCsvBtn"><i class="bi bi-filetype-csv me-1"></i>Export CSV</button>';

    var ctx = getContext();
    var yearSel = document.getElementById('colReportYearFilter');
    yearSel.value = ctx.year;
    var reportChart = null;
    var currentCsv = { filename: 'institution_report.csv', headers: [], rows: [], title: 'Institution Report' };

    function renderReport() {
      var c = getContext();
      var yr = yearSel.value;
      var type = document.getElementById('colReportTypeSelect').value;
      var scores = Scoring.computeInstitutionScores(c.data, c.inst.id, yr, c.fw.id);
      var headers = [];
      var rows = [];
      var labels = [];
      var values = [];
      var chartLabel = 'Score / Count';

      if (type === 'standard_performance') {
        headers = ['Standard Code', 'Standard Name', 'Weight (%)', 'Completed', 'Self Score (%)', 'AI Score (%)', 'Reviewer Score (%)'];
        (scores ? scores.standards : []).forEach(function (s) {
          rows.push([s.code, s.name, s.weightage + '%', s.completedCriteria + '/' + s.totalCriteria, s.selfScore + '%', s.aiScore + '%', s.reviewerScore + '%']);
          labels.push(s.code);
          values.push(s.selfScore || 0);
        });
        chartLabel = 'Standard Self Score (%)';
      } else if (type === 'criteria_scores') {
        headers = ['Code', 'Criterion', 'Status', 'Self Score', 'AI Score', 'Reviewer Score'];
        (scores ? scores.standards : []).forEach(function (s) {
          (s.criteria || []).forEach(function (cr) {
            rows.push([cr.code, cr.name, cr.status || 'Pending', cr.selfScore !== null && cr.selfScore !== undefined ? cr.selfScore : '-', cr.aiScore !== null && cr.aiScore !== undefined ? cr.aiScore : '-', cr.reviewerScore !== null && cr.reviewerScore !== undefined ? cr.reviewerScore : '-']);
            if (labels.length < 12) {
              labels.push(cr.code);
              values.push(cr.selfScore || 0);
            }
          });
        });
        chartLabel = 'Criterion Self Score (%)';
      } else if (type === 'documentation_status') {
        headers = ['Document Name', 'Academic Year', 'Criterion', 'Status', 'Uploaded By', 'Date'];
        var docs = c.data.documents.filter(function (d) { return d.institutionId === c.inst.id && d.academicYear === yr; });
        docs.forEach(function (d) {
          var cr = c.fw.criteria.find(function (x) { return x.id === d.criterionId; });
          rows.push([d.name, d.academicYear, cr ? cr.code : d.criterionId, d.status, d.uploadedBy, d.uploadDate]);
        });
        var appCount = docs.filter(function (d) { return d.status === 'Approved'; }).length;
        var pendCount = docs.filter(function (d) { return d.status !== 'Approved'; }).length;
        var missCount = DocMgr.identifyMissingDocuments(c.data, c.inst.id, yr, c.fw.id).length;
        labels = ['Approved Docs', 'Pending Docs', 'Missing Required'];
        values = [appCount, pendCount, missCount];
        chartLabel = 'Evidence Count';
      } else if (type === 'payment_summary') {
        headers = ['Invoice No', 'Fee Type', 'Year', 'Amount (USD)', 'Status', 'Paid / Due Date'];
        var pays = c.data.payments.filter(function (p) { return p.institutionId === c.inst.id; });
        pays.forEach(function (p) {
          rows.push([p.invoiceNo, p.feeType, p.academicYear, p.amount, p.status, p.paidDate || p.dueDate]);
          labels.push(p.invoiceNo);
          values.push(p.amount);
        });
        chartLabel = 'Amount (USD)';
      } else {
        var res = c.data.accreditationResults.find(function (r) { return r.institutionId === c.inst.id; }) || c.data.accreditationResults[0];
        headers = ['Standard', 'Final Score (%)', 'Result Status', 'Certificate No', 'Validity'];
        (res.standardScores || []).forEach(function (s) {
          rows.push([s.name, s.score + '%', res.status, res.certificateNo, res.validFrom + ' to ' + res.validUntil]);
          labels.push(s.name.split(' ')[0]);
          values.push(s.score);
        });
        chartLabel = 'Final Accreditation Score (%)';
      }

      currentCsv = {
        filename: c.inst.code + '_' + type + '_' + yr + '.csv',
        headers: headers,
        rows: rows,
        title: c.inst.name + ' - ' + document.getElementById('colReportTypeSelect').selectedOptions[0].textContent
      };

      document.getElementById('colReportRowCountBadge').textContent = rows.length + ' Records';
      document.getElementById('colReportTableHead').innerHTML = '<tr>' + headers.map(function (h) { return '<th>' + App.escapeHtml(h) + '</th>'; }).join('') + '<th class="text-end">Reports</th></tr>';
      document.getElementById('colReportTableBody').innerHTML = rows.length ? rows.map(function (r, idx) {
        return '<tr>' + r.map(function (cell) { return '<td>' + App.escapeHtml(cell) + '</td>'; }).join('') +
          '<td class="text-end text-nowrap"><button type="button" class="btn btn-outline-teal btn-sm py-0 px-2 col-row-pdf-btn" data-idx="' + idx + '"><i class="bi bi-download me-1"></i>PDF</button></td></tr>';
      }).join('') : '<tr><td colspan="' + (headers.length + 1) + '" class="text-center text-muted py-4">No records found for ' + yr + '.</td></tr>';

      if (typeof Chart !== 'undefined') {
        if (reportChart) reportChart.destroy();
        reportChart = new Chart(document.getElementById('colReportSummaryChart'), {
          type: 'bar',
          data: { labels: labels, datasets: [{ label: chartLabel, data: values, backgroundColor: '#0d9488', borderRadius: 6 }] },
          options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
        });
      }
    }

    document.getElementById('colReportTypeSelect').addEventListener('change', renderReport);
    yearSel.addEventListener('change', renderReport);
    document.getElementById('colExportCsvBtn').addEventListener('click', function () {
      App.exportToCSV(currentCsv.filename, currentCsv.headers, currentCsv.rows);
    });
    document.getElementById('colDownloadPdfBtn').addEventListener('click', function () {
      App.downloadPdfReport(
        currentCsv.title,
        'Institution: ' + ctx.inst.name + ' | Academic Year: ' + yearSel.value,
        currentCsv.headers,
        currentCsv.rows,
        currentCsv.filename.replace('.csv', '.pdf')
      );
    });
    document.getElementById('colReportTableBody').addEventListener('click', function (e) {
      var btn = e.target.closest('.col-row-pdf-btn');
      if (!btn) return;
      var idx = Number(btn.getAttribute('data-idx'));
      var row = currentCsv.rows[idx];
      if (!row) return;
      App.downloadPdfReport(
        currentCsv.title,
        ctx.inst.name + ' | Record Export (' + yearSel.value + ')',
        currentCsv.headers,
        [row],
        ctx.inst.code + '_Record_' + (idx + 1) + '.pdf'
      );
    });
    renderReport();
  };

  global.AccredPortal = global.AccredPortal || {};
  global.AccredPortal.College = College;
})(window);
