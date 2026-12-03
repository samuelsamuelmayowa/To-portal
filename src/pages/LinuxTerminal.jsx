import { useEffect, useRef, useState } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';

export default function LinuxTerminal({ session, reconnect }) {
  const host = useRef(null), terminal = useRef(null);
  const [status, setStatus] = useState('Connecting to Linux...');
  useEffect(() => {
    let active = true;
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
      else { try { if (JSON.parse(event.data).type === 'ready') { setStatus('Connected. Your home folder is saved between sessions.'); resize(); term.focus(); } } catch { setStatus('Unable to read terminal response. Reconnect to continue.'); } }
    };
    socket.onclose = () => { if (active) setStatus('Disconnected. Reconnect to continue with your saved home folder.'); };
    socket.onerror = () => { if (active) setStatus('Unable to connect to the Linux runner. Try reconnecting.'); };
    return () => { active = false; observer.disconnect(); input.dispose(); socket.close(); term.dispose(); terminal.current = null; };
  }, [session.terminalUrl]);
  return <main className="linux-online">
    <div className="linux-heading"><div><small>YOUR OWN PRACTICE WORKSPACE</small><h1>Linux Lab</h1><p>A real Ubuntu Bash terminal. Explore commands, write scripts, and practise with your own files.</p></div><button onClick={reconnect}>Reconnect</button></div>
    <div className="linux-workspace without-help"><section className="linux-terminal-panel" aria-label="Live Linux terminal">
      <div className="linux-toolbar"><strong>Ubuntu / Bash</strong><button onClick={() => terminal.current?.clear()}>Clear screen</button></div>
      <div ref={host} className="linux-terminal linux-terminal-live" />
      <div className="linux-connection-message" role="status">{status}</div>
      <div className="linux-terminal-tips">Up arrow recalls commands <span>Ctrl+C stops a command</span><span>Tab completes commands</span></div>
    </section><section className="linux-saved-files"><div className="linux-panel-heading"><h2>Start practising</h2></div><p>Try <code>help</code>, <code>ls -la</code>, <code>mkdir practice</code>, or <code>nano notes.txt</code>. Bash supports pipes, redirection, loops, scripts, and interactive programs. Use <code>compgen -c</code> to list available commands.</p></section></div>
    <p className="linux-boundaries">Commands run in your isolated Linux workspace. Files under /home/student persist. Installed tools are available without a command whitelist. Internet access, sudo, systemd, and host administration are unavailable; commands requiring them report Linux errors. Reconnect when a session expires.</p>
  </main>;
}
