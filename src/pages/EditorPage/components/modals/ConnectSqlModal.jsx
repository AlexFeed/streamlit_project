import { Loader2, X, Database } from 'lucide-react';
import { useState } from 'react';
import useTranslation from '../../../../shared/translation/useTranslation.js';

const ConnectSqlModal = ({
    isOpen,
    isBusy = false,
    onClose,
    onConnect,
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

    if (!isOpen) return null;

    const selected = connection?.tables?.find(
        (table) => `${table.schema}\u0000${table.name}` === selectedTable
    );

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
    };

    const handleClose = async () => {
        if (isBusy) return;
        if (connection?.connectionId) {
            await onDiscardConnection(connection.connectionId);
        }
        resetForm();
        onClose();
    };

    const handleConnect = async (event) => {
        event.preventDefault();
        const payload = { dialect, name: name.trim() };
        if (dialect === 'sqlite') {
            if (!databaseFile) return;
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

        const result = await onConnect(payload);
        setPassword('');
        if (result) {
            setConnection(result);
            setSelectedTable('');
        }
    };

    const handleAddTable = async () => {
        if (!connection || !selected) return;
        const dataset = await onAddDataset(connection.connectionId, {
            schema: selected.schema || null,
            table: selected.name,
        });
        if (dataset) {
            resetForm();
            onClose();
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4">
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="sql-connection-title"
                className="editor-upload-modal w-full max-w-lg rounded-3xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl shadow-black/50"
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

                <form onSubmit={handleConnect} className="space-y-4">
                    <label className="block space-y-1 text-sm text-zinc-300">
                        <span>{t('editor.sqlDialect')}</span>
                        <select
                            value={dialect}
                            onChange={(event) => {
                                setDialect(event.target.value);
                                setConnection(null);
                            }}
                            disabled={isBusy || Boolean(connection)}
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
                            disabled={isBusy || Boolean(connection)}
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
                                required={!connection}
                                disabled={isBusy || Boolean(connection)}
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
                                        disabled={isBusy || Boolean(connection)}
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
                                        disabled={isBusy || Boolean(connection)}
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
                                    disabled={isBusy || Boolean(connection)}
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
                                        disabled={isBusy || Boolean(connection)}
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
                                        disabled={isBusy || Boolean(connection)}
                                        autoComplete="new-password"
                                        className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
                                    />
                                </label>
                            </div>
                        </>
                    )}

                    {connection && (
                        <label className="block space-y-1 text-sm text-zinc-300">
                            <span>{t('editor.sqlSelectTable')}</span>
                            <select
                                value={selectedTable}
                                onChange={(event) => setSelectedTable(event.target.value)}
                                required
                                className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
                            >
                                <option value="">{t('editor.sqlSelectTablePlaceholder')}</option>
                                {connection.tables.map((table) => {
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
                        </label>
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
                        {connection ? (
                            <button
                                type="button"
                                onClick={handleAddTable}
                                disabled={isBusy || !selected}
                                className="btn btn-primary"
                            >
                                {isBusy ? <Loader2 className="editor-btn-spinner" /> : <Database />}
                                {t('editor.sqlAddTable')}
                            </button>
                        ) : (
                            <button
                                type="submit"
                                disabled={isBusy}
                                className="btn btn-primary"
                            >
                                {isBusy ? <Loader2 className="editor-btn-spinner" /> : <Database />}
                                {t('editor.sqlConnect')}
                            </button>
                        )}
                    </footer>
                </form>
            </section>
        </div>
    );
};

export default ConnectSqlModal;
