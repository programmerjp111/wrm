const { Op } = require('sequelize');
const sequelize = require('../config/database');
const Device = require('../models/Device');
const Talent = require('../models/Talent');
const TalentLogin = require('../models/TalentLogin');
const TalentRecord = require('../models/TalentRecord');
const Step = require('../models/Step');
const Stage = require('../models/Stage');
const Message = require('../models/Message');
const User = require('../models/User');
const Workflow = require('../models/Workflow');
const Phase = require('../models/Phase');
const {
  stepRequiresApproval,
  checkStepUnlockedInGroup,
  activateSiblingAgentApproval,
  createAuditEntry,
  checkAndAdvanceJourneyStage,
  summarizeTalentRecords,
  buildDerivedJourney,
  spawnStageWorkflowActions,
} = require('../utils/talentRecordService');
const { buildWorkflowListTree } = require('../utils/workflowTree');
const { isRecordWaitingForAdmin } = require('../utils/adminTaskService');
const { verifyAccessToken, signAccessToken } = require('../utils/jwt');
const { resolveTalentId, encodeTalentRef } = require('../utils/idCrypto');
const { getAccessibleTalentAccounts } = require('../utils/talentLoginService');
const { broadcastAdminWorkflowEvent } = require('./adminSocket');
const { broadcastMessage } = require('../routes/messages');
const {
  createTalentEmbeddedSignUrl,
  downloadSignedPdfToTalentRecord,
} = require('../utils/dropboxSignService');

function getBaseUrlFromSocket(socket) {
  const host = socket.handshake?.headers?.host;
  if (!host) return '';
  const proto = socket.handshake?.headers?.['x-forwarded-proto'] || (socket.handshake?.secure ? 'https' : 'http');
  return `${proto}://${host}`;
}

function extractToken(socket) {
  const { auth, headers, query } = socket.handshake || {};
  if (auth?.token) return String(auth.token).trim();
  if (auth?.access_token) return String(auth.access_token).trim();
  if (headers?.authorization) {
    return String(headers.authorization).replace(/^Bearer\s+/i, '').trim();
  }
  if (query?.token) return String(query.token).trim();
  return null;
}

/**
 * Emit a workflow event to the talent's room on /talent.
 */
function broadcastWorkflowEvent(ioOrNs, { talentId = null, event, payload }) {
  if (!ioOrNs || !event || !talentId) return;
  const ns = typeof ioOrNs.of === 'function' ? ioOrNs.of('/talent') : ioOrNs;
  ns.to(`talent:${talentId}`).emit(event, payload);
}

