import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import { cookieAuthApi } from '../lib/cookieAuth';
import { useStateContext } from '../context/ContextProvider';
import logo from '../assets/images/logo2.png';
import './LinuxStudio.css';

const HOME = '/home/student';
const guides = [
  { title: 'Get around', intro: 'Your terminal starts in your saved home folder. Linux paths are case-sensitive.', commands: [
    ['whoami', 'Show which account you are using.'], ['pwd', 'Show your current directory.'], ['ls -la', 'List files, including hidden files, with ownership and permissions.'], ['mkdir -p ~/practice', 'Create your own practice folder. -p also creates missing parents.'], ['cd ~/practice', 'Move into the practice folder.'], ['cd ..', 'Move up one directory.'] ] },
  { title: 'Create & edit files', intro: 'Try these commands in your home folder or your own practice folder.', commands: [
    ['touch hello.txt', 'Create an empty file.'], ['printf "Hello Linux\\n" > hello.txt', 'Write a line. > replaces the file contents.'], ['cat hello.txt', 'Print the contents of a file.'], ['printf "Another line\\n" >> hello.txt', 'Append a line without replacing the existing text.'], ['nano hello.txt', 'Edit a file. In nano: Ctrl+O, Enter to save; Ctrl+X to exit.'], ['cp hello.txt hello-copy.txt', 'Make a separate copy.'], ['mv hello-copy.txt welcome.txt', 'Rename the copy.'] ] },
  { title: 'Search a log', intro: 'Create the sample log first. A pipe passes output from one command into another.', commands: [
    ['printf "INFO started\\nERROR login\\nINFO ready\\nWARNING disk\\nERROR timeout\\n" > app.log', 'Create the five-line practice log from the workbook.'], ['cat -n app.log', 'Read the log with line numbers.'], ['grep -n ERROR app.log', 'Find ERROR events, including their line numbers.'], ['grep ERROR app.log | wc -l', 'Count matching lines. Expect 2 for the sample log.'], ['grep ERROR app.log > errors.txt', 'Save just the matching events.'], ['find . -type f -name "*.txt"', 'Find text files below your current directory.'] ] },
  { title: 'Protect your files', intro: 'Practise permissions on files you own. This workspace does not grant sudo or account administration.', commands: [
    ['printf "Practice only\\n" > secret.txt', 'Create a file to protect.'], ['chmod 600 secret.txt', 'Give the owner read/write access; deny group and other access.'], ['ls -l secret.txt', 'Inspect the permissions. Expect -rw-------.'], ['mkdir -p private', 'Create a private folder.'], ['chmod 700 private', 'Only the owner can read, write, and enter this folder.'], ['ls -ld private', 'Inspect the directory itself rather than its contents.'] ] },
  { title: 'Back up & restore', intro: 'Create a small source folder, archive it, then compare the restored file.', commands: [
    ['mkdir -p ~/backup-demo/source ~/backup-demo/restored', 'Prepare source and restore folders.'], ['cd ~/backup-demo', 'Run the following commands from this folder.'], ['printf "Backup practice\\n" > source/note.txt', 'Create a small sample file.'], ['tar -czf backup.tar.gz source', 'Archive the source folder outside its own directory.'], ['tar -tzf backup.tar.gz', 'Inspect the archive before restoring it.'], ['tar -xzf backup.tar.gz -C restored', 'Extract the archive into the restore folder.'], ['diff source/note.txt restored/source/note.txt', 'No output means the two files match.'] ] },
  { title: 'Processes & scripts', intro: 'This is a real Bash shell. Variables and working directory stay in your connected terminal.', commands: [
    ['sleep 300 &', 'Start a background process.'], ['lab_pid=$!', 'Save the latest background process ID.'], ['ps -p "$lab_pid" -o pid,comm', 'Inspect that process.'], ['kill "$lab_pid"', 'Stop the process you started.'], ['nano healthcheck.sh', 'Write your own script using commands from the workbook.'], ['bash -n healthcheck.sh', 'Check Bash syntax without executing the script.'], ['bash healthcheck.sh', 'Run your script as your student account.'], ['df -h', 'Inspect the sandbox’s visible filesystem usage.'], ['free -h', 'Inspect the environment’s reported memory.'] ] }
];

