import { renderEmailTemplate } from '../../utils/emailTemplateGenerator';

/**
 * Reusable Wilhelmina Email Preview Component.
 * Delegates 100% to renderEmailTemplate single source of truth.
 * Encapsulated in a centered frame matching Gmail message container proportions.
 */
export default function WilhelminaEmailWrapper({ content = '', ...options }) {
  const htmlContent = renderEmailTemplate(content, options);

  return (
    <div className="d-flex justify-content-center py-4">
      <div
        className="shadow-sm rounded-0 overflow-hidden"
        style={{ maxWidth: 600 }}
        dangerouslySetInnerHTML={{ __html: htmlContent }}
      />
    </div>
  );
}
