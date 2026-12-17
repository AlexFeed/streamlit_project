import EmptyPreview from "./EmptyPreview.jsx";
import {useMemo} from "react";
import {getAppearanceDefaults} from "../../../services/componentAppearance.js";

const VERTICAL_ALIGN_MAP = {
    top: 'flex-start',
    center: 'center',
    bottom: 'flex-end',
};

const HORIZONTAL_ALIGN_MAP = {
    left: 'flex-start',
    center: 'center',
    right: 'flex-end',
};

const LiveFilter = ({
                        item,
                        rows,
                        value,
                        onChange,
                        height,
                        t,
                        language,
                        theme,
                    }) => {
    const field = item.bindings?.field;
    const options = useMemo(() => {
        if (!field) return [];

        return Array.from(new Set(
            rows
                .map((row) => row[field])
                .filter((option) => option != null)
                .map(String)
        )).sort((left, right) => left.localeCompare(right, language, {numeric: true}));
    }, [field, rows, language]);

    if (!field) {
        return (
            <EmptyPreview height={height} theme={theme}>
                {t('editor.filterNeedField')}
            </EmptyPreview>
        );
    }

    const widget = item.config?.widget || 'selectbox';
    const appearance = getAppearanceDefaults('selectbox', item.config);
    const horizontalAlign = HORIZONTAL_ALIGN_MAP[appearance.contentAlignment] || 'flex-start';
    const verticalAlign = VERTICAL_ALIGN_MAP[appearance.verticalAlignment] || 'center';
    const customTextColor = item.config?.elementTextColor && item.config.elementTextColor !== '#d4d4d8'
        ? item.config.elementTextColor
        : null;
    const singleValue = Array.isArray(value) ? '' : (value || '');
    const allOptions = [{label: t('editor.allValues'), value: ''}, ...options.map((option) => ({
        label: option,
        value: option
    }))];

    const control = widget === 'radio' ? (
        <div className="live-preview-options" style={{ justifyContent: horizontalAlign }}>
            {allOptions.map((option) => (
                <label key={option.value || 'all'} className="live-preview-radio">
                    <input type="radio" checked={singleValue === option.value} onChange={() => onChange(option.value)}
                           onClick={(event) => event.stopPropagation()}/>
                    <span>{option.label}</span>
                </label>
            ))}
        </div>
    ) : ['segmented', 'pills'].includes(widget) ? (
        <div className="live-preview-options" style={{ justifyContent: horizontalAlign }}>
            {allOptions.map((option) => {
                const isActive = singleValue === option.value;
                return (
                    <button
                        key={option.value || 'all'}
                        type="button"
                        onClick={(event) => {
                            event.stopPropagation();
                            onChange(option.value);
                        }}
                        className={`live-preview-option ${widget === 'pills' ? 'is-pill' : ''} ${isActive ? 'is-active' : ''}`}
                        style={isActive ? {
                            backgroundColor: '#f47721',
                            borderColor: '#f47721',
                            color: '#ffffff',
                        } : customTextColor ? {
                            color: customTextColor,
                        } : undefined}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    ) : widget === 'multiselect' ? (
        <select
            multiple
            value={Array.isArray(value) ? value : []}
            onChange={(event) => onChange(Array.from(event.target.selectedOptions, (option) => option.value))}
            onClick={(event) => event.stopPropagation()}
            className="live-preview-select min-h-16 w-full rounded-lg border px-3 py-2 text-sm outline-none"
            style={{backgroundColor: theme.background, borderColor: theme.border, color: customTextColor || theme.foreground}}
        >
            {options.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
    ) : (
        <select
            value={singleValue}
            onChange={(event) => onChange(event.target.value)}
            onClick={(event) => event.stopPropagation()}
            className="live-preview-select w-full rounded-lg border px-3 py-2 text-sm outline-none transition focus:ring-2"
            style={{
                backgroundColor: theme.background,
                borderColor: theme.border,
                color: customTextColor || theme.foreground,
                textAlign: appearance.contentAlignment || 'left',
            }}
        >
            {allOptions.map((option) => <option key={option.value || 'all'}
                                                value={option.value}>{option.label}</option>)}
        </select>
    );

    return (
        <div
            className={`live-preview-filter flex w-full min-w-0 flex-col ${item.layout?.manualHeight ? 'is-manual-height' : ''}`.trim()}
            style={{
                height,
                justifyContent: verticalAlign,
                alignItems: horizontalAlign,
                textAlign: appearance.contentAlignment || 'left',
                color: customTextColor || theme.foreground,
                fontSize: item.config?.elementFontSize && item.config.elementFontSize !== 'auto'
                    ? `${item.config.elementFontSize}px`
                    : undefined,
                fontWeight: item.config?.elementFontWeight || 'normal',
                fontStyle: item.config?.elementFontStyle || 'normal',
            }}
        >
            {item.config?.title?.trim() && (
                <label className="mb-1.5 w-full text-xs font-medium" style={{color: customTextColor || theme.muted}}>
                    {item.config.title}
                </label>
            )}
            {control}
        </div>
    );
};

export default LiveFilter;