export default function LinuxStudio() {
  const { user, authLoading } = useStateContext();
  const [phase, setPhase] = useState('idle');
  const [enabled, setEnabled] = useState(null);
  const [message, setMessage] = useState('');
  const [topic, setTopic] = useState(0);
  const [directory, setDirectory] = useState(HOME);
  const [listing, setListing] = useState(null);
  const [preview, setPreview] = useState(null);
  const [fileError, setFileError] = useState('');
  const [filesBusy, setFilesBusy] = useState(false);
  const [helpOpen, setHelpOpen] = useState(true);
  const host = useRef(null), terminal = useRef(null), socket = useRef(null), fit = useRef(null);
  const connectionVersion = useRef(0), fileVersion = useRef(0), transcript = useRef('');
  const connected = phase === 'connected';
  const busy = phase === 'connecting';
  const disconnect = useCallback(() => { connectionVersion.current++; fileVersion.current++; socket.current?.close(); }, []);

  const loadFiles = useCallback(async (path = HOME) => {
    const version = ++fileVersion.current;
    setFilesBusy(true); setFileError('');
    try {
      const { data } = await cookieAuthApi.get('/api/linux-lab/files', { params: { path } });
      if (fileVersion.current !== version) return;
      if (data.type === 'directory') { setListing(data); setDirectory(data.path); setPreview(null); }
      else setPreview(data);
    } catch (error) { if (fileVersion.current === version) setFileError(error.response?.data?.message || 'Unable to refresh files.'); }
    finally { if (fileVersion.current === version) setFilesBusy(false); }
  }, []);

  useEffect(() => {
    let cancelled = false;
    setEnabled(null); setMessage(''); setPhase('idle'); setListing(null); setPreview(null); setDirectory(HOME);
    if (user) cookieAuthApi.get('/api/linux-lab/status').then(({ data }) => { if (!cancelled) setEnabled(data.enabled); }).catch(error => {
      if (!cancelled) setMessage(error.response?.status === 401 ? 'Sign in again to connect your student workspace.' : 'The online terminal backend is not available yet.');
    });
    return () => { cancelled = true; disconnect(); };
  }, [user, disconnect]);

  useEffect(() => {
    if (!host.current || !user || authLoading) return;
    const term = new Terminal({ cursorBlink: true, fontFamily: 'Consolas, ui-monospace, monospace', fontSize: 13, scrollback: 3000, allowProposedApi: false, theme: { background: '#171020', foreground: '#f1e9f7', cursor: '#cf8fff', selectionBackground: '#703e9766' } });
    const addon = new FitAddon(); term.loadAddon(addon); term.open(host.current);
    terminal.current = term; fit.current = addon; transcript.current = '';
    term.writeln('Your Linux workspace'); term.writeln('Connect to open your terminal. Your home folder is saved between visits.');
    const onData = term.onData(data => { if (socket.current?.readyState === WebSocket.OPEN && phaseRef.current === 'connected') socket.current.send(JSON.stringify({ type: 'input', data })); });
    const resize = () => { try { addon.fit(); if (socket.current?.readyState === WebSocket.OPEN) socket.current.send(JSON.stringify({ type: 'resize', cols: term.cols, rows: term.rows })); } catch { /* Hidden panels may not have dimensions. */ } };
    const observer = new ResizeObserver(resize); observer.observe(host.current); resize();
    return () => { onData.dispose(); observer.disconnect(); term.dispose(); terminal.current = null; fit.current = null; };
  }, [user, authLoading]);
  const phaseRef = useRef(phase);
  useEffect(() => { phaseRef.current = phase; }, [phase]);

  async function connect() {
    const version = ++connectionVersion.current;
    socket.current?.close(); setPhase('connecting'); phaseRef.current = 'connecting'; setMessage('Starting your saved workspace…');
    try {
      const { data } = await cookieAuthApi.post('/api/linux-lab/connect');
      if (connectionVersion.current !== version) return;
      const url = new URL(data.terminalUrl);
      if (!['wss:', ...(import.meta.env.DEV ? ['ws:'] : [])].includes(url.protocol)) throw new Error('Invalid terminal connection.');
      const ws = new WebSocket(url.href); ws.binaryType = 'arraybuffer'; socket.current = ws;
      const startupTimer = setTimeout(() => { if (phaseRef.current !== 'connected') ws.close(1000, 'The runner took too long to start. Please reconnect.'); }, 30000);
      terminal.current?.clear();
      ws.onmessage = event => {
        if (connectionVersion.current !== version) return;
        if (typeof event.data === 'string') {
          let message; try { message = JSON.parse(event.data); } catch { return; }
          if (message.type === 'ready') {
            clearTimeout(startupTimer);
            phaseRef.current = 'connected'; setPhase('connected'); setMessage('Connected. Files in /home/student are saved for your next visit.');
            try { fit.current?.fit(); } catch { /* Can retry on resize. */ }
            ws.send(JSON.stringify({ type: 'resize', cols: terminal.current?.cols || 100, rows: terminal.current?.rows || 28 }));
            terminal.current?.focus(); loadFiles(HOME);
          }
        } else { terminal.current?.write(new Uint8Array(event.data)); transcript.current = (transcript.current + new TextDecoder().decode(event.data)).slice(-500000); }
      };
      ws.onclose = event => { clearTimeout(startupTimer); if (connectionVersion.current !== version) return; phaseRef.current = 'idle'; setPhase('idle'); setMessage(event.reason || 'Disconnected. Reconnect to return to your saved files.'); };
      ws.onerror = () => { if (connectionVersion.current === version) setMessage('Could not reach the Linux runner. Your saved files have not been reset.'); };
    } catch (error) { if (connectionVersion.current === version) { setPhase('idle'); setMessage(error.response?.data?.message || error.message || 'Unable to start the terminal.'); } }
  }
  async function stop() {
    ++connectionVersion.current; socket.current?.close(); phaseRef.current = 'idle'; setPhase('stopping');
    try { await cookieAuthApi.post('/api/linux-lab/stop'); setMessage('Session stopped. Your home folder is saved for later.'); }
    catch (error) { setMessage(error.response?.data?.message || 'Disconnected. The runner will stop idle sessions automatically.'); }
    finally { setPhase('idle'); }
  }
  function insert(command) { if (!connected || !terminal.current) return; terminal.current.paste(command); terminal.current.focus(); }
  function exportTranscript() {
    const url = URL.createObjectURL(new Blob([transcript.current], { type: 'text/plain' }));
    const link = document.createElement('a'); link.href = url; link.download = 'linux-terminal-session.txt'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const parent = directory === HOME ? HOME : directory.slice(0, directory.lastIndexOf('/')) || HOME;
  return <main className="linux-online">
    <header className="linux-header"><Link to="/" aria-label="T.O. Analytics home"><img src={logo} alt="T.O. Analytics" /></Link><span>LEARN / LINUX TERMINAL</span><div className="linux-session-status"><i className={connected ? 'on' : ''} />{connected ? 'Connected' : busy ? 'Connecting' : 'Offline'}</div></header>
    <div className="linux-heading"><div><small>YOUR OWN LINUX WORKSPACE</small><h1>Learn by doing.</h1><p>Create folders. Write files. Try commands. Pick up where you left off.</p></div><button onClick={() => setHelpOpen(!helpOpen)} aria-expanded={helpOpen}>{helpOpen ? 'Hide command help' : 'Show command help'}</button></div>
    {authLoading ? <div className="linux-notice">Checking your student account…</div> : !user ? <div className="linux-notice"><strong>Sign in to open your personal terminal.</strong><p>Your saved home folder belongs to your student account.</p><Link to="/login">Sign in →</Link></div> : <>
      {enabled === false && <div className="linux-notice"><strong>The online terminal is being prepared.</strong><p>Your administrator needs to connect the Linux runner before sessions can start.</p></div>}
      <div className={`linux-workspace ${helpOpen ? '' : 'without-help'}`}>
        <section className="linux-terminal-panel" aria-label="Student Linux terminal"><div className="linux-toolbar"><div><strong>Terminal</strong><span>student · saved home</span></div><div><button onClick={exportTranscript}>Export</button>{connected ? <button onClick={stop}>Stop session</button> : <button className="primary" disabled={enabled !== true || busy || phase === 'stopping'} onClick={connect}>{busy ? 'Starting…' : phase === 'stopping' ? 'Stopping…' : 'Connect'}</button>}</div></div><div ref={host} className="linux-terminal" /><div className="linux-connection-message" role="status">{message || 'Your terminal runs in an isolated Linux environment. Connect when you are ready.'}</div><div className="linux-terminal-tips">Tab completes paths <span>↑ recalls commands</span><span>Ctrl+C interrupts</span><span>Ctrl+L clears the screen</span></div></section>
        {helpOpen && <aside className="linux-command-help"><div className="linux-panel-heading"><h2>Command help</h2><small>From your Linux workbook</small></div><label htmlFor="linux-topic">What would you like to practise?</label><select id="linux-topic" value={topic} onChange={event => setTopic(Number(event.target.value))}>{guides.map((guide, index) => <option key={guide.title} value={index}>{guide.title}</option>)}</select><p>{guides[topic].intro}</p><div className="linux-guide-list">{guides[topic].commands.map(([command, explanation]) => <div key={command}><button disabled={!connected} onClick={() => insert(command)} title="Insert command without running it"><code>{command}</code><span>Insert ↗</span></button><p>{explanation}</p></div>)}</div><small>Insert adds text to your shell. Check the line, then press Enter. During an editor or another running program, type commands only after returning to the shell.</small></aside>}
        <section className="linux-saved-files"><div className="linux-panel-heading"><div><h2>Your saved files</h2><small>The file browser is independent of the terminal’s current directory.</small></div><button disabled={!connected || filesBusy} onClick={() => loadFiles(directory)}>{filesBusy ? 'Loading…' : 'Refresh'}</button></div><div className="linux-file-path"><button disabled={!connected || directory === HOME || filesBusy} onClick={() => loadFiles(parent)}>↑ Parent</button><button disabled={!connected || filesBusy} onClick={() => loadFiles(HOME)}>Home</button><code>{directory}</code></div>{fileError && <p role="alert" className="linux-error">{fileError}</p>}{!listing ? <p>Connect to browse your saved home folder.</p> : <div className="linux-file-list">{listing.entries.length ? listing.entries.map(entry => <button key={entry.path} disabled={!connected || entry.type === 'link' || filesBusy} onClick={() => loadFiles(entry.path)}><span>{entry.type === 'directory' ? '▸' : entry.type === 'link' ? '↗' : '≡'} {entry.name}</span><small>{entry.mode} · {entry.size} B</small></button>) : <p>This folder is empty. Create your first file in the terminal, then refresh.</p>}</div>}{preview && <div className="linux-preview"><div><code>{preview.path}</code><button onClick={() => setPreview(null)}>Close preview</button></div><pre>{preview.text || '(empty file)'}</pre>{preview.truncated && <small>Showing the first 64 KB.</small>}</div>}</section>
      </div>
    </>}
    <p className="linux-boundaries">Saved location: <code>/home/student</code>. Temporary folders are cleared when the session stops. This workspace supports Bash and the workbook’s file, text, process, and backup exercises. Sudo, systemd services, cron scheduling, and internet access require a separate full VM lab.</p>
  </main>;
}
