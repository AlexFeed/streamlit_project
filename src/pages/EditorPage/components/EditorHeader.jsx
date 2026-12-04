import { useEffect, useRef, useState } from 'react';
import {
    ChevronDown,
    Database,
    Download,
    FileSpreadsheet,
    Redo2,
    Save,
    Trash2,
    Undo2,
    Upload,
    X,
    House,
    Eye,
    Loader2,
} from 'lucide-react';
import useTranslation from '../../../shared/translation/useTranslation.js';
import EditorTooltip from './EditorTooltip.jsx';

const EditorDataMenu = ({
    datasets,
    onRemoveDataset,
    isDatasetClearing,
    onUploadDataset,
    onConnectSql,
}) => {
    const { t } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef(null);

    useEffect(() => {
        if (!isOpen) return undefined;

        const handlePointerDown = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen]);

    const handleOpenUpload = () => {
        setIsOpen(false);
        onUploadDataset();
    };

    const handleOpenSql = () => {
        setIsOpen(false);
        onConnectSql();
    };

    return (
        <div className="editor-data-menu" ref={menuRef}>
            <button
                type="button"
                className={`btn btn-secondary editor-action-button editor-data-menu-trigger ${isOpen ? 'is-open' : ''}`}
                aria-expanded={isOpen}
                aria-haspopup="true"
                onClick={() => setIsOpen((prev) => !prev)}
            >
                <Database aria-hidden="true" />
                <span>{t('editor.dataMenu')}</span>
                <ChevronDown className="editor-data-menu-chevron" aria-hidden="true" />
            </button>

            {isOpen && (
                <div className="editor-data-popover" role="region" aria-label={t('editor.dataMenu')}>
                    {datasets.length === 0 ? (
                        <div className="editor-data-empty">
                            {t('editor.dataMenuEmpty')}
                        </div>
                    ) : (
                        <div className="editor-data-list">
                            {datasets.map((dataset) => (
                                <div key={dataset.datasetId} className="editor-data-item">
                                    {dataset.format === 'sql' ? (
                                        <Database className="editor-data-item-icon" aria-hidden="true" />
                                    ) : (
                                        <FileSpreadsheet className="editor-data-item-icon" aria-hidden="true" />
                                    )}
                                    <span className="editor-data-item-name" title={dataset.name}>
                                        {dataset.name}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => onRemoveDataset(dataset.datasetId)}
                                        disabled={isDatasetClearing}
                                        className="editor-data-item-remove"
                                        aria-label={t('editor.deleteDataset')}
                                        title={t('editor.deleteDataset')}
                                    >
                                        <X aria-hidden="true" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="editor-data-divider" />

                    <div className="editor-data-add">
                        <div className="editor-data-add-label">
                            {t('editor.dataMenuAdd')}
                        </div>
                        <div className="editor-data-add-actions">
                            <button
                                type="button"
                                className="btn btn-secondary editor-data-add-button"
                                onClick={handleOpenUpload}
                            >
                                <Upload aria-hidden="true" />
                                <span>{t('editor.dataMenuFile')}</span>
                            </button>
                            <button
                                type="button"
                                className="btn btn-secondary editor-data-add-button"
                                onClick={handleOpenSql}
                            >
                                <Database aria-hidden="true" />
                                <span>{t('editor.dataMenuSql')}</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const EditorHeader = ({
                          onClearCanvas,
                          onGenerateDashboard,
                          onPreviewDashboard,
                          datasets = [],
                          onRemoveDataset,
                          isDatasetClearing,
                          isGenerating,
                          isPreviewLoading,
                          isProjectSaving = false,
                          onUndo,
                          onRedo,
                          canUndo,
                          canRedo,
                          onSaveProject,
                          onGoHome,
                          onUploadDataset,
                          onConnectSql,
                      }) => {
    const { t } = useTranslation();

    return (
        <header className="editor-header">
            <div>
                <div className="editor-header-title">
                    <h1>{t('editor.title')}</h1>
                </div>
            </div>

            <div className="editor-header-actions">
                <EditorDataMenu
                    datasets={datasets}
                    onRemoveDataset={onRemoveDataset}
                    isDatasetClearing={isDatasetClearing}
                    onUploadDataset={onUploadDataset}
                    onConnectSql={onConnectSql}
                />

                <div className="editor-header-divider"/>

                <EditorTooltip content={t('editor.undoShortcut')}>
                    <button
                        type="button"
                        onClick={onUndo}
                        disabled={!canUndo}
                        className="btn btn-secondary editor-action-button editor-history-button"
                        aria-label={t('editor.undo')}
                    >
                        <Undo2 aria-hidden="true" />
                    </button>
                </EditorTooltip>

                <EditorTooltip content={t('editor.redoShortcut')}>
                    <button
                        type="button"
                        onClick={onRedo}
                        disabled={!canRedo}
                        className="btn btn-secondary editor-action-button editor-history-button"
                        aria-label={t('editor.redo')}
                    >
                        <Redo2 aria-hidden="true" />
                    </button>
                </EditorTooltip>

                <button
                    type="button"
                    onClick={onPreviewDashboard}
                    disabled={isPreviewLoading}
                    className="btn btn-secondary editor-action-button"
                >
                    <Eye aria-hidden="true" />
                    {isPreviewLoading ? t('editor.previewing') : t('editor.preview')}
                </button>

                <button
                    type="button"
                    onClick={onSaveProject}
                    disabled={isProjectSaving}
                    className="btn btn-secondary editor-action-button"
                >
                    {isProjectSaving ? (
                        <Loader2 className="editor-btn-spinner" aria-hidden="true" />
                    ) : (
                        <Save aria-hidden="true" />
                    )}
                    {isProjectSaving ? t('editor.savingProject') : t('editor.save')}
                </button>

                <button
                    type="button"
                    onClick={onGenerateDashboard}
                    disabled={isGenerating}
                    className="btn btn-primary editor-action-button"
                >
                    <Download aria-hidden="true" />
                    {isGenerating ? t('editor.generating') : t('editor.download')}
                </button>

                <button
                    type="button"
                    onClick={onClearCanvas}
                    className="editor-icon-button editor-clear-button"
                    aria-label={t('editor.clearCanvas')}
                >
                    <Trash2 aria-hidden="true" />
                </button>

                <button
                    type="button"
                    onClick={onGoHome}
                    className="editor-icon-button"
                    aria-label={t('editor.goHome')}
                >
                    <House aria-hidden="true" />
                </button>
            </div>
        </header>
    );
};

export default EditorHeader;
