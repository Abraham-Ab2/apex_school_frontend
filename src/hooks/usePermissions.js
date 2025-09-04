// Shim file to ensure imports without extension work in build.
// Re-export everything from the actual implementation (JSX version).
export * from './usePermissions.jsx';
export { default } from './usePermissions.jsx';
