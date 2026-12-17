import { Info } from 'lucide-react';
import useTranslation from '../../../../shared/translation/useTranslation.js';

const inputClassName =
    'w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-zinc-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20';

const selectClassName =
    'w-full appearance-none rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20';

const panelSectionClassName = 'rounded-xl border border-zinc-800 bg-zinc-950/50 p-3';

const LabelWithTooltip = ({ label, helperText }) => {
    const { t } = useTranslation();

    return (
    <div className="mb-1.5 flex items-center justify-between gap-2">
        <label className="block text-sm font-medium text-zinc-200">
            {label}
        </label>

        {helperText && (
            <div className="group relative flex items-center">
                <button
                    type="button"
                    aria-label={t('editor.tooltip')}
                    className="editor-helper-trigger rounded-md p-0.5 text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-200 focus:bg-zinc-800 focus:text-blue-400 focus:outline-none"
                >
                    <Info className="h-3.5 w-3.5" />
                </button>

                <div
                    role="tooltip"
                    className="editor-helper-tooltip pointer-events-none invisible absolute right-full top-1/2 z-30 mr-1.5 w-max max-w-[200px] -translate-y-1/2 rounded-lg border border-zinc-700 bg-zinc-900/95 px-2 py-1 text-[10px] leading-tight text-zinc-300 opacity-0 shadow-lg shadow-black/60 backdrop-blur-md transition-all duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100"
                >
                    {helperText}
                </div>
            </div>
        )}
    </div>
    );
};

export const FieldSelect = ({
    label,
    value,
    onChange,
    options = [],
    placeholder,
    helperText,
}) => {
    const { t } = useTranslation();
    const isDisabled = !options.length;
    return (
        <div className={panelSectionClassName}>
            <LabelWithTooltip  label={label} helperText={helperText} />
            <div className="relative">
                <select
                    value={value || ''}
                    onChange={(e) => onChange(e.target.value)}
                    className={`${selectClassName} ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                    disabled={isDisabled}
                >
                    <option value="" disabled className="text-zinc-500">
                        {isDisabled ? t('editor.noAvailableFields') : placeholder || t('editor.chooseValue')}
                    </option>
                    {options.map((field) => {
                        const option = typeof field === 'string'
                            ? { value: field, label: field }
                            : field;
                        return (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        );
                    })}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-zinc-500">
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-4 w-4"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                    >
                        <path
                            fillRule="evenodd"
                            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.51a.75.75 0 01-1.08 0l-4.25-4.51a.75.75 0 01.02-1.06z"
                            clipRule="evenodd"
                        />
                    </svg>
                </div>
            </div>
        </div>
    );
};

export const TextField = ({
    label,
    value,
    onChange,
    placeholder,
    helperText,
}) => {
    return (
        <div className={panelSectionClassName}>
            <LabelWithTooltip  label={label} helperText={helperText} />
            <input
                type="text"
                value={value || ''}
                onChange={(e) => onChange(e.target.value)}
                className={inputClassName}
                placeholder={placeholder}
            />
        </div>
    );
};

export const TextAreaField = ({
    label,
    value,
    onChange,
    placeholder,
    helperText,
    rows = 5,
}) => {
    return (
        <div className={panelSectionClassName}>
            <LabelWithTooltip label={label} helperText={helperText} />
            <textarea
                value={value || ''}
                onChange={(event) => onChange(event.target.value)}
                className={`${inputClassName} resize-y`}
                placeholder={placeholder}
                rows={rows}
            />
        </div>
    );
};

const basicColorPresets = [
    '#3478c8',
    '#64748b',
    '#c94f8a',
    '#d65f59',
    '#d99a2b',
    '#398b67',
    '#766d66',
    '#ffffff',
    '#18181b'
];

export const ColorField = ({
                               label,
                               value,
                               onChange,
                               helperText,
                               presets = basicColorPresets,
                               resetValue,
                           }) => (
    <div className={panelSectionClassName}>
        <LabelWithTooltip label={label} helperText={helperText} />
        <div className="flex items-center gap-3">
            <input
                type="color"
                value={value || '#d4d4d8'}
                onChange={(event) => onChange(event.target.value)}
                className="h-9 w-11 cursor-pointer rounded-lg border border-zinc-700 bg-zinc-950 p-0.5"
            />
            <span className="font-mono text-xs uppercase text-zinc-400">
                {value || '#d4d4d8'}
            </span>
        </div>
        {presets && presets.length > 0 && (
            <div className="mt-2.5 flex items-center gap-1.5">
                {presets.map((preset) => {
                    const isSelected = (value || '').toLowerCase() === preset.toLowerCase();
                    return (
                        <button
                            key={preset}
                            type="button"
                            onClick={() => onChange(
                                isSelected && resetValue !== undefined ? resetValue : preset
                            )}
                            className={`aspect-square flex-1 min-w-0 rounded-md border-2 transition-transform hover:scale-110 ${
                                isSelected
                                    ? 'border-[#f47721]'
                                    : preset === '#ffffff'
                                        ? 'border-zinc-400'
                                        : 'border-transparent'
                            }`}
                            style={{ backgroundColor: preset }}
                            title={preset}
                        />
                    );
                })}
            </div>
        )}
    </div>
);


export const OptionSelect = ({
                                 label,
                                 value,
                                 onChange,
                                 options,
                                 helperText,
                                 disabled,
                                 placeholder,
                             }) => (
    <div className={panelSectionClassName}>
        <LabelWithTooltip  label={label} helperText={helperText} />
        <select
            value={value || ''}
            onChange={(event) => onChange(event.target.value)}
            className={`${selectClassName} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
            disabled={disabled}
        >
            {placeholder && (
                <option value="" disabled className="text-zinc-500">
                    {placeholder}
                </option>
            )}
            {options.map((option) => (
                <option key={option.value} value={option.value}>
                    {option.label}
                </option>
            ))}
        </select>
    </div>
);

export const MultiFieldSelect = ({
    label,
    value = [],
    onChange,
    options = [],
    helperText,
}) => (
    <div className={panelSectionClassName}>
        <LabelWithTooltip label={label} helperText={helperText} />
        <div className="max-h-44 space-y-1 overflow-y-auto rounded-xl border border-zinc-800 bg-zinc-950 p-2">
            {options.length === 0 ? (
                <p className="px-1 py-2 text-xs text-zinc-500">Нет доступных полей</p>
            ) : options.map((entry) => {
                const option = typeof entry === 'string'
                    ? { value: entry, label: entry }
                    : entry;
                const checked = value.includes(option.value);
                return (
                    <label
                        key={option.value}
                        className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-zinc-300 hover:bg-zinc-900"
                    >
                        <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => onChange(
                                checked
                                    ? value.filter((item) => item !== option.value)
                                    : [...value, option.value]
                            )}
                        />
                        <span className="truncate">{option.label}</span>
                    </label>
                );
            })}
        </div>
    </div>
);
