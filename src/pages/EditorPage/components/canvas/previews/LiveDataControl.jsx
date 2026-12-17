import EmptyPreview from "./EmptyPreview.jsx";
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

const LiveDataControl = ({item, rows, value, onChange, height, t, theme}) => {
    const field = item.bindings?.field;
    const appearance = getAppearanceDefaults('data_control', item.config);
    if (!field) return <EmptyPreview height={height} theme={theme}>{t('editor.filterNeedField')}</EmptyPreview>;
    const type = item.config?.controlType || 'range';
    const label = item.config?.title;
    const horizontalAlign = HORIZONTAL_ALIGN_MAP[appearance.contentAlignment] || 'flex-start';
    const verticalAlign = VERTICAL_ALIGN_MAP[appearance.verticalAlignment] || 'center';
    const customTextColor = item.config?.elementTextColor && item.config.elementTextColor !== '#d4d4d8'
        ? item.config.elementTextColor
        : null;
    const typographyStyle = {
        color: customTextColor || theme.foreground,
        fontSize: item.config?.elementFontSize && item.config.elementFontSize !== 'auto'
            ? `${item.config.elementFontSize}px`
            : undefined,
        fontWeight: item.config?.elementFontWeight || 'normal',
        fontStyle: item.config?.elementFontStyle || 'normal',
    };
    const containerAlignStyle = {
        height,
        justifyContent: verticalAlign,
        alignItems: horizontalAlign,
        textAlign: appearance.contentAlignment || 'left',
        ...typographyStyle,
    };
    const inputStyle = {
        backgroundColor: theme.background,
        borderColor: theme.border,
        color: customTextColor || theme.foreground,
    };

    if (type === 'toggle') {
        return (
            <div
                className="flex w-full"
                style={{
                    height,
                    alignItems: verticalAlign,
                    justifyContent: horizontalAlign,
                    ...typographyStyle,
                }}
            >
                <label className="inline-flex items-center gap-2">
                    <input type="checkbox"
                           checked={Boolean(value)}
                           onChange={(event) => onChange(event.target.checked)}/>{label}
                </label>
            </div>
        );
    }

    if (type === 'date') {
        const dates = rows.map((row) => new Date(row[field])).filter((date) => !Number.isNaN(date.getTime())).sort((a, b) => a - b);
        const range = Array.isArray(value) ? value : [dates[0]?.toISOString().slice(0, 10), dates.at(-1)?.toISOString().slice(0, 10)];

        return (
            <div className="flex w-full flex-col gap-1" style={containerAlignStyle}>{label &&
                <span className="w-full text-xs">{label}</span>}
                <div className="flex w-full gap-2">
                    <input type="date" value={range[0] || ''}
                           onChange={(event) => onChange([event.target.value, range[1]])}
                           className="live-preview-select min-w-0 flex-1 rounded-lg border px-2 py-2"
                           style={inputStyle}/>
                    <input type="date" value={range[1] || ''}
                           onChange={(event) => onChange([range[0], event.target.value])}
                           className="live-preview-select min-w-0 flex-1 rounded-lg border px-2 py-2"
                           style={inputStyle}/>
                </div>
            </div>
        );
    }

    const values = rows.map((row) => Number(String(row[field] ?? '').replace(/\s/g, '').replace(',', '.'))).filter(Number.isFinite);
    const minimum = values.length ? Math.min(...values) : 0;
    const maximum = values.length ? Math.max(...values) : 100;
    const range = Array.isArray(value) ? value : [minimum, maximum];
    return (
        <div className="flex w-full flex-col gap-1" style={containerAlignStyle}>
            {label && <span className="w-full text-xs">{label}</span>}
            <div className="flex w-full gap-2">
                <input type="number" value={range[0]} min={minimum} max={range[1]}
                       onChange={(event) => onChange([Number(event.target.value), range[1]])}
                       className="live-preview-select min-w-0 flex-1 rounded-lg border px-2 py-2"
                       style={inputStyle}/>
                <input type="number" value={range[1]} min={range[0]} max={maximum}
                       onChange={(event) => onChange([range[0], Number(event.target.value)])}
                       className="live-preview-select min-w-0 flex-1 rounded-lg border px-2 py-2"
                       style={inputStyle}/>
            </div>
        </div>
    );
};

export default LiveDataControl;