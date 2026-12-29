import useStudioTheme from "../components/useStudioTheme";
import StudioThemeToggle from "../components/StudioThemeToggle";
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { cookieAuthApi } from '../lib/cookieAuth';
import { useStateContext } from '../context/ContextProvider';
import LinuxTerminal from './LinuxTerminal';
import './LinuxStudio.css';

const HOME = '/home/student';
const guides = [
  { title: 'Get around', intro: 'Your terminal starts in your saved home folder. Linux paths are case-sensitive.', commands: [
    ['whoami', 'Show which account you are using.'], ['pwd', 'Show your current directory.'], ['ls -la', 'List files, including hidden files, with ownership and permissions.'], ['mkdir -p ~/practice', 'Create your own practice folder. -p also creates missing parents.'], ['cd ~/practice', 'Move into the practice folder.'], ['cd ..', 'Move up one directory.'] ] },
  { title: 'Create & edit files', intro: 'Try these commands in your home folder or your own practice folder.', commands: [
    ['touch hello.txt', 'Create an empty file.'], ['printf "Hello Linux\\n" > hello.txt', 'Write a line. > replaces the file contents.'], ['cat hello.txt', 'Print the contents of a file.'], ['printf "Another line\\n" >> hello.txt', 'Append a line without replacing the existing text.'], ['nano hello.txt', 'Edit a file. The built-in file editor opens below the terminal. Use Save to keep your changes.'], ['cp hello.txt hello-copy.txt', 'Make a separate copy.'], ['mv hello-copy.txt welcome.txt', 'Rename the copy.'] ] },
  { title: 'Search a log', intro: 'Create the sample log first. A pipe passes output from one command into another.', commands: [
    ['printf "INFO started\\nERROR login\\nINFO ready\\nWARNING disk\\nERROR timeout\\n" > app.log', 'Create the five-line practice log from the workbook.'], ['cat -n app.log', 'Read the log with line numbers.'], ['grep -n ERROR app.log', 'Find ERROR events, including their line numbers.'], ['grep ERROR app.log | wc -l', 'Count matching lines. Expect 2 for the sample log.'], ['grep ERROR app.log > errors.txt', 'Save just the matching events.'], ['find . -type f -name "*.txt"', 'Find text files below your current directory.'] ] },
  { title: 'Protect your files', intro: 'Practise permissions on files you own. Permissions apply to your own simulated filesystem. Use the Users & services topic to practise sudo safely.', commands: [
    ['printf "Practice only\\n" > secret.txt', 'Create a file to protect.'], ['chmod 600 secret.txt', 'Give the owner read/write access; deny group and other access.'], ['ls -l secret.txt', 'Inspect the permissions. Expect -rw-------.'], ['mkdir -p private', 'Create a private folder.'], ['chmod 700 private', 'Only the owner can read, write, and enter this folder.'], ['ls -ld private', 'Inspect the directory itself rather than its contents.'] ] },
  { title: 'Back up & restore', intro: 'Create a small source folder, archive it, then compare the restored file.', commands: [
    ['mkdir -p ~/backup-demo/source ~/backup-demo/restored', 'Prepare source and restore folders.'], ['cd ~/backup-demo', 'Run the following commands from this folder.'], ['printf "Backup practice\\n" > source/note.txt', 'Create a small sample file.'], ['tar -czf backup.tar.gz source', 'Archive the source folder outside its own directory.'], ['tar -tzf backup.tar.gz', 'Inspect the archive before restoring it.'], ['tar -xzf backup.tar.gz -C restored', 'Extract the archive into the restore folder.'], ['diff source/note.txt restored/source/note.txt', 'No output means the two files match.'] ] },
  { title: 'Processes & system info', intro: 'These commands model Linux processes and system information. They do not start programs on the application server.', commands: [
    ['sleep 300 &', 'Create a simulated background process.'], ['lab_pid=$!', 'Save its process ID in a variable.'], ['ps -p "$lab_pid" -o pid,comm', 'Inspect your simulated process.'], ['kill "$lab_pid"', 'Stop that simulated process.'], ['df -h', 'View a sample disk-usage report.'], ['free -h', 'View sample memory information.'], ['ip -br addr', 'View simulated network interfaces.'], ['help', 'See supported commands and simulator limits.'] ] },
  { title: 'Users & services', intro: 'Practise the workbook’s administration commands in your own simulation. No real users, packages, or services are changed.', commands: [
    ['sudo adduser labreader', 'Create a simulated account for the permissions exercise.'], ['sudo groupadd tolab', 'Create a simulated team group.'], ['sudo usermod -aG tolab labreader', 'Add the account to that group.'], ['id labreader', 'Check its group membership.'], ['sudo apt install nginx curl', 'Prepare a simulated web server. No packages are downloaded.'], ['sudo systemctl stop nginx', 'Simulate a stopped service.'], ['curl -I http://127.0.0.1', 'Inspect the simulated HTTP result. Expect failure while nginx is stopped.'], ['sudo systemctl start nginx', 'Restore the simulated service, then repeat the HTTP check.'] ] }

];

