import { useEffect, useRef } from 'react';

export default function CalendlyEmbed({
  url = 'https://calendly.com/YOURLINK',
  style = { minWidth: '320px', height: '580px' },
  prefill = {},
  utm = {},
  className = 'calendly-inline-widget',
}) {
  const containerRef = useRef(null);

  useEffect(() => {
    const head = document.querySelector('head');
    let script = document.querySelector(
      'script[src="https://assets.calendly.com/assets/external/widget.js"]'
    );

    const initWidget = () => {
      if (window.Calendly && containerRef.current) {
        containerRef.current.innerHTML = '';
        window.Calendly.initInlineWidget({
          url,
          parentElement: containerRef.current,
          prefill,
          utm,
        });
      }
    };

    if (!script) {
      script = document.createElement('script');
      script.setAttribute(
        'src',
        'https://assets.calendly.com/assets/external/widget.js'
      );
      script.setAttribute('type', 'text/javascript');
      script.async = true;
      script.onload = initWidget;
      head.appendChild(script);
    } else {
      if (window.Calendly) {
        initWidget();
      } else {
        script.addEventListener('load', initWidget);
      }
    }

    return () => {
      if (script) {
        script.removeEventListener('load', initWidget);
      }
    };
  }, [url, JSON.stringify(prefill), JSON.stringify(utm)]);

  return (
    <div
      ref={containerRef}
      className={className}
      style={style}
      data-auto-load="false"
    />
  );
}
