import { normalizeFaClass, iconMap } from './iconMappingUtils';

// Component to render React Icons based on FontAwesome class names
export const ReactIcon = ({ className = '', iconClassName, size = 16, ...props }) => {
  const trimmed = String(className).trim().replace(/\s+/g, ' ');
  const normalized = normalizeFaClass(trimmed);

  // Try mapped React icon first for known keys (original string or normalized)
  const IconComponent = iconMap[trimmed] || iconMap[normalized];

  if (IconComponent) {
    return (
      <IconComponent
        size={size}
        className={iconClassName || 'w-4 h-4'}
        {...props}
      />
    );
  }

  // Fallback: render a real Font Awesome <i> tag using the provided classes.
  // This ensures dynamic icons from the backend render even if not in iconMap.
  return (
    <i
      className={`${normalized} ${iconClassName || ''}`.trim()}
      aria-hidden="true"
      // Provide a font-size so it roughly matches the size prop (in px)
      style={{ fontSize: typeof size === 'number' ? `${size}px` : size, lineHeight: 1 }}
      {...props}
    />
  );
};
