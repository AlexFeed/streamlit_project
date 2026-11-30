import { memo, useEffect, useRef, useState } from 'react';
import { Copy, GripVertical, MoveDiagonal2, Trash2, WalletCards } from 'lucide-react';
import { useDroppable } from '@dnd-kit/core';
import { paletteItems } from '../../data/paletteItems';
import { getAppearanceDefaults } from '../../services/componentAppearance.js';
import useTranslation from '../../../../shared/translation/useTranslation.js';
import useTheme from '../../../../shared/theme/useTheme.js';
import EditorTooltip from '../EditorTooltip.jsx';

import LiveComponentPreview from './LiveComponentPreview';

const ContainerChild = ({ child, parent, rows, value, onChange, onSelect, isSelected, pages, onMove, onReorder, onResize, onDuplicate, onDelete }) => {
    const nodeRef = useRef(null);
    const { t } = useTranslation();
    const meta = paletteItems[child.type];
    const appearance = getAppearanceDefaults(child.type, child.config);
    const isLarge = Boolean(meta?.isChart || child.type === 'table');
    const needsTrackWidth = ['data_control', 'progress'].includes(child.type);
    const previewHeight = child.layout?.manualHeight
        ? Math.max(60, Number(child.layout?.height || 60))
        : isLarge ? Math.max(180, Number(child.layout?.height || 200)) : 'auto';
    const minimumWidth = child.type === 'text' ? 96 : child.type === 'metric' ? 132 : child.type === 'page_link' ? 120 : 180;
    const isHorizontal = parent.config?.direction === 'horizontal';
    const shouldStretch = isLarge || needsTrackWidth || appearance.contentWidth === 'stretch';
    const isTabChild = parent.type === 'tab_group';
    const tabMinimumWidth = child.type === 'selectbox'
        ? 3
        : ['data_control', 'progress'].includes(child.type) ? 2
        : ['text', 'metric', 'page_link'].includes(child.type) ? 2 : (meta?.minWidth || 2);
    const tabChildWidth = Math.max(
        tabMinimumWidth,
        Math.min(12, Number(child.layout?.width || meta?.defaultWidth || 3))
    );

    const beginChildResize = (event) => {
        if (!isTabChild || event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        const node = nodeRef.current;
        const parentNode = node?.parentElement;
        if (!node || !parentNode) return;
        node.dataset.suppressSelect = 'true';
        const startRect = node.getBoundingClientRect();
        const parentRect = parentNode.getBoundingClientRect();
        const startX = event.clientX;
        const startY = event.clientY;
        let nextWidth = tabChildWidth;
        let nextHeight = Math.max(60, Math.round(startRect.height));
        const previousCursor = document.body.style.cursor;
        const previousUserSelect = document.body.style.userSelect;
        document.body.style.cursor = 'se-resize';
        document.body.style.userSelect = 'none';
        const move = (moveEvent) => {
            const width = Math.max(parentRect.width / 12, Math.min(parentRect.width, startRect.width + moveEvent.clientX - startX));
            const height = Math.max(60, Math.min(720, startRect.height + moveEvent.clientY - startY));
            nextWidth = Math.max(tabMinimumWidth, Math.min(12, Math.round(width / parentRect.width * 12)));
            nextHeight = Math.max(60, Math.round(height));
            node.style.gridColumn = `span ${nextWidth}`;
            node.style.height = `${nextHeight}px`;
        };
        const finish = () => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointercancel', finish);
            document.body.style.cursor = previousCursor;
            document.body.style.userSelect = previousUserSelect;
            onResize?.(child.id, {
                width: nextWidth,
                height: nextHeight,
            });
            window.setTimeout(() => {
                delete node.dataset.suppressSelect;
            }, 160);
        };
        window.addEventListener('pointermove', move, { passive: false });
        window.addEventListener('pointerup', finish, { once: true });
        window.addEventListener('pointercancel', finish, { once: true });
        event.currentTarget.setPointerCapture?.(event.pointerId);
    };

    const beginChildDrag = (event) => {
        if (event.button !== 0 || event.target.closest('button, input, select, textarea, a, [data-no-canvas-drag]')) return;
        const sourceNode = nodeRef.current;
        if (!sourceNode) return;
        event.preventDefault();
        event.stopPropagation();

        const sourceRect = sourceNode.getBoundingClientRect();
        const ghost = sourceNode.cloneNode(true);
        ghost.removeAttribute('data-container-child');
        ghost.setAttribute('aria-hidden', 'true');
        ghost.classList.add('dashboard-container-child-ghost');
        Object.assign(ghost.style, {
            position: 'fixed',
            left: `${sourceRect.left}px`,
            top: `${sourceRect.top}px`,
            width: `${sourceRect.width}px`,
            height: `${sourceRect.height}px`
        });
        document.body.appendChild(ghost);
        sourceNode.classList.add('dashboard-interaction-source');
        const previousUserSelect = document.body.style.userSelect;
        document.body.style.userSelect = 'none';
        const startX = event.clientX;
        const startY = event.clientY;
        let lastX = startX;
        let lastY = startY;
        let moved = false;
        let insertionTarget = null;

        const move = (moveEvent) => {
            if (moveEvent.pointerId !== event.pointerId) return;
            moveEvent.preventDefault();
            lastX = moveEvent.clientX;
            lastY = moveEvent.clientY;
            moved ||= Math.abs(lastX - startX) > 4 || Math.abs(lastY - startY) > 4;
            ghost.style.transform = `translate(${lastX - startX}px, ${lastY - startY}px)`;
            insertionTarget?.classList.remove('dashboard-container-insert-target');
            insertionTarget = document.elementsFromPoint(lastX, lastY)
                .map((node) => node.closest?.('[data-container-child-id]'))
                .find((node) => node?.dataset?.containerChildId !== child.id) || null;
            insertionTarget?.classList.add('dashboard-container-insert-target');
        };

        const finish = (finishEvent) => {
            if (finishEvent.pointerId !== event.pointerId) return;
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', finish);
            window.removeEventListener('pointercancel', finish);
            ghost.remove();
            sourceNode.classList.remove('dashboard-interaction-source');
            insertionTarget?.classList.remove('dashboard-container-insert-target');
            document.body.style.userSelect = previousUserSelect;
            window.getSelection()?.removeAllRanges();
            if (!moved) return;
            sourceNode.dataset.suppressSelect = 'true';
            window.setTimeout(() => {
                delete sourceNode.dataset.suppressSelect;
            }, 160);

            const elements = document.elementsFromPoint(lastX, lastY);
            const targetGroupNode = elements
                .map((node) => node.closest?.('[data-layout-group-id]'))
                .find((node) => node?.dataset?.layoutGroupId);
            const targetGroupId = targetGroupNode?.dataset?.layoutGroupId || null;
            const targetTabId = targetGroupNode?.dataset?.activeTab || null;
            const targetChildId = elements
                .map((node) => node.closest?.('[data-container-child-id]'))
                .find((node) => node?.dataset?.containerChildId !== child.id)?.dataset?.containerChildId;
            if (targetGroupId === parent.id) {
                if (targetChildId) onReorder(child.id, targetChildId);
                return;
            }
            const isOverCanvas = elements.some((node) => node.closest?.('[data-dashboard-canvas]'));
            if (!targetGroupId && !isOverCanvas) return;
            onMove(child.id, targetGroupId, targetTabId ? { tabId: targetTabId } : null);
        };

        window.addEventListener('pointermove', move, {passive: false});
        window.addEventListener('pointerup', finish);
        window.addEventListener('pointercancel', finish);
        event.currentTarget.setPointerCapture?.(event.pointerId);
    };

    return (
        <div
            ref={nodeRef}
            data-container-child
            data-container-child-id={child.id}
            data-container-child-type={child.type}
            onPointerDown={beginChildDrag}
            onClick={(event) => {
                event.stopPropagation();
                if (event.currentTarget.dataset.suppressSelect === 'true') return;
                onSelect(child.id);
            }}
            className={`dashboard-container-child group/child relative ${isSelected ? 'is-selected' : ''}`}
            style={{
                flex: isHorizontal ? (shouldStretch ? '1 1 0' : '0 1 auto') : '0 0 auto',
                width: isTabChild ? '100%' : isHorizontal ? undefined : (shouldStretch ? '100%' : 'fit-content'),
                gridColumn: isTabChild ? `span ${tabChildWidth}` : undefined,
                height: child.layout?.manualHeight ? `${child.layout.height}px` : undefined,
                maxWidth: '100%',
                minWidth: isTabChild ? 0 : `min(100%, ${minimumWidth}px)`,
                minHeight: isTabChild ? 60 : isLarge ? previewHeight : undefined,
                padding: appearance.padding,
                borderColor: appearance.showBorder ? undefined : 'transparent',
                background: appearance.showBackground ? undefined : 'transparent',
            }}
        >
            <LiveComponentPreview item={child} height={previewHeight} rows={rows} value={value} onChange={onChange} pages={pages} />
            <div className="dashboard-container-child-actions absolute right-1 top-1 z-30 flex rounded-lg border opacity-0 transition-opacity group-hover/child:opacity-100" data-no-canvas-drag>
                <EditorTooltip content={t('editor.duplicate')}>
                    <button type="button" className="dashboard-container-child-action p-1.5" aria-label={t('editor.duplicate')} onClick={(event) => { event.stopPropagation(); onDuplicate(child.id); }}><Copy className="h-3.5 w-3.5" /></button>
                </EditorTooltip>
                <EditorTooltip content={t('common.delete')}>
                    <button type="button" className="dashboard-container-child-action p-1.5" aria-label={t('common.delete')} onClick={(event) => { event.stopPropagation(); onDelete(child.id); }}><Trash2 className="h-3.5 w-3.5" /></button>
                </EditorTooltip>
            </div>
            {isTabChild && (
                <EditorTooltip content={t('editor.resizeHint')} className="editor-child-resize-tooltip-anchor">
                    <button type="button" data-no-canvas-drag aria-label={t('editor.resize')} onClick={(event) => event.stopPropagation()} onPointerDown={beginChildResize} className="canvas-resize-handle flex h-9 w-9 touch-none cursor-se-resize items-end justify-end rounded-lg bg-blue-500/10 p-2 text-blue-300 opacity-80 hover:opacity-100"><MoveDiagonal2 className="h-4 w-4" /></button>
                </EditorTooltip>
            )}
        </div>
    );
};

