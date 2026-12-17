import {useMemo} from "react";
import {calculateMetric, formatMetricValue} from "../../../services/chartData.js";
import {getAppearanceDefaults} from "../../../services/componentAppearance.js";
import EmptyPreview from "./EmptyPreview.jsx";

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

const LiveProgress = ({ item, rows, height, t, theme }) => {
    const value = useMemo(() => calculateMetric(rows, item), [rows, item]);
    const appearance = getAppearanceDefaults('progress', item.config);
    if (!item.bindings?.valueField) return <EmptyPreview height={height} theme={theme}>{t('editor.metricNeedField')}</EmptyPreview>;
    const minimum = Number(item.config?.minimum ?? 0);
    const maximum = Number(item.config?.maximum ?? 100);
    const ratio = maximum > minimum && Number.isFinite(value)
        ? Math.max(0, Math.min(1, (value - minimum) / (maximum - minimum)))
        : 0;
    const horizontalAlign = HORIZONTAL_ALIGN_MAP[appearance.contentAlignment] || 'center';
    const hasCustomColor = Boolean(
        item.config?.elementTextColor && item.config.elementTextColor !== '#d4d4d8'
    );
    const textColor = hasCustomColor ? item.config.elementTextColor : theme.muted;
    const customFontSize = item.config?.elementFontSize && item.config.elementFontSize !== 'auto'
        ? `${item.config.elementFontSize}px`
        : undefined;
    const typographyStyle = {
        color: textColor,
        fontSize: customFontSize,
        fontWeight: item.config?.elementFontWeight || undefined,
        fontStyle: item.config?.elementFontStyle || 'normal',
    };

    return (
        <div
            className="flex w-full flex-col gap-2"
            style={{
                height,
                justifyContent: VERTICAL_ALIGN_MAP[appearance.verticalAlignment] || 'center',
                alignItems: horizontalAlign,
                textAlign: appearance.contentAlignment || 'center',
            }}
        >
            {item.config?.title && (
                <div
                    className={`w-full ${customFontSize ? '' : 'text-xs'} ${item.config?.elementFontWeight ? '' : 'font-semibold'}`.trim()}
                    style={typographyStyle}
                >
                    {item.config.title}
                </div>
            )}
            {item.config?.showValue !== false && (
                <div
                    className={`w-full ${customFontSize ? '' : 'text-xs'}`.trim()}
                    style={typographyStyle}
                >
                    {formatMetricValue(value)}
                </div>
            )}
            <div className="h-3 w-full overflow-hidden rounded-full" style={{ backgroundColor: theme.grid }}>
                <div className="h-full rounded-full" style={{ width: `${ratio * 100}%`, backgroundColor: '#f47721' }} />
            </div>
        </div>
    );
};

export default LiveProgress;