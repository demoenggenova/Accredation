/* ==========================================================================
   Accreditation Management Portal - Super Admin Page Controllers
   ========================================================================== */

(function (global) {
  'use strict';

  var Storage = global.AccredPortal.Storage;
  var App = global.AccredPortal.App;
  var Scoring = global.AccredPortal.ScoringEngine;
  var AISim = global.AccredPortal.AISimulation;
  var FW = global.AccredPortal.FrameworkManager;
  var DocMgr = global.AccredPortal.DocumentManager;

  var Admin = {};

  function getInstitutionName(data, id) {
    var inst = (data.institutions || []).find(function (i) { return i.id === id; });
    return inst ? inst.name : id;
  }

  function getFramework(data, id) {
    return (data.frameworks || []).find(function (f) { return f.id === id; });
  }

  /* ------------------------------------------------------------------------
     4.1 Admin Dashboard
     ------------------------------------------------------------------------ */
  Admin.initDashboard = function () {
    App.initShell({
      portalType: 'admin',
      activePage: 'dashboard',
      pageTitle: 'Super Admin Dashboard',
      breadcrumbs: ['Dashboard'],
      heroBanner: true,
      heroSubtitle: 'Manage accreditation frameworks, institutions, peer review panels, and platform analytics.'
    });
    var data = Storage.getData();

    var totalInst = data.institutions.length;
    var totalApps = data.applications.length;
    var underReview = data.applications.filter(function (a) {
      return ['Admin Verification', 'Documentation Review', 'Panel Review', 'Site Inspection', 'Final Evaluation'].indexOf(a.status) !== -1;
    }).length;
    var pendingApps = data.applications.filter(function (a) {
      return ['Draft', 'Submitted', 'Payment Pending', 'Self-Assessment'].indexOf(a.status) !== -1;
    }).length;
    var accreditedInst = data.institutions.filter(function (i) { return i.accreditationStatus === 'Accredited'; }).length;
    var expiredInst = data.institutions.filter(function (i) { return i.accreditationStatus === 'Expired'; }).length;
    var totalReviewers = data.reviewers.length;
    var totalFw = data.frameworks.length;

    var kpis = [
      { key: 'inst', label: 'Registered Institutions', val: totalInst, icon: 'bi-building-fill', bg: 'bg-navy-soft' },
      { key: 'apps', label: 'Total Applications', val: totalApps, icon: 'bi-file-earmark-check-fill', bg: 'bg-teal-soft' },
      { key: 'review', label: 'Under Review', val: underReview, icon: 'bi-hourglass-split', bg: 'bg-primary-subtle text-primary' },
      { key: 'pending', label: 'Pending / Active Drafts', val: pendingApps, icon: 'bi-clock-fill', bg: 'bg-warning-subtle text-warning-emphasis' },
      { key: 'accredited', label: 'Accredited Institutions', val: accreditedInst, icon: 'bi-patch-check-fill', bg: 'bg-success-subtle text-success' },
      { key: 'expired', label: 'Expired Accreditation', val: expiredInst, icon: 'bi-exclamation-triangle-fill', bg: 'bg-danger-subtle text-danger' },
      { key: 'reviewers', label: 'Total Reviewers', val: totalReviewers, icon: 'bi-person-badge-fill', bg: 'bg-info-subtle text-info-emphasis' },
      { key: 'frameworks', label: 'Framework Versions', val: totalFw, icon: 'bi-layers-fill', bg: 'bg-navy-soft' }
    ];

    document.getElementById('adminKpiRow').innerHTML = kpis.map(function (k) {
      return '<div class="col-6 col-md-4 col-xl-3"><div class="kpi-card clickable-kpi d-flex align-items-center gap-3" data-admin-kpi="' + k.key + '">' +
        '<div class="kpi-icon ' + k.bg + '"><i class="bi ' + k.icon + '"></i></div>' +
        '<div><div class="kpi-value">' + k.val + '</div><div class="kpi-label">' + k.label + '</div></div></div></div>';
    }).join('');

    function handleAdminKpiClick(key) {
      if (key === 'inst' || key === 'accredited' || key === 'expired') {
        var list = data.institutions.filter(function (i) {
          if (key === 'accredited') return i.accreditationStatus === 'Accredited';
          if (key === 'expired') return i.accreditationStatus === 'Expired';
          return true;
        });
        var h1 = '<div class="table-responsive"><table class="table table-sm table-hover"><thead><tr><th>ID</th><th>Institution</th><th>Type</th><th>Location</th><th>Accreditation Status</th></tr></thead><tbody>' +
          list.map(function (i) {
            return '<tr><td class="fw-bold">' + i.id + '</td><td>' + App.escapeHtml(i.name) + '</td><td>' + App.escapeHtml(i.type) + '</td><td>' + App.escapeHtml(i.location) + '</td><td>' + App.statusBadge(i.accreditationStatus) + '</td></tr>';
          }).join('') + '</tbody></table></div><a href="institutions.html" class="btn btn-primary btn-sm">Open Institution Management</a>';
        App.openDetailModal('Institutions Overview', h1);
      } else if (key === 'apps' || key === 'review' || key === 'pending') {
        var apps = data.applications.filter(function (a) {
          if (key === 'review') return ['Admin Verification', 'Documentation Review', 'Panel Review', 'Site Inspection', 'Final Evaluation'].indexOf(a.status) !== -1;
          if (key === 'pending') return ['Draft', 'Submitted', 'Payment Pending', 'Self-Assessment'].indexOf(a.status) !== -1;
          return true;
        });
        var h2 = '<div class="table-responsive"><table class="table table-sm table-hover"><thead><tr><th>App ID</th><th>Institution</th><th>Framework</th><th>Cycle</th><th>Status</th></tr></thead><tbody>' +
          apps.map(function (a) {
            return '<tr><td class="fw-bold">' + a.id + '</td><td>' + App.escapeHtml(getInstitutionName(data, a.institutionId)) + '</td><td>' + App.escapeHtml(a.frameworkName) + '</td><td>' + a.academicYear + '</td><td>' + App.statusBadge(a.status) + '</td></tr>';
          }).join('') + '</tbody></table></div><a href="applications.html" class="btn btn-primary btn-sm">Manage Applications</a>';
        App.openDetailModal('Accreditation Applications Breakdown', h2);
      } else if (key === 'reviewers') {
        var h3 = '<div class="table-responsive"><table class="table table-sm table-hover"><thead><tr><th>Reviewer</th><th>Expertise</th><th>Assigned</th><th>Completed</th><th>Deadline</th></tr></thead><tbody>' +
          data.reviewers.map(function (r) {
            return '<tr><td class="fw-bold">' + App.escapeHtml(r.name) + '</td><td>' + App.escapeHtml(r.expertise) + '</td><td>' + (r.assignedInstitutions || []).length + '</td><td>' + r.completedReviews + '</td><td>' + r.deadline + '</td></tr>';
          }).join('') + '</tbody></table></div><a href="reviewers.html" class="btn btn-primary btn-sm">Open Reviewer Workspace</a>';
        App.openDetailModal('Peer Reviewers Directory', h3);
      } else if (key === 'frameworks') {
        var h4 = '<div class="table-responsive"><table class="table table-sm table-hover"><thead><tr><th>Framework</th><th>Version</th><th>Effective Year</th><th>Status</th></tr></thead><tbody>' +
          data.frameworks.map(function (f) {
            return '<tr><td class="fw-bold">' + App.escapeHtml(f.name) + '</td><td>v' + App.escapeHtml(f.version) + '</td><td>' + f.effectiveYear + '</td><td>' + App.statusBadge(f.status) + '</td></tr>';
          }).join('') + '</tbody></table></div><a href="frameworks.html" class="btn btn-primary btn-sm">Manage Frameworks</a>';
        App.openDetailModal('Accreditation Framework Versions', h4);
      }
    }

    document.getElementById('adminKpiRow').addEventListener('click', function (e) {
      var card = e.target.closest('[data-admin-kpi]');
      if (card) handleAdminKpiClick(card.getAttribute('data-admin-kpi'));
    });

    // Recent Applications Table with Reports Download column
    var tbody = document.getElementById('recentApplicationsBody');
    var recentApps = data.applications.slice(0, 6);
    tbody.innerHTML = recentApps.map(function (a) {
      return '<tr>' +
        '<td class="fw-semibold text-navy">' + App.escapeHtml(a.id) + '</td>' +
        '<td><a href="#" class="fw-semibold text-decoration-none text-navy dash-view-inst-link" data-inst="' + a.institutionId + '" data-yr="' + App.escapeHtml(a.academicYear) + '">' + App.escapeHtml(getInstitutionName(data, a.institutionId)) + '</a></td>' +
        '<td>' + App.escapeHtml(a.frameworkName) + '</td>' +
        '<td>' + App.escapeHtml(a.academicYear) + '</td>' +
        '<td>' + App.statusBadge(a.status) + '</td>' +
        '<td><button type="button" class="btn btn-outline-teal btn-sm py-0 px-2 dash-app-pdf-btn" data-id="' + a.id + '"><i class="bi bi-download me-1"></i>PDF Report</button></td>' +
        '<td class="text-end"><a href="applications.html" class="btn btn-outline-navy btn-sm py-0 px-2">Manage</a></td>' +
        '</tr>';
    }).join('');

    tbody.addEventListener('click', function (e) {
      var latestData = Storage.getData();
      var instLink = e.target.closest('.dash-view-inst-link');
      if (instLink) {
        e.preventDefault();
        App.openInstitutionScorecardModal(latestData, instLink.getAttribute('data-inst'), instLink.getAttribute('data-yr'));
        return;
      }
      var btn = e.target.closest('.dash-app-pdf-btn');
      if (!btn) return;
      var appId = btn.getAttribute('data-id');
      var app = latestData.applications.find(function (x) { return x.id === appId; });
      if (!app) return;
      var inst = latestData.institutions.find(function (i) { return i.id === app.institutionId; });
      var spec = App.buildAcbspApplicationReportSpec(latestData, app, inst, null);
      App.downloadPdfReport(spec);
    });

    var dashCsvBtn = document.getElementById('adminDashDownloadCsvBtn');
    if (dashCsvBtn) {
      dashCsvBtn.addEventListener('click', function () {
        App.exportToCSV(
          'acbsp_admin_applications_summary.csv',
          ['Application ID', 'Institution', 'Framework', 'Cycle', 'Status'],
          data.applications.map(function (a) {
            return [a.id, getInstitutionName(data, a.institutionId), a.frameworkName, a.academicYear, a.status];
          })
        );
      });
    }

    // Charts
    if (typeof Chart !== 'undefined') {
      // 1. Institution-wise Accreditation Status
      var statusCounts = { Accredited: 0, 'Under Review': 0, Pending: 0, Expired: 0 };
      data.institutions.forEach(function (i) {
        statusCounts[i.accreditationStatus] = (statusCounts[i.accreditationStatus] || 0) + 1;
      });
      var cfgInstStatus = {
        type: 'doughnut',
        data: {
          labels: Object.keys(statusCounts),
          datasets: [{ data: Object.values(statusCounts), backgroundColor: ['#0d9488', '#1e4b82', '#f59e0b', '#dc2626'] }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
      };

      // 2. Applications by Year
      var yearMap = { '2024': 0, '2025': 0, '2026': 0 };
      data.applications.forEach(function (a) {
        var yr = (a.submittedDate || '').slice(0, 4);
        if (yr) yearMap[yr] = (yearMap[yr] || 0) + 1;
      });
      var cfgAppsByYear = {
        type: 'bar',
        data: {
          labels: Object.keys(yearMap),
          datasets: [{ label: 'Applications', data: Object.values(yearMap), backgroundColor: '#0f294a', borderRadius: 6 }]
        },
        options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }
      };

      // 3. Accreditation Score Distribution
      var instScoreLabels = data.institutions.map(function (i) { return i.name.split(' ').slice(0, 2).join(' '); });
      var instScores = data.institutions.map(function (i) {
        var res = data.accreditationResults.find(function (r) { return r.institutionId === i.id; });
        if (res) return res.finalScore;
        var calc = Scoring.computeInstitutionScores(data, i.id, data.settings.activeAcademicYear, i.currentFrameworkId);
        return calc && calc.overallSelfScore ? calc.overallSelfScore : 72;
      });
      var cfgScoreDist = {
        type: 'bar',
        data: {
          labels: instScoreLabels,
          datasets: [{ label: 'Latest / Self Score (%)', data: instScores, backgroundColor: '#0d9488', borderRadius: 6 }]
        },
        options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, max: 100 } } }
      };

      // 4. Framework-wise Institution Distribution
      var fwCounts = {};
      data.frameworks.filter(function (f) { return !f.isCollegeCustom; }).forEach(function (f) { fwCounts[f.name] = 0; });
      data.institutions.forEach(function (i) {
        var fw = getFramework(data, i.currentFrameworkId);
        var lbl = fw ? fw.name : 'Other';
        fwCounts[lbl] = (fwCounts[lbl] || 0) + 1;
      });
      var cfgFwDist = {
        type: 'pie',
        data: {
          labels: Object.keys(fwCounts),
          datasets: [{ data: Object.values(fwCounts), backgroundColor: ['#64748b', '#1e4b82', '#0d9488', '#f59e0b', '#6366f1'] }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
      };

      // 5. Monthly Application Statistics (2026)
      var totalSubSeries = [1, 1, 2, 2, 3, 3, 3, 4, 4, 4, Math.max(4, totalApps), totalApps];
      var evalTotal = Math.max(3, (data.evaluations || []).length);
      var revSeries = [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, Math.max(3, evalTotal), evalTotal];
      var cfgMonthly = {
        type: 'line',
        data: {
          labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
          datasets: [
            { label: 'Submitted / Active', data: totalSubSeries, borderColor: '#0f294a', backgroundColor: 'rgba(15,41,74,0.1)', fill: true, tension: 0.3 },
            { label: 'Reviews Completed', data: revSeries, borderColor: '#0d9488', tension: 0.3 }
          ]
        },
        options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
      };

      new Chart(document.getElementById('chartInstStatus'), cfgInstStatus);
      new Chart(document.getElementById('chartAppsByYear'), cfgAppsByYear);
      new Chart(document.getElementById('chartScoreDist'), cfgScoreDist);
      new Chart(document.getElementById('chartFwDist'), cfgFwDist);
      new Chart(document.getElementById('chartMonthlyStats'), cfgMonthly);

      function openAdminChartPopup(chartKey) {
        if (chartKey === 'instStatus') {
          var tbl1 = '<div class="table-responsive"><table class="table table-sm"><thead><tr><th>Status</th><th>Institutions</th></tr></thead><tbody>' +
            Object.keys(statusCounts).map(function (k) { return '<tr><td>' + App.statusBadge(k) + '</td><td class="fw-bold">' + statusCounts[k] + '</td></tr>'; }).join('') +
            '</tbody></table></div>';
          App.openChartModal('Institution Accreditation Status', cfgInstStatus, tbl1);
        } else if (chartKey === 'appsByYear') {
          var tbl2 = '<div class="table-responsive"><table class="table table-sm"><thead><tr><th>Year</th><th>Applications</th></tr></thead><tbody>' +
            Object.keys(yearMap).map(function (k) { return '<tr><td class="fw-bold">' + k + '</td><td>' + yearMap[k] + '</td></tr>'; }).join('') +
            '</tbody></table></div>';
          App.openChartModal('Applications by Year', cfgAppsByYear, tbl2);
        } else if (chartKey === 'fwDist') {
          var tbl3 = '<div class="table-responsive"><table class="table table-sm"><thead><tr><th>Framework Version</th><th>Institutions</th></tr></thead><tbody>' +
            Object.keys(fwCounts).map(function (k) { return '<tr><td>' + App.escapeHtml(k) + '</td><td class="fw-bold">' + fwCounts[k] + '</td></tr>'; }).join('') +
            '</tbody></table></div>';
          App.openChartModal('Framework-wise Institution Distribution', cfgFwDist, tbl3);
        } else if (chartKey === 'scoreDist') {
          var tbl4 = '<div class="table-responsive"><table class="table table-sm"><thead><tr><th>Institution</th><th>Latest / Self Score</th></tr></thead><tbody>' +
            data.institutions.map(function (i, idx) { return '<tr><td>' + App.escapeHtml(i.name) + '</td><td class="fw-bold">' + instScores[idx] + '%</td></tr>'; }).join('') +
            '</tbody></table></div>';
          App.openChartModal('Institution Score Distribution', cfgScoreDist, tbl4);
        } else if (chartKey === 'monthlyStats') {
          var mLabels = cfgMonthly.data.labels || [];
          var mSub = (cfgMonthly.data.datasets[0] && cfgMonthly.data.datasets[0].data) || [];
          var mRev = (cfgMonthly.data.datasets[1] && cfgMonthly.data.datasets[1].data) || [];
          var tbl5 = '<div class="table-responsive"><table class="table table-sm"><thead><tr><th>Month (2026)</th><th>Applications Submitted</th><th>Reviews Completed</th></tr></thead><tbody>' +
            mLabels.map(function (mo, i) {
              return '<tr><td class="fw-bold">' + App.escapeHtml(mo) + '</td><td>' + (mSub[i] || 0) + '</td><td class="text-teal fw-semibold">' + (mRev[i] || 0) + '</td></tr>';
            }).join('') +
            '</tbody></table></div>';
          App.openChartModal('Monthly Application Statistics (2026)', cfgMonthly, tbl5);
        }
      }

      document.querySelectorAll('[data-admin-chart], [data-admin-chart-trigger]').forEach(function (el) {
        el.addEventListener('click', function () {
          openAdminChartPopup(el.getAttribute('data-admin-chart') || el.getAttribute('data-admin-chart-trigger'));
        });
      });
    }
  };

  /* ------------------------------------------------------------------------
     4.2 Institution Management
     ------------------------------------------------------------------------ */
  Admin.initInstitutions = function () {
    App.initShell({ portalType: 'admin', activePage: 'institutions', pageTitle: 'Institution Management', breadcrumbs: ['Institutions'] });
    document.getElementById('pageHeaderActions').innerHTML =
      '<button class="btn btn-primary btn-sm" id="addInstitutionBtn"><i class="bi bi-plus-lg me-1"></i>Add Institution</button>';

    var state = { search: '', status: '', type: '', sortKey: 'name', sortAsc: true, page: 1, pageSize: 6 };

    function renderTable() {
      var data = Storage.getData();
      var list = data.institutions.filter(function (i) {
        var matchQ = !state.search ||
          i.name.toLowerCase().indexOf(state.search) !== -1 ||
          i.id.toLowerCase().indexOf(state.search) !== -1 ||
          i.location.toLowerCase().indexOf(state.search) !== -1;
        var matchS = !state.status || i.status === state.status;
        var matchT = !state.type || i.type === state.type;
        return matchQ && matchS && matchT;
      });

      list.sort(function (a, b) {
        var va = String(a[state.sortKey] || '').toLowerCase();
        var vb = String(b[state.sortKey] || '').toLowerCase();
        return state.sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
      });

      var totalPages = Math.max(1, Math.ceil(list.length / state.pageSize));
      if (state.page > totalPages) state.page = totalPages;
      var paged = list.slice((state.page - 1) * state.pageSize, state.page * state.pageSize);

      var tbody = document.getElementById('institutionsTableBody');
      if (!paged.length) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-center py-4 text-muted">No institutions match the selected filters.</td></tr>';
      } else {
        tbody.innerHTML = paged.map(function (i) {
          return '<tr>' +
            '<td class="fw-semibold text-navy">' + App.escapeHtml(i.id) + '</td>' +
            '<td><a href="#" class="fw-semibold text-decoration-none text-navy scorecard-inst-btn" data-id="' + i.id + '">' + App.escapeHtml(i.name) + '</a><div class="small text-muted">' + App.escapeHtml(i.email) + '</div></td>' +
            '<td>' + App.escapeHtml(i.type) + '</td>' +
            '<td>' + App.escapeHtml(i.location) + '</td>' +
            '<td>' + App.escapeHtml(i.contactPerson) + '</td>' +
            '<td>' + App.escapeHtml(i.registrationDate) + '</td>' +
            '<td>' + App.statusBadge(i.status) + ' <div class="mt-1">' + App.statusBadge(i.accreditationStatus) + '</div></td>' +
            '<td class="text-end text-nowrap">' +
            '<button class="btn btn-outline-teal btn-sm me-1 scorecard-inst-btn" data-id="' + i.id + '" title="Criteria Scores & Recommendations"><i class="bi bi-award-fill"></i></button>' +
            '<button class="btn btn-outline-navy btn-sm me-1 view-inst-btn" data-id="' + i.id + '" title="View Profile"><i class="bi bi-eye-fill"></i></button>' +
            '<button class="btn btn-outline-secondary btn-sm me-1 edit-inst-btn" data-id="' + i.id + '" title="Edit"><i class="bi bi-pencil-fill"></i></button>' +
            '<button class="btn btn-sm ' + (i.status === 'Active' ? 'btn-outline-danger' : 'btn-outline-success') + ' toggle-inst-btn" data-id="' + i.id + '" title="' + (i.status === 'Active' ? 'Deactivate' : 'Activate') + '">' +
            '<i class="bi ' + (i.status === 'Active' ? 'bi-pause-circle-fill' : 'bi-play-circle-fill') + '"></i></button>' +
            '</td></tr>';
        }).join('');
      }

      document.getElementById('instPaginationInfo').textContent = 'Showing ' + paged.length + ' of ' + list.length + ' institutions';
      var pgHtml = '';
      for (var p = 1; p <= totalPages; p++) {
        pgHtml += '<li class="page-item ' + (p === state.page ? 'active' : '') + '"><a class="page-link" href="#" data-page="' + p + '">' + p + '</a></li>';
      }
      document.getElementById('instPagination').innerHTML = pgHtml;
    }

    App.initSearchableCountry(document.getElementById('instCountry'));

    function openInstModal(instId) {
      var data = Storage.getData();
      var inst = instId ? data.institutions.find(function (x) { return x.id === instId; }) : null;
      document.getElementById('instModalTitle').textContent = inst ? 'Edit Institution (' + inst.id + ')' : 'Register New Institution';
      document.getElementById('instEditId').value = inst ? inst.id : '';
      document.getElementById('instName').value = inst ? inst.name : '';
      document.getElementById('instCode').value = inst ? inst.code : '';
      document.getElementById('instType').value = inst ? inst.type : 'Business School';
      document.getElementById('instWebsite').value = inst ? (inst.website || '') : '';
      document.getElementById('instCountry').value = inst ? (inst.country || 'United States') : 'United States';
      document.getElementById('instState').value = inst ? (inst.state || '') : '';
      document.getElementById('instCity').value = inst ? (inst.city || '') : '';
      document.getElementById('instPostalCode').value = inst ? (inst.postalCode || '') : '';
      document.getElementById('instContact').value = inst ? inst.contactPerson : '';
      document.getElementById('instEmail').value = inst ? inst.email : '';
      document.getElementById('instPhone').value = inst ? (inst.phone || '') : '';
      document.getElementById('instAccredStatus').value = inst ? inst.accreditationStatus : 'Pending';
      document.getElementById('instAccredCategory').value = inst ? (inst.accreditationCategory || 'Baccalaureate & Graduate Business') : 'Baccalaureate & Graduate Business';
      document.getElementById('instAccredStart').value = inst ? (inst.accreditationStartDate || '') : '';
      document.getElementById('instAccredExpiry').value = inst ? (inst.accreditationExpiryDate || '') : '';
      bootstrap.Modal.getOrCreateInstance(document.getElementById('institutionFormModal')).show();
    }

    function openProfileModal(instId) {
      var data = Storage.getData();
      var inst = data.institutions.find(function (x) { return x.id === instId; });
      if (!inst) return;
      var apps = data.applications.filter(function (a) { return a.institutionId === instId; });
      var docs = data.documents.filter(function (d) { return d.institutionId === instId; });
      var users = data.collegeUsers.filter(function (u) { return u.institutionId === instId; });

      document.getElementById('profileModalTitle').textContent = inst.name + ' (' + inst.id + ')';
      document.getElementById('profileTabOverview').innerHTML =
        '<div class="row g-3 small">' +
        '<div class="col-md-6"><strong>Code:</strong> ' + App.escapeHtml(inst.code) + '</div>' +
        '<div class="col-md-6"><strong>Type:</strong> ' + App.escapeHtml(inst.type) + '</div>' +
        '<div class="col-md-6"><strong>Country / State:</strong> ' + App.escapeHtml((inst.country || '-') + ' — ' + (inst.state || '-')) + '</div>' +
        '<div class="col-md-6"><strong>City / Postal:</strong> ' + App.escapeHtml((inst.city || inst.location || '-') + (inst.postalCode ? ' (' + inst.postalCode + ')' : '')) + '</div>' +
        '<div class="col-md-6"><strong>Website:</strong> ' + (inst.website ? '<a href="' + App.escapeHtml(inst.website) + '" target="_blank" rel="noopener">' + App.escapeHtml(inst.website) + '</a>' : '-') + '</div>' +
        '<div class="col-md-6"><strong>Accreditation Category:</strong> ' + App.escapeHtml(inst.accreditationCategory || '-') + '</div>' +
        '<div class="col-md-6"><strong>Accreditation Dates:</strong> ' + App.escapeHtml((inst.accreditationStartDate || '-') + ' to ' + (inst.accreditationExpiryDate || '-')) + '</div>' +
        '<div class="col-md-6"><strong>Contact Person:</strong> ' + App.escapeHtml(inst.contactPerson) + ' (' + App.escapeHtml(inst.email) + ')</div>' +
        '<div class="col-md-6"><strong>Students / Faculty:</strong> ' + (inst.studentStrength || 0) + ' / ' + (inst.facultyStrength || 0) + '</div>' +
        '<div class="col-md-6"><strong>Status:</strong> ' + App.statusBadge(inst.status) + ' ' + App.statusBadge(inst.accreditationStatus) + '</div>' +
        '<div class="col-12"><strong>Programs Offered:</strong> ' + App.escapeHtml((inst.programsOffered || []).join(', ') || '-') + '</div>' +
        '</div>';

      document.getElementById('profileTabHistory').innerHTML = (inst.accreditationHistory && inst.accreditationHistory.length)
        ? '<table class="table table-sm small"><thead><tr><th>Cycle</th><th>Framework</th><th>Score</th><th>Valid Until</th><th>Status</th></tr></thead><tbody>' +
          inst.accreditationHistory.map(function (h) {
            return '<tr><td>' + h.cycle + '</td><td>' + App.escapeHtml(h.framework) + '</td><td>' + h.score + '%</td><td>' + h.validUntil + '</td><td>' + App.statusBadge(h.status) + '</td></tr>';
          }).join('') + '</tbody></table>'
        : '<div class="text-muted small py-3">No historical accreditation cycles recorded yet.</div>';

      document.getElementById('profileTabUsers').innerHTML = users.length
        ? '<table class="table table-sm small"><thead><tr><th>Name</th><th>Username</th><th>Role</th><th>Status</th></tr></thead><tbody>' +
          users.map(function (u) {
            return '<tr><td>' + App.escapeHtml(u.fullName) + '</td><td><code>' + App.escapeHtml(u.username) + '</code></td><td>' + App.escapeHtml(u.role) + '</td><td>' + App.statusBadge(u.status) + '</td></tr>';
          }).join('') + '</tbody></table>'
        : '<div class="text-muted small py-3">No associated portal users configured for this institution.</div>';

      document.getElementById('profileTabApps').innerHTML = apps.length
        ? '<table class="table table-sm small"><thead><tr><th>App ID</th><th>Type</th><th>Framework</th><th>Year</th><th>Status</th></tr></thead><tbody>' +
          apps.map(function (a) {
            return '<tr><td>' + a.id + '</td><td>' + a.applicationType + '</td><td>' + App.escapeHtml(a.frameworkName) + '</td><td>' + a.academicYear + '</td><td>' + App.statusBadge(a.status) + '</td></tr>';
          }).join('') + '</tbody></table>'
        : '<div class="text-muted small py-3">No accreditation applications submitted yet.</div>';

      document.getElementById('profileTabDocs').innerHTML = docs.length
        ? '<table class="table table-sm small"><thead><tr><th>Document</th><th>Year</th><th>Version</th><th>Uploaded</th><th>Status</th></tr></thead><tbody>' +
          docs.map(function (d) {
            return '<tr><td>' + App.escapeHtml(d.name) + '</td><td>' + d.academicYear + '</td><td>' + d.version + '</td><td>' + d.uploadDate + '</td><td>' + App.statusBadge(d.status) + '</td></tr>';
          }).join('') + '</tbody></table>'
        : '<div class="text-muted small py-3">No documents uploaded yet.</div>';

      bootstrap.Modal.getOrCreateInstance(document.getElementById('institutionProfileModal')).show();
    }

    document.getElementById('addInstitutionBtn').addEventListener('click', function () { openInstModal(null); });
    document.getElementById('instSearchInput').addEventListener('input', function (e) { state.search = e.target.value.trim().toLowerCase(); state.page = 1; renderTable(); });
    document.getElementById('instStatusFilter').addEventListener('change', function (e) { state.status = e.target.value; state.page = 1; renderTable(); });
    document.getElementById('instTypeFilter').addEventListener('change', function (e) { state.type = e.target.value; state.page = 1; renderTable(); });

    document.querySelectorAll('th.sortable').forEach(function (th) {
      th.addEventListener('click', function () {
        var key = th.getAttribute('data-sort');
        if (state.sortKey === key) state.sortAsc = !state.sortAsc;
        else { state.sortKey = key; state.sortAsc = true; }
        renderTable();
      });
    });

    document.getElementById('instPagination').addEventListener('click', function (e) {
      if (e.target.matches('a[data-page]')) {
        e.preventDefault();
        state.page = Number(e.target.getAttribute('data-page'));
        renderTable();
      }
    });

    document.getElementById('institutionsTableBody').addEventListener('click', function (e) {
      var scBtn = e.target.closest('.scorecard-inst-btn');
      var viewBtn = e.target.closest('.view-inst-btn');
      var editBtn = e.target.closest('.edit-inst-btn');
      var toggleBtn = e.target.closest('.toggle-inst-btn');
      if (scBtn) {
        e.preventDefault();
        App.openInstitutionScorecardModal(Storage.getData(), scBtn.getAttribute('data-id'), null);
        return;
      }
      if (viewBtn) openProfileModal(viewBtn.getAttribute('data-id'));
      if (editBtn) openInstModal(editBtn.getAttribute('data-id'));
      if (toggleBtn) {
        var id = toggleBtn.getAttribute('data-id');
        Storage.update(function (d) {
          var inst = d.institutions.find(function (x) { return x.id === id; });
          if (inst) inst.status = inst.status === 'Active' ? 'Inactive' : 'Active';
        });
        Storage.logAudit('Super Admin', 'Institutions', 'Toggled status for ' + id);
        App.showToast('Institution status updated.', 'success');
        renderTable();
      }
    });

    document.getElementById('institutionForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var editId = document.getElementById('instEditId').value;
      var cityVal = document.getElementById('instCity').value.trim();
      var stateVal = document.getElementById('instState').value.trim();
      var countryVal = document.getElementById('instCountry').value.trim() || 'United States';
      var payload = {
        name: document.getElementById('instName').value.trim(),
        code: document.getElementById('instCode').value.trim(),
        type: document.getElementById('instType').value,
        website: document.getElementById('instWebsite').value.trim(),
        country: countryVal,
        state: stateVal,
        city: cityVal,
        postalCode: document.getElementById('instPostalCode').value.trim(),
        location: [cityVal, stateVal].filter(Boolean).join(', ') || countryVal,
        contactPerson: document.getElementById('instContact').value.trim(),
        email: document.getElementById('instEmail').value.trim(),
        phone: document.getElementById('instPhone').value.trim(),
        accreditationStatus: document.getElementById('instAccredStatus').value,
        accreditationCategory: document.getElementById('instAccredCategory').value,
        accreditationStartDate: document.getElementById('instAccredStart').value,
        accreditationExpiryDate: document.getElementById('instAccredExpiry').value
      };
      Storage.update(function (d) {
        if (editId) {
          var existing = d.institutions.find(function (x) { return x.id === editId; });
          if (existing) Object.assign(existing, payload);
        } else {
          var nextNum = d.institutions.length + 1;
          var newId = 'INST-' + String(nextNum).padStart(3, '0');
          d.institutions.unshift(Object.assign({
            id: newId,
            address: payload.location,
            establishedYear: 2020,
            coordinator: payload.contactPerson,
            programsOffered: ['BBA', 'MBA'],
            departments: ['Management', 'Finance'],
            studentStrength: 800,
            facultyStrength: 45,
            registrationDate: new Date().toISOString().slice(0, 10),
            status: 'Active',
            membershipStatus: 'Pending Membership',
            currentFrameworkId: 'FW-V2',
            accreditationHistory: []
          }, payload));
        }
      });
      Storage.logAudit('Super Admin', 'Institutions', (editId ? 'Updated ' : 'Added ') + payload.name);
      bootstrap.Modal.getInstance(document.getElementById('institutionFormModal')).hide();
      App.showToast('Institution saved successfully.', 'success');
      renderTable();
    });

    renderTable();
  };

  /* ------------------------------------------------------------------------
     4.3 Accreditation Framework Management
     ------------------------------------------------------------------------ */
  Admin.initFrameworks = function () {
    App.initShell({ portalType: 'admin', activePage: 'frameworks', pageTitle: 'Accreditation Framework Management', breadcrumbs: ['Frameworks'] });
    document.getElementById('pageHeaderActions').innerHTML =
      '<button class="btn btn-primary btn-sm" id="newFrameworkBtn"><i class="bi bi-plus-lg me-1"></i>Create Framework Version</button>';

    function render() {
      var data = Storage.getData();
      var tbody = document.getElementById('frameworksTableBody');
      tbody.innerHTML = data.frameworks.filter(function (f) { return !f.isCollegeCustom; }).map(function (f) {
        var officialCount = (f.criteria || []).filter(function (c) { return !c.isSupplementary; }).length;
        return '<tr>' +
          '<td><div class="fw-bold text-navy">' + App.escapeHtml(f.name) + '</div><div class="small text-muted">Version ' + App.escapeHtml(f.version) + ' • ' + App.escapeHtml(f.id) + '</div></td>' +
          '<td><strong>' + f.effectiveYear + '</strong></td>' +
          '<td>' + App.statusBadge(f.status) + '</td>' +
          '<td class="small">' + App.escapeHtml((f.applicability || ['All']).join(', ')) + '</td>' +
          '<td>' + (f.standards ? f.standards.length : 0) + ' Standards / ' + officialCount + ' Criteria</td>' +
          '<td class="text-end text-nowrap">' +
          '<button class="btn btn-outline-navy btn-sm me-1 preview-fw-btn" data-id="' + f.id + '" title="Preview"><i class="bi bi-eye-fill"></i> Preview</button>' +
          '<button class="btn btn-outline-secondary btn-sm me-1 edit-fw-btn" data-id="' + f.id + '" title="Edit"><i class="bi bi-pencil-fill"></i></button>' +
          '<button class="btn btn-outline-info btn-sm me-1 clone-fw-btn" data-id="' + f.id + '" title="Clone"><i class="bi bi-copy"></i></button>' +
          '<button class="btn btn-outline-dark btn-sm me-1 history-fw-btn" data-id="' + f.id + '" title="Version History"><i class="bi bi-clock-history"></i></button>' +
          (f.status !== 'Active'
            ? '<button class="btn btn-success btn-sm me-1 activate-fw-btn" data-id="' + f.id + '" title="Activate"><i class="bi bi-check-circle-fill"></i> Activate</button>'
            : '<button class="btn btn-outline-warning btn-sm me-1 deactivate-fw-btn" data-id="' + f.id + '" title="Deactivate">Deactivate</button>') +
          (f.status !== 'Archived'
            ? '<button class="btn btn-outline-secondary btn-sm archive-fw-btn" data-id="' + f.id + '" title="Archive"><i class="bi bi-archive-fill"></i></button>'
            : '') +
          '</td></tr>';
      }).join('');

      var customBody = document.getElementById('collegeCustomFrameworksBody');
      if (customBody) {
        var customFws = data.frameworks.filter(function (f) { return !!f.isCollegeCustom; });
        customBody.innerHTML = customFws.length ? customFws.map(function (f) {
          var sc = f.scoreConfig || { maxScore: 100, passThreshold: 75 };
          var ov = f.adminOverride;
          var ovBadge = '<span class="badge bg-light text-dark border">Pending Review</span>';
          if (ov) {
            var cls = ov.locked ? 'bg-danger' : (ov.status === 'Enforce Official Weights' ? 'bg-warning text-dark' : 'bg-success');
            ovBadge = '<span class="badge ' + cls + '">' + App.escapeHtml(ov.status) + '</span>' +
              (ov.remarks ? '<div class="small text-muted mt-1">' + App.escapeHtml(ov.remarks) + '</div>' : '');
          }
          return '<tr>' +
            '<td><div class="fw-bold text-navy">' + App.escapeHtml(f.name) + '</div><div class="small text-muted">v' + App.escapeHtml(f.version) + ' • ' + App.escapeHtml(f.id) + ' (' + f.effectiveYear + ')</div></td>' +
            '<td><span class="fw-semibold">' + App.escapeHtml(f.institutionName || f.institutionId || '-') + '</span></td>' +
            '<td class="small"><div>Max: <strong>' + sc.maxScore + '</strong> | Pass: <strong>' + sc.passThreshold + '%</strong></div><div class="text-muted">' + (f.standards ? f.standards.length : 0) + ' Standards / ' + (f.criteria ? f.criteria.length : 0) + ' Criteria</div></td>' +
            '<td>' + ovBadge + '</td>' +
            '<td class="text-end text-nowrap">' +
            '<button class="btn btn-outline-navy btn-sm me-1 preview-custom-fw-btn" data-id="' + f.id + '" title="Preview"><i class="bi bi-eye-fill"></i></button>' +
            '<button class="btn btn-primary btn-sm override-fw-btn" data-id="' + f.id + '"><i class="bi bi-sliders me-1"></i>Admin Override</button>' +
            '</td></tr>';
        }).join('') : '<tr><td colspan="5" class="text-center text-muted py-4">No institution custom frameworks created yet.</td></tr>';
      }
    }

    function openFwModal(fwId) {
      var data = Storage.getData();
      var f = fwId ? getFramework(data, fwId) : null;
      document.getElementById('fwModalTitle').textContent = f ? 'Edit Framework (' + f.name + ')' : 'Create New Framework Version';
      document.getElementById('fwEditId').value = f ? f.id : '';
      document.getElementById('fwName').value = f ? f.name : '';
      document.getElementById('fwVersion').value = f ? f.version : '';
      document.getElementById('fwYear').value = f ? f.effectiveYear : 2027;
      document.getElementById('fwApplicability').value = f ? (f.applicability || ['All']).join(', ') : 'All';
      document.getElementById('fwDescription').value = f ? f.description : '';
      bootstrap.Modal.getOrCreateInstance(document.getElementById('frameworkFormModal')).show();
    }

    document.getElementById('newFrameworkBtn').addEventListener('click', function () { openFwModal(null); });

    document.getElementById('frameworksTableBody').addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;
      var id = btn.getAttribute('data-id');
      var data = Storage.getData();
      var fw = getFramework(data, id);
      if (!fw) return;

      if (btn.classList.contains('preview-fw-btn')) {
        document.getElementById('fwPreviewBody').innerHTML = FW.buildPreviewHtml(fw);
        bootstrap.Modal.getOrCreateInstance(document.getElementById('frameworkPreviewModal')).show();
      } else if (btn.classList.contains('edit-fw-btn')) {
        openFwModal(id);
      } else if (btn.classList.contains('clone-fw-btn')) {
        document.getElementById('cloneSourceId').value = id;
        document.getElementById('cloneSourceLabel').textContent = fw.name;
        document.getElementById('cloneNewName').value = fw.name + ' Copy';
        document.getElementById('cloneNewVersion').value = fw.version + '.1';
        document.getElementById('cloneNewYear').value = Number(fw.effectiveYear) + 1;
        bootstrap.Modal.getOrCreateInstance(document.getElementById('cloneFrameworkModal')).show();
      } else if (btn.classList.contains('history-fw-btn')) {
        var histHtml = '<ul class="list-group list-group-flush">' +
          (fw.history || []).map(function (h) {
            return '<li class="list-group-item d-flex justify-content-between"><div><strong>' + App.escapeHtml(h.action) + '</strong><div class="small text-muted">By ' + App.escapeHtml(h.user) + '</div></div><span class="badge bg-light text-dark border align-self-center">' + h.date + '</span></li>';
          }).join('') + '</ul>';
        document.getElementById('fwHistoryBody').innerHTML = histHtml;
        bootstrap.Modal.getOrCreateInstance(document.getElementById('frameworkHistoryModal')).show();
      } else if (btn.classList.contains('activate-fw-btn')) {
        App.confirmAction('Activate Framework', 'Publish <strong>' + App.escapeHtml(fw.name) + '</strong> as Active? Eligible institutions will be able to select it for new applications. Historical applications keep their original framework version.', function () {
          Storage.update(function (d) {
            var target = getFramework(d, id);
            target.status = 'Active';
            target.updatedAt = new Date().toISOString().slice(0, 10);
            target.history.unshift({ date: target.updatedAt, action: 'Published & Activated', user: 'Super Admin' });
          });
          Storage.logAudit('Super Admin', 'Frameworks', 'Activated ' + fw.name);
          App.showToast(fw.name + ' is now Active.', 'success');
          render();
        });
      } else if (btn.classList.contains('deactivate-fw-btn')) {
        Storage.update(function (d) {
          var target = getFramework(d, id);
          target.status = 'Draft';
          target.history.unshift({ date: new Date().toISOString().slice(0, 10), action: 'Deactivated to Draft', user: 'Super Admin' });
        });
        App.showToast('Framework moved to Draft.', 'info');
        render();
      } else if (btn.classList.contains('archive-fw-btn')) {
        App.confirmAction('Archive Framework', 'Archive <strong>' + App.escapeHtml(fw.name) + '</strong>? Existing historical applications will continue referencing it safely.', function () {
          Storage.update(function (d) {
            var target = getFramework(d, id);
            target.status = 'Archived';
            target.history.unshift({ date: new Date().toISOString().slice(0, 10), action: 'Archived version', user: 'Super Admin' });
          });
          App.showToast(fw.name + ' archived.', 'success');
          render();
        });
      }
    });

    document.getElementById('frameworkForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var editId = document.getElementById('fwEditId').value;
      var name = document.getElementById('fwName').value.trim();
      var version = document.getElementById('fwVersion').value.trim();
      var year = Number(document.getElementById('fwYear').value);
      var appList = document.getElementById('fwApplicability').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      var desc = document.getElementById('fwDescription').value.trim();
      var today = new Date().toISOString().slice(0, 10);

      Storage.update(function (d) {
        if (editId) {
          var target = getFramework(d, editId);
          target.name = name;
          target.version = version;
          target.effectiveYear = year;
          target.applicability = appList.length ? appList : ['All'];
          target.description = desc;
          target.updatedAt = today;
          target.history.unshift({ date: today, action: 'Edited framework metadata', user: 'Super Admin' });
        } else {
          var base = d.frameworks[0];
          var created = FW.cloneFramework(base, name, version, year, 'Super Admin');
          created.description = desc;
          created.applicability = appList.length ? appList : ['All'];
          created.history = [{ date: today, action: 'Created new framework version', user: 'Super Admin' }];
          d.frameworks.push(created);
        }
      });
      bootstrap.Modal.getInstance(document.getElementById('frameworkFormModal')).hide();
      App.showToast('Framework saved.', 'success');
      render();
    });

    document.getElementById('cloneFrameworkForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var srcId = document.getElementById('cloneSourceId').value;
      var newName = document.getElementById('cloneNewName').value.trim();
      var newVer = document.getElementById('cloneNewVersion').value.trim();
      var newYr = document.getElementById('cloneNewYear').value;
      Storage.update(function (d) {
        var src = getFramework(d, srcId);
        if (src) {
          var cloned = FW.cloneFramework(src, newName, newVer, newYr, 'Super Admin');
          d.frameworks.push(cloned);
        }
      });
      Storage.logAudit('Super Admin', 'Frameworks', 'Cloned framework to ' + newName);
      bootstrap.Modal.getInstance(document.getElementById('cloneFrameworkModal')).hide();
      App.showToast('Framework cloned as Draft.', 'success');
      render();
    });

    function updateOvWeightSum() {
      var sum = 0;
      document.querySelectorAll('.ov-weight-input').forEach(function (inp) {
        sum += Number(inp.value) || 0;
      });
      var badge = document.getElementById('ovWeightSumBadge');
      if (badge) {
        badge.textContent = 'Total: ' + sum + '%';
        badge.className = 'badge ' + (Math.abs(sum - 100) < 0.01 ? 'bg-success' : 'bg-danger');
      }
      return sum;
    }

    var customBodyEl = document.getElementById('collegeCustomFrameworksBody');
    if (customBodyEl) {
      customBodyEl.addEventListener('click', function (e) {
        var btn = e.target.closest('button');
        if (!btn) return;
        var id = btn.getAttribute('data-id');
        var data = Storage.getData();
        var fw = getFramework(data, id);
        if (!fw) return;

        if (btn.classList.contains('preview-custom-fw-btn')) {
          document.getElementById('fwPreviewBody').innerHTML = FW.buildPreviewHtml(fw);
          bootstrap.Modal.getOrCreateInstance(document.getElementById('frameworkPreviewModal')).show();
        } else if (btn.classList.contains('override-fw-btn')) {
          var sc = fw.scoreConfig || { maxScore: 100, passThreshold: 75 };
          var ov = fw.adminOverride || {};
          document.getElementById('ovFwId').value = fw.id;
          document.getElementById('ovFwSummary').innerHTML =
            '<strong>' + App.escapeHtml(fw.name) + '</strong> (v' + App.escapeHtml(fw.version) + ') &bull; Institution: <strong>' +
            App.escapeHtml(fw.institutionName || fw.institutionId || '-') + '</strong>';
          document.getElementById('ovActionSelect').value = ov.status || 'Override Approved';
          document.getElementById('ovMaxScore').value = sc.maxScore || 100;
          document.getElementById('ovPassThreshold').value = sc.passThreshold || 75;
          document.getElementById('ovRemarksInput').value = ov.remarks || '';
          document.getElementById('ovStandardsBody').innerHTML = (fw.standards || []).map(function (s) {
            return '<tr><td><strong>' + App.escapeHtml(s.code) + '</strong></td><td>' + App.escapeHtml(s.name) + '</td>' +
              '<td><input type="number" class="form-control form-control-sm ov-weight-input" data-std="' + s.id + '" value="' + s.weightage + '" min="0" max="100"></td></tr>';
          }).join('');
          document.querySelectorAll('.ov-weight-input').forEach(function (inp) {
            inp.addEventListener('input', updateOvWeightSum);
          });
          updateOvWeightSum();
          bootstrap.Modal.getOrCreateInstance(document.getElementById('adminOverrideModal')).show();
        }
      });
    }

    var ovActionSel = document.getElementById('ovActionSelect');
    if (ovActionSel) {
      ovActionSel.addEventListener('change', function () {
        if (ovActionSel.value === 'Enforce Official Weights') {
          var inputs = document.querySelectorAll('.ov-weight-input');
          var official = [15, 15, 15, 10, 15, 15, 15];
          if (inputs.length === official.length) {
            inputs.forEach(function (inp, idx) { inp.value = official[idx]; });
          } else if (inputs.length > 0) {
            var even = Math.floor(100 / inputs.length);
            var rem = 100 - even * inputs.length;
            inputs.forEach(function (inp, idx) { inp.value = even + (idx === 0 ? rem : 0); });
          }
          updateOvWeightSum();
        }
      });
    }

    var ovForm = document.getElementById('adminOverrideForm');
    if (ovForm) {
      ovForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var sum = updateOvWeightSum();
        if (Math.abs(sum - 100) >= 0.01) {
          App.showToast('Standard weights must total exactly 100% (currently ' + sum + '%).', 'danger');
          return;
        }
        var fwId = document.getElementById('ovFwId').value;
        var action = document.getElementById('ovActionSelect').value;
        var maxScore = Number(document.getElementById('ovMaxScore').value) || 100;
        var passThreshold = Number(document.getElementById('ovPassThreshold').value) || 75;
        var remarks = document.getElementById('ovRemarksInput').value.trim();
        var weightMap = {};
        document.querySelectorAll('.ov-weight-input').forEach(function (inp) {
          weightMap[inp.getAttribute('data-std')] = Number(inp.value) || 0;
        });
        var today = new Date().toISOString().slice(0, 10);

        Storage.update(function (d) {
          var fw = getFramework(d, fwId);
          if (!fw) return;
          fw.scoreConfig = { maxScore: maxScore, passThreshold: passThreshold };
          (fw.standards || []).forEach(function (s) {
            if (weightMap[s.id] !== undefined) s.weightage = weightMap[s.id];
          });
          (fw.criteria || []).forEach(function (cr) { cr.maxScore = maxScore; });
          fw.adminOverride = {
            status: action,
            locked: action === 'Locked by Admin',
            remarks: remarks || (action === 'Locked by Admin' ? 'Custom edits locked by Super Admin.' : 'Score setup reviewed and overridden by Super Admin.'),
            maxScore: maxScore,
            passThreshold: passThreshold,
            overriddenBy: 'Super Admin',
            updatedAt: today
          };
          fw.updatedAt = today;
          fw.history = fw.history || [];
          fw.history.unshift({ date: today, action: 'Admin Override: ' + action, user: 'Super Admin' });
        });
        Storage.logAudit('Super Admin', 'Framework Override', 'Applied ' + action + ' on ' + fwId);
        bootstrap.Modal.getInstance(document.getElementById('adminOverrideModal')).hide();
        App.showToast('Admin framework override applied.', 'success');
        render();
      });
    }

    render();
  };

  /* ------------------------------------------------------------------------
     4.4 Criteria and Sub-Criteria Management
     ------------------------------------------------------------------------ */
  Admin.initCriteria = function () {
    App.initShell({ portalType: 'admin', activePage: 'criteria', pageTitle: 'Criteria & Sub-Criteria Management', breadcrumbs: ['Criteria'] });
    document.getElementById('pageHeaderActions').innerHTML =
      '<button class="btn btn-outline-navy btn-sm" id="addStandardBtn"><i class="bi bi-folder-plus me-1"></i>Add Standard</button>' +
      '<button class="btn btn-primary btn-sm" id="addCriterionBtn"><i class="bi bi-plus-lg me-1"></i>Add Criterion</button>';

    var data = Storage.getData();
    var fwSelect = document.getElementById('criteriaFrameworkSelect');
    fwSelect.innerHTML = data.frameworks.map(function (f) {
      return '<option value="' + f.id + '" ' + (f.status === 'Active' ? 'selected' : '') + '>' + App.escapeHtml(f.name) + ' (' + f.status + ' - ' + f.effectiveYear + ')</option>';
    }).join('');

    var selectedStandardId = 'ALL';

    function render() {
      var d = Storage.getData();
      var fw = getFramework(d, fwSelect.value);
      if (!fw) return;

      var weightCheck = Scoring.validateStandardWeights(fw.standards);
      var weightAlert = document.getElementById('weightSummaryBadge');
      weightAlert.className = 'badge ' + (weightCheck.valid ? 'bg-success' : 'bg-danger');
      weightAlert.textContent = 'Total Standard Weightage: ' + weightCheck.sum + '% ' + (weightCheck.valid ? '(Valid 100%)' : '(Must equal 100%)');

      // Standards list
      var stds = fw.standards.slice().sort(function (a, b) { return a.order - b.order; });
      var stdHtml = '<button class="list-group-item list-group-item-action d-flex justify-content-between align-items-center ' + (selectedStandardId === 'ALL' ? 'active' : '') + '" data-std="ALL">' +
        '<span>All Standards</span><span class="badge bg-light text-dark">' + fw.criteria.filter(function (c) { return !c.isSupplementary; }).length + '</span></button>';
      stds.forEach(function (s) {
        var count = fw.criteria.filter(function (c) { return !c.isSupplementary && c.standardId === s.id; }).length;
        stdHtml += '<div class="list-group-item list-group-item-action ' + (selectedStandardId === s.id ? 'active' : '') + '" data-std="' + s.id + '" style="cursor:pointer;">' +
          '<div class="d-flex justify-content-between align-items-center">' +
          '<strong class="small">' + App.escapeHtml(s.code + ' ' + s.name) + '</strong>' +
          '<span class="badge ' + (selectedStandardId === s.id ? 'bg-light text-dark' : 'bg-navy-soft') + '">' + s.weightage + '%</span></div>' +
          '<div class="d-flex justify-content-between align-items-center mt-1">' +
          '<small class="' + (selectedStandardId === s.id ? 'text-white-50' : 'text-muted') + '">' + count + ' criteria</small>' +
          '<button class="btn btn-link btn-sm p-0 edit-std-btn ' + (selectedStandardId === s.id ? 'text-white' : 'text-navy') + '" data-std-id="' + s.id + '" title="Edit Standard Weight"><i class="bi bi-sliders"></i></button></div></div>';
      });
      document.getElementById('standardsListGroup').innerHTML = stds.length ? stdHtml : '<div class="p-3 text-muted small">No standards</div>';

      // Criteria table
      var official = fw.criteria.filter(function (c) {
        return !c.isSupplementary && (selectedStandardId === 'ALL' || c.standardId === selectedStandardId);
      }).sort(function (a, b) { return a.order - b.order; });

      var tbody = document.getElementById('criteriaTableBody');
      tbody.innerHTML = official.length ? official.map(function (c, idx) {
        var std = fw.standards.find(function (s) { return s.id === c.standardId; });
        return '<tr>' +
          '<td class="fw-bold text-navy">' + App.escapeHtml(c.code) + '</td>' +
          '<td><div class="fw-semibold">' + App.escapeHtml(c.name) + '</div>' +
          '<div class="small text-muted">' + App.escapeHtml(c.description) + '</div>' +
          '<div class="small text-teal mt-1">Sub-criteria: ' + App.escapeHtml((c.subCriteria || []).join(' | ') || '-') + '</div></td>' +
          '<td class="small">' + (std ? App.escapeHtml(std.code) : c.standardId) + '</td>' +
          '<td class="small">' + App.escapeHtml((c.requiredEvidence || []).join(', ')) + '</td>' +
          '<td>' + c.maxScore + ' / ' + c.weightage + '%</td>' +
          '<td>' + (c.mandatory ? '<span class="badge bg-danger-subtle text-danger">Mandatory</span>' : '<span class="badge bg-info-subtle text-info">Optional</span>') + '</td>' +
          '<td class="text-end text-nowrap">' +
          '<button class="btn btn-outline-secondary btn-sm py-0 px-1 me-1 move-up-btn" data-id="' + c.id + '" ' + (idx === 0 ? 'disabled' : '') + ' title="Move Up"><i class="bi bi-arrow-up"></i></button>' +
          '<button class="btn btn-outline-secondary btn-sm py-0 px-1 me-1 move-dn-btn" data-id="' + c.id + '" ' + (idx === official.length - 1 ? 'disabled' : '') + ' title="Move Down"><i class="bi bi-arrow-down"></i></button>' +
          '<button class="btn btn-outline-navy btn-sm py-0 px-2 me-1 edit-cr-btn" data-id="' + c.id + '"><i class="bi bi-pencil-fill"></i></button>' +
          '<button class="btn btn-outline-danger btn-sm py-0 px-2 del-cr-btn" data-id="' + c.id + '"><i class="bi bi-trash-fill"></i></button>' +
          '</td></tr>';
      }).join('') : '<tr><td colspan="7" class="text-center py-4 text-muted">No criteria found for this standard.</td></tr>';

      // Supplementary criteria read-only audit section
      var supp = fw.criteria.filter(function (c) { return c.isSupplementary; });
      document.getElementById('supplementaryAuditBody').innerHTML = supp.length ? supp.map(function (c) {
        return '<tr><td><span class="supplementary-badge">Institution-Defined</span></td><td class="fw-semibold">' + App.escapeHtml(c.code) + '</td><td>' + App.escapeHtml(c.name) + '</td><td>' + App.escapeHtml(getInstitutionName(d, c.institutionId)) + '</td><td class="small text-muted">Excluded from official framework scoring</td></tr>';
      }).join('') : '<tr><td colspan="5" class="text-muted small text-center py-2">No institution supplementary criteria defined under this framework.</td></tr>';
    }

    function openCriterionModal(crId) {
      var d = Storage.getData();
      var fw = getFramework(d, fwSelect.value);
      var stdSelect = document.getElementById('crStandardId');
      stdSelect.innerHTML = fw.standards.map(function (s) {
        return '<option value="' + s.id + '">' + App.escapeHtml(s.code + ' - ' + s.name) + '</option>';
      }).join('');

      var cr = crId ? fw.criteria.find(function (c) { return c.id === crId; }) : null;
      document.getElementById('crModalTitle').textContent = cr ? 'Edit Criterion ' + cr.code : 'Add Official Criterion';
      document.getElementById('crEditId').value = cr ? cr.id : '';
      document.getElementById('crStandardId').value = cr ? cr.standardId : (selectedStandardId !== 'ALL' ? selectedStandardId : fw.standards[0].id);
      document.getElementById('crCode').value = cr ? cr.code : '';
      document.getElementById('crName').value = cr ? cr.name : '';
      document.getElementById('crDescription').value = cr ? cr.description : '';
      document.getElementById('crGuidelines').value = cr ? cr.guidelines : '';
      document.getElementById('crEvidence').value = cr ? (cr.requiredEvidence || []).join(', ') : '';
      document.getElementById('crSubCriteria').value = cr ? (cr.subCriteria || []).join('\n') : '';
      document.getElementById('crMaxScore').value = cr ? cr.maxScore : 100;
      document.getElementById('crWeightage').value = cr ? cr.weightage : 30;
      document.getElementById('crMandatory').value = cr ? (cr.mandatory ? 'true' : 'false') : 'true';
      document.getElementById('crApplicableTypes').value = cr ? (cr.applicableTypes || ['All']).join(', ') : 'All';
      document.getElementById('crScoringRules').value = cr ? (cr.scoringRules || '') : '';
      bootstrap.Modal.getOrCreateInstance(document.getElementById('criterionFormModal')).show();
    }

    fwSelect.addEventListener('change', function () { selectedStandardId = 'ALL'; render(); });

    document.getElementById('standardsListGroup').addEventListener('click', function (e) {
      var editStd = e.target.closest('.edit-std-btn');
      if (editStd) {
        e.stopPropagation();
        var stdId = editStd.getAttribute('data-std-id');
        var d = Storage.getData();
        var fw = getFramework(d, fwSelect.value);
        var std = fw.standards.find(function (s) { return s.id === stdId; });
        if (std) {
          document.getElementById('stdEditId').value = std.id;
          document.getElementById('stdCode').value = std.code;
          document.getElementById('stdName').value = std.name;
          document.getElementById('stdWeight').value = std.weightage;
          document.getElementById('stdDesc').value = std.description || '';
          bootstrap.Modal.getOrCreateInstance(document.getElementById('standardFormModal')).show();
        }
        return;
      }
      var item = e.target.closest('[data-std]');
      if (item) {
        selectedStandardId = item.getAttribute('data-std');
        render();
      }
    });

    document.getElementById('addStandardBtn').addEventListener('click', function () {
      document.getElementById('stdEditId').value = '';
      document.getElementById('stdCode').value = 'STD-8';
      document.getElementById('stdName').value = '';
      document.getElementById('stdWeight').value = 0;
      document.getElementById('stdDesc').value = '';
      bootstrap.Modal.getOrCreateInstance(document.getElementById('standardFormModal')).show();
    });

    document.getElementById('standardForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var stdId = document.getElementById('stdEditId').value;
      var code = document.getElementById('stdCode').value.trim();
      var name = document.getElementById('stdName').value.trim();
      var weight = Number(document.getElementById('stdWeight').value);
      var desc = document.getElementById('stdDesc').value.trim();
      Storage.update(function (d) {
        var fw = getFramework(d, fwSelect.value);
        if (stdId) {
          var s = fw.standards.find(function (x) { return x.id === stdId; });
          if (s) { s.code = code; s.name = name; s.weightage = weight; s.description = desc; }
        } else {
          fw.standards.push({ id: 'STD-' + (fw.standards.length + 1), code: code, order: fw.standards.length + 1, name: name, weightage: weight, description: desc });
        }
      });
      bootstrap.Modal.getInstance(document.getElementById('standardFormModal')).hide();
      App.showToast('Standard updated.', 'success');
      render();
    });

    document.getElementById('addCriterionBtn').addEventListener('click', function () { openCriterionModal(null); });

    document.getElementById('criteriaTableBody').addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;
      var id = btn.getAttribute('data-id');
      if (btn.classList.contains('edit-cr-btn')) {
        openCriterionModal(id);
      } else if (btn.classList.contains('del-cr-btn')) {
        App.confirmAction('Delete Criterion', 'Remove this criterion from the framework?', function () {
          Storage.update(function (d) {
            var fw = getFramework(d, fwSelect.value);
            fw.criteria = fw.criteria.filter(function (c) { return c.id !== id; });
          });
          App.showToast('Criterion deleted.', 'success');
          render();
        }, 'btn-danger');
      } else if (btn.classList.contains('move-up-btn') || btn.classList.contains('move-dn-btn')) {
        var dir = btn.classList.contains('move-up-btn') ? -1 : 1;
        Storage.update(function (d) {
          var fw = getFramework(d, fwSelect.value);
          var list = fw.criteria.filter(function (c) { return !c.isSupplementary && (selectedStandardId === 'ALL' || c.standardId === selectedStandardId); }).sort(function (a, b) { return a.order - b.order; });
          var pos = list.findIndex(function (c) { return c.id === id; });
          if (pos !== -1 && list[pos + dir]) {
            var tmp = list[pos].order;
            list[pos].order = list[pos + dir].order;
            list[pos + dir].order = tmp;
          }
        });
        render();
      }
    });

    document.getElementById('criterionForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var editId = document.getElementById('crEditId').value;
      var payload = {
        standardId: document.getElementById('crStandardId').value,
        code: document.getElementById('crCode').value.trim(),
        name: document.getElementById('crName').value.trim(),
        description: document.getElementById('crDescription').value.trim(),
        guidelines: document.getElementById('crGuidelines').value.trim(),
        requiredEvidence: document.getElementById('crEvidence').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean),
        subCriteria: document.getElementById('crSubCriteria').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean),
        maxScore: Number(document.getElementById('crMaxScore').value) || 100,
        weightage: Number(document.getElementById('crWeightage').value) || 0,
        mandatory: document.getElementById('crMandatory').value === 'true',
        applicableTypes: document.getElementById('crApplicableTypes').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean),
        scoringRules: document.getElementById('crScoringRules').value.trim()
      };
      Storage.update(function (d) {
        var fw = getFramework(d, fwSelect.value);
        if (editId) {
          var cr = fw.criteria.find(function (c) { return c.id === editId; });
          if (cr) Object.assign(cr, payload);
        } else {
          fw.criteria.push(Object.assign({
            id: fw.id + '-CR-' + Date.now().toString().slice(-4),
            frameworkId: fw.id,
            effectiveFrameworkVersion: fw.id,
            order: fw.criteria.length + 1,
            isSupplementary: false
          }, payload));
        }
      });
      bootstrap.Modal.getInstance(document.getElementById('criterionFormModal')).hide();
      App.showToast('Criterion saved.', 'success');
      render();
    });

    render();
  };

  /* ------------------------------------------------------------------------
     4.5 Accreditation Application Management
     ------------------------------------------------------------------------ */
  Admin.initApplications = function () {
    App.initShell({ portalType: 'admin', activePage: 'applications', pageTitle: 'Accreditation Application Management', breadcrumbs: ['Applications'] });
    document.getElementById('pageHeaderActions').innerHTML =
      '<button class="btn btn-outline-navy btn-sm" id="configWorkflowBtn"><i class="bi bi-sliders me-1"></i>Workflow Deadlines</button>';

    var statusFilter = document.getElementById('appStatusFilter');
    statusFilter.innerHTML = '<option value="">All Workflow Stages</option>' +
      global.AccredPortal.WORKFLOW_STAGES.map(function (s) { return '<option value="' + s + '">' + s + '</option>'; }).join('');

    function render() {
      var data = Storage.getData();
      var q = document.getElementById('appSearchInput').value.trim().toLowerCase();
      var sf = statusFilter.value;
      var apps = data.applications.filter(function (a) {
        var instName = getInstitutionName(data, a.institutionId).toLowerCase();
        return (!q || a.id.toLowerCase().indexOf(q) !== -1 || instName.indexOf(q) !== -1) && (!sf || a.status === sf);
      });

      document.getElementById('applicationsTableBody').innerHTML = apps.length ? apps.map(function (a) {
        var revNames = (a.assignedReviewerIds || []).map(function (rid) {
          var r = data.reviewers.find(function (x) { return x.id === rid; });
          return r ? r.name : rid;
        });
        var pan = data.panels.find(function (p) { return p.id === a.assignedPanelId; });
        return '<tr>' +
          '<td class="fw-bold text-navy">' + App.escapeHtml(a.id) + '<div class="small text-muted fw-normal">' + a.applicationType + '</div></td>' +
          '<td><strong>' + App.escapeHtml(getInstitutionName(data, a.institutionId)) + '</strong><div class="small text-muted">' + App.escapeHtml((a.programs || []).join(', ')) + '</div></td>' +
          '<td><span class="badge bg-navy-soft">' + App.escapeHtml(a.frameworkName) + '</span><div class="small text-muted mt-1">' + a.academicYear + '</div></td>' +
          '<td class="small">' + (revNames.length ? App.escapeHtml(revNames.join(', ')) : '<span class="text-muted">Unassigned</span>') +
          (pan ? '<div class="text-teal mt-1"><i class="bi bi-people-fill me-1"></i>' + App.escapeHtml(pan.name.split('–')[0]) + '</div>' : '') + '</td>' +
          '<td>' + App.statusBadge(a.status) + '</td>' +
          '<td class="text-end text-nowrap">' +
          '<button class="btn btn-outline-navy btn-sm me-1 view-app-btn" data-id="' + a.id + '" title="Track & History"><i class="bi bi-diagram-2"></i></button>' +
          '<button class="btn btn-outline-primary btn-sm me-1 manage-app-btn" data-id="' + a.id + '" title="Assign & Update Stage"><i class="bi bi-sliders"></i> Manage</button>' +
          '</td></tr>';
      }).join('') : '<tr><td colspan="6" class="text-center py-4 text-muted">No applications found.</td></tr>';
    }

    document.getElementById('appSearchInput').addEventListener('input', render);
    statusFilter.addEventListener('change', render);

    document.getElementById('applicationsTableBody').addEventListener('click', function (e) {
      var viewBtn = e.target.closest('.view-app-btn');
      var mgrBtn = e.target.closest('.manage-app-btn');
      var data = Storage.getData();

      if (viewBtn) {
        var a = data.applications.find(function (x) { return x.id === viewBtn.getAttribute('data-id'); });
        if (!a) return;
        document.getElementById('appDetailTitle').textContent = a.id + ' — ' + getInstitutionName(data, a.institutionId);
        document.getElementById('appDetailStepper').innerHTML = App.renderWorkflowStepper(a.status);
        document.getElementById('appDetailMeta').innerHTML =
          '<div class="col-md-4"><strong>Framework:</strong> ' + App.escapeHtml(a.frameworkName) + '</div>' +
          '<div class="col-md-4"><strong>Submitted:</strong> ' + a.submittedDate + '</div>' +
          '<div class="col-md-4"><strong>Target Decision:</strong> ' + a.targetDecisionDate + '</div>' +
          '<div class="col-12 mt-2"><strong>Admin Comments:</strong> ' + App.escapeHtml(a.adminComments || '-') + '</div>' +
          (a.clarificationRequest ? '<div class="col-12 mt-1 text-warning-emphasis"><strong>Clarification Request:</strong> ' + App.escapeHtml(a.clarificationRequest) + '</div>' : '') +
          (a.institutionClarificationReply ? '<div class="col-12 mt-1 text-success"><strong>Institution Reply:</strong> ' + App.escapeHtml(a.institutionClarificationReply) + '</div>' : '');
        document.getElementById('appDetailHistory').innerHTML = (a.history || []).map(function (h) {
          return '<li class="list-group-item d-flex justify-content-between small"><div><strong>' + App.escapeHtml(h.status) + '</strong> — ' + App.escapeHtml(h.note) + '<div class="text-muted">By ' + App.escapeHtml(h.actor) + '</div></div><span>' + h.date + '</span></li>';
        }).join('');
        bootstrap.Modal.getOrCreateInstance(document.getElementById('appDetailModal')).show();
      }

      if (mgrBtn) {
        var app = data.applications.find(function (x) { return x.id === mgrBtn.getAttribute('data-id'); });
        if (!app) return;
        document.getElementById('mgrAppId').value = app.id;
        document.getElementById('mgrAppLabel').textContent = app.id + ' (' + getInstitutionName(data, app.institutionId) + ')';
        document.getElementById('mgrStatus').innerHTML = global.AccredPortal.WORKFLOW_STAGES.map(function (s) {
          return '<option value="' + s + '" ' + (app.status === s ? 'selected' : '') + '>' + s + '</option>';
        }).join('');
        document.getElementById('mgrFramework').innerHTML = data.frameworks.map(function (f) {
          return '<option value="' + f.id + '" ' + (app.frameworkId === f.id ? 'selected' : '') + '>' + App.escapeHtml(f.name) + ' (' + f.status + ')</option>';
        }).join('');
        document.getElementById('mgrPanel').innerHTML = '<option value="">-- None --</option>' + data.panels.map(function (p) {
          return '<option value="' + p.id + '" ' + (app.assignedPanelId === p.id ? 'selected' : '') + '>' + App.escapeHtml(p.name) + '</option>';
        }).join('');
        document.getElementById('mgrReviewers').innerHTML = data.reviewers.map(function (r) {
          var chk = (app.assignedReviewerIds || []).indexOf(r.id) !== -1 ? 'checked' : '';
          return '<div class="form-check form-check-inline"><input class="form-check-input mgr-rev-chk" type="checkbox" value="' + r.id + '" id="mrev_' + r.id + '" ' + chk + '>' +
            '<label class="form-check-label small" for="mrev_' + r.id + '">' + App.escapeHtml(r.name) + '</label></div>';
        }).join('');
        document.getElementById('mgrAdminComment').value = app.adminComments || '';
        document.getElementById('mgrClarification').value = app.clarificationRequest || '';
        bootstrap.Modal.getOrCreateInstance(document.getElementById('appManageModal')).show();
      }
    });

    document.getElementById('appManageForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var appId = document.getElementById('mgrAppId').value;
      var newStatus = document.getElementById('mgrStatus').value;
      var newFwId = document.getElementById('mgrFramework').value;
      var newPanelId = document.getElementById('mgrPanel').value;
      var revIds = Array.from(document.querySelectorAll('.mgr-rev-chk:checked')).map(function (el) { return el.value; });
      var comment = document.getElementById('mgrAdminComment').value.trim();
      var clarif = document.getElementById('mgrClarification').value.trim();

      Storage.update(function (d) {
        var a = d.applications.find(function (x) { return x.id === appId; });
        var fw = getFramework(d, newFwId);
        if (!a) return;
        var oldStatus = a.status;
        a.status = newStatus;
        a.frameworkId = newFwId;
        if (fw) a.frameworkName = fw.name;
        a.assignedPanelId = newPanelId;
        a.assignedReviewerIds = revIds;
        a.adminComments = comment;
        a.clarificationRequest = clarif;
        a.history.push({
          date: new Date().toISOString().slice(0, 10),
          status: newStatus,
          actor: 'Super Admin',
          note: oldStatus !== newStatus ? ('Moved from ' + oldStatus + ' to ' + newStatus + '. ' + comment) : ('Updated assignments/comments. ' + comment)
        });
        var inst = d.institutions.find(function (i) { return i.id === a.institutionId; });
        if (inst) {
          inst.currentFrameworkId = newFwId;
          if (newStatus === 'Approved') inst.accreditationStatus = 'Accredited';
          else if (newStatus === 'Rejected') inst.accreditationStatus = 'Pending';
          else inst.accreditationStatus = 'Under Review';
        }
      });
      Storage.logAudit('Super Admin', 'Applications', 'Updated application ' + appId + ' (' + newStatus + ')');
      bootstrap.Modal.getInstance(document.getElementById('appManageModal')).hide();
      App.showToast('Application updated successfully.', 'success');
      render();
    });

    document.getElementById('configWorkflowBtn').addEventListener('click', function () {
      var d = Storage.getData();
      var dl = d.settings.workflowDeadlines || {};
      document.getElementById('workflowDeadlinesBody').innerHTML = Object.keys(dl).map(function (stage) {
        return '<div class="row align-items-center mb-2"><label class="col-7 small fw-semibold">' + App.escapeHtml(stage) + '</label>' +
          '<div class="col-5"><div class="input-group input-group-sm"><input type="number" class="form-control wf-dl-input" data-stage="' + stage + '" value="' + dl[stage] + '" min="1"><span class="input-group-text">days</span></div></div></div>';
      }).join('');
      bootstrap.Modal.getOrCreateInstance(document.getElementById('workflowDeadlinesModal')).show();
    });

    document.getElementById('workflowDeadlinesForm').addEventListener('submit', function (e) {
      e.preventDefault();
      Storage.update(function (d) {
        document.querySelectorAll('.wf-dl-input').forEach(function (inp) {
          d.settings.workflowDeadlines[inp.getAttribute('data-stage')] = Number(inp.value) || 14;
        });
      });
      bootstrap.Modal.getInstance(document.getElementById('workflowDeadlinesModal')).hide();
      App.showToast('Workflow deadlines saved.', 'success');
    });

    render();
  };

  /* ------------------------------------------------------------------------
     4.6 Reviewer Management & Interactive Reviewer Evaluation Workspace
     ------------------------------------------------------------------------ */
  Admin.initReviewers = function () {
    App.initShell({ portalType: 'admin', activePage: 'reviewers', pageTitle: 'Reviewer Management & Evaluation Workspace', breadcrumbs: ['Reviewers'] });
    document.getElementById('pageHeaderActions').innerHTML =
      '<button class="btn btn-primary btn-sm" id="addReviewerBtn"><i class="bi bi-person-plus-fill me-1"></i>Add Reviewer</button>';

    function renderDirectory() {
      var data = Storage.getData();
      document.getElementById('reviewersTableBody').innerHTML = data.reviewers.map(function (r) {
        var instNames = (r.assignedInstitutions || []).map(function (id) { return getInstitutionName(data, id); });
        return '<tr>' +
          '<td><div class="fw-bold text-navy">' + App.escapeHtml(r.name) + '</div><div class="small text-muted">' + App.escapeHtml(r.email) + '</div></td>' +
          '<td><span class="badge bg-teal-soft">' + App.escapeHtml(r.expertise) + '</span><div class="small text-muted mt-1">' + App.escapeHtml(r.affiliation || '') + '</div></td>' +
          '<td class="small">' + (instNames.length ? App.escapeHtml(instNames.join(', ')) : 'None') + '</td>' +
          '<td><span class="fw-semibold">' + (r.assignedInstitutions || []).length + ' Active</span> / ' + (r.completedReviews || 0) + ' Done</td>' +
          '<td>' + App.escapeHtml(r.deadline || '-') + '</td>' +
          '<td>' + App.statusBadge(r.status) + '</td>' +
          '<td class="text-end text-nowrap">' +
          '<button class="btn btn-outline-navy btn-sm me-1 open-ws-btn" data-id="' + r.id + '"><i class="bi bi-clipboard-check me-1"></i>Evaluate</button>' +
          '<button class="btn btn-outline-secondary btn-sm edit-rev-btn" data-id="' + r.id + '"><i class="bi bi-pencil-fill"></i></button>' +
          '</td></tr>';
      }).join('');

      // Populate Workspace dropdowns
      var wsRevSel = document.getElementById('wsReviewerSelect');
      wsRevSel.innerHTML = data.reviewers.map(function (r) {
        return '<option value="' + r.id + '">' + App.escapeHtml(r.name) + ' (' + App.escapeHtml(r.expertise) + ')</option>';
      }).join('');

      var wsAppSel = document.getElementById('wsAppSelect');
      wsAppSel.innerHTML = data.applications.map(function (a) {
        return '<option value="' + a.id + '">' + a.id + ' — ' + App.escapeHtml(getInstitutionName(data, a.institutionId)) + ' (' + a.frameworkName + ')</option>';
      }).join('');
    }

    function renderWorkspace() {
      var data = Storage.getData();
      var revId = document.getElementById('wsReviewerSelect').value;
      var appId = document.getElementById('wsAppSelect').value;
      var app = data.applications.find(function (a) { return a.id === appId; });
      if (!app) return;
      var fw = getFramework(data, app.frameworkId);
      if (!fw) return;

      var official = fw.criteria.filter(function (c) { return !c.isSupplementary; });
      var docs = data.documents.filter(function (d) { return d.institutionId === app.institutionId && d.academicYear === app.academicYear; });

      document.getElementById('wsCriteriaBody').innerHTML = official.map(function (c) {
        var key = app.institutionId + '::' + app.academicYear + '::' + c.id;
        var resp = data.responses[key] || {};
        var linked = docs.filter(function (d) { return d.criterionId === c.id; });
        var docBadges = linked.length
          ? linked.map(function (d) { return '<span class="badge bg-light text-dark border me-1">' + App.escapeHtml(d.name) + '</span>'; }).join('')
          : '<span class="text-muted small">No files</span>';
        return '<tr>' +
          '<td class="fw-bold text-navy">' + App.escapeHtml(c.code) + '<div class="small text-muted fw-normal">' + App.escapeHtml(c.name) + '</div></td>' +
          '<td class="small">' + (resp.responseText ? App.escapeHtml(resp.responseText) : '<em class="text-muted">No institutional response submitted yet.</em>') +
          '<div class="mt-1">' + docBadges + '</div></td>' +
          '<td class="text-center"><span class="badge bg-secondary-subtle text-dark">' + (resp.selfScore !== undefined && resp.selfScore !== null ? resp.selfScore : '-') + '</span><br>' +
          '<small class="text-teal">AI: ' + (resp.aiEvaluation ? resp.aiEvaluation.overallScore : '-') + '</small></td>' +
          '<td><input type="number" class="form-control form-control-sm rev-score-inp" data-cr="' + c.id + '" min="0" max="' + c.maxScore + '" value="' + (resp.reviewerScore !== undefined && resp.reviewerScore !== null ? resp.reviewerScore : '') + '" placeholder="0-' + c.maxScore + '"></td>' +
          '<td><input type="text" class="form-control form-control-sm rev-comm-inp" data-cr="' + c.id + '" value="' + App.escapeHtml(resp.reviewerComment || '') + '" placeholder="Reviewer observations..."></td>' +
          '<td><input type="text" class="form-control form-control-sm rev-req-inp" data-cr="' + c.id + '" value="' + App.escapeHtml(resp.evidenceRequest || '') + '" placeholder="Optional request"></td>' +
          '</tr>';
      }).join('');

      document.getElementById('wsSaveBtn').setAttribute('data-rev', revId);
      document.getElementById('wsSaveBtn').setAttribute('data-app', appId);
    }

    document.getElementById('addReviewerBtn').addEventListener('click', function () {
      document.getElementById('revEditId').value = '';
      document.getElementById('revModalTitle').textContent = 'Add Reviewer Profile';
      document.getElementById('reviewerForm').reset();
      var data = Storage.getData();
      document.getElementById('revInstCheckboxes').innerHTML = data.institutions.map(function (i) {
        return '<div class="form-check"><input class="form-check-input rev-inst-chk" type="checkbox" value="' + i.id + '" id="ri_' + i.id + '"><label class="form-check-label small" for="ri_' + i.id + '">' + App.escapeHtml(i.name) + '</label></div>';
      }).join('');
      bootstrap.Modal.getOrCreateInstance(document.getElementById('reviewerFormModal')).show();
    });

    document.getElementById('reviewersTableBody').addEventListener('click', function (e) {
      var editBtn = e.target.closest('.edit-rev-btn');
      var wsBtn = e.target.closest('.open-ws-btn');
      var data = Storage.getData();
      if (editBtn) {
        var r = data.reviewers.find(function (x) { return x.id === editBtn.getAttribute('data-id'); });
        if (!r) return;
        document.getElementById('revEditId').value = r.id;
        document.getElementById('revModalTitle').textContent = 'Edit Reviewer — ' + r.name;
        document.getElementById('revName').value = r.name;
        document.getElementById('revEmail').value = r.email;
        document.getElementById('revExpertise').value = r.expertise;
        document.getElementById('revAffiliation').value = r.affiliation || '';
        document.getElementById('revDeadline').value = r.deadline || '2026-12-30';
        document.getElementById('revInstCheckboxes').innerHTML = data.institutions.map(function (i) {
          var chk = (r.assignedInstitutions || []).indexOf(i.id) !== -1 ? 'checked' : '';
          return '<div class="form-check"><input class="form-check-input rev-inst-chk" type="checkbox" value="' + i.id + '" id="ri_' + i.id + '" ' + chk + '><label class="form-check-label small" for="ri_' + i.id + '">' + App.escapeHtml(i.name) + '</label></div>';
        }).join('');
        bootstrap.Modal.getOrCreateInstance(document.getElementById('reviewerFormModal')).show();
      }
      if (wsBtn) {
        document.getElementById('wsReviewerSelect').value = wsBtn.getAttribute('data-id');
        document.getElementById('reviewerWorkspaceTabBtn').click();
        renderWorkspace();
      }
    });

    document.getElementById('reviewerForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var editId = document.getElementById('revEditId').value;
      var assigned = Array.from(document.querySelectorAll('.rev-inst-chk:checked')).map(function (el) { return el.value; });
      var payload = {
        name: document.getElementById('revName').value.trim(),
        email: document.getElementById('revEmail').value.trim(),
        expertise: document.getElementById('revExpertise').value.trim(),
        affiliation: document.getElementById('revAffiliation').value.trim(),
        deadline: document.getElementById('revDeadline').value,
        assignedInstitutions: assigned
      };
      Storage.update(function (d) {
        if (editId) {
          var r = d.reviewers.find(function (x) { return x.id === editId; });
          if (r) Object.assign(r, payload);
        } else {
          d.reviewers.push(Object.assign({ id: 'REV-' + String(d.reviewers.length + 1).padStart(3, '0'), completedReviews: 0, avgTurnaroundDays: 5, status: 'Active' }, payload));
        }
      });
      bootstrap.Modal.getInstance(document.getElementById('reviewerFormModal')).hide();
      App.showToast('Reviewer profile saved.', 'success');
      renderDirectory();
    });

    document.getElementById('wsReviewerSelect').addEventListener('change', renderWorkspace);
    document.getElementById('wsAppSelect').addEventListener('change', renderWorkspace);

    document.getElementById('wsSaveBtn').addEventListener('click', function () {
      var revId = document.getElementById('wsReviewerSelect').value;
      var appId = document.getElementById('wsAppSelect').value;
      Storage.update(function (d) {
        var app = d.applications.find(function (a) { return a.id === appId; });
        if (!app) return;
        document.querySelectorAll('.rev-score-inp').forEach(function (inp) {
          var crId = inp.getAttribute('data-cr');
          var key = app.institutionId + '::' + app.academicYear + '::' + crId;
          if (!d.responses[key]) {
            d.responses[key] = { institutionId: app.institutionId, academicYear: app.academicYear, frameworkId: app.frameworkId, criterionId: crId, status: 'In Progress' };
          }
          var val = inp.value.trim();
          d.responses[key].reviewerScore = val === '' ? null : Number(val);
          d.responses[key].reviewerId = revId;
          d.responses[key].reviewerUpdatedAt = new Date().toISOString().slice(0, 10);
        });
        document.querySelectorAll('.rev-comm-inp').forEach(function (inp) {
          var crId = inp.getAttribute('data-cr');
          var key = app.institutionId + '::' + app.academicYear + '::' + crId;
          if (d.responses[key]) d.responses[key].reviewerComment = inp.value.trim();
        });
        document.querySelectorAll('.rev-req-inp').forEach(function (inp) {
          var crId = inp.getAttribute('data-cr');
          var key = app.institutionId + '::' + app.academicYear + '::' + crId;
          if (d.responses[key]) d.responses[key].evidenceRequest = inp.value.trim();
        });
      });
      Storage.logAudit('Super Admin (Reviewer Sim)', 'Reviewer Workspace', 'Submitted reviewer scores for ' + appId);
      App.showToast('Reviewer evaluation saved to LocalStorage.', 'success');
    });

    renderDirectory();
    renderWorkspace();
  };

  /* ------------------------------------------------------------------------
     4.7 Review Panels & Consolidated Panel Evaluation Workspace
     ------------------------------------------------------------------------ */
  Admin.initPanels = function () {
    App.initShell({ portalType: 'admin', activePage: 'panels', pageTitle: 'Review Panels & Final Evaluation', breadcrumbs: ['Panels'] });
    document.getElementById('pageHeaderActions').innerHTML =
      '<button class="btn btn-primary btn-sm" id="addPanelBtn"><i class="bi bi-people-fill me-1"></i>Create Review Panel</button>';

    function renderPanels() {
      var data = Storage.getData();
      document.getElementById('panelsTableBody').innerHTML = data.panels.map(function (p) {
        var lead = data.reviewers.find(function (r) { return r.id === p.leadReviewerId; });
        var members = (p.memberIds || []).map(function (id) {
          var r = data.reviewers.find(function (x) { return x.id === id; });
          return r ? r.name : id;
        });
        return '<tr>' +
          '<td class="fw-bold text-navy">' + App.escapeHtml(p.name) + '<div class="small text-muted fw-normal">Meeting: ' + (p.meetingDate || '-') + '</div></td>' +
          '<td><span class="badge bg-navy-soft">' + App.escapeHtml(lead ? lead.name : '-') + '</span></td>' +
          '<td class="small">' + App.escapeHtml(members.join(', ')) + '</td>' +
          '<td class="small">' + App.escapeHtml((p.assignedApplicationIds || []).join(', ') || '-') + '</td>' +
          '<td>' + App.statusBadge(p.status) + '</td>' +
          '<td class="text-end"><button class="btn btn-outline-navy btn-sm evaluate-panel-btn" data-id="' + p.id + '"><i class="bi bi-check2-square me-1"></i>Panel Review</button></td></tr>';
      }).join('');

      document.getElementById('panelEvalSelect').innerHTML = data.panels.map(function (p) {
        return '<option value="' + p.id + '">' + App.escapeHtml(p.name) + '</option>';
      }).join('');
      document.getElementById('panelAppSelect').innerHTML = data.applications.map(function (a) {
        return '<option value="' + a.id + '">' + a.id + ' — ' + App.escapeHtml(getInstitutionName(data, a.institutionId)) + '</option>';
      }).join('');
    }

    function renderPanelWorkspace() {
      var data = Storage.getData();
      var panId = document.getElementById('panelEvalSelect').value;
      var appId = document.getElementById('panelAppSelect').value;
      var pan = data.panels.find(function (p) { return p.id === panId; });
      var app = data.applications.find(function (a) { return a.id === appId; });
      if (!pan || !app) return;

      document.getElementById('panelNotesInput').value = pan.discussionNotes || '';
      document.getElementById('panelRecsInput').value = pan.recommendations || '';

      var fw = getFramework(data, app.frameworkId);
      var scores = Scoring.computeInstitutionScores(data, app.institutionId, app.academicYear, app.frameworkId);
      document.getElementById('panelScoreSummaryRow').innerHTML =
        '<div class="col-md-4"><div class="p-2 border rounded bg-light text-center"><div class="small text-muted">AI Self-Assessment Avg</div><div class="fs-5 fw-bold text-teal">' + scores.overallAiScore + '%</div></div></div>' +
        '<div class="col-md-4"><div class="p-2 border rounded bg-light text-center"><div class="small text-muted">Reviewer Weighted Score</div><div class="fs-5 fw-bold text-primary">' + scores.overallReviewerScore + '%</div></div></div>' +
        '<div class="col-md-4"><div class="p-2 border rounded bg-navy-soft text-center"><div class="small">Final Panel Weighted Score</div><div class="fs-5 fw-bold text-navy">' + scores.overallPanelScore + '%</div></div></div>';

      var official = fw.criteria.filter(function (c) { return !c.isSupplementary; });
      var instDocs = (data.documents || []).filter(function (d) {
        return d.institutionId === app.institutionId && d.academicYear === app.academicYear;
      });
      document.getElementById('panelCriteriaBody').innerHTML = official.map(function (c) {
        var key = app.institutionId + '::' + app.academicYear + '::' + c.id;
        var resp = data.responses[key] || {};
        var revScore = resp.reviewerScore !== undefined && resp.reviewerScore !== null ? resp.reviewerScore : '-';
        var aiScore = resp.aiEvaluation ? resp.aiEvaluation.overallScore : '-';
        var panVal = resp.panelScore !== undefined && resp.panelScore !== null ? resp.panelScore : (resp.reviewerScore !== undefined && resp.reviewerScore !== null ? resp.reviewerScore : '');
        var linkedDocs = instDocs.filter(function (d) { return d.criterionId === c.id; });
        var respText = (resp.responseText || '').trim();
        var snippet = respText.length > 110 ? respText.slice(0, 110) + '...' : respText;
        var docBadges = linkedDocs.map(function (d) {
          return '<button type="button" class="evidence-chip btn btn-sm py-0 px-2 border bg-white text-dark panel-doc-preview-btn" data-cr="' + c.id + '" data-doc-id="' + d.id + '" title="View & download ' + App.escapeHtml(d.name) + '">' +
            '<i class="bi bi-file-earmark-text-fill text-teal"></i><span>' + App.escapeHtml(d.name) + '</span></button>';
        }).join('');

        return '<tr>' +
          '<td class="fw-bold text-navy">' + App.escapeHtml(c.code) + '</td>' +
          '<td class="small">' + App.escapeHtml(c.name) + '</td>' +
          '<td class="small">' +
            '<div class="mb-1 text-dark">' + (snippet ? App.escapeHtml(snippet) : '<em class="text-muted">No institutional response submitted yet.</em>') + '</div>' +
            '<div class="d-flex flex-wrap align-items-center gap-1">' +
              docBadges +
              '<button type="button" class="btn btn-outline-navy btn-sm py-0 px-2 view-panel-ev-btn" data-cr="' + c.id + '"><i class="bi bi-eye-fill me-1"></i>View Response &amp; Docs (' + linkedDocs.length + ')</button>' +
            '</div>' +
          '</td>' +
          '<td>' + (resp.selfScore !== undefined && resp.selfScore !== null ? resp.selfScore : '-') + '</td>' +
          '<td class="text-teal">' + aiScore + '</td>' +
          '<td class="fw-semibold">' + revScore + '</td>' +
          '<td><input type="number" class="form-control form-control-sm panel-score-inp" data-cr="' + c.id + '" min="0" max="100" value="' + panVal + '"></td>' +
          '<td><input type="text" class="form-control form-control-sm panel-note-inp" data-cr="' + c.id + '" value="' + App.escapeHtml(resp.panelNote || '') + '" placeholder="Panel note"></td>' +
          '</tr>';
      }).join('');
    }

    var activeModalCrId = null;
    var activePanelBlobUrl = null;

    function buildPanelDocPreviewHtml(doc, crObj, instName) {
      if (activePanelBlobUrl) {
        URL.revokeObjectURL(activePanelBlobUrl);
        activePanelBlobUrl = null;
      }
      var ext = DocMgr.getExtension(doc.name);
      var mediaHtml = '';
      if (doc.dataUrl && ['png', 'jpg', 'jpeg', 'webp'].indexOf(ext) !== -1) {
        mediaHtml = '<img src="' + doc.dataUrl + '" class="img-fluid rounded border mb-2" style="max-height:360px;">';
      } else if (doc.dataUrl && ext === 'pdf') {
        mediaHtml = '<iframe src="' + doc.dataUrl + '" class="w-100 rounded border mb-2" style="height:360px;"></iframe>';
      } else if (ext === 'pdf' && typeof DocMgr.buildSimplePdfBlob === 'function') {
        var pdfLines = [
          'Institution: ' + instName,
          'Criterion: ' + (crObj ? crObj.code + ' - ' + crObj.name : doc.criterionId),
          'Document: ' + doc.name + ' (' + (doc.version || 'v1.0') + ')',
          'Status: ' + (doc.status || 'Submitted'),
          'Uploaded By: ' + (doc.uploadedBy || '-') + ' | ' + (doc.uploadDate || '-'),
          'Description: ' + (doc.description || '-'),
          '----------------------------------------------------------------------'
        ].concat(String(doc.previewText || 'Submitted institutional evidence artifact.').split('\n'));
        var blob = DocMgr.buildSimplePdfBlob('ACBSP Evidence Preview - ' + doc.name, pdfLines);
        activePanelBlobUrl = URL.createObjectURL(blob);
        mediaHtml = '<iframe src="' + activePanelBlobUrl + '" class="w-100 rounded border mb-2" style="height:360px;"></iframe>';
      } else {
        mediaHtml = '<div class="p-3 rounded bg-white border font-monospace small mb-2" style="white-space:pre-wrap;">' +
          App.escapeHtml(doc.previewText || 'Document submitted for review: ' + doc.name) + '</div>';
      }
      return '<div class="p-2 rounded bg-light border">' +
        '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">' +
        '<div><strong><i class="bi ' + DocMgr.getFileIconClass(doc.name) + ' me-1"></i>' + App.escapeHtml(doc.name) + '</strong> ' + App.statusBadge(doc.status || 'Under Review') +
        '<div class="small text-muted">' + App.escapeHtml(doc.description || '') + ' &bull; Uploaded by ' + App.escapeHtml(doc.uploadedBy || '-') + ' (' + App.escapeHtml(doc.uploadDate || '-') + ')</div></div>' +
        '<button type="button" class="btn btn-teal btn-sm" id="panelModalDlDocBtn" data-doc-id="' + doc.id + '"><i class="bi bi-download me-1"></i>Download File</button>' +
        '</div>' + mediaHtml + '</div>';
    }

    function openPanelEvidenceModal(crId, focusDocId) {
      var data = Storage.getData();
      var appId = document.getElementById('panelAppSelect').value;
      var app = data.applications.find(function (a) { return a.id === appId; });
      if (!app) return;
      var fw = getFramework(data, app.frameworkId);
      var cr = fw && fw.criteria.find(function (x) { return x.id === crId; });
      if (!cr) return;
      var instName = getInstitutionName(data, app.institutionId);
      var key = app.institutionId + '::' + app.academicYear + '::' + cr.id;
      var resp = data.responses[key] || {};
      var linkedDocs = (data.documents || []).filter(function (d) {
        return d.institutionId === app.institutionId && d.academicYear === app.academicYear && d.criterionId === cr.id;
      });

      activeModalCrId = cr.id;
      document.getElementById('panelEvModalTitle').innerHTML =
        '<i class="bi bi-file-earmark-richtext-fill me-2"></i>' + App.escapeHtml(cr.code + ' — ' + cr.name + ' (' + instName + ')');

      var scoreInp = document.querySelector('.panel-score-inp[data-cr="' + cr.id + '"]');
      var noteInp = document.querySelector('.panel-note-inp[data-cr="' + cr.id + '"]');
      document.getElementById('panelModalScoreInput').value = scoreInp ? scoreInp.value : '';
      document.getElementById('panelModalNoteInput').value = noteInp ? noteInp.value : '';

      var selectedDoc = (focusDocId && linkedDocs.find(function (d) { return d.id === focusDocId; })) || linkedDocs[0] || null;
      var docListHtml = linkedDocs.length ? linkedDocs.map(function (d) {
        var isSel = selectedDoc && selectedDoc.id === d.id;
        return '<button type="button" class="btn btn-sm ' + (isSel ? 'btn-primary' : 'btn-outline-navy') + ' panel-modal-switch-doc" data-doc-id="' + d.id + '">' +
          '<i class="bi ' + DocMgr.getFileIconClass(d.name) + ' me-1"></i>' + App.escapeHtml(d.name) + '</button>';
      }).join('') : '<span class="small text-muted">No documents attached to this criterion for ' + App.escapeHtml(app.academicYear) + '.</span>';

      document.getElementById('panelEvModalBody').innerHTML =
        '<div class="row g-3 mb-3">' +
          '<div class="col-md-6"><div class="p-3 rounded bg-light border h-100 small">' +
            '<div class="fw-bold text-navy mb-1"><i class="bi bi-info-circle-fill text-teal me-1"></i>Criterion &amp; Evaluation Guidelines</div>' +
            '<div class="mb-2">' + App.escapeHtml(cr.description || '-') + '</div>' +
            '<div class="text-muted"><strong>Guidelines:</strong> ' + App.escapeHtml(cr.guidelines || '-') + '</div>' +
            '<div class="mt-2"><strong>Expected Evidence:</strong> ' + ((cr.requiredEvidence || []).map(function (re) { return '<span class="badge bg-white text-dark border me-1">' + App.escapeHtml(re) + '</span>'; }).join('') || '-') + '</div>' +
          '</div></div>' +
          '<div class="col-md-6"><div class="p-3 rounded bg-white border h-100 small">' +
            '<div class="d-flex justify-content-between align-items-center mb-1">' +
              '<strong class="text-navy"><i class="bi bi-chat-square-text-fill text-teal me-1"></i>College / Institution Response</strong>' +
              '<span class="badge bg-light text-dark border">' + App.escapeHtml(resp.assignedDepartment || 'Institution Submission') + '</span>' +
            '</div>' +
            '<div class="p-2 rounded bg-light border mb-2">' + (resp.responseText ? App.escapeHtml(resp.responseText) : '<em class="text-muted">No response narrative submitted yet.</em>') + '</div>' +
            '<div class="d-flex flex-wrap gap-2 mb-2">' +
              '<span class="badge bg-light text-dark border">Self Score: <strong>' + (resp.selfScore !== undefined && resp.selfScore !== null ? resp.selfScore : '-') + '</strong></span>' +
              '<span class="badge bg-teal-soft">AI Score: <strong>' + (resp.aiEvaluation ? resp.aiEvaluation.overallScore : '-') + '</strong></span>' +
              '<span class="badge bg-primary-subtle text-primary">Reviewer Score: <strong>' + (resp.reviewerScore !== undefined && resp.reviewerScore !== null ? resp.reviewerScore : '-') + '</strong></span>' +
            '</div>' +
            (resp.reviewerComment ? '<div class="p-2 rounded bg-primary-subtle small"><strong>Reviewer Comment:</strong> ' + App.escapeHtml(resp.reviewerComment) + '</div>' : '') +
          '</div></div>' +
        '</div>' +
        '<div class="mb-2"><strong class="small text-navy d-block mb-2"><i class="bi bi-paperclip me-1"></i>Submitted Evidence Documents (' + linkedDocs.length + ')</strong>' +
          '<div class="d-flex flex-wrap gap-2 mb-2">' + docListHtml + '</div>' +
          '<div id="panelModalDocPreviewArea">' + (selectedDoc ? buildPanelDocPreviewHtml(selectedDoc, cr, instName) : '') + '</div>' +
        '</div>';

      bootstrap.Modal.getOrCreateInstance(document.getElementById('panelEvidenceModal')).show();
    }

    document.getElementById('panelCriteriaBody').addEventListener('click', function (e) {
      var evBtn = e.target.closest('.view-panel-ev-btn');
      if (evBtn) {
        openPanelEvidenceModal(evBtn.getAttribute('data-cr'), null);
        return;
      }
      var docBtn = e.target.closest('.panel-doc-preview-btn');
      if (docBtn) {
        openPanelEvidenceModal(docBtn.getAttribute('data-cr'), docBtn.getAttribute('data-doc-id'));
      }
    });

    document.getElementById('panelEvModalBody').addEventListener('click', function (e) {
      var swBtn = e.target.closest('.panel-modal-switch-doc');
      if (swBtn && activeModalCrId) {
        openPanelEvidenceModal(activeModalCrId, swBtn.getAttribute('data-doc-id'));
        return;
      }
      var dlBtn = e.target.closest('#panelModalDlDocBtn');
      if (dlBtn) {
        var dData = Storage.getData();
        var docObj = dData.documents.find(function (x) { return x.id === dlBtn.getAttribute('data-doc-id'); });
        if (docObj) DocMgr.downloadDocument(docObj);
      }
    });

    document.getElementById('panelModalApplyScoreBtn').addEventListener('click', function () {
      if (!activeModalCrId) return;
      var newScore = document.getElementById('panelModalScoreInput').value.trim();
      var newNote = document.getElementById('panelModalNoteInput').value.trim();
      var rowScore = document.querySelector('.panel-score-inp[data-cr="' + activeModalCrId + '"]');
      var rowNote = document.querySelector('.panel-note-inp[data-cr="' + activeModalCrId + '"]');
      if (rowScore) rowScore.value = newScore;
      if (rowNote) rowNote.value = newNote;
      bootstrap.Modal.getInstance(document.getElementById('panelEvidenceModal')).hide();
      App.showToast('Panel marks & note applied to table row. Click "Save Panel Scores" to persist.', 'info');
    });

    document.getElementById('addPanelBtn').addEventListener('click', function () {
      var data = Storage.getData();
      document.getElementById('panelLeadSelect').innerHTML = data.reviewers.map(function (r) {
        return '<option value="' + r.id + '">' + App.escapeHtml(r.name) + '</option>';
      }).join('');
      document.getElementById('panelMembersBox').innerHTML = data.reviewers.map(function (r) {
        return '<div class="form-check form-check-inline"><input class="form-check-input pan-mem-chk" type="checkbox" value="' + r.id + '" id="pm_' + r.id + '"><label class="form-check-label small" for="pm_' + r.id + '">' + App.escapeHtml(r.name) + '</label></div>';
      }).join('');
      document.getElementById('panelAppsBox').innerHTML = data.applications.map(function (a) {
        return '<div class="form-check form-check-inline"><input class="form-check-input pan-app-chk" type="checkbox" value="' + a.id + '" id="pa_' + a.id + '"><label class="form-check-label small" for="pa_' + a.id + '">' + a.id + '</label></div>';
      }).join('');
      bootstrap.Modal.getOrCreateInstance(document.getElementById('panelFormModal')).show();
    });

    document.getElementById('panelForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = document.getElementById('panelNameInput').value.trim();
      var lead = document.getElementById('panelLeadSelect').value;
      var meeting = document.getElementById('panelMeetingInput').value;
      var members = Array.from(document.querySelectorAll('.pan-mem-chk:checked')).map(function (x) { return x.value; });
      if (members.indexOf(lead) === -1) members.unshift(lead);
      var apps = Array.from(document.querySelectorAll('.pan-app-chk:checked')).map(function (x) { return x.value; });

      Storage.update(function (d) {
        d.panels.push({
          id: 'PAN-' + String(d.panels.length + 1).padStart(3, '0'),
          name: name, leadReviewerId: lead, memberIds: members, assignedApplicationIds: apps,
          meetingDate: meeting, status: 'Active', discussionNotes: '', recommendations: ''
        });
      });
      bootstrap.Modal.getInstance(document.getElementById('panelFormModal')).hide();
      App.showToast('Review panel created.', 'success');
      renderPanels();
    });

    document.getElementById('panelsTableBody').addEventListener('click', function (e) {
      var btn = e.target.closest('.evaluate-panel-btn');
      if (btn) {
        document.getElementById('panelEvalSelect').value = btn.getAttribute('data-id');
        renderPanelWorkspace();
        document.getElementById('panelEvalSection').scrollIntoView({ behavior: 'smooth' });
      }
    });

    document.getElementById('panelEvalSelect').addEventListener('change', renderPanelWorkspace);
    document.getElementById('panelAppSelect').addEventListener('change', renderPanelWorkspace);

    function savePanelScores(issueFinalDecision, finalStatus) {
      var panId = document.getElementById('panelEvalSelect').value;
      var appId = document.getElementById('panelAppSelect').value;
      var notes = document.getElementById('panelNotesInput').value.trim();
      var recs = document.getElementById('panelRecsInput').value.trim();

      Storage.update(function (d) {
        var pan = d.panels.find(function (p) { return p.id === panId; });
        var app = d.applications.find(function (a) { return a.id === appId; });
        if (!pan || !app) return;
        pan.discussionNotes = notes;
        pan.recommendations = recs;

        document.querySelectorAll('.panel-score-inp').forEach(function (inp) {
          var crId = inp.getAttribute('data-cr');
          var key = app.institutionId + '::' + app.academicYear + '::' + crId;
          if (!d.responses[key]) {
            d.responses[key] = { institutionId: app.institutionId, academicYear: app.academicYear, frameworkId: app.frameworkId, criterionId: crId, status: 'Completed' };
          }
          var v = inp.value.trim();
          d.responses[key].panelScore = v === '' ? null : Number(v);
        });
        document.querySelectorAll('.panel-note-inp').forEach(function (inp) {
          var crId = inp.getAttribute('data-cr');
          var key = app.institutionId + '::' + app.academicYear + '::' + crId;
          if (d.responses[key]) d.responses[key].panelNote = inp.value.trim();
        });

        if (issueFinalDecision) {
          var calc = Scoring.computeInstitutionScores(d, app.institutionId, app.academicYear, app.frameworkId);
          var finalScore = calc.overallPanelScore || calc.overallReviewerScore || calc.overallSelfScore || 82.0;
          app.status = finalStatus;
          app.history.push({
            date: new Date().toISOString().slice(0, 10),
            status: finalStatus,
            actor: pan.name,
            note: 'Panel submitted final evaluation (' + finalScore + '%).'
          });
          var inst = d.institutions.find(function (i) { return i.id === app.institutionId; });
          if (inst && finalStatus === 'Approved') {
            inst.accreditationStatus = 'Accredited';
          }
          var resObj = {
            id: 'RES-' + Date.now().toString().slice(-5),
            institutionId: app.institutionId,
            applicationId: app.id,
            academicYear: app.academicYear,
            frameworkId: app.frameworkId,
            frameworkName: app.frameworkName,
            status: finalStatus === 'Approved' ? 'Accredited' : 'Deferred / Rejected',
            finalScore: finalScore,
            validFrom: new Date().toISOString().slice(0, 10),
            validUntil: '2031-12-31',
            certificateNo: 'ACBSP-CERT-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000),
            standardScores: calc.standards.map(function (s) {
              return { standardId: s.standardId, name: s.name, weightage: s.weightage, score: s.panelScore || s.reviewerScore || s.selfScore || 80 };
            }),
            reviewerRemarks: notes || 'Comprehensive peer panel evaluation completed.',
            panelRecommendations: recs || 'Maintain continuous quality improvement milestones.',
            strengths: ['Governance alignment & leadership commitment', 'Curriculum coverage & stakeholder responsiveness'],
            improvements: ['Continue longitudinal student outcome benchmarking']
          };
          var existingIdx = d.accreditationResults.findIndex(function (r) { return r.applicationId === app.id; });
          if (existingIdx !== -1) d.accreditationResults[existingIdx] = resObj;
          else d.accreditationResults.unshift(resObj);
        }
      });

      Storage.logAudit('Super Admin (Panel)', 'Panel Review', (issueFinalDecision ? 'Issued final ' + finalStatus + ' result for ' : 'Saved panel scores for ') + appId);
      App.showToast(issueFinalDecision ? 'Final accreditation result issued & published to Institution Results!' : 'Panel scores saved.', 'success');
      renderPanels();
      renderPanelWorkspace();
    }

    document.getElementById('savePanelDraftBtn').addEventListener('click', function () { savePanelScores(false); });
    document.getElementById('finalizeApproveBtn').addEventListener('click', function () {
      App.confirmAction('Approve & Issue Accreditation Certificate', 'Finalize panel scoring and publish official <strong>Accredited</strong> result & certificate for this institution?', function () {
        savePanelScores(true, 'Approved');
      }, 'btn-success');
    });

    renderPanels();
    renderPanelWorkspace();
  };

  /* ------------------------------------------------------------------------
     4.8 Accreditation Fee Management
     ------------------------------------------------------------------------ */
  Admin.initPayments = function () {
    App.initShell({ portalType: 'admin', activePage: 'payments', pageTitle: 'Accreditation Fee Management', breadcrumbs: ['Fee Management'] });
    document.getElementById('pageHeaderActions').innerHTML =
      '<button class="btn btn-outline-navy btn-sm me-1" id="exportPaymentsCsvBtn"><i class="bi bi-download me-1"></i>Export CSV</button>' +
      '<button class="btn btn-primary btn-sm" id="createInvoiceBtn"><i class="bi bi-plus-lg me-1"></i>Generate Invoice</button>';

    function render() {
      var data = Storage.getData();
      document.getElementById('cfgAppFee').value = data.feeConfig.applicationFee;
      document.getElementById('cfgInspFee').value = data.feeConfig.inspectionFee;
      document.getElementById('cfgRenFee').value = data.feeConfig.renewalFee;

      var instFilter = document.getElementById('payInstFilter');
      if (instFilter.options.length <= 1) {
        instFilter.innerHTML = '<option value="">All Institutions</option>' + data.institutions.map(function (i) {
          return '<option value="' + i.id + '">' + App.escapeHtml(i.name) + '</option>';
        }).join('');
      }

      var fInst = instFilter.value;
      var fStatus = document.getElementById('payStatusFilter').value;
      var list = data.payments.filter(function (p) {
        return (!fInst || p.institutionId === fInst) && (!fStatus || p.status === fStatus);
      });

      var totalPaid = data.payments.filter(function (p) { return p.status === 'Paid'; }).reduce(function (s, p) { return s + p.amount; }, 0);
      var totalPending = data.payments.filter(function (p) { return p.status !== 'Paid'; }).reduce(function (s, p) { return s + p.amount; }, 0);
      document.getElementById('payTotalCollected').textContent = App.formatCurrency(totalPaid);
      document.getElementById('payTotalPending').textContent = App.formatCurrency(totalPending);

      document.getElementById('paymentsTableBody').innerHTML = list.map(function (p) {
        return '<tr>' +
          '<td class="fw-bold text-navy">' + App.escapeHtml(p.invoiceNo) + '<div class="small text-muted fw-normal">' + p.id + '</div></td>' +
          '<td>' + App.escapeHtml(getInstitutionName(data, p.institutionId)) + '</td>' +
          '<td>' + App.escapeHtml(p.feeType) + '<div class="small text-muted">' + p.academicYear + '</div></td>' +
          '<td class="fw-semibold">' + App.formatCurrency(p.amount) + '</td>' +
          '<td>' + (p.paidDate || '<span class="text-muted">Due: ' + p.dueDate + '</span>') + '</td>' +
          '<td>' + App.statusBadge(p.status) + '</td>' +
          '<td class="text-end text-nowrap">' +
          '<button class="btn btn-outline-navy btn-sm me-1 view-inv-btn" data-id="' + p.id + '"><i class="bi bi-file-text-fill"></i> Invoice</button>' +
          (p.status === 'Paid'
            ? '<button class="btn btn-outline-success btn-sm view-rcpt-btn" data-id="' + p.id + '"><i class="bi bi-credit-card-fill"></i> Receipt</button>'
            : '<button class="btn btn-teal btn-sm mark-paid-btn" data-id="' + p.id + '">Mark Paid</button>') +
          '</td></tr>';
      }).join('');
    }

    document.getElementById('feeConfigForm').addEventListener('submit', function (e) {
      e.preventDefault();
      Storage.update(function (d) {
        d.feeConfig.applicationFee = Number(document.getElementById('cfgAppFee').value) || 0;
        d.feeConfig.inspectionFee = Number(document.getElementById('cfgInspFee').value) || 0;
        d.feeConfig.renewalFee = Number(document.getElementById('cfgRenFee').value) || 0;
      });
      App.showToast('Fee structure updated.', 'success');
    });

    document.getElementById('payInstFilter').addEventListener('change', render);
    document.getElementById('payStatusFilter').addEventListener('change', render);

    document.getElementById('createInvoiceBtn').addEventListener('click', function () {
      var data = Storage.getData();
      document.getElementById('invInstSelect').innerHTML = data.institutions.map(function (i) {
        return '<option value="' + i.id + '">' + App.escapeHtml(i.name) + '</option>';
      }).join('');
      document.getElementById('invAmountInput').value = data.feeConfig.applicationFee;
      bootstrap.Modal.getOrCreateInstance(document.getElementById('createInvoiceModal')).show();
    });

    document.getElementById('invFeeTypeSelect').addEventListener('change', function (e) {
      var cfg = Storage.getData().feeConfig;
      var v = e.target.value;
      document.getElementById('invAmountInput').value = v === 'Inspection Fee' ? cfg.inspectionFee : v === 'Renewal Fee' ? cfg.renewalFee : cfg.applicationFee;
    });

    document.getElementById('createInvoiceForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var instId = document.getElementById('invInstSelect').value;
      var feeType = document.getElementById('invFeeTypeSelect').value;
      var amt = Number(document.getElementById('invAmountInput').value);
      var due = document.getElementById('invDueDate').value;
      Storage.update(function (d) {
        var num = 100 + d.payments.length + 1;
        d.payments.unshift({
          id: 'PAY-2026-' + num, invoiceNo: 'INV-2026-0' + num,
          institutionId: instId, applicationId: '', academicYear: d.settings.activeAcademicYear,
          feeType: feeType, amount: amt, dueDate: due, paidDate: '', status: 'Pending',
          method: '', transactionRef: '', receiptNo: ''
        });
      });
      bootstrap.Modal.getInstance(document.getElementById('createInvoiceModal')).hide();
      App.showToast('Invoice generated.', 'success');
      render();
    });

    document.getElementById('paymentsTableBody').addEventListener('click', function (e) {
      var invBtn = e.target.closest('.view-inv-btn');
      var rcptBtn = e.target.closest('.view-rcpt-btn');
      var paidBtn = e.target.closest('.mark-paid-btn');
      var data = Storage.getData();

      if (paidBtn) {
        var pid = paidBtn.getAttribute('data-id');
        Storage.update(function (d) {
          var p = d.payments.find(function (x) { return x.id === pid; });
          if (p) {
            p.status = 'Paid';
            p.paidDate = new Date().toISOString().slice(0, 10);
            p.method = 'Simulated Admin Verification';
            p.transactionRef = 'SIM-ADM-' + Date.now().toString().slice(-6);
            p.receiptNo = 'RCPT-' + p.invoiceNo.replace('INV-', '');
          }
        });
        App.showToast('Payment recorded (Simulated).', 'success');
        render();
      }
      if (invBtn || rcptBtn) {
        var id = (invBtn || rcptBtn).getAttribute('data-id');
        var p = data.payments.find(function (x) { return x.id === id; });
        if (!p) return;
        var isRcpt = !!rcptBtn;
        document.getElementById('payDocModalTitle').textContent = isRcpt ? 'Payment Receipt — ' + p.receiptNo : 'Official Invoice — ' + p.invoiceNo;
        document.getElementById('payDocModalBody').innerHTML =
          '<div class="p-3 border rounded">' +
          '<div class="d-flex justify-content-between border-bottom pb-2 mb-3">' +
          '<div><h5 class="text-navy fw-bold mb-0">ACBSP Accreditation Portal</h5><small class="text-muted">Simulated Billing Document</small></div>' +
          '<div class="text-end"><span class="badge ' + (p.status === 'Paid' ? 'bg-success' : 'bg-warning text-dark') + '">' + p.status + '</span><div class="small mt-1">' + (isRcpt ? p.receiptNo : p.invoiceNo) + '</div></div></div>' +
          '<p class="small mb-1"><strong>Institution:</strong> ' + App.escapeHtml(getInstitutionName(data, p.institutionId)) + '</p>' +
          '<p class="small mb-1"><strong>Academic Year:</strong> ' + p.academicYear + '</p>' +
          '<p class="small mb-3"><strong>Fee Category:</strong> ' + App.escapeHtml(p.feeType) + '</p>' +
          '<table class="table table-sm table-bordered"><thead><tr><th>Description</th><th class="text-end">Amount</th></tr></thead>' +
          '<tbody><tr><td>' + App.escapeHtml(p.feeType) + ' (' + p.academicYear + ')</td><td class="text-end fw-bold">' + App.formatCurrency(p.amount) + '</td></tr></tbody></table>' +
          (isRcpt ? '<div class="small text-success"><strong>Paid On:</strong> ' + p.paidDate + ' | <strong>Method:</strong> ' + p.method + ' | <strong>Ref:</strong> ' + p.transactionRef + '</div>' : '<div class="small text-muted">Due Date: ' + p.dueDate + '</div>') +
          '</div>';
        bootstrap.Modal.getOrCreateInstance(document.getElementById('paymentDocModal')).show();
      }
    });

    document.getElementById('exportPaymentsCsvBtn').addEventListener('click', function () {
      var data = Storage.getData();
      App.exportToCSV('acbsp_payments.csv',
        ['Invoice No', 'Institution', 'Fee Type', 'Academic Year', 'Amount (USD)', 'Status', 'Paid Date'],
        data.payments.map(function (p) {
          return [p.invoiceNo, getInstitutionName(data, p.institutionId), p.feeType, p.academicYear, p.amount, p.status, p.paidDate || '-'];
        })
      );
    });

    render();
  };

  /* ------------------------------------------------------------------------
     4.9 AI Evaluation Management (Simulated Rules & Diagnostics)
     ------------------------------------------------------------------------ */
  Admin.initAiEvaluation = function () {
    App.initShell({ portalType: 'admin', activePage: 'ai-evaluation', pageTitle: 'AI Evaluation Configuration & Audit', breadcrumbs: ['AI Evaluation'] });

    var data = Storage.getData();
    document.getElementById('aiWRel').value = data.aiConfig.weights.responseRelevance;
    document.getElementById('aiWEvid').value = data.aiConfig.weights.evidenceAvailability;
    document.getElementById('aiWQual').value = data.aiConfig.weights.documentationQuality;
    document.getElementById('aiWComp').value = data.aiConfig.weights.compliance;
    document.getElementById('aiMinWords').value = data.aiConfig.minResponseWords;
    document.getElementById('aiPassThreshold').value = data.aiConfig.passThreshold;

    document.getElementById('aiAuditInstSelect').innerHTML = data.institutions.map(function (i) {
      return '<option value="' + i.id + '">' + App.escapeHtml(i.name) + '</option>';
    }).join('');

    function runAuditPreview() {
      var d = Storage.getData();
      var instId = document.getElementById('aiAuditInstSelect').value;
      var inst = d.institutions.find(function (i) { return i.id === instId; });
      if (!inst) return;
      var fw = getFramework(d, inst.currentFrameworkId) || d.frameworks.find(function (f) { return f.status === 'Active'; });
      var year = d.settings.activeAcademicYear;
      var docs = d.documents.filter(function (x) { return x.institutionId === instId && x.academicYear === year; });

      var results = fw.criteria.filter(function (c) { return !c.isSupplementary; }).map(function (c) {
        var key = instId + '::' + year + '::' + c.id;
        var resp = d.responses[key] || {};
        var linked = docs.filter(function (x) { return x.criterionId === c.id; });
        var sim = AISim.evaluateCriterion(d, c, resp.responseText || '', linked);
        return { criterion: c, sim: sim, docsCount: linked.length };
      });

      var avg = results.length ? (results.reduce(function (s, r) { return s + r.sim.overallScore; }, 0) / results.length).toFixed(1) : 0;
      document.getElementById('aiAuditSummaryBadge').textContent = 'Simulated Compliance Avg: ' + avg + '%';

      document.getElementById('aiAuditTableBody').innerHTML = results.map(function (r) {
        var p = r.sim.parameters;
        var pass = r.sim.overallScore >= d.aiConfig.passThreshold;
        return '<tr>' +
          '<td class="fw-bold text-navy">' + App.escapeHtml(r.criterion.code) + '</td>' +
          '<td class="small">' + App.escapeHtml(r.criterion.name) + '</td>' +
          '<td>' + p.responseRelevance + '</td>' +
          '<td>' + p.evidenceAvailability + '</td>' +
          '<td>' + p.documentationQuality + '</td>' +
          '<td>' + p.compliance + '</td>' +
          '<td><span class="badge ' + (pass ? 'bg-success' : 'bg-warning text-dark') + '">' + r.sim.overallScore + '%</span></td>' +
          '<td class="small text-danger">' + (r.sim.missingEvidence.length ? App.escapeHtml(r.sim.missingEvidence.join(', ')) : '<span class="text-success">None</span>') + '</td>' +
          '<td class="small">' + App.escapeHtml(r.sim.recommendations[0] || '') + '</td>' +
          '</tr>';
      }).join('');
    }

    document.getElementById('aiConfigForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var w1 = Number(document.getElementById('aiWRel').value);
      var w2 = Number(document.getElementById('aiWEvid').value);
      var w3 = Number(document.getElementById('aiWQual').value);
      var w4 = Number(document.getElementById('aiWComp').value);
      if (w1 + w2 + w3 + w4 !== 100) {
        App.showToast('AI parameter weights must sum to 100% (currently ' + (w1 + w2 + w3 + w4) + '%).', 'warning');
        return;
      }
      Storage.update(function (d) {
        d.aiConfig.weights = { responseRelevance: w1, evidenceAvailability: w2, documentationQuality: w3, compliance: w4 };
        d.aiConfig.minResponseWords = Number(document.getElementById('aiMinWords').value) || 25;
        d.aiConfig.passThreshold = Number(document.getElementById('aiPassThreshold').value) || 75;
      });
      App.showToast('Simulated AI configuration saved.', 'success');
      runAuditPreview();
    });

    document.getElementById('runAiAuditBtn').addEventListener('click', runAuditPreview);
    document.getElementById('aiAuditInstSelect').addEventListener('change', runAuditPreview);
    runAuditPreview();
  };

  /* ------------------------------------------------------------------------
     4.10 Reports and Analytics
     ------------------------------------------------------------------------ */
  Admin.initReports = function () {
    App.initShell({ portalType: 'admin', activePage: 'reports', pageTitle: 'Reports & Analytics', breadcrumbs: ['Reports'] });
    document.getElementById('pageHeaderActions').innerHTML =
      '<button class="btn btn-primary btn-sm me-1" id="downloadReportPdfBtn"><i class="bi bi-file-earmark-pdf-fill me-1"></i>Download PDF</button>' +
      '<button class="btn btn-teal btn-sm" id="exportReportCsvBtn"><i class="bi bi-filetype-csv me-1"></i>Export CSV</button>';

    var reportChart = null;
    var currentCsv = { filename: 'report.csv', headers: [], rows: [] };

    function buildReport() {
      var data = Storage.getData();
      var type = document.getElementById('reportTypeSelect').value;
      var yearFilter = document.getElementById('reportYearFilter').value;
      var headers = [];
      var rows = [];
      var chartLabels = [];
      var chartValues = [];
      var chartLabel = 'Metric';

      if (type === 'institution_accreditation') {
        headers = ['Institution ID', 'Institution', 'Type', 'Location', 'Framework', 'Accreditation Status', 'Latest Score'];
        data.institutions.forEach(function (i) {
          var res = data.accreditationResults.find(function (r) { return r.institutionId === i.id; });
          var appForInst = data.applications.find(function (a) { return a.institutionId === i.id; });
          var scoreCycle = (appForInst && appForInst.academicYear) || (i.accreditationHistory && i.accreditationHistory[0] && i.accreditationHistory[0].cycle) || data.settings.activeAcademicYear;
          var scoreFw = (appForInst && appForInst.frameworkId) || i.currentFrameworkId;
          var fw = getFramework(data, i.currentFrameworkId);
          var calc = Scoring.computeInstitutionScores(data, i.id, scoreCycle, scoreFw);
          var score = res ? res.finalScore : ((calc && (calc.overallPanelScore || calc.overallReviewerScore || calc.overallSelfScore)) || 0);
          rows.push([i.id, i.name, i.type, i.location, fw ? fw.name : '-', i.accreditationStatus, score + '%']);
          chartLabels.push(i.code);
          chartValues.push(score);
        });
        chartLabel = 'Institution Score (%)';
      } else if (type === 'framework_applications') {
        headers = ['Application ID', 'Institution', 'Framework', 'Year', 'Type', 'Status'];
        data.applications.filter(function (a) { return !yearFilter || a.academicYear === yearFilter; }).forEach(function (a) {
          rows.push([a.id, getInstitutionName(data, a.institutionId), a.frameworkName, a.academicYear, a.applicationType, a.status]);
        });
        data.frameworks.forEach(function (f) {
          chartLabels.push(f.name);
          chartValues.push(data.applications.filter(function (a) { return a.frameworkId === f.id; }).length);
        });
        chartLabel = 'Applications per Framework';
      } else if (type === 'reviewer_performance') {
        headers = ['Reviewer ID', 'Reviewer Name', 'Expertise', 'Assigned Institutions', 'Completed Reviews', 'Avg Turnaround (Days)', 'Deadline'];
        data.reviewers.forEach(function (r) {
          rows.push([r.id, r.name, r.expertise, (r.assignedInstitutions || []).length, r.completedReviews, r.avgTurnaroundDays, r.deadline]);
          chartLabels.push(r.name);
          chartValues.push(r.completedReviews);
        });
        chartLabel = 'Completed Reviews';
      } else if (type === 'accreditation_scores') {
        headers = ['Institution', 'Framework', 'Academic Year', 'Status', 'Final Score', 'Certificate No'];
        data.accreditationResults.forEach(function (r) {
          rows.push([getInstitutionName(data, r.institutionId), r.frameworkName, r.academicYear, r.status, r.finalScore + '%', r.certificateNo]);
          chartLabels.push(getInstitutionName(data, r.institutionId));
          chartValues.push(r.finalScore);
        });
        chartLabel = 'Final Accreditation Score (%)';
      } else if (type === 'pending_documentation') {
        headers = ['Institution', 'Criterion Code', 'Criterion Name', 'Missing Document', 'Mandatory'];
        data.institutions.forEach(function (i) {
          var missing = DocMgr.identifyMissingDocuments(data, i.id, data.settings.activeAcademicYear, i.currentFrameworkId);
          missing.slice(0, 6).forEach(function (m) {
            rows.push([i.name, m.criterionCode, m.criterionName, m.requiredDocument, m.mandatory ? 'Yes' : 'No']);
          });
          chartLabels.push(i.code);
          chartValues.push(missing.length);
        });
        chartLabel = 'Missing Required Documents';
      } else if (type === 'payment_collection') {
        headers = ['Invoice', 'Institution', 'Fee Type', 'Year', 'Amount (USD)', 'Status', 'Paid Date'];
        data.payments.forEach(function (p) {
          rows.push([p.invoiceNo, getInstitutionName(data, p.institutionId), p.feeType, p.academicYear, p.amount, p.status, p.paidDate || '-']);
        });
        var paidSum = data.payments.filter(function (p) { return p.status === 'Paid'; }).reduce(function (s, p) { return s + p.amount; }, 0);
        var pendSum = data.payments.filter(function (p) { return p.status !== 'Paid'; }).reduce(function (s, p) { return s + p.amount; }, 0);
        chartLabels = ['Collected (USD)', 'Pending (USD)'];
        chartValues = [paidSum, pendSum];
        chartLabel = 'Fee Collection (USD)';
      } else if (type === 'accreditation_renewal') {
        headers = ['Institution', 'Current Status', 'Last Cycle', 'Valid Until', 'Renewal Action'];
        data.institutions.forEach(function (i) {
          var last = (i.accreditationHistory && i.accreditationHistory[0]) || null;
          rows.push([i.name, i.accreditationStatus, last ? last.cycle : 'Initial Cycle', last ? last.validUntil : 'Pending', i.accreditationStatus === 'Expired' ? 'Urgent Renewal' : 'On Track']);
          chartLabels.push(i.code);
          chartValues.push(i.accreditationStatus === 'Expired' ? 1 : 0);
        });
        chartLabel = 'Expired Flag (1=Needs Renewal)';
      } else {
        headers = ['Academic Year', 'Applications', 'Approved', 'Payments Collected (USD)'];
        ['2024-2025', '2025-2026', '2026-2027'].forEach(function (yr) {
          var apps = data.applications.filter(function (a) { return a.academicYear === yr; });
          var appv = apps.filter(function (a) { return a.status === 'Approved'; }).length;
          var amt = data.payments.filter(function (p) { return p.academicYear === yr && p.status === 'Paid'; }).reduce(function (s, p) { return s + p.amount; }, 0);
          rows.push([yr, apps.length, appv, amt]);
          chartLabels.push(yr);
          chartValues.push(apps.length);
        });
        chartLabel = 'Applications by Cycle';
      }

      currentCsv = { filename: 'acbsp_' + type + '.csv', headers: headers, rows: rows, title: document.getElementById('reportTypeSelect').selectedOptions[0].textContent };

      document.getElementById('reportTableHead').innerHTML = '<tr>' + headers.map(function (h) { return '<th>' + App.escapeHtml(h) + '</th>'; }).join('') + '<th class="text-end">Reports</th></tr>';
      document.getElementById('reportTableBody').innerHTML = rows.length ? rows.map(function (r, idx) {
        return '<tr class="report-clickable-row" data-idx="' + idx + '" style="cursor:pointer;" title="Click row to view Criteria-wise Scores & Recommendations">' +
          r.map(function (c, ci) {
            if (ci === 1 && String(r[0]).indexOf('INST-') === 0) {
              return '<td><span class="fw-semibold text-navy">' + App.escapeHtml(c) + '</span> <i class="bi bi-box-arrow-up-right small text-teal ms-1"></i></td>';
            }
            return '<td>' + App.escapeHtml(c) + '</td>';
          }).join('') +
          '<td class="text-end text-nowrap"><button type="button" class="btn btn-outline-teal btn-sm py-0 px-2 download-row-pdf-btn" data-idx="' + idx + '"><i class="bi bi-download me-1"></i>PDF</button></td></tr>';
      }).join('') : '<tr><td colspan="' + (headers.length + 1) + '" class="text-center text-muted py-4">No records for this report filter.</td></tr>';

      if (typeof Chart !== 'undefined') {
        if (reportChart) reportChart.destroy();
        reportChart = new Chart(document.getElementById('reportSummaryChart'), {
          type: 'bar',
          data: { labels: chartLabels, datasets: [{ label: chartLabel, data: chartValues, backgroundColor: '#0d9488', borderRadius: 6 }] },
          options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
        });
      }
    }

    document.getElementById('reportTypeSelect').addEventListener('change', buildReport);
    document.getElementById('reportYearFilter').addEventListener('change', buildReport);
    document.getElementById('exportReportCsvBtn').addEventListener('click', function () {
      App.exportToCSV(currentCsv.filename, currentCsv.headers, currentCsv.rows);
    });
    document.getElementById('downloadReportPdfBtn').addEventListener('click', function () {
      App.downloadPdfReport(
        currentCsv.title || 'ACBSP Admin Analytics Report',
        'Generated on ' + new Date().toISOString().slice(0, 10) + ' | Records: ' + currentCsv.rows.length,
        currentCsv.headers,
        currentCsv.rows,
        currentCsv.filename.replace('.csv', '.pdf')
      );
    });
    document.getElementById('reportTableBody').addEventListener('click', function (e) {
      var btn = e.target.closest('.download-row-pdf-btn');
      if (btn) {
        var idx = Number(btn.getAttribute('data-idx'));
        var row = currentCsv.rows[idx];
        if (!row) return;
        var d = Storage.getData();
        var firstCol = String(row[0] || '');
        var matchedApp = d.applications.find(function (a) { return a.id === firstCol; });
        var matchedInst = d.institutions.find(function (i) { return i.id === firstCol || i.name === firstCol; });
        if (matchedApp) {
          App.downloadPdfReport(App.buildAcbspApplicationReportSpec(d, matchedApp, null, null));
          return;
        }
        if (matchedInst) {
          var latestInstApp = d.applications.find(function (a) { return a.institutionId === matchedInst.id; }) || null;
          App.downloadPdfReport(App.buildAcbspApplicationReportSpec(d, latestInstApp, matchedInst, null));
          return;
        }
        App.downloadPdfReport(
          currentCsv.title || 'ACBSP Record Report',
          'Single Record Export (' + new Date().toISOString().slice(0, 10) + ')',
          currentCsv.headers,
          [row],
          'acbsp_record_' + (idx + 1) + '.pdf'
        );
        return;
      }
      var tr = e.target.closest('tr.report-clickable-row');
      if (tr) {
        var rIdx = Number(tr.getAttribute('data-idx'));
        var rData = currentCsv.rows[rIdx];
        if (!rData) return;
        var d2 = Storage.getData();
        var instMatch = d2.institutions.find(function (i) {
          return rData.indexOf(i.id) !== -1 || rData.indexOf(i.name) !== -1;
        });
        if (instMatch) {
          App.openInstitutionScorecardModal(d2, instMatch.id, document.getElementById('reportYearFilter').value || null);
        }
      }
    });
    buildReport();
  };

  /* ------------------------------------------------------------------------
     4.11 System Settings
     ------------------------------------------------------------------------ */
  Admin.initSettings = function () {
    App.initShell({ portalType: 'admin', activePage: 'settings', pageTitle: 'System Settings & Administration', breadcrumbs: ['Settings'] });

    function loadSettingsUI() {
      var data = Storage.getData();
      document.getElementById('setPortalName').value = data.settings.portalName;
      document.getElementById('setOrgShort').value = data.settings.organizationShort;
      document.getElementById('setActiveYear').value = data.settings.activeAcademicYear;
      document.getElementById('setAllowSupp').checked = !!data.settings.allowInstitutionSupplementaryCriteria;

      document.getElementById('setAdminName').value = data.settings.adminProfile.name;
      document.getElementById('setAdminTitle').value = data.settings.adminProfile.title;
      document.getElementById('setAdminEmail').value = data.settings.adminProfile.email;

      // Platform status overview
      var instEl = document.getElementById('setStatInst');
      if (instEl) instEl.textContent = (data.institutions || []).length;
      var fwEl = document.getElementById('setStatFw');
      if (fwEl) fwEl.textContent = (data.frameworks || []).length;
      var appsEl = document.getElementById('setStatApps');
      if (appsEl) appsEl.textContent = (data.applications || []).length;
      var kb = Storage.getStorageUsageKB();
      var stEl = document.getElementById('setStatStorage');
      if (stEl) stEl.textContent = kb + ' KB / 5,120 KB';
      var stBar = document.getElementById('setStatStorageBar');
      if (stBar) stBar.style.width = Math.min(100, Math.max(4, Math.round((kb / 5120) * 100))) + '%';

      // Role permissions matrix
      var rp = data.settings.rolePermissions || {};
      document.getElementById('rolePermsBody').innerHTML = Object.keys(rp).map(function (role) {
        var badges = (rp[role] || []).map(function (p) {
          return '<span class="badge bg-light text-dark border me-1 mb-1">' + App.escapeHtml(p) + '</span>';
        }).join('');
        return '<tr><td class="fw-semibold text-navy">' + App.escapeHtml(role) + '</td><td class="small">' + badges + '</td></tr>';
      }).join('');

      // Notification templates
      document.getElementById('notifTemplatesBody').innerHTML = (data.settings.notificationTemplates || []).map(function (t) {
        return '<tr><td class="fw-semibold text-navy">' + App.escapeHtml(t.name) + '</td><td><code>' + App.escapeHtml(t.trigger) + '</code></td><td class="small">' + App.escapeHtml(t.subject) + '</td>' +
          '<td class="text-end"><div class="form-check form-switch d-inline-block mb-0"><input class="form-check-input tpl-toggle" type="checkbox" data-id="' + t.id + '" ' + (t.enabled ? 'checked' : '') + '></div></td></tr>';
      }).join('');

      // Audit logs
      var logs = (data.auditLogs || []).slice(0, 30);
      var logCntEl = document.getElementById('auditLogCountBadge');
      if (logCntEl) logCntEl.textContent = (data.auditLogs || []).length + ' Events';
      document.getElementById('auditLogsBody').innerHTML = logs.map(function (l) {
        return '<tr><td class="small text-muted text-nowrap">' + l.timestamp + '</td><td class="small fw-semibold">' + App.escapeHtml(l.actor) + '</td><td><span class="badge bg-navy-soft">' + App.escapeHtml(l.module) + '</span></td><td class="small">' + App.escapeHtml(l.action) + '</td></tr>';
      }).join('');
    }

    var expAuditBtn = document.getElementById('exportAuditCsvBtn');
    if (expAuditBtn) {
      expAuditBtn.addEventListener('click', function () {
        var logs = Storage.getData().auditLogs || [];
        App.exportToCSV('acbsp_audit_logs.csv', ['Timestamp', 'Actor', 'Module', 'Action'], logs.map(function (l) {
          return [l.timestamp, l.actor, l.module, l.action];
        }));
      });
    }

    document.getElementById('portalConfigForm').addEventListener('submit', function (e) {
      e.preventDefault();
      Storage.update(function (d) {
        d.settings.portalName = document.getElementById('setPortalName').value.trim();
        d.settings.organizationShort = document.getElementById('setOrgShort').value.trim();
        d.settings.activeAcademicYear = document.getElementById('setActiveYear').value;
        d.settings.allowInstitutionSupplementaryCriteria = document.getElementById('setAllowSupp').checked;
      });
      Storage.logAudit('Super Admin', 'Settings', 'Updated portal configuration & academic year');
      App.showToast('Portal configuration saved.', 'success');
    });

    document.getElementById('adminProfileForm').addEventListener('submit', function (e) {
      e.preventDefault();
      Storage.update(function (d) {
        d.settings.adminProfile.name = document.getElementById('setAdminName').value.trim();
        d.settings.adminProfile.title = document.getElementById('setAdminTitle').value.trim();
        d.settings.adminProfile.email = document.getElementById('setAdminEmail').value.trim();
      });
      App.showToast('Admin profile saved.', 'success');
    });

    document.getElementById('notifTemplatesBody').addEventListener('change', function (e) {
      if (e.target.classList.contains('tpl-toggle')) {
        var id = e.target.getAttribute('data-id');
        Storage.update(function (d) {
          var t = d.settings.notificationTemplates.find(function (x) { return x.id === id; });
          if (t) t.enabled = e.target.checked;
        });
        App.showToast('Notification template toggled.', 'info');
      }
    });

    document.getElementById('downloadBackupBtn').addEventListener('click', function () {
      var json = Storage.exportBackup();
      var blob = new Blob([json], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'acbsp_portal_backup_' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      App.showToast('Backup JSON downloaded.', 'success');
    });

    document.getElementById('restoreBackupBtn').addEventListener('click', function () {
      var fileInp = document.getElementById('restoreBackupInput');
      if (!fileInp.files.length) { App.showToast('Select a JSON backup file first.', 'warning'); return; }
      var reader = new FileReader();
      reader.onload = function (ev) {
        try {
          Storage.importBackup(ev.target.result);
          App.showToast('Backup restored successfully!', 'success');
          loadSettingsUI();
        } catch (err) {
          App.showToast('Invalid JSON backup: ' + err.message, 'danger');
        }
      };
      reader.readAsText(fileInp.files[0]);
    });

    document.getElementById('resetDemoBtn').addEventListener('click', function () {
      App.confirmAction('Reset Demo Data', 'Restore all institutions, frameworks, applications, documents, and scores to initial sample defaults?', function () {
        Storage.resetToDefaults();
        App.showToast('Demo data restored to defaults.', 'success');
        loadSettingsUI();
      }, 'btn-danger');
    });

    loadSettingsUI();
  };

  global.AccredPortal = global.AccredPortal || {};
  global.AccredPortal.Admin = Admin;
})(window);
