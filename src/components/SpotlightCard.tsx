import React, { useEffect, useRef, useState } from 'react';

export type SpotlightVariant = 'default' | 'value' | 'trap';

type BaseSpotlightProps = {
  variant?: SpotlightVariant;
  className?: string;
  children: React.ReactNode;
};

type DivSpotlightProps = BaseSpotlightProps &
  Omit<React.HTMLAttributes<HTMLDivElement>, 'className' | 'children'> & {
    as?: 'div';
  };

type SectionSpotlightProps = BaseSpotlightProps &
  Omit<React.HTMLAttributes<HTMLElement>, 'className' | 'children'> & {
    as: 'section' | 'article';
  };

type ButtonSpotlightProps = BaseSpotlightProps &
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'> & {
    as: 'button';
  };

export type SpotlightCardProps = DivSpotlightProps | SectionSpotlightProps | ButtonSpotlightProps;

let cachedCanHoverFine: boolean | null = null;

function detectFinePointerHover(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  if (cachedCanHoverFine === null) {
    cachedCanHoverFine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  }
  return cachedCanHoverFine;
}

/**
 * Global Neon Grid + Interactive Spotlight Glass Card.
 * - On desktop (@media (hover: hover) and (pointer: fine)): tracks cursor via CSS variables
 *   (--mouse-x / --mouse-y) with zero React re-renders to illuminate glass surface & 1px border.
 * - On touch / mobile (pointer: coarse): disables mousemove listeners completely and renders a
 *   lightweight glass surface with a crisp top hairline accent for 0 GPU/battery overhead.
 */
export function SpotlightCard(props: SpotlightCardProps) {
  const { variant = 'default', className = '', children, as = 'div', ...rest } = props;
  const elRef = useRef<HTMLElement | null>(null);
  const [enablePointerTracking, setEnablePointerTracking] = useState<boolean>(false);

  useEffect(() => {
    setEnablePointerTracking(detectFinePointerHover());
  }, []);

  const handleMouseMove = enablePointerTracking
    ? (e: React.MouseEvent<HTMLElement>) => {
        const el = elRef.current;
        if (el) {
          const rect = el.getBoundingClientRect();
          el.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
          el.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
        }
        const userHandler = (rest as React.HTMLAttributes<HTMLElement>).onMouseMove;
        if (typeof userHandler === 'function') {
          userHandler(e);
        }
      }
    : (rest as React.HTMLAttributes<HTMLElement>).onMouseMove;

  const variantClass =
    variant === 'trap'
      ? 'oddspira-spotlight-trap'
      : variant === 'value'
      ? 'oddspira-spotlight-value'
      : 'oddspira-spotlight-default';

  const combinedClassName = `oddspira-spotlight-card ${variantClass} relative overflow-hidden ${className}`;

  const overlayLayers = (
    <>
      <span className="oddspira-spotlight-bg pointer-events-none" aria-hidden="true" />
      <span className="oddspira-spotlight-border pointer-events-none" aria-hidden="true" />
      <span className="oddspira-touch-accent pointer-events-none" aria-hidden="true" />
    </>
  );

  if (as === 'button') {
    const buttonRest = rest as Omit<
      React.ButtonHTMLAttributes<HTMLButtonElement>,
      'className' | 'children'
    >;
    return (
      <button
        ref={(node) => {
          elRef.current = node;
        }}
        type={buttonRest.type || 'button'}
        {...buttonRest}
        onMouseMove={handleMouseMove as React.MouseEventHandler<HTMLButtonElement> | undefined}
        className={combinedClassName}
      >
        {overlayLayers}
        {children}
      </button>
    );
  }

  if (as === 'section') {
    const secRest = rest as Omit<React.HTMLAttributes<HTMLElement>, 'className' | 'children'>;
    return (
      <section
        ref={(node) => {
          elRef.current = node;
        }}
        {...secRest}
        onMouseMove={handleMouseMove}
        className={combinedClassName}
      >
        {overlayLayers}
        {children}
      </section>
    );
  }

  if (as === 'article') {
    const artRest = rest as Omit<React.HTMLAttributes<HTMLElement>, 'className' | 'children'>;
    return (
      <article
        ref={(node) => {
          elRef.current = node;
        }}
        {...artRest}
        onMouseMove={handleMouseMove}
        className={combinedClassName}
      >
        {overlayLayers}
        {children}
      </article>
    );
  }

  const divRest = rest as Omit<React.HTMLAttributes<HTMLDivElement>, 'className' | 'children'>;
  return (
    <div
      ref={(node) => {
        elRef.current = node;
      }}
      {...divRest}
      onMouseMove={handleMouseMove as React.MouseEventHandler<HTMLDivElement> | undefined}
      className={combinedClassName}
    >
      {overlayLayers}
      {children}
    </div>
  );
}