function registerTalentSocket(io) {
  const talentIo = io.of('/talent');

  // Authenticate talent using access_token from tbl_devices
  talentIo.use(async (socket, next) => {
    try {
      const token = extractToken(socket);
      if (!token) {
        return next(new Error('Unauthorized: access_token is required.'));
      }

      let decoded = null;
      if (token.split('.').length === 3) {
        decoded = verifyAccessToken(token);
      }

      const device = await Device.findOne({
        where: { access_token: token, user_type: 'talent', is_active: true },
      });
      if (!device) {
        return next(new Error('Unauthorized: Invalid or expired access token.'));
      }

      const talent = await Talent.findByPk(device.user_id);
      if (!talent) {
        return next(new Error('Unauthorized: Talent not found.'));
      }

      socket.talent = {
        id: talent.id,
        name: [talent.first_name, talent.last_name].filter(Boolean).join(' ').trim(),
        agent_id: talent.agent_id || null,
        workflow_id: talent.workflow_id || null,
        device_id: device.device_id || null,
        device_row_id: device.id,
        login_id: decoded?.login_id ? Number(decoded.login_id) : (talent.login_id ? Number(talent.login_id) : null),
      };
      return next();
    } catch (err) {
      return next(new Error(`Unauthorized: ${err.message}`));
    }
  });

  talentIo.on('connection', (socket) => {
    const talent = socket.talent;
    socket.join(`talent:${talent.id}`);

    socket.emit('session:connected', {
      socket_id: socket.id,
      talent_id: talent.id,
      talent_name: talent.name,
      device_id: talent.device_id,
    });

    // Switch the connected talent session to another accessible profile
    async function handleAccountSwitch(params = {}, ack) {
      const cb = typeof params === 'function' ? params : ack;
      const body = typeof params === 'object' && params !== null ? params : {};
      const respond = (payload) => {
        if (typeof cb === 'function') cb(payload);
        else socket.emit('account:switched', payload);
      };

      try {
        const targetRaw = body.talent_id
          ?? body.account_id
          ?? body.profile_id
          ?? body.talent_ref
          ?? body.ref_id
          ?? body.id;
        if (targetRaw === undefined || targetRaw === null || String(targetRaw).trim() === '') {
          respond({ success: false, message: 'talent_id or talent_ref is required.' });
          return;
        }

        const targetStr = String(targetRaw).trim();
        const targetTalentId = /^\d+$/.test(targetStr)
          ? Number(targetStr)
          : resolveTalentId(targetStr);
        if (!targetTalentId) {
          respond({ success: false, message: 'Invalid talent reference.' });
          return;
        }

        const currentTalentId = Number(talent.id);
        let loginId = talent.login_id ? Number(talent.login_id) : null;
        if (!loginId) {
          const currentRow = await Talent.findByPk(currentTalentId, {
            attributes: ['id', 'login_id'],
          });
          loginId = currentRow?.login_id ? Number(currentRow.login_id) : null;
        }
        if (!loginId) {
          respond({ success: false, message: 'Unable to resolve account session.' });
          return;
        }

        const login = await TalentLogin.findByPk(loginId);
        if (!login || !login.is_active) {
          respond({ success: false, message: 'Account is inactive.' });
          return;
        }

        const accessible = await getAccessibleTalentAccounts(login.id, currentTalentId);
        const target = accessible.all.find((row) => Number(row.id) === Number(targetTalentId));
        if (!target) {
          respond({ success: false, message: 'This profile is not linked to your account.' });
          return;
        }
        if (Number(target.id) === currentTalentId) {
          respond({ success: false, message: 'You are already using this profile.' });
          return;
        }

        const primaryTalentId = accessible.primary
          ? Number(accessible.primary.id)
          : Number(target.id);
        const accessToken = signAccessToken({
          userId: target.id,
          userType: 'talent',
          claims: {
            email: target.email,
            login_id: login.id,
            primary_talent_id: primaryTalentId,
            switched_from_talent_id: currentTalentId,
          },
        });

        const device = talent.device_row_id ? await Device.findByPk(talent.device_row_id) : null;
        if (!device || !device.is_active) {
          respond({ success: false, message: 'Active device session not found.' });
          return;
        }

        await device.update({
          user_id: target.id,
          access_token: accessToken,
          is_active: true,
          last_login_at: new Date(),
        });
        await login.update({ token: accessToken });

        const oldRoom = `talent:${currentTalentId}`;
        socket.leave(oldRoom);

        // Mutate the shared object so every existing socket handler uses the switched profile.
        talent.id = target.id;
        talent.name = [target.first_name, target.last_name].filter(Boolean).join(' ').trim();
        talent.agent_id = target.agent_id || null;
        talent.workflow_id = target.workflow_id || null;
        talent.login_id = login.id;

        const newRoom = `talent:${talent.id}`;
        socket.join(newRoom);

        const after = await getAccessibleTalentAccounts(login.id, target.id);
        const payload = {
          success: true,
          switched: true,
          talent: target.toJSON(),
          accounts: after.accounts.map((row) => row.toJSON()),
          access_token: accessToken,
          device: device.toJSON(),
          room: newRoom,
          previous_talent_id: currentTalentId,
        };
        respond(payload);
      } catch (err) {
        console.error('[talentSocket] account:switch error:', err?.message || err);
        respond({ success: false, message: err?.message || 'Failed to switch profile.' });
      }
    }

    socket.on('account:switch', handleAccountSwitch);
    socket.on('profile:switch', handleAccountSwitch);

    // Fetch full profile of the currently connected talent plus linked accounts.
    async function handleProfileGet(params = {}, ack) {
      const cb = typeof params === 'function' ? params : ack;
      try {
        const fullTalent = await Talent.findByPk(talent.id, {
          include: [
            { model: User, as: 'agent', attributes: ['id', 'first_name', 'last_name', 'email', 'type', 'profile_photo'] },
            { model: Workflow, as: 'workflow', attributes: ['id', 'name', 'status'] },
            { model: Phase, as: 'current_phase', attributes: ['id', 'name', 'sort_order'] },
            { model: Stage, as: 'current_stage', attributes: ['id', 'name', 'sort_order', 'agent_id'] },
          ],
        });
        if (!fullTalent) {
          if (typeof cb === 'function') cb({ success: false, message: 'Talent not found.' });
          return;
        }

        let loginId = talent.login_id ? Number(talent.login_id) : null;
        if (!loginId && fullTalent.login_id) {
          loginId = Number(fullTalent.login_id);
        }

        let accounts = [];
        if (loginId) {
          const accessible = await getAccessibleTalentAccounts(loginId, fullTalent.id);
          accounts = accessible.accounts.map((row) => row.toJSON());
        }

        const baseUrl = getBaseUrlFromSocket(socket);
        const talentJson = fullTalent.toJSON();
        talentJson.ref_id = encodeTalentRef(fullTalent.id);
        talentJson.workflow_ref = talentJson.ref_id;
        talentJson.profile_photo_url = talentJson.profile_photo
          ? (/^https?:\/\//i.test(talentJson.profile_photo)
            ? talentJson.profile_photo
            : `${baseUrl}/storage/${talentJson.profile_photo}`)
          : null;
        if (talentJson.agent?.profile_photo) {
          talentJson.agent.profile_photo_url = /^https?:\/\//i.test(talentJson.agent.profile_photo)
            ? talentJson.agent.profile_photo
            : `${baseUrl}/storage/${talentJson.agent.profile_photo}`;
        }

        if (typeof cb === 'function') {
          cb({ success: true, talent: talentJson, accounts });
        } else {
          socket.emit('profile:get:response', { success: true, talent: talentJson, accounts });
        }
      } catch (err) {
        console.error('[talentSocket] profile:get error:', err?.message || err);
        const errRes = { success: false, message: err?.message || 'Failed to load profile.' };
        if (typeof cb === 'function') cb(errRes);
        else socket.emit('profile:get:response', errRes);
      }
    }

    socket.on('profile:get', handleProfileGet);
    socket.on('talent:profile:get', handleProfileGet);

    socket.on('ping', (ack) => {
      const payload = { ok: true, timestamp: Date.now(), talent_id: talent.id };
      if (typeof ack === 'function') ack(payload);
      else socket.emit('pong', payload);
    });

    // Private workflow:list (authenticated via talent access_token)
    socket.on('workflow:list', async (params = {}, ack) => {
      const cb = typeof params === 'function' ? params : ack;
      const filters = typeof params === 'object' && params !== null ? params : {};
      try {
        const talentRow = await Talent.findByPk(talent.id);
        const [data, summary] = await Promise.all([
          buildWorkflowListTree({
            workflow_id: filters.workflow_id ?? talentRow?.workflow_id ?? talent.workflow_id ?? undefined,
            status: filters.status || 'published',
            baseUrl: getBaseUrlFromSocket(socket),
            talent_id: talent.id,
            talent_name: talent.name,
            syncTasks: false,
          }),
          talentRow ? summarizeTalentRecords(talentRow) : Promise.resolve(null),
        ]);
        const response = {
          success: true,
          count: data.length,
          data,
          progress: summary?.progress || null,
        };
        if (typeof cb === 'function') cb(response);
        else socket.emit('workflow:list:response', response);
      } catch (err) {
        const errRes = { success: false, message: err.message || 'Failed to load workflows' };
        if (typeof cb === 'function') cb(errRes);
        else socket.emit('workflow:error', errRes);
      }
    });

    // Private workflow:detail (authenticated via talent access_token)
    socket.on('workflow:detail', async (params = {}, ack) => {
      const cb = typeof params === 'function' ? params : ack;
      const filters = typeof params === 'object' && params !== null ? params : {};
      const wfId = filters.workflow_id ?? talent.workflow_id;
      if (!wfId) {
        const errRes = { success: false, message: 'workflow_id is required' };
        if (typeof cb === 'function') cb(errRes);
        else socket.emit('workflow:error', errRes);
        return;
      }
      try {
        const data = await buildWorkflowListTree({
          workflow_id: wfId,
          status: 'published',
          baseUrl: getBaseUrlFromSocket(socket),
          talent_id: talent.id,
          talent_name: talent.name,
          syncTasks: false,
        });
        if (data.length === 0) {
          const notFound = { success: false, message: 'Workflow not found' };
          if (typeof cb === 'function') cb(notFound);
          else socket.emit('workflow:error', notFound);
          return;
        }
        const response = { success: true, data: data[0] };
        if (typeof cb === 'function') cb(response);
        else socket.emit('workflow:detail:response', response);
      } catch (err) {
        const errRes = { success: false, message: err.message || 'Failed to load workflow' };
        if (typeof cb === 'function') cb(errRes);
        else socket.emit('workflow:error', errRes);
      }
    });

    // Update FCM token for the connected device
    socket.on('device:update-fcm', async (params = {}, ack) => {
      const cb = typeof params === 'function' ? params : ack;
      try {
        if (!talent.device_row_id || !params?.fcm_token) {
          if (typeof cb === 'function') cb({ success: false, message: 'fcm_token is required.' });
          return;
        }
        await Device.update(
          { fcm_token: String(params.fcm_token).trim() },
          { where: { id: talent.device_row_id } }
        );
        if (typeof cb === 'function') cb({ success: true });
      } catch (err) {
        if (typeof cb === 'function') cb({ success: false, message: err.message });
      }
    });

    // Fetch talent's journey stages & live progress
    socket.on('talent:journey:get', async (params = {}, ack) => {
      const cb = typeof params === 'function' ? params : ack;
      try {
        const talentRow = await Talent.findByPk(talent.id);
        if (!talentRow) {
          if (typeof cb === 'function') cb({ success: false, message: 'Talent not found.' });
          return;
        }

        const [journey, summary] = await Promise.all([
          buildDerivedJourney(talentRow),
          summarizeTalentRecords(talentRow),
        ]);

        if (typeof cb === 'function') cb({ success: true, journey, progress: summary.progress });
      } catch (err) {
        if (typeof cb === 'function') cb({ success: false, message: err.message });
      }
    });

    // List workflow actions & tasks for the logged-in talent
    socket.on('talent:actions:list', async (params = {}, ack) => {
      const cb = typeof params === 'function' ? params : ack;
      try {
        const where = {
          talent_id: talent.id,
          record_type: { [Op.in]: ['workflow_action', 'task'] },
        };
        if (params?.submission_status) where.submission_status = params.submission_status;

        const actions = await TalentRecord.findAll({
          where,
          order: [['sort_order', 'ASC'], ['id', 'ASC']],
        });
        if (typeof cb === 'function') cb({ success: true, actions });
      } catch (err) {
        if (typeof cb === 'function') cb({ success: false, message: err.message });
      }
    });

    // Talent opens/starts an assigned workflow action
    socket.on('talent:action:start', async (params = {}, ack) => {
      const cb = typeof params === 'function' ? params : ack;
      try {
        const recordId = params?.record_id ? Number(params.record_id) : null;
        const stepId = params?.step_id ? Number(params.step_id) : null;
        if (!recordId && !stepId) {
          if (typeof cb === 'function') cb({ success: false, message: 'record_id or step_id is required.' });
          return;
        }

        let record = await TalentRecord.findOne({
          where: recordId
            ? { id: recordId, talent_id: talent.id }
            : { step_id: stepId, talent_id: talent.id },
        });
        if (!record && stepId) {
          const stepRow = await Step.findByPk(stepId);
          if (stepRow) {
            const stageRow = stepRow.option_id
              ? await Stage.findByPk(stepRow.option_id, { attributes: ['id', 'parent_id'] })
              : null;
            const parentStageId = stageRow?.parent_id || stepRow.stage_id;
            const talentRow = await Talent.findByPk(talent.id);
            if (talentRow && parentStageId) {
              await spawnStageWorkflowActions(talentRow, parentStageId);
              record = await TalentRecord.findOne({
                where: { step_id: stepId, talent_id: talent.id },
              });
            }
          }
        }
        if (!record) {
          if (typeof cb === 'function') cb({ success: false, message: 'Record not found.' });
          return;
        }

        if (record.submission_status === 'assigned') {
          await record.update({ status: 'in_progress', submission_status: 'in_progress' });
        }

        talentIo.to(`talent:${talent.id}`).emit('talent:action:updated', { record });
        broadcastAdminWorkflowEvent(io, {
          agentId: talent.agent_id,
          event: 'talent:action:updated',
          payload: { talent_id: talent.id, record },
        });
        if (typeof cb === 'function') cb({ success: true, record });
      } catch (err) {
        if (typeof cb === 'function') cb({ success: false, message: err.message });
      }
    });

    // Talent submits, resubmits, or clicks Next on a step (e.g. view_content) via socket
    async function handleTalentActionSubmit(params = {}, ack) {
      const cb = typeof params === 'function' ? params : ack;
      const t = await sequelize.transaction();
      try {
        const recordId = params?.record_id ? Number(params.record_id) : null;
        const stepId = params?.step_id ? Number(params.step_id) : null;
        if (!recordId && !stepId) {
          await t.rollback();
          if (typeof cb === 'function') cb({ success: false, message: 'record_id or step_id is required.' });
          return;
        }

        const whereClause = recordId
          ? { id: recordId, talent_id: talent.id }
          : { step_id: stepId, talent_id: talent.id };

        let record = await TalentRecord.findOne({
          where: whereClause,
          transaction: t,
        });
        if (!record && stepId) {
          const stepRow = await Step.findByPk(stepId, { transaction: t });
          if (stepRow) {
            const stageRow = stepRow.option_id
              ? await Stage.findByPk(stepRow.option_id, { attributes: ['id', 'parent_id'], transaction: t })
              : null;
            const parentStageId = stageRow?.parent_id || stepRow.stage_id;
            const talentRow = await Talent.findByPk(talent.id, { transaction: t });
            if (talentRow && parentStageId) {
              await spawnStageWorkflowActions(talentRow, parentStageId, { transaction: t });
              record = await TalentRecord.findOne({
                where: { step_id: stepId, talent_id: talent.id },
                transaction: t,
              });
            }
          }
        }
        if (!record) {
          await t.rollback();
          if (typeof cb === 'function') cb({ success: false, message: 'Record not found.' });
          return;
        }

        if (record.approval_status === 'approved' && !record.metadata?.allow_edit_after_approval) {
          await t.rollback();
          if (typeof cb === 'function') cb({ success: false, message: 'Approved submissions cannot be edited.' });
          return;
        }

        const { unlocked, blockingStep } = await checkStepUnlockedInGroup(record, { transaction: t });
        if (!unlocked) {
          await t.rollback();
          if (typeof cb === 'function') {
            cb({
              success: false,
              message: `Please complete "${blockingStep?.title || 'the previous step'}" first.`,
            });
          }
          return;
        }

        if (isRecordWaitingForAdmin(record)) {
          await t.rollback();
          if (typeof cb === 'function') {
            cb({
              success: false,
              message: 'Your agency has not provided the required information/documents for this step yet.',
            });
          }
          return;
        }

        const prevSub = record.submission_status;
        const prevAppr = record.approval_status;
        const stepType = record.metadata?.step_type || null;
        const isViewContent = stepType === 'view_content';
        const requiresApproval = isViewContent ? false : await stepRequiresApproval(record);
        const isResub = ['rejected', 'changes_requested'].includes(prevSub) || ['rejected', 'changes_requested'].includes(prevAppr);
        const nextSub = isViewContent
          ? 'approved'
          : requiresApproval
            ? (isResub ? 'resubmitted' : 'pending_approval')
            : 'submitted';
        const nextAppr = isViewContent ? 'approved' : (requiresApproval ? 'pending' : 'not_required');
        const nextStatus = isViewContent ? 'approved' : (requiresApproval ? 'in_progress' : 'completed');
        const incomingSubData = params?.submission_data && typeof params.submission_data === 'object'
          ? params.submission_data
          : {};
        const baseSubData = isResub
          ? {}
          : (record.submission_data && typeof record.submission_data === 'object' ? record.submission_data : {});
        const submissionData = {
          ...baseSubData,
          ...incomingSubData,
        };
        const now = new Date();

        let signedFileFields = isResub ? { file_path: null, file_name: null, file_type: null } : {};
        let nextMetadata = record.metadata || {};
        if (stepType === 'sign_document') {
          const sigReqId =
            submissionData.signature_request_id ||
            nextMetadata.signature_request_id ||
            null;
          if (sigReqId) {
            submissionData.signature_request_id = sigReqId;
            if (!submissionData.signed) submissionData.signed = true;
            const downloaded = await downloadSignedPdfToTalentRecord({
              talentId: talent.id,
              record,
              signatureRequestId: sigReqId,
            });
            if (downloaded) {
              signedFileFields = {
                file_path: downloaded.file_path,
                file_name: downloaded.file_name,
                file_type: downloaded.file_type,
              };
              nextMetadata = {
                ...nextMetadata,
                signature_request_id: sigReqId,
                signed_pdf_size: downloaded.file_size,
                signed_pdf_synced_at: now.toISOString(),
              };
            }
          }
        }

        await record.update(
          {
            status: nextStatus,
            submission_status: nextSub,
            approval_status: nextAppr,
            submission_data: submissionData,
            metadata: nextMetadata,
            ...signedFileFields,
            rejection_reason: null,
            reviewer_notes: null,
            reviewed_by: null,
            reviewed_at: null,
            submitted_at: now,
            submitted_by: talent.id,
            completed_at: requiresApproval ? null : now,
          },
          { transaction: t }
        );

        await createAuditEntry({
          recordId: record.id,
          talentId: talent.id,
          action: requiresApproval ? (isResub ? 'resubmitted' : 'submitted') : 'approved',
          actorType: 'talent',
          actorId: talent.id,
          actorName: talent.name,
          previousSubmissionStatus: prevSub,
          newSubmissionStatus: nextSub,
          previousApprovalStatus: prevAppr,
          newApprovalStatus: nextAppr,
          comment: submissionData?.notes || (requiresApproval ? (isResub ? 'Resubmitted via app' : 'Submitted via app') : (isViewContent ? 'Viewed and approved via Next' : 'Completed (no approval required)')),
          submissionSnapshot: { submission_data: submissionData },
          transaction: t,
        });

        let journeyAdvance = null;
        if (requiresApproval) {
          await activateSiblingAgentApproval(record, {
            isResubmission: isResub,
            actorId: talent.id,
            submissionData,
            now,
            transaction: t,
          });
        } else if (record.stage_id || record.journey_record_id) {
          await activateSiblingAgentApproval(record, {
            isResubmission: isResub,
            actorId: talent.id,
            submissionData,
            now,
            transaction: t,
            targetTypes: ['mark_attendance'],
          });
          const talentRow = await Talent.findByPk(talent.id, { transaction: t });
          if (talentRow) {
            journeyAdvance = await checkAndAdvanceJourneyStage(talentRow, record.stage_id || record.journey_record_id, {
              actorId: null,
              actorName: 'System',
              transaction: t,
            });
          }
        }

        await t.commit();

        const submitMessage = isViewContent
          ? 'Content viewed and approved.'
          : requiresApproval
            ? 'Document submitted for agent approval.'
            : 'Document signed and submitted. No agent approval required.';

        const eventName = requiresApproval
          ? (isResub ? 'submission:resubmitted' : 'submission:created')
          : 'talent:action:updated';
        const eventPayload = {
          talent_id: talent.id,
          record,
          journeyAdvance,
          requires_approval: requiresApproval,
          message: submitMessage,
        };
        talentIo.to(`talent:${talent.id}`).emit(eventName, eventPayload);
        broadcastAdminWorkflowEvent(io, {
          agentId: talent.agent_id,
          event: eventName,
          payload: eventPayload,
        });
        if (journeyAdvance?.advanced) {
          talentIo.to(`talent:${talent.id}`).emit('talent:journey:updated', journeyAdvance);
          broadcastAdminWorkflowEvent(io, {
            agentId: talent.agent_id,
            event: 'talent:journey:updated',
            payload: { talent_id: talent.id, ...journeyAdvance },
          });
        }

        if (typeof cb === 'function') {
          cb({
            success: true,
            record,
            journeyAdvance,
            requires_approval: requiresApproval,
            message: submitMessage,
          });
        }
      } catch (err) {
        await t.rollback();
        if (typeof cb === 'function') cb({ success: false, message: err.message });
      }
    }

    socket.on('talent:action:submit', handleTalentActionSubmit);
    socket.on('talent:action:next', handleTalentActionSubmit);

    // Generate an embedded Dropbox Sign signing URL for a talent's sign_document step
    socket.on('dropbox:sign-url', async (params = {}, ack) => {
      const cb = typeof params === 'function' ? params : ack;
      try {
        const recordId = params?.record_id ? Number(params.record_id) : null;
        const stepId = params?.step_id ? Number(params.step_id) : null;
        console.log('[talentSocket] dropbox:sign-url', { talentId: talent.id, recordId, stepId });
        if (!recordId && !stepId) {
          if (typeof cb === 'function') cb({ success: false, message: 'record_id or step_id is required.' });
          return;
        }
        const result = await createTalentEmbeddedSignUrl({
          talentId: talent.id,
          recordId,
          stepId,
        });
        if (typeof cb === 'function') cb(result);
        else socket.emit('dropbox:sign-url:response', result);
      } catch (err) {
        console.error('[talentSocket] dropbox:sign-url error:', err?.message || err);
        const errRes = { success: false, message: err?.message || 'Failed to generate Dropbox Sign URL.' };
        if (typeof cb === 'function') cb(errRes);
        else socket.emit('dropbox:sign-url:response', errRes);
      }
    });

    // Talent sends 1-on-1 message to their assigned agent
    socket.on('message:send', async (params = {}, ack) => {
      const cb = typeof params === 'function' ? params : ack;
      try {
        const receiverId = Number(params?.receiver_id || talent.agent_id);
        const receiverType = params?.receiver_type || 'agent';
        if (!receiverId || !String(params?.text || '').trim()) {
          if (typeof cb === 'function') cb({ success: false, message: 'receiver_id and text are required.' });
          return;
        }
        const msg = await Message.create({
          sender_id: talent.id,
          sender_type: 'talent',
          receiver_id: receiverId,
          receiver_type: receiverType,
          text: String(params.text).trim(),
        });

        socket.emit('message:new', msg);
        if (typeof broadcastMessage === 'function') broadcastMessage(msg);
        if (typeof cb === 'function') cb({ success: true, message: msg });
      } catch (err) {
        if (typeof cb === 'function') cb({ success: false, message: err.message });
      }
    });

    socket.on('message:mark-read', async (params = {}, ack) => {
      const cb = typeof params === 'function' ? params : ack;
      try {
        const senderId = Number(params?.sender_id || talent.agent_id);
        const senderType = params?.sender_type || 'agent';
        if (!senderId) {
          if (typeof cb === 'function') cb({ success: false, message: 'sender_id is required.' });
          return;
        }
        await Message.update(
          { is_read: 1 },
          {
            where: {
              sender_id: senderId,
              sender_type: senderType,
              receiver_id: talent.id,
              receiver_type: 'talent',
              is_read: 0,
            },
          }
        );
        if (typeof cb === 'function') cb({ success: true });
      } catch (err) {
        if (typeof cb === 'function') cb({ success: false, message: err.message });
      }
    });
  });

  return talentIo;
}

module.exports = {
  registerTalentSocket,
  broadcastWorkflowEvent,
};
