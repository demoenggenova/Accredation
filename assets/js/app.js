/* ==========================================================================
   Accreditation Management Portal - Shared App Shell & UI Utilities
   ========================================================================== */

(function (global) {
  'use strict';

  function lucideSvg(pathMarkup) {
    return '<svg class="lucide" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">' + pathMarkup + '</svg>';
  }

  var ADMIN_NAV = [
    { section: 'Overview' },
    { id: 'dashboard', label: 'Dashboard', href: 'dashboard.html', icon: 'bi-grid-1x2-fill' },
    { section: 'Accreditation Core' },
    { id: 'institutions', label: 'Institution Management', href: 'institutions.html', icon: 'bi-building-fill' },
    { id: 'frameworks', label: 'Framework Management', href: 'frameworks.html', icon: 'bi-layers-fill' },
    { id: 'criteria', label: 'Criteria Management', href: 'criteria.html', icon: 'bi-check-square-fill' },
    { id: 'applications', label: 'Accreditation Applications', href: 'applications.html', icon: 'bi-file-earmark-check-fill' },
    { section: 'Evaluation & Operations' },
    { id: 'reviewers', label: 'Reviewer & Workspace', href: 'reviewers.html', icon: 'bi-person-badge-fill' },
    { id: 'panels', label: 'Review Panels', href: 'panels.html', icon: 'bi-people-fill' },
    { id: 'payments', label: 'Fee Management', href: 'payments.html', icon: 'bi-credit-card-fill' },
    { id: 'ai-evaluation', label: 'AI Evaluation', href: 'ai-evaluation.html', icon: 'bi-cpu-fill' },
    { section: 'Enterprise Operations' },
    { id: 'virtual-inspection', label: 'Virtual Inspection', href: 'virtual-inspection.html', svgIcon: lucideSvg('<path d="M16 10.5V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3.5l4.45 2.97A1 1 0 0 0 22 17.64V6.36a1 1 0 0 0-1.55-.83Z"/>') },
    { id: 'national-dashboard', label: 'National Accreditation Dashboard', href: 'national-dashboard.html', svgIcon: lucideSvg('<path d="M12 2a10 10 0 1 0 10 10A10.01 10.01 0 0 0 12 2Zm6.93 6h-3.17a15.65 15.65 0 0 0-1.45-3.65A8.03 8.03 0 0 1 18.93 8ZM12 4.04c.96 1.24 1.66 2.58 2.02 3.96H9.98C10.34 6.62 11.04 5.28 12 4.04ZM4.26 14a8.18 8.18 0 0 1 0-4h3.38a16.52 16.52 0 0 0 0 4Zm.81 2h3.17a15.65 15.65 0 0 0 1.45 3.65A8.03 8.03 0 0 1 5.07 16Zm3.17-8H5.07a8.03 8.03 0 0 1 4.62-3.65A15.65 15.65 0 0 0 8.24 8ZM12 19.96c-.96-1.24-1.66-2.58-2.02-3.96h4.04c-.36 1.38-1.06 2.72-2.02 3.96ZM14.34 14H9.66a14.48 14.48 0 0 1 0-4h4.68a14.48 14.48 0 0 1 0 4Zm-.03 5.65A15.65 15.65 0 0 0 15.76 16h3.17a8.03 8.03 0 0 1-4.62 3.65ZM16.36 14a16.52 16.52 0 0 0 0-4h3.38a8.18 8.18 0 0 1 0 4Z"/>') },
    { id: 'communication', label: 'Communication Management', href: 'communication.html', svgIcon: lucideSvg('<path d="M21.88 2.15a1.1 1.1 0 0 0-1.15-.2L2.7 9.65a1.1 1.1 0 0 0-.08 1.98l6.9 3.45 3.45 6.9a1.1 1.1 0 0 0 .98.61h.06a1.1 1.1 0 0 0 .94-.67l7.14-18.6a1.1 1.1 0 0 0-.21-1.17ZM10.4 13.6l7.52-7.52-5.4 9.57Z"/>') },
    { id: 'social-media', label: 'Social Media Management', href: 'social-media.html', svgIcon: lucideSvg('<path d="M18 15.5a3.48 3.48 0 0 0-2.66 1.24L9.28 13.3a3.6 3.6 0 0 0 0-2.6l6.06-3.44A3.5 3.5 0 1 0 14.5 5a3.4 3.4 0 0 0 .09.76L8.53 9.2a3.5 3.5 0 1 0 0 5.6l6.06 3.44a3.4 3.4 0 0 0-.09.76 3.5 3.5 0 1 0 3.5-3.5Z"/>') },
    { id: 'ticketing', label: 'Grievance & Ticketing', href: 'ticketing.html', svgIcon: lucideSvg('<path d="M20 5H4a2 2 0 0 0-2 2v3a2 2 0 0 1 0 4v3a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-3a2 2 0 0 1 0-4V7a2 2 0 0 0-2-2Zm-6 11h-2v-2h2Zm0-3h-2v-2h2Zm0-3h-2V8h2Z"/>') },
    { id: 'subscriptions', label: 'Subscription Management', href: 'subscriptions.html', svgIcon: lucideSvg('<path d="M21.48 10.19a3.52 3.52 0 0 0-2.19-2.19 3.52 3.52 0 0 0-1.94-3.35 3.52 3.52 0 0 0-3.35-1.94 3.52 3.52 0 0 0-4 0 3.52 3.52 0 0 0-3.35 1.94 3.52 3.52 0 0 0-1.94 3.35 3.52 3.52 0 0 0 0 4 3.52 3.52 0 0 0 1.94 3.35 3.52 3.52 0 0 0 3.35 1.94 3.52 3.52 0 0 0 4 0 3.52 3.52 0 0 0 3.35-1.94 3.52 3.52 0 0 0 1.94-3.35 3.52 3.52 0 0 0 2.19-1.81Zm-9.9 4.52-3.29-3.3 1.42-1.41 1.87 1.88 4.29-4.3 1.42 1.42Z"/>') },
    { id: 'finance', label: 'Finance Management', href: 'finance.html', svgIcon: lucideSvg('<path d="M20 7V5a2 2 0 0 0-2-2H5a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h15a2 2 0 0 0 2-2v-2h-4a3 3 0 0 1 0-6h4V9a2 2 0 0 0-2-2ZM5 7a1 1 0 0 1 0-2h13v2Z"/><path d="M18 13a1 1 0 1 0 0 2h4v-2Z"/>') },
    { section: 'Analytics & System' },
    { id: 'reports', label: 'Reports & Analytics', href: 'reports.html', icon: 'bi-bar-chart-fill' },
    { id: 'settings', label: 'System Settings', href: 'settings.html', icon: 'bi-gear-fill' }
  ];

  var COLLEGE_NAV = [
    { section: 'Institution Overview' },
    { id: 'dashboard', label: 'Dashboard', href: 'dashboard.html', icon: 'bi-grid-1x2-fill', perm: 'Dashboard' },
    { id: 'profile', label: 'Institution Profile', href: 'profile.html', icon: 'bi-bank2', perm: 'Profile' },
    { id: 'users', label: 'User Management', href: 'users.html', icon: 'bi-person-fill-gear', perm: 'Users' },
    { section: 'Accreditation Lifecycle' },
    { id: 'application', label: 'Accreditation Application', href: 'application.html', icon: 'bi-send-check-fill', perm: 'Application' },
    { id: 'framework', label: 'Framework & Criteria', href: 'framework.html', icon: 'bi-diagram-3-fill', perm: 'Framework' },
    { id: 'documentation', label: 'Documentation', href: 'documentation.html', icon: 'bi-folder-fill', perm: 'Documentation' },
    { id: 'self-assessment', label: 'AI Self-Assessment', href: 'self-assessment.html', icon: 'bi-stars', perm: 'Self-Assessment' },
    { section: 'Compliance & Outcome' },
    { id: 'payments', label: 'Payments & Invoices', href: 'payments.html', icon: 'bi-credit-card-fill', perm: 'Payments' },
    { id: 'inspection', label: 'Inspection & Visit', href: 'inspection.html', icon: 'bi-calendar2-check-fill', perm: 'Inspection' },
    { id: 'results', label: 'Accreditation Results', href: 'results.html', icon: 'bi-award-fill', perm: 'Results' },
    { id: 'reports', label: 'Reports & Downloads', href: 'reports.html', icon: 'bi-file-earmark-bar-graph-fill' },
    { section: 'Support & Membership' },
    { id: 'ticketing', label: 'Grievance & Support', href: 'ticketing.html', svgIcon: lucideSvg('<path d="M20 5H4a2 2 0 0 0-2 2v3a2 2 0 0 1 0 4v3a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-3a2 2 0 0 1 0-4V7a2 2 0 0 0-2-2Zm-6 11h-2v-2h2Zm0-3h-2v-2h2Zm0-3h-2V8h2Z"/>') },
    { id: 'subscription', label: 'Subscription & Membership', href: 'subscription.html', svgIcon: lucideSvg('<path d="M21.48 10.19a3.52 3.52 0 0 0-2.19-2.19 3.52 3.52 0 0 0-1.94-3.35 3.52 3.52 0 0 0-3.35-1.94 3.52 3.52 0 0 0-4 0 3.52 3.52 0 0 0-3.35 1.94 3.52 3.52 0 0 0-1.94 3.35 3.52 3.52 0 0 0 0 4 3.52 3.52 0 0 0 1.94 3.35 3.52 3.52 0 0 0 3.35 1.94 3.52 3.52 0 0 0 4 0 3.52 3.52 0 0 0 3.35-1.94 3.52 3.52 0 0 0 1.94-3.35 3.52 3.52 0 0 0 2.19-1.81Zm-9.9 4.52-3.29-3.3 1.42-1.41 1.87 1.88 4.29-4.3 1.42 1.42Z"/>') },
    { id: 'communications', label: 'Communications & News', href: 'communications.html', svgIcon: lucideSvg('<path d="M21.88 2.15a1.1 1.1 0 0 0-1.15-.2L2.7 9.65a1.1 1.1 0 0 0-.08 1.98l6.9 3.45 3.45 6.9a1.1 1.1 0 0 0 .98.61h.06a1.1 1.1 0 0 0 .94-.67l7.14-18.6a1.1 1.1 0 0 0-.21-1.17ZM10.4 13.6l7.52-7.52-5.4 9.57Z"/>') }
  ];

  var App = {
    initShell: function (options) {
      var portalType = options.portalType; // 'admin' or 'college'
      var activePage = options.activePage;
      var pageTitle = options.pageTitle;
      var breadcrumbs = options.breadcrumbs || [];

      var session = global.AccredPortal.Auth.requireAuth(portalType);
      if (!session) return null;

      var data = global.AccredPortal.Storage.getData();
      var navItems = portalType === 'admin' ? ADMIN_NAV : COLLEGE_NAV;

      var inst = null;
      if (portalType === 'college' && session.institutionId) {
        inst = (data.institutions || []).find(function (i) { return i.id === session.institutionId; });
      }

      // Restore collapsed sidebar state on desktop
      var isCollapsed = localStorage.getItem('acbsp_sidebar_collapsed') === 'true';
      if (isCollapsed) document.body.classList.add('sidebar-collapsed');

      var usedKB = global.AccredPortal.Storage.getStorageUsageKB();
      var storagePct = Math.min(100, Math.max(4, Math.round((usedKB / 5120) * 100)));

      // Build Sidebar
      var sidebarHtml = '<div class="sidebar-brand">' +
        '<div class="d-flex align-items-center gap-2 overflow-hidden">' +
        '<div class="sidebar-brand-icon" title="ACBSP Portal"><i class="bi bi-shield-fill-check"></i></div>' +
        '<div class="sidebar-brand-text overflow-hidden">' +
        '<div class="text-white fw-bold text-truncate" style="font-size:0.94rem;">ACBSP Portal</div>' +
        '<div class="fw-semibold text-truncate" style="font-size:0.68rem;color:#22d3ee;">' + (portalType === 'admin' ? 'Super Admin Console' : (inst ? inst.name : 'Accreditation Suite')) + '</div>' +
        '</div></div>' +
        '<button type="button" class="sidebar-collapse-btn d-none d-lg-inline-flex" id="sidebarCollapseBtn" title="Pin / Collapse Sidebar">' +
        '<i class="bi ' + (isCollapsed ? 'bi-pin-angle-fill' : 'bi-layout-sidebar-inset') + '"></i></button>' +
        '</div>' +
        '<div class="sidebar-nav">';

      navItems.forEach(function (item) {
        if (item.section) {
          sidebarHtml += '<div class="sidebar-section-label">' + item.section + '</div>';
          return;
        }
        var allowed = true;
        if (portalType === 'college' && item.perm) {
          allowed = global.AccredPortal.Auth.hasPermission(item.perm);
        } else if (portalType === 'admin' && session.role && session.role !== 'Super Admin') {
          allowed = global.AccredPortal.Auth.hasPermission(item.id);
        }
        var isActive = item.id === activePage ? ' active' : '';
        var lockHtml = allowed ? '' : ' <i class="bi bi-lock-fill ms-auto opacity-50 small lock-icon"></i>';
        var href = allowed ? item.href : '#';
        var extraAttr = allowed ? '' : ' onclick="AccredPortal.App.showToast(\'Access restricted for simulated role: ' + App.escapeHtml(session.role) + '\', \'warning\'); return false;" style="opacity:0.55;"';
        var iconHtml = item.svgIcon ? item.svgIcon : '<i class="bi ' + item.icon + '"></i>';
        sidebarHtml += '<a href="' + href + '" class="sidebar-link' + isActive + '" title="' + App.escapeHtml(item.label) + '"' + extraAttr + '>' +
          iconHtml + '<span class="text-truncate">' + item.label + '</span>' + lockHtml + '</a>';
      });

      sidebarHtml += '</div>' +
        '<div class="sidebar-footer">' +
        '<div class="sidebar-footer-expanded">' +
        '<div class="d-flex justify-content-between align-items-center mb-1">' +
        '<span>Active Cycle</span><span class="badge bg-teal text-white">' + data.settings.activeAcademicYear + '</span></div>' +
        '<div class="d-flex justify-content-between small opacity-75"><span>Storage Used</span><span>' + usedKB + ' KB / 5 MB</span></div>' +
        '<div class="sidebar-storage-track"><div class="sidebar-storage-fill" style="width:' + storagePct + '%;"></div></div>' +
        '</div>' +
        '<div class="sidebar-footer-collapsed"><span class="badge bg-teal text-white" title="Cycle ' + data.settings.activeAcademicYear + '">' + data.settings.activeAcademicYear.slice(0, 4) + '</span></div>' +
        '</div>';

      // Notifications for this portal
      var notifs = (data.settings.notifications || []).filter(function (n) { return n.target === portalType; });
      var unreadCount = notifs.filter(function (n) { return !n.read; }).length;
      var notifItemsHtml = notifs.length ? notifs.map(function (n) {
        return '<div class="p-2 border-bottom ' + (n.read ? '' : 'bg-light') + '">' +
          '<div class="d-flex justify-content-between"><strong class="small text-navy">' + App.escapeHtml(n.title) + '</strong><span class="text-muted" style="font-size:0.7rem;">' + n.time + '</span></div>' +
          '<div class="small text-muted">' + App.escapeHtml(n.message) + '</div></div>';
      }).join('') : '<div class="p-3 text-center text-muted small">No notifications</div>';

      // Admin simulated role options in topbar user menu
      var adminRoleLinksHtml = '';
      if (portalType === 'admin' && global.AccredPortal.Auth.getAdminSimulatedRoles) {
        adminRoleLinksHtml = '<li><hr class="dropdown-divider"></li>' +
          '<li class="px-3 py-1 text-uppercase text-muted fw-bold" style="font-size:0.65rem;letter-spacing:0.04em;">Simulate Portal Role</li>' +
          global.AccredPortal.Auth.getAdminSimulatedRoles().map(function (r) {
            var isCur = (session.role || 'Super Admin') === r.role;
            return '<li><a class="dropdown-item small admin-role-switch-item ' + (isCur ? 'active' : '') + '" href="#" data-role="' + App.escapeHtml(r.role) + '">' +
              '<i class="bi ' + (isCur ? 'bi-check-circle-fill' : 'bi-person-badge') + ' me-2"></i>' + App.escapeHtml(r.role) + '</a></li>';
          }).join('');
      }

      // Topbar
      var topbarHtml = '<div class="d-flex align-items-center gap-3 flex-grow-1">' +
        '<button class="btn btn-light border d-lg-none" id="mobileSidebarToggle" type="button" aria-label="Toggle Menu"><i class="bi bi-list fs-5"></i></button>' +
        '<div class="topbar-search d-none d-sm-block">' +
        '<i class="bi bi-search"></i>' +
        '<input type="text" id="globalSearchInput" class="form-control form-control-sm" placeholder="Search institutions, criteria, applications, docs...">' +
        '<div id="globalSearchDropdown" class="search-results-dropdown"></div>' +
        '</div></div>' +
        '<div class="d-flex align-items-center gap-2">' +
        ((portalType === 'college' || (portalType === 'admin' && session.role && session.role !== 'Super Admin')) ? '<span class="badge bg-teal-soft border d-none d-md-inline-flex align-items-center gap-1"><i class="bi bi-person-fill-check"></i> Role: ' + App.escapeHtml(session.role) + '</span>' : '') +
        '<div class="dropdown">' +
        '<button class="btn btn-light border position-relative btn-sm px-2 py-1" data-bs-toggle="dropdown" aria-expanded="false" title="Notifications">' +
        '<i class="bi bi-bell-fill fs-6 text-navy"></i>' +
        (unreadCount ? '<span class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger" style="font-size:0.65rem;">' + unreadCount + '</span>' : '') +
        '</button>' +
        '<div class="dropdown-menu dropdown-menu-end p-0 shadow-lg" style="width:320px;">' +
        '<div class="p-2 px-3 bg-navy text-white d-flex justify-content-between align-items-center rounded-top">' +
        '<span class="fw-semibold small">Notifications</span>' +
        '<button class="btn btn-link btn-sm text-white p-0 text-decoration-none" id="markNotifsReadBtn" style="font-size:0.75rem;">Mark all read</button></div>' +
        '<div style="max-height:260px;overflow-y:auto;">' + notifItemsHtml + '</div></div></div>' +
        '<button class="btn btn-light border btn-sm px-2 py-1" id="helpModalTrigger" title="Help & Guide"><i class="bi bi-question-circle-fill fs-6 text-navy"></i></button>' +
        '<div class="dropdown">' +
        '<button class="btn btn-light border btn-sm d-flex align-items-center gap-2 px-2 py-1" data-bs-toggle="dropdown">' +
        '<span class="rounded-circle bg-navy text-white d-inline-flex align-items-center justify-content-center fw-bold" style="width:26px;height:26px;font-size:0.75rem;">' + App.escapeHtml((session.fullName || 'U').charAt(0).toUpperCase()) + '</span>' +
        '<span class="d-none d-md-inline text-start lh-1"><span class="d-block fw-semibold small text-navy">' + App.escapeHtml(session.fullName) + '</span><small class="text-muted" style="font-size:0.68rem;">' + App.escapeHtml(session.role) + '</small></span>' +
        '<i class="bi bi-chevron-down small text-muted"></i></button>' +
        '<ul class="dropdown-menu dropdown-menu-end shadow" style="min-width:240px;">' +
        '<li class="px-3 py-2 border-bottom"><div class="fw-semibold small">' + App.escapeHtml(session.fullName) + '</div><div class="text-muted" style="font-size:0.75rem;">' + App.escapeHtml(session.email) + '</div></li>' +
        (portalType === 'admin'
          ? '<li><a class="dropdown-item small" href="settings.html"><i class="bi bi-gear me-2"></i>Portal Settings</a></li>' + adminRoleLinksHtml
          : '<li><a class="dropdown-item small" href="profile.html"><i class="bi bi-bank me-2"></i>Institution Profile</a></li><li><a class="dropdown-item small" href="users.html"><i class="bi bi-people-fill me-2"></i>Switch Simulated Role</a></li>') +
        '<li><hr class="dropdown-divider"></li>' +
        '<li><a class="dropdown-item small text-danger" href="#" id="logoutBtn"><i class="bi bi-box-arrow-right me-2"></i>Logout</a></li>' +
        '</ul></div></div>';

      // Inject Sidebar & Topbar into DOM containers
      var sidebarEl = document.getElementById('appSidebar');
      var topbarEl = document.getElementById('appTopbar');
      var backdropEl = document.getElementById('sidebarBackdrop');
      if (sidebarEl) sidebarEl.innerHTML = sidebarHtml;
      if (topbarEl) topbarEl.innerHTML = topbarHtml;

      // Render Breadcrumb & Header if slot exists
      var headerSlot = document.getElementById('pageHeaderSlot');
      if (headerSlot) {
        var bcHtml = '<nav aria-label="breadcrumb" class="breadcrumb-bar"><ol class="breadcrumb mb-0">' +
          '<li class="breadcrumb-item"><a href="dashboard.html" class="text-decoration-none"><i class="bi bi-house-door-fill me-1"></i>' + (portalType === 'admin' ? 'Admin' : 'Institution') + '</a></li>';
        breadcrumbs.forEach(function (b, idx) {
          if (idx === breadcrumbs.length - 1) {
            bcHtml += '<li class="breadcrumb-item active" aria-current="page">' + App.escapeHtml(b) + '</li>';
          } else {
            bcHtml += '<li class="breadcrumb-item">' + App.escapeHtml(b) + '</li>';
          }
        });
        bcHtml += '</ol></nav>';
        if (options.heroBanner) {
          headerSlot.className = 'dashboard-hero-banner';
          headerSlot.innerHTML = '<div class="dashboard-hero-content">' + bcHtml +
            '<h1 class="page-title">' + App.escapeHtml(pageTitle) + '</h1>' +
            '<p class="text-muted small mb-0 mt-1">' + App.escapeHtml(options.heroSubtitle || '') + '</p></div>' +
            '<div id="pageHeaderActions" class="d-flex flex-wrap gap-2 dashboard-hero-content"></div>';
        } else {
          headerSlot.innerHTML = '<div>' + bcHtml + '<h1 class="page-title">' + App.escapeHtml(pageTitle) + '</h1></div>' +
            '<div id="pageHeaderActions" class="d-flex flex-wrap gap-2"></div>';
        }
      }

      // Bind Desktop Sidebar Collapse / Expand Toggle
      var collapseBtn = document.getElementById('sidebarCollapseBtn');
      if (collapseBtn) {
        collapseBtn.addEventListener('click', function () {
          var collapsed = document.body.classList.toggle('sidebar-collapsed');
          localStorage.setItem('acbsp_sidebar_collapsed', collapsed ? 'true' : 'false');
          collapseBtn.innerHTML = '<i class="bi ' + (collapsed ? 'bi-pin-angle-fill' : 'bi-layout-sidebar-inset') + '"></i>';
        });
      }

      // Bind Mobile Sidebar Toggle
      var toggleBtn = document.getElementById('mobileSidebarToggle');
      if (toggleBtn && sidebarEl && backdropEl) {
        toggleBtn.addEventListener('click', function () {
          sidebarEl.classList.toggle('open');
          backdropEl.classList.toggle('show');
        });
        backdropEl.addEventListener('click', function () {
          sidebarEl.classList.remove('open');
          backdropEl.classList.remove('show');
        });
      }

      // Bind Logout
      var logoutBtn = document.getElementById('logoutBtn');
      if (logoutBtn) {
        logoutBtn.addEventListener('click', function (e) {
          e.preventDefault();
          global.AccredPortal.Auth.logout(false);
        });
      }

      // Bind Admin Simulated Role Switcher
      if (portalType === 'admin') {
        document.querySelectorAll('.admin-role-switch-item').forEach(function (el) {
          el.addEventListener('click', function (e) {
            e.preventDefault();
            var targetRole = el.getAttribute('data-role');
            global.AccredPortal.Auth.switchSimulatedAdminRole(targetRole, 'REV-001');
            App.showToast('Switched simulated role to ' + targetRole, 'info');
            setTimeout(function () {
              if (targetRole === 'Panel Member') global.location.href = 'virtual-inspection.html';
              else if (targetRole === 'Finance Administrator') global.location.href = 'finance.html';
              else if (targetRole === 'Communication Administrator') global.location.href = 'communication.html';
              else if (targetRole === 'Social Media Administrator') global.location.href = 'social-media.html';
              else global.location.reload();
            }, 350);
          });
        });

        // Guard restricted Admin page if currently simulating a scoped role
        if (session.role && session.role !== 'Super Admin' && activePage && !global.AccredPortal.Auth.hasPermission(activePage)) {
          var contentWrap = document.querySelector('.app-content');
          if (contentWrap) {
            var guardAlert = document.createElement('div');
            guardAlert.className = 'alert alert-warning small d-flex justify-content-between align-items-center mb-3';
            guardAlert.innerHTML = '<span><i class="bi bi-shield-lock-fill me-2"></i><strong>Simulated Role Notice:</strong> Your active role (<strong>' + App.escapeHtml(session.role) + '</strong>) does not normally administer this module.</span>' +
              '<button type="button" class="btn btn-sm btn-outline-navy" id="restoreSuperAdminBtn">Restore Super Admin</button>';
            contentWrap.insertBefore(guardAlert, contentWrap.firstChild);
            document.getElementById('restoreSuperAdminBtn').addEventListener('click', function () {
              global.AccredPortal.Auth.switchSimulatedAdminRole('Super Admin');
              global.location.reload();
            });
          }
        }
      }

      // Mark notifications read
      var markBtn = document.getElementById('markNotifsReadBtn');
      if (markBtn) {
        markBtn.addEventListener('click', function () {
          global.AccredPortal.Storage.update(function (d) {
            (d.settings.notifications || []).forEach(function (n) {
              if (n.target === portalType) n.read = true;
            });
          });
          App.showToast('Notifications marked as read.', 'success');
          setTimeout(function () { global.location.reload(); }, 400);
        });
      }

      // Global Search
      App.initGlobalSearch(portalType, session);

      // Help Modal
      App.ensureModalsExist();
      var helpBtn = document.getElementById('helpModalTrigger');
      if (helpBtn) {
        helpBtn.addEventListener('click', function () {
          var modal = new bootstrap.Modal(document.getElementById('portalHelpModal'));
          modal.show();
        });
      }

      // Read-Only role banner for College Read-Only user
      if (portalType === 'college' && global.AccredPortal.Auth.isReadOnly()) {
        var contentEl = document.querySelector('.app-content');
        if (contentEl) {
          var banner = document.createElement('div');
          banner.className = 'alert alert-info py-2 px-3 small d-flex align-items-center justify-content-between mb-3';
          banner.innerHTML = '<span><i class="bi bi-eye-fill me-2"></i><strong>Read-Only Simulated Role Active:</strong> Editing and submission actions are disabled for this role.</span>' +
            '<a href="users.html" class="btn btn-sm btn-outline-primary">Switch Role</a>';
          contentEl.insertBefore(banner, contentEl.firstChild);
        }
      }

      // Local Process Support Chatbot (Admin & College)
      App.initLocalChatbot(portalType, session, activePage);

      return session;
    },

    initGlobalSearch: function (portalType, session) {
      var input = document.getElementById('globalSearchInput');
      var dropdown = document.getElementById('globalSearchDropdown');
      if (!input || !dropdown) return;

      input.addEventListener('input', function () {
        var q = input.value.trim().toLowerCase();
        if (q.length < 2) {
          dropdown.classList.remove('show');
          return;
        }
        var data = global.AccredPortal.Storage.getData();
        var results = [];

        if (portalType === 'admin') {
          data.institutions.forEach(function (i) {
            if (i.name.toLowerCase().indexOf(q) !== -1 || i.code.toLowerCase().indexOf(q) !== -1) {
              results.push({ type: 'Institution', title: i.name, sub: i.location + ' • ' + i.accreditationStatus, href: 'institutions.html' });
            }
          });
          data.applications.forEach(function (a) {
            if (a.id.toLowerCase().indexOf(q) !== -1 || a.status.toLowerCase().indexOf(q) !== -1) {
              results.push({ type: 'Application', title: a.id, sub: a.frameworkName + ' • ' + a.status, href: 'applications.html' });
            }
          });
          data.frameworks.forEach(function (f) {
            if (f.name.toLowerCase().indexOf(q) !== -1) {
              results.push({ type: 'Framework', title: f.name, sub: 'Year ' + f.effectiveYear + ' • ' + f.status, href: 'frameworks.html' });
            }
          });
        } else {
          var instId = session.institutionId;
          var inst = data.institutions.find(function (i) { return i.id === instId; });
          var fwId = inst ? inst.currentFrameworkId : 'FW-V2';
          var fw = data.frameworks.find(function (f) { return f.id === fwId; });
          if (fw) {
            fw.criteria.forEach(function (c) {
              if (c.name.toLowerCase().indexOf(q) !== -1 || c.code.toLowerCase().indexOf(q) !== -1) {
                results.push({ type: 'Criterion', title: c.code + ' ' + c.name, sub: 'Standard ' + c.standardId, href: 'framework.html' });
              }
            });
          }
          data.documents.filter(function (d) { return d.institutionId === instId; }).forEach(function (d) {
            if (d.name.toLowerCase().indexOf(q) !== -1) {
              results.push({ type: 'Document', title: d.name, sub: d.academicYear + ' • ' + d.status, href: 'documentation.html' });
            }
          });
        }

        if (results.length === 0) {
          dropdown.innerHTML = '<div class="p-3 text-muted small">No matches found for "' + App.escapeHtml(q) + '"</div>';
        } else {
          dropdown.innerHTML = results.slice(0, 8).map(function (r) {
            return '<a href="' + r.href + '" class="d-block px-3 py-2 text-decoration-none border-bottom text-dark">' +
              '<span class="badge bg-navy-soft me-2">' + r.type + '</span>' +
              '<strong class="small">' + App.escapeHtml(r.title) + '</strong>' +
              '<div class="small text-muted">' + App.escapeHtml(r.sub) + '</div></a>';
          }).join('');
        }
        dropdown.classList.add('show');
      });

      document.addEventListener('click', function (e) {
        if (!input.contains(e.target) && !dropdown.contains(e.target)) {
          dropdown.classList.remove('show');
        }
      });
    },

    ensureModalsExist: function () {
      if (!document.getElementById('portalToastContainer')) {
        var tc = document.createElement('div');
        tc.id = 'portalToastContainer';
        tc.className = 'toast-container position-fixed bottom-0 end-0 p-3';
        tc.style.zIndex = '1090';
        document.body.appendChild(tc);
      }

      if (!document.getElementById('portalConfirmModal')) {
        var cm = document.createElement('div');
        cm.innerHTML = '<div class="modal fade" id="portalConfirmModal" tabindex="-1"><div class="modal-dialog modal-dialog-centered">' +
          '<div class="modal-content"><div class="modal-header bg-navy text-white py-2"><h6 class="modal-title" id="confirmModalTitle">Confirm Action</h6>' +
          '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button></div>' +
          '<div class="modal-body" id="confirmModalBody">Are you sure?</div>' +
          '<div class="modal-footer py-2"><button type="button" class="btn btn-light btn-sm" data-bs-dismiss="modal">Cancel</button>' +
          '<button type="button" class="btn btn-primary btn-sm" id="confirmModalOkBtn">Confirm</button></div></div></div></div>';
        document.body.appendChild(cm.firstChild);
      }

      if (!document.getElementById('portalHelpModal')) {
        var hm = document.createElement('div');
        hm.innerHTML = '<div class="modal fade" id="portalHelpModal" tabindex="-1"><div class="modal-dialog modal-lg modal-dialog-centered">' +
          '<div class="modal-content"><div class="modal-header bg-navy text-white"><h5 class="modal-title"><i class="bi bi-info-circle-fill me-2"></i>ACBSP Accreditation Portal Guide</h5>' +
          '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button></div>' +
          '<div class="modal-body">' +
          '<div class="alert alert-info small"><i class="bi bi-info-circle-fill me-2"></i><strong>Frontend Prototype Notice:</strong> All data persists locally in your browser\'s LocalStorage. AI evaluations and payment transactions are simulated locally for demonstration.</div>' +
          '<h6 class="fw-bold text-navy">Quick Accreditation Lifecycle</h6>' +
          '<ol class="small mb-3">' +
          '<li><strong>Super Admin</strong> configures Frameworks, Standards, Criteria, Fees, and Reviewers.</li>' +
          '<li><strong>Institution</strong> submits Application, completes simulated Payment, uploads year-wise Documentation, and runs AI Self-Assessment.</li>' +
          '<li><strong>Reviewer & Panel</strong> score criteria in the Admin Reviewer & Panel workspaces and issue Final Accreditation Results & Certificate.</li>' +
          '</ol>' +
          '<div class="small text-muted">To restore original demo data at any time, go to <strong>Super Admin → System Settings → Backup & Reset</strong>.</div>' +
          '</div><div class="modal-footer"><button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal">Got it</button></div></div></div></div>';
        document.body.appendChild(hm.firstChild);
      }

      if (!document.getElementById('portalDetailModal')) {
        var dm = document.createElement('div');
        dm.innerHTML = '<div class="modal fade" id="portalDetailModal" tabindex="-1"><div class="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">' +
          '<div class="modal-content"><div class="modal-header bg-navy text-white"><h6 class="modal-title" id="portalDetailModalTitle">Details</h6>' +
          '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button></div>' +
          '<div class="modal-body" id="portalDetailModalBody"></div>' +
          '<div class="modal-footer py-2"><button type="button" class="btn btn-light btn-sm" data-bs-dismiss="modal">Close</button></div>' +
          '</div></div></div>';
        document.body.appendChild(dm.firstChild);
      }
    },

    _activePopupChart: null,

    openDetailModal: function (title, bodyHtml) {
      App.ensureModalsExist();
      if (App._activePopupChart) {
        App._activePopupChart.destroy();
        App._activePopupChart = null;
      }
      document.getElementById('portalDetailModalTitle').innerHTML = '<i class="bi bi-card-list me-2"></i>' + App.escapeHtml(title);
      document.getElementById('portalDetailModalBody').innerHTML = bodyHtml;
      bootstrap.Modal.getOrCreateInstance(document.getElementById('portalDetailModal')).show();
    },

    openInstitutionScorecardModal: function (data, instId, yearOpt) {
      var inst = (data.institutions || []).find(function (i) { return i.id === instId || i.name === instId; });
      if (!inst) return;
      var instApps = (data.applications || []).filter(function (a) { return a.institutionId === inst.id; });
      var app = (yearOpt && instApps.find(function (a) { return a.academicYear === yearOpt; })) || instApps[0] || null;
      var fwId = (app && app.frameworkId) || inst.currentFrameworkId || 'FW-V2';
      var fw = (data.frameworks || []).find(function (f) { return f.id === fwId; }) || (data.frameworks || [])[0];
      var cycle = (app && app.academicYear) || yearOpt || (inst.accreditationHistory && inst.accreditationHistory[0] && inst.accreditationHistory[0].cycle) || (data.settings && data.settings.activeAcademicYear) || '2026-2027';

      var scoringRef = global.AccredPortal.ScoringEngine || global.AccredPortal.Scoring;
      var scores = scoringRef
        ? (scoringRef.computeInstitutionScores(data, inst.id, cycle, fw.id) || { standards: [], overallSelfScore: 0, overallAiScore: 0, overallReviewerScore: 0, overallPanelScore: 0, completedOfficialCriteria: 0, totalOfficialCriteria: 0 })
        : { standards: [], overallSelfScore: 0, overallAiScore: 0, overallReviewerScore: 0, overallPanelScore: 0, completedOfficialCriteria: 0, totalOfficialCriteria: 0 };

      var resObj = (data.accreditationResults || []).find(function (r) {
        return (app && r.applicationId === app.id) || r.institutionId === inst.id;
      });
      var pan = (app && app.assignedPanelId)
        ? (data.panels || []).find(function (p) { return p.id === app.assignedPanelId; })
        : (data.panels || []).find(function (p) { return app && (p.assignedApplicationIds || []).indexOf(app.id) !== -1; });

      var overallRec = (resObj && resObj.panelRecommendations)
        || (pan && pan.recommendations)
        || (inst.accreditationStatus === 'Expired'
          ? 'Accreditation cycle expired. Immediate reaccreditation submission, updated faculty qualification audit, and ACBSP V2.0 transition recommended.'
          : (inst.accreditationStatus === 'Under Review'
            ? 'Complete pending evidence verification and schedule peer review panel consensus meeting.'
            : 'Complete remaining self-assessment narratives and map mandatory documentation before peer review.'));

      var reviewerSummary = (resObj && resObj.reviewerRemarks)
        || (pan && pan.discussionNotes)
        || 'Evaluated criterion responses and evidence submissions against ' + fw.name + ' standards.';

      var finalPanelVal = resObj && resObj.finalScore
        ? resObj.finalScore
        : (scores.overallPanelScore || scores.overallReviewerScore || scores.overallSelfScore || 0);

      var rowsHtml = [];
      (scores.standards || []).forEach(function (s) {
        (s.criteria || []).forEach(function (cr) {
          var crId = cr.criterionId || cr.id;
          var key = inst.id + '::' + cycle + '::' + crId;
          var resp = (data.responses && data.responses[key]) || {};
          var rec = resp.panelNote || resp.reviewerComment || (resp.aiEvaluation && resp.aiEvaluation.recommendations && resp.aiEvaluation.recommendations[0]) || 'Pending evaluator review remarks.';
          rowsHtml.push(
            '<tr>' +
            '<td class="fw-bold text-navy text-nowrap">' + App.escapeHtml(cr.code) + '</td>' +
            '<td class="small"><div class="fw-semibold text-navy">' + App.escapeHtml(cr.name) + '</div><div class="text-muted">' + App.escapeHtml(s.code + ': ' + s.name) + '</div></td>' +
            '<td>' + App.statusBadge(cr.status || 'Pending') + '</td>' +
            '<td class="fw-semibold">' + (cr.selfScore !== null && cr.selfScore !== undefined ? cr.selfScore : '-') + '</td>' +
            '<td class="text-teal fw-semibold">' + (cr.aiScore !== null && cr.aiScore !== undefined ? cr.aiScore : '-') + '</td>' +
            '<td class="text-primary fw-semibold">' + (cr.reviewerScore !== null && cr.reviewerScore !== undefined ? cr.reviewerScore : '-') + '</td>' +
            '<td class="fw-bold text-navy">' + (cr.panelScore !== null && cr.panelScore !== undefined ? cr.panelScore : '-') + '</td>' +
            '<td class="small text-muted">' + App.escapeHtml(rec) + '</td>' +
            '</tr>'
          );
        });
      });

      var doneCnt = scores.completedOfficialCriteria !== undefined ? scores.completedOfficialCriteria : (scores.completedCount || 0);
      var totalCnt = scores.totalOfficialCriteria !== undefined ? scores.totalOfficialCriteria : (scores.totalOfficial || 0);

      var html =
        '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 p-2 rounded bg-light border mb-3">' +
          '<div class="small">' +
            '<strong class="text-navy fs-6">' + App.escapeHtml(inst.name) + '</strong> ' + App.statusBadge(inst.accreditationStatus) +
            '<div class="text-muted mt-1">Code: <strong>' + App.escapeHtml(inst.code) + '</strong> &bull; Framework: <strong>' + App.escapeHtml(fw.name) + ' (v' + App.escapeHtml(fw.version) + ')</strong> &bull; Cycle: <strong>' + App.escapeHtml(cycle) + '</strong></div>' +
          '</div>' +
          '<button type="button" class="btn btn-teal btn-sm" id="scModalDownloadPdfBtn"><i class="bi bi-file-earmark-pdf-fill me-1"></i>Download ACBSP PDF Report</button>' +
        '</div>' +
        '<div class="row g-2 mb-3">' +
          '<div class="col-6 col-md-3"><div class="p-2 rounded border bg-white text-center"><div class="small text-muted">Overall Self Score</div><div class="fs-5 fw-bold text-navy">' + scores.overallSelfScore + '%</div></div></div>' +
          '<div class="col-6 col-md-3"><div class="p-2 rounded border bg-white text-center"><div class="small text-muted">AI Evaluation (Sim)</div><div class="fs-5 fw-bold text-teal">' + scores.overallAiScore + '%</div></div></div>' +
          '<div class="col-6 col-md-3"><div class="p-2 rounded border bg-white text-center"><div class="small text-muted">Peer Reviewer Score</div><div class="fs-5 fw-bold text-primary">' + scores.overallReviewerScore + '%</div></div></div>' +
          '<div class="col-6 col-md-3"><div class="p-2 rounded border bg-navy-soft text-center"><div class="small fw-semibold">Overall Final Score</div><div class="fs-5 fw-bold text-navy">' + finalPanelVal + '%</div></div></div>' +
        '</div>' +
        '<div class="p-3 rounded border mb-3" style="background:#f0fdfa;border-color:#99f6e4 !important;">' +
          '<div class="fw-bold text-navy small mb-1"><i class="bi bi-lightbulb-fill text-teal me-1"></i>Overall Score Recommendation &amp; Evaluation Summary</div>' +
          '<div class="small mb-1"><strong>Recommendation:</strong> ' + App.escapeHtml(overallRec) + '</div>' +
          '<div class="small text-muted"><strong>Evaluator / Panel Remarks:</strong> ' + App.escapeHtml(reviewerSummary) + '</div>' +
        '</div>' +
        '<div class="table-responsive" style="max-height:380px;">' +
          '<table class="table table-sm table-hover align-middle mb-0">' +
            '<thead class="table-light"><tr><th>Code</th><th>Criterion &amp; Standard</th><th>Status</th><th>Self</th><th>AI</th><th>Reviewer</th><th>Panel</th><th>Criterion Recommendation / Remarks</th></tr></thead>' +
            '<tbody>' + (rowsHtml.join('') || '<tr><td colspan="8" class="text-center text-muted py-3">No criterion scores recorded yet.</td></tr>') + '</tbody>' +
            '<tfoot class="table-light fw-bold"><tr><td colspan="3">Overall Weighted Institutional Total (' + doneCnt + '/' + totalCnt + ' Done)</td><td>' + scores.overallSelfScore + '%</td><td class="text-teal">' + scores.overallAiScore + '%</td><td class="text-primary">' + scores.overallReviewerScore + '%</td><td class="text-navy">' + finalPanelVal + '%</td><td>Weighted ACBSP Composite</td></tr></tfoot>' +
          '</table>' +
        '</div>';

      App.openDetailModal(inst.name + ' — Criteria Scores & Recommendations', html);
      var dlBtn = document.getElementById('scModalDownloadPdfBtn');
      if (dlBtn) {
        dlBtn.addEventListener('click', function () {
          App.downloadPdfReport(App.buildAcbspApplicationReportSpec(data, app, inst, null));
        });
      }
    },

    openChartModal: function (title, chartConfig, tableHtml) {
      App.ensureModalsExist();
      if (App._activePopupChart) {
        App._activePopupChart.destroy();
        App._activePopupChart = null;
      }
      document.getElementById('portalDetailModalTitle').innerHTML = '<i class="bi bi-bar-chart-fill me-2"></i>' + App.escapeHtml(title);
      document.getElementById('portalDetailModalBody').innerHTML =
        '<div class="mb-3" style="height:340px;position:relative;"><canvas id="portalPopupChartCanvas"></canvas></div>' +
        (tableHtml || '');
      var modalEl = document.getElementById('portalDetailModal');
      var modal = bootstrap.Modal.getOrCreateInstance(modalEl);
      modal.show();
      setTimeout(function () {
        var canvas = document.getElementById('portalPopupChartCanvas');
        if (canvas && typeof Chart !== 'undefined') {
          App._activePopupChart = new Chart(canvas, chartConfig);
        }
      }, 180);
    },

    showToast: function (message, type) {
      App.ensureModalsExist();
      var container = document.getElementById('portalToastContainer');
      var bgClass = type === 'danger' ? 'text-bg-danger' : type === 'warning' ? 'text-bg-warning' : type === 'info' ? 'text-bg-info' : 'text-bg-success';
      var icon = type === 'danger' ? 'bi-exclamation-octagon' : type === 'warning' ? 'bi-exclamation-triangle-fill' : 'bi-check-circle-fill';
      var el = document.createElement('div');
      el.className = 'toast align-items-center border-0 ' + bgClass;
      el.setAttribute('role', 'alert');
      el.innerHTML = '<div class="d-flex"><div class="toast-body small fw-semibold"><i class="bi ' + icon + ' me-2"></i>' + App.escapeHtml(message) + '</div>' +
        '<button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button></div>';
      container.appendChild(el);
      var t = new bootstrap.Toast(el, { delay: 3200 });
      t.show();
      el.addEventListener('hidden.bs.toast', function () { el.remove(); });
    },

    confirmAction: function (title, message, onConfirm, btnClass) {
      App.ensureModalsExist();
      document.getElementById('confirmModalTitle').textContent = title || 'Confirm Action';
      document.getElementById('confirmModalBody').innerHTML = message || 'Are you sure you want to proceed?';
      var okBtn = document.getElementById('confirmModalOkBtn');
      okBtn.className = 'btn btn-sm ' + (btnClass || 'btn-primary');
      var newBtn = okBtn.cloneNode(true);
      okBtn.parentNode.replaceChild(newBtn, okBtn);
      var modalEl = document.getElementById('portalConfirmModal');
      var modal = bootstrap.Modal.getOrCreateInstance(modalEl);
      newBtn.addEventListener('click', function () {
        modal.hide();
        if (typeof onConfirm === 'function') onConfirm();
      });
      modal.show();
    },

    statusBadge: function (status) {
      var map = {
        'Active': 'bg-success-subtle text-success border border-success-subtle',
        'Accredited': 'bg-success-subtle text-success border border-success-subtle',
        'Accredited (Prior Cycle)': 'bg-success-subtle text-success border border-success-subtle',
        'Approved': 'bg-success-subtle text-success border border-success-subtle',
        'Paid': 'bg-success-subtle text-success border border-success-subtle',
        'Completed': 'bg-success-subtle text-success border border-success-subtle',
        'Payment Completed': 'bg-teal-soft border border-success-subtle',
        'Draft': 'bg-secondary-subtle text-secondary border',
        'Archived': 'bg-secondary-subtle text-secondary border',
        'Inactive': 'bg-secondary-subtle text-secondary border',
        'Deactivated': 'bg-secondary-subtle text-secondary border',
        'Pending': 'bg-warning-subtle text-warning-emphasis border border-warning-subtle',
        'Pending Review': 'bg-warning-subtle text-warning-emphasis border border-warning-subtle',
        'Payment Pending': 'bg-warning-subtle text-warning-emphasis border border-warning-subtle',
        'In Progress': 'bg-info-subtle text-info-emphasis border border-info-subtle',
        'Under Review': 'bg-primary-subtle text-primary border border-primary-subtle',
        'Submitted': 'bg-primary-subtle text-primary border border-primary-subtle',
        'Admin Verification': 'bg-info-subtle text-info-emphasis border border-info-subtle',
        'Self-Assessment': 'bg-info-subtle text-info-emphasis border border-info-subtle',
        'Documentation Review': 'bg-primary-subtle text-primary border border-primary-subtle',
        'Panel Review': 'bg-primary-subtle text-primary border border-primary-subtle',
        'Site Inspection': 'bg-teal-soft border',
        'Scheduled': 'bg-teal-soft border',
        'Report Submitted': 'bg-success-subtle text-success border border-success-subtle',
        'Final Evaluation': 'bg-navy-soft border',
        'Expired': 'bg-danger-subtle text-danger border border-danger-subtle',
        'Rejected': 'bg-danger-subtle text-danger border border-danger-subtle',
        'Delivered': 'bg-success-subtle text-success border border-success-subtle',
        'Published': 'bg-success-subtle text-success border border-success-subtle',
        'Resolved': 'bg-success-subtle text-success border border-success-subtle',
        'Closed': 'bg-secondary-subtle text-secondary border',
        'Open': 'bg-primary-subtle text-primary border border-primary-subtle',
        'Assigned': 'bg-info-subtle text-info-emphasis border border-info-subtle',
        'Awaiting Institution Response': 'bg-warning-subtle text-warning-emphasis border border-warning-subtle',
        'Awaiting Internal Response': 'bg-warning-subtle text-warning-emphasis border border-warning-subtle',
        'Escalated': 'bg-danger-subtle text-danger border border-danger-subtle',
        'New': 'bg-teal-soft border',
        'Pending Payment': 'bg-warning-subtle text-warning-emphasis border border-warning-subtle',
        'Renewal Due': 'bg-warning-subtle text-warning-emphasis border border-warning-subtle',
        'Suspended': 'bg-danger-subtle text-danger border border-danger-subtle',
        'Cancelled': 'bg-secondary-subtle text-secondary border',
        'Failed': 'bg-danger-subtle text-danger border border-danger-subtle',
        'Overdue': 'bg-danger-subtle text-danger border border-danger-subtle',
        'Unpaid': 'bg-warning-subtle text-warning-emphasis border border-warning-subtle',
        'Verification': 'bg-info-subtle text-info-emphasis border border-info-subtle',
        'Payment Processing': 'bg-primary-subtle text-primary border border-primary-subtle',
        'Critical': 'bg-danger text-white',
        'High': 'bg-danger-subtle text-danger border border-danger-subtle',
        'Medium': 'bg-warning-subtle text-warning-emphasis border border-warning-subtle',
        'Low': 'bg-light text-dark border'
      };
      var cls = map[status] || 'bg-light text-dark border';
      return '<span class="badge-status ' + cls + '">' + App.escapeHtml(status || '-') + '</span>';
    },

    COUNTRIES: [
      'United States', 'Canada', 'United Kingdom', 'India', 'United Arab Emirates',
      'Singapore', 'Australia', 'Germany', 'France', 'Switzerland', 'Netherlands',
      'Spain', 'Italy', 'Malaysia', 'Saudi Arabia', 'Qatar', 'Japan', 'South Korea',
      'China', 'Brazil', 'Mexico', 'Colombia', 'Peru', 'Chile', 'South Africa',
      'Nigeria', 'Kenya', 'Egypt', 'Turkey', 'Poland', 'Ireland', 'Sweden', 'Norway',
      'Denmark', 'New Zealand', 'Thailand', 'Indonesia', 'Philippines', 'Vietnam'
    ],

    initSearchableCountry: function (inputEl, onChange) {
      if (!inputEl || inputEl.dataset.countryInit) return;
      inputEl.dataset.countryInit = '1';
      var wrap = inputEl.closest('.country-search-wrap');
      if (!wrap) {
        wrap = document.createElement('div');
        wrap.className = 'country-search-wrap';
        inputEl.parentNode.insertBefore(wrap, inputEl);
        wrap.appendChild(inputEl);
      }
      var dd = document.createElement('div');
      dd.className = 'country-search-dropdown';
      wrap.appendChild(dd);

      function renderOpts(q) {
        var term = String(q || '').trim().toLowerCase();
        var list = App.COUNTRIES.filter(function (c) {
          return !term || c.toLowerCase().indexOf(term) !== -1;
        });
        dd.innerHTML = list.length ? list.map(function (c) {
          return '<div class="country-search-item" data-val="' + App.escapeHtml(c) + '">' + App.escapeHtml(c) + '</div>';
        }).join('') : '<div class="p-2 small text-muted">No matching countries</div>';
      }

      inputEl.addEventListener('focus', function () {
        renderOpts(inputEl.value);
        dd.classList.add('open');
      });
      inputEl.addEventListener('input', function () {
        renderOpts(inputEl.value);
        dd.classList.add('open');
        if (typeof onChange === 'function') onChange(inputEl.value);
      });
      dd.addEventListener('mousedown', function (e) {
        var item = e.target.closest('.country-search-item');
        if (!item) return;
        e.preventDefault();
        inputEl.value = item.getAttribute('data-val');
        dd.classList.remove('open');
        if (typeof onChange === 'function') onChange(inputEl.value);
      });
      inputEl.addEventListener('blur', function () {
        setTimeout(function () { dd.classList.remove('open'); }, 160);
      });
    },

    exportToCSV: function (filename, headers, rows) {
      function csvCell(val) {
        var str = val === null || val === undefined ? '' : String(val);
        if (str.indexOf('"') !== -1 || str.indexOf(',') !== -1 || str.indexOf('\n') !== -1) {
          return '"' + str.replace(/"/g, '""') + '"';
        }
        return str;
      }
      var lines = [headers.map(csvCell).join(',')];
      rows.forEach(function (r) {
        lines.push(r.map(csvCell).join(','));
      });
      var blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      App.showToast('Exported ' + filename, 'success');
    },

    renderWorkflowStepper: function (currentStatus) {
      var stages = global.AccredPortal.WORKFLOW_STAGES;
      var displayStages = stages.filter(function (s) { return s !== 'Rejected'; });
      var isRejected = currentStatus === 'Rejected';
      var currentIdx = displayStages.indexOf(currentStatus);

      var html = '<div class="workflow-stepper">';
      displayStages.forEach(function (stage, idx) {
        var cls = '';
        var icon = idx + 1;
        if (isRejected && idx >= currentIdx) {
          cls = idx === displayStages.length - 1 ? 'rejected' : '';
        } else if (currentIdx > idx || currentStatus === 'Approved') {
          cls = 'done';
          icon = '<i class="bi bi-check"></i>';
        } else if (idx === currentIdx) {
          cls = 'current';
        }
        html += '<div class="workflow-step ' + cls + '">' +
          '<div class="workflow-step-dot">' + icon + '</div>' +
          '<div class="workflow-step-label">' + stage + '</div></div>';
      });
      if (isRejected) {
        html += '<div class="workflow-step rejected"><div class="workflow-step-dot"><i class="bi bi-x"></i></div><div class="workflow-step-label text-danger">Rejected</div></div>';
      }
      html += '</div>';
      return html;
    },

    escapeHtml: function (str) {
      if (str === null || str === undefined) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },

    formatCurrency: function (amount) {
      return '$' + Number(amount || 0).toLocaleString('en-US');
    },

    downloadPdfReport: function (titleOrSpec, subtitle, headers, rows, filename) {
      var spec = null;
      var outFilename = filename || 'acbsp_report.pdf';
      if (titleOrSpec && typeof titleOrSpec === 'object' && !Array.isArray(titleOrSpec)) {
        spec = titleOrSpec;
        outFilename = spec.filename || filename || 'ACBSP_Accreditation_Report.pdf';
      } else {
        spec = {
          reportTitle: titleOrSpec || 'ACBSP ACCREDITATION EVALUATION REPORT',
          reportSubtitle: subtitle || 'Official Quality Assurance & Accreditation Analytics Export',
          reportCode: 'ACBSP-RPT-' + new Date().getFullYear(),
          metaPairs: [
            { label: 'Report Title', value: titleOrSpec || 'ACBSP Analytics Report' },
            { label: 'Generated Date', value: new Date().toISOString().slice(0, 10) },
            { label: 'Scope / Notes', value: subtitle || 'Platform Summary' },
            { label: 'Record Count', value: String((rows || []).length) + ' Entries' }
          ],
          sections: [
            {
              title: titleOrSpec || 'Detailed Evaluation Table',
              type: 'table',
              headers: headers || [],
              rows: rows || []
            }
          ],
          decisionStatus: 'Official Portal Report Export'
        };
      }
      var docMgr = global.AccredPortal.DocumentManager || global.AccredPortal.Documents;
      var blob = docMgr && docMgr.buildAcbspReportPdfBlob
        ? docMgr.buildAcbspReportPdfBlob(spec)
        : (docMgr && docMgr.buildSimplePdfBlob
          ? docMgr.buildSimplePdfBlob(spec.reportTitle || 'ACBSP Report', [])
          : new Blob([], { type: 'application/pdf' }));
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = outFilename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
      App.showToast('Downloaded ACBSP Report: ' + outFilename, 'success');
    },

    buildAcbspApplicationReportSpec: function (data, app, inst, focusStdId) {
      var targetInst = inst || (data.institutions || []).find(function (i) { return app && i.id === app.institutionId; }) || (data.institutions || [])[0];
      var fwId = (app && app.frameworkId) || (targetInst && targetInst.currentFrameworkId) || 'FW-V2';
      var fw = (data.frameworks || []).find(function (f) { return f.id === fwId; }) || (data.frameworks || [])[0];
      var cycle = (app && app.academicYear) || (data.settings && data.settings.activeAcademicYear) || '2026-2027';
      var scoringRef2 = global.AccredPortal.ScoringEngine || global.AccredPortal.Scoring;
      var scores = scoringRef2
        ? (scoringRef2.computeInstitutionScores(data, targetInst.id, cycle, fw.id) || { standards: [], overallSelfScore: 0, overallAiScore: 0, overallReviewerScore: 0, overallPanelScore: 0, completedOfficialCriteria: 0, totalOfficialCriteria: 0 })
        : { standards: [], overallSelfScore: 0, overallAiScore: 0, overallReviewerScore: 0, overallPanelScore: 0, completedOfficialCriteria: 0, totalOfficialCriteria: 0 };

      var pan = (app && app.assignedPanelId)
        ? (data.panels || []).find(function (p) { return p.id === app.assignedPanelId; })
        : (data.panels || []).find(function (p) { return app && (p.assignedApplicationIds || []).indexOf(app.id) !== -1; });
      var leadRev = pan ? (data.reviewers || []).find(function (r) { return r.id === pan.leadReviewerId; }) : null;
      var resultObj = (data.accreditationResults || []).find(function (r) {
        return (app && r.applicationId === app.id) || r.institutionId === targetInst.id;
      });
      var instDocs = (data.documents || []).filter(function (d) {
        return d.institutionId === targetInst.id && d.academicYear === cycle;
      });
      var instPays = (data.payments || []).filter(function (p) {
        return p.institutionId === targetInst.id;
      });
      var docMgrRef = global.AccredPortal.DocumentManager || global.AccredPortal.Documents;
      var missingDocs = docMgrRef && docMgrRef.identifyMissingDocuments
        ? docMgrRef.identifyMissingDocuments(data, targetInst.id, cycle, fw.id)
        : [];

      var standardsList = focusStdId
        ? scores.standards.filter(function (s) { return (s.standardId || s.id) === focusStdId; })
        : scores.standards;
      var focusStdObj = focusStdId ? standardsList[0] : null;

      var stdRows = standardsList.map(function (s) {
        return [
          s.code,
          s.name,
          s.weightage + '%',
          s.completedCriteria + '/' + s.totalCriteria,
          (s.selfScore || 0) + '%',
          (s.aiScore || 0) + '%',
          (s.reviewerScore || 0) + '%',
          (s.panelScore || s.reviewerScore || 0) + '%'
        ];
      });

      var totalWeight = standardsList.reduce(function (a, s) { return a + (Number(s.weightage) || 0); }, 0);
      var criterionScoreRows = [];
      var criterionCards = [];
      standardsList.forEach(function (s) {
        (s.criteria || []).forEach(function (cr) {
          var crId = cr.criterionId || cr.id;
          var key = targetInst.id + '::' + cycle + '::' + crId;
          var resp = (data.responses && data.responses[key]) || {};
          var linked = instDocs.filter(function (d) { return d.criterionId === crId; }).map(function (d) { return d.name + ' [' + d.status + ', ' + (d.version || 'v1.0') + ']'; });
          var fullCr = (fw.criteria || []).find(function (x) { return x.id === crId; }) || cr;
          var aiParams = (resp.aiEvaluation && resp.aiEvaluation.parameters)
            ? ('Rel:' + resp.aiEvaluation.parameters.responseRelevance + ' Evid:' + resp.aiEvaluation.parameters.evidenceAvailability + ' Qual:' + resp.aiEvaluation.parameters.documentationQuality + ' Comp:' + resp.aiEvaluation.parameters.compliance)
            : '';

          criterionScoreRows.push([
            cr.code,
            cr.name + ' (' + s.code + ')',
            (cr.weightage || 0) + '%',
            String(fullCr.maxScore || 100),
            cr.status || 'Pending',
            (cr.selfScore !== null && cr.selfScore !== undefined ? String(cr.selfScore) : '-'),
            (cr.aiScore !== null && cr.aiScore !== undefined ? String(cr.aiScore) : '-'),
            (cr.reviewerScore !== null && cr.reviewerScore !== undefined ? String(cr.reviewerScore) : '-'),
            (cr.panelScore !== null && cr.panelScore !== undefined ? String(cr.panelScore) : '-')
          ]);

          var revRemark = resp.reviewerComment ? ('Reviewer: ' + resp.reviewerComment) : '';
          var panNote = resp.panelNote ? ('Panel: ' + resp.panelNote) : '';
          var remarksLine = [revRemark, panNote].filter(Boolean).join(' | ');
          criterionCards.push({
            heading: s.code + ' / ' + cr.code + ' - ' + cr.name,
            badge: (cr.status || 'Pending') + ' | Self:' + (cr.selfScore !== null && cr.selfScore !== undefined ? cr.selfScore : '-') + ' AI:' + (cr.aiScore !== null && cr.aiScore !== undefined ? cr.aiScore : '-') + ' Rev:' + (cr.reviewerScore !== null && cr.reviewerScore !== undefined ? cr.reviewerScore : '-') + ' Pan:' + (cr.panelScore !== null && cr.panelScore !== undefined ? cr.panelScore : '-'),
            subtitle: 'Dept: ' + (resp.assignedDepartment || 'Office of the Dean') + (aiParams ? ' | AI Params [' + aiParams + ']' : '') + ' | Evidence: ' + (linked.length ? linked.join(', ') : 'Required: ' + ((fullCr.requiredEvidence || []).join(', ') || '-')),
            body: resp.responseText || 'No institutional narrative response recorded for this cycle yet.',
            footer: remarksLine || ('Evaluation Guidelines: ' + (fullCr.guidelines || '-'))
          });
        });
      });

      if (!focusStdId && Array.isArray(scores.supplementary) && scores.supplementary.length) {
        scores.supplementary.forEach(function (sup) {
          criterionScoreRows.push([
            sup.code,
            sup.name + ' [Supp]',
            '0%',
            '100',
            sup.status || 'Pending',
            (sup.selfScore !== null && sup.selfScore !== undefined ? String(sup.selfScore) : '-'),
            (sup.aiScore !== null && sup.aiScore !== undefined ? String(sup.aiScore) : '-'),
            '-',
            '-'
          ]);
        });
      }

      var instInsp = (data.inspections || []).find(function (x) {
        return x.institutionId === targetInst.id && (!app || x.applicationId === app.id || x.academicYear === cycle);
      });

      var qaBullets = [];
      if (targetInst.programsOffered && targetInst.programsOffered.length) {
        qaBullets.push('Programs & Enrollment: ' + targetInst.programsOffered.join(', ') + ' | Students: ' + (targetInst.studentStrength || '-') + ' | Faculty: ' + (targetInst.facultyStrength || '-'));
      }
      if (resultObj && (resultObj.strengths || []).length) {
        resultObj.strengths.forEach(function (st) { qaBullets.push('Strength / Commendation: ' + st); });
      } else {
        qaBullets.push('Strength / Commendation: Structured governance oversight and stakeholder engagement documented for ' + targetInst.name + '.');
      }
      if (resultObj && (resultObj.improvements || []).length) {
        resultObj.improvements.forEach(function (imp) { qaBullets.push('Opportunity for Improvement (OFI): ' + imp); });
      }
      if (pan && pan.recommendations) {
        qaBullets.push('Peer Review Panel Recommendation: ' + pan.recommendations);
      }
      if (pan && pan.discussionNotes) {
        qaBullets.push('Panel Discussion Summary: ' + pan.discussionNotes);
      }
      if (instInsp) {
        qaBullets.push('Site Inspection (' + instInsp.status + '): ' + instInsp.scheduledDates + ' (' + instInsp.mode + ') - ' + (instInsp.observations || 'Agenda scheduled.'));
      }
      if (missingDocs.length) {
        qaBullets.push('Pending / Missing Required Evidence (' + missingDocs.length + '): ' + missingDocs.slice(0, 6).map(function (m) { return m.criterionCode + ' (' + m.requiredDocument + ')'; }).join('; '));
      }

      var historyRows = (app && app.history && app.history.length ? app.history : []).map(function (h) {
        return [h.date || '-', h.status || '-', h.actor || '-', h.note || '-'];
      });
      var payRows = instPays.map(function (p) {
        return [p.invoiceNo, p.feeType, p.academicYear, '$' + Number(p.amount || 0).toLocaleString('en-US'), p.status, p.paidDate || p.dueDate || '-'];
      });

      var finalPanelDisplay = resultObj && resultObj.finalScore
        ? resultObj.finalScore + '%'
        : ((scores.overallPanelScore || scores.overallReviewerScore || 0) + '%');

      var doneTotal = scores.completedOfficialCriteria !== undefined ? scores.completedOfficialCriteria : (scores.completedCount || 0);
      var offTotal = scores.totalOfficialCriteria !== undefined ? scores.totalOfficialCriteria : (scores.totalOfficial || 0);

      var sections = [
        {
          title: focusStdObj ? ('SECTION 1: ' + focusStdObj.code + ' - ' + focusStdObj.name + ' WEIGHTED SCORECARD') : 'SECTION 1: ACBSP STANDARD-WISE WEIGHTED EVALUATION SCORECARD',
          type: 'table',
          colWidths: [0.08, 0.34, 0.08, 0.10, 0.10, 0.10, 0.10, 0.10],
          headers: ['Std', 'Accreditation Standard', 'Weight', 'Done', 'Self', 'AI (Sim)', 'Reviewer', 'Panel'],
          rows: stdRows,
          summaryRow: [
            'TOTAL',
            'Weighted Overall Institutional Accreditation Score',
            totalWeight + '%',
            doneTotal + '/' + offTotal,
            scores.overallSelfScore + '%',
            scores.overallAiScore + '%',
            scores.overallReviewerScore + '%',
            finalPanelDisplay
          ]
        },
        {
          title: 'SECTION 2: ALL CRITERIA SCORES, WEIGHTAGES & MAXIMUM VALUES',
          type: 'table',
          colWidths: [0.08, 0.30, 0.07, 0.07, 0.12, 0.09, 0.09, 0.09, 0.09],
          headers: ['Code', 'Criterion & Standard', 'Wt%', 'Max', 'Status', 'Self', 'AI', 'Rev', 'Panel'],
          rows: criterionScoreRows,
          summaryRow: [
            'AVG',
            'Official Criteria Weighted Composite (' + doneTotal + '/' + offTotal + ' Done)',
            '100%',
            '100',
            'Weighted',
            scores.overallSelfScore + '%',
            scores.overallAiScore + '%',
            scores.overallReviewerScore + '%',
            finalPanelDisplay
          ]
        },
        {
          title: 'SECTION 3: DETAILED CRITERION NARRATIVES, AI PARAMETERS, EVIDENCE & REMARKS',
          type: 'cards',
          items: criterionCards
        },
        {
          title: 'SECTION 4: QUALITY ASSURANCE FINDINGS, SITE VISIT & RECOMMENDATIONS',
          type: 'bullets',
          items: qaBullets
        }
      ];

      if (historyRows.length) {
        sections.push({
          title: 'SECTION 5: ACCREDITATION WORKFLOW & REVIEW AUDIT TRAIL',
          type: 'table',
          colWidths: [0.15, 0.22, 0.23, 0.40],
          headers: ['Date', 'Workflow Stage', 'Actor / Authority', 'Action / Review Note'],
          rows: historyRows
        });
      }

      if (payRows.length) {
        sections.push({
          title: (historyRows.length ? 'SECTION 6' : 'SECTION 5') + ': ACCREDITATION FEE & PAYMENT COMPLIANCE RECORD',
          type: 'table',
          colWidths: [0.18, 0.26, 0.14, 0.14, 0.14, 0.14],
          headers: ['Invoice No', 'Fee Category', 'Cycle', 'Amount', 'Status', 'Paid / Due'],
          rows: payRows
        });
      }

      return {
        filename: 'ACBSP_Accreditation_Report_' + (app ? app.id : targetInst.code) + (focusStdObj ? '_' + focusStdObj.code : '') + '.pdf',
        reportCode: (app ? app.id : targetInst.code) + '-' + cycle.replace('-', ''),
        reportTitle: focusStdObj
          ? ('ACBSP STANDARD EVALUATION REPORT: ' + focusStdObj.code + ' - ' + focusStdObj.name.toUpperCase())
          : 'ACBSP INSTITUTIONAL ACCREDITATION EVALUATION REPORT',
        reportSubtitle: targetInst.name + ' (' + targetInst.code + ')  |  ' + fw.name + ' v' + fw.version + '  |  Academic Cycle ' + cycle,
        metaPairs: [
          { label: 'Institution', value: targetInst.name + ' (' + targetInst.code + ')' },
          { label: 'Application ID', value: (app ? app.id : 'Institutional Profile') + (app ? ' (' + app.applicationType + ')' : '') },
          { label: 'Institution Type', value: (targetInst.type || '-') + '  |  ' + (targetInst.location || '-') },
          { label: 'Framework', value: fw.name + ' (v' + fw.version + ')' },
          { label: 'Academic Cycle', value: cycle },
          { label: 'Workflow Status', value: (app ? app.status : targetInst.accreditationStatus) },
          { label: 'Primary Contact', value: (targetInst.contactPerson || '-') + ' (' + (targetInst.email || '-') + ')' },
          { label: 'Review Panel', value: pan ? (pan.name + (leadRev ? ' | Lead: ' + leadRev.name : '')) : 'Assigned Peer Review Team' }
        ],
        kpis: [
          { label: 'Self-Assessment Score', value: scores.overallSelfScore + '%' },
          { label: 'AI Readiness (Simulated)', value: scores.overallAiScore + '%' },
          { label: 'Peer Reviewer Weighted', value: scores.overallReviewerScore + '%' },
          { label: 'Final / Panel Decision Score', value: finalPanelDisplay }
        ],
        sections: sections,
        signatory: (leadRev ? leadRev.name : 'Dr. Alexander Sterling') + ' — Accreditation Peer Review Chair',
        decisionStatus: (resultObj ? resultObj.status : (app ? app.status : targetInst.accreditationStatus)) + (resultObj && resultObj.certificateNo ? ' (' + resultObj.certificateNo + ')' : ''),
        issuedDate: new Date().toISOString().slice(0, 10)
      };
    },

    initLocalChatbot: function (portalType, session, activePage) {
      if (document.getElementById('portalChatbotToggle')) return;

      var isAdmin = portalType === 'admin';
      var storeKey = 'acbsp_local_chat_' + portalType + '_' + (session && session.userId ? session.userId : 'user');

      var quickPrompts = isAdmin
        ? [
            'Platform Overview',
            '11-Stage App Workflow',
            'Framework & Override Guide',
            'Reviewer & Panel Scoring',
            'Reports & PDF Download'
          ]
        : [
            'My Accreditation Status',
            'Missing Documents Check',
            'Custom Framework & Score Setup',
            'Fee & Payment Status',
            'Inspection & Certificate'
          ];

      function linkBtn(href, label) {
        return '<a href="' + href + '" class="btn btn-outline-teal btn-sm py-0 px-2 mt-2 me-1" style="font-size:0.72rem;"><i class="bi bi-arrow-right-circle me-1"></i>' + App.escapeHtml(label) + '</a>';
      }

      function getCollegeLiveCtx(data) {
        var inst = (data.institutions || []).find(function (i) { return i.id === (session && session.institutionId); }) || (data.institutions || [])[0];
        var yr = (data.settings && data.settings.activeAcademicYear) || '2026-2027';
        var apps = (data.applications || []).filter(function (a) { return a.institutionId === inst.id; });
        var app = apps[0] || null;
        var fwId = (app && app.frameworkId) || inst.currentFrameworkId || 'FW-V2';
        var fw = (data.frameworks || []).find(function (f) { return f.id === fwId; }) || (data.frameworks || [])[0];
        var scRef = global.AccredPortal.ScoringEngine || global.AccredPortal.Scoring;
        var scores = scRef ? scRef.computeInstitutionScores(data, inst.id, yr, fw.id) : null;
        var docRef = global.AccredPortal.DocumentManager || global.AccredPortal.Documents;
        var missing = docRef ? docRef.identifyMissingDocuments(data, inst.id, yr, fw.id) : [];
        var docs = (data.documents || []).filter(function (d) { return d.institutionId === inst.id && d.academicYear === yr; });
        var pays = (data.payments || []).filter(function (p) { return p.institutionId === inst.id; });
        var insp = (data.inspections || []).find(function (x) { return x.institutionId === inst.id; });
        var res = (data.accreditationResults || []).find(function (r) { return r.institutionId === inst.id; });
        return { inst: inst, yr: yr, app: app, fw: fw, scores: scores, missing: missing, docs: docs, pays: pays, insp: insp, res: res };
      }

      function buildBotReply(rawQuery) {
        var q = String(rawQuery || '').trim().toLowerCase();
        var data = global.AccredPortal.Storage.getData();

        if (isAdmin) {
          var insts = data.institutions || [];
          var apps = data.applications || [];
          var revList = data.reviewers || [];
          var panList = data.panels || [];
          var customFws = (data.frameworks || []).filter(function (f) { return !!f.isCollegeCustom; });
          var pendApps = apps.filter(function (a) { return a.status !== 'Approved' && a.status !== 'Rejected'; });
          var pendPays = (data.payments || []).filter(function (p) { return p.status !== 'Paid'; });

          if (/overview|status|kpi|dashboard|summary|hello|hi|help/.test(q)) {
            return '<strong>Super Admin Live Platform Snapshot:</strong><br>' +
              '&bull; Institutions: <strong>' + insts.length + '</strong> (' + insts.filter(function (i) { return i.accreditationStatus === 'Accredited'; }).length + ' Accredited, ' + insts.filter(function (i) { return i.accreditationStatus === 'Expired'; }).length + ' Expired)<br>' +
              '&bull; Active Applications: <strong>' + pendApps.length + '</strong> of ' + apps.length + ' total<br>' +
              '&bull; Reviewers &amp; Panels: <strong>' + revList.length + '</strong> Reviewers, <strong>' + panList.length + '</strong> Panels<br>' +
              '&bull; Pending Fee Invoices: <strong>' + pendPays.length + '</strong><br>' +
              'Ask me about <em>workflow, frameworks/override, reviewer &amp; panel scoring, AI setup, fees, or reports</em>.' +
              '<div>' + linkBtn('dashboard.html', 'Dashboard') + linkBtn('applications.html', 'Applications') + linkBtn('reports.html', 'Reports') + '</div>';
          }
          if (/workflow|stage|application|approve|reject|clarif/.test(q)) {
            return '<strong>11-Stage Accreditation Application Process:</strong><br>' +
              '<code>Draft &rarr; Submitted &rarr; Admin Verification &rarr; Payment Pending &rarr; Payment Completed &rarr; Self-Assessment &rarr; Documentation Review &rarr; Panel Review &rarr; Site Inspection &rarr; Final Evaluation &rarr; Approved / Rejected</code><br><br>' +
              '<strong>Current Queue:</strong> ' + pendApps.slice(0, 3).map(function (a) {
                return App.escapeHtml(a.id + ' (' + a.status + ')');
              }).join(', ') + '<br>' +
              'In <strong>Accreditation Applications</strong>, you can approve/reject stages, request clarifications, or assign framework &amp; review panels.' +
              '<div>' + linkBtn('applications.html', 'Manage Applications') + '</div>';
          }
          if (/framework|override|custom|criteria|weight|standard/.test(q)) {
            return '<strong>Framework &amp; College Custom Override Process:</strong><br>' +
              '1. Create, clone, preview, or activate Official versions in <strong>Framework Management</strong> (historical applications keep their original version).<br>' +
              '2. Configure 7 Standards &amp; Criterion weights/evidence in <strong>Criteria Management</strong>.<br>' +
              '3. Institution Custom Frameworks detected: <strong>' + customFws.length + '</strong>. Use <strong>Admin Override</strong> to approve weights, enforce official 100% weights, or lock college edits.' +
              '<div>' + linkBtn('frameworks.html', 'Frameworks & Override') + linkBtn('criteria.html', 'Criteria Management') + '</div>';
          }
          if (/panel|review|mark|score|evidence|response/.test(q)) {
            return '<strong>Reviewer &amp; Panel Evaluation Process:</strong><br>' +
              '1. Assign reviewers &amp; expertise deadlines in <strong>Reviewer &amp; Workspace</strong> and submit criterion-level scores + evidence requests.<br>' +
              '2. Open <strong>Review Panels</strong> to see each institution&apos;s criterion narrative and click <strong>View Response &amp; Docs</strong> to inspect PDFs/attachments before entering Final Panel marks.<br>' +
              '3. Click <strong>Approve &amp; Issue Certificate</strong> to finalize accreditation results.' +
              '<div>' + linkBtn('reviewers.html', 'Reviewer Workspace') + linkBtn('panels.html', 'Review Panels') + '</div>';
          }
          if (/ai|evaluat|simulat/.test(q)) {
            return '<strong>Simulated AI Evaluation Configuration:</strong><br>' +
              'Configure scoring weightages (<em>Response Relevance, Evidence Availability, Documentation Quality, Compliance</em> = 100%), minimum response words, and compliance pass threshold (currently <strong>' + (data.aiConfig ? data.aiConfig.passThreshold : 75) + '%</strong>). Outputs use deterministic JS rules, clearly labeled as simulated.' +
              '<div>' + linkBtn('ai-evaluation.html', 'AI Configuration') + '</div>';
          }
          if (/fee|pay|invoice|receipt/.test(q)) {
            return '<strong>Fee &amp; Payment Tracking:</strong><br>' +
              'Currently <strong>' + pendPays.length + '</strong> pending invoice(s). Configure Application, Inspection, and Renewal fees or generate invoices/receipts in <strong>Fee Management</strong>.' +
              '<div>' + linkBtn('payments.html', 'Fee Management') + '</div>';
          }
          if (/report|pdf|csv|scorecard|download|college/.test(q)) {
            return '<strong>Reports, Criteria Scorecards &amp; ACBSP PDF Export:</strong><br>' +
              '1. On <strong>Dashboard</strong> or <strong>Reports</strong>, click any institution name/row to open its full <strong>Criteria Scorecard &amp; Recommendations</strong>.<br>' +
              '2. Click <strong>PDF Report</strong> to download the multi-page ACBSP-formatted evaluation report containing all standards, criteria scores, weightages, AI parameters, narratives, evidence, inspection notes, and fees.' +
              '<div>' + linkBtn('reports.html', 'Reports & Analytics') + linkBtn('institutions.html', 'Institutions') + '</div>';
          }
          if (/setting|backup|audit|reset|role|user/.test(q)) {
            return '<strong>System Settings &amp; Governance:</strong><br>' +
              'Configure active academic year, role permissions matrix, notification toggles, view/export <strong>Audit Logs</strong>, download/restore JSON backups, or reset demo defaults.' +
              '<div>' + linkBtn('settings.html', 'System Settings') + '</div>';
          }
          return 'I can guide you through any <strong>Super Admin</strong> process:<br>' +
            '&bull; <strong>Platform Overview</strong> (live institution &amp; app KPIs)<br>' +
            '&bull; <strong>11-Stage App Workflow</strong> &amp; clarifications<br>' +
            '&bull; <strong>Frameworks &amp; Admin Score Override</strong><br>' +
            '&bull; <strong>Reviewer &amp; Panel Evidence Review + Marks</strong><br>' +
            '&bull; <strong>AI Config, Fee Management, ACBSP PDF Reports &amp; Backups</strong>' +
            '<div>' + linkBtn('dashboard.html', 'Dashboard') + linkBtn('panels.html', 'Panels') + linkBtn('reports.html', 'Reports') + '</div>';
        }

        // College / Institution Assistant
        var ctx = getCollegeLiveCtx(data);
        var doneC = ctx.scores ? ctx.scores.completedOfficialCriteria : 0;
        var totC = ctx.scores ? ctx.scores.totalOfficialCriteria : 0;

        if (/status|overview|dashboard|progress|score|hello|hi|help/.test(q)) {
          return '<strong>' + App.escapeHtml(ctx.inst.name) + ' (' + App.escapeHtml(ctx.yr) + ') Live Status:</strong><br>' +
            '&bull; Application: <strong>' + App.escapeHtml(ctx.app ? ctx.app.id + ' (' + ctx.app.status + ')' : 'Not Started') + '</strong><br>' +
            '&bull; Active Framework: <strong>' + App.escapeHtml(ctx.fw.name) + ' v' + App.escapeHtml(ctx.fw.version) + '</strong><br>' +
            '&bull; Criteria Completed: <strong>' + doneC + ' / ' + totC + '</strong><br>' +
            '&bull; Composite Scores: Self <strong>' + (ctx.scores ? ctx.scores.overallSelfScore : 0) + '%</strong> | AI (Sim) <strong>' + (ctx.scores ? ctx.scores.overallAiScore : 0) + '%</strong> | Reviewer <strong>' + (ctx.scores ? ctx.scores.overallReviewerScore : 0) + '%</strong><br>' +
            '&bull; Tip: Click any score number in <em>Standard Performance</em> on Dashboard to inspect criterion details!' +
            '<div>' + linkBtn('dashboard.html', 'Dashboard') + linkBtn('framework.html', 'Workspace') + '</div>';
        }
        if (/missing|doc|upload|evidence|file|year/.test(q)) {
          var missSample = ctx.missing.slice(0, 4).map(function (m) {
            return '&bull; <code>' + App.escapeHtml(m.criterionCode) + '</code>: ' + App.escapeHtml(m.requiredDocument);
          }).join('<br>');
          return '<strong>Year-Wise Documentation (' + App.escapeHtml(ctx.yr) + '):</strong><br>' +
            '&bull; Uploaded Files: <strong>' + ctx.docs.length + '</strong><br>' +
            '&bull; Missing Required Evidence: <strong>' + ctx.missing.length + '</strong><br>' +
            (missSample ? '<div class="mt-1">' + missSample + '</div>' : 'All mandatory evidence mapped!') +
            '<div class="mt-1">In <strong>Framework &amp; Criteria</strong>, click any document chip to download it, or click <strong>+ Add Required Doc</strong> on any criterion.</div>' +
            '<div>' + linkBtn('documentation.html', 'Documentation') + linkBtn('framework.html', 'Criteria Workspace') + '</div>';
        }
        if (/custom|setup|weight|criteria|supplement|score/.test(q)) {
          return '<strong>Framework Creation, Score Setup &amp; Criteria Process:</strong><br>' +
            '1. Click <strong>Create Custom Framework</strong> in <em>Framework &amp; Criteria</em> to clone ACBSP or start with 3 internal standards.<br>' +
            '2. Click <strong>Score Setup</strong> to edit Max Score, Pass Threshold %, and dynamic 100% Standard Weights (with Auto-Balance).<br>' +
            '3. Use <strong>Add Supplementary Criterion</strong> for internal benchmarks (excluded from official ACBSP scoring).' +
            '<div>' + linkBtn('framework.html', 'Open Framework Workspace') + '</div>';
        }
        if (/ai|self|assess|evaluat|simulat/.test(q)) {
          return '<strong>AI-Assisted Self-Assessment (Simulated):</strong><br>' +
            '1. Open <strong>AI Self-Assessment</strong>, select a criterion, enter your institutional narrative, and map supporting files.<br>' +
            '2. Click <strong>Run / Re-Evaluate</strong> to compute simulated Relevance, Evidence, Quality, and Compliance scores plus Strengths &amp; Missing Evidence.<br>' +
            '<em>Note: AI scores are indicative guidance only, not official ACBSP decisions.</em>' +
            '<div>' + linkBtn('self-assessment.html', 'Open AI Self-Assessment') + '</div>';
        }
        if (/fee|pay|invoice|receipt/.test(q)) {
          var pendPay = ctx.pays.filter(function (p) { return p.status !== 'Paid'; });
          var paidPay = ctx.pays.filter(function (p) { return p.status === 'Paid'; });
          return '<strong>Payments &amp; Invoices Summary:</strong><br>' +
            '&bull; Paid Invoices: <strong>' + paidPay.length + '</strong> | Pending: <strong>' + pendPay.length + '</strong><br>' +
            (pendPay.length ? '&bull; Next Due: <strong>' + App.escapeHtml(pendPay[0].invoiceNo + ' - ' + pendPay[0].feeType + ' ($' + pendPay[0].amount + ')') + '</strong><br>' : '') +
            'Open <strong>Payments &amp; Invoices</strong> to settle pending fees (simulated) or print/download receipts.' +
            '<div>' + linkBtn('payments.html', 'Payments & Invoices') + '</div>';
        }
        if (/inspect|visit|agenda|panel|cert|result|report|pdf/.test(q)) {
          var inspInfo = ctx.insp
            ? ('Scheduled <strong>' + App.escapeHtml(ctx.insp.scheduledDates) + '</strong> (' + App.escapeHtml(ctx.insp.mode) + ' — ' + App.escapeHtml(ctx.insp.status) + ')')
            : 'No inspection visit scheduled yet';
          var resInfo = ctx.res
            ? ('<strong>' + App.escapeHtml(ctx.res.status) + '</strong> (' + ctx.res.finalScore + '%, Cert: ' + App.escapeHtml(ctx.res.certificateNo) + ')')
            : 'Pending final panel evaluation';
          return '<strong>Site Inspection, Results &amp; Reports:</strong><br>' +
            '&bull; Site Visit: ' + inspInfo + ' (Add/Edit/Delete visits, agenda sessions, requirements &amp; notes).<br>' +
            '&bull; Result Status: ' + resInfo + '.<br>' +
            '&bull; Download your PNG Certificate in <strong>Results</strong> or full ACBSP PDF/CSV reports in <strong>Reports &amp; Downloads</strong>.' +
            '<div>' + linkBtn('inspection.html', 'Inspection') + linkBtn('results.html', 'Results & Certificate') + linkBtn('reports.html', 'Reports') + '</div>';
        }
        if (/apply|application|profile|user|role|permission|workflow/.test(q)) {
          return '<strong>Application &amp; Institution Administration:</strong><br>' +
            '1. Complete <strong>Institution Profile</strong> and manage department roles in <strong>User Management</strong> (including simulated role switcher).<br>' +
            '2. Submit an Initial or Reaccreditation request and respond to clarifications in <strong>Accreditation Application</strong>.' +
            '<div>' + linkBtn('profile.html', 'Profile') + linkBtn('users.html', 'Users & Roles') + linkBtn('application.html', 'Application') + '</div>';
        }

        return 'I am your <strong>ACBSP Assistant</strong>. Ask me about:<br>' +
          '&bull; <strong>My Accreditation Status</strong> &amp; live standard scores<br>' +
          '&bull; <strong>Missing Documents</strong> &amp; year-wise evidence uploads<br>' +
          '&bull; <strong>Custom Framework, Score Setup &amp; Required Docs</strong><br>' +
          '&bull; <strong>AI Self-Assessment</strong>, <strong>Payments</strong>, <strong>Site Inspection</strong>, or <strong>Certificate &amp; Reports</strong>' +
          '<div>' + linkBtn('dashboard.html', 'Dashboard') + linkBtn('documentation.html', 'Documentation') + linkBtn('reports.html', 'Reports') + '</div>';
      }

      var fab = document.createElement('button');
      fab.type = 'button';
      fab.id = 'portalChatbotToggle';
      fab.className = 'portal-chatbot-fab no-print';
      fab.title = 'ACBSP Assistant';
      fab.setAttribute('aria-label', 'ACBSP Assistant');
      fab.innerHTML = '<i class="bi bi-chat-dots-fill fs-4"></i>';

      var widget = document.createElement('div');
      widget.id = 'portalChatbotWidget';
      widget.className = 'portal-chatbot-widget no-print';
      widget.innerHTML =
        '<div class="portal-chatbot-header">' +
          '<div class="d-flex align-items-center gap-2">' +
            '<i class="bi bi-robot fs-5" style="color:#5CE1D5;"></i>' +
            '<div><div class="fw-bold small lh-sm">ACBSP Assistant</div>' +
            '<div style="font-size:0.68rem;color:#99f6e4;">' + (isAdmin ? 'Super Admin Process Guide' : 'Institution Workflow Guide') + '</div></div>' +
          '</div>' +
          '<div class="d-flex align-items-center gap-1">' +
            '<button type="button" class="btn btn-sm text-white-50 p-1" id="chatbotClearBtn" title="Reset Chat"><i class="bi bi-arrow-counterclockwise"></i></button>' +
            '<button type="button" class="btn-close btn-close-white btn-sm" id="chatbotCloseBtn" aria-label="Close"></button>' +
          '</div>' +
        '</div>' +
        '<div class="portal-chatbot-messages" id="chatbotMessages"></div>' +
        '<div class="chatbot-chips" id="chatbotChips">' +
          quickPrompts.map(function (qp) {
            return '<button type="button" class="chatbot-chip-btn">' + App.escapeHtml(qp) + '</button>';
          }).join('') +
        '</div>' +
        '<form class="portal-chatbot-inputbar" id="chatbotForm">' +
          '<input type="text" class="form-control form-control-sm" id="chatbotInput" placeholder="Ask about status, workflow, docs, fees..." autocomplete="off">' +
          '<button type="submit" class="btn btn-teal btn-sm px-3"><i class="bi bi-send-fill"></i></button>' +
        '</form>';

      document.body.appendChild(fab);
      document.body.appendChild(widget);

      var msgBox = document.getElementById('chatbotMessages');
      var history = [];
      try {
        var saved = sessionStorage.getItem(storeKey);
        if (saved) history = JSON.parse(saved);
      } catch (e) { history = []; }

      if (!history.length) {
        history.push({
          role: 'bot',
          html: 'Hello <strong>' + App.escapeHtml(session ? session.fullName : 'User') + '</strong>! I am the <strong>ACBSP Assistant</strong>, powered by your live portal data. Pick a quick topic below or type a question.'
        });
      }

      function renderMessages() {
        msgBox.innerHTML = history.map(function (m) {
          return '<div class="chatbot-msg ' + (m.role === 'user' ? 'chatbot-msg-user' : 'chatbot-msg-bot') + '">' +
            (m.role === 'user' ? App.escapeHtml(m.text) : m.html) + '</div>';
        }).join('');
        msgBox.scrollTop = msgBox.scrollHeight;
        try { sessionStorage.setItem(storeKey, JSON.stringify(history.slice(-20))); } catch (e) {}
      }

      function handleQuery(txt) {
        var clean = String(txt || '').trim();
        if (!clean) return;
        history.push({ role: 'user', text: clean });
        history.push({ role: 'bot', html: buildBotReply(clean) });
        renderMessages();
      }

      fab.addEventListener('click', function () {
        widget.classList.toggle('open');
        if (widget.classList.contains('open')) {
          renderMessages();
          document.getElementById('chatbotInput').focus();
        }
      });

      document.getElementById('chatbotCloseBtn').addEventListener('click', function () {
        widget.classList.remove('open');
      });

      document.getElementById('chatbotClearBtn').addEventListener('click', function () {
        history = [{
          role: 'bot',
          html: 'Chat cleared. Ask anything about <strong>' + (isAdmin ? 'Super Admin workflows, overrides, panels, or reports' : 'your application, missing docs, score setup, fees, or inspection') + '</strong>.'
        }];
        renderMessages();
      });

      document.getElementById('chatbotChips').addEventListener('click', function (e) {
        var btn = e.target.closest('.chatbot-chip-btn');
        if (btn) handleQuery(btn.textContent);
      });

      document.getElementById('chatbotForm').addEventListener('submit', function (e) {
        e.preventDefault();
        var inp = document.getElementById('chatbotInput');
        var val = inp.value;
        inp.value = '';
        handleQuery(val);
      });

      renderMessages();
    }
  };

  // Global Chart.js plugin to display data values directly on all charts
  if (typeof global.Chart !== 'undefined' && !global.Chart.registry.plugins.get('acbspDataLabels')) {
    if (global.Chart.defaults && global.Chart.defaults.layout) {
      global.Chart.defaults.layout.padding = { top: 20, right: 12, bottom: 4, left: 4 };
    }
    global.Chart.register({
      id: 'acbspDataLabels',
      afterDatasetsDraw: function (chart) {
        try {
          if (!chart || !chart.chartArea) return;
          var lblPluginCfg = chart.options && chart.options.plugins && chart.options.plugins.acbspDataLabels;
          if (lblPluginCfg === false || (lblPluginCfg && lblPluginCfg.display === false)) return;
          var ctx = chart.ctx;
          var type = chart.config.type;
          var yScale = chart.options && chart.options.scales && chart.options.scales.y;
          var isPct = yScale && yScale.max === 100;

          chart.data.datasets.forEach(function (dataset, dsIndex) {
            var meta = chart.getDatasetMeta(dsIndex);
            if (!meta || meta.hidden || !Array.isArray(meta.data)) return;

            var lblStr = String(dataset.label || '');
            var suffix = (isPct || lblStr.indexOf('%') !== -1) ? '%' : '';

            meta.data.forEach(function (element, idx) {
              var val = dataset.data[idx];
              if (val === null || val === undefined) return;
              if (typeof element.x !== 'number' || typeof element.y !== 'number' || isNaN(element.x) || isNaN(element.y)) return;
              var txt = String(val) + suffix;

              ctx.save();
              ctx.font = '700 11px Inter, system-ui, -apple-system, sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';

              var safeX = Math.min(Math.max(element.x, chart.chartArea.left + 18), chart.chartArea.right - 18);

              if (type === 'doughnut' || type === 'pie') {
                if (Number(val) <= 0) { ctx.restore(); return; }
                var angleSpan = (element.endAngle || 0) - (element.startAngle || 0);
                if (angleSpan < 0.34 || (element.outerRadius || 0) < 42) { ctx.restore(); return; }
                var midAngle = (element.startAngle + element.endAngle) / 2;
                var radius = type === 'doughnut'
                  ? (element.innerRadius + element.outerRadius) / 2
                  : element.outerRadius * 0.62;
                var px = element.x + Math.cos(midAngle) * radius;
                var py = element.y + Math.sin(midAngle) * radius;
                ctx.fillStyle = '#ffffff';
                ctx.fillText(txt, px, py);
              } else if (type === 'bar') {
                var barY = Math.max(element.y - 9, chart.chartArea.top + 8);
                ctx.fillStyle = '#0f294a';
                ctx.fillText(txt, safeX, barY);
              } else if (type === 'line') {
                var offset = dsIndex % 2 === 0 ? -11 : 13;
                var ptY = Math.min(Math.max(element.y + offset, chart.chartArea.top + 10), chart.chartArea.bottom - 10);
                ctx.fillStyle = typeof dataset.borderColor === 'string' ? dataset.borderColor : '#0f294a';
                ctx.fillText(txt, safeX, ptY);
              } else if (type === 'radar') {
                ctx.font = '700 10px Inter, system-ui, sans-serif';
                ctx.fillStyle = typeof dataset.borderColor === 'string' ? dataset.borderColor : '#0f294a';
                ctx.fillText(txt, element.x, element.y - 8);
              }
              ctx.restore();
            });
          });
        } catch (err) {
          // Safeguard chart rendering
        }
      }
    });
  }

  global.AccredPortal = global.AccredPortal || {};
  global.AccredPortal.App = App;
})(window);
