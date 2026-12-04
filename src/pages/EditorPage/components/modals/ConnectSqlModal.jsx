import { Database, Loader2, Search, Upload, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import useTranslation from '../../../../shared/translation/useTranslation.js';

const ConnectSqlModal = ({
    isOpen,
    isBusy = false,
    onClose,
    onConnect,
    onPreviewTable,
    onAddDataset,
    onDiscardConnection,
}) => {
    const { t } = useTranslation();
    const mouseDownTargetRef = useRef(null);
    const sqliteFileInputRef = useRef(null);
    const [dialect, setDialect] = useState('postgresql');
    const [name, setName] = useState('');
    const [host, setHost] = useState('');
    const [port, setPort] = useState('5432');
    const [database, setDatabase] = useState('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [databaseFile, setDatabaseFile] = useState(null);
    const [connection, setConnection] = useState(null);
    const [selectedTable, setSelectedTable] = useState('');
    const [tableSearch, setTableSearch] = useState('');
    const [preview, setPreview] = useState(null);
    const [step, setStep] = useState('connection');
    const [operation, setOperation] = useState('');
    const [errorMessage, setErrorMessage] = useState('');

    const resetForm = () => {
        setDialect('postgresql');
        setName('');
        setHost('');
        setPort('5432');
        setDatabase('');
        setUsername('');
        setPassword('');
        setDatabaseFile(null);
        if (sqliteFileInputRef.current) sqliteFileInputRef.current.value = '';
        setConnection(null);
        setSelectedTable('');
        setTableSearch('');
        setPreview(null);
        setStep('connection');
        setOperation('');
        setErrorMessage('');
    };

    const handleClose = useCallback(() => {
        if (isBusy) return;
        const connectionId = connection?.connectionId;
        resetForm();
        onClose();
        if (connectionId) {
            void onDiscardConnection(connectionId);
        }
    }, [isBusy, connection, onDiscardConnection, onClose]);

    // Allow closing with Escape while idle.
    useEffect(() => {
        if (!isOpen) return undefined;
        const handleKeyDown = (event) => {
            if (event.key === 'Escape' && !isBusy) handleClose();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, isBusy, handleClose]);

    if (!isOpen) return null;

    const selected = connection?.tables?.find(
        (table) => `${table.schema}\u0000${table.name}` === selectedTable
    );
    const filteredTables = (connection?.tables || []).filter((table) => {
        const label = table.schema ? `${table.schema}.${table.name}` : table.name;
        return label.toLowerCase().includes(tableSearch.trim().toLowerCase());
    });

    const handleConnect = async (event) => {
        event.preventDefault();
        setErrorMessage('');
        setOperation('connect');
        const payload = { dialect, name: name.trim() };
        if (dialect === 'sqlite') {
            if (!databaseFile) {
                setOperation('');
                return;
            }
            payload.databaseFile = databaseFile;
        } else {
            Object.assign(payload, {
                host: host.trim(),
                port: port.trim(),
                database: database.trim(),
                username: username.trim(),
                password,
            });
        }

        try {
            const result = await onConnect(payload);
            if (result) {
                setConnection(result);
                setSelectedTable('');
                setPassword('');
                setStep('table');
            }
        } catch (error) {
            setErrorMessage(error?.message || t('editor.sqlConnectionFailure'));
        } finally {
            setOperation('');
        }
    };

    const handlePreview = async () => {
        if (!connection || !selected) return;
        setErrorMessage('');
        setOperation('preview');
        try {
            const result = await onPreviewTable(connection.connectionId, {
                schema: selected.schema || null,
                table: selected.name,
            });
            setPreview(result);
            setStep('preview');
        } catch (error) {
            setErrorMessage(error?.message || t('editor.sqlTableFailure'));
        } finally {
            setOperation('');
        }
    };

    const handleAddTable = async () => {
        if (!connection || !selected) return;
        setErrorMessage('');
        setOperation('add');
        try {
            const dataset = await onAddDataset(connection.connectionId, {
                schema: selected.schema || null,
                table: selected.name,
            });
            if (dataset) {
                resetForm();
                onClose();
            }
        } catch (error) {
            setErrorMessage(error?.message || t('editor.sqlTableFailure'));
        } finally {
            setOperation('');
        }
    };

    const formatCell = (value) => {
        if (value === null || value === undefined) return '—';
        return typeof value === 'object' ? JSON.stringify(value) : String(value);
    };

    const visibleStep = step === 'connection' ? 1 : step === 'table' ? 2 : 3;
    const statusText = operation === 'connect'
        ? t('editor.sqlConnectingStatus')
        : operation === 'preview'
            ? t('editor.sqlPreviewingStatus')
            : operation === 'add'
                ? t('editor.sqlAddingStatus')
                : '';

    return (
        <div
            onMouseDown={(event) => {
                // Remember where the pointer press started.
                mouseDownTargetRef.current = event.target;
            }}
            onClick={(event) => {
                if (event.target === event.currentTarget && mouseDownTargetRef.current === event.currentTarget) {
                    handleClose();
                }
            }}
            className="editor-upload-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6 backdrop-blur-sm"
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="sql-connection-title"
                onClick={(event) => event.stopPropagation()}
                className="editor-upload-modal max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl shadow-black/50"
            >
                <header className="relative mb-5 text-center">
                    <h2
                        id="sql-connection-title"
                        className="editor-upload-title px-8 text-xl font-semibold text-white"
                    >
                        {t('editor.sqlConnectTitle')}
                    </h2>
                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={isBusy}
                        className="absolute -right-3 -top-5 rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-900 hover:text-white disabled:opacity-50"
                        aria-label={t('common.close')}
                    >
                        <X aria-hidden="true" className="h-5 w-5" />
                    </button>
                </header>

                <ol className="mb-5 flex flex-wrap gap-2 text-xs font-medium" aria-label={t('editor.sqlSteps')}>
                    {[
                        t('editor.sqlStepConnection'),
                        t('editor.sqlStepTable'),
                        t('editor.sqlStepPreview'),
                    ].map((label, index) => (
                        <li
                            key={label}
                            aria-current={visibleStep === index + 1 ? 'step' : undefined}
                            className={`editor-sql-step rounded-full px-3.5 py-1.5 ${
                                visibleStep === index + 1
                                    ? 'is-active bg-blue-500 text-white'
                                    : 'bg-zinc-900 text-zinc-400 border border-zinc-800'
                            }`}
                        >
                            {label}
                        </li>
                    ))}
                </ol>

                {!connection ? (
                    <form onSubmit={handleConnect} className="space-y-4">
                        <label className="block space-y-1.5 text-xs font-medium text-zinc-300">
                            <span>{t('editor.sqlDialect')}</span>
                            <select
                                value={dialect}
                                onChange={(event) => setDialect(event.target.value)}
                                disabled={isBusy}
                                className="editor-upload-input w-full rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-sm text-white outline-none transition focus:border-blue-500 disabled:opacity-50"
                            >
                                <option value="postgresql">PostgreSQL</option>
                                <option value="sqlite">SQLite</option>
                            </select>
                        </label>

                        <label className="block space-y-1.5 text-xs font-medium text-zinc-300">
                            <span>{t('editor.sqlConnectionName')}</span>
                            <input
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                                maxLength={100}
                                required
                                disabled={isBusy}
                                className="editor-upload-input w-full rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-sm text-white outline-none transition focus:border-blue-500 disabled:opacity-50"
                            />
                        </label>

                        {dialect === 'sqlite' ? (
                            <div>
                                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                                    {t('editor.sqliteFile')}
                                </label>
                                <div
                                    onDragOver={(event) => event.preventDefault()}
                                    onDrop={(event) => {
                                        event.preventDefault();
                                        if (isBusy) return;
                                        const file = event.dataTransfer?.files?.[0];
                                        if (file) {
                                            setDatabaseFile(file);
                                            setErrorMessage('');
                                        }
                                    }}
                                    onClick={() => {
                                        if (!isBusy) sqliteFileInputRef.current?.click();
                                    }}
                                    className={`editor-upload-dropzone group relative flex cursor-pointer items-center justify-center rounded-2xl border-2 border-dashed p-4 transition ${
                                        databaseFile
                                            ? 'is-file-selected border-emerald-500/40 bg-emerald-500/5'
                                            : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-700 hover:bg-zinc-900'
                                    }`}
                                >
                                    <input
                                        ref={sqliteFileInputRef}
                                        type="file"
                                        accept=".db,.sqlite,.sqlite3"
                                        className="hidden"
                                        disabled={isBusy}
                                        onChange={(event) => {
                                            const file = event.target.files?.[0] || null;
                                            if (file) {
                                                setDatabaseFile(file);
                                                setErrorMessage('');
                                            }
                                        }}
                                    />
                                    {databaseFile ? (
                                        <div className="flex items-center gap-3 text-left">
                                            <div className="rounded-xl bg-emerald-500/10 p-2 text-emerald-400">
                                                <Database className="h-5 w-5" />
                                            </div>
                                            <div>
                                                <p className="line-clamp-1 text-sm font-medium text-white">
                                                    {databaseFile.name}
                                                </p>
                                                <p className="text-xs text-zinc-400">
                                                    {t('editor.fileSizeChooseOther', {
                                                        size: (databaseFile.size / 1024).toFixed(1),
                                                    })}
                                                </p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-3 text-left">
                                            <div className="rounded-xl bg-zinc-800 p-2 text-zinc-300 transition group-hover:bg-zinc-700 group-hover:text-white">
                                                <Upload className="h-4 w-4" />
                                            </div>
                                            <div>
                                                <p className="text-sm font-medium text-zinc-200">
                                                    {t('editor.dropFile')}
                                                </p>
                                                <p className="text-xs text-zinc-500">
                                                    .db, .sqlite, .sqlite3
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-[1fr_110px] gap-3">
                                    <label className="block space-y-1.5 text-xs font-medium text-zinc-300">
                                        <span>{t('editor.sqlHost')}</span>
                                        <input
                                            value={host}
                                            onChange={(event) => setHost(event.target.value)}
                                            required
                                            disabled={isBusy}
                                            autoComplete="off"
                                            className="editor-upload-input w-full rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-sm text-white outline-none transition focus:border-blue-500 disabled:opacity-50"
                                        />
                                    </label>
                                    <label className="block space-y-1.5 text-xs font-medium text-zinc-300">
                                        <span>{t('editor.sqlPort')}</span>
                                        <input
                                            type="number"
                                            min="1"
                                            max="65535"
                                            value={port}
                                            onChange={(event) => setPort(event.target.value)}
                                            required
                                            disabled={isBusy}
                                            className="editor-upload-input w-full rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-sm text-white outline-none transition focus:border-blue-500 disabled:opacity-50"
                                        />
                                    </label>
                                </div>
                                <label className="block space-y-1.5 text-xs font-medium text-zinc-300">
                                    <span>{t('editor.sqlDatabase')}</span>
                                    <input
                                        value={database}
                                        onChange={(event) => setDatabase(event.target.value)}
                                        required
                                        disabled={isBusy}
                                        autoComplete="off"
                                        className="editor-upload-input w-full rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-sm text-white outline-none transition focus:border-blue-500 disabled:opacity-50"
                                    />
                                </label>
                                <div className="grid grid-cols-2 gap-3">
                                    <label className="block space-y-1.5 text-xs font-medium text-zinc-300">
                                        <span>{t('editor.sqlUsername')}</span>
                                        <input
                                            value={username}
                                            onChange={(event) => setUsername(event.target.value)}
                                            required
                                            disabled={isBusy}
                                            autoComplete="off"
                                            className="editor-upload-input w-full rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-sm text-white outline-none transition focus:border-blue-500 disabled:opacity-50"
                                        />
                                    </label>
                                    <label className="block space-y-1.5 text-xs font-medium text-zinc-300">
                                        <span>{t('editor.sqlPassword')}</span>
                                        <input
                                            type="password"
                                            value={password}
                                            onChange={(event) => setPassword(event.target.value)}
                                            required
                                            disabled={isBusy}
                                            autoComplete="new-password"
                                            className="editor-upload-input w-full rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-sm text-white outline-none transition focus:border-blue-500 disabled:opacity-50"
                                        />
                                    </label>
                                </div>
                            </>
                        )}

                        <footer className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                onClick={handleClose}
                                disabled={isBusy}
                                className="rounded-2xl border border-zinc-800 bg-zinc-900 px-5 py-2.5 text-xs font-medium text-white transition hover:bg-zinc-800 disabled:opacity-50"
                            >
                                {t('editor.cancel')}
                            </button>
                            <button
                                type="submit"
                                disabled={isBusy || (dialect === 'sqlite' && !databaseFile)}
                                className="editor-upload-primary flex items-center justify-center gap-2 rounded-2xl bg-blue-500 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Database className="h-4 w-4" />}
                                {t('editor.sqlVerifyConnection')}
                            </button>
                        </footer>
                    </form>
                ) : step === 'table' ? (
                    <div className="space-y-4">
                        <p className="text-sm text-zinc-300">
                            {t('editor.sqlConnectedAs', { name: connection.name })}
                        </p>
                        <label className="block space-y-1.5 text-xs font-medium text-zinc-300">
                            <span>{t('editor.sqlSearchTables')}</span>
                            <span className="editor-upload-input flex items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900 px-4 focus-within:border-blue-500">
                                <Search aria-hidden="true" className="h-4 w-4 text-zinc-400" />
                                <input
                                    type="search"
                                    value={tableSearch}
                                    onChange={(event) => setTableSearch(event.target.value)}
                                    disabled={isBusy}
                                    className="w-full bg-transparent py-2.5 text-sm text-white outline-none"
                                />
                            </span>
                        </label>
                        <label className="block space-y-1.5 text-xs font-medium text-zinc-300">
                            <span>{t('editor.sqlSelectTable')}</span>
                            <select
                                value={selectedTable}
                                onChange={(event) => {
                                    setSelectedTable(event.target.value);
                                    setPreview(null);
                                    setErrorMessage('');
                                }}
                                disabled={isBusy}
                                className="editor-upload-input w-full rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-sm text-white outline-none transition focus:border-blue-500 disabled:opacity-50"
                            >
                                <option value="">{t('editor.sqlSelectTablePlaceholder')}</option>
                                {filteredTables.map((table) => {
                                    const value = `${table.schema}\u0000${table.name}`;
                                    const label = table.schema
                                        ? `${table.schema}.${table.name}`
                                        : table.name;
                                    return (
                                        <option key={value} value={value}>
                                            {label}
                                        </option>
                                    );
                                })}
                            </select>
                            {connection.tables.length === 0 && (
                                <span className="block text-zinc-400">{t('editor.sqlNoTables')}</span>
                            )}
                        </label>
                        <footer className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                onClick={handleClose}
                                disabled={isBusy}
                                className="rounded-2xl border border-zinc-800 bg-zinc-900 px-5 py-2.5 text-xs font-medium text-white transition hover:bg-zinc-800 disabled:opacity-50"
                            >
                                {t('editor.cancel')}
                            </button>
                            <button
                                type="button"
                                onClick={handlePreview}
                                disabled={isBusy || !selected}
                                className="editor-upload-primary flex items-center justify-center gap-2 rounded-2xl bg-blue-500 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Database className="h-4 w-4" />}
                                {t('editor.sqlPreviewTable')}
                            </button>
                        </footer>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <p className="text-sm text-zinc-300">
                            {t('editor.sqlPreviewDescription', {
                                table: selected?.schema
                                    ? `${selected.schema}.${selected.name}`
                                    : selected?.name,
                                count: preview?.returnedRows || 0,
                            })}
                        </p>
                        <div className="editor-sql-preview max-h-80 overflow-auto rounded-2xl border border-zinc-800">
                            <table className="min-w-full border-collapse text-left text-sm">
                                <thead className="editor-sql-preview-head sticky top-0 bg-zinc-800 text-zinc-100">
                                    <tr>
                                        {preview?.fields.map((field) => (
                                            <th key={field} className="px-3 py-2 font-medium">
                                                {field}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {(preview?.rows || []).map((row, rowIndex) => (
                                        <tr key={rowIndex} className="editor-sql-preview-row border-t border-zinc-800 text-zinc-300">
                                            {preview.fields.map((field) => (
                                                <td key={field} className="max-w-64 truncate px-3 py-2">
                                                    {formatCell(row[field])}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {preview?.returnedRows === 0 && (
                                <p className="p-4 text-sm text-zinc-400">
                                    {t('editor.sqlPreviewEmpty')}
                                </p>
                            )}
                        </div>
                        <footer className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:justify-between">
                            <button
                                type="button"
                                onClick={() => {
                                    setStep('table');
                                    setPreview(null);
                                    setErrorMessage('');
                                }}
                                disabled={isBusy}
                                className="rounded-2xl border border-zinc-800 bg-zinc-900 px-5 py-2.5 text-xs font-medium text-white transition hover:bg-zinc-800 disabled:opacity-50"
                            >
                                {t('editor.sqlBackToTables')}
                            </button>
                            <button
                                type="button"
                                onClick={handleAddTable}
                                disabled={isBusy}
                                className="editor-upload-primary flex items-center justify-center gap-2 rounded-2xl bg-blue-500 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Database className="h-4 w-4" />}
                                {t('editor.sqlAddTable')}
                            </button>
                        </footer>
                    </div>
                )}

                {statusText && (
                    <p className="mt-4 text-sm text-zinc-400" role="status" aria-live="polite">
                        <Loader2 aria-hidden="true" className="mr-2 inline h-4 w-4 animate-spin" />
                        {statusText}
                    </p>
                )}
                {errorMessage && (
                    <p className="editor-upload-error mt-4 rounded-2xl border border-red-900 bg-red-950/50 p-3 text-sm text-red-200" role="alert">
                        {errorMessage}
                    </p>
                )}
            </section>
        </div>
    );
};

export default ConnectSqlModal;
