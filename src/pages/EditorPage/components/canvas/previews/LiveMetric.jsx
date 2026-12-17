import {useMemo} from "react";
import { HelpCircle } from "lucide-react";
import {calculateMetric, formatMetricValue} from "../../../services/chartData.js";
import {getAppearanceDefaults} from "../../../services/componentAppearance.js";
import EditorTooltip from "../../EditorTooltip.jsx";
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

const LiveMetric = ({ item, rows, height, t, theme }) => {
    const value = useMemo(
        () => calculateMetric(rows, item),
        [rows, item]
    );
    const appearance = getAppearanceDefaults('metric', item.config);

    if (!item.bindings?.valueField) {
        return (
            <EmptyPreview height={height} theme={theme}>
                {t('editor.metricNeedField')}
            </EmptyPreview>
        );
    }

    const formattedValue = formatMetricValue(value);
    const automaticFontSize = formattedValue.length <= 6
        ? 30
        : formattedValue.length <= 9
            ? 26
            : formattedValue.length <= 12
                ? 22
                : 18;
    const titleText = item.config?.title?.trim();
    const descriptionText = item.config?.description?.trim();
    const horizontalAlign = HORIZONTAL_ALIGN_MAP[appearance.contentAlignment] || 'center';

    return (
        <div
            className="live-preview-metric flex flex-col px-1"
            style={{
                height,
                justifyContent: VERTICAL_ALIGN_MAP[appearance.verticalAlignment] || 'center',
                alignItems: horizontalAlign,
                textAlign: appearance.contentAlignment || 'center',
                color: item.config?.elementTextColor && item.config.elementTextColor !== '#d4d4d8'
                    ? item.config.elementTextColor
                    : theme.foreground,
                fontStyle: item.config?.elementFontStyle || 'normal',
            }}
        >
            {(titleText || descriptionText) && (
                <div
                    className="mb-1 flex max-w-full items-center gap-1.5 text-xs font-medium"
                    style={{
                        color: theme.muted,
                        justifyContent: horizontalAlign,
                    }}
                >
                    {titleText && <span className="truncate">{titleText}</span>}
                    {descriptionText && (
                        <EditorTooltip content={descriptionText}>
                            <span
                                tabIndex={0}
                                role="img"
                                aria-label={descriptionText}
                                data-no-canvas-drag
                                className="inline-flex shrink-0 cursor-help items-center opacity-75 transition-opacity hover:opacity-100"
                            >
                                <HelpCircle className="h-3.5 w-3.5" />
                            </span>
                        </EditorTooltip>
                    )}
                </div>
            )}
            <p
                className="text-3xl tracking-tight"
                style={{
                    fontSize: item.config?.elementFontSize && item.config.elementFontSize !== 'auto'
                        ? `${item.config.elementFontSize}px`
                        : `${automaticFontSize}px`,
                    fontWeight: item.config?.elementFontWeight || 600,
                    maxWidth: '100%',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                }}
            >
                {formattedValue}
            </p>
        </div>
    );
};

export default LiveMetric;