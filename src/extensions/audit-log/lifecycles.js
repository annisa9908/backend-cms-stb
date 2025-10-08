const uidAuditList = require('./uidAuditList');

const activeRequests = new Map();

module.exports = {
  async afterCreate(event) {
    await handleAudit(event, 'Created');
  },
  async afterUpdate(event) {
    await handleAudit(event, 'Updated');
  },
  async afterDelete(event) {
    await handleAudit(event, 'Deleted');
  },
};

async function handleAudit(event, action) {
  const { result, model } = event;
  const uid = model.uid;

  if (!uidAuditList.includes(uid)) return;

  // abaikan aktivitas upload file
  if (uid === 'plugin::upload.file') return;

  const now = Date.now();
  const requestWindow = Math.floor(now / 2000);
  
  const requestKey = `${uid}-${requestWindow}`;
  
  // Cek apakah request ini sudah diproses
  const existing = activeRequests.get(requestKey);
  
  if (existing) {
    const actionPriority = { 'Updated': 3, 'Created': 2, 'Deleted': 1 };
    
    // Update untuk priority lebih tinggi
    if (actionPriority[action] > actionPriority[existing.action]) {
      existing.action = action;
      existing.entityId = result?.id || result?.documentId || 'unknown';
      console.log(` Priority updated: ${action} for ${uid}`);
    } else {
      console.log(` Skipped: ${action} for ${uid} (lower priority)`);
    }
    return;
  }

  const entityId = result?.id || result?.documentId || 'unknown';
  activeRequests.set(requestKey, {
    action: action,
    entityId: entityId,
    timestamp: now
  });

  console.log(` New activity tracked: ${action} for ${uid}`);

  setTimeout(async () => {
    const activityData = activeRequests.get(requestKey);
    
    if (!activityData) return;
    
    const ctx = strapi.requestContext.get();
    const user = ctx?.state?.user;
    const userId = user?.id || null;
    const username = user?.username || 'Unknown';

    try {
    const modelName = uid.split('.').pop(); // Ambil bagian terakhir setelah titik

    await strapi.entityService.create('api::activity.activity', {
  data: {
    date: new Date(),
    activity: `${activityData.action} ${modelName}`,
    activity_status: 'Success',
    users_permissions_user: userId,
  },
});

      console.log(` Activity logged: ${activityData.action} in ${uid} by ${username}`);
    } catch (err) {
      console.error(` Failed to log ${activityData.action} for ${uid}:`, err);
    }
    
    activeRequests.delete(requestKey);
    
  }, 1000);

  // Cleanup old entries
  for (const [key, value] of activeRequests.entries()) {
    if (now - value.timestamp > 5000) {
      activeRequests.delete(key);
    }
  }
}