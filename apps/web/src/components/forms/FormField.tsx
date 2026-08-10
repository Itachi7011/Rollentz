interface FormFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export function FormField({ label, error, id, ...inputProps }: FormFieldProps) {
  return (
    <div className="rollentz-form-field flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-text">
        {label}
      </label>
      <input
        id={id}
        {...inputProps}
        className={`rounded-[8px] border bg-bg px-3 py-2.5 text-sm text-text outline-none transition-colors placeholder:text-text-muted focus:border-primary ${
          error ? "border-danger" : "border-border"
        }`}
      />
      {error && <span className="text-xs text-danger">{error}</span>}
    </div>
  );
}
