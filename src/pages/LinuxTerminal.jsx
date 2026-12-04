import { useEffect, useRef, useState } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import { linuxCommandReference } from '../lib/linuxCommandReference.mjs';

export default function LinuxTerminal({ session, reconnect }) {
  const host = useRef(null), terminal = useRef(null);
  const [connected, setConnected] = useState(false);
  const [helpOpen, setHelpOpen] = useState(true), [topic, setTopic] = useState('all'), [query, setQuery] = useState('');
  const [helpMessage, setHelpMessage] = useState('');
  const [status, setStatus] = useState('Connecting to Linux...');
  useEffect(() => {
    let active = true; setConnected(false);
    const term = new Terminal({ cursorBlink: true, fontSize: 14, scrollback: 5000, theme: { background: '#0b1424', foreground: '#e2e8f0', cursor: '#7dd3fc' } });
    const fit = new FitAddon(); term.loadAddon(fit); term.open(host.current); terminal.current = term;
    const socket = new WebSocket(session.terminalUrl); socket.binaryType = 'arraybuffer';
    const send = value => { if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(value)); };
    const resize = () => { if (host.current?.clientWidth) { fit.fit(); send({ type: 'resize', cols: term.cols, rows: term.rows }); } };
    const observer = new ResizeObserver(resize); observer.observe(host.current); resize();
    const input = term.onData(data => send({ type: 'input', data }));
    socket.onmessage = event => {
      if (!active) return;
      if (event.data instanceof ArrayBuffer) term.write(new Uint8Array(event.data));
      else { try { if (JSON.parse(event.data).type === 'ready') { setConnected(true); setStatus('Connected. Your home folder is saved between sessions.'); resize(); term.focus(); } } catch { setStatus('Unable to read terminal response. Reconnect to continue.'); } }
    };
    socket.onclose = () => { if (active) { setConnected(false); setStatus('Disconnected. Reconnect to continue with your saved home folder.'); } };
    socket.onerror = () => { if (active) setStatus('Unable to connect to the Linux runner. Try reconnecting.'); };
    return () => { active = false; observer.disconnect(); input.dispose(); socket.close(); term.dispose(); terminal.current = null; };
  }, [session.terminalUrl]);
  function insertCommand(value) {
    if (!connected) return;
    terminal.current?.paste(value);
    terminal.current?.focus();
    setHelpMessage('Added at the terminal cursor. Review the command, then press Enter to run.');
  }
  async function copyCommand(value) {
    try { await navigator.clipboard.writeText(value); setHelpMessage('Command copied.'); }
    catch { setHelpMessage('Clipboard unavailable. Select the command text to copy it.'); }
  }
  const search = query.trim().toLowerCase();
  const groups = linuxCommandReference.filter(group => topic === 'all' || group.title === topic).map(group => ({ ...group, commands: group.commands.filter(([value, explanation]) => `${group.title} ${value} ${explanation}`.toLowerCase().includes(search)) })).filter(group => group.commands.length);
  return <main className="linux-online">
    <div className="linux-heading"><div><small>YOUR OWN PRACTICE WORKSPACE</small><h1>Linux Lab</h1><p>A real Ubuntu Bash terminal. Explore commands, write scripts, and practise with your own files.</p></div><div className="linux-live-actions"><button onClick={() => setHelpOpen(value => !value)} aria-expanded={helpOpen} aria-controls="linux-live-help">{helpOpen ? 'Hide command help' : 'Show command help'}</button><button onClick={reconnect}>Reconnect</button></div></div>
    <div className={`linux-workspace linux-live-workspace ${helpOpen ? '' : 'without-help'}`}><section className="linux-terminal-panel" aria-label="Live Linux terminal">
      <div className="linux-toolbar"><strong>Ubuntu / Bash</strong><button onClick={() => terminal.current?.clear()}>Clear screen</button></div>
      <div ref={host} className="linux-terminal linux-terminal-live" />
      <div className="linux-connection-message" role="status">{status}</div>
      <div className="linux-terminal-tips">Up arrow recalls commands <span>Ctrl+C stops a command</span><span>Tab completes commands</span></div>
    </section>
    {helpOpen && <aside id="linux-live-help" className="linux-command-help linux-live-help" aria-label="Linux command reference">
      <div className="linux-panel-heading"><h2>Command help</h2><small>Examples for your Linux course</small></div>
      <label htmlFor="linux-live-topic">Choose a topic</label><select id="linux-live-topic" value={topic} onChange={event => setTopic(event.target.value)}><option value="all">All topics</option>{linuxCommandReference.map(group => <option key={group.title}>{group.title}</option>)}</select>
      <label htmlFor="linux-command-search">Find a command</label><input id="linux-command-search" type="search" className="linux-command-search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search commands or descriptions" />
      <p>At an empty Bash prompt, use Insert to add a command without running it. Review it, then press Enter. Exit editors or other programs first.</p>
      {helpMessage && <p className="linux-help-message" role="status">{helpMessage}</p>}
      <div className="linux-reference-groups">{groups.length ? groups.map(group => <section key={group.title} className="linux-reference-group"><h3>{group.title}</h3><p>{group.intro}</p>{group.restricted && <span className="linux-command-restricted">Course VM only</span>}<div className="linux-guide-list">{group.commands.map(([value, explanation]) => <div key={value}><code className="linux-reference-command">{value}</code><p>{explanation}</p><div className="linux-reference-actions">{!group.restricted && <button disabled={!connected} onClick={() => insertCommand(value)}>Insert</button>}<button onClick={() => copyCommand(value)}>Copy</button></div></div>)}</div></section>) : <p>No matching commands. Try another topic or search.</p>}</div>
      <small>These are examples, not a complete list. Use compgen -c to discover installed commands. Course VM examples do not become available by copying them.</small>
    </aside>}
    <section className="linux-saved-files"><div className="linux-panel-heading"><h2>Start practising</h2></div><p>Try <code>help</code>, <code>ls -la</code>, <code>mkdir practice</code>, or <code>nano notes.txt</code>. Bash supports pipes, redirection, loops, scripts, and interactive programs. Use <code>compgen -c</code> to list available commands.</p></section></div>
    <p className="linux-boundaries">Commands run in your isolated Linux workspace. Files under /home/student persist. Installed tools are available without a command whitelist. Internet access, sudo, systemd, and host administration are unavailable; commands requiring them report Linux errors. Reconnect when a session expires.</p>
  </main>;
}
