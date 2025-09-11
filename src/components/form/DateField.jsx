import React, { useMemo } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import '../../styles/datepicker.css';

// Controlled date field that works with YYYY-MM-DD strings
export default function DateField({
  label,
  value,
  onChange,
  required = false,
  minDate,
  maxDate,
  placeholder,
  disabled = false,
  helpText,
}) {
  const selectedDate = useMemo(() => (value ? new Date(value) : null), [value]);

  const handleChange = (date) => {
    if (!date) {
      onChange('');
      return;
    }
    // Format to YYYY-MM-DD
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    onChange(`${yyyy}-${mm}-${dd}`);
  };

  return (
    <div className="flex flex-col gap-1">
      {label ? (
        <label className="text-sm font-medium text-primary-700 dark:text-primary-300 text-left">
          {label}
          {required ? <span className="text-red-500 ml-0.5">*</span> : null}
        </label>
      ) : null}
      <DatePicker
        selected={selectedDate}
        onChange={handleChange}
        className="form-input rddp-input-icon rounded-md bg-white dark:bg-neutral-800/60 border border-primary-300 dark:border-primary-700 pl-9 pr-10 py-2 text-sm text-neutral-800 dark:text-neutral-100 placeholder-neutral-400 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 w-full"
        calendarClassName="rddp-calendar"
        popperClassName="rddp-popper"
        placeholderText={placeholder || 'YYYY-MM-DD'}
        required={required}
        minDate={minDate ? new Date(minDate) : undefined}
        maxDate={maxDate ? new Date(maxDate) : undefined}
        disabled={disabled}
        dateFormat="yyyy-MM-dd"
        showMonthDropdown
        showYearDropdown
        dropdownMode="select"
        isClearable
        shouldCloseOnSelect
        showPopperArrow
        peekNextMonth
        todayButton="Today"
      />
      {/* Input adornment: calendar icon via background CSS (added in styles). */}
      {helpText ? (
        <p className="text-xs text-neutral-500 dark:text-neutral-400">{helpText}</p>
      ) : null}
    </div>
  );
}
