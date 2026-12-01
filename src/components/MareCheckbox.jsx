export default function MareCheckbox({ className, ...props }) {
  return <input {...props} type="checkbox" className={className ? `mare-checkbox ${className}` : 'mare-checkbox'} />;
}
