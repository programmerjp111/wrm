import toast from 'react-hot-toast';

const saved   = (entity, isEdit) => toast.success(`${entity} ${isEdit ? 'updated' : 'created'}.`);
const deleted = (entity)         => toast.success(`${entity} deleted.`);
const error   = ()               => toast.error('Something went wrong. Please try again.');

export const toasts = {
  email:        { saved: (e) => saved('Template', e),     deleted: () => deleted('Template'),     error },
  photographer: { saved: (e) => saved('Photographer', e), deleted: () => deleted('Photographer'), error },
  package:      { saved: (e) => saved('Package', e),      deleted: () => deleted('Package'),      error },
  agent:        { saved: (e) => saved('Agent', e),        deleted: () => deleted('Agent'),        error },
  workflow:     { saved: (e) => saved('Workflow', e),     deleted: () => deleted('Workflow'),     error },
  phase:        { saved: (e) => saved('Phase', e),        deleted: () => deleted('Phase'),        error },
  stage:        { saved: (e) => saved('Stage', e),        deleted: () => deleted('Stage'),        error },
  option:       { saved: (e) => saved('Option', e),       deleted: () => deleted('Option'),       error },
  group:        {                                          deleted: () => deleted('Group')               },
  step:         { saved: (e) => saved('Step', e),         deleted: () => deleted('Step'),         error },
  rule:         { saved: (e) => saved('Rule', e),         deleted: () => deleted('Rule'),         error },
  document:     { uploaded: ()         => toast.success('File uploaded.'),
                  folderCreated: ()    => toast.success('Folder created.'),
                  renamed: ()          => toast.success('Renamed.'),
                  deleted: ()          => deleted('Item'),
                  error: (msg)         => toast.error(msg || 'Something went wrong. Please try again.') },
};