const CanvasItem = ({
    item, isSelected, onSelect, onDelete, onDuplicate, rows, filterValue,
    onFilterChange, onBeginInteraction, pages, children = [], selectedId,
    isContainerDropTarget = false, onMoveChild, onReorderChild,
    managedByGridStack = false,
    onResizeChild,
}) => {
    const { t } = useTranslation();
    const { theme } = useTheme();
    const [actionsVisible, setActionsVisible] = useState(false);
    const [activeTabId, setActiveTabId] = useState(
        item.config?.activeTabId || item.config?.tabs?.[0]?.id || ''
    );
    const tabs = item.config?.tabs || [];
    const resolvedActiveTabId = tabs.some((tab) => tab.id === activeTabId)
        ? activeTabId
        : tabs[0]?.id || '';
    const resolveChildTabId = (child) => tabs.some((tab) => tab.id === child.tabId)
        ? child.tabId
        : tabs[0]?.id;
    const actionsHideTimerRef = useRef(null);
    const meta = paletteItems[item.type];
    const Icon = meta?.icon || WalletCards;
    const isCompact = ['text', 'metric', 'selectbox', 'data_control', 'progress', 'page_link'].includes(item.type);
    const usesFloatingChrome = isCompact || ['layout_group', 'tab_group', 'divider', 'callout'].includes(item.type);
    const appearance = getAppearanceDefaults(item.type, item.config);
    const isAutoHeight = isCompact && !item.layout?.manualHeight;
    const usesContentHeight = isAutoHeight && ['text'].includes(item.type);
    const groupAlignment = {
        left: 'flex-start',
        center: 'center',
        right: 'flex-end',
        distribute: 'space-between'
    }[item.config?.horizontalAlignment || 'left'];

    const { setNodeRef, isOver } = useDroppable({
        id: `layout-group-${item.id}`,
        disabled: !['layout_group', 'tab_group'].includes(item.type),
        data: {
            source: 'layout-group',
            containerId: item.id,
            tabId: item.type === 'tab_group' ? resolvedActiveTabId : null,
        },
    });

    const showActions = () => {
        window.clearTimeout(actionsHideTimerRef.current);
        setActionsVisible(true);
    };
    const hideActionsLater = () => {
        window.clearTimeout(actionsHideTimerRef.current);
        actionsHideTimerRef.current = window.setTimeout(
            () => setActionsVisible(false),
            700
        );
    };
    useEffect(() => () => {
        window.clearTimeout(actionsHideTimerRef.current);
    }, []);

    const beginCardDrag = (event) => {
        if (managedByGridStack) return;
        const explicitSurface = event.target.closest('[data-canvas-drag-surface]');
        if (!explicitSurface && event.target.closest('button, input, select, textarea, a, [data-no-canvas-drag], [data-container-child]')) return;
        onBeginInteraction(event, item.id, 'drag');
    };

    return (
        <article
            ref={setNodeRef}
            data-canvas-item
            data-canvas-theme={theme}
            data-layout-group-id={['layout_group', 'tab_group'].includes(item.type) ? item.id : undefined}
            onPointerEnter={showActions}
            onPointerLeave={hideActionsLater}
            onPointerDown={beginCardDrag}
            onClick={(event) => {
                if (event.currentTarget.dataset.suppressSelect === 'true') return;
                onSelect(item.id);
            }}
            style={!isSelected && !isOver && !isContainerDropTarget ? {
                borderColor: appearance.showBorder ? undefined : 'transparent',
                background: appearance.showBackground ? undefined : 'transparent',
                boxShadow: appearance.showBorder || appearance.showBackground ? undefined : 'none',
            } : undefined}
            className={`canvas-item-card group relative flex min-h-0 w-full flex-col rounded-2xl border transition-colors ${usesFloatingChrome ? 'overflow-visible' : 'overflow-hidden'} ${usesContentHeight ? 'h-auto' : 'h-full'} ${isSelected ? 'is-selected' : ''} ${isOver || isContainerDropTarget ? 'is-drop-target' : ''}`}
        >
            <header
                className={usesFloatingChrome
                    ? `canvas-item-compact-actions absolute -top-10 right-0 z-30 flex touch-none items-center rounded-xl border p-0.5 shadow-lg backdrop-blur transition-opacity ${isSelected || actionsVisible ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'}`
                    : 'canvas-item-header canvas-drag-handle flex shrink-0 touch-none cursor-grab items-center justify-between gap-3 border-b px-4 py-3 active:cursor-grabbing'}
                onPointerDown={usesFloatingChrome || managedByGridStack ? undefined : (event) => onBeginInteraction(event, item.id, 'drag')}
                aria-label={usesFloatingChrome ? undefined : t('editor.dragCard')}
            >
                {!usesFloatingChrome && (
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="canvas-item-icon rounded-xl border p-2"><Icon className="h-4 w-4" /></div>
                        <h3 className="canvas-item-title truncate text-sm font-semibold">{item.config?.title || t(meta?.labelKey || 'editor.componentLabel')}</h3>
                    </div>
                )}
                <div className="flex shrink-0 items-center gap-0.5">
                    <EditorTooltip content={t('editor.duplicate')}>
                        <button type="button" aria-label={t('editor.duplicate')} onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); onDuplicate(item.id); }} className="canvas-item-action rounded-lg p-2 transition"><Copy className="h-4 w-4" /></button>
                    </EditorTooltip>
                    <EditorTooltip content={t('common.delete')}>
                        <button type="button" aria-label={t('common.delete')} onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); onDelete(item.id); }} className="canvas-item-action canvas-item-delete rounded-lg p-2 transition"><Trash2 className="h-4 w-4" /></button>
                    </EditorTooltip>
                </div>
            </header>

            <div
                className="canvas-item-content flex min-h-0 flex-1"
                style={{
                    padding: ['layout_group', 'tab_group', 'page_link'].includes(item.type) ? 0 : appearance.padding,
                    justifyContent: { left: 'flex-start', center: 'center', right: 'flex-end' }[appearance.contentAlignment],
                    alignItems: { top: 'flex-start', center: 'center', bottom: 'flex-end' }[usesContentHeight ? 'top' : appearance.verticalAlignment],
                    color: appearance.elementTextColor,
                    fontSize: appearance.elementFontSize === 'auto' ? undefined : `${appearance.elementFontSize}px`,
                    fontWeight: appearance.elementFontWeight,
                    fontStyle: appearance.elementFontStyle,
                }}
            >
                {item.type === 'layout_group' ? (
                    <div
                        data-layout-group-id={item.id}
                        data-layout-group-direction={item.config?.direction || 'vertical'}
                        className="dashboard-layout-group relative flex h-full min-h-0 overflow-hidden rounded-xl"
                        style={{
                            flexDirection: item.config?.direction === 'horizontal' ? 'row' : 'column',
                            gap: Number(item.config?.gap ?? 8),
                            padding: Number(item.config?.padding ?? 8),
                            paddingTop: Number(item.config?.padding ?? 8) + (item.config?.title?.trim() ? 24 : 0),
                            alignItems: item.config?.direction === 'horizontal' ? 'stretch' : groupAlignment,
                            justifyContent: item.config?.direction === 'horizontal' ? groupAlignment : 'flex-start',
                            flexWrap: item.config?.wrap === false ? 'nowrap' : 'wrap',
                        }}
                    >
                        {item.config?.title?.trim() && <div className="dashboard-layout-group-title">{item.config.title}</div>}
                        {children.length === 0 ? (
                            <div className="dashboard-layout-group-empty">{t('editor.containerEmpty')}</div>
                        ) : children.map(({ item: child, rows: childRows, filterValue: childValue }) => (
                            <ContainerChild key={child.id} child={child} parent={item} rows={childRows} value={childValue} onChange={(value) => onFilterChange(child.id, value)} onSelect={onSelect} isSelected={selectedId === child.id} pages={pages} onMove={onMoveChild} onReorder={onReorderChild} onDuplicate={onDuplicate} onDelete={onDelete} />
                        ))}
                    </div>
                ) : item.type === 'tab_group' ? (
                    <div
                        data-layout-group-id={item.id}
                        data-active-tab={resolvedActiveTabId}
                        className="dashboard-layout-group flex h-full min-h-0 w-full flex-col overflow-hidden rounded-xl"
                        style={{ gap: Number(item.config?.gap ?? 8), padding: Number(item.config?.padding ?? 8) }}
                    >
                        <div className="flex shrink-0 cursor-grab items-center gap-1 border-b active:cursor-grabbing" data-canvas-drag-surface>
                            {tabs.map((tab) => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={(event) => { event.stopPropagation(); setActiveTabId(tab.id); }}
                                    className={`rounded-t-lg px-3 py-2 text-sm ${resolvedActiveTabId === tab.id ? 'bg-blue-500/15 text-blue-300' : 'opacity-70'}`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                            <EditorTooltip content={t('editor.dragCard')} className="ml-auto">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center" aria-hidden="true">
                                    <GripVertical className="h-4 w-4" />
                                </div>
                            </EditorTooltip>
                        </div>
                        <div className="grid min-h-0 flex-1 grid-cols-12 content-start gap-2 overflow-hidden">
                            {children.filter(({ item: child }) => resolveChildTabId(child) === resolvedActiveTabId).length === 0 ? (
                                <div className="dashboard-layout-group-empty">{t('editor.tabsEmpty')}</div>
                            ) : children
                                .filter(({ item: child }) => resolveChildTabId(child) === resolvedActiveTabId)
                                .map(({ item: child, rows: childRows, filterValue: childValue }) => (
                                    <ContainerChild key={child.id} child={child} parent={item} rows={childRows} value={childValue} onChange={(value) => onFilterChange(child.id, value)} onSelect={onSelect} isSelected={selectedId === child.id} pages={pages} onMove={onMoveChild} onReorder={onReorderChild} onResize={onResizeChild} onDuplicate={onDuplicate} onDelete={onDelete} />
                                ))}
                        </div>
                    </div>
                ) : (
                    <div className="min-w-0" style={{ width: ['text', 'data_control', 'progress', 'page_link'].includes(item.type) || appearance.contentWidth === 'stretch' ? '100%' : 'fit-content', height: usesContentHeight ? 'auto' : '100%', maxWidth: '100%' }}>
                        <LiveComponentPreview item={item} height={usesContentHeight ? 'auto' : '100%'} rows={rows} value={filterValue} onChange={(value) => onFilterChange(item.id, value)} pages={pages} />
                    </div>
                )}
            </div>

            {!managedByGridStack && (
                <EditorTooltip content={t('editor.resizeHint')} className={`editor-resize-tooltip-anchor ${isCompact ? `h-8 w-8 ${isSelected ? 'opacity-100' : 'pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100'}` : 'h-9 w-9'}`}>
                    <button type="button" aria-label={t('editor.resize')} onClick={(event) => event.stopPropagation()} onPointerDown={(event) => onBeginInteraction(event, item.id, 'resize')} className="canvas-resize-handle flex h-full w-full touch-none cursor-se-resize items-end justify-end rounded-xl p-2 text-blue-300 transition hover:bg-blue-500/15 hover:text-blue-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400">
                    <MoveDiagonal2 className="h-4 w-4" />
                    </button>
                </EditorTooltip>
            )}
        </article>
    );
};

export default memo(CanvasItem);
