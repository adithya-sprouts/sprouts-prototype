/* Task records belong to the workspace and refer to stable campaign and step IDs. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SproutsCampaignTasks = api;
})(globalThis, function () {
  'use strict';

  function collect(database, campaign, contacts, {firstStep, preview} = {}) {
    if (!preview && campaign.status !== 'Running') return [];
    const steps = new Map(campaign.steps.filter(step => step.channel === 'Task').map(step => [step.id, step]));
    if (!steps.size) return [];
    const known = new Set((database.tasks || []).map(task => task.id));
    const records = [];
    for (const person of contacts) {
      const step = preview || steps.get(campaign.contactPositions?.[person.id] || firstStep);
      if (step?.channel !== 'Task' || !steps.has(step.id)) continue;
      const id = [campaign.id, step.id, person.id, preview ? 'sample' : 'task'].join(':');
      if (known.has(id)) continue;
      const days = Number(step.options?.due);
      const offset = Number.isInteger(days) && days >= 0 && days <= 90 ? days : 0;
      const due = new Date();
      due.setDate(due.getDate() + offset);
      records.push({
        id, campaignId:campaign.id, campaignName:campaign.name, stepId:step.id, name:step.name,
        contactId:person.id, contactName:person.name,
        type:step.options?.taskType === 'Meeting' ? 'Meeting' : 'To-do',
        assignee:step.options?.assignee || step.assignee || campaign.owner || 'You',
        instructions:step.body || '', due:due.toISOString(), sample:!!preview, createdAt:new Date().toISOString()
      });
      known.add(id);
    }
    return records;
  }

  return {collect};
});
