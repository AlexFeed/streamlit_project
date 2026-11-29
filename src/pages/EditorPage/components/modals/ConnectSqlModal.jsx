import { Database, Loader2, Search, X } from 'lucide-react';
import { useState } from 'react';
import useTranslation from '../../../../shared/translation/useTranslation.js';

const SQL_ERROR_TRANSLATIONS = {
    sql_permission_denied: 'editor.sqlPermissionDenied',
    sql_table_unavailable: 'editor.sqlTableUnavailable',
    sql_authentication_failed: 'editor.sqlAuthenticationFailed',
    sql_connection_unavailable: 'editor.sqlConnectionUnavailable',
    sql_query_failed: 'editor.sqlQueryFailed',
};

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

    if (!isOpen) return null;

    const selected = connection?.tables?.find(
        (table) => `${table.schema}\u0000${table.name}` === selectedTable
    );
    const filteredTables = (connection?.tables || []).filter((table) => {
        const label = table.schema ? `${table.schema}.${table.name}` : table.name;
        return label.toLowerCase().includes(tableSearch.trim().toLowerCase());
    });

    const resetForm = () => {
        setDialect('postgresql');
        setName('');
        setHost('');
        setPort('5432');
        setDatabase('');
        setUsername('');
        setPassword('');
        setDatabaseFile(null);
        setConnection(null);
        setSelectedTable('');
        setTableSearch('');
        setPreview(null);
        setStep('connection');
        setOperation('');
        setErrorMessage('');
    };

    const handleClose = async () => {
        if (isBusy) return;
        if (connection?.connectionId) {
            await onDiscardConnection(connection.connectionId);
        }
        resetForm();
        onClose();
    };

    const getErrorMessage = (error, fallbackKey) => {
        const translationKey = SQL_ERROR_TRANSLATIONS[error?.code];
        return translationKey
            ? t(translationKey)
            : error?.message || t(fallbackKey);
    };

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
            setErrorMessage(getErrorMessage(error, 'editor.sqlConnectionFailure'));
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
            setErrorMessage(getErrorMessage(error, 'editor.sqlTableFailure'));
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
            setErrorMessage(getErrorMessage(error, 'editor.sqlTableFailure'));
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
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4">
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="sql-connection-title"
                className="editor-upload-modal max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl shadow-black/50"
            >
                <header className="mb-5 flex items-center justify-between">
                    <h2
                        id="sql-connection-title"
                        className="editor-upload-title text-xl font-semibold text-white"
                    >
                        {t('editor.sqlConnectTitle')}
                    </h2>
                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={isBusy}
                        className="text-zinc-400 hover:text-white"
                        aria-label={t('editor.cancel')}
                    >
                        <X aria-hidden="true" />
                    </button>
                </header>

                <ol className="mb-5 flex flex-wrap gap-2 text-sm" aria-label={t('editor.sqlSteps')}>
                    {[
                        t('editor.sqlStepConnection'),
                        t('editor.sqlStepTable'),
                        t('editor.sqlStepPreview'),
                    ].map((label, index) => (
                        <li
                            key={label}
                            aria-current={visibleStep === index + 1 ? 'step' : undefined}
                            className={`rounded-full px-3 py-1 ${
                                visibleStep === index + 1
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-zinc-800 text-zinc-400'
                            }`}
                        >
                            {label}
                        </li>
                    ))}
                </ol>

                {!connection ? (
                    <form onSubmit={handleConnect} className="space-y-4">
                        <label className="block space-y-1 text-sm text-zinc-300">
                            <span>{t('editor.sqlDialect')}</span>
                            <select
                                value={dialect}
                                onChange={(event) => setDialect(event.target.value)}
                                disabled={isBusy}
                                className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
                            >
                                <option value="postgresql">PostgreSQL</option>
                                <option value="sqlite">SQLite</option>
                            </select>
                        </label>

                        <label className="block space-y-1 text-sm text-zinc-300">
                            <span>{t('editor.sqlConnectionName')}</span>
                            <input
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                                maxLength={100}
                                required
                                disabled={isBusy}
                                className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
                            />
                        </label>

                        {dialect === 'sqlite' ? (
                            <label className="block space-y-1 text-sm text-zinc-300">
                                <span>{t('editor.sqliteFile')}</span>
                                <input
                                    type="file"
                                    accept=".db,.sqlite,.sqlite3"
                                    onChange={(event) => setDatabaseFile(event.target.files?.[0] || null)}
                                    required
                                    disabled={isBusy}
                                    className="block w-full text-sm text-zinc-300"
                                />
                            </label>
                        ) : (
                            <>
                                <div className="grid grid-cols-[1fr_110px] gap-3">
                                    <label className="block space-y-1 text-sm text-zinc-300">
                                        <span>{t('editor.sqlHost')}</span>
                                        <input
                                            value={host}
                                            onChange={(event) => setHost(event.target.value)}
                                            required
                                            disabled={isBusy}
                                            autoComplete="off"
                                            className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
                                        />
                                    </label>
                                    <label className="block space-y-1 text-sm text-zinc-300">
                                        <span>{t('editor.sqlPort')}</span>
                                        <input
                                            type="number"
                                            min="1"
                                            max="65535"
                                            value={port}
                                            onChange={(event) => setPort(event.target.value)}
                                            required
                                            disabled={isBusy}
                                            className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
                                        />
                                    </label>
                                </div>
                                <label className="block space-y-1 text-sm text-zinc-300">
                                    <span>{t('editor.sqlDatabase')}</span>
                                    <input
                                        value={database}
                                        onChange={(event) => setDatabase(event.target.value)}
                                        required
                                        disabled={isBusy}
                                        autoComplete="off"
                                        className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
                                    />
                                </label>
                                <div className="grid grid-cols-2 gap-3">
                                    <label className="block space-y-1 text-sm text-zinc-300">
                                        <span>{t('editor.sqlUsername')}</span>
                                        <input
                                            value={username}
                                            onChange={(event) => setUsername(event.target.value)}
                                            required
                                            disabled={isBusy}
                                            autoComplete="off"
                                            className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
                                        />
                                    </label>
                                    <label className="block space-y-1 text-sm text-zinc-300">
                                        <span>{t('editor.sqlPassword')}</span>
                                        <input
                                            type="password"
                                            value={password}
                                            onChange={(event) => setPassword(event.target.value)}
                                            required
                                            disabled={isBusy}
                                            autoComplete="new-password"
                                            className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
                                        />
                                    </label>
                                </div>
                            </>
                        )}

                        <footer className="flex justify-end gap-3 pt-2">
                            <button
                                type="button"
                                onClick={handleClose}
                                disabled={isBusy}
                                className="rounded-xl border border-zinc-700 px-4 py-2 text-zinc-200"
                            >
                                {t('editor.cancel')}
                            </button>
                            <button
                                type="submit"
                                disabled={isBusy}
                                className="btn btn-primary"
                            >
                                {isBusy ? <Loader2 className="editor-btn-spinner" /> : <Database />}
                                {t('editor.sqlVerifyConnection')}
                            </button>
                        </footer>
                    </form>
                ) : step === 'table' ? (
                    <div className="space-y-4">
                        <p className="text-sm text-zinc-300">
                            {t('editor.sqlConnectedAs', { name: connection.name })}
                        </p>
                        <label className="block space-y-1 text-sm text-zinc-300">
                            <span>{t('editor.sqlSearchTables')}</span>
                            <span className="flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-3">
                                <Search aria-hidden="true" className="h-4 w-4 text-zinc-400" />
                                <input
                                    type="search"
                                    value={tableSearch}
                                    onChange={(event) => setTableSearch(event.target.value)}
                                    disabled={isBusy}
                                    className="w-full bg-transparent py-2 text-white outline-none"
                                />
                            </span>
                        </label>
                        <label className="block space-y-1 text-sm text-zinc-300">
                            <span>{t('editor.sqlSelectTable')}</span>
                            <select
                                value={selectedTable}
                                onChange={(event) => {
                                    setSelectedTable(event.target.value);
                                    setPreview(null);
                                    setErrorMessage('');
                                }}
                                disabled={isBusy}
                                className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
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
                        <footer className="flex justify-end gap-3 pt-2">
                            <button
                                type="button"
                                onClick={handleClose}
                                disabled={isBusy}
                                className="rounded-xl border border-zinc-700 px-4 py-2 text-zinc-200"
                            >
                                {t('editor.cancel')}
                            </button>
                            <button
                                type="button"
                                onClick={handlePreview}
                                disabled={isBusy || !selected}
                                className="btn btn-primary"
                            >
                                {isBusy ? <Loader2 className="editor-btn-spinner" /> : <Database />}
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
                        <div className="max-h-80 overflow-auto rounded-xl border border-zinc-800">
                            <table className="min-w-full border-collapse text-left text-sm">
                                <thead className="sticky top-0 bg-zinc-800 text-zinc-100">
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
                                        <tr key={rowIndex} className="border-t border-zinc-800 text-zinc-300">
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
                        <footer className="flex justify-between gap-3 pt-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setStep('table');
                                    setPreview(null);
                                    setErrorMessage('');
                                }}
                                disabled={isBusy}
                                className="rounded-xl border border-zinc-700 px-4 py-2 text-zinc-200"
                            >
                                {t('editor.sqlBackToTables')}
                            </button>
                            <button
                                type="button"
                                onClick={handleAddTable}
                                disabled={isBusy}
                                className="btn btn-primary"
                            >
                                {isBusy ? <Loader2 className="editor-btn-spinner" /> : <Database />}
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
                    <p className="mt-4 rounded-xl border border-red-900 bg-red-950/50 p-3 text-sm text-red-200" role="alert">
                        {errorMessage}
                    </p>
                )}
            </section>
        </div>
    );
};

export default ConnectSqlModal;
