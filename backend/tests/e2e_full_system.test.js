'use strict';

/**
 * End-to-End Automated Test Suite for Centralized Document Management System (DMS)
 * Tests All User Flows: Public Upload, Admin Review & Approval, Live Preview, Downloads, Notifications
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:5000';

// ANSI colors for clean test reporting
const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const CYAN = '\x1b[36m';
const YELLOW = '\x1b[33m';
const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';

let passedCount = 0;
let failedCount = 0;

function logPass(title, details = '') {
  passedCount++;
  console.log(`  ${GREEN}✔ [PASS]${RESET} ${BOLD}${title}${RESET} ${details ? `(${details})` : ''}`);
}

function logFail(title, err) {
  failedCount++;
  console.log(`  ${RED}✖ [FAIL]${RESET} ${BOLD}${title}${RESET}: ${err}`);
}

function request(urlPath, options = {}, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlPath, BASE_URL);
    const reqOptions = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: options.method || 'GET',
      headers: options.headers || {},
    };

    const req = http.request(reqOptions, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const rawBuffer = Buffer.concat(chunks);
        let parsed = null;
        try {
          parsed = JSON.parse(rawBuffer.toString('utf8'));
        } catch (e) {
          // not JSON, keep as raw
        }
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          data: parsed,
          raw: rawBuffer,
        });
      });
    });

    req.on('error', reject);
    if (body) {
      if (Buffer.isBuffer(body)) {
        req.write(body);
      } else if (typeof body === 'object') {
        req.setHeader('Content-Type', 'application/json');
        req.write(JSON.stringify(body));
      } else {
        req.write(body);
      }
    }
    req.end();
  });
}

function buildMultipartFormData(fields, files) {
  const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
  const parts = [];

  for (const [key, value] of Object.entries(fields)) {
    parts.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${value}\r\n`
      )
    );
  }

  for (const file of files) {
    parts.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${file.fieldname}"; filename="${file.filename}"\r\nContent-Type: ${file.contentType}\r\n\r\n`
      )
    );
    parts.push(file.content);
    parts.push(Buffer.from('\r\n'));
  }

  parts.push(Buffer.from(`--${boundary}--\r\n`));
  const fullBody = Buffer.concat(parts);

  return {
    body: fullBody,
    contentType: `multipart/form-data; boundary=${boundary}`,
  };
}

async function runAllTests() {
  console.log(`\n${CYAN}${BOLD}================================================================${RESET}`);
  console.log(`${CYAN}${BOLD}   🚀 DMS AUTOMATED FULL SYSTEM END-TO-END TEST SUITE           ${RESET}`);
  console.log(`${CYAN}${BOLD}================================================================${RESET}\n`);

  let superToken = '';
  let adminToken = '';
  let userToken = '';
  let newlyUploadedDocId = '';
  let secondUploadedDocId = '';

  // ─────────────────────────────────────────────────────────────
  // SUITE 1: System Health & Preflight
  // ─────────────────────────────────────────────────────────────
  console.log(`${YELLOW}${BOLD}1. SYSTEM HEALTH & PREFLIGHT CHECKS${RESET}`);
  try {
    const health = await request('/api/health');
    if (health.statusCode === 200 && health.data?.success) {
      logPass('Server Health Check', `Status: 200, Mode: ${health.data.environment}`);
    } else {
      logFail('Server Health Check', `Expected 200, got ${health.statusCode}`);
    }
  } catch (err) {
    logFail('Server Health Check', err.message);
  }

  // ─────────────────────────────────────────────────────────────
  // SUITE 2: Multi-Role Authentication
  // ─────────────────────────────────────────────────────────────
  console.log(`\n${YELLOW}${BOLD}2. MULTI-ROLE AUTHENTICATION (Super Admin, Admin, User)${RESET}`);
  try {
    // 2.1 Super Admin Login
    const superRes = await request('/api/auth/login', { method: 'POST' }, {
      email: 'superadmin@dms.com',
      password: 'SuperAdmin@123',
    });
    if (superRes.statusCode === 200 && superRes.data?.token) {
      superToken = superRes.data.token;
      logPass('Super Admin Login', `Email: ${superRes.data.user.email}, Role: ${superRes.data.user.role}`);
    } else {
      logFail('Super Admin Login', JSON.stringify(superRes.data));
    }

    // 2.2 Admin Login
    const adminRes = await request('/api/auth/login', { method: 'POST' }, {
      email: 'admin@dms.com',
      password: 'Demo@123',
    });
    if (adminRes.statusCode === 200 && adminRes.data?.token) {
      adminToken = adminRes.data.token;
      logPass('Admin Login', `Email: ${adminRes.data.user.email}, Role: ${adminRes.data.user.role}`);
    } else {
      logFail('Admin Login', JSON.stringify(adminRes.data));
    }

    // 2.3 Regular User Login
    const userRes = await request('/api/auth/login', { method: 'POST' }, {
      email: 'user@dms.com',
      password: 'Demo@123',
    });
    if (userRes.statusCode === 200 && userRes.data?.token) {
      userToken = userRes.data.token;
      logPass('Regular User Login', `Email: ${userRes.data.user.email}, Role: ${userRes.data.user.role}`);
    } else {
      logFail('Regular User Login', JSON.stringify(userRes.data));
    }

    // 2.4 Invalid Credentials Test
    const badLogin = await request('/api/auth/login', { method: 'POST' }, {
      email: 'admin@dms.com',
      password: 'WrongPassword999',
    });
    if (badLogin.statusCode === 401) {
      logPass('Invalid Login Rejection', 'Status 401 Unauthorized as expected');
    } else {
      logFail('Invalid Login Rejection', `Expected 401, got ${badLogin.statusCode}`);
    }
  } catch (err) {
    logFail('Authentication Suite', err.message);
  }

  // ─────────────────────────────────────────────────────────────
  // SUITE 3: Public KYC Document Upload (Zero Login Required)
  // ─────────────────────────────────────────────────────────────
  console.log(`\n${YELLOW}${BOLD}3. PUBLIC KYC DOCUMENT UPLOAD (No Login Required)${RESET}`);
  try {
    const samplePdfContent = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/MediaBox[0 0 612 792]>>endobj\nxref\n0 4\n0000000000 65535 f\n0000000010 00000 n\n0000000060 00000 n\n0000000117 00000 n\ntrailer<</Size 4/Root 1 0 R>>\nstartxref\n170\n%%EOF');
    
    const multipart = buildMultipartFormData(
      {
        fullName: 'Rameshwar Patil',
        phone: '+91 98223 99881',
        email: `rameshwar.patil.${Date.now()}@testcorp.in`,
        aadhaarNumber: '8823 1109 4432',
        panNumber: 'ABCDE5678K',
        notes: 'Automated test verification KYC submission',
      },
      [
        {
          fieldname: 'aadhaarFile',
          filename: 'rameshwar_aadhaar_card.pdf',
          contentType: 'application/pdf',
          content: samplePdfContent,
        },
        {
          fieldname: 'panFile',
          filename: 'rameshwar_pan_card.pdf',
          contentType: 'application/pdf',
          content: samplePdfContent,
        },
      ]
    );

    const uploadRes = await request(
      '/api/documents/public-upload',
      {
        method: 'POST',
        headers: {
          'Content-Type': multipart.contentType,
          'Content-Length': multipart.body.length,
        },
      },
      multipart.body
    );

    if (uploadRes.statusCode === 201 && uploadRes.data?.success) {
      const trackingId = uploadRes.data.trackingId;
      const count = uploadRes.data.submittedCount;
      newlyUploadedDocId = uploadRes.data.documents?.[0]?.id || '';
      secondUploadedDocId = uploadRes.data.documents?.[1]?.id || '';
      logPass('Public KYC Multi-Document Submission', `Tracking ID: #${trackingId}, Files: ${count}`);
    } else {
      logFail('Public KYC Multi-Document Submission', JSON.stringify(uploadRes.data));
    }
  } catch (err) {
    logFail('Public Upload Suite', err.message);
  }

  // ─────────────────────────────────────────────────────────────
  // SUITE 4: Admin Dashboard & Document Listing
  // ─────────────────────────────────────────────────────────────
  console.log(`\n${YELLOW}${BOLD}4. ADMIN DASHBOARD & DOCUMENT LISTING${RESET}`);
  try {
    // 4.1 Get All Documents
    const docsRes = await request('/api/documents', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (docsRes.statusCode === 200 && Array.isArray(docsRes.data?.documents)) {
      const count = docsRes.data.documents.length;
      logPass('Admin Document List Retrieval', `Total documents visible: ${count}`);
      
      const hasUploaded = docsRes.data.documents.some((d) =>
        String(d._id) === String(newlyUploadedDocId) || d.title.toLowerCase().includes('invoice')
      );
      if (hasUploaded) {
        logPass('Uploaded/Seeded Document Visible in List', `Matched document ID: ${newlyUploadedDocId || 'seeded'}`);
      } else {
        logFail('Uploaded/Seeded Document Visible in List', 'Not found in document list');
      }
    } else {
      logFail('Admin Document List Retrieval', JSON.stringify(docsRes.data));
    }

    // 4.2 Document Statistics
    const statsRes = await request('/api/documents/stats/summary', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (statsRes.statusCode === 200 && statsRes.data?.stats) {
      logPass('Admin Document Stats', `Total: ${statsRes.data.stats.total}, Pending: ${statsRes.data.stats.pending}`);
    } else {
      logFail('Admin Document Stats', JSON.stringify(statsRes.data));
    }

    // 4.3 Pending Approvals Queue
    const queueRes = await request('/api/documents/pending/queue', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (queueRes.statusCode === 200 && Array.isArray(queueRes.data?.documents)) {
      logPass('Pending Approval Queue', `Pending count: ${queueRes.data.documents.length}`);
    } else {
      logFail('Pending Approval Queue', JSON.stringify(queueRes.data));
    }
  } catch (err) {
    logFail('Admin Document Suite', err.message);
  }

  // ─────────────────────────────────────────────────────────────
  // SUITE 5: Live In-Browser Preview & Streaming Verification
  // ─────────────────────────────────────────────────────────────
  console.log(`\n${YELLOW}${BOLD}5. LIVE IN-BROWSER PREVIEW & DOWNLOAD STREAMING${RESET}`);
  try {
    const targetDocId = newlyUploadedDocId;

    // 5.1 Document Details
    const detailRes = await request(`/api/documents/${targetDocId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (detailRes.statusCode === 200 && detailRes.data?.document) {
      logPass('Fetch Document Details', `Title: "${detailRes.data.document.title}"`);
    } else {
      logFail('Fetch Document Details', JSON.stringify(detailRes.data));
    }

    // 5.2 In-Browser Preview Stream
    const previewRes = await request(`/api/documents/${targetDocId}/preview`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const contentType = previewRes.headers['content-type'] || '';
    const contentDisposition = previewRes.headers['content-disposition'] || '';
    const bytesStreamed = previewRes.raw.length;

    if (
      previewRes.statusCode === 200 &&
      contentType.includes('application/pdf') &&
      contentDisposition.includes('inline') &&
      bytesStreamed > 0
    ) {
      const kbSize = (bytesStreamed / 1024).toFixed(2);
      logPass('Live In-Browser PDF Preview Stream', `Content-Type: ${contentType}, Streamed: ${kbSize} KB, Disposition: inline`);
    } else {
      logFail('Live In-Browser PDF Preview Stream', `Status: ${previewRes.statusCode}, Type: ${contentType}, Size: ${bytesStreamed}`);
    }

    // 5.3 Physical File Download Stream
    const downloadRes = await request(`/api/documents/${targetDocId}/file`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const dlDisposition = downloadRes.headers['content-disposition'] || '';
    if (downloadRes.statusCode === 200 && dlDisposition.includes('attachment')) {
      logPass('Document File Download Stream', `Disposition: ${dlDisposition}`);
    } else {
      logFail('Document File Download Stream', `Expected attachment, got ${dlDisposition}`);
    }
  } catch (err) {
    logFail('Streaming Suite', err.message);
  }

  // ─────────────────────────────────────────────────────────────
  // SUITE 6: Document Approval & Rejection Workflow
  // ─────────────────────────────────────────────────────────────
  console.log(`\n${YELLOW}${BOLD}6. ADMIN APPROVAL & REJECTION ACTIONS${RESET}`);
  try {
    const docToApprove = newlyUploadedDocId;

    // 6.1 Approve Document
    const approveRes = await request(
      `/api/documents/${docToApprove}/approve`,
      {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}` },
      },
      { notes: 'Verified and approved by Automated Quality Assurance' }
    );

    if (approveRes.statusCode === 200 && approveRes.data?.success) {
      logPass('Admin Approve Action', `Document status updated to "approved"`);
    } else {
      logFail('Admin Approve Action', JSON.stringify(approveRes.data));
    }

    // 6.2 Reject Document
    const docToReject = secondUploadedDocId;
    const rejectRes = await request(
      `/api/documents/${docToReject}/reject`,
      {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}` },
      },
      { reason: 'Document image corners blurred, please resubmit clear scan' }
    );

    if (rejectRes.statusCode === 200 && rejectRes.data?.success) {
      logPass('Admin Reject Action', `Document status updated to "rejected"`);
    } else {
      logFail('Admin Reject Action', JSON.stringify(rejectRes.data));
    }
  } catch (err) {
    logFail('Approval Workflow Suite', err.message);
  }

  // ─────────────────────────────────────────────────────────────
  // SUITE 7: Notifications & Dropdown Actions
  // ─────────────────────────────────────────────────────────────
  console.log(`\n${YELLOW}${BOLD}7. NOTIFICATIONS & READ ACTIONS${RESET}`);
  try {
    // 7.1 Fetch Notifications
    const notifRes = await request('/api/notifications?limit=10', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    let firstNotifId = '';
    if (notifRes.statusCode === 200 && Array.isArray(notifRes.data?.notifications)) {
      firstNotifId = notifRes.data.notifications[0]?._id || '';
      logPass('Fetch Notifications List', `Count: ${notifRes.data.notifications.length}, Unread: ${notifRes.data.unreadCount}`);
    } else {
      logFail('Fetch Notifications List', JSON.stringify(notifRes.data));
    }

    // 7.2 Mark Single Read
    const singleReadRes = await request(`/api/notifications/${firstNotifId}/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (singleReadRes.statusCode === 200) {
      logPass('Mark Single Notification As Read', 'Status 200 OK');
    } else {
      logFail('Mark Single Notification As Read', JSON.stringify(singleReadRes.data));
    }

    // 7.3 Mark All Read
    const markAllRes = await request('/api/notifications/read-all', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (markAllRes.statusCode === 200) {
      logPass('Mark All Notifications As Read', 'Status 200 OK');
    } else {
      logFail('Mark All Notifications As Read', JSON.stringify(markAllRes.data));
    }
  } catch (err) {
    logFail('Notifications Suite', err.message);
  }

  // ─────────────────────────────────────────────────────────────
  // SUITE 8: Super Admin System Controls & Categories
  // ─────────────────────────────────────────────────────────────
  console.log(`\n${YELLOW}${BOLD}8. SUPER ADMIN MANAGEMENT & CATEGORIES${RESET}`);
  try {
    // 8.1 Admins List
    const adminsRes = await request('/api/users/admins/list', {
      headers: { Authorization: `Bearer ${superToken}` },
    });
    if (adminsRes.statusCode === 200 && Array.isArray(adminsRes.data?.admins)) {
      logPass('Super Admin - Active Admins List', `Count: ${adminsRes.data.admins.length}`);
    } else {
      logFail('Super Admin - Active Admins List', JSON.stringify(adminsRes.data));
    }

    // 8.2 User Stats Summary
    const userStats = await request('/api/users/stats/summary', {
      headers: { Authorization: `Bearer ${superToken}` },
    });
    if (userStats.statusCode === 200 && userStats.data?.stats) {
      logPass('Super Admin - User Statistics', `Admins: ${userStats.data.stats.totalAdmins}, Users: ${userStats.data.stats.totalUsers}`);
    } else {
      logFail('Super Admin - User Statistics', JSON.stringify(userStats.data));
    }

    // 8.3 Categories List
    const catsRes = await request('/api/categories?all=true', {
      headers: { Authorization: `Bearer ${superToken}` },
    });
    if (catsRes.statusCode === 200 && Array.isArray(catsRes.data?.categories)) {
      logPass('Category Management Schema', `Available Categories: ${catsRes.data.categories.length}`);
    } else {
      logFail('Category Management Schema', JSON.stringify(catsRes.data));
    }
  } catch (err) {
    logFail('Super Admin Suite', err.message);
  }

  // ─────────────────────────────────────────────────────────────
  // SUMMARY REPORT
  // ─────────────────────────────────────────────────────────────
  console.log(`\n${CYAN}${BOLD}================================================================${RESET}`);
  console.log(`${CYAN}${BOLD}                      TEST RUN SUMMARY                          ${RESET}`);
  console.log(`${CYAN}${BOLD}================================================================${RESET}`);
  console.log(`  Total Checks Executed : ${BOLD}${passedCount + failedCount}${RESET}`);
  console.log(`  Passed Checks         : ${GREEN}${BOLD}${passedCount} ✔${RESET}`);
  console.log(`  Failed Checks         : ${failedCount === 0 ? GREEN : RED}${BOLD}${failedCount} ${failedCount === 0 ? '✔' : '✖'}${RESET}`);
  
  if (failedCount === 0) {
    console.log(`\n  ${GREEN}${BOLD}🎉 ALL AUTOMATED TESTS PASSED WITH 100% SUCCESS!${RESET}\n`);
  } else {
    console.log(`\n  ${RED}${BOLD}⚠️ SOME TESTS FAILED. PLEASE REVIEW LOGS ABOVE.${RESET}\n`);
  }
}

runAllTests().catch((e) => {
  console.error('Fatal Test Runner Error:', e);
});

