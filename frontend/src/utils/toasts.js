import toast from 'react-hot-toast';

const saved = (entity, isEdit, name) => toast.success(name ? `${entity} "${name}" ${isEdit ? 'updated' : 'created'}.` : `${entity} ${isEdit ? 'updated' : 'created'}.`);
const updated = (entity, name) => toast.success(name ? `${entity} "${name}" updated.` : `${entity} updated.`);
const deleted = (entity, name) => toast.success(name ? `${entity} "${name}" deleted.` : `${entity} deleted.`);
const error = (msg) => toast.error(msg || 'Something went wrong. Please try again.');

export { toast };

export const toasts = {
  success: (msg) => toast.success(msg),
  error: (msg) => toast.error(msg || 'Something went wrong. Please try again.'),
  announcement: {
    saved: (isEdit, name) => saved('Announcement', isEdit, name),
    deleted: (name) => deleted('Announcement', name),
    error: (msg) => toast.error(msg || 'Something went wrong. Please try again.'),
  },
  email: { saved: (e) => saved('Template', e), deleted: () => deleted('Template'), error },
  photographer: { saved: (e) => saved('Photographer', e), deleted: () => deleted('Photographer'), error },
  package: { saved: (e) => saved('Package', e), deleted: () => deleted('Package'), error },
  agent: { saved: (e) => saved('Agent', e), deleted: () => deleted('Agent'), error },
  talent: { saved: (e, name) => saved('Talent', e, name), deleted: (name) => deleted('Talent', name), error },
  workflow: { saved: (e) => saved('Workflow', e), deleted: () => deleted('Workflow'), error },
  phase: { saved: (e) => saved('Phase', e), deleted: () => deleted('Phase'), error },
  stage: { saved: (e) => saved('Stage', e), deleted: () => deleted('Stage'), error },
  option: { saved: (e) => saved('Option', e), deleted: () => deleted('Option'), error },
  group: { saved: (e) => saved('Group', e), deleted: () => deleted('Group'), error },
  step: { saved: (e) => saved('Step', e), deleted: () => deleted('Step'), error },
  rule: { saved: (e) => saved('Rule', e), deleted: () => deleted('Rule'), error },
  gallery: {
    uploaded: () => toast.success('Images uploaded.'),
    replaced: () => toast.success('Image replaced.'),
    deleted: () => deleted('Image'),
    error: (msg) => toast.error(msg || 'Something went wrong. Please try again.')
  },
  document: {
    uploaded: () => toast.success('File uploaded.'),
    folderCreated: () => toast.success('Folder created.'),
    renamed: () => toast.success('Renamed.'),
    deleted: () => deleted('Item'),
    statusChecked: (status) => toast.success(`Status checked: ${status}`),
    error: (msg) => toast.error(msg || 'Something went wrong. Please try again.')
  },
  settings: {
    saved: () => toast.success('Settings saved successfully.'),
    updated: () => toast.success('Settings updated successfully.'),
    division: { saved: (e) => saved('Division', e), updated: () => updated('Division'), deleted: () => deleted('Division') },
    duty: { saved: (e) => saved('Duty', e), updated: () => updated('Duty'), deleted: () => deleted('Duty') },
    style: { saved: (e) => saved('Photographer style', e), updated: () => updated('Photographer style'), deleted: () => deleted('Photographer style') },
    deleted: (entity) => deleted(entity || 'Setting'),
    error: (msg) => toast.error(msg || 'Something went wrong. Please try again.')
  },
};