export default function LinuxStudio() {
  const [dark, setDark] = useStudioTheme();
  const { user, authLoading } = useStateContext();
  const identity = user?.id || user?.email || '';
  const [session, setSession] = useState(null), [sessionOwner, setSessionOwner] = useState('');
  const [phase, setPhase] = useState('loading'), [message, setMessage] = useState('');
  const [entries, setEntries] = useState([]), [command, setCommand] = useState('');
  const [history, setHistory] = useState([]), [historyIndex, setHistoryIndex] = useState(0);
  const [topic, setTopic] = useState(0), [helpOpen, setHelpOpen] = useState(true);
  const [directory, setDirectory] = useState(HOME), [listing, setListing] = useState(null), [preview, setPreview] = useState(null);
  const [fileError, setFileError] = useState(''), [filesBusy, setFilesBusy] = useState(false);
  const [editor, setEditor] = useState(null), [editorText, setEditorText] = useState('');
  const [pending, setPending] = useState(null);
  const [needsReload, setNeedsReload] = useState(false);
  const terminal = useRef(null), field = useRef(null), generation = useRef(0), fileVersion = useRef(0), inFlight = useRef(false);
  const invalidate = useCallback(() => { generation.current++; fileVersion.current++; inFlight.current = false; }, []);
  const ready = !!session && sessionOwner === identity;
  const busy = phase === 'saving' || phase === 'loading';
  const prompt = `student@to-linux:${(session?.cwd || HOME).replace(/^\/home\/student(?=\/|$)/, '~')}$`;
  useEffect(() => { if (terminal.current) terminal.current.scrollTop = terminal.current.scrollHeight; }, [entries]);

  const loadFiles = useCallback(async (path = HOME, expectedGeneration = generation.current) => {
    const requestVersion = ++fileVersion.current;
    setFilesBusy(true); setFileError('');
    try {
      const { data } = await cookieAuthApi.get('/api/linux-lab/files', { params: { path } });
      if (generation.current !== expectedGeneration || fileVersion.current !== requestVersion) return;
      if (data.type === 'directory') { setListing(data); setDirectory(data.path); setPreview(null); }
      else setPreview(data);
    } catch (error) { if (generation.current === expectedGeneration && fileVersion.current === requestVersion) setFileError(error.response?.data?.message || 'Unable to load your saved files.'); }
    finally { if (generation.current === expectedGeneration && fileVersion.current === requestVersion) setFilesBusy(false); }
  }, []);

  const openWorkspace = useCallback(async () => {
    const requestGeneration = generation.current;
    setPhase('loading'); setMessage('Loading your saved workspace…');
    try {
      const { data } = await cookieAuthApi.post('/api/linux-lab/connect');
      if (generation.current !== requestGeneration) return;
      if (data.mode !== 'shell' && (data.mode !== 'simulator' || !Number.isSafeInteger(data.revision))) throw new Error('The simulator backend is updating. Please retry shortly.');
      setSession(data); setSessionOwner(identity); setPhase('ready'); setNeedsReload(false); setMessage('Workspace loaded. Your files and current directory are saved to your account.');
      setEntries([{ output: 'T.O. Analytics Linux Simulator\nType help for supported commands. Your files are saved between visits.\nCommands affect your practice workspace only.\n' }]);
      loadFiles(data.cwd, requestGeneration);
    } catch (error) {
      if (generation.current === requestGeneration) { setPhase('error'); setMessage(error.response?.data?.message || error.message || 'Unable to load your saved workspace. Please retry.'); }
    }
  }, [identity, loadFiles]);

  useEffect(() => {
    invalidate(); setSession(null); setSessionOwner(''); setListing(null); setPreview(null); setEntries([]);
    setEditor(null); setEditorText(''); setPending(null); setNeedsReload(false); setCommand(''); setHistory([]); setHistoryIndex(0); setDirectory(HOME); setFileError('');
    if (identity && !authLoading) openWorkspace();
    return invalidate;
  }, [identity, authLoading, invalidate, openWorkspace]);

  async function sendOperation(operation) {
    if (inFlight.current) return;
    inFlight.current = true;
    const requestGeneration = generation.current;
    setPhase('saving'); setMessage('Saving your workspace…');
    try {
      const { data } = await cookieAuthApi.post(operation.endpoint, operation.body);
      if (generation.current !== requestGeneration) return;
      setPending(null); setSession(data); setPhase('ready');
      setEntries(old => data.clear ? [] : [...old, { prompt: operation.prompt, command: operation.displayCommand, output: data.output, error: data.error }].slice(-200));
      setMessage(data.error ? 'The command returned an error. Your saved workspace is still available.' : 'Saved to your account.');
      if (operation.endpoint.endsWith('/command')) {
        setCommand(''); const next = [...history, operation.body.command].slice(-100); setHistory(next); setHistoryIndex(next.length);
        if (data.editor) { setEditor(data.editor); setEditorText(data.editor.text); }
      } else if (!data.error) { setEditor(null); setEditorText(''); }
      loadFiles(data.cwd, requestGeneration);
      if (!data.editor) field.current?.focus();
    } catch (error) {
      if (generation.current !== requestGeneration) return;
      setPhase('ready');
      // Reuse the request ID after a lost reply so append/move commands cannot run twice.
      setPending(!error.response || error.response.status >= 500 ? operation : null);
      if (error.response?.status === 409) setNeedsReload(true);
      setMessage(error.response?.data?.message || 'The save could not be confirmed. Retry the same request to check safely.');
    } finally { if (generation.current === requestGeneration) inFlight.current = false; }
  }
  function submit(event) {
    event.preventDefault();
    if (!ready || busy || editor || pending || needsReload || !command.trim()) return;
    sendOperation({ endpoint: '/api/linux-lab/command', body: { command, requestId: crypto.randomUUID(), revision: session.revision }, prompt, displayCommand: command });
  }
  function saveFile() {
    if (!editor || busy || pending || needsReload) return;
    sendOperation({ endpoint: '/api/linux-lab/editor', body: { command: editor.command, text: editorText, version: editor.version, requestId: crypto.randomUUID(), revision: session.revision }, displayCommand: undefined });
  }
  function keydown(event) {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault(); const index = Math.max(0, Math.min(history.length, historyIndex + (event.key === 'ArrowUp' ? -1 : 1)));
      setHistoryIndex(index); setCommand(history[index] || '');
    }
    if (event.ctrlKey && event.key === 'l') { event.preventDefault(); setEntries([]); }
  }
  function insert(value) { if (ready && !busy && !editor && !pending) { setCommand(value); field.current?.focus(); } }
  function exportTranscript() {
    const text = entries.map(entry => [entry.command ? `${entry.prompt} ${entry.command}` : '', entry.output].filter(Boolean).join('\n')).join('\n');
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    const link = document.createElement('a'); link.href = url; link.download = 'linux-practice-session.txt'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  if (ready && session.mode === 'shell') return <LinuxTerminal session={session} reconnect={openWorkspace} />;
  const parent = directory.slice(0, directory.lastIndexOf('/')) || '/';
  return <main className="linux-online studio-appearance" data-theme={dark ? "dark" : "light"}>
    {/* <header className="linux-header"><Link to="/" aria-label="T.O. Analytics home"><img src={logo} alt="T.O. Analytics" /></Link><span>LEARN / LINUX SIMULATOR</span><div className="linux-session-status"><i className={ready ? 'on' : ''} />{ready ? phase === 'saving' ? 'Saving…' : 'Saved workspace' : 'Not loaded'}</div></header> */}


    <div className="linux-heading studio-campus-heading"><div><small>YOUR OWN PRACTICE WORKSPACE</small><h1>Linux Lab</h1><p>Create folders. Write files. Try commands. Pick up where you left off.</p></div><div className="linux-heading-actions"><button type="button" onClick={() => setHelpOpen(!helpOpen)} aria-expanded={helpOpen}>{helpOpen ? 'Hide command help' : 'Show command help'}</button><StudioThemeToggle dark={dark} onToggle={() => setDark(value => !value)} /></div></div>
    {authLoading ? <div className="linux-notice">Checking your student account…</div> : !identity ? <div className="linux-notice"><strong>Sign in to open your saved workspace.</strong><p>Your files belong to your student account.</p><Link to="/login">Sign in →</Link></div> : !ready ? <div className="linux-notice" role="status"><p>{message}</p>{phase === 'error' && <button onClick={openWorkspace}>Retry loading</button>}</div> : <div className={`linux-workspace ${helpOpen ? '' : 'without-help'}`}>
      <section className="linux-terminal-panel" aria-label="Linux learning terminal"><div className="linux-toolbar"><div><strong>Terminal</strong><span>Simulator · saved to your account</span></div><div><button onClick={exportTranscript}>Export</button><button onClick={() => setEntries([])}>Clear screen</button></div></div>
        <div className="linux-terminal linux-sim-output" ref={terminal} role="log" aria-label="Linux command output" tabIndex={0}>{entries.map((entry, index) => <div className="linux-sim-entry" key={index}>{entry.command && <div><span>{entry.prompt}</span> {entry.command}</div>}<pre className={entry.error ? 'linux-sim-error' : ''}>{entry.output}</pre></div>)}</div>
        <form className="linux-sim-input" onSubmit={submit}><label htmlFor="linux-command">{prompt}</label><input id="linux-command" ref={field} value={command} onChange={event => setCommand(event.target.value)} onKeyDown={keydown} disabled={busy || !!editor || !!pending} maxLength={2048} autoComplete="off" spellCheck={false} placeholder={editor ? 'Save or close the file editor to continue' : 'Type a command…'} /><button className="primary" type="submit" disabled={busy || !!editor || !!pending || needsReload || !command.trim()}>{phase === 'saving' ? 'Saving…' : 'Run ↵'}</button></form>
        <div className="linux-connection-message" role="status">{message}{needsReload && <button disabled={busy} onClick={openWorkspace}>Reload workspace</button>}{pending && <button disabled={busy} onClick={() => sendOperation(pending)}>Retry last request</button>}</div><div className="linux-terminal-tips">↑ recalls commands <span>Ctrl+L clears the screen</span><span>Type help for supported commands</span></div>
      </section>
      {editor && <section className="linux-sim-editor"><div className="linux-panel-heading"><div><h2>File editor</h2><small>{editor.path}</small></div><span>{editorText === editor.text ? 'No changes yet' : 'Unsaved changes'}</span></div><textarea aria-label="Practice file contents" value={editorText} onChange={event => setEditorText(event.target.value)} maxLength={100000} disabled={busy || !!pending} /><div><button className="primary" disabled={busy || !!pending || needsReload} onClick={saveFile}>Save & close</button><button disabled={busy || !!pending} onClick={() => { setEditor(null); setEditorText(''); }}>Close without saving</button><small>Only Save updates the file in your account.</small></div></section>}
      {helpOpen && <aside className="linux-command-help"><div className="linux-panel-heading"><h2>Command help</h2><small>From your Linux workbook</small></div><label htmlFor="linux-topic">What would you like to practise?</label><select id="linux-topic" value={topic} onChange={event => setTopic(Number(event.target.value))}>{guides.map((guide, index) => <option key={guide.title} value={index}>{guide.title}</option>)}</select><p>{guides[topic].intro}</p><div className="linux-guide-list">{guides[topic].commands.map(([value, explanation]) => <div key={value}><button disabled={busy || !!editor || !!pending} onClick={() => insert(value)} title="Load command without running it"><code>{value}</code><span>Use ↗</span></button><p>{explanation}</p></div>)}</div><small>Use loads a command into the input. Check it, then press Run. All users, services, and processes here are simulated.</small></aside>}
      <section className="linux-saved-files"><div className="linux-panel-heading"><div><h2>Your saved files</h2><small>Follows the terminal after each command. Click a file to preview it.</small></div><button disabled={filesBusy || busy} onClick={() => loadFiles(directory)}>{filesBusy ? 'Loading…' : 'Refresh'}</button></div><div className="linux-file-path"><button disabled={directory === '/' || filesBusy || busy} onClick={() => loadFiles(parent)}>↑ Parent</button><button disabled={filesBusy || busy} onClick={() => loadFiles(HOME)}>Home</button><code>{directory}</code></div>{fileError && <p role="alert" className="linux-error">{fileError}</p>}{!listing ? <p>Loading your files…</p> : <div className="linux-file-list">{listing.entries.length ? listing.entries.map(entry => <button key={entry.path} disabled={filesBusy || busy} onClick={() => loadFiles(entry.path)}><span>{entry.type === 'directory' ? '▸' : '≡'} {entry.name}</span><small>{entry.mode} · {entry.size} characters</small></button>) : <p>This folder is empty. Try mkdir or touch in the terminal.</p>}</div>}{preview && <div className="linux-preview"><div><code>{preview.path}</code><button onClick={() => setPreview(null)}>Close preview</button></div><pre>{preview.text || '(empty file)'}</pre>{preview.truncated && <small>Preview shortened.</small>}</div>}</section>
    </div>}
    <p className="linux-boundaries">This is a Linux learning simulator. Files, folders, permissions, services, and your current directory are saved to your student account. Commands do not run on the application server. SSH, arbitrary Bash scripts, and real cron scheduling are not supported.</p>
  </main>;
}
