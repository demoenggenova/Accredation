/**
 * ACBSP Accreditation Management Portal
 * Enterprise Business Modules:
 *  - Institution Grievance & Ticketing Management (initTicketing)
 *  - Subscription & Membership Management (initSubscriptions)
 *  - Finance & Budget Management (initFinance)
 */

(function () {
  'use strict';

  var Storage = window.AccredPortal.Storage;
  var Auth = window.AccredPortal.Auth;
  var App = window.AccredPortal.App;

  var chartRegistry = {};

  function renderChart(canvasId, config) {
    var el = document.getElementById(canvasId);
    if (!el || typeof window.Chart === 'undefined') return null;
    if (chartRegistry[canvasId]) {
      try { chartRegistry[canvasId].destroy(); } catch (e) {}
      delete chartRegistry[canvasId];
    }
    chartRegistry[canvasId] = new window.Chart(el.getContext('2d'), config);
    return chartRegistry[canvasId];
  }

  function getInstName(data, instId) {
    var inst = (data.institutions || []).find(function (i) { return i.id === instId; });
    return inst ? inst.name : instId;
  }

  function formatMoney(v) {
    if (App.formatCurrency) return App.formatCurrency(v);
    var n = parseFloat(v) || 0;
    return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  }

  function formatHours(hrs) {
    var abs = Math.abs(hrs);
    if (abs >= 24) {
      var days = Math.floor(abs / 24);
      var rem = Math.round(abs % 24);
      return days + 'd ' + rem + 'h';
    }
    return Math.round(abs) + 'h';
  }

  // =========================================================================
  // 5. INSTITUTION GRIEVANCE & TICKETING MANAGEMENT
  // =========================================================================
  function computeTicketSla(t) {
    var created = new Date(t.createdAt || new Date().toISOString());
    var endRef = (t.status === 'Resolved' || t.status === 'Closed') && t.resolvedAt ? new Date(t.resolvedAt) : new Date();
    var elapsedHrs = Math.max(0, (endRef.getTime() - created.getTime()) / (1000 * 60 * 60));
    var targetHrs = parseFloat(t.slaHours) || (t.priority === 'Critical' ? 24 : t.priority === 'High' ? 48 : t.priority === 'Medium' ? 72 : 96);
    var remainingHrs = targetHrs - elapsedHrs;
    var isClosed = t.status === 'Resolved' || t.status === 'Closed';
    var breached = (!isClosed && remainingHrs < 0) || t.status === 'Escalated' || (isClosed && elapsedHrs > targetHrs);
    return {
      elapsedHrs: Math.round(elapsedHrs * 10) / 10,
      targetHrs: targetHrs,
      remainingHrs: Math.round(remainingHrs * 10) / 10,
      breached: breached,
      isClosed: isClosed
    };
  }

  function initTicketing(portalType) {
    var isAdmin = portalType === 'admin';
    var session = App.initShell({
      portalType: portalType,
      activePage: 'ticketing',
      pageTitle: isAdmin ? 'Institution Grievance & Ticketing Management' : 'Grievance, Queries & Support Tickets',
      breadcrumbs: [isAdmin ? 'Admin' : 'Institution', 'Grievance & Ticketing']
    });
    if (!session) return;

    var readOnlyCollege = !isAdmin && Auth.isReadOnly && Auth.isReadOnly();
    var newModalEl = document.getElementById('ticketCreateModal');
    var newModal = newModalEl ? new bootstrap.Modal(newModalEl) : null;
    var detailModalEl = document.getElementById('ticketDetailModal');
    var detailModal = detailModalEl ? new bootstrap.Modal(detailModalEl) : null;
    var activeTicketId = '';

    var btnCreate = document.getElementById('btnOpenTicketModal');
    if (readOnlyCollege && btnCreate) btnCreate.classList.add('d-none');

    function getScopedTickets(data) {
      var list = data.tickets || [];
      if (!isAdmin) {
        return list.filter(function (t) { return t.institutionId === session.institutionId; });
      }
      return list;
    }

    function openTicketDetail(ticketId) {
      activeTicketId = ticketId;
      var data = Storage.getData();
      var t = (data.tickets || []).find(function (x) { return x.id === ticketId; });
      if (!t) return;
      if (!isAdmin && t.institutionId !== session.institutionId) return;

      var sla = computeTicketSla(t);
      var visibleComments = (t.comments || []).filter(function (c) {
        return isAdmin || !c.isInternal;
      });

      var commentsHtml = visibleComments.length ? visibleComments.map(function (c) {
        return '<div class="border rounded p-2 mb-2 ' + (c.isInternal ? 'bg-warning-subtle border-warning' : 'bg-light') + '">' +
          '<div class="d-flex justify-content-between align-items-center mb-1">' +
            '<span class="small fw-bold text-navy">' + App.escapeHtml(c.author) + ' <span class="badge bg-secondary-subtle text-secondary">' + App.escapeHtml(c.role) + '</span>' +
              (c.isInternal ? ' <span class="badge bg-warning text-dark">Internal Only</span>' : '') +
            '</span>' +
            '<small class="text-muted">' + App.escapeHtml(c.date) + '</small>' +
          '</div>' +
          '<div class="small" style="white-space:pre-wrap;">' + App.escapeHtml(c.text) + '</div>' +
        '</div>';
      }).join('') : '<p class="text-muted small mb-0">No comments yet.</p>';

      var attHtml = (t.attachments || []).length ? (t.attachments || []).map(function (a) {
        return '<span class="badge bg-light text-dark border me-1"><i class="bi bi-paperclip me-1"></i>' + App.escapeHtml(a) + '</span>';
      }).join('') : '<span class="text-muted small">None</span>';

      var adminControls = isAdmin ?
        '<div class="border rounded p-3 bg-light mb-3">' +
          '<h6 class="fw-bold small text-navy mb-2">Administrator Assignment &amp; SLA Management</h6>' +
          '<div class="row g-2 mb-2">' +
            '<div class="col-md-4"><label class="form-label small mb-1">Status</label>' +
              '<select id="tkAdminStatus" class="form-select form-select-sm">' +
                ['Open', 'Assigned', 'In Progress', 'Awaiting Institution Response', 'Awaiting Internal Response', 'Escalated', 'Resolved', 'Closed'].map(function (s) {
                  return '<option value="' + s + '" ' + (t.status === s ? 'selected' : '') + '>' + s + '</option>';
                }).join('') +
              '</select></div>' +
            '<div class="col-md-4"><label class="form-label small mb-1">Priority</label>' +
              '<select id="tkAdminPriority" class="form-select form-select-sm">' +
                ['Low', 'Medium', 'High', 'Critical'].map(function (p) {
                  return '<option value="' + p + '" ' + (t.priority === p ? 'selected' : '') + '>' + p + '</option>';
                }).join('') +
              '</select></div>' +
            '<div class="col-md-4"><label class="form-label small mb-1">Department</label>' +
              '<input type="text" id="tkAdminDept" class="form-control form-control-sm" value="' + App.escapeHtml(t.assignedDepartment || 'Accreditation Operations') + '"></div>' +
            '<div class="col-md-6"><label class="form-label small mb-1">Responsible Person</label>' +
              '<input type="text" id="tkAdminPerson" class="form-control form-control-sm" value="' + App.escapeHtml(t.assignedPerson || '') + '" placeholder="Assign coordinator..."></div>' +
            '<div class="col-md-6 d-flex align-items-end gap-2">' +
              '<button type="button" id="btnTkAdminSave" class="btn btn-sm btn-navy flex-grow-1">Update Ticket</button>' +
              '<button type="button" id="btnTkEscalate" class="btn btn-sm btn-outline-danger"><i class="bi bi-exclamation-triangle me-1"></i>Escalate</button>' +
              '<button type="button" id="btnTkClose" class="btn btn-sm btn-outline-success">Close</button>' +
            '</div>' +
          '</div>' +
        '</div>' : '';

      var reopenBtn = (!isAdmin && (t.status === 'Resolved' || t.status === 'Closed') && !readOnlyCollege)
        ? '<button type="button" id="btnTkReopen" class="btn btn-sm btn-outline-warning mb-3"><i class="bi bi-arrow-clockwise me-1"></i>Reopen Ticket</button>' : '';

      document.getElementById('ticketDetailTitle').textContent = t.id + ' — ' + t.subject;
      document.getElementById('ticketDetailBody').innerHTML =
        '<div class="row g-2 small mb-3">' +
          '<div class="col-md-6"><strong>Institution:</strong> ' + App.escapeHtml(getInstName(data, t.institutionId)) + '</div>' +
          '<div class="col-md-6"><strong>Category:</strong> ' + App.escapeHtml(t.category) + '</div>' +
          '<div class="col-md-4"><strong>Status:</strong> ' + App.statusBadge(t.status) + '</div>' +
          '<div class="col-md-4"><strong>Priority:</strong> ' + App.statusBadge(t.priority) + '</div>' +
          '<div class="col-md-4"><strong>Assigned:</strong> ' + App.escapeHtml((t.assignedDepartment || '-') + ' / ' + (t.assignedPerson || 'Unassigned')) + '</div>' +
        '</div>' +
        '<div class="border rounded p-2 mb-3 bg-white small">' +
          '<div class="row g-2">' +
            '<div class="col-6 col-md-3"><strong>Created:</strong><br>' + App.escapeHtml(t.createdAt || '-') + '</div>' +
            '<div class="col-6 col-md-3"><strong>First Response:</strong><br>' + App.escapeHtml(t.firstResponseAt || 'Pending') + '</div>' +
            '<div class="col-6 col-md-3"><strong>Assigned / Updated:</strong><br>' + App.escapeHtml((t.assignedAt || '-') + ' / ' + (t.updatedAt || '-')) + '</div>' +
            '<div class="col-6 col-md-3"><strong>SLA Status (' + sla.targetHrs + 'h):</strong><br>' +
              (sla.breached
                ? '<span class="badge bg-danger">SLA Breached (' + formatHours(sla.elapsedHrs) + ' elapsed)</span>'
                : (sla.isClosed ? '<span class="badge bg-success">Met (' + formatHours(sla.elapsedHrs) + ')</span>' : '<span class="badge bg-info text-dark">' + formatHours(sla.remainingHrs) + ' remaining</span>')) +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="mb-3"><strong class="small d-block mb-1">Description</strong><div class="p-2 bg-light border rounded small">' + App.escapeHtml(t.description) + '</div></div>' +
        '<div class="mb-3"><strong class="small me-2">Attachments:</strong>' + attHtml + '</div>' +
        reopenBtn + adminControls +
        '<div class="mb-3"><strong class="small d-block mb-2">Conversation &amp; Audit Comments</strong><div style="max-height:220px;overflow-y:auto;">' + commentsHtml + '</div></div>' +
        (!readOnlyCollege ? '<div class="border-top pt-2">' +
          '<textarea id="tkNewCommentText" class="form-control form-control-sm mb-2" rows="2" placeholder="Write a response or follow-up comment..."></textarea>' +
          '<div class="d-flex justify-content-between align-items-center flex-wrap gap-2">' +
            '<div class="d-flex align-items-center gap-2">' +
              (isAdmin ? '<label class="form-check small mb-0"><input type="checkbox" id="tkCommentInternal" class="form-check-input"> Internal note (hidden from institution)</label>' : '') +
              '<input type="file" id="tkFollowUpFile" class="form-control form-control-sm" style="max-width:220px">' +
            '</div>' +
            '<button type="button" id="btnTkAddComment" class="btn btn-sm btn-teal"><i class="bi bi-reply me-1"></i>Post Comment</button>' +
          '</div>' +
        '</div>' : '');

      var btnSave = document.getElementById('btnTkAdminSave');
      if (btnSave) {
        btnSave.onclick = function () {
          var newSt = document.getElementById('tkAdminStatus').value;
          var newPr = document.getElementById('tkAdminPriority').value;
          var newDept = document.getElementById('tkAdminDept').value.trim();
          var newPerson = document.getElementById('tkAdminPerson').value.trim();
          var nowIso = new Date().toISOString().slice(0, 16);
          Storage.update(function (d) {
            var item = (d.tickets || []).find(function (x) { return x.id === activeTicketId; });
            if (item) {
              if (!item.assignedAt && newPerson) item.assignedAt = nowIso;
              item.status = newSt;
              item.priority = newPr;
              item.assignedDepartment = newDept;
              item.assignedPerson = newPerson;
              item.updatedAt = nowIso;
              if ((newSt === 'Resolved' || newSt === 'Closed') && !item.resolvedAt) item.resolvedAt = nowIso;
            }
          });
          App.showToast('Ticket updated.', 'success');
          openTicketDetail(activeTicketId);
          renderAll();
        };
      }

      var btnEsc = document.getElementById('btnTkEscalate');
      if (btnEsc) {
        btnEsc.onclick = function () {
          App.confirmAction('Escalate Ticket', 'Escalate ticket ' + t.id + ' to senior management due to SLA / urgency?', function () {
            var nowIso = new Date().toISOString().slice(0, 16);
            Storage.update(function (d) {
              var item = (d.tickets || []).find(function (x) { return x.id === activeTicketId; });
              if (item) {
                item.status = 'Escalated';
                item.priority = 'Critical';
                item.updatedAt = nowIso;
                item.comments = item.comments || [];
                item.comments.push({ author: session.displayName, role: session.roleLabel, isInternal: false, text: 'Ticket escalated for immediate leadership attention.', date: nowIso.replace('T', ' ') });
              }
            });
            App.showToast('Ticket escalated.', 'warning');
            openTicketDetail(activeTicketId);
            renderAll();
          }, 'btn-danger');
        };
      }

      var btnClose = document.getElementById('btnTkClose');
      if (btnClose) {
        btnClose.onclick = function () {
          App.confirmAction('Close Ticket', 'Mark ticket ' + t.id + ' as Closed?', function () {
            var nowIso = new Date().toISOString().slice(0, 16);
            Storage.update(function (d) {
              var item = (d.tickets || []).find(function (x) { return x.id === activeTicketId; });
              if (item) {
                item.status = 'Closed';
                item.resolvedAt = item.resolvedAt || nowIso;
                item.updatedAt = nowIso;
              }
            });
            App.showToast('Ticket closed.', 'success');
            openTicketDetail(activeTicketId);
            renderAll();
          }, 'btn-success');
        };
      }

      var btnReopen = document.getElementById('btnTkReopen');
      if (btnReopen) {
        btnReopen.onclick = function () {
          App.confirmAction('Reopen Ticket', 'Reopen ticket ' + t.id + ' for further review?', function () {
            var nowIso = new Date().toISOString().slice(0, 16);
            Storage.update(function (d) {
              var item = (d.tickets || []).find(function (x) { return x.id === activeTicketId; });
              if (item) {
                item.status = 'Open';
                item.resolvedAt = '';
                item.updatedAt = nowIso;
                item.comments = item.comments || [];
                item.comments.push({ author: session.displayName, role: 'Institution User', isInternal: false, text: 'Ticket reopened by institution for additional follow-up.', date: nowIso.replace('T', ' ') });
              }
            });
            App.showToast('Ticket reopened.', 'info');
            openTicketDetail(activeTicketId);
            renderAll();
          }, 'btn-warning');
        };
      }

      var btnAddC = document.getElementById('btnTkAddComment');
      if (btnAddC) {
        btnAddC.onclick = function () {
          var txt = document.getElementById('tkNewCommentText').value.trim();
          var fileEl = document.getElementById('tkFollowUpFile');
          var f = fileEl && fileEl.files && fileEl.files[0];
          if (!txt && !f) { App.showToast('Enter a comment or attach a file.', 'warning'); return; }
          var isInternal = isAdmin && document.getElementById('tkCommentInternal') && document.getElementById('tkCommentInternal').checked;
          var nowIso = new Date().toISOString().slice(0, 16);
          Storage.update(function (d) {
            var item = (d.tickets || []).find(function (x) { return x.id === activeTicketId; });
            if (item) {
              if (isAdmin && !item.firstResponseAt && !isInternal) item.firstResponseAt = nowIso;
              item.updatedAt = nowIso;
              item.comments = item.comments || [];
              if (txt) {
                item.comments.push({ author: session.displayName, role: session.roleLabel, isInternal: !!isInternal, text: txt, date: nowIso.replace('T', ' ') });
              }
              if (f) {
                item.attachments = item.attachments || [];
                item.attachments.push(f.name);
              }
            }
          });
          App.showToast('Reply added to ticket.', 'success');
          openTicketDetail(activeTicketId);
          renderAll();
        };
      }

      if (detailModal) detailModal.show();
    }

    function renderAll() {
      var data = Storage.getData();
      var scoped = getScopedTickets(data);
      var slaList = scoped.map(function (t) { return { t: t, sla: computeTicketSla(t) }; });

      var openCount = slaList.filter(function (x) { return x.t.status === 'Open' || x.t.status === 'Assigned'; }).length;
      var inProgCount = slaList.filter(function (x) { return x.t.status === 'In Progress' || x.t.status.indexOf('Awaiting') === 0 || x.t.status === 'Escalated'; }).length;
      var resCount = slaList.filter(function (x) { return x.sla.isClosed; }).length;
      var overdueCount = slaList.filter(function (x) { return x.sla.breached; }).length;
      var resolvedItems = slaList.filter(function (x) { return x.sla.isClosed; });
      var avgResHrs = resolvedItems.length ? Math.round(resolvedItems.reduce(function (s, x) { return s + x.sla.elapsedHrs; }, 0) / resolvedItems.length) : 0;
      var slaMetCount = slaList.filter(function (x) { return !x.sla.breached; }).length;
      var slaCompliance = slaList.length ? Math.round((slaMetCount / slaList.length) * 100) : 100;

      var kpiEl = document.getElementById('ticketKpiRow');
      if (kpiEl) {
        kpiEl.innerHTML =
          '<div class="col-6 col-md-4 col-xl-2"><div class="kpi-card"><div class="kpi-icon"><i class="bi bi-ticket-perforated-fill"></i></div><div class="kpi-value">' + slaList.length + '</div><div class="kpi-label">Total Tickets</div></div></div>' +
          '<div class="col-6 col-md-4 col-xl-2"><div class="kpi-card"><div class="kpi-icon text-primary"><i class="bi bi-folder2-open"></i></div><div class="kpi-value">' + openCount + '</div><div class="kpi-label">Open / Assigned</div></div></div>' +
          '<div class="col-6 col-md-4 col-xl-2"><div class="kpi-card"><div class="kpi-icon text-info"><i class="bi bi-gear-wide-connected"></i></div><div class="kpi-value">' + inProgCount + '</div><div class="kpi-label">In Progress / Escalated</div></div></div>' +
          '<div class="col-6 col-md-4 col-xl-2"><div class="kpi-card"><div class="kpi-icon text-success"><i class="bi bi-check2-circle"></i></div><div class="kpi-value">' + resCount + '</div><div class="kpi-label">Resolved / Closed</div></div></div>' +
          '<div class="col-6 col-md-4 col-xl-2"><div class="kpi-card"><div class="kpi-icon text-danger"><i class="bi bi-alarm-fill"></i></div><div class="kpi-value">' + overdueCount + '</div><div class="kpi-label">Overdue / SLA Breached</div></div></div>' +
          '<div class="col-6 col-md-4 col-xl-2"><div class="kpi-card"><div class="kpi-icon text-teal"><i class="bi bi-speedometer2"></i></div><div class="kpi-value">' + slaCompliance + '% <small class="fs-6 text-muted">(' + avgResHrs + 'h avg)</small></div><div class="kpi-label">SLA Compliance</div></div></div>';
      }

      // Charts (if present on page)
      if (document.getElementById('ticketChartCategory')) {
        var catMap = {};
        var priMap = {};
        var stMap = {};
        var moMap = {};
        scoped.forEach(function (t) {
          catMap[t.category] = (catMap[t.category] || 0) + 1;
          priMap[t.priority] = (priMap[t.priority] || 0) + 1;
          stMap[t.status] = (stMap[t.status] || 0) + 1;
          var m = (t.createdAt || '2026-12').slice(0, 7);
          moMap[m] = (moMap[m] || 0) + 1;
        });
        renderChart('ticketChartCategory', {
          type: 'bar',
          data: { labels: Object.keys(catMap), datasets: [{ label: 'Tickets', data: Object.values(catMap), backgroundColor: '#12B8AD', borderRadius: 5 }] },
          options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, scales: { x: { beginAtZero: true, ticks: { stepSize: 1 } } } }
        });
        renderChart('ticketChartPriority', {
          type: 'doughnut',
          data: { labels: Object.keys(priMap), datasets: [{ data: Object.values(priMap), backgroundColor: ['#EF4444', '#F59E0B', '#087EAA', '#10B981'] }] },
          options: { responsive: true, maintainAspectRatio: false }
        });
        renderChart('ticketChartStatus', {
          type: 'pie',
          data: { labels: Object.keys(stMap), datasets: [{ data: Object.values(stMap), backgroundColor: ['#071B32', '#087EAA', '#12B8AD', '#F59E0B', '#EF4444', '#10B981', '#64748B'] }] },
          options: { responsive: true, maintainAspectRatio: false }
        });
        var moLabels = Object.keys(moMap).sort();
        renderChart('ticketChartTrend', {
          type: 'line',
          data: { labels: moLabels, datasets: [{ label: 'Tickets Logged', data: moLabels.map(function (k) { return moMap[k]; }), borderColor: '#071B32', backgroundColor: 'rgba(18,184,173,0.18)', fill: true, tension: 0.3 }] },
          options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }
        });
      }

      // Filter table
      var q = document.getElementById('tkSearchInput') ? document.getElementById('tkSearchInput').value.toLowerCase() : '';
      var catF = document.getElementById('tkCatFilter') ? document.getElementById('tkCatFilter').value : '';
      var stF = document.getElementById('tkStatusFilter') ? document.getElementById('tkStatusFilter').value : '';
      var prF = document.getElementById('tkPriorityFilter') ? document.getElementById('tkPriorityFilter').value : '';

      var filtered = slaList.filter(function (x) {
        if (catF && x.t.category !== catF) return false;
        if (stF && x.t.status !== stF) return false;
        if (prF && x.t.priority !== prF) return false;
        if (q) {
          var hay = (x.t.id + ' ' + x.t.subject + ' ' + getInstName(data, x.t.institutionId) + ' ' + x.t.category).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });

      var tbody = document.getElementById('ticketTableBody');
      if (tbody) {
        tbody.innerHTML = filtered.length ? filtered.map(function (x) {
          var t = x.t;
          var sla = x.sla;
          var slaBadge = sla.breached
            ? '<span class="badge bg-danger"><i class="bi bi-exclamation-octagon me-1"></i>SLA Breached</span>'
            : (sla.isClosed ? '<span class="badge bg-success-subtle text-success">Met (' + formatHours(sla.elapsedHrs) + ')</span>' : '<span class="badge bg-info-subtle text-info-emphasis">' + formatHours(sla.remainingHrs) + ' left</span>');
          return '<tr class="' + (sla.breached ? 'table-danger' : '') + '">' +
            '<td class="fw-semibold text-navy">' + App.escapeHtml(t.id) + '</td>' +
            '<td><div class="fw-semibold">' + App.escapeHtml(t.subject) + '</div><small class="text-muted">' + (isAdmin ? App.escapeHtml(getInstName(data, t.institutionId)) + ' &bull; ' : '') + App.escapeHtml(t.category) + '</small></td>' +
            '<td>' + App.statusBadge(t.priority) + '</td>' +
            '<td>' + App.statusBadge(t.status) + '</td>' +
            '<td class="small text-nowrap">' + App.escapeHtml(t.assignedPerson || 'Unassigned') + '<div class="text-muted">' + App.escapeHtml(t.assignedDepartment || '-') + '</div></td>' +
            '<td class="small text-nowrap">' + slaBadge + '<div class="text-muted">Target: ' + sla.targetHrs + 'h</div></td>' +
            '<td class="text-end text-nowrap">' +
              '<button type="button" class="btn btn-xs btn-teal me-1 tk-open-btn" data-id="' + App.escapeHtml(t.id) + '"><i class="bi bi-chat-square-text me-1"></i>Manage / View</button>' +
              (isAdmin ? '<button type="button" class="btn btn-xs btn-outline-danger tk-del-btn" data-id="' + App.escapeHtml(t.id) + '"><i class="bi bi-trash"></i></button>' : '') +
            '</td>' +
          '</tr>';
        }).join('') : '<tr><td colspan="7" class="text-center text-muted py-4">No tickets match the filter.</td></tr>';

        tbody.querySelectorAll('.tk-open-btn').forEach(function (btn) {
          btn.onclick = function () { openTicketDetail(btn.getAttribute('data-id')); };
        });
        tbody.querySelectorAll('.tk-del-btn').forEach(function (btn) {
          btn.onclick = function () {
            var id = btn.getAttribute('data-id');
            App.confirmAction('Delete Ticket', 'Delete ticket ' + id + ' permanently?', function () {
              Storage.update(function (d) { d.tickets = (d.tickets || []).filter(function (x) { return x.id !== id; }); });
              App.showToast('Ticket deleted.', 'info');
              renderAll();
            });
          };
        });
      }
    }

    if (btnCreate) {
      btnCreate.onclick = function () {
        var instSel = document.getElementById('tkNewInstId');
        if (instSel) {
          var data = Storage.getData();
          instSel.innerHTML = (data.institutions || []).map(function (i) {
            return '<option value="' + App.escapeHtml(i.id) + '">' + App.escapeHtml(i.name) + '</option>';
          }).join('');
          if (!isAdmin) instSel.value = session.institutionId;
        }
        if (newModal) newModal.show();
      };
    }

    var createForm = document.getElementById('ticketCreateForm');
    if (createForm) {
      createForm.onsubmit = function (e) {
        e.preventDefault();
        var priority = document.getElementById('tkNewPriority').value;
        var slaMap = { Critical: 24, High: 48, Medium: 72, Low: 96 };
        var fileIn = document.getElementById('tkNewAttachment');
        var atts = [];
        if (fileIn && fileIn.files) {
          for (var i = 0; i < fileIn.files.length; i++) atts.push(fileIn.files[i].name);
        }
        var nowIso = new Date().toISOString().slice(0, 16);
        var instId = isAdmin && document.getElementById('tkNewInstId') ? document.getElementById('tkNewInstId').value : session.institutionId;
        Storage.update(function (d) {
          d.tickets = d.tickets || [];
          d.tickets.unshift({
            id: 'TKT-' + String(Math.floor(2000 + Math.random() * 7999)),
            institutionId: instId,
            category: document.getElementById('tkNewCategory').value,
            subject: document.getElementById('tkNewSubject').value.trim(),
            description: document.getElementById('tkNewDescription').value.trim(),
            priority: priority,
            status: 'Open',
            attachments: atts,
            assignedDepartment: 'Accreditation Support Desk',
            assignedPerson: '',
            createdAt: nowIso,
            assignedAt: '',
            firstResponseAt: '',
            updatedAt: nowIso,
            resolvedAt: '',
            slaHours: slaMap[priority] || 72,
            comments: [{ author: session.displayName, role: session.roleLabel, isInternal: false, text: 'Ticket submitted via portal.', date: nowIso.replace('T', ' ') }]
          });
        });
        createForm.reset();
        if (newModal) newModal.hide();
        App.showToast('Support ticket submitted.', 'success');
        renderAll();
      };
    }

    ['tkSearchInput', 'tkCatFilter', 'tkStatusFilter', 'tkPriorityFilter'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener(id === 'tkSearchInput' ? 'input' : 'change', renderAll);
    });

    renderAll();
  }

  // =========================================================================
  // 6. SUBSCRIPTION & MEMBERSHIP MANAGEMENT
  // =========================================================================
  function initSubscriptions(portalType) {
    var isAdmin = portalType === 'admin';
    var session = App.initShell({
      portalType: portalType,
      activePage: isAdmin ? 'subscriptions' : 'subscription',
      pageTitle: isAdmin ? 'Subscription & Membership Management' : 'Institution Subscription & Membership',
      breadcrumbs: [isAdmin ? 'Admin' : 'Institution', 'Subscriptions']
    });
    if (!session) return;

    var readOnlyCollege = !isAdmin && Auth.isReadOnly && Auth.isReadOnly();
    var subModalEl = document.getElementById('subRecordModal');
    var subModal = subModalEl ? new bootstrap.Modal(subModalEl) : null;
    var planModalEl = document.getElementById('subPlanModal');
    var planModal = planModalEl ? new bootstrap.Modal(planModalEl) : null;

    function getFilteredSubs(data) {
      var list = data.subscriptions || [];
      if (!isAdmin) {
        return list.filter(function (s) { return s.institutionId === session.institutionId; });
      }
      var q = document.getElementById('subSearchInput') ? document.getElementById('subSearchInput').value.toLowerCase() : '';
      var yr = document.getElementById('subFilterYear') ? document.getElementById('subFilterYear').value : '';
      var co = document.getElementById('subFilterCountry') ? document.getElementById('subFilterCountry').value.trim().toLowerCase() : '';
      var pl = document.getElementById('subFilterPlan') ? document.getElementById('subFilterPlan').value : '';
      var st = document.getElementById('subFilterStatus') ? document.getElementById('subFilterStatus').value : '';
      var dtF = document.getElementById('subFilterDateFrom') ? document.getElementById('subFilterDateFrom').value : '';
      var dtT = document.getElementById('subFilterDateTo') ? document.getElementById('subFilterDateTo').value : '';

      return list.filter(function (s) {
        if (yr && (s.startDate || '').slice(0, 4) !== yr) return false;
        if (co && (s.country || '').toLowerCase().indexOf(co) === -1) return false;
        if (pl && s.planId !== pl) return false;
        if (st && s.status !== st) return false;
        if (dtF && s.startDate < dtF) return false;
        if (dtT && s.startDate > dtT) return false;
        if (q && (s.institutionName + ' ' + s.institutionId + ' ' + s.planName).toLowerCase().indexOf(q) === -1) return false;
        return true;
      });
    }

    function openSubModal(subId) {
      var data = Storage.getData();
      var instSel = document.getElementById('subFormInstId');
      var planSel = document.getElementById('subFormPlanId');
      if (instSel) {
        instSel.innerHTML = (data.institutions || []).map(function (i) {
          return '<option value="' + App.escapeHtml(i.id) + '" data-country="' + App.escapeHtml(i.country || '') + '" data-name="' + App.escapeHtml(i.name) + '">' + App.escapeHtml(i.name + ' (' + (i.country || '') + ')') + '</option>';
        }).join('');
      }
      if (planSel) {
        planSel.innerHTML = (data.subscriptionPlans || []).filter(function (p) { return p.status === 'Active' || subId; }).map(function (p) {
          return '<option value="' + App.escapeHtml(p.id) + '" data-fee="' + p.annualFee + '" data-mtype="' + App.escapeHtml(p.membershipType) + '" data-months="' + (p.durationMonths || 12) + '">' + App.escapeHtml(p.name + ' (' + formatMoney(p.annualFee) + ')') + '</option>';
        }).join('');
      }
      var rec = subId ? (data.subscriptions || []).find(function (x) { return x.id === subId; }) : null;
      document.getElementById('subRecordModalTitle').textContent = rec ? 'Edit Subscription Record' : 'Create Institution Subscription';
      document.getElementById('subEditId').value = rec ? rec.id : '';
      if (instSel && rec) instSel.value = rec.institutionId;
      if (planSel && rec) planSel.value = rec.planId;
      document.getElementById('subStartDate').value = rec ? rec.startDate : new Date().toISOString().slice(0, 10);
      document.getElementById('subEndDate').value = rec ? rec.endDate : '2027-12-31';
      document.getElementById('subRenewalDate').value = rec ? rec.renewalDate : '2027-11-30';
      document.getElementById('subAmount').value = rec ? rec.amount : (planSel && planSel.selectedOptions[0] ? planSel.selectedOptions[0].getAttribute('data-fee') : 2500);
      document.getElementById('subPaymentStatus').value = rec ? rec.paymentStatus : 'Pending';
      document.getElementById('subStatus').value = rec ? rec.status : 'Pending Payment';

      if (planSel) {
        planSel.onchange = function () {
          var opt = planSel.selectedOptions[0];
          if (opt && !document.getElementById('subEditId').value) {
            document.getElementById('subAmount').value = opt.getAttribute('data-fee') || 2500;
          }
        };
      }
      if (subModal) subModal.show();
    }

    function openPlanModal(planId) {
      var data = Storage.getData();
      var p = planId ? (data.subscriptionPlans || []).find(function (x) { return x.id === planId; }) : null;
      document.getElementById('subPlanModalTitle').textContent = p ? 'Edit Subscription Plan' : 'Create Subscription Plan';
      document.getElementById('planEditId').value = p ? p.id : '';
      document.getElementById('planName').value = p ? p.name : '';
      document.getElementById('planType').value = p ? p.membershipType : 'Full Institutional';
      document.getElementById('planFee').value = p ? p.annualFee : 2500;
      document.getElementById('planMonths').value = p ? p.durationMonths : 12;
      document.getElementById('planStatus').value = p ? p.status : 'Active';
      document.getElementById('planFeatures').value = p ? p.features : '';
      if (planModal) planModal.show();
    }

    function recordPaymentAndRenew(subId, isRenewal) {
      App.confirmAction(isRenewal ? 'Renew Subscription' : 'Record Subscription Payment',
        (isRenewal ? 'Renew subscription ' : 'Confirm simulated payment & activate membership for ') + subId + '?',
        function () {
          var today = new Date().toISOString().slice(0, 10);
          Storage.update(function (d) {
            var s = (d.subscriptions || []).find(function (x) { return x.id === subId; });
            if (!s) return;
            s.paymentStatus = 'Paid';
            s.status = 'Active';
            if (isRenewal) {
              var baseEnd = new Date(s.endDate || today);
              baseEnd.setFullYear(baseEnd.getFullYear() + 1);
              s.endDate = baseEnd.toISOString().slice(0, 10);
              var ren = new Date(baseEnd);
              ren.setMonth(ren.getMonth() - 1);
              s.renewalDate = ren.toISOString().slice(0, 10);
            }
            s.history = s.history || [];
            s.history.push({ date: today, action: (isRenewal ? 'Renewed for 12 months & paid ' : 'Payment recorded & activated ') + formatMoney(s.amount) });

            var inst = (d.institutions || []).find(function (i) { return i.id === s.institutionId; });
            if (inst) inst.membershipStatus = 'Active Membership';

            if (d.finance && d.finance.revenues) {
              d.finance.revenues.unshift({
                id: 'REV-' + String(Math.floor(200 + Math.random() * 799)),
                institutionId: s.institutionId,
                institutionName: s.institutionName,
                category: isRenewal ? 'Renewal Revenue' : 'Subscription Revenue',
                financialYear: d.finance.activeFY || 'FY 2026-2027',
                date: today,
                amount: parseFloat(s.amount) || 0,
                method: 'Simulated Portal Payment',
                refNo: 'SUB-' + subId + '-' + Date.now().toString().slice(-4),
                status: 'Paid',
                remarks: (isRenewal ? 'Subscription renewal: ' : 'Membership payment: ') + s.planName
              });
            }
          });
          App.showToast(isRenewal ? 'Subscription renewed and activated.' : 'Subscription payment recorded & membership activated.', 'success');
          renderAll();
        }, 'btn-teal'
      );
    }

    function renderAll() {
      var data = Storage.getData();
      var subs = getFilteredSubs(data);
      var plans = data.subscriptionPlans || [];

      var planFilterSel = document.getElementById('subFilterPlan');
      if (planFilterSel && planFilterSel.options.length <= 1) {
        planFilterSel.innerHTML = '<option value="">All Plans</option>' + plans.map(function (p) {
          return '<option value="' + App.escapeHtml(p.id) + '">' + App.escapeHtml(p.name) + '</option>';
        }).join('');
      }

      // KPIs
      var kpiEl = document.getElementById('subKpiRow');
      if (kpiEl) {
        var newCnt = subs.filter(function (s) { return s.status === 'New' || s.status === 'Pending Payment'; }).length;
        var actCnt = subs.filter(function (s) { return s.status === 'Active'; }).length;
        var expCnt = subs.filter(function (s) { return s.status === 'Expired'; }).length;
        var renCnt = subs.filter(function (s) { return s.status === 'Renewal Due'; }).length;
        var revSum = subs.filter(function (s) { return s.paymentStatus === 'Paid'; }).reduce(function (a, s) { return a + (parseFloat(s.amount) || 0); }, 0);

        kpiEl.innerHTML =
          '<div class="col-6 col-md-4 col-xl-2"><div class="kpi-card"><div class="kpi-icon"><i class="bi bi-building-check"></i></div><div class="kpi-value">' + (isAdmin ? (data.institutions || []).length : subs.length) + '</div><div class="kpi-label">' + (isAdmin ? 'Total Institutions' : 'Your Records') + '</div></div></div>' +
          '<div class="col-6 col-md-4 col-xl-2"><div class="kpi-card"><div class="kpi-icon text-primary"><i class="bi bi-stars"></i></div><div class="kpi-value">' + newCnt + '</div><div class="kpi-label">New / Pending</div></div></div>' +
          '<div class="col-6 col-md-4 col-xl-2"><div class="kpi-card"><div class="kpi-icon text-success"><i class="bi bi-check-circle-fill"></i></div><div class="kpi-value">' + actCnt + '</div><div class="kpi-label">Active Subscriptions</div></div></div>' +
          '<div class="col-6 col-md-4 col-xl-2"><div class="kpi-card"><div class="kpi-icon text-danger"><i class="bi bi-x-circle-fill"></i></div><div class="kpi-value">' + expCnt + '</div><div class="kpi-label">Expired</div></div></div>' +
          '<div class="col-6 col-md-4 col-xl-2"><div class="kpi-card"><div class="kpi-icon text-warning"><i class="bi bi-bell-fill"></i></div><div class="kpi-value">' + renCnt + '</div><div class="kpi-label">Renewals Due</div></div></div>' +
          '<div class="col-6 col-md-4 col-xl-2"><div class="kpi-card"><div class="kpi-icon text-teal"><i class="bi bi-currency-dollar"></i></div><div class="kpi-value">' + formatMoney(revSum) + '</div><div class="kpi-label">Subscription Revenue</div></div></div>';
      }

      // 6 Admin Charts
      if (isAdmin && document.getElementById('subChartMonthlyAdd')) {
        var moMap = {};
        var yrAdd = {};
        var yrRev = {};
        var countryMap = {};
        var planMap = {};
        subs.forEach(function (s) {
          var ym = (s.startDate || '2026-01').slice(0, 7);
          var yy = (s.startDate || '2026').slice(0, 4);
          moMap[ym] = (moMap[ym] || 0) + 1;
          yrAdd[yy] = (yrAdd[yy] || 0) + 1;
          if (s.paymentStatus === 'Paid') yrRev[yy] = (yrRev[yy] || 0) + (parseFloat(s.amount) || 0);
          countryMap[s.country || 'Other'] = (countryMap[s.country || 'Other'] || 0) + 1;
          planMap[s.planName] = (planMap[s.planName] || 0) + 1;
        });
        var moKeys = Object.keys(moMap).sort();
        var yrKeys = Object.keys(yrAdd).sort();
        renderChart('subChartMonthlyAdd', {
          type: 'line',
          data: { labels: moKeys, datasets: [{ label: 'New Subscriptions', data: moKeys.map(function (k) { return moMap[k]; }), borderColor: '#12B8AD', backgroundColor: 'rgba(18,184,173,0.18)', fill: true, tension: 0.3 }] },
          options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }
        });
        renderChart('subChartYearlyAdd', {
          type: 'bar',
          data: { labels: yrKeys, datasets: [{ label: 'Institutions Added', data: yrKeys.map(function (k) { return yrAdd[k]; }), backgroundColor: '#071B32', borderRadius: 6 }] },
          options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }
        });
        renderChart('subChartRevenueYear', {
          type: 'bar',
          data: { labels: yrKeys, datasets: [{ label: 'Revenue (USD)', data: yrKeys.map(function (k) { return yrRev[k] || 0; }), backgroundColor: '#10B981', borderRadius: 6 }] },
          options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
        });
        var actCount = subs.filter(function (s) { return s.status === 'Active'; }).length;
        var expCount = subs.filter(function (s) { return s.status === 'Expired'; }).length;
        var otherCount = Math.max(0, subs.length - actCount - expCount);
        renderChart('subChartActiveExp', {
          type: 'doughnut',
          data: { labels: ['Active', 'Expired', 'Pending / Renewal Due'], datasets: [{ data: [actCount, expCount, otherCount], backgroundColor: ['#10B981', '#EF4444', '#F59E0B'] }] },
          options: { responsive: true, maintainAspectRatio: false }
        });
        renderChart('subChartCountry', {
          type: 'bar',
          data: { labels: Object.keys(countryMap), datasets: [{ label: 'Subscriptions', data: Object.values(countryMap), backgroundColor: '#087EAA', borderRadius: 5 }] },
          options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }
        });
        renderChart('subChartPlan', {
          type: 'pie',
          data: { labels: Object.keys(planMap), datasets: [{ data: Object.values(planMap), backgroundColor: ['#071B32', '#12B8AD', '#3B82F6', '#8B5CF6'] }] },
          options: { responsive: true, maintainAspectRatio: false }
        });
      }

      // Subscriptions Table
      var tbody = document.getElementById('subTableBody');
      if (tbody) {
        tbody.innerHTML = subs.length ? subs.map(function (s) {
          return '<tr>' +
            '<td class="fw-semibold text-navy">' + App.escapeHtml(s.id) + '</td>' +
            '<td><div class="fw-semibold">' + App.escapeHtml(s.institutionName) + '</div><small class="text-muted">' + App.escapeHtml(s.institutionId + ' • ' + (s.country || '')) + '</small></td>' +
            '<td><div>' + App.escapeHtml(s.planName) + '</div><small class="text-muted">' + App.escapeHtml(s.membershipType) + '</small></td>' +
            '<td class="small text-nowrap">' + App.escapeHtml(s.startDate + ' to ' + s.endDate) + '<div class="text-muted">Renew: ' + App.escapeHtml(s.renewalDate) + '</div></td>' +
            '<td class="fw-semibold">' + formatMoney(s.amount) + '<div>' + App.statusBadge(s.paymentStatus) + '</div></td>' +
            '<td>' + App.statusBadge(s.status) + '</td>' +
            '<td class="text-end text-nowrap">' +
              '<button type="button" class="btn btn-xs btn-outline-primary me-1 sub-hist-btn" data-id="' + App.escapeHtml(s.id) + '" title="History"><i class="bi bi-clock-history"></i></button>' +
              (!readOnlyCollege && s.paymentStatus !== 'Paid' ? '<button type="button" class="btn btn-xs btn-teal me-1 sub-pay-btn" data-id="' + App.escapeHtml(s.id) + '">Pay &amp; Activate</button>' : '') +
              (!readOnlyCollege && (s.status === 'Renewal Due' || s.status === 'Expired' || s.status === 'Active') ? '<button type="button" class="btn btn-xs btn-outline-teal me-1 sub-renew-btn" data-id="' + App.escapeHtml(s.id) + '">Renew</button>' : '') +
              (isAdmin ? '<button type="button" class="btn btn-xs btn-outline-secondary me-1 sub-edit-btn" data-id="' + App.escapeHtml(s.id) + '"><i class="bi bi-pencil"></i></button>' +
              '<button type="button" class="btn btn-xs btn-outline-danger sub-del-btn" data-id="' + App.escapeHtml(s.id) + '"><i class="bi bi-trash"></i></button>' : '') +
            '</td>' +
          '</tr>';
        }).join('') : '<tr><td colspan="7" class="text-center text-muted py-4">No subscription records match your filter.</td></tr>';

        tbody.querySelectorAll('.sub-hist-btn').forEach(function (btn) {
          btn.onclick = function () {
            var s = subs.find(function (x) { return x.id === btn.getAttribute('data-id'); });
            if (!s) return;
            var hHtml = (s.history || []).map(function (h) {
              return '<li class="list-group-item small d-flex justify-content-between"><span>' + App.escapeHtml(h.action) + '</span><span class="text-muted">' + App.escapeHtml(h.date) + '</span></li>';
            }).join('');
            App.openDetailModal('Subscription History — ' + s.institutionName, '<ul class="list-group">' + (hHtml || '<li class="list-group-item text-muted small">No history logged.</li>') + '</ul>');
          };
        });
        tbody.querySelectorAll('.sub-pay-btn').forEach(function (btn) {
          btn.onclick = function () { recordPaymentAndRenew(btn.getAttribute('data-id'), false); };
        });
        tbody.querySelectorAll('.sub-renew-btn').forEach(function (btn) {
          btn.onclick = function () { recordPaymentAndRenew(btn.getAttribute('data-id'), true); };
        });
        tbody.querySelectorAll('.sub-edit-btn').forEach(function (btn) {
          btn.onclick = function () { openSubModal(btn.getAttribute('data-id')); };
        });
        tbody.querySelectorAll('.sub-del-btn').forEach(function (btn) {
          btn.onclick = function () {
            var id = btn.getAttribute('data-id');
            App.confirmAction('Delete Subscription', 'Delete subscription record ' + id + '?', function () {
              Storage.update(function (d) { d.subscriptions = (d.subscriptions || []).filter(function (x) { return x.id !== id; }); });
              App.showToast('Subscription deleted.', 'info');
              renderAll();
            });
          };
        });
      }

      // Plans Cards / Table
      var plansBody = document.getElementById('subPlansGrid');
      if (plansBody) {
        plansBody.innerHTML = plans.map(function (p) {
          return '<div class="col-md-6 col-xl-3"><div class="enterprise-card h-100">' +
            '<div class="card-header d-flex justify-content-between align-items-center"><span>' + App.escapeHtml(p.name) + '</span>' + App.statusBadge(p.status) + '</div>' +
            '<div class="card-body d-flex flex-column justify-content-between">' +
              '<div>' +
                '<div class="fs-4 fw-bold text-navy mb-1">' + formatMoney(p.annualFee) + ' <small class="fs-6 text-muted fw-normal">/ ' + p.durationMonths + 'm</small></div>' +
                '<div class="small text-teal fw-semibold mb-2">' + App.escapeHtml(p.membershipType) + '</div>' +
                '<p class="small text-muted mb-3">' + App.escapeHtml(p.features) + '</p>' +
              '</div>' +
              (isAdmin ? '<div class="d-flex gap-2">' +
                '<button type="button" class="btn btn-xs btn-outline-primary flex-grow-1 plan-edit-btn" data-id="' + App.escapeHtml(p.id) + '">Edit</button>' +
                '<button type="button" class="btn btn-xs btn-outline-secondary plan-toggle-btn" data-id="' + App.escapeHtml(p.id) + '">' + (p.status === 'Active' ? 'Deactivate' : 'Activate') + '</button>' +
              '</div>' : (!readOnlyCollege ? '<button type="button" class="btn btn-xs btn-outline-teal w-100 col-req-plan" data-id="' + App.escapeHtml(p.id) + '">Subscribe / Upgrade (Sim)</button>' : '')) +
            '</div>' +
          '</div></div>';
        }).join('');

        plansBody.querySelectorAll('.plan-edit-btn').forEach(function (btn) {
          btn.onclick = function () { openPlanModal(btn.getAttribute('data-id')); };
        });
        plansBody.querySelectorAll('.plan-toggle-btn').forEach(function (btn) {
          btn.onclick = function () {
            var id = btn.getAttribute('data-id');
            Storage.update(function (d) {
              var p = (d.subscriptionPlans || []).find(function (x) { return x.id === id; });
              if (p) p.status = p.status === 'Active' ? 'Inactive' : 'Active';
            });
            App.showToast('Plan status updated.', 'success');
            renderAll();
          };
        });
        plansBody.querySelectorAll('.col-req-plan').forEach(function (btn) {
          btn.onclick = function () {
            var pid = btn.getAttribute('data-id');
            var p = plans.find(function (x) { return x.id === pid; });
            if (!p) return;
            App.confirmAction('Subscribe to Plan', 'Create new pending subscription for ' + p.name + ' (' + formatMoney(p.annualFee) + ')?', function () {
              var today = new Date().toISOString().slice(0, 10);
              var endDt = new Date();
              endDt.setMonth(endDt.getMonth() + (p.durationMonths || 12));
              Storage.update(function (d) {
                var inst = (d.institutions || []).find(function (i) { return i.id === session.institutionId; }) || { name: 'Institution', country: '' };
                d.subscriptions = d.subscriptions || [];
                d.subscriptions.unshift({
                  id: 'SUB-' + String(Math.floor(2000 + Math.random() * 7999)),
                  institutionId: session.institutionId,
                  institutionName: inst.name,
                  country: inst.country || '',
                  planId: p.id,
                  planName: p.name,
                  membershipType: p.membershipType,
                  startDate: today,
                  endDate: endDt.toISOString().slice(0, 10),
                  renewalDate: endDt.toISOString().slice(0, 10),
                  amount: p.annualFee,
                  paymentStatus: 'Pending',
                  status: 'Pending Payment',
                  history: [{ date: today, action: 'Institution selected ' + p.name }]
                });
              });
              App.showToast('Subscription record generated. Click "Pay & Activate" to settle.', 'success');
              renderAll();
            }, 'btn-teal');
          };
        });
      }
    }

    var btnNewSub = document.getElementById('btnOpenNewSubModal');
    if (btnNewSub) btnNewSub.onclick = function () { openSubModal(''); };
    var btnNewPlan = document.getElementById('btnOpenNewPlanModal');
    if (btnNewPlan) btnNewPlan.onclick = function () { openPlanModal(''); };

    var subForm = document.getElementById('subRecordForm');
    if (subForm) {
      subForm.onsubmit = function (e) {
        e.preventDefault();
        var editId = document.getElementById('subEditId').value;
        var instOpt = document.getElementById('subFormInstId').selectedOptions[0];
        var planOpt = document.getElementById('subFormPlanId').selectedOptions[0];
        var today = new Date().toISOString().slice(0, 10);
        Storage.update(function (d) {
          d.subscriptions = d.subscriptions || [];
          var payload = {
            id: editId || ('SUB-' + String(Math.floor(2000 + Math.random() * 7999))),
            institutionId: instOpt.value,
            institutionName: instOpt.getAttribute('data-name') || instOpt.textContent,
            country: instOpt.getAttribute('data-country') || '',
            planId: planOpt.value,
            planName: planOpt.textContent.split(' (')[0],
            membershipType: planOpt.getAttribute('data-mtype') || 'Institutional',
            startDate: document.getElementById('subStartDate').value,
            endDate: document.getElementById('subEndDate').value,
            renewalDate: document.getElementById('subRenewalDate').value,
            amount: parseFloat(document.getElementById('subAmount').value) || 0,
            paymentStatus: document.getElementById('subPaymentStatus').value,
            status: document.getElementById('subStatus').value
          };
          if (editId) {
            var existing = d.subscriptions.find(function (x) { return x.id === editId; });
            if (existing) Object.assign(existing, payload);
          } else {
            payload.history = [{ date: today, action: 'Subscription created by administrator (' + payload.planName + ')' }];
            d.subscriptions.unshift(payload);
          }
        });
        if (subModal) subModal.hide();
        App.showToast('Subscription record saved.', 'success');
        renderAll();
      };
    }

    var planForm = document.getElementById('subPlanForm');
    if (planForm) {
      planForm.onsubmit = function (e) {
        e.preventDefault();
        var editId = document.getElementById('planEditId').value;
        Storage.update(function (d) {
          d.subscriptionPlans = d.subscriptionPlans || [];
          var payload = {
            id: editId || ('PLAN-' + String(Math.floor(10 + Math.random() * 89))),
            name: document.getElementById('planName').value.trim(),
            membershipType: document.getElementById('planType').value.trim(),
            annualFee: parseFloat(document.getElementById('planFee').value) || 0,
            durationMonths: parseInt(document.getElementById('planMonths').value, 10) || 12,
            status: document.getElementById('planStatus').value,
            features: document.getElementById('planFeatures').value.trim()
          };
          if (editId) {
            var existing = d.subscriptionPlans.find(function (x) { return x.id === editId; });
            if (existing) Object.assign(existing, payload);
          } else {
            d.subscriptionPlans.push(payload);
          }
        });
        if (planModal) planModal.hide();
        App.showToast('Subscription plan saved.', 'success');
        renderAll();
      };
    }

    ['subSearchInput', 'subFilterYear', 'subFilterCountry', 'subFilterPlan', 'subFilterStatus', 'subFilterDateFrom', 'subFilterDateTo'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener(el.tagName === 'INPUT' && el.type === 'text' ? 'input' : 'change', renderAll);
    });
    var subCountryIn = document.getElementById('subFilterCountry');
    if (subCountryIn && App.initSearchableCountry) App.initSearchableCountry(subCountryIn, renderAll);

    renderAll();
  }

  // =========================================================================
  // 7. FINANCE & BUDGET MANAGEMENT
  // =========================================================================
  function initFinance() {
    var session = App.initShell({
      portalType: 'admin',
      activePage: 'finance',
      pageTitle: 'Finance, Budget & Reimbursement Management',
      breadcrumbs: ['Admin', 'Finance Management']
    });
    if (!session) return;

    var revModal = document.getElementById('finRevenueModal') ? new bootstrap.Modal(document.getElementById('finRevenueModal')) : null;
    var budModal = document.getElementById('finBudgetModal') ? new bootstrap.Modal(document.getElementById('finBudgetModal')) : null;
    var expModal = document.getElementById('finExpenseModal') ? new bootstrap.Modal(document.getElementById('finExpenseModal')) : null;
    var reimModal = document.getElementById('finReimbModal') ? new bootstrap.Modal(document.getElementById('finReimbModal')) : null;
    var fyModal = document.getElementById('finFyModal') ? new bootstrap.Modal(document.getElementById('finFyModal')) : null;

    var fyFilter = document.getElementById('finFilterFY');
    var dtFrom = document.getElementById('finDateFrom');
    var dtTo = document.getElementById('finDateTo');

    function populateFYSelects(data) {
      var fys = (data.finance && data.finance.financialYears) || ['FY 2025-2026', 'FY 2026-2027', 'FY 2027-2028'];
      var activeFy = (data.finance && data.finance.activeFY) || fys[1] || fys[0];
      if (fyFilter) {
        var prev = fyFilter.value;
        fyFilter.innerHTML = '<option value="">All Financial Years</option>' + fys.map(function (fy) {
          return '<option value="' + App.escapeHtml(fy) + '">' + App.escapeHtml(fy) + '</option>';
        }).join('');
        fyFilter.value = prev !== undefined && prev !== '' ? prev : activeFy;
      }
      ['revFY', 'budFY', 'expFY', 'reimFY'].forEach(function (id) {
        var sel = document.getElementById(id);
        if (sel) {
          sel.innerHTML = fys.map(function (fy) {
            return '<option value="' + App.escapeHtml(fy) + '" ' + (fy === activeFy ? 'selected' : '') + '>' + App.escapeHtml(fy) + '</option>';
          }).join('');
        }
      });
    }

    function matchesFilter(recFY, recDate) {
      var fy = fyFilter ? fyFilter.value : '';
      var f = dtFrom ? dtFrom.value : '';
      var t = dtTo ? dtTo.value : '';
      if (fy && recFY !== fy) return false;
      if (f && recDate && recDate < f) return false;
      if (t && recDate && recDate > t) return false;
      return true;
    }

    function renderAll() {
      var data = Storage.getData();
      var fin = data.finance || { financialYears: [], activeFY: 'FY 2026-2027', revenues: [], budgets: [], expenses: [], reimbursements: [] };
      populateFYSelects(data);

      var revenues = (fin.revenues || []).filter(function (r) { return matchesFilter(r.financialYear, r.date); });
      var budgets = (fin.budgets || []).filter(function (b) { return !fyFilter || !fyFilter.value || b.financialYear === fyFilter.value; });
      var expenses = (fin.expenses || []).filter(function (e) { return matchesFilter(e.financialYear, e.date); });
      var reims = (fin.reimbursements || []).filter(function (r) { return matchesFilter(r.financialYear, r.expenseDate); });

      // Calculate Actual Expense per Budget Head dynamically
      var budgetRows = budgets.map(function (b) {
        var cap = parseFloat(b.revised) > 0 ? parseFloat(b.revised) : parseFloat(b.allocated) || 0;
        var actualExp = (fin.expenses || []).filter(function (e) {
          return e.financialYear === b.financialYear && e.head === b.head && e.workflowStatus !== 'Rejected';
        }).reduce(function (s, e) { return s + (parseFloat(e.amount) || 0); }, 0);
        var avail = cap - actualExp;
        var pct = cap > 0 ? Math.round((actualExp / cap) * 100) : 0;
        return { b: b, cap: cap, actual: actualExp, available: avail, pct: pct };
      });

      // 10 KPIs
      var totalRev = revenues.filter(function (r) { return r.status === 'Paid'; }).reduce(function (s, r) { return s + (parseFloat(r.amount) || 0); }, 0);
      var subRev = revenues.filter(function (r) { return r.status === 'Paid' && (r.category === 'Subscription Revenue' || r.category === 'Membership Revenue'); }).reduce(function (s, r) { return s + (parseFloat(r.amount) || 0); }, 0);
      var inspRev = revenues.filter(function (r) { return r.status === 'Paid' && r.category === 'Inspection Revenue'; }).reduce(function (s, r) { return s + (parseFloat(r.amount) || 0); }, 0);
      var totalExp = expenses.filter(function (e) { return e.workflowStatus !== 'Rejected'; }).reduce(function (s, e) { return s + (parseFloat(e.amount) || 0); }, 0);
      var totalBud = budgetRows.reduce(function (s, x) { return s + x.cap; }, 0);
      var budUtil = budgetRows.reduce(function (s, x) { return s + x.actual; }, 0);
      var budAvail = totalBud - budUtil;
      var pendReim = reims.filter(function (r) { return r.approvalStatus === 'Submitted' || r.approvalStatus === 'Verification'; }).reduce(function (s, r) { return s + (parseFloat(r.claimedAmount) || 0); }, 0);
      var appReim = reims.filter(function (r) { return r.approvalStatus === 'Approved' || r.paymentStatus === 'Paid'; }).reduce(function (s, r) { return s + (parseFloat(r.approvedAmount) || parseFloat(r.claimedAmount) || 0); }, 0);
      var netOp = totalRev - (totalExp + appReim);

      var kpiEl = document.getElementById('finKpiRow');
      if (kpiEl) {
        kpiEl.innerHTML =
          '<div class="col-6 col-md-4 col-xl-2"><div class="kpi-card"><div class="kpi-icon text-success"><i class="bi bi-cash-stack"></i></div><div class="kpi-value">' + formatMoney(totalRev) + '</div><div class="kpi-label">Total Revenue (Paid)</div></div></div>' +
          '<div class="col-6 col-md-4 col-xl-2"><div class="kpi-card"><div class="kpi-icon text-teal"><i class="bi bi-award"></i></div><div class="kpi-value">' + formatMoney(subRev) + '</div><div class="kpi-label">Subscription Revenue</div></div></div>' +
          '<div class="col-6 col-md-4 col-xl-2"><div class="kpi-card"><div class="kpi-icon text-info"><i class="bi bi-camera-video"></i></div><div class="kpi-value">' + formatMoney(inspRev) + '</div><div class="kpi-label">Inspection Revenue</div></div></div>' +
          '<div class="col-6 col-md-4 col-xl-2"><div class="kpi-card"><div class="kpi-icon text-danger"><i class="bi bi-receipt"></i></div><div class="kpi-value">' + formatMoney(totalExp) + '</div><div class="kpi-label">Total Expenses</div></div></div>' +
          '<div class="col-6 col-md-4 col-xl-2"><div class="kpi-card"><div class="kpi-icon"><i class="bi bi-piggy-bank"></i></div><div class="kpi-value">' + formatMoney(totalBud) + '</div><div class="kpi-label">Total Budget</div></div></div>' +
          '<div class="col-6 col-md-4 col-xl-2"><div class="kpi-card"><div class="kpi-icon text-warning"><i class="bi bi-graph-up"></i></div><div class="kpi-value">' + formatMoney(budUtil) + '</div><div class="kpi-label">Budget Utilized</div></div></div>' +
          '<div class="col-6 col-md-4 col-xl-2"><div class="kpi-card"><div class="kpi-icon text-primary"><i class="bi bi-wallet2"></i></div><div class="kpi-value">' + formatMoney(budAvail) + '</div><div class="kpi-label">Available Budget</div></div></div>' +
          '<div class="col-6 col-md-4 col-xl-2"><div class="kpi-card"><div class="kpi-icon text-warning"><i class="bi bi-hourglass-split"></i></div><div class="kpi-value">' + formatMoney(pendReim) + '</div><div class="kpi-label">Pending Reimb.</div></div></div>' +
          '<div class="col-6 col-md-4 col-xl-2"><div class="kpi-card"><div class="kpi-icon text-success"><i class="bi bi-check2-all"></i></div><div class="kpi-value">' + formatMoney(appReim) + '</div><div class="kpi-label">Approved Reimb.</div></div></div>' +
          '<div class="col-6 col-md-4 col-xl-2"><div class="kpi-card"><div class="kpi-icon ' + (netOp >= 0 ? 'text-success' : 'text-danger') + '"><i class="bi bi-calculator"></i></div><div class="kpi-value">' + formatMoney(netOp) + '</div><div class="kpi-label">Net Operating Balance</div></div></div>';
      }

      // 7 Dynamic Charts
      if (document.getElementById('finChartRevExpFY')) {
        var fysAll = fin.financialYears || ['FY 2025-2026', 'FY 2026-2027', 'FY 2027-2028'];
        renderChart('finChartRevExpFY', {
          type: 'bar',
          data: {
            labels: fysAll,
            datasets: [
              { label: 'Revenue (USD)', data: fysAll.map(function (fy) { return (fin.revenues || []).filter(function (r) { return r.financialYear === fy; }).reduce(function (s, r) { return s + (parseFloat(r.amount) || 0); }, 0); }), backgroundColor: '#12B8AD', borderRadius: 6 },
              { label: 'Expenses (USD)', data: fysAll.map(function (fy) { return (fin.expenses || []).filter(function (e) { return e.financialYear === fy && e.workflowStatus !== 'Rejected'; }).reduce(function (s, e) { return s + (parseFloat(e.amount) || 0); }, 0); }), backgroundColor: '#071B32', borderRadius: 6 }
            ]
          },
          options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
        });

        var moRev = {};
        revenues.forEach(function (r) { var k = (r.date || '2026-01').slice(0, 7); moRev[k] = (moRev[k] || 0) + (parseFloat(r.amount) || 0); });
        var mrKeys = Object.keys(moRev).sort();
        renderChart('finChartMonthlyRev', {
          type: 'line',
          data: { labels: mrKeys, datasets: [{ label: 'Monthly Revenue', data: mrKeys.map(function (k) { return moRev[k]; }), borderColor: '#10B981', backgroundColor: 'rgba(16,185,129,0.16)', fill: true, tension: 0.3 }] },
          options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
        });

        var moExp = {};
        expenses.forEach(function (e) { var k = (e.date || '2026-01').slice(0, 7); moExp[k] = (moExp[k] || 0) + (parseFloat(e.amount) || 0); });
        var meKeys = Object.keys(moExp).sort();
        renderChart('finChartMonthlyExp', {
          type: 'line',
          data: { labels: meKeys, datasets: [{ label: 'Monthly Expense', data: meKeys.map(function (k) { return moExp[k]; }), borderColor: '#EF4444', backgroundColor: 'rgba(239,68,68,0.14)', fill: true, tension: 0.3 }] },
          options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
        });

        renderChart('finChartBudHead', {
          type: 'doughnut',
          data: { labels: budgetRows.map(function (x) { return x.b.head; }), datasets: [{ data: budgetRows.map(function (x) { return x.cap; }), backgroundColor: ['#071B32', '#12B8AD', '#087EAA', '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#64748B', '#14B8A6'] }] },
          options: { responsive: true, maintainAspectRatio: false }
        });

        renderChart('finChartBudVsActual', {
          type: 'bar',
          data: {
            labels: budgetRows.map(function (x) { return x.b.head; }),
            datasets: [
              { label: 'Revised / Allocated Budget', data: budgetRows.map(function (x) { return x.cap; }), backgroundColor: '#087EAA', borderRadius: 4 },
              { label: 'Actual Expense', data: budgetRows.map(function (x) { return x.actual; }), backgroundColor: '#F59E0B', borderRadius: 4 }
            ]
          },
          options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
        });

        var revCat = {};
        revenues.forEach(function (r) { revCat[r.category] = (revCat[r.category] || 0) + (parseFloat(r.amount) || 0); });
        renderChart('finChartRevCat', {
          type: 'pie',
          data: { labels: Object.keys(revCat), datasets: [{ data: Object.values(revCat), backgroundColor: ['#12B8AD', '#071B32', '#10B981', '#087EAA', '#F59E0B', '#64748B'] }] },
          options: { responsive: true, maintainAspectRatio: false }
        });

        var reimSt = {};
        reims.forEach(function (r) { var k = r.paymentStatus === 'Paid' ? 'Paid' : r.approvalStatus; reimSt[k] = (reimSt[k] || 0) + 1; });
        renderChart('finChartReimStatus', {
          type: 'doughnut',
          data: { labels: Object.keys(reimSt), datasets: [{ data: Object.values(reimSt), backgroundColor: ['#F59E0B', '#087EAA', '#10B981', '#EF4444', '#64748B'] }] },
          options: { responsive: true, maintainAspectRatio: false }
        });
      }

      // A. Revenue Table
      var revBody = document.getElementById('finRevenueBody');
      if (revBody) {
        revBody.innerHTML = revenues.length ? revenues.map(function (r) {
          return '<tr>' +
            '<td class="fw-semibold text-navy">' + App.escapeHtml(r.id) + '</td>' +
            '<td>' + App.escapeHtml(r.institutionName) + '<div class="small text-muted">' + App.escapeHtml(r.financialYear) + '</div></td>' +
            '<td>' + App.escapeHtml(r.category) + '</td>' +
            '<td class="text-nowrap small">' + App.escapeHtml(r.date) + '<div class="text-muted">' + App.escapeHtml(r.method + ' / ' + r.refNo) + '</div></td>' +
            '<td class="fw-bold text-success">' + formatMoney(r.amount) + '</td>' +
            '<td>' + App.statusBadge(r.status) + '</td>' +
            '<td class="text-end text-nowrap">' +
              '<button type="button" class="btn btn-xs btn-outline-primary me-1 fin-rev-edit" data-id="' + App.escapeHtml(r.id) + '"><i class="bi bi-pencil"></i></button>' +
              '<button type="button" class="btn btn-xs btn-outline-danger fin-rev-del" data-id="' + App.escapeHtml(r.id) + '"><i class="bi bi-trash"></i></button>' +
            '</td>' +
          '</tr>';
        }).join('') : '<tr><td colspan="7" class="text-center text-muted py-4">No revenue records for this period.</td></tr>';

        revBody.querySelectorAll('.fin-rev-edit').forEach(function (btn) {
          btn.onclick = function () { openRevenueModal(btn.getAttribute('data-id')); };
        });
        revBody.querySelectorAll('.fin-rev-del').forEach(function (btn) {
          btn.onclick = function () {
            var id = btn.getAttribute('data-id');
            App.confirmAction('Delete Revenue Entry', 'Delete transaction ' + id + '?', function () {
              Storage.update(function (d) { d.finance.revenues = (d.finance.revenues || []).filter(function (x) { return x.id !== id; }); });
              App.showToast('Revenue record removed.', 'info');
              renderAll();
            });
          };
        });
      }

      // B. Budget Table
      var budBody = document.getElementById('finBudgetBody');
      if (budBody) {
        budBody.innerHTML = budgetRows.length ? budgetRows.map(function (x) {
          var b = x.b;
          var barClass = x.pct > 95 ? 'bg-danger' : x.pct > 75 ? 'bg-warning' : 'bg-teal';
          return '<tr>' +
            '<td class="fw-semibold">' + App.escapeHtml(b.head) + '<div class="small text-muted">' + App.escapeHtml(b.financialYear) + '</div></td>' +
            '<td>' + formatMoney(b.allocated) + '</td>' +
            '<td class="fw-semibold">' + formatMoney(b.revised) + '</td>' +
            '<td class="text-danger fw-semibold">' + formatMoney(x.actual) + '</td>' +
            '<td class="' + (x.available >= 0 ? 'text-success' : 'text-danger') + ' fw-semibold">' + formatMoney(x.available) + '</td>' +
            '<td style="min-width:140px"><div class="d-flex justify-content-between small mb-1"><span>' + x.pct + '%</span></div><div class="progress" style="height:6px;"><div class="progress-bar ' + barClass + '" style="width:' + Math.min(100, x.pct) + '%"></div></div></td>' +
            '<td class="text-end text-nowrap">' +
              '<button type="button" class="btn btn-xs btn-outline-primary me-1 fin-bud-edit" data-id="' + App.escapeHtml(b.id) + '"><i class="bi bi-pencil"></i></button>' +
              '<button type="button" class="btn btn-xs btn-outline-danger fin-bud-del" data-id="' + App.escapeHtml(b.id) + '"><i class="bi bi-trash"></i></button>' +
            '</td>' +
          '</tr>';
        }).join('') : '<tr><td colspan="7" class="text-center text-muted py-4">No budgets allocated for this financial year.</td></tr>';

        budBody.querySelectorAll('.fin-bud-edit').forEach(function (btn) {
          btn.onclick = function () { openBudgetModal(btn.getAttribute('data-id')); };
        });
        budBody.querySelectorAll('.fin-bud-del').forEach(function (btn) {
          btn.onclick = function () {
            var id = btn.getAttribute('data-id');
            App.confirmAction('Delete Budget Head', 'Remove budget allocation ' + id + '?', function () {
              Storage.update(function (d) { d.finance.budgets = (d.finance.budgets || []).filter(function (x) { return x.id !== id; }); });
              App.showToast('Budget allocation removed.', 'info');
              renderAll();
            });
          };
        });
      }

      // C. Expenses Table
      var expBody = document.getElementById('finExpenseBody');
      if (expBody) {
        expBody.innerHTML = expenses.length ? expenses.map(function (e) {
          var nextBtn = '';
          if (e.workflowStatus === 'Draft' || e.workflowStatus === 'Submitted' || e.workflowStatus === 'Under Review') {
            nextBtn = '<button type="button" class="btn btn-xs btn-outline-success me-1 fin-exp-act" data-act="Approved" data-id="' + App.escapeHtml(e.id) + '">Approve</button>' +
                      '<button type="button" class="btn btn-xs btn-outline-danger me-1 fin-exp-act" data-act="Rejected" data-id="' + App.escapeHtml(e.id) + '">Reject</button>';
          } else if (e.workflowStatus === 'Approved') {
            nextBtn = '<button type="button" class="btn btn-xs btn-teal me-1 fin-exp-act" data-act="Paid" data-id="' + App.escapeHtml(e.id) + '">Mark Paid</button>';
          }
          return '<tr>' +
            '<td class="fw-semibold text-navy">' + App.escapeHtml(e.id) + '</td>' +
            '<td><div class="fw-semibold">' + App.escapeHtml(e.head) + '</div><small class="text-muted">' + App.escapeHtml(e.description) + '</small></td>' +
            '<td class="small">' + App.escapeHtml(e.date) + '<div class="text-muted">' + App.escapeHtml(e.financialYear) + '</div></td>' +
            '<td class="small">' + App.escapeHtml(e.requestedBy) + '<div class="text-muted">App: ' + App.escapeHtml(e.approvedBy || '-') + '</div></td>' +
            '<td class="fw-bold">' + formatMoney(e.amount) + '</td>' +
            '<td>' + App.statusBadge(e.workflowStatus) + '<div class="small mt-1">' + App.statusBadge(e.paymentStatus) + '</div></td>' +
            '<td class="text-end text-nowrap">' + nextBtn +
              '<button type="button" class="btn btn-xs btn-outline-primary me-1 fin-exp-edit" data-id="' + App.escapeHtml(e.id) + '"><i class="bi bi-pencil"></i></button>' +
              '<button type="button" class="btn btn-xs btn-outline-danger fin-exp-del" data-id="' + App.escapeHtml(e.id) + '"><i class="bi bi-trash"></i></button>' +
            '</td>' +
          '</tr>';
        }).join('') : '<tr><td colspan="7" class="text-center text-muted py-4">No expenses found.</td></tr>';

        expBody.querySelectorAll('.fin-exp-act').forEach(function (btn) {
          btn.onclick = function () {
            var id = btn.getAttribute('data-id');
            var act = btn.getAttribute('data-act');
            App.confirmAction('Expense Workflow Action', 'Transition expense ' + id + ' to ' + act + '?', function () {
              Storage.update(function (d) {
                var e = (d.finance.expenses || []).find(function (x) { return x.id === id; });
                if (e) {
                  e.workflowStatus = act;
                  if (act === 'Approved') e.approvedBy = session.displayName;
                  if (act === 'Paid') e.paymentStatus = 'Paid';
                }
              });
              App.showToast('Expense updated to ' + act + '.', 'success');
              renderAll();
            }, act === 'Rejected' ? 'btn-danger' : 'btn-teal');
          };
        });
        expBody.querySelectorAll('.fin-exp-edit').forEach(function (btn) {
          btn.onclick = function () { openExpenseModal(btn.getAttribute('data-id')); };
        });
        expBody.querySelectorAll('.fin-exp-del').forEach(function (btn) {
          btn.onclick = function () {
            var id = btn.getAttribute('data-id');
            App.confirmAction('Delete Expense', 'Delete expense ' + id + '?', function () {
              Storage.update(function (d) { d.finance.expenses = (d.finance.expenses || []).filter(function (x) { return x.id !== id; }); });
              App.showToast('Expense deleted.', 'info');
              renderAll();
            });
          };
        });
      }

      // D. Reimbursements Table
      var reimBody = document.getElementById('finReimbBody');
      if (reimBody) {
        reimBody.innerHTML = reims.length ? reims.map(function (r) {
          var nextBtn = '';
          if (r.approvalStatus === 'Submitted' || r.approvalStatus === 'Verification') {
            nextBtn = '<button type="button" class="btn btn-xs btn-outline-success me-1 fin-reim-act" data-act="Approved" data-id="' + App.escapeHtml(r.id) + '">Approve</button>' +
                      '<button type="button" class="btn btn-xs btn-outline-danger me-1 fin-reim-act" data-act="Rejected" data-id="' + App.escapeHtml(r.id) + '">Reject</button>';
          } else if (r.approvalStatus === 'Approved' && r.paymentStatus !== 'Paid') {
            nextBtn = '<button type="button" class="btn btn-xs btn-teal me-1 fin-reim-act" data-act="Paid" data-id="' + App.escapeHtml(r.id) + '">Settle Paid</button>';
          }
          return '<tr>' +
            '<td class="fw-semibold text-navy">' + App.escapeHtml(r.id) + '</td>' +
            '<td><div class="fw-semibold">' + App.escapeHtml(r.applicantName) + '</div><small class="text-muted">' + App.escapeHtml(r.applicantType + ' • ' + r.refLabel) + '</small></td>' +
            '<td>' + App.escapeHtml(r.category) + '<div class="small text-muted">' + App.escapeHtml(r.expenseDate + ' (' + (r.billsRef || 'No bill') + ')') + '</div></td>' +
            '<td class="small">Claimed: <strong>' + formatMoney(r.claimedAmount) + '</strong><div class="text-success">Approved: ' + formatMoney(r.approvedAmount) + '</div></td>' +
            '<td>' + App.statusBadge(r.approvalStatus) + '<div class="small mt-1">' + App.statusBadge(r.paymentStatus) + '</div></td>' +
            '<td class="text-end text-nowrap">' + nextBtn +
              '<button type="button" class="btn btn-xs btn-outline-primary me-1 fin-reim-edit" data-id="' + App.escapeHtml(r.id) + '"><i class="bi bi-pencil"></i></button>' +
              '<button type="button" class="btn btn-xs btn-outline-danger fin-reim-del" data-id="' + App.escapeHtml(r.id) + '"><i class="bi bi-trash"></i></button>' +
            '</td>' +
          '</tr>';
        }).join('') : '<tr><td colspan="6" class="text-center text-muted py-4">No reimbursements found.</td></tr>';

        reimBody.querySelectorAll('.fin-reim-act').forEach(function (btn) {
          btn.onclick = function () {
            var id = btn.getAttribute('data-id');
            var act = btn.getAttribute('data-act');
            App.confirmAction('Reimbursement Action', 'Mark reimbursement ' + id + ' as ' + act + '?', function () {
              Storage.update(function (d) {
                var r = (d.finance.reimbursements || []).find(function (x) { return x.id === id; });
                if (r) {
                  if (act === 'Paid') {
                    r.paymentStatus = 'Paid';
                  } else {
                    r.approvalStatus = act;
                    if (act === 'Approved' && !r.approvedAmount) r.approvedAmount = r.claimedAmount;
                  }
                }
              });
              App.showToast('Reimbursement updated to ' + act + '.', 'success');
              renderAll();
            }, act === 'Rejected' ? 'btn-danger' : 'btn-teal');
          };
        });
        reimBody.querySelectorAll('.fin-reim-edit').forEach(function (btn) {
          btn.onclick = function () { openReimbModal(btn.getAttribute('data-id')); };
        });
        reimBody.querySelectorAll('.fin-reim-del').forEach(function (btn) {
          btn.onclick = function () {
            var id = btn.getAttribute('data-id');
            App.confirmAction('Delete Reimbursement', 'Delete reimbursement claim ' + id + '?', function () {
              Storage.update(function (d) { d.finance.reimbursements = (d.finance.reimbursements || []).filter(function (x) { return x.id !== id; }); });
              App.showToast('Reimbursement deleted.', 'info');
              renderAll();
            });
          };
        });
      }

      // Financial Years list in modal
      var fyListEl = document.getElementById('finFyList');
      if (fyListEl) {
        fyListEl.innerHTML = (fin.financialYears || []).map(function (fy) {
          return '<div class="d-flex justify-content-between align-items-center border-bottom py-2">' +
            '<span class="fw-semibold small">' + App.escapeHtml(fy) + (fin.activeFY === fy ? ' <span class="badge bg-teal text-white">Active Default</span>' : '') + '</span>' +
            '<button type="button" class="btn btn-xs btn-outline-primary fin-set-active-fy" data-fy="' + App.escapeHtml(fy) + '">Set Active</button>' +
          '</div>';
        }).join('');
        fyListEl.querySelectorAll('.fin-set-active-fy').forEach(function (btn) {
          btn.onclick = function () {
            var fy = btn.getAttribute('data-fy');
            Storage.update(function (d) { d.finance.activeFY = fy; });
            if (fyFilter) fyFilter.value = fy;
            App.showToast('Default Financial Year set to ' + fy, 'success');
            renderAll();
          };
        });
      }
    }

    function openRevenueModal(id) {
      var data = Storage.getData();
      populateFYSelects(data);
      var instSel = document.getElementById('revInstId');
      if (instSel) {
        instSel.innerHTML = '<option value="">External / Other</option>' + (data.institutions || []).map(function (i) {
          return '<option value="' + App.escapeHtml(i.id) + '" data-name="' + App.escapeHtml(i.name) + '">' + App.escapeHtml(i.name) + '</option>';
        }).join('');
      }
      var r = id ? (data.finance.revenues || []).find(function (x) { return x.id === id; }) : null;
      document.getElementById('revEditId').value = r ? r.id : '';
      if (instSel && r) instSel.value = r.institutionId || '';
      document.getElementById('revCategory').value = r ? r.category : 'Subscription Revenue';
      document.getElementById('revFY').value = r ? r.financialYear : data.finance.activeFY;
      document.getElementById('revDate').value = r ? r.date : new Date().toISOString().slice(0, 10);
      document.getElementById('revAmount').value = r ? r.amount : 2500;
      document.getElementById('revMethod').value = r ? r.method : 'Wire Transfer';
      document.getElementById('revRefNo').value = r ? r.refNo : ('REF-' + Date.now().toString().slice(-6));
      document.getElementById('revStatus').value = r ? r.status : 'Paid';
      document.getElementById('revRemarks').value = r ? (r.remarks || '') : '';
      if (revModal) revModal.show();
    }

    function openBudgetModal(id) {
      var data = Storage.getData();
      populateFYSelects(data);
      var b = id ? (data.finance.budgets || []).find(function (x) { return x.id === id; }) : null;
      document.getElementById('budEditId').value = b ? b.id : '';
      document.getElementById('budFY').value = b ? b.financialYear : data.finance.activeFY;
      document.getElementById('budHead').value = b ? b.head : 'Administration';
      document.getElementById('budAllocated').value = b ? b.allocated : 15000;
      document.getElementById('budRevised').value = b ? b.revised : 15000;
      if (budModal) budModal.show();
    }

    function openExpenseModal(id) {
      var data = Storage.getData();
      populateFYSelects(data);
      var e = id ? (data.finance.expenses || []).find(function (x) { return x.id === id; }) : null;
      document.getElementById('expEditId').value = e ? e.id : '';
      document.getElementById('expFY').value = e ? e.financialYear : data.finance.activeFY;
      document.getElementById('expDate').value = e ? e.date : new Date().toISOString().slice(0, 10);
      document.getElementById('expHead').value = e ? e.head : 'Administration';
      document.getElementById('expDescription').value = e ? e.description : '';
      document.getElementById('expAmount').value = e ? e.amount : 1000;
      document.getElementById('expRequestedBy').value = e ? e.requestedBy : session.displayName;
      document.getElementById('expWorkflowStatus').value = e ? e.workflowStatus : 'Submitted';
      document.getElementById('expPaymentStatus').value = e ? e.paymentStatus : 'Pending';
      document.getElementById('expDocRef').value = e ? (e.docRef || '') : '';
      document.getElementById('expRemarks').value = e ? (e.remarks || '') : '';
      if (expModal) expModal.show();
    }

    function openReimbModal(id) {
      var data = Storage.getData();
      populateFYSelects(data);
      var r = id ? (data.finance.reimbursements || []).find(function (x) { return x.id === id; }) : null;
      document.getElementById('reimEditId').value = r ? r.id : '';
      document.getElementById('reimApplicantName').value = r ? r.applicantName : '';
      document.getElementById('reimApplicantType').value = r ? r.applicantType : 'Panel Member';
      document.getElementById('reimRefLabel').value = r ? r.refLabel : '';
      document.getElementById('reimCategory').value = r ? r.category : 'Travel & Accommodation';
      document.getElementById('reimFY').value = r ? r.financialYear : data.finance.activeFY;
      document.getElementById('reimExpenseDate').value = r ? r.expenseDate : new Date().toISOString().slice(0, 10);
      document.getElementById('reimClaimed').value = r ? r.claimedAmount : 500;
      document.getElementById('reimApproved').value = r ? r.approvedAmount : 500;
      document.getElementById('reimBillsRef').value = r ? (r.billsRef || '') : '';
      document.getElementById('reimApprovalStatus').value = r ? r.approvalStatus : 'Submitted';
      document.getElementById('reimPaymentStatus').value = r ? r.paymentStatus : 'Pending';
      if (reimModal) reimModal.show();
    }

    if (document.getElementById('btnFinNewRev')) document.getElementById('btnFinNewRev').onclick = function () { openRevenueModal(''); };
    if (document.getElementById('btnFinNewBudget')) document.getElementById('btnFinNewBudget').onclick = function () { openBudgetModal(''); };
    if (document.getElementById('btnFinNewExpense')) document.getElementById('btnFinNewExpense').onclick = function () { openExpenseModal(''); };
    if (document.getElementById('btnFinNewReimb')) document.getElementById('btnFinNewReimb').onclick = function () { openReimbModal(''); };
    if (document.getElementById('btnFinManageFY') && fyModal) document.getElementById('btnFinManageFY').onclick = function () { fyModal.show(); };

    var revForm = document.getElementById('finRevenueForm');
    if (revForm) {
      revForm.onsubmit = function (e) {
        e.preventDefault();
        var editId = document.getElementById('revEditId').value;
        var opt = document.getElementById('revInstId').selectedOptions[0];
        Storage.update(function (d) {
          var payload = {
            id: editId || ('REV-' + String(Math.floor(200 + Math.random() * 799))),
            institutionId: opt ? opt.value : '',
            institutionName: opt && opt.getAttribute('data-name') ? opt.getAttribute('data-name') : 'External Source',
            category: document.getElementById('revCategory').value,
            financialYear: document.getElementById('revFY').value,
            date: document.getElementById('revDate').value,
            amount: parseFloat(document.getElementById('revAmount').value) || 0,
            method: document.getElementById('revMethod').value.trim(),
            refNo: document.getElementById('revRefNo').value.trim(),
            status: document.getElementById('revStatus').value,
            remarks: document.getElementById('revRemarks').value.trim()
          };
          if (editId) {
            var idx = d.finance.revenues.findIndex(function (x) { return x.id === editId; });
            if (idx !== -1) d.finance.revenues[idx] = payload;
          } else {
            d.finance.revenues.unshift(payload);
          }
        });
        if (revModal) revModal.hide();
        App.showToast('Revenue transaction saved.', 'success');
        renderAll();
      };
    }

    var budForm = document.getElementById('finBudgetForm');
    if (budForm) {
      budForm.onsubmit = function (e) {
        e.preventDefault();
        var editId = document.getElementById('budEditId').value;
        Storage.update(function (d) {
          var payload = {
            id: editId || ('BUD-' + String(Math.floor(20 + Math.random() * 79))),
            financialYear: document.getElementById('budFY').value,
            head: document.getElementById('budHead').value,
            allocated: parseFloat(document.getElementById('budAllocated').value) || 0,
            revised: parseFloat(document.getElementById('budRevised').value) || 0
          };
          if (editId) {
            var idx = d.finance.budgets.findIndex(function (x) { return x.id === editId; });
            if (idx !== -1) d.finance.budgets[idx] = payload;
          } else {
            d.finance.budgets.push(payload);
          }
        });
        if (budModal) budModal.hide();
        App.showToast('Budget head saved.', 'success');
        renderAll();
      };
    }

    var expForm = document.getElementById('finExpenseForm');
    if (expForm) {
      expForm.onsubmit = function (e) {
        e.preventDefault();
        var editId = document.getElementById('expEditId').value;
        Storage.update(function (d) {
          var wf = document.getElementById('expWorkflowStatus').value;
          var payload = {
            id: editId || ('EXP-' + String(Math.floor(200 + Math.random() * 799))),
            date: document.getElementById('expDate').value,
            financialYear: document.getElementById('expFY').value,
            head: document.getElementById('expHead').value,
            description: document.getElementById('expDescription').value.trim(),
            amount: parseFloat(document.getElementById('expAmount').value) || 0,
            requestedBy: document.getElementById('expRequestedBy').value.trim(),
            approvedBy: wf === 'Approved' || wf === 'Paid' ? session.displayName : '',
            paymentStatus: document.getElementById('expPaymentStatus').value,
            workflowStatus: wf,
            docRef: document.getElementById('expDocRef').value.trim(),
            remarks: document.getElementById('expRemarks').value.trim()
          };
          if (editId) {
            var idx = d.finance.expenses.findIndex(function (x) { return x.id === editId; });
            if (idx !== -1) d.finance.expenses[idx] = payload;
          } else {
            d.finance.expenses.unshift(payload);
          }
        });
        if (expModal) expModal.hide();
        App.showToast('Expense record saved.', 'success');
        renderAll();
      };
    }

    var reimForm = document.getElementById('finReimbForm');
    if (reimForm) {
      reimForm.onsubmit = function (e) {
        e.preventDefault();
        var editId = document.getElementById('reimEditId').value;
        Storage.update(function (d) {
          var payload = {
            id: editId || ('REIM-' + String(Math.floor(200 + Math.random() * 799))),
            applicantName: document.getElementById('reimApplicantName').value.trim(),
            applicantType: document.getElementById('reimApplicantType').value,
            refLabel: document.getElementById('reimRefLabel').value.trim(),
            category: document.getElementById('reimCategory').value,
            financialYear: document.getElementById('reimFY').value,
            expenseDate: document.getElementById('reimExpenseDate').value,
            claimedAmount: parseFloat(document.getElementById('reimClaimed').value) || 0,
            approvedAmount: parseFloat(document.getElementById('reimApproved').value) || 0,
            billsRef: document.getElementById('reimBillsRef').value.trim(),
            submissionDate: new Date().toISOString().slice(0, 10),
            approvalStatus: document.getElementById('reimApprovalStatus').value,
            paymentStatus: document.getElementById('reimPaymentStatus').value
          };
          if (editId) {
            var idx = d.finance.reimbursements.findIndex(function (x) { return x.id === editId; });
            if (idx !== -1) d.finance.reimbursements[idx] = payload;
          } else {
            d.finance.reimbursements.unshift(payload);
          }
        });
        if (reimModal) reimModal.hide();
        App.showToast('Reimbursement claim saved.', 'success');
        renderAll();
      };
    }

    var fyForm = document.getElementById('finFyAddForm');
    if (fyForm) {
      fyForm.onsubmit = function (e) {
        e.preventDefault();
        var label = document.getElementById('finNewFyInput').value.trim();
        if (!label) return;
        Storage.update(function (d) {
          d.finance.financialYears = d.finance.financialYears || [];
          if (d.finance.financialYears.indexOf(label) === -1) d.finance.financialYears.push(label);
        });
        document.getElementById('finNewFyInput').value = '';
        App.showToast('Added financial year ' + label, 'success');
        renderAll();
      };
    }

    [fyFilter, dtFrom, dtTo].forEach(function (el) {
      if (el) el.addEventListener('change', renderAll);
    });

    renderAll();
  }

  window.AccredPortal = window.AccredPortal || {};
  window.AccredPortal.EnterpriseBiz = {
    initTicketing: initTicketing,
    initSubscriptions: initSubscriptions,
    initFinance: initFinance
  };
})();
