/* ==========================================================================
   Accreditation Management Portal - Authentication & Role Session Engine
   ========================================================================== */

(function (global) {
  'use strict';

  var SESSION_KEY = 'acbsp_portal_session_v1';

  var Auth = {
    getSession: function () {
      try {
        var raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return null;
      }
    },

    saveSession: function (session, rememberMe) {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
      var serialized = JSON.stringify(session);
      if (rememberMe) {
        localStorage.setItem(SESSION_KEY, serialized);
      } else {
        sessionStorage.setItem(SESSION_KEY, serialized);
      }
    },

    login: function (loginType, username, password, rememberMe) {
      var uname = (username || '').trim();
      var pwd = (password || '').trim();
      var data = global.AccredPortal.Storage.getData();

      if (!loginType || loginType === 'auto') {
        loginType = uname === 'admin' ? 'admin' : 'college';
      }

      if (loginType === 'admin') {
        if (uname === 'admin' && pwd === 'admin123') {
          var adminSession = {
            loginType: 'admin',
            userId: 'ADMIN-001',
            username: 'admin',
            fullName: data.settings.adminProfile.name || 'Super Admin',
            role: 'Super Admin',
            email: data.settings.adminProfile.email || 'admin@acbsp-portal.org',
            institutionId: null,
            rememberMe: !!rememberMe,
            loggedInAt: new Date().toISOString()
          };
          this.saveSession(adminSession, rememberMe);
          global.AccredPortal.Storage.logAudit('Super Admin (admin)', 'Authentication', 'Signed in to Super Admin Portal');
          return { ok: true, session: adminSession, redirect: 'admin/dashboard.html' };
        }
        return { ok: false, error: 'Invalid Super Admin credentials. Demo: admin / admin123' };
      }

      if (loginType === 'college') {
        // Default demo account or any active user in collegeUsers
        var matchedUser = (data.collegeUsers || []).find(function (u) {
          return u.username === uname && u.password === pwd;
        });

        if (!matchedUser && uname === 'college' && pwd === 'college123') {
          matchedUser = {
            id: 'USR-101',
            institutionId: 'INST-001',
            username: 'college',
            fullName: 'Dr. Margaret Bennett',
            email: 'm.bennett@abcbusiness.edu',
            role: 'Institution Administrator',
            departmentAccess: ['All Departments'],
            permissions: ['Dashboard', 'Profile', 'Users', 'Application', 'Framework', 'Documentation', 'Self-Assessment', 'Payments', 'Inspection', 'Results'],
            status: 'Active'
          };
        }

        if (!matchedUser) {
          return { ok: false, error: 'Invalid Institution credentials. Demo: college / college123' };
        }

        if (matchedUser.status !== 'Active') {
          return { ok: false, error: 'This institution user account is currently deactivated. Contact your Institution Administrator.' };
        }

        var inst = (data.institutions || []).find(function (i) { return i.id === matchedUser.institutionId; });
        if (inst && inst.status !== 'Active') {
          return { ok: false, error: 'Institution account is deactivated by Super Admin.' };
        }

        var collegeSession = {
          loginType: 'college',
          userId: matchedUser.id,
          username: matchedUser.username,
          fullName: matchedUser.fullName,
          role: matchedUser.role,
          email: matchedUser.email,
          institutionId: matchedUser.institutionId,
          departmentAccess: matchedUser.departmentAccess || ['All Departments'],
          permissions: matchedUser.permissions || ['Dashboard', 'Profile', 'Application', 'Framework', 'Documentation', 'Self-Assessment', 'Payments', 'Inspection', 'Results'],
          rememberMe: !!rememberMe,
          loggedInAt: new Date().toISOString()
        };

        this.saveSession(collegeSession, rememberMe);
        global.AccredPortal.Storage.logAudit(matchedUser.fullName + ' (' + matchedUser.username + ')', 'Authentication', 'Signed in to Institution Portal (' + (inst ? inst.name : matchedUser.institutionId) + ')');
        return { ok: true, session: collegeSession, redirect: 'college/dashboard.html' };
      }

      return { ok: false, error: 'Please select a valid login type.' };
    },

    switchSimulatedCollegeRole: function (userId) {
      var session = this.getSession();
      if (!session || session.loginType !== 'college') return false;
      var data = global.AccredPortal.Storage.getData();
      var user = data.collegeUsers.find(function (u) { return u.id === userId; });
      if (!user) return false;
      session.userId = user.id;
      session.username = user.username;
      session.fullName = user.fullName;
      session.role = user.role;
      session.email = user.email;
      session.departmentAccess = user.departmentAccess;
      session.permissions = user.permissions;
      this.saveSession(session, session.rememberMe);
      global.AccredPortal.Storage.logAudit(user.fullName, 'Role Simulation', 'Switched active simulated role to ' + user.role);
      return true;
    },

    getAdminSimulatedRoles: function () {
      return [
        { role: 'Super Admin', label: 'Super Admin (Full Access)', modules: ['*'] },
        { role: 'Panel Member', label: 'Panel Member (Assigned Inspections)', modules: ['virtual-inspection'] },
        { role: 'Finance Administrator', label: 'Finance Administrator (Finance & Subscriptions)', modules: ['dashboard', 'payments', 'subscriptions', 'finance', 'reports'] },
        { role: 'Communication Administrator', label: 'Communication Administrator (Broadcasts)', modules: ['dashboard', 'national-dashboard', 'communication', 'reports'] },
        { role: 'Social Media Administrator', label: 'Social Media Administrator (Publicity)', modules: ['dashboard', 'national-dashboard', 'social-media', 'reports'] }
      ];
    },

    switchSimulatedAdminRole: function (roleName, reviewerId) {
      var session = this.getSession();
      if (!session || session.loginType !== 'admin') return false;
      var def = this.getAdminSimulatedRoles().find(function (r) { return r.role === roleName; }) || this.getAdminSimulatedRoles()[0];
      session.role = def.role;
      session.adminModules = def.modules;
      session.assignedReviewerId = def.role === 'Panel Member' ? (reviewerId || 'REV-001') : null;
      this.saveSession(session, session.rememberMe);
      global.AccredPortal.Storage.logAudit(session.fullName + ' (' + def.role + ')', 'Role Simulation', 'Switched simulated admin role to ' + def.role);
      return true;
    },

    hasPermission: function (moduleName) {
      var session = this.getSession();
      if (!session) return false;
      if (session.loginType === 'admin') {
        if (!session.role || session.role === 'Super Admin') return true;
        var mods = session.adminModules || (this.getAdminSimulatedRoles().find(function (r) { return r.role === session.role; }) || { modules: ['*'] }).modules;
        if (mods.indexOf('*') !== -1) return true;
        return mods.indexOf(moduleName) !== -1;
      }
      if (session.role === 'Institution Administrator') return true;
      return Array.isArray(session.permissions) && session.permissions.indexOf(moduleName) !== -1;
    },

    isReadOnly: function () {
      var session = this.getSession();
      return !!(session && session.role === 'Read-Only User');
    },

    logout: function (redirectToRoot) {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
      global.location.href = redirectToRoot ? 'login.html' : '../login.html';
    },

    requireAuth: function (expectedType) {
      var session = this.getSession();
      if (!session) {
        global.location.href = '../login.html';
        return null;
      }
      if (expectedType && session.loginType !== expectedType) {
        global.location.href = session.loginType === 'admin' ? '../admin/dashboard.html' : '../college/dashboard.html';
        return null;
      }
      return session;
    }
  };

  global.AccredPortal = global.AccredPortal || {};
  global.AccredPortal.Auth = Auth;
})(window);